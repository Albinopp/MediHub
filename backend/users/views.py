from django.contrib.auth.models import User
from django.contrib.auth import authenticate

from decimal import Decimal
from pathlib import Path
import logging

import razorpay

from django.conf import settings
from django.db import transaction
from django.db.models import F, Sum, Q, Count
from datetime import timedelta
from django.http import FileResponse, Http404
from django.utils import timezone
from django.shortcuts import get_object_or_404

from rest_framework import generics, status, viewsets, mixins, serializers
from rest_framework.decorators import action
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.authtoken.models import Token
from rest_framework.permissions import IsAuthenticated, IsAdminUser, AllowAny
from rest_framework.pagination import PageNumberPagination

from .models import (
    Medicine,
    CartItem,
    Order,
    OrderItem,
    Prescription,
    Notification,
)

from .serializers import (
    RegisterSerializer,
    MedicineSerializer,
    CartItemSerializer,
    PrescriptionSerializer,
)

# =========================================================
# REGISTER
# =========================================================

class RegisterView(generics.CreateAPIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    queryset = User.objects.all()
    serializer_class = RegisterSerializer


# =========================================================
# LOGIN
# =========================================================
class LoginView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):

        username = request.data.get("username")
        password = request.data.get("password")

        user = authenticate(
            username=username,
            password=password
        )

        if user:

            token, created = Token.objects.get_or_create(
                user=user
            )

            return Response(
                {
                    "message": "Login Successful",
                    "username": user.username,
                    "is_admin": user.is_staff,
                    "token": token.key,
                },
                status=status.HTTP_200_OK
            )

        return Response(
            {
                "error": "Invalid username or password"
            },
            status=status.HTTP_401_UNAUTHORIZED
        )


# =========================================================
# MEDICINE
# =========================================================

class MedicineViewSet(viewsets.ModelViewSet):

    queryset = Medicine.objects.all()
    serializer_class = MedicineSerializer

    def get_queryset(self):

        # Admin can view all medicines
        if self.request.user.is_staff:
            return Medicine.objects.all()

        # Customers can view only non-expired medicines
        return Medicine.objects.filter(
            expiry_date__gte=timezone.localdate()
        )

    def get_permissions(self):

        if self.action in ["list", "retrieve"]:
            return [IsAuthenticated()]

        return [IsAdminUser()]


# =========================================================
# CART
# =========================================================

class CartViewSet(viewsets.ModelViewSet):

    serializer_class = CartItemSerializer

    permission_classes = [IsAuthenticated]

    # Get only the logged-in user's cart
    def get_queryset(self):

        return CartItem.objects.filter(
            user=self.request.user
        )

    @action(detail=False, methods=["get"], url_path="readiness")
    def readiness(self, request):
        """Read-only cart snapshot; checkout still validates under transaction locks."""
        cart_items = list(
            self.get_queryset().select_related("medicine").order_by("pk")
        )

        # Checkout combines duplicate rows for the same catalog medicine.
        quantities = {}
        for item in cart_items:
            quantities[item.medicine_id] = (
                quantities.get(item.medicine_id, 0) + item.quantity
            )

        readiness_by_medicine = {}
        for item in cart_items:
            if item.medicine_id not in readiness_by_medicine:
                readiness_by_medicine[item.medicine_id] = cart_medicine_readiness(
                    request.user, item.medicine, quantities[item.medicine_id]
                )

        serialized = self.get_serializer(cart_items, many=True).data
        items = [
            {
                **dict(data),
                "readiness": readiness_by_medicine[item.medicine_id],
            }
            for item, data in zip(cart_items, serialized)
        ]

        response = Response({
            "items": items,
            "can_checkout": bool(items) and all(
                item["readiness"]["eligible"] for item in items
            ),
        })
        response["Cache-Control"] = "no-store"
        return response

    # Add medicine to cart
    def create(self, request, *args, **kwargs):

        user = request.user

        medicine_id = request.data.get("medicine_id")

        # Validate data
        if not medicine_id:

            return Response(
                {
                    "error": "Medicine ID is required"
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Find medicine
        try:

            medicine = Medicine.objects.get(
                id=medicine_id
            )

        except (Medicine.DoesNotExist, ValueError, TypeError):

            return Response(
                {
                    "error": "Medicine not found"
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        if medicine.expiry_date < timezone.localdate():
            return Response({"error": "This medicine has expired"}, status=status.HTTP_400_BAD_REQUEST)

        # Check stock
        if medicine.stock <= 0:

            return Response(
                {
                    "error": "Medicine is out of stock"
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Add medicine to cart
        cart_item, created = CartItem.objects.get_or_create(
            user=user,
            medicine=medicine,
            defaults={"quantity": 1}
        )

        # Increase quantity if medicine already exists
        if not created:

            if cart_item.quantity >= medicine.stock:

                return Response(
                    {
                        "error": "No more stock available"
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            cart_item.quantity += 1
            cart_item.save()

        return Response(
            {
                "message": "Medicine added to cart",
                "cart_item_id": cart_item.id,
                "quantity": cart_item.quantity,
            },
            status=status.HTTP_201_CREATED,
        )

    # Update cart quantity
    def update(self, request, *args, **kwargs):

        cart_item = self.get_object()

        try:

           quantity = int(str(request.data.get("quantity")))

        except (ValueError, TypeError):

            return Response(
                {"error": "Invalid quantity"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if quantity < 1:

            return Response(
                {"error": "Quantity must be at least 1"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if cart_item.medicine.expiry_date < timezone.localdate():
            return Response({"error": "This medicine has expired. Please remove it from your cart."}, status=status.HTTP_400_BAD_REQUEST)

        if quantity > cart_item.medicine.stock:

            return Response(
                {"error": "Not enough stock available"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        cart_item.quantity = quantity
        cart_item.save()

        serializer = self.get_serializer(cart_item)

        return Response(
            serializer.data,
            status=status.HTTP_200_OK,
        )

    # Remove medicine from cart
    def destroy(self, request, *args, **kwargs):

        cart_item = self.get_object()

        cart_item.delete()

        return Response(
            {
                "message": "Medicine removed from cart"
            },
            status=status.HTTP_200_OK,
        )



# =========================================================
# PRESCRIPTION UPLOAD, PRIVATE FILE ACCESS, STAFF REVIEW
# =========================================================

class PrescriptionReviewSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=["Approved", "Rejected"])
    approved_quantity = serializers.IntegerField(
        min_value=1, max_value=2147483647, required=False
    )
    valid_until = serializers.DateField(required=False)
    admin_remarks = serializers.CharField(
        required=False, allow_blank=True, max_length=2000
    )

    def validate(self, attrs):
        if attrs["status"] == "Approved":
            if "approved_quantity" not in attrs:
                raise serializers.ValidationError(
                    {"approved_quantity": "Enter the approved quantity."}
                )
            if "valid_until" not in attrs:
                raise serializers.ValidationError(
                    {"valid_until": "Enter the approval expiry date."}
                )
            if attrs["valid_until"] < timezone.localdate():
                raise serializers.ValidationError(
                    {"valid_until": "Approval cannot already be expired."}
                )
        elif not attrs.get("admin_remarks", "").strip():
            raise serializers.ValidationError(
                {"admin_remarks": "Enter the reason for rejection."}
            )
        return attrs


class PrescriptionViewSet(
    mixins.CreateModelMixin,
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    viewsets.GenericViewSet,
):
    serializer_class = PrescriptionSerializer
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_queryset(self):
        queryset = Prescription.objects.select_related(
            "user", "medicine", "reviewed_by"
        ).order_by("-uploaded_at")
        if self.request.user.is_staff:
            return queryset
        return queryset.filter(user=self.request.user)

    def _with_usage(self, records):
        """Enrich read responses without changing the prescription serializer."""
        records = list(records)
        approved_ids = [
            record.pk for record in records if record.status == "Approved"
        ]
        used_by_id = {}
        if approved_ids:
            # Match used_prescription_quantity: count every linked OrderItem,
            # including online payment reservations. No release on cancellation.
            used_by_id = dict(
                OrderItem.objects.filter(prescription_id__in=approved_ids)
                .order_by()
                .values("prescription_id")
                .annotate(total=Sum("quantity"))
                .values_list("prescription_id", "total")
            )

        today = timezone.localdate()
        serialized = self.get_serializer(records, many=True).data
        return [
            {
                **dict(data),
                "authorization": prescription_usage_summary(
                    record, used_by_id.get(record.pk, 0) or 0, today
                ),
            }
            for record, data in zip(records, serialized)
        ]

    def list(self, request, *args, **kwargs):
        # Preserve owner/staff scoping, filtering and DRF pagination.
        queryset = self.filter_queryset(self.get_queryset())
        page = self.paginate_queryset(queryset)
        if page is not None:
            response = self.get_paginated_response(self._with_usage(page))
        else:
            response = Response(self._with_usage(queryset))
        response["Cache-Control"] = "private, no-store"
        return response

    def retrieve(self, request, *args, **kwargs):
        response = Response(self._with_usage([self.get_object()])[0])
        response["Cache-Control"] = "private, no-store"
        return response

    def perform_create(self, serializer):
        serializer.save(user=self.request.user, status="Pending")

    @action(detail=True, methods=["get"], url_path="file")
    def download_file(self, request, pk=None):
        prescription = self.get_object()
        try:
            file_handle = prescription.prescription_file.open("rb")
        except (FileNotFoundError, ValueError):
            raise Http404("Prescription file not found")
        extension = Path(prescription.prescription_file.name).suffix.lower()
        response = FileResponse(
            file_handle,
            as_attachment=True,
            filename=f"prescription-{prescription.pk}{extension}",
            content_type="application/octet-stream",
        )
        response["Cache-Control"] = "private, no-store"
        response["X-Content-Type-Options"] = "nosniff"
        return response

    @action(
        detail=True, methods=["patch"], url_path="review",
        permission_classes=[IsAdminUser],
    )
    def review(self, request, pk=None):
        prescription = self.get_object()
        if prescription.user_id == request.user.id:
            return Response(
                {"error": "You cannot review your own prescription."},
                status=status.HTTP_403_FORBIDDEN,
            )

        review = PrescriptionReviewSerializer(data=request.data)
        if not review.is_valid():
            return Response(
                {"error": "Invalid review details", "details": review.errors},
                status=status.HTTP_400_BAD_REQUEST,
            )
        data = review.validated_data
        approved = data["status"] == "Approved"

        # One review only; prevent two staff members reviewing simultaneously.
        updated = Prescription.objects.filter(
            pk=prescription.pk, status="Pending"
        ).update(
            status=data["status"],
            approved_quantity=data["approved_quantity"] if approved else 0,
            valid_until=data["valid_until"] if approved else None,
            admin_remarks=data.get("admin_remarks", ""),
            reviewed_by=request.user,
            reviewed_at=timezone.now(),
        )
        if not updated:
            return Response(
                {"error": "This prescription has already been reviewed."},
                status=status.HTTP_409_CONFLICT,
            )

        notify_prescription_review(
            prescription.pk,
            prescription.user_id,
            approved
        )

        prescription.refresh_from_db()
        response = Response(self._with_usage([prescription])[0])
        response["Cache-Control"] = "private, no-store"
        return response

# =========================================================
# CHECKOUT HELPERS
# =========================================================

logger = logging.getLogger(__name__)


class CheckoutBlocked(Exception):
    pass


def lock_customer(user_id):
    # First write in the transaction serializes checkout for this customer.
    # SQLite does not implement SELECT FOR UPDATE; its write lock is used here.
    User.objects.filter(pk=user_id).update(is_active=F("is_active"))


def used_prescription_quantity(prescription_id):
    # Include pending online orders as reservations. Never automatically free
    # them: a payment may have succeeded without reaching our callback.
    return OrderItem.objects.filter(
        prescription_id=prescription_id
    ).aggregate(total=Sum("quantity"))["total"] or 0


def prescription_usage_summary(record, used_or_reserved, today):
    """Per-approval usage for display; does not change checkout eligibility."""
    if record.status != "Approved":
        return None

    approved = record.approved_quantity or 0
    unused = max(0, approved - used_or_reserved)
    if record.valid_until is None or record.valid_until < today:
        state = "expired"
        remaining = 0
    elif unused == 0:
        state = "exhausted"
        remaining = 0
    else:
        state = "active"
        remaining = unused

    return {
        "state": state,
        "used_or_reserved_quantity": used_or_reserved,
        "unused_allocation": unused,
        "remaining_quantity": remaining,
    }


def find_prescription(user, medicine, quantity):
    if not medicine.requires_prescription:
        return None
    candidates = Prescription.objects.select_for_update().filter(
        user=user,
        medicine=medicine,
        status="Approved",
        valid_until__gte=timezone.localdate(),
        approved_quantity__gte=quantity,
    ).order_by("valid_until", "pk")

    for prescription in candidates:
        remaining = (
            prescription.approved_quantity
            - used_prescription_quantity(prescription.pk)
        )
        if remaining >= quantity:
            return prescription

    raise CheckoutBlocked(
        f"{medicine.name} requires a valid approved prescription "
        f"with at least {quantity} remaining unit(s)."
    )


def classify_prescription_readiness(required, quantity, records, used_by_id, today):
    """Classify a snapshot using the same single-approval rule as checkout."""
    has_pending = any(record.status == "Pending" for record in records)

    def result(code, message, allowed, remaining=None):
        return {
            "status": code,
            "message": message,
            "eligible": allowed,
            "remaining_units": remaining,
            "has_pending_review": has_pending,
        }

    if not required:
        return result("not_required", "No prescription required.", True)

    valid_approvals = [
        record for record in records
        if record.status == "Approved"
        and record.valid_until is not None
        and record.valid_until >= today
    ]
    if valid_approvals:
        # Do not combine units from multiple approvals. Checkout requires a
        # single valid approved record that can cover the whole quantity.
        remaining = max(
            max(0, record.approved_quantity - used_by_id.get(record.pk, 0))
            for record in valid_approvals
        )
        if remaining >= quantity and quantity > 0:
            return result(
                "approved", "Valid approval has sufficient remaining units.",
                True, remaining
            )
        return result(
            "insufficient",
            "No single valid approval has enough remaining units for this quantity.",
            False, remaining
        )

    if has_pending:
        return result("pending", "Your prescription is awaiting review.", False)

    if any(record.status == "Approved" for record in records):
        return result("expired", "There is no current valid approval.", False)

    if any(record.status == "Rejected" for record in records):
        return result("rejected", "Your prescription was rejected.", False)

    return result("required", "A valid approved prescription is required.", False)


def cart_medicine_readiness(user, medicine, quantity):
    today = timezone.localdate()
    records = []
    used_by_id = {}
    if medicine.requires_prescription:
        records = list(Prescription.objects.filter(user=user, medicine=medicine))
        for record in records:
            if (
                record.status == "Approved"
                and record.valid_until is not None
                and record.valid_until >= today
            ):
                # Share the exact existing order reservation/usage calculation.
                used_by_id[record.pk] = used_prescription_quantity(record.pk)

    prescription = classify_prescription_readiness(
        medicine.requires_prescription, quantity, records, used_by_id, today
    )
    stock_issue = None
    try:
        validate_medicine(medicine, quantity)
    except CheckoutBlocked as exc:
        stock_issue = str(exc)

    return {
        **prescription,
        "cart_quantity": quantity,
        "stock_issue": stock_issue,
        "eligible": prescription["eligible"] and stock_issue is None,
    }


def validate_medicine(medicine, quantity):
    if quantity < 1:
        raise CheckoutBlocked("Invalid cart quantity.")
    if medicine.expiry_date < timezone.localdate():
        raise CheckoutBlocked(
            f"{medicine.name} has expired. Please remove it from your cart."
        )
    if medicine.stock < quantity:
        raise CheckoutBlocked(f"Not enough stock for {medicine.name}.")


def reduce_stock(medicine_id, quantity):
    updated = Medicine.objects.filter(
        pk=medicine_id,
        stock__gte=quantity,
        expiry_date__gte=timezone.localdate(),
    ).update(stock=F("stock") - quantity)
    if not updated:
        raise CheckoutBlocked(
            "Medicine has expired or there is insufficient stock."
        )


def payment_client():
    if not settings.RAZORPAY_KEY_ID or not settings.RAZORPAY_KEY_SECRET:
        raise CheckoutBlocked("Online payment is not configured.")
    return razorpay.Client(auth=(
        settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET
    ))


def payment_success(order):
    return Response({
        "message": "Payment successful",
        "order_id": order.pk,
        "payment_status": "Paid",
        "total_amount": str(order.total_amount),
    })


# =========================================================
# CHECKOUT / ORDER
# =========================================================

class CheckoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        user = request.user
        phone = request.data.get("phone")
        address = request.data.get("address")
        payment_method = request.data.get("payment_method")

        if not isinstance(phone, str) or not phone.strip() or len(phone.strip()) > 15:
            return Response(
                {"error": "Enter a phone number of up to 15 characters."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if not isinstance(address, str) or not address.strip():
            return Response(
                {"error": "Delivery address is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if payment_method not in ["Cash on Delivery", "Online Payment"]:
            return Response(
                {"error": "Invalid payment method."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        online = payment_method == "Online Payment"

        try:
            client = payment_client() if online else None
            with transaction.atomic():
                lock_customer(user.pk)

                # Aggregate quantities to avoid duplicate rows bypassing
                # prescription or stock limits.
                cart_items = list(
                    CartItem.objects.select_for_update()
                    .filter(user=user).order_by("pk")
                )
                if not cart_items:
                    raise CheckoutBlocked("Your cart is empty")

                quantities = {}
                for item in cart_items:
                    quantities[item.medicine_id] = (
                        quantities.get(item.medicine_id, 0) + item.quantity
                    )

                medicines = Medicine.objects.select_for_update().in_bulk(
                    sorted(quantities)
                )
                total_amount = Decimal("0.00")
                lines = []

                for medicine_id, quantity in quantities.items():
                    medicine = medicines.get(medicine_id)
                    if medicine is None:
                        raise CheckoutBlocked("Medicine is unavailable.")
                    validate_medicine(medicine, quantity)
                    prescription = find_prescription(user, medicine, quantity)
                    total_amount += medicine.price * quantity
                    lines.append((medicine, quantity, prescription))

                if total_amount < 0:
                    raise CheckoutBlocked("Invalid order amount.")
                if online and total_amount <= 0:
                    raise CheckoutBlocked("Online payment requires a positive total.")

                order = Order.objects.create(
                    user=user,
                    phone=phone.strip(),
                    address=address.strip(),
                    payment_method=payment_method,
                    total_amount=total_amount,
                    payment_status="Pending",
                    order_status="Pending" if online else "Confirmed",
                )

                for medicine, quantity, prescription in lines:
                    OrderItem.objects.create(
                        order=order,
                        medicine=medicine,
                        quantity=quantity,
                        price=medicine.price,
                        prescription=prescription,
                    )
                    if not online:
                        reduce_stock(medicine.pk, quantity)

                if not online:
                    CartItem.objects.filter(
                        user=user, pk__in=[item.pk for item in cart_items]
                    ).delete()
                    notify_order_confirmed(order)
                else:
                    # Keep stock and cart unchanged until payment verification.
                    amount_in_paise = int(total_amount * Decimal("100"))
                    razorpay_order = client.order.create({
                        "amount": amount_in_paise,
                        "currency": "INR",
                        "receipt": f"medihub_order_{order.pk}",
                    })
                    order.razorpay_order_id = razorpay_order["id"]
                    order.save(update_fields=["razorpay_order_id"])

            if not online:
                return Response({
                    "message": "Order placed successfully",
                    "order_id": order.pk,
                    "total_amount": str(order.total_amount),
                    "payment_method": payment_method,
                }, status=status.HTTP_201_CREATED)

            return Response({
                "message": "Razorpay order created successfully",
                "order_id": order.pk,
                "razorpay_order_id": order.razorpay_order_id,
                "key_id": settings.RAZORPAY_KEY_ID,
                "razorpay_key_id": settings.RAZORPAY_KEY_ID,
                "amount": amount_in_paise,
                "currency": "INR",
                "total_amount": str(order.total_amount),
                "payment_method": payment_method,
            }, status=status.HTTP_201_CREATED)

        except CheckoutBlocked as error:
            return Response({"error": str(error)}, status=status.HTTP_400_BAD_REQUEST)
        except Exception:
            logger.error("Checkout could not be completed.")
            return Response(
                {"error": "Unable to place order. Please try again."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )


# =========================================================
# RAZORPAY PAYMENT VERIFICATION
# =========================================================

class VerifyPaymentView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        order_id = request.data.get("order_id")
        gateway_order_id = request.data.get("razorpay_order_id")
        payment_id = request.data.get("razorpay_payment_id")
        signature = request.data.get("razorpay_signature")

        if not order_id or not all(
            isinstance(value, str) and value.strip() and len(value) <= limit
            for value, limit in [
                (gateway_order_id, 100), (payment_id, 100), (signature, 255)
            ]
        ):
            return Response(
                {"error": "Missing or invalid payment details."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            order = Order.objects.get(
                pk=order_id, user=request.user, payment_method="Online Payment"
            )
        except (Order.DoesNotExist, ValueError, TypeError, OverflowError):
            return Response(
                {"error": "Order not found"}, status=status.HTTP_404_NOT_FOUND
            )

        if order.razorpay_order_id != gateway_order_id:
            return Response(
                {"error": "Razorpay order mismatch"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Verify with the server-stored gateway order ID, not a client value.
        try:
            client = payment_client()
            client.utility.verify_payment_signature({
                "razorpay_order_id": order.razorpay_order_id,
                "razorpay_payment_id": payment_id,
                "razorpay_signature": signature,
            })
            payment = client.payment.fetch(payment_id)
            if (
                payment.get("order_id") != order.razorpay_order_id
                or payment.get("amount") != int(order.total_amount * Decimal("100"))
                or payment.get("currency") != "INR"
                or payment.get("status") != "captured"
            ):
                raise CheckoutBlocked("Payment is not captured or details do not match.")
        except CheckoutBlocked as error:
            return Response({"error": str(error)}, status=status.HTTP_400_BAD_REQUEST)
        except Exception:
            return Response(
                {"error": "Payment could not be verified. Check order history before retrying."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Payment has been captured. Fulfil only if all checks still pass.
        try:
            with transaction.atomic():
                lock_customer(request.user.pk)
                order = Order.objects.select_for_update().get(
                    pk=order.pk, user=request.user
                )
                if order.payment_status == "Paid":
                    if order.razorpay_payment_id != payment_id:
                        raise CheckoutBlocked("Payment ID does not match the paid order.")
                    return payment_success(order)

                if order.payment_status != "Pending":
                    raise CheckoutBlocked("Order requires manual payment reconciliation.")
                if order.order_status not in ["Pending", "Confirmed"]:
                    raise CheckoutBlocked("Order cannot be confirmed.")

                items = list(order.items.select_related("medicine", "prescription"))
                if not items:
                    raise CheckoutBlocked("Order has no items.")

                for item in items:
                    medicine = item.medicine
                    validate_medicine(medicine, item.quantity)
                    if medicine.requires_prescription or item.prescription_id:
                        prescription = item.prescription
                        if (
                            prescription is None
                            or prescription.user_id != order.user_id
                            or prescription.medicine_id != item.medicine_id
                            or prescription.status != "Approved"
                            or prescription.valid_until is None
                            or prescription.valid_until < timezone.localdate()
                            or used_prescription_quantity(prescription.pk)
                            > prescription.approved_quantity
                        ):
                            raise CheckoutBlocked(
                                f"Prescription is no longer valid for {medicine.name}."
                            )

                    reduce_stock(item.medicine_id, item.quantity)

                order.razorpay_payment_id = payment_id
                order.razorpay_signature = signature
                order.payment_status = "Paid"
                order.order_status = "Confirmed"
                order.save(update_fields=[
                    "razorpay_payment_id", "razorpay_signature",
                    "payment_status", "order_status",
                ])

                # Subtract the purchased quantity, preserving later additions.
                for item in items:
                    remaining = item.quantity
                    for cart_item in CartItem.objects.select_for_update().filter(
                        user=request.user, medicine_id=item.medicine_id
                    ).order_by("pk"):
                        if remaining <= 0:
                            break
                        removed = min(remaining, cart_item.quantity)
                        remaining -= removed
                        if removed == cart_item.quantity:
                            cart_item.delete()
                        else:
                            cart_item.quantity -= removed
                            cart_item.save(update_fields=["quantity"])
                        notify_order_confirmed(order)

            return payment_success(order)

        except Exception:
            # A captured payment must not silently disappear if fulfilment
            # fails. Leave the reservation in place for staff reconciliation.
            logger.error("Captured payment needs reconciliation for order %s", order.pk)
            try:
                Order.objects.filter(
                    pk=order.pk, user=request.user, payment_status="Pending"
                ).update(
                    razorpay_payment_id=payment_id,
                    razorpay_signature=signature,
                    payment_status="Reconciliation Required",
                )
            except Exception:
                logger.error("Could not record reconciliation state for order %s", order.pk)
            return Response({
                "error": (
                    "Payment was captured but the order could not be confirmed. "
                    "Contact staff for reconciliation or refund. Do not pay again."
                ),
                "order_id": order.pk,
            }, status=status.HTTP_409_CONFLICT)


# =========================================================
# ORDER HISTORY
# =========================================================
class OrderHistoryView(APIView):
    permission_classes = [IsAuthenticated]


    def get(self, request):

        user = request.user

        orders = (
            Order.objects
            .filter(user=user)
            .prefetch_related("items__medicine")
            .order_by("-created_at")
        )

        order_history = []

        for order in orders:

            items = []

            for item in order.items.all():

                items.append(
                    {
                        "medicine_name": item.medicine.name,
                        "quantity": item.quantity,
                        "price": str(item.price),
                    }
                )

            order_history.append(
                {
                    "order_id": order.id,
                    "created_at": order.created_at,
                    "phone": order.phone,
                    "address": order.address,
                    "payment_method": order.payment_method,
                    "total_amount": str(
                        order.total_amount
                    ),
                    "payment_status": order.payment_status,
                    "order_status": order.order_status,
                    "razorpay_order_id": (
                        order.razorpay_order_id
                    ),
                    "items": items,
                }
            )

        return Response(
            order_history,
            status=status.HTTP_200_OK,
        )

    # =========================================================
# NOTIFICATION SYSTEM
# =========================================================

def notify_after_commit(
    *, user_id, kind, title, message,
    reference_id, event_key
):
    def create_notification():
        try:
            Notification.objects.get_or_create(
                event_key=event_key,
                defaults={
                    "user_id": user_id,
                    "kind": kind,
                    "title": title,
                    "message": message,
                    "reference_id": reference_id,
                },
            )
        except Exception:
            logger.error("Could not save notification.")

    transaction.on_commit(create_notification)


def notify_prescription_review(
    prescription_id, user_id, approved
):
    notify_after_commit(
        user_id=user_id,
        kind=(
            "prescription_approved"
            if approved else "prescription_rejected"
        ),
        title=(
            "Prescription approved"
            if approved else "Prescription rejected"
        ),
        message=(
            "Your test prescription review was approved. "
            "Check My Prescriptions for details."
            if approved else
            "Your prescription was rejected. "
            "Check My Prescriptions for staff remarks."
        ),
        reference_id=prescription_id,
        event_key=f"prescription:{prescription_id}:review",
    )


def notify_order_confirmed(order):
    notify_after_commit(
        user_id=order.user_id,
        kind="order_confirmed",
        title="Order confirmed",
        message=(
            f"Your order #{order.pk} has been confirmed."
        ),
        reference_id=order.pk,
        event_key=f"order:{order.pk}:confirmed",
    )


class NotificationSerializer(serializers.ModelSerializer):

    class Meta:
        model = Notification

        fields = (
            "id",
            "kind",
            "title",
            "message",
            "reference_id",
            "is_read",
            "created_at",
        )

        read_only_fields = fields


class NotificationPagination(PageNumberPagination):
    page_size = 20


class NotificationViewSet(
    mixins.ListModelMixin,
    viewsets.GenericViewSet
):

    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = NotificationPagination

    def get_queryset(self):
        return Notification.objects.filter(
            user=self.request.user
        ).order_by("-created_at", "-pk")

    def _unread_count(self):
        return self.get_queryset().filter(
            is_read=False
        ).count()

    def list(self, request, *args, **kwargs):
        response = super().list(
            request, *args, **kwargs
        )

        response.data["unread_count"] = (
            self._unread_count()
        )

        response["Cache-Control"] = "private, no-store"

        return response

    @action(
        detail=False,
        methods=["get"],
        url_path="unread-count"
    )
    def unread_count(self, request):

        response = Response({
            "unread_count": self._unread_count()
        })

        response["Cache-Control"] = "private, no-store"

        return response

    @action(
        detail=True,
        methods=["post"],
        url_path="mark-read"
    )
    def mark_read(self, request, pk=None):

        notification = self.get_object()

        self.get_queryset().filter(
            pk=notification.pk
        ).update(is_read=True)

        response = Response({
            "id": notification.pk,
            "is_read": True,
            "unread_count": self._unread_count(),
        })

        response["Cache-Control"] = "private, no-store"

        return response

    @action(
        detail=False,
        methods=["post"],
        url_path="mark-all-read"
    )
    def mark_all_read(self, request):

        updated = self.get_queryset().filter(
            is_read=False
        ).update(is_read=True)

        response = Response({
            "updated": updated,
            "unread_count": self._unread_count(),
        })

        response["Cache-Control"] = "private, no-store"

        return response



    # ==================================================
# ADMIN ORDER MANAGEMENT
# ==================================================

ADMIN_DELIVERY_STAGES = [
    "Confirmed",
    "Processing",
    "Packed",
    "Shipped",
    "Out for Delivery",
    "Delivered",
]


def get_allowed_order_statuses(order):

    if order.payment_method == "Online Payment":
        if order.payment_status != "Paid":
            return []

    elif order.payment_method != "Cash on Delivery":
        return []

    if order.order_status not in ADMIN_DELIVERY_STAGES:
        return []

    current_index = ADMIN_DELIVERY_STAGES.index(
        order.order_status
    )

    return ADMIN_DELIVERY_STAGES[current_index + 1:]


# ==================================================
# ADMIN ORDER SERIALIZER
# ==================================================

class AdminOrderSerializer(serializers.ModelSerializer):

    username = serializers.CharField(
        source="user.username",
        read_only=True
    )

    allowed_statuses = serializers.SerializerMethodField()

    class Meta:
        model = Order

        fields = [
            "id",
            "username",
            "total_amount",
            "payment_method",
            "payment_status",
            "order_status",
            "created_at",
            "allowed_statuses",
        ]

    def get_allowed_statuses(self, obj):
        return get_allowed_order_statuses(obj)


# ==================================================
# ADMIN ORDER PAGINATION
# ==================================================

class AdminOrderPagination(PageNumberPagination):
    page_size = 20


# ==================================================
# ADMIN ORDER LIST
# ==================================================

class AdminOrderListView(generics.ListAPIView):

    permission_classes = [IsAdminUser]
    serializer_class = AdminOrderSerializer
    pagination_class = AdminOrderPagination

    def get_queryset(self):

        queryset = Order.objects.select_related(
            "user"
        ).order_by("-created_at", "-id")

        order_status = self.request.query_params.get(
            "status", ""
        )

        search = self.request.query_params.get(
            "search", ""
        ).strip()

        if order_status and order_status != "All":
            queryset = queryset.filter(
                order_status=order_status
            )

        if search:
            condition = Q(
                user__username__icontains=search
            )

            if search.isdecimal() and len(search) < 19:
                condition |= Q(id=int(search))

            queryset = queryset.filter(condition)

        return queryset

# ==================================================
# ADMIN UPDATE ORDER STATUS
# ==================================================

class AdminOrderStatusView(APIView):

    permission_classes = [IsAdminUser]

    def patch(self, request, order_id):

        order = get_object_or_404(
            Order.objects.select_related("user"),
            pk=order_id
        )

        new_status = request.data.get("order_status")
        expected_status = request.data.get("expected_status")

        if expected_status != order.order_status:
            return Response(
                {
                    "error": "Order status has changed. Refresh and try again."
                },
                status=status.HTTP_409_CONFLICT
            )

        if new_status not in get_allowed_order_statuses(order):
            return Response(
                {
                    "error": "This order status update is not allowed."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        messages = {
            "Processing": "Order is being processed",
            "Packed": "Order packed",
            "Shipped": "Order shipped",
            "Out for Delivery": "Order out for delivery",
            "Delivered": "Order delivered",
        }

        with transaction.atomic():

            updated = Order.objects.filter(
                pk=order.pk,
                order_status=expected_status,
                payment_status=order.payment_status,
                payment_method=order.payment_method
            ).update(
                order_status=new_status
            )

            if updated != 1:
                return Response(
                    {
                        "error": "Order has changed. Refresh and try again."
                    },
                    status=status.HTTP_409_CONFLICT
                )

            order.refresh_from_db()

            notify_after_commit(
                user_id=order.user_id,
                kind="delivery_status",
                title=messages[new_status],
                message=(
                    f"Your order #{order.pk} "
                    f"is now {new_status.lower()}."
                ),
                reference_id=order.pk,
                event_key=(
                    f"order:{order.pk}:delivery:"
                    f"{new_status.lower().replace(' ', '-')}"
                )
            )

        return Response(
            AdminOrderSerializer(order).data,
            status=status.HTTP_200_OK
        )

    # ==================================================
# ADMIN ANALYTICS DASHBOARD
# ==================================================

class AdminAnalyticsView(APIView):

    permission_classes = [IsAdminUser]

    def get(self, request):

        today = timezone.localdate()
        expiry_limit = today + timedelta(days=30)

        # Total medicines
        total_medicines = Medicine.objects.count()

        # Total customers
        total_customers = User.objects.filter(
            is_staff=False,
            is_superuser=False
        ).count()

        # Total orders
        total_orders = Order.objects.count()

        # Recorded paid order value
        paid_revenue = Order.objects.filter(
            payment_status="Paid"
        ).exclude(
            order_status="Cancelled"
        ).aggregate(
            total=Sum("total_amount")
        )["total"] or Decimal("0.00")

        # Order status distribution
        status_counts = dict(
            Order.objects.values(
                "order_status"
            ).annotate(
                count=Count("id")
            ).values_list(
                "order_status", "count"
            )
        )

        order_status = [
            {
                "status": value,
                "count": status_counts.get(value, 0)
            }
            for value, label in Order.ORDER_STATUS_CHOICES
        ]

        # Low-stock medicines
        low_stock_queryset = Medicine.objects.filter(
            stock__lte=10
        ).order_by("stock", "name")

        low_stock_medicines = list(
            low_stock_queryset.values(
                "id",
                "name",
                "stock",
                "category",
                "expiry_date"
            )[:10]
        )

        # Medicines expiring within 30 days
        expiring_queryset = Medicine.objects.filter(
            expiry_date__gte=today,
            expiry_date__lte=expiry_limit
        ).order_by("expiry_date")

        expiring_medicines = list(
            expiring_queryset.values(
                "id",
                "name",
                "stock",
                "expiry_date"
            )[:10]
        )

        # Already expired medicines
        expired_queryset = Medicine.objects.filter(
            expiry_date__lt=today
        ).order_by("expiry_date")

        expired_medicines = list(
            expired_queryset.values(
                "id",
                "name",
                "stock",
                "expiry_date"
            )[:10]
        )

        response = Response({

            "total_medicines": total_medicines,
            "total_customers": total_customers,
            "total_orders": total_orders,

            "paid_revenue": str(paid_revenue),

            "order_status": order_status,

            "low_stock_count": low_stock_queryset.count(),
            "low_stock_medicines": low_stock_medicines,

            "expiring_count": expiring_queryset.count(),
            "expiring_medicines": expiring_medicines,

            "expired_count": expired_queryset.count(),
            "expired_medicines": expired_medicines,

        })

        response["Cache-Control"] = "private, no-store"

        return response