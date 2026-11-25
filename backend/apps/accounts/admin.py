from django.contrib import admin
from .models import (
    Address,
    AuditLog,
    BoutiqueProfile,
    CustomerProfile,
    DeliveryAgentProfile,
    SHGProfile,
    TailorProfile,
    User,
    VerificationDocument,
)

admin.site.register(User)
admin.site.register(CustomerProfile)
admin.site.register(SHGProfile)
admin.site.register(TailorProfile)
admin.site.register(BoutiqueProfile)
admin.site.register(DeliveryAgentProfile)
admin.site.register(Address)
admin.site.register(VerificationDocument)
admin.site.register(AuditLog)
