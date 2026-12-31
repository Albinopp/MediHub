from django.db import models
from django.contrib.auth.models import User
from django.core.files.storage import FileSystemStorage
from django.conf import settings
from uuid import uuid4
from pathlib import Path


# Private prescription storage
prescription_storage = FileSystemStorage(
    location=settings.BASE_DIR / "private_prescriptions"
)


def prescription_upload_path(instance, filename):
    extension = Path(filename).suffix.lower()
    return f"{instance.user_id}/{uuid4().hex}{extension}"


# ==================================================
# MEDICINE
# ==================================================

class Medicine(models.Model):
    name = models.CharField(max_length=100)
    description = models.TextField()
    price = models.DecimalField(max_digits=8, decimal_places=2)
    stock = models.PositiveIntegerField()
    category = models.CharField(max_length=50)
    expiry_date = models.DateField()

    image = models.ImageField(
        upload_to="medicines/",
        blank=True,
        null=True
    )

    # Prescription requirement
    requires_prescription = models.BooleanField(
        default=True
    )

    def __str__(self):
        return self.name


# ==================================================
# CART
# ==================================================

class CartItem(models.Model):
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE
    )

    medicine = models.ForeignKey(
        Medicine,
        on_delete=models.CASCADE
    )

    quantity = models.PositiveIntegerField(
        default=1
    )

    def __str__(self):
        return f"{self.user.username} - {self.medicine.name}"


# ==================================================
# PRESCRIPTION
# ==================================================

class Prescription(models.Model):

    STATUS_CHOICES = [
        ("Pending", "Pending"),
        ("Approved", "Approved"),
        ("Rejected", "Rejected"),
    ]

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="prescriptions"
    )

    medicine = models.ForeignKey(
        Medicine,
        on_delete=models.PROTECT,
        related_name="prescriptions"
    )

    prescription_file = models.FileField(
        storage=prescription_storage,
        upload_to=prescription_upload_path,
        max_length=255
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="Pending"
    )

    approved_quantity = models.PositiveIntegerField(
        default=0
    )

    valid_until = models.DateField(
        blank=True,
        null=True
    )

    admin_remarks = models.TextField(
        blank=True,
        default=""
    )

    uploaded_at = models.DateTimeField(
        auto_now_add=True
    )

    reviewed_at = models.DateTimeField(
        blank=True,
        null=True
    )

    reviewed_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        blank=True,
        null=True,
        related_name="reviewed_prescriptions"
    )

    def __str__(self):
        return (
            f"{self.user.username} - "
            f"{self.medicine.name} - "
            f"{self.status}"
        )


# ==================================================
# ORDER
# ==================================================

class Order(models.Model):

    ORDER_STATUS_CHOICES = [
        ("Pending", "Pending"),
        ("Confirmed", "Confirmed"),
        ("Processing", "Processing"),
        ("Packed", "Packed"),
        ("Shipped", "Shipped"),
        ("Out for Delivery", "Out for Delivery"),
        ("Delivered", "Delivered"),
        ("Cancelled", "Cancelled"),
    ]

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE
    )

    phone = models.CharField(
        max_length=15
    )

    address = models.TextField()

    payment_method = models.CharField(
        max_length=50
    )

    total_amount = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )

    # Razorpay fields
    razorpay_order_id = models.CharField(
        max_length=100,
        blank=True,
        null=True
    )

    razorpay_payment_id = models.CharField(
        max_length=100,
        blank=True,
        null=True
    )

    razorpay_signature = models.CharField(
        max_length=255,
        blank=True,
        null=True
    )

    payment_status = models.CharField(
        max_length=30,
        default="Pending"
    )

    order_status = models.CharField(
        max_length=30,
        choices=ORDER_STATUS_CHOICES,
        default="Confirmed"
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    def __str__(self):
        return f"Order #{self.id} - {self.user.username}"


# ==================================================
# ORDER ITEM
# ==================================================

class OrderItem(models.Model):
    order = models.ForeignKey(
        Order,
        related_name="items",
        on_delete=models.CASCADE
    )

    medicine = models.ForeignKey(
        Medicine,
        on_delete=models.CASCADE
    )

    quantity = models.PositiveIntegerField()

    price = models.DecimalField(
        max_digits=8,
        decimal_places=2
    )

    prescription = models.ForeignKey(
        Prescription,
        on_delete=models.PROTECT,
        blank=True,
        null=True,
        related_name="order_items"
    )

    def __str__(self):
        return f"{self.medicine.name} x {self.quantity}"

    # ==================================================
# NOTIFICATION
# ==================================================

class Notification(models.Model):

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="medihub_notifications"
    )

    kind = models.CharField(max_length=40)

    title = models.CharField(max_length=100)

    message = models.TextField()

    reference_id = models.PositiveBigIntegerField()

    event_key = models.CharField(
        max_length=150,
        unique=True
    )

    is_read = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "-id"]
        indexes = [
            models.Index(fields=["user", "is_read"]),
        ]

    def __str__(self):
        return self.title