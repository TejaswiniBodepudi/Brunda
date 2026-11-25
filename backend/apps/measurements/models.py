from django.db import models
from apps.accounts.models import User
from apps.core.models import UUIDTimeStampedModel


class MeasurementProfile(UUIDTimeStampedModel):
    class UnitChoice(models.TextChoices):
        INCHES = "inches", "Inches"
        CM = "cm", "Centimeters"

    class CaptureMethod(models.TextChoices):
        SELF = "self", "Self Measured"
        SAMPLE_GARMENT = "sample_garment", "Measured from Sample Garment"
        HOME_ASSISTED = "home_assisted", "Home Measurement Assistance"
        TAILOR_VERIFIED = "tailor_verified", "Tailor Verified"

    customer = models.ForeignKey(User, on_delete=models.CASCADE, related_name="measurement_profiles")
    profile_name = models.CharField(max_length=120)
    garment_type = models.CharField(max_length=80, db_index=True)
    unit = models.CharField(max_length=10, choices=UnitChoice.choices, default=UnitChoice.INCHES)
    capture_method = models.CharField(max_length=30, choices=CaptureMethod.choices, default=CaptureMethod.SELF)
    is_default = models.BooleanField(default=False)
    is_verified = models.BooleanField(default=False)
    notes = models.TextField(blank=True)

    class Meta:
        indexes = [models.Index(fields=["customer", "garment_type"])]

    def __str__(self) -> str:
        return f"{self.customer.full_name} - {self.profile_name} ({self.garment_type})"


class MeasurementValue(UUIDTimeStampedModel):
    profile = models.ForeignKey(MeasurementProfile, on_delete=models.CASCADE, related_name="values")
    metric_key = models.CharField(max_length=60)  # e.g., bust, waist, shoulder, sleeve_length
    label_en = models.CharField(max_length=80)
    label_te = models.CharField(max_length=80, blank=True)
    value = models.DecimalField(max_digits=6, decimal_places=2)

    class Meta:
        unique_together = [("profile", "metric_key")]

    def __str__(self) -> str:
        return f"{self.metric_key}: {self.value}"
