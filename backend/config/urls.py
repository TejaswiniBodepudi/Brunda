from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView
from apps.core.views import (
    health_check,
    maps_config,
    maps_distance,
    maps_geocode,
    serve_private_media,
    signed_upload_url,
    upload_image,
)

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/v1/health/", health_check, name="api-health"),
    path("api/v1/uploads/image/", upload_image, name="api-upload-image"),
    path("api/v1/uploads/signed-url/", signed_upload_url, name="api-upload-signed-url"),
    path("api/v1/uploads/private-file/", serve_private_media, name="api-private-media"),
    path("api/v1/maps/config/", maps_config, name="api-maps-config"),
    path("api/v1/maps/geocode/", maps_geocode, name="api-maps-geocode"),
    path("api/v1/maps/distance/", maps_distance, name="api-maps-distance"),
    path("api/v1/schema/", SpectacularAPIView.as_view(), name="api-schema"),
    path("api/v1/docs/", SpectacularSwaggerView.as_view(url_name="api-schema"), name="api-docs"),
    path("api/v1/", include("apps.accounts.urls")),
    path("api/v1/catalog/", include("apps.catalog.urls")),
    path("api/v1/measurements/", include("apps.measurements.urls")),
    path("api/v1/orders/", include("apps.orders.urls")),
    path("api/v1/", include("apps.engagement.urls")),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
