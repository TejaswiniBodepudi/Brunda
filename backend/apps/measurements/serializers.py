from django.db import transaction
from rest_framework import serializers
from .models import MeasurementProfile, MeasurementValue


class MeasurementValueSerializer(serializers.ModelSerializer):
    class Meta:
        model = MeasurementValue
        fields = ["id", "metric_key", "label_en", "label_te", "value"]


class MeasurementProfileSerializer(serializers.ModelSerializer):
    values = MeasurementValueSerializer(many=True)

    class Meta:
        model = MeasurementProfile
        fields = [
            "id",
            "profile_name",
            "garment_type",
            "unit",
            "capture_method",
            "is_default",
            "is_verified",
            "notes",
            "values",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "is_verified", "created_at", "updated_at"]

    @transaction.atomic
    def create(self, validated_data: dict) -> MeasurementProfile:
        values_data = validated_data.pop("values", [])
        customer = self.context["request"].user
        if validated_data.get("is_default"):
            MeasurementProfile.objects.filter(customer=customer, is_default=True).update(is_default=False)
        profile = MeasurementProfile.objects.create(customer=customer, **validated_data)
        for v in values_data:
            MeasurementValue.objects.create(profile=profile, **v)
        return profile

    @transaction.atomic
    def update(self, instance: MeasurementProfile, validated_data: dict) -> MeasurementProfile:
        values_data = validated_data.pop("values", None)
        for attr, val in validated_data.items():
            setattr(instance, attr, val)
        instance.save()
        if values_data is not None:
            instance.values.all().delete()
            for v in values_data:
                MeasurementValue.objects.create(profile=instance, **v)
        return instance
