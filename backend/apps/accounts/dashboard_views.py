from decimal import Decimal
from django.db.models import Count, Sum
from django.db.models.functions import TruncDate
from django.utils import timezone
from rest_framework import generics, permissions, status, viewsets
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.catalog.models import Product, ProductVariant, ServiceCategory, Wishlist
from apps.catalog.serializers import ServiceCategorySerializer
from apps.engagement.models import Notification
from apps.engagement.services import notify_user
from apps.measurements.models import MeasurementProfile
from apps.orders.models import Commission, Delivery, Order, OrderStatus, Payment, Payout
from .models import (
    Address,
    AuditLog,
    BoutiqueProfile,
    DeliveryAgentProfile,
    SHGProfile,
    TailorProfile,
    User,
    UserRole,
    VerificationStatus,
)
from .permissions import IsAdminRole, IsBoutique, IsCustomer, IsDeliveryAgent, IsTailor
from .serializers import UserSerializer


def _require_profile(user, attr: str, label: str):
    profile = getattr(user, attr, None)
    if profile is None:
        raise PermissionDenied(f"A {label} profile is required for this endpoint.")
    return profile


class CustomerDashboardOverviewView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsCustomer]

    def get(self, request):
        user = request.user
        orders = Order.objects.filter(customer=user)
        active_statuses = {
            OrderStatus.PLACED,
            OrderStatus.PENDING_PAYMENT,
            OrderStatus.PAYMENT_FAILED,
            OrderStatus.PAYMENT_CONFIRMED,
            OrderStatus.ORDER_CONFIRMED,
            OrderStatus.PROCESSING,
            OrderStatus.REQUESTED,
            OrderStatus.QUOTATION_SENT,
            OrderStatus.CUSTOMER_APPROVED,
            OrderStatus.ACCEPTED,
            OrderStatus.MATERIAL_PENDING,
            OrderStatus.STITCHING_IN_PROGRESS,
            OrderStatus.STITCHING_STARTED,
            OrderStatus.QUALITY_CHECK,
            OrderStatus.PICKUP_SCHEDULED,
            OrderStatus.OUT_FOR_DELIVERY,
        }
        ready_statuses = {OrderStatus.READY_FOR_PICKUP, OrderStatus.OUT_FOR_DELIVERY}

        addresses_count = Address.objects.filter(user=user).count()
        measurements_count = MeasurementProfile.objects.filter(customer=user).count()
        completed_fields = sum(
            [
                1 if user.full_name else 0,
                1 if user.email else 0,
                1 if addresses_count > 0 else 0,
                1 if measurements_count > 0 else 0,
            ]
        )

        return Response(
            {
                "profile_completion_percent": int((completed_fields / 4) * 100),
                "active_orders_count": orders.filter(status__in=active_statuses).count(),
                "ready_to_deliver_count": orders.filter(status__in=ready_statuses).count(),
                "completed_orders_count": orders.filter(status__in={OrderStatus.DELIVERED, OrderStatus.COMPLETED}).count(),
                "measurements_count": measurements_count,
                "addresses_count": addresses_count,
                "wishlist_count": Wishlist.objects.filter(user=user).count(),
                "unread_notifications_count": Notification.objects.filter(recipient=user, is_read=False).count(),
            }
        )


class TailorDashboardOverviewView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsTailor]

    def get(self, request):
        tailor = _require_profile(request.user, "tailor_profile", "tailor")
        orders = Order.objects.filter(tailor=tailor)
        today = timezone.localdate()
        month_start = today.replace(day=1)

        in_progress_statuses = {
            OrderStatus.ACCEPTED,
            OrderStatus.TAILOR_ACCEPTED,
            OrderStatus.MATERIAL_PENDING,
            OrderStatus.MEASUREMENT_CONFIRMED,
            OrderStatus.STITCHING_IN_PROGRESS,
            OrderStatus.STITCHING_STARTED,
            OrderStatus.QUALITY_CHECK,
            OrderStatus.QUALITY_INSPECTION,
        }
        completed_statuses = {OrderStatus.DELIVERED, OrderStatus.COMPLETED}

        month_net = (
            Commission.objects.filter(
                order__tailor=tailor,
                order__status__in=completed_statuses,
                created_at__date__gte=month_start,
            ).aggregate(total=Sum("partner_net_inr"))["total"]
            or Decimal("0.00")
        )

        upcoming = list(
            orders.filter(
                status__in=in_progress_statuses | {OrderStatus.CUSTOMER_APPROVED, OrderStatus.READY_FOR_PICKUP},
                estimated_due_date__isnull=False,
            )
            .order_by("estimated_due_date")
            .values("id", "order_number", "garment_type", "estimated_due_date", "status")[:5]
        )

        return Response(
            {
                "today_orders_count": orders.filter(created_at__date=today).count(),
                "new_requests_count": orders.filter(status__in={OrderStatus.REQUESTED, OrderStatus.PLACED}).count(),
                "pending_quotations_count": orders.filter(status=OrderStatus.QUOTATION_SENT).count(),
                "in_progress_count": orders.filter(status__in=in_progress_statuses).count(),
                "completed_orders_count": orders.filter(status__in=completed_statuses).count(),
                "monthly_earnings_inr": str(month_net),
                "rating_avg": str(tailor.rating_avg),
                "reviews_count": tailor.reviews_count,
                "verification_status": tailor.verification_status,
                "upcoming_deadlines": upcoming,
            }
        )


class TailorEarningsView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsTailor]

    def get(self, request):
        tailor = _require_profile(request.user, "tailor_profile", "tailor")
        completed_statuses = {OrderStatus.DELIVERED, OrderStatus.COMPLETED}
        commissions = Commission.objects.filter(
            order__tailor=tailor, order__status__in=completed_statuses
        ).select_related("order")

        agg = commissions.aggregate(
            gross=Sum("gross_amount_inr"),
            fee=Sum("platform_fee_inr"),
            net=Sum("partner_net_inr"),
        )
        payouts = Payout.objects.filter(recipient_user=request.user).order_by("-created_at")
        paid_out = payouts.filter(status=Payout.PayoutStatus.PAID).aggregate(t=Sum("amount_inr"))["t"] or Decimal("0.00")
        net_total = agg["net"] or Decimal("0.00")
        pending_payout = max(Decimal("0.00"), net_total - paid_out)

        transactions = [
            {
                "order_id": str(c.order.id),
                "order_number": c.order.order_number,
                "gross_amount_inr": str(c.gross_amount_inr),
                "platform_fee_inr": str(c.platform_fee_inr),
                "partner_net_inr": str(c.partner_net_inr),
                "status": c.order.status,
                "created_at": c.created_at.isoformat(),
            }
            for c in commissions.order_by("-created_at")[:30]
        ]

        return Response(
            {
                "total_completed_gross_inr": str(agg["gross"] or Decimal("0.00")),
                "total_commission_inr": str(agg["fee"] or Decimal("0.00")),
                "total_net_earnings_inr": str(net_total),
                "completed_payouts_inr": str(paid_out),
                "pending_payments_inr": str(pending_payout),
                "transactions": transactions,
                "payouts": [
                    {
                        "id": str(p.id),
                        "amount_inr": str(p.amount_inr),
                        "status": p.status,
                        "reference_number": p.reference_number,
                        "paid_at": p.paid_at.isoformat() if p.paid_at else None,
                    }
                    for p in payouts[:20]
                ],
            }
        )


class TailorProfileSelfView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsTailor]

    def _serialize(self, t: TailorProfile) -> dict:
        return {
            "id": str(t.id),
            "display_name": t.display_name,
            "display_name_te": t.display_name_te,
            "bio": t.bio,
            "bio_te": t.bio_te,
            "experience_years": t.experience_years,
            "specialties": t.specialties,
            "service_area": t.service_area,
            "city": t.city,
            "availability": t.availability,
            "starting_price_inr": str(t.starting_price_inr),
            "average_turnaround_days": t.average_turnaround_days,
            "working_hours": t.working_hours,
            "weekly_availability": t.weekly_availability,
            "max_active_orders": t.max_active_orders,
            "portfolio_images": t.portfolio_images,
            "portfolio_items": t.portfolio_items,
            "avatar_url": t.user.avatar_url,
            "shg_name": t.shg.name if t.shg else None,
            "verification_status": t.verification_status,
            "upi_id": t.upi_id,
        }

    def get(self, request):
        return Response(self._serialize(_require_profile(request.user, "tailor_profile", "tailor")))

    def patch(self, request):
        t = _require_profile(request.user, "tailor_profile", "tailor")
        editable = [
            "display_name",
            "display_name_te",
            "bio",
            "bio_te",
            "experience_years",
            "specialties",
            "service_area",
            "city",
            "availability",
            "starting_price_inr",
            "average_turnaround_days",
            "working_hours",
            "weekly_availability",
            "max_active_orders",
            "portfolio_images",
            "portfolio_items",
            "upi_id",
        ]
        for field in editable:
            if field in request.data:
                setattr(t, field, request.data[field])
        if "avatar_url" in request.data:
            request.user.avatar_url = request.data["avatar_url"]
            request.user.save(update_fields=["avatar_url", "updated_at"])
        t.save()
        return Response(self._serialize(t))


class BoutiqueDashboardOverviewView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsBoutique]

    def get(self, request):
        boutique = _require_profile(request.user, "boutique_profile", "boutique")
        products = Product.objects.filter(boutique=boutique)
        out_of_stock_products = (
            products.filter(variants__stock_quantity=0).distinct().count()
        )
        orders = Order.objects.filter(boutique=boutique)
        sales_total = (
            orders.filter(
                status__in={OrderStatus.DELIVERED, OrderStatus.COMPLETED},
                id__in=Payment.objects.filter(status=Payment.PaymentStatus.PAID).values("order_id"),
            ).aggregate(t=Sum("total_inr"))["t"]
            or Decimal("0.00")
        )
        return Response(
            {
                "total_products": products.count(),
                "active_products": products.filter(is_active=True).count(),
                "out_of_stock_products": out_of_stock_products,
                "new_orders_count": orders.filter(
                    status__in={OrderStatus.PLACED, OrderStatus.PAYMENT_CONFIRMED, OrderStatus.PAYMENT_VERIFIED, OrderStatus.ORDER_CONFIRMED}
                ).count(),
                "processing_orders_count": orders.filter(
                    status__in={OrderStatus.ACCEPTED, OrderStatus.PROCESSING, OrderStatus.READY_FOR_PICKUP, OrderStatus.PICKUP_SCHEDULED}
                ).count(),
                "total_sales_inr": str(sales_total),
                "verification_status": boutique.verification_status,
            }
        )


class BoutiqueProfileSelfView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsBoutique]

    def _serialize(self, b: BoutiqueProfile) -> dict:
        return {
            "id": str(b.id),
            "business_name": b.business_name,
            "business_name_te": b.business_name_te,
            "slug": b.slug,
            "description": b.description,
            "logo_url": b.logo_url,
            "cover_image_url": b.cover_image_url,
            "address_line": b.address_line,
            "city": b.city,
            "state": b.state,
            "opening_hours": b.opening_hours,
            "contact_phone": b.contact_phone or b.user.phone,
            "contact_email": b.contact_email or (b.user.email or ""),
            "gst_number": b.gst_number,
            "verification_status": b.verification_status,
        }

    def get(self, request):
        return Response(self._serialize(_require_profile(request.user, "boutique_profile", "boutique")))

    def patch(self, request):
        b = _require_profile(request.user, "boutique_profile", "boutique")
        for field in [
            "business_name",
            "business_name_te",
            "description",
            "logo_url",
            "cover_image_url",
            "address_line",
            "city",
            "state",
            "opening_hours",
            "contact_phone",
            "contact_email",
            "gst_number",
        ]:
            if field in request.data:
                setattr(b, field, request.data[field])
        b.save()
        return Response(self._serialize(b))


class DeliveryDashboardOverviewView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsDeliveryAgent]

    def get(self, request):
        agent = _require_profile(request.user, "delivery_profile", "delivery agent")
        deliveries = Delivery.objects.filter(agent=agent)
        today = timezone.localdate()
        completed = deliveries.filter(status=Delivery.DeliveryStatus.DELIVERED)
        earnings = completed.aggregate(t=Sum("delivery_fee_inr"))["t"] or Decimal("0.00")
        return Response(
            {
                "today_assignments_count": deliveries.filter(created_at__date=today).count(),
                "pending_pickups_count": deliveries.filter(
                    status__in={Delivery.DeliveryStatus.ASSIGNED, Delivery.DeliveryStatus.PICKUP_SCHEDULED, Delivery.DeliveryStatus.ARRIVED_PICKUP}
                ).count(),
                "items_to_deliver_count": deliveries.filter(
                    status__in={Delivery.DeliveryStatus.PICKED_UP, Delivery.DeliveryStatus.OUT_FOR_DELIVERY, Delivery.DeliveryStatus.ARRIVED_DESTINATION}
                ).count(),
                "completed_deliveries_count": completed.count(),
                "earnings_inr": str(earnings),
                "duty_status": agent.duty_status,
                "verification_status": agent.verification_status,
            }
        )


class DeliveryProfileSelfView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsDeliveryAgent]

    def get(self, request):
        d = _require_profile(request.user, "delivery_profile", "delivery agent")
        return Response(
            {
                "id": str(d.id),
                "vehicle_type": d.vehicle_type,
                "vehicle_number": d.vehicle_number,
                "service_zones": d.service_zones,
                "city": d.city,
                "duty_status": d.duty_status,
                "total_deliveries": d.total_deliveries,
                "verification_status": d.verification_status,
            }
        )

    def patch(self, request):
        d = _require_profile(request.user, "delivery_profile", "delivery agent")
        for field in ["vehicle_type", "vehicle_number", "service_zones", "city", "duty_status"]:
            if field in request.data:
                setattr(d, field, request.data[field])
        d.save()
        return self.get(request)


class AdminOverviewView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsAdminRole]

    def get(self, request):
        total_orders = Order.objects.count()
        completed_orders = Order.objects.filter(status__in={OrderStatus.DELIVERED, OrderStatus.COMPLETED})
        active_orders = Order.objects.exclude(
            status__in={
                OrderStatus.DELIVERED,
                OrderStatus.COMPLETED,
                OrderStatus.CANCELLED,
                OrderStatus.REJECTED,
                OrderStatus.PAYMENT_FAILED,
                OrderStatus.REFUNDED,
            }
        )
        gmv = (
            completed_orders.exclude(status__in={OrderStatus.PENDING_PAYMENT, OrderStatus.PAYMENT_FAILED, OrderStatus.REFUNDED})
            .aggregate(t=Sum("total_inr"))["t"]
            or Decimal("0.00")
        )
        commission_total = (
            Commission.objects.filter(order__status__in={OrderStatus.DELIVERED, OrderStatus.COMPLETED}).aggregate(
                t=Sum("platform_fee_inr")
            )["t"]
            or Decimal("0.00")
        )
        pending_verifications = (
            TailorProfile.objects.filter(verification_status=VerificationStatus.PENDING).count()
            + BoutiqueProfile.objects.filter(verification_status=VerificationStatus.PENDING).count()
            + SHGProfile.objects.filter(verification_status=VerificationStatus.PENDING).count()
            + DeliveryAgentProfile.objects.filter(verification_status=VerificationStatus.PENDING).count()
        )

        orders_by_day = list(
            Order.objects.annotate(day=TruncDate("created_at"))
            .values("day")
            .annotate(count=Count("id"), revenue=Sum("total_inr"))
            .order_by("day")[:14]
        )
        orders_by_status = list(Order.objects.values("status").annotate(count=Count("id")).order_by("-count"))
        top_tailors = list(
            TailorProfile.objects.order_by("-completed_orders_count", "-rating_avg").values(
                "id", "display_name", "city", "completed_orders_count", "rating_avg", "verification_status"
            )[:5]
        )
        recent_audits = list(
            AuditLog.objects.select_related("actor")
            .order_by("-created_at")
            .values("id", "action", "resource_type", "resource_id", "created_at", "actor__full_name")[:10]
        )

        return Response(
            {
                "total_customers": User.objects.filter(role=UserRole.CUSTOMER).count(),
                "total_tailors": TailorProfile.objects.count(),
                "total_boutiques": BoutiqueProfile.objects.count(),
                "total_delivery_agents": DeliveryAgentProfile.objects.count(),
                "pending_verifications": pending_verifications,
                "total_orders": total_orders,
                "active_orders": active_orders.count(),
                "completed_orders": completed_orders.count(),
                "platform_gmv_inr": str(gmv),
                "platform_commission_inr": str(commission_total),
                "analytics": {
                    "orders_by_day": [
                        {
                            "day": str(row["day"]),
                            "count": row["count"],
                            "revenue_inr": str(row["revenue"] or Decimal("0.00")),
                        }
                        for row in orders_by_day
                    ],
                    "orders_by_status": orders_by_status,
                    "top_tailors": top_tailors,
                },
                "recent_audits": recent_audits,
            }
        )


class AdminUserListView(generics.ListAPIView):
    permission_classes = [permissions.IsAuthenticated, IsAdminRole]
    serializer_class = UserSerializer
    filterset_fields = ["role", "is_active", "city"]
    search_fields = ["full_name", "phone", "email", "city"]

    def get_queryset(self):
        return User.objects.all().order_by("-created_at")


class AdminToggleUserActiveView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsAdminRole]

    def post(self, request, user_id):
        target = User.objects.filter(id=user_id).first()
        if not target:
            return Response({"detail": "User not found."}, status=status.HTTP_404_NOT_FOUND)
        if target == request.user:
            return Response({"detail": "Administrators cannot suspend their own account."}, status=status.HTTP_400_BAD_REQUEST)

        target.is_active = not target.is_active
        target.save(update_fields=["is_active", "updated_at"])
        AuditLog.objects.create(
            actor=request.user,
            action="user_status_toggled",
            resource_type="user",
            resource_id=str(target.id),
            metadata={"is_active": target.is_active},
        )
        return Response({"id": str(target.id), "is_active": target.is_active}, status=status.HTTP_200_OK)


class AdminVerificationListView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsAdminRole]

    def get(self, request):
        tailors = [
            {
                "entity_type": "tailor",
                "id": str(t.id),
                "name": t.display_name,
                "city": t.city,
                "phone": t.user.phone,
                "verification_status": t.verification_status,
            }
            for t in TailorProfile.objects.select_related("user").order_by("-created_at")
        ]
        boutiques = [
            {
                "entity_type": "boutique",
                "id": str(b.id),
                "name": b.business_name,
                "city": b.city,
                "phone": b.user.phone,
                "verification_status": b.verification_status,
            }
            for b in BoutiqueProfile.objects.select_related("user").order_by("-created_at")
        ]
        shgs = [
            {
                "entity_type": "shg",
                "id": str(s.id),
                "name": s.name,
                "city": s.city,
                "phone": s.leader_phone,
                "verification_status": s.verification_status,
            }
            for s in SHGProfile.objects.order_by("-created_at")
        ]
        delivery_agents = [
            {
                "entity_type": "delivery_agent",
                "id": str(d.id),
                "name": d.user.full_name,
                "city": d.city,
                "phone": d.user.phone,
                "verification_status": d.verification_status,
            }
            for d in DeliveryAgentProfile.objects.select_related("user").order_by("-created_at")
        ]
        return Response({"items": tailors + boutiques + shgs + delivery_agents})


class AdminReviewVerificationView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsAdminRole]

    def post(self, request):
        entity_type = request.data.get("entity_type")
        entity_id = request.data.get("entity_id")
        decision = request.data.get("decision")
        if decision not in {VerificationStatus.VERIFIED, VerificationStatus.REJECTED, VerificationStatus.SUSPENDED}:
            return Response({"detail": "Invalid verification decision."}, status=status.HTTP_400_BAD_REQUEST)

        model_map = {
            "tailor": TailorProfile,
            "boutique": BoutiqueProfile,
            "shg": SHGProfile,
            "delivery_agent": DeliveryAgentProfile,
        }
        model_cls = model_map.get(entity_type)
        if not model_cls:
            return Response({"detail": "Invalid entity_type."}, status=status.HTTP_400_BAD_REQUEST)

        obj = model_cls.objects.filter(id=entity_id).first()
        if not obj:
            return Response({"detail": "Partner profile not found."}, status=status.HTTP_404_NOT_FOUND)

        obj.verification_status = decision
        obj.save(update_fields=["verification_status", "updated_at"])

        AuditLog.objects.create(
            actor=request.user,
            action="partner_verification_reviewed",
            resource_type=entity_type,
            resource_id=str(obj.id),
            metadata={"decision": decision},
        )
        recipient = getattr(obj, "user", None)
        if recipient:
            notify_user(
                recipient=recipient,
                event_type=Notification.EventType.PARTNER_APPROVAL,
                title_en=f"Verification status updated: {decision}",
                title_te=f"ధృవీకరణ స్థితి: {decision}",
                body_en=f"Your {entity_type} profile status is now '{decision}'.",
                body_te=f"మీ ఖాతా ధృవీకరణ స్థితి '{decision}' గా మార్చబడింది.",
            )
        return Response({"id": str(obj.id), "verification_status": obj.verification_status})


class AdminCategoryViewSet(viewsets.ModelViewSet):
    permission_classes = [permissions.IsAuthenticated, IsAdminRole]
    serializer_class = ServiceCategorySerializer
    queryset = ServiceCategory.objects.all().order_by("sort_order", "name")


class AdminAssignDeliveryView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsAdminRole]

    def post(self, request, order_id):
        order = Order.objects.filter(id=order_id).first()
        if not order:
            return Response({"detail": "Order not found."}, status=status.HTTP_404_NOT_FOUND)

        agent_id = request.data.get("agent_id")
        agent = DeliveryAgentProfile.objects.filter(id=agent_id).select_related("user").first()
        if not agent:
            return Response({"detail": "Delivery agent not found."}, status=status.HTTP_404_NOT_FOUND)

        task_type = request.data.get("task_type", Delivery.TaskType.DELIVER_TO_CUSTOMER)
        pickup_addr = request.data.get("pickup_address_snapshot") or (
            order.tailor.service_area if order.tailor else (order.boutique.address_line if order.boutique else order.city)
        )
        delivery_addr = request.data.get("delivery_address_snapshot") or (
            f"{order.delivery_address.line1}, {order.delivery_address.city} - {order.delivery_address.pincode}"
            if order.delivery_address
            else order.city
        )

        delivery = Delivery.objects.create(
            order=order,
            agent=agent,
            task_type=task_type,
            status=Delivery.DeliveryStatus.ASSIGNED,
            pickup_address_snapshot=pickup_addr,
            delivery_address_snapshot=delivery_addr,
        )
        AuditLog.objects.create(
            actor=request.user,
            action="delivery_assigned",
            resource_type="delivery",
            resource_id=str(delivery.id),
            metadata={"order_id": str(order.id), "agent_id": str(agent.id)},
        )
        notify_user(
            recipient=agent.user,
            event_type=Notification.EventType.PICKUP_SCHEDULED,
            title_en=f"New delivery assignment: {order.order_number}",
            title_te=f"కొత్త డెలివరీ పని: {order.order_number}",
            body_en=f"Pickup: {pickup_addr} → Drop: {delivery_addr}",
            body_te=f"పికప్: {pickup_addr} → డెలివరీ: {delivery_addr}",
            metadata={"delivery_id": str(delivery.id), "order_id": str(order.id)},
        )
        return Response({"delivery_id": str(delivery.id), "status": delivery.status}, status=status.HTTP_201_CREATED)
