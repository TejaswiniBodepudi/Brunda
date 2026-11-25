from django.contrib import admin
from .models import (
    Commission,
    Delivery,
    Order,
    OrderAssignment,
    OrderItem,
    OrderStatusHistory,
    Payment,
    Payout,
    Refund,
)

admin.site.register(Order)
admin.site.register(OrderItem)
admin.site.register(OrderStatusHistory)
admin.site.register(OrderAssignment)
admin.site.register(Payment)
admin.site.register(Refund)
admin.site.register(Commission)
admin.site.register(Payout)
admin.site.register(Delivery)
