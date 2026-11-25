from rest_framework import permissions, viewsets
from apps.accounts.models import AuditLog, UserRole
from apps.accounts.permissions import IsOwnerOrAdmin
from .models import MeasurementProfile
from .serializers import MeasurementProfileSerializer


class MeasurementProfileViewSet(viewsets.ModelViewSet):
    """Strict customer-private measurement profiles."""

    serializer_class = MeasurementProfileSerializer
    permission_classes = [permissions.IsAuthenticated, IsOwnerOrAdmin]

    def get_queryset(self):
        user = self.request.user
        if user.role == UserRole.ADMIN:
            return MeasurementProfile.objects.prefetch_related("values").all()
        return MeasurementProfile.objects.filter(customer=user).prefetch_related("values").order_by("-created_at")

    def perform_create(self, serializer):
        profile = serializer.save()
        AuditLog.objects.create(
            actor=self.request.user,
            action="measurement_profile_created",
            resource_type="measurement_profile",
            resource_id=str(profile.id),
            ip_address=self.request.META.get("REMOTE_ADDR"),
        )
