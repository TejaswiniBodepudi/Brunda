from rest_framework.permissions import BasePermission
from .models import UserRole


class HasRole(BasePermission):
    allowed_roles: tuple[str, ...] = ()

    def has_permission(self, request, view) -> bool:
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and user.is_active
            and (user.role in self.allowed_roles or user.role == UserRole.ADMIN)
        )


class IsCustomer(HasRole):
    allowed_roles = (UserRole.CUSTOMER,)


class IsTailor(HasRole):
    allowed_roles = (UserRole.TAILOR,)


class IsBoutique(HasRole):
    allowed_roles = (UserRole.BOUTIQUE,)


class IsDeliveryAgent(HasRole):
    allowed_roles = (UserRole.DELIVERY_AGENT,)


class IsAdminRole(BasePermission):
    def has_permission(self, request, view) -> bool:
        user = request.user
        return bool(user and user.is_authenticated and user.is_active and user.role == UserRole.ADMIN)


class IsOwnerOrAdmin(BasePermission):
    """Object-level guard verifying ownership via user or customer field."""

    def has_object_permission(self, request, view, obj) -> bool:
        user = request.user
        if not (user and user.is_authenticated and user.is_active):
            return False
        if user.role == UserRole.ADMIN:
            return True
        owner = getattr(obj, "user", None) or getattr(obj, "customer", None)
        return owner == user
