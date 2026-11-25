from django.contrib import admin
from .models import MeasurementProfile, MeasurementValue

admin.site.register(MeasurementProfile)
admin.site.register(MeasurementValue)
