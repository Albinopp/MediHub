from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import AdminAnalyticsView
from .views import (
    RegisterView,
    LoginView,
    MedicineViewSet,
    CartViewSet,
    CheckoutView,
    VerifyPaymentView,
    OrderHistoryView,
    PrescriptionViewSet,
    NotificationViewSet,
    AdminOrderListView,
    AdminOrderStatusView,
)


# ==================================================
# ROUTER
# ==================================================

router = DefaultRouter()

router.register(r"medicines", MedicineViewSet)

router.register(
    r"cart",
    CartViewSet,
    basename="cart"
)

router.register(
    r"prescriptions",
    PrescriptionViewSet,
    basename="prescription"
)

router.register(
    r"notifications",
    NotificationViewSet,
    basename="notification"
)


# ==================================================
# URL PATTERNS
# ==================================================

urlpatterns = [

    path("register/", RegisterView.as_view(), name="register"),

    path("login/", LoginView.as_view(), name="login"),

    path("checkout/", CheckoutView.as_view(), name="checkout"),

    path("verify-payment/", VerifyPaymentView.as_view(), name="verify-payment"),

    path("order-history/", OrderHistoryView.as_view(), name="order-history"),
    path(
    "admin-analytics/",
    AdminAnalyticsView.as_view(),
    name="admin-analytics"
),

    # Admin Order Management

    path(
        "admin-orders/",
        AdminOrderListView.as_view(),
        name="admin-orders"
    ),

    path(
        "admin-orders/<int:order_id>/status/",
        AdminOrderStatusView.as_view(),
        name="admin-order-status"
    ),

    path("", include(router.urls)),

]