from django.urls import include, path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView

from .dashboard_views import (
    AdminAssignDeliveryView,
    AdminCategoryViewSet,
    AdminOverviewView,
    AdminReviewVerificationView,
    AdminToggleUserActiveView,
    AdminUserListView,
    AdminVerificationListView,
    BoutiqueDashboardOverviewView,
    BoutiqueProfileSelfView,
    CustomerDashboardOverviewView,
    DeliveryDashboardOverviewView,
    DeliveryProfileSelfView,
    TailorDashboardOverviewView,
    TailorEarningsView,
    TailorProfileSelfView,
)
from .views import AddressViewSet, LoginView, LogoutView, MeView, RegisterView

router = DefaultRouter()
router.register("addresses", AddressViewSet, basename="addresses")

admin_router = DefaultRouter()
admin_router.register("categories", AdminCategoryViewSet, basename="admin-categories")

urlpatterns = [
    path("auth/register/", RegisterView.as_view(), name="auth-register"),
    path("auth/login/", LoginView.as_view(), name="auth-login"),
    path("auth/refresh/", TokenRefreshView.as_view(), name="auth-refresh"),
    path("auth/logout/", LogoutView.as_view(), name="auth-logout"),
    path("auth/me/", MeView.as_view(), name="auth-me"),
    path("profiles/", include(router.urls)),
    # Role-scoped dashboard & partner endpoints
    path("dashboard/customer/overview/", CustomerDashboardOverviewView.as_view(), name="customer-overview"),
    path("dashboard/tailor/overview/", TailorDashboardOverviewView.as_view(), name="tailor-overview"),
    path("tailor/earnings/", TailorEarningsView.as_view(), name="tailor-earnings"),
    path("tailor/profile/", TailorProfileSelfView.as_view(), name="tailor-profile-self"),
    path("dashboard/boutique/overview/", BoutiqueDashboardOverviewView.as_view(), name="boutique-overview"),
    path("boutique/profile/", BoutiqueProfileSelfView.as_view(), name="boutique-profile-self"),
    path("dashboard/delivery/overview/", DeliveryDashboardOverviewView.as_view(), name="delivery-overview"),
    path("delivery/profile/", DeliveryProfileSelfView.as_view(), name="delivery-profile-self"),
    # Admin endpoints
    path("admin/overview/", AdminOverviewView.as_view(), name="admin-overview"),
    path("admin/users/", AdminUserListView.as_view(), name="admin-users"),
    path("admin/users/<uuid:user_id>/toggle-active/", AdminToggleUserActiveView.as_view(), name="admin-user-toggle"),
    path("admin/verifications/", AdminVerificationListView.as_view(), name="admin-verifications"),
    path("admin/verifications/review/", AdminReviewVerificationView.as_view(), name="admin-verifications-review"),
    path("admin/orders/<uuid:order_id>/assign-delivery/", AdminAssignDeliveryView.as_view(), name="admin-assign-delivery"),
    path("admin/", include(admin_router.urls)),
]
