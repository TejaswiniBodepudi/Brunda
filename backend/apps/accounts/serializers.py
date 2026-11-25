from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from django.utils.text import slugify
from rest_framework import serializers
from rest_framework_simplejwt.tokens import RefreshToken

from .models import (
    Address,
    AuditLog,
    BoutiqueProfile,
    CustomerProfile,
    DeliveryAgentProfile,
    LanguageCode,
    TailorProfile,
    User,
    UserRole,
)


PUBLIC_REGISTRATION_ROLES = {
    UserRole.CUSTOMER,
    UserRole.TAILOR,
    UserRole.BOUTIQUE,
    UserRole.DELIVERY_AGENT,
}


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            "id",
            "phone",
            "email",
            "full_name",
            "role",
            "preferred_language",
            "city",
            "state",
            "avatar_url",
            "is_phone_verified",
            "is_email_verified",
            "whatsapp_opt_in",
            "sms_opt_in",
            "email_opt_in",
            "created_at",
        ]
        read_only_fields = ["id", "role", "is_phone_verified", "is_email_verified", "created_at"]


class RegisterSerializer(serializers.Serializer):
    phone = serializers.CharField(max_length=20)
    email = serializers.EmailField(required=False, allow_blank=True, allow_null=True)
    full_name = serializers.CharField(max_length=150)
    password = serializers.CharField(write_only=True, min_length=8)
    role = serializers.ChoiceField(
        choices=[
            (UserRole.CUSTOMER, "Customer"),
            (UserRole.TAILOR, "Tailor / SHG Member"),
            (UserRole.BOUTIQUE, "Boutique Partner"),
            (UserRole.DELIVERY_AGENT, "Delivery Agent"),
        ],
        default=UserRole.CUSTOMER,
    )
    preferred_language = serializers.ChoiceField(choices=LanguageCode.choices, default=LanguageCode.TELUGU)
    city = serializers.CharField(max_length=80, default="Guntur")
    state = serializers.CharField(max_length=80, default="Andhra Pradesh")
    business_name = serializers.CharField(max_length=180, required=False, allow_blank=True)

    def validate_phone(self, value: str) -> str:
        cleaned = value.strip()
        if User.objects.filter(phone=cleaned).exists():
            raise serializers.ValidationError("An account with this phone number already exists.")
        return cleaned

    def validate_email(self, value: str | None) -> str | None:
        if not value:
            return None
        cleaned = value.strip().lower()
        if User.objects.filter(email=cleaned).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return cleaned

    def validate_role(self, value: str) -> str:
        if value not in PUBLIC_REGISTRATION_ROLES:
            raise serializers.ValidationError("Selected role cannot be self-registered.")
        return value

    def validate_password(self, value: str) -> str:
        validate_password(value)
        return value

    @transaction.atomic
    def create(self, validated_data: dict) -> User:
        business_name = validated_data.pop("business_name", "").strip()
        password = validated_data.pop("password")
        role = validated_data["role"]
        user = User.objects.create_user(password=password, **validated_data)

        if role == UserRole.CUSTOMER:
            CustomerProfile.objects.create(user=user)
        elif role == UserRole.TAILOR:
            TailorProfile.objects.create(
                user=user,
                display_name=business_name or user.full_name,
                city=user.city,
                state=user.state,
            )
        elif role == UserRole.BOUTIQUE:
            name = business_name or f"{user.full_name} Boutique"
            base_slug = slugify(name) or "boutique"
            slug = f"{base_slug}-{str(user.id)[:8]}"
            BoutiqueProfile.objects.create(
                user=user,
                business_name=name,
                slug=slug,
                city=user.city,
                state=user.state,
            )
        elif role == UserRole.DELIVERY_AGENT:
            DeliveryAgentProfile.objects.create(user=user, city=user.city)

        request = self.context.get("request")
        ip_address = request.META.get("REMOTE_ADDR") if request else None
        AuditLog.objects.create(
            actor=user,
            action="user_registered",
            resource_type="user",
            resource_id=str(user.id),
            ip_address=ip_address,
            metadata={"role": role, "city": user.city},
        )
        return user


class LoginSerializer(serializers.Serializer):
    identifier = serializers.CharField(help_text="Phone number or email address")
    password = serializers.CharField(write_only=True)

    def validate(self, attrs: dict) -> dict:
        identifier = attrs.get("identifier", "").strip()
        password = attrs.get("password", "")

        user = None
        if "@" in identifier:
            matched = User.objects.filter(email__iexact=identifier).first()
            if matched:
                user = authenticate(request=self.context.get("request"), phone=matched.phone, password=password)
        else:
            user = authenticate(request=self.context.get("request"), phone=identifier, password=password)

        if not user:
            raise serializers.ValidationError("Invalid credentials. Please check your phone/email and password.")
        if not user.is_active:
            raise serializers.ValidationError("This account is currently inactive. Contact support.")

        refresh = RefreshToken.for_user(user)
        return {
            "access": str(refresh.access_token),
            "refresh": str(refresh),
            "user": UserSerializer(user).data,
        }


class AddressSerializer(serializers.ModelSerializer):
    class Meta:
        model = Address
        fields = [
            "id",
            "label",
            "recipient_name",
            "phone",
            "line1",
            "line2",
            "landmark",
            "area",
            "city",
            "state",
            "pincode",
            "latitude",
            "longitude",
            "is_default",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]

    def create(self, validated_data: dict) -> Address:
        user = self.context["request"].user
        if validated_data.get("is_default"):
            Address.objects.filter(user=user, is_default=True).update(is_default=False)
        return Address.objects.create(user=user, **validated_data)


class TailorPublicSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(source="user.full_name", read_only=True)
    avatar_url = serializers.CharField(source="user.avatar_url", read_only=True)
    shg_name = serializers.CharField(source="shg.name", read_only=True, default=None)
    shg_name_te = serializers.CharField(source="shg.name_te", read_only=True, default=None)

    class Meta:
        model = TailorProfile
        fields = [
            "id",
            "full_name",
            "avatar_url",
            "shg_name",
            "shg_name_te",
            "display_name",
            "display_name_te",
            "bio",
            "bio_te",
            "experience_years",
            "specialties",
            "portfolio_images",
            "service_area",
            "city",
            "state",
            "availability",
            "starting_price_inr",
            "average_turnaround_days",
            "rating_avg",
            "reviews_count",
            "completed_orders_count",
            "verification_status",
        ]


class BoutiquePublicSerializer(serializers.ModelSerializer):
    class Meta:
        model = BoutiqueProfile
        fields = [
            "id",
            "business_name",
            "business_name_te",
            "slug",
            "description",
            "logo_url",
            "cover_image_url",
            "address_line",
            "city",
            "state",
            "opening_hours",
            "rating_avg",
            "reviews_count",
            "verification_status",
        ]
