from django.core.management.base import BaseCommand
from django.db import transaction
from apps.accounts.models import (
    BoutiqueProfile,
    SHGProfile,
    TailorProfile,
    User,
    UserRole,
    VerificationStatus,
)
from apps.catalog.models import Product, ProductVariant, ServiceCategory, TailorService


class Command(BaseCommand):
    help = "Seeds clearly-labelled DEVELOPMENT sample data for the Guntur, AP launch market."

    @transaction.atomic
    def handle(self, *args, **options):
        categories = [
            ("Saree Blouse Stitching", "చీర బ్లౌజ్ కుట్టు", "saree-blouse", 450, 1),
            ("Kurti & Salwar Suit", "కుర్తీ & సల్వార్ సూట్", "kurti-salwar", 550, 2),
            ("Bridal Lehenga & Maggam", "బ్రైడల్ లెహంగా & మగ్గం", "bridal-lehenga", 1800, 3),
            ("Kids Ethnic Wear", "పిల్లల పట్టు డ్రెస్సులు", "kids-ethnic", 400, 4),
            ("Quick Alterations", "త్వరిత ఆల్టరేషన్లు", "alterations", 150, 5),
        ]
        cat_objs = {}
        for name, name_te, slug, price, order in categories:
            cat, _ = ServiceCategory.objects.get_or_create(
                slug=slug,
                defaults={
                    "name": name,
                    "name_te": name_te,
                    "base_starting_price_inr": price,
                    "sort_order": order,
                },
            )
            cat_objs[slug] = cat

        shg, _ = SHGProfile.objects.get_or_create(
            registration_number="DEV-GNT-SHG-001",
            defaults={
                "name": "[DEV SEED] Mahila Shakti Tailoring SHG",
                "name_te": "మహిళా శక్తి టైలరింగ్ స్వయం సహాయక సంఘం",
                "leader_name": "Padmavathi Devi",
                "leader_phone": "+919000000101",
                "ward_or_area": "Brodipet, Guntur",
                "city": "Guntur",
                "member_count": 14,
                "verification_status": VerificationStatus.VERIFIED,
            },
        )

        tailor_user, created = User.objects.get_or_create(
            phone="+919000000102",
            defaults={
                "full_name": "[DEV SEED] Lakshmi Narayana",
                "role": UserRole.TAILOR,
                "preferred_language": "te",
                "city": "Guntur",
                "is_phone_verified": True,
            },
        )
        if created:
            tailor_user.set_password("DevSeedPass@2026")
            tailor_user.save()

        tailor_profile, _ = TailorProfile.objects.get_or_create(
            user=tailor_user,
            defaults={
                "shg": shg,
                "display_name": "[DEV SEED] Lakshmi Ladies Tailors",
                "display_name_te": "లక్ష్మి లేడీస్ టైలర్స్",
                "bio": "12+ years specializing in Pattu saree blouses and Maggam work in Brodipet.",
                "bio_te": "బ్రోడిపేటలో పట్టు చీర బ్లౌజులు మరియు మగ్గం వర్క్‌లో 12 ఏళ్ల అనుభవం.",
                "experience_years": 12,
                "specialties": ["Saree Blouse", "Maggam Work", "Pattu Pavadai"],
                "service_area": "Brodipet & Arundalpet, Guntur",
                "city": "Guntur",
                "availability": TailorProfile.AvailabilityStatus.AVAILABLE,
                "starting_price_inr": 450,
                "rating_avg": 4.9,
                "reviews_count": 48,
                "completed_orders_count": 142,
                "verification_status": VerificationStatus.VERIFIED,
            },
        )

        TailorService.objects.get_or_create(
            tailor=tailor_profile,
            category=cat_objs["saree-blouse"],
            title="Lining Saree Blouse Stitching",
            defaults={
                "title_te": "లైనింగ్ చీర బ్లౌజ్ కుట్టు",
                "price_inr": 500,
                "estimated_days": 3,
            },
        )

        boutique_user, b_created = User.objects.get_or_create(
            phone="+919000000103",
            defaults={
                "full_name": "[DEV SEED] Mangalagiri Handloom House",
                "role": UserRole.BOUTIQUE,
                "preferred_language": "te",
                "city": "Guntur",
                "is_phone_verified": True,
            },
        )
        if b_created:
            boutique_user.set_password("DevSeedPass@2026")
            boutique_user.save()

        boutique, _ = BoutiqueProfile.objects.get_or_create(
            user=boutique_user,
            defaults={
                "business_name": "[DEV SEED] Amaravati Weaves & Boutique",
                "business_name_te": "అమరావతి వీవ్స్ & బొటిక్",
                "slug": "dev-amaravati-weaves-guntur",
                "description": "Authentic Mangalagiri cotton kurtis and handloom sarees from Guntur district.",
                "address_line": "4/2 Arundalpet Main Road, Guntur",
                "city": "Guntur",
                "rating_avg": 4.8,
                "reviews_count": 29,
                "verification_status": VerificationStatus.VERIFIED,
            },
        )

        product, _ = Product.objects.get_or_create(
            slug="dev-mangalagiri-cotton-kurti-wine",
            defaults={
                "boutique": boutique,
                "category": cat_objs["kurti-salwar"],
                "name": "[DEV SEED] Mangalagiri Cotton Straight Kurti",
                "name_te": "మంగళగిరి కాటన్ కుర్తీ",
                "description": "Breathable Guntur handloom cotton kurti with zari border.",
                "fabric": "Mangalagiri Handloom Cotton",
                "craft_style": "Nizam Zari Border",
                "price_inr": 1450,
                "compare_at_price_inr": 1850,
                "ready_to_wear": True,
                "supports_custom_stitch": True,
                "city": "Guntur",
                "rating_avg": 4.8,
                "reviews_count": 12,
            },
        )
        ProductVariant.objects.get_or_create(
            sku="DEV-GNT-MGL-M-WINE",
            defaults={
                "product": product,
                "size": "M",
                "color_name": "Deep Wine",
                "color_hex": "#641E36",
                "stock_quantity": 10,
            },
        )

        self.stdout.write(self.style.SUCCESS("Development seed data for Guntur market ready."))
