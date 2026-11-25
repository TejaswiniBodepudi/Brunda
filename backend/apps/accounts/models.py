import uuid
from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.core.validators import RegexValidator
from django.db import models
from apps.core.models import UUIDTimeStampedModel


PHONE_VALIDATOR = RegexValidator(
    regex=r"^\+?[0-9]{10,15}$",
    message="Enter a valid phone number with 10 to 15 digits.",
)


class UserRole(models.TextChoices):
    CUSTOMER = "customer", "Customer"
    TAILOR = "tailor", "Tailor / SHG Member"
    BOUTIQUE = "boutique", "Boutique Partner"
    DELIVERY_AGENT = "delivery_agent", "Delivery Agent"
    ADMIN = "admin", "Administrator"


class LanguageCode(models.TextChoices):
    ENGLISH = "en", "English"
    TELUGU = "te", "Telugu"
    HINDI = "hi", "Hindi"


class VerificationStatus(models.TextChoices):
    PENDING = "pending", "Pending Verification"
    VERIFIED = "verified", "Verified"
    REJECTED = "rejected", "Rejected"
    SUSPENDED = "suspended", "Suspended"


class UserManager(BaseUserManager):
    """Custom manager for phone-first TEJSTITCH user accounts."""

    def create_user(self, phone: str, password: str | None = None, **extra_fields):
        if not phone:
            raise ValueError("Phone number is required.")
        email = extra_fields.get("email")
        if email:
            extra_fields["email"] = self.normalize_email(email)
        else:
            extra_fields["email"] = None

        user = self.model(phone=phone.strip(), **extra_fields)
        if password:
            user.set_password(password)
        else:
            user.set_unusable_password()
        user.save(using=self._db)
        return user

    def create_superuser(self, phone: str, password: str, **extra_fields):
        extra_fields.setdefault("role", UserRole.ADMIN)
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("is_active", True)
        if not password:
            raise ValueError("Superuser must have a password.")
        return self.create_user(phone=phone, password=password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin, UUIDTimeStampedModel):
    """Primary TEJSTITCH user account with server-enforced role."""

    phone = models.CharField(max_length=20, unique=True, validators=[PHONE_VALIDATOR], db_index=True)
    email = models.EmailField(unique=True, null=True, blank=True, db_index=True)
    full_name = models.CharField(max_length=150)
    role = models.CharField(max_length=24, choices=UserRole.choices, default=UserRole.CUSTOMER, db_index=True)
    preferred_language = models.CharField(max_length=8, choices=LanguageCode.choices, default=LanguageCode.TELUGU)
    city = models.CharField(max_length=80, default="Guntur", db_index=True)
    state = models.CharField(max_length=80, default="Andhra Pradesh")
    avatar_url = models.URLField(blank=True)

    is_phone_verified = models.BooleanField(default=False)
    is_email_verified = models.BooleanField(default=False)
    whatsapp_opt_in = models.BooleanField(default=False)
    sms_opt_in = models.BooleanField(default=False)
    email_opt_in = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)

    objects = UserManager()

    USERNAME_FIELD = "phone"
    REQUIRED_FIELDS = ["full_name"]

    class Meta:
        indexes = [
            models.Index(fields=["role", "city"]),
            models.Index(fields=["is_active", "role"]),
        ]

    def __str__(self) -> str:
        return f"{self.full_name} ({self.role})"


class CustomerProfile(UUIDTimeStampedModel):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="customer_profile")
    home_measurement_requested = models.BooleanField(default=False)
    loyalty_points = models.PositiveIntegerField(default=0)
    notes = models.TextField(blank=True)

    def __str__(self) -> str:
        return f"Customer: {self.user.full_name}"


class SHGProfile(UUIDTimeStampedModel):
    """Self-Help Group cluster supporting women tailors in Guntur and expanding cities."""

    name = models.CharField(max_length=180)
    name_te = models.CharField(max_length=180, blank=True)
    registration_number = models.CharField(max_length=100, unique=True)
    leader_name = models.CharField(max_length=150)
    leader_phone = models.CharField(max_length=20, validators=[PHONE_VALIDATOR])
    ward_or_area = models.CharField(max_length=120, blank=True)
    city = models.CharField(max_length=80, default="Guntur", db_index=True)
    state = models.CharField(max_length=80, default="Andhra Pradesh")
    member_count = models.PositiveIntegerField(default=1)
    assisted_onboarding = models.BooleanField(default=True)
    verification_status = models.CharField(
        max_length=20, choices=VerificationStatus.choices, default=VerificationStatus.PENDING, db_index=True
    )

    class Meta:
        indexes = [models.Index(fields=["city", "verification_status"])]

    def __str__(self) -> str:
        return f"SHG: {self.name} ({self.city})"


class TailorProfile(UUIDTimeStampedModel):
    class AvailabilityStatus(models.TextChoices):
        AVAILABLE = "available", "Available"
        BUSY = "busy", "Busy"
        OFFLINE = "offline", "Not Taking Orders"

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="tailor_profile")
    shg = models.ForeignKey(SHGProfile, on_delete=models.SET_NULL, null=True, blank=True, related_name="tailors")
    display_name = models.CharField(max_length=150)
    display_name_te = models.CharField(max_length=150, blank=True)
    bio = models.TextField(blank=True)
    bio_te = models.TextField(blank=True)
    experience_years = models.PositiveSmallIntegerField(default=1)
    specialties = models.JSONField(default=list, blank=True)
    portfolio_images = models.JSONField(default=list, blank=True)
    service_area = models.CharField(max_length=120, default="Brodipet, Guntur")
    city = models.CharField(max_length=80, default="Guntur", db_index=True)
    state = models.CharField(max_length=80, default="Andhra Pradesh")
    availability = models.CharField(
        max_length=20, choices=AvailabilityStatus.choices, default=AvailabilityStatus.AVAILABLE, db_index=True
    )
    starting_price_inr = models.DecimalField(max_digits=10, decimal_places=2, default=450)
    average_turnaround_days = models.PositiveSmallIntegerField(default=4)
    rating_avg = models.DecimalField(max_digits=3, decimal_places=2, default=0)
    reviews_count = models.PositiveIntegerField(default=0)
    completed_orders_count = models.PositiveIntegerField(default=0)
    verification_status = models.CharField(
        max_length=20, choices=VerificationStatus.choices, default=VerificationStatus.PENDING, db_index=True
    )
    upi_id = models.CharField(max_length=100, blank=True)
    assisted_by_shg_coordinator = models.BooleanField(default=False)
    working_hours = models.CharField(max_length=120, default="9:30 AM - 7:00 PM")
    weekly_availability = models.JSONField(default=dict, blank=True)
    max_active_orders = models.PositiveSmallIntegerField(default=8)
    portfolio_items = models.JSONField(default=list, blank=True)

    class Meta:
        indexes = [
            models.Index(fields=["city", "verification_status", "availability"]),
            models.Index(fields=["rating_avg"]),
        ]

    def __str__(self) -> str:
        return f"Tailor: {self.display_name} ({self.city})"


class BoutiqueProfile(UUIDTimeStampedModel):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="boutique_profile")
    business_name = models.CharField(max_length=180)
    business_name_te = models.CharField(max_length=180, blank=True)
    slug = models.SlugField(max_length=180, unique=True)
    description = models.TextField(blank=True)
    logo_url = models.URLField(blank=True)
    cover_image_url = models.URLField(blank=True)
    address_line = models.CharField(max_length=255, blank=True)
    city = models.CharField(max_length=80, default="Guntur", db_index=True)
    state = models.CharField(max_length=80, default="Andhra Pradesh")
    gst_number = models.CharField(max_length=32, blank=True)
    opening_hours = models.CharField(max_length=100, default="10:00 AM - 8:30 PM")
    contact_phone = models.CharField(max_length=20, blank=True)
    contact_email = models.EmailField(blank=True)
    rating_avg = models.DecimalField(max_digits=3, decimal_places=2, default=0)
    reviews_count = models.PositiveIntegerField(default=0)
    verification_status = models.CharField(
        max_length=20, choices=VerificationStatus.choices, default=VerificationStatus.PENDING, db_index=True
    )

    class Meta:
        indexes = [models.Index(fields=["city", "verification_status"])]

    def __str__(self) -> str:
        return f"Boutique: {self.business_name}"


class DeliveryAgentProfile(UUIDTimeStampedModel):
    class DutyStatus(models.TextChoices):
        AVAILABLE = "available", "Available"
        ON_DELIVERY = "on_delivery", "On Delivery"
        OFFLINE = "offline", "Offline"

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="delivery_profile")
    vehicle_type = models.CharField(max_length=50, default="Two-Wheeler")
    vehicle_number = models.CharField(max_length=32, blank=True)
    service_zones = models.JSONField(default=list, blank=True)
    city = models.CharField(max_length=80, default="Guntur", db_index=True)
    duty_status = models.CharField(max_length=20, choices=DutyStatus.choices, default=DutyStatus.OFFLINE)
    total_deliveries = models.PositiveIntegerField(default=0)
    rating_avg = models.DecimalField(max_digits=3, decimal_places=2, default=0)
    verification_status = models.CharField(
        max_length=20, choices=VerificationStatus.choices, default=VerificationStatus.PENDING, db_index=True
    )

    def __str__(self) -> str:
        return f"Delivery: {self.user.full_name} ({self.city})"


class Address(UUIDTimeStampedModel):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="addresses")
    label = models.CharField(max_length=50, default="Home")
    recipient_name = models.CharField(max_length=150)
    phone = models.CharField(max_length=20, validators=[PHONE_VALIDATOR])
    line1 = models.CharField(max_length=255)
    line2 = models.CharField(max_length=255, blank=True)
    landmark = models.CharField(max_length=150, blank=True)
    area = models.CharField(max_length=120, blank=True)
    city = models.CharField(max_length=80, default="Guntur", db_index=True)
    state = models.CharField(max_length=80, default="Andhra Pradesh")
    pincode = models.CharField(max_length=10, db_index=True)
    latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    is_default = models.BooleanField(default=False)

    class Meta:
        indexes = [models.Index(fields=["user", "is_default"])]

    def __str__(self) -> str:
        return f"{self.label} - {self.city} ({self.pincode})"


class VerificationDocument(UUIDTimeStampedModel):
    class DocumentType(models.TextChoices):
        AADHAAR_MASKED = "aadhaar_masked", "Masked ID"
        PAN = "pan", "PAN Card"
        SHG_CERTIFICATE = "shg_certificate", "SHG Registration"
        SHOP_LICENSE = "shop_license", "Shop / Boutique License"
        DRIVING_LICENSE = "driving_license", "Driving License"

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="verification_documents")
    document_type = models.CharField(max_length=40, choices=DocumentType.choices)
    document_url = models.URLField(blank=True)
    document_number_last4 = models.CharField(max_length=8, blank=True)
    status = models.CharField(max_length=20, choices=VerificationStatus.choices, default=VerificationStatus.PENDING)
    reviewed_by = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True, related_name="reviewed_documents"
    )
    reviewed_at = models.DateTimeField(null=True, blank=True)
    rejection_reason = models.TextField(blank=True)

    def __str__(self) -> str:
        return f"{self.user.full_name} - {self.document_type} ({self.status})"


class AuditLog(models.Model):
    """Immutable audit log for security-sensitive actions and status changes."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    actor = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name="audit_logs")
    action = models.CharField(max_length=120, db_index=True)
    resource_type = models.CharField(max_length=80, db_index=True)
    resource_id = models.CharField(max_length=80, blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["resource_type", "resource_id"])]

    def __str__(self) -> str:
        return f"{self.action} on {self.resource_type}:{self.resource_id}"
