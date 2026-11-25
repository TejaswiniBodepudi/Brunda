from apps.accounts.models import User
from .models import Notification


def notify_user(
    recipient: User | None,
    event_type: str,
    title_en: str,
    body_en: str,
    title_te: str = "",
    body_te: str = "",
    metadata: dict | None = None,
) -> Notification | None:
    """Create an in-app notification record without fabricating external SMS/WhatsApp delivery."""
    if not recipient:
        return None
    return Notification.objects.create(
        recipient=recipient,
        event_type=event_type,
        channel=Notification.Channel.IN_APP,
        title_en=title_en,
        title_te=title_te or title_en,
        body_en=body_en,
        body_te=body_te or body_en,
        delivery_status="delivered_in_app",
        metadata=metadata or {},
    )
