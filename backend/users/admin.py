from django.contrib import admin
from django import forms

from .models import Medicine, Order
from .views import notify_after_commit


# ==================================================
# MEDICINE ADMIN
# ==================================================

admin.site.register(Medicine)


# ==================================================
# DELIVERY STATUS VALIDATION
# ==================================================

DELIVERY_STAGES = [
    "Confirmed",
    "Processing",
    "Packed",
    "Shipped",
    "Out for Delivery",
    "Delivered",
]


class OrderStatusForm(forms.ModelForm):

    class Meta:
        model = Order
        fields = ["order_status"]

    def clean_order_status(self):

        new_status = self.cleaned_data["order_status"]
        old_status = self.instance.order_status

        if new_status == old_status:
            return new_status

        if old_status not in DELIVERY_STAGES[:-1]:
            raise forms.ValidationError(
                "This order cannot be updated."
            )

        if self.instance.payment_method == "Online Payment":
            if self.instance.payment_status != "Paid":
                raise forms.ValidationError(
                    "Online payment must be confirmed first."
                )

        if new_status == "Cancelled":

            if (
                self.instance.payment_method == "Cash on Delivery"
                and old_status in [
                    "Confirmed",
                    "Processing",
                    "Packed"
                ]
            ):
                return new_status

            raise forms.ValidationError(
                "This order requires manual cancellation handling."
            )

        if new_status not in DELIVERY_STAGES:
            raise forms.ValidationError(
                "Invalid delivery status."
            )

        if DELIVERY_STAGES.index(new_status) <= DELIVERY_STAGES.index(old_status):
            raise forms.ValidationError(
                "Order status cannot move backwards."
            )

        return new_status


# ==================================================
# ORDER ADMIN
# ==================================================

@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):

    form = OrderStatusForm

    list_display = (
        "id",
        "user",
        "total_amount",
        "payment_method",
        "payment_status",
        "order_status",
        "created_at",
    )

    list_filter = (
        "order_status",
        "payment_method",
        "payment_status",
    )

    search_fields = (
        "user__username",
        "phone",
    )

    ordering = ("-created_at",)

    fields = (
        "id",
        "user",
        "phone",
        "address",
        "total_amount",
        "payment_method",
        "payment_status",
        "created_at",
        "order_status",
    )

    readonly_fields = (
        "id",
        "user",
        "phone",
        "address",
        "total_amount",
        "payment_method",
        "payment_status",
        "created_at",
    )

    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False

    def save_model(self, request, obj, form, change):

        if not change or "order_status" not in form.changed_data:
            return

        obj.save(update_fields=["order_status"])

        status_messages = {
            "Processing": "Order is being processed",
            "Packed": "Order packed",
            "Shipped": "Order shipped",
            "Out for Delivery": "Order out for delivery",
            "Delivered": "Order delivered",
            "Cancelled": "Order cancelled",
        }

        if obj.order_status in status_messages:

            title = status_messages[obj.order_status]

            notify_after_commit(
                user_id=obj.user_id,
                kind="delivery_status",
                title=title,
                message=(
                    f"Your order #{obj.pk} is now "
                    f"{obj.order_status.lower()}."
                ),
                reference_id=obj.pk,
                event_key=(
                    f"order:{obj.pk}:delivery:"
                    f"{obj.order_status.lower().replace(' ', '-')}"
                ),
            )