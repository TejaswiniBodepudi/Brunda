from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView
from apps.core.views import health_check, upload_image

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/v1/health/", health_check, name="api-health"),
    path("api/v1/uploads/image/", upload_image, name="api-upload-image"),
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
