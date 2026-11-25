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
from apps.catalog.models import (
    Product,
    ProductImage,
    ProductVariant,
    ServiceCategory,
    TailorService,
)


class Command(BaseCommand):
    help = "Seeds clearly-labelled DEVELOPMENT sample data for the Guntur, AP launch market."

    @transaction.atomic
    def handle(self, *args, **options):
        categories = [
            (
                "Saree Blouse Stitching",
                "చీర బ్లౌజ్ కుట్టు",
                "saree-blouse",
                "Custom-fitted lining blouses, princess-cut, boat neck, and bridal maggam blouses.",
                "లైనింగ్ బ్లౌజ్, ప్రిన్సెస్ కట్, బోట్ నెక్ మరియు బ్రైడల్ మగ్గం బ్లౌజులు.",
                "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80",
                450,
                1,
            ),
            (
                "Kurti & Salwar Suit",
                "కుర్తీ & సల్వార్ సూట్",
                "kurti-salwar",
                "Daily cotton kurtis, festive Anarkalis, and comfortable salwar sets stitched to fit.",
                "రోజువారీ కాటన్ కుర్తీలు, పండుగ అనార్కలీలు మరియు సల్వార్ సూట్లు.",
                "https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=800&q=80",
                550,
                2,
            ),
            (
                "Bridal Lehenga & Maggam",
                "బ్రైడల్ లెహంగా & మగ్గం",
                "bridal-lehenga",
                "Wedding lehengas, intricate zardosi & maggam embroidery, and custom dupatta edging.",
                "పెళ్లి లెహంగాలు, మగ్గం మరియు జర్దోసీ ఎంబ్రాయిడరీ వర్క్.",
                "https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=800&q=80",
                1800,
                3,
            ),
            (
                "Kids Ethnic Wear",
                "పిల్లల పట్టు డ్రెస్సులు",
                "kids-ethnic",
                "Traditional pattu pavadai, lehenga sets, and festive kurtas for children.",
                "పిల్లల కోసం పట్టు పావడాలు, లెహంగాలు మరియు పండుగ దుస్తులు.",
                "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=800&q=80",
                400,
                4,
            ),
            (
                "Quick Alterations",
                "త్వరిత ఆల్టరేషన్లు",
                "alterations",
                "Same-day or 48-hour size adjustments, saree fall & pico, and zip replacements.",
                "సైజు సర్దుబాట్లు, చీర ఫాల్ & పీకో మరియు త్వరిత ఆల్టరేషన్లు.",
                "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=800&q=80",
                150,
                5,
            ),
        ]
        cat_objs = {}
        for name, name_te, slug, desc, desc_te, img_url, price, order in categories:
            cat, _ = ServiceCategory.objects.update_or_create(
                slug=slug,
                defaults={
                    "name": name,
                    "name_te": name_te,
                    "description": desc,
                    "description_te": desc_te,
                    "image_url": img_url,
                    "base_starting_price_inr": price,
                    "sort_order": order,
                    "is_active": True,
                },
            )
            cat_objs[slug] = cat

        shg, _ = SHGProfile.objects.update_or_create(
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

        tailor_specs = [
            {
                "phone": "+919000000102",
                "full_name": "[DEV SEED] Lakshmi Narayana",
                "avatar_url": "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=500&q=80",
                "display_name": "[DEV SEED] Lakshmi Ladies Tailors",
                "display_name_te": "లక్ష్మి లేడీస్ టైలర్స్",
                "bio": "12+ years specializing in Pattu saree blouses and Maggam work in Brodipet.",
                "bio_te": "బ్రోడిపేటలో పట్టు చీర బ్లౌజులు మరియు మగ్గం వర్క్‌లో 12 ఏళ్ల అనుభవం.",
                "experience_years": 12,
                "specialties": ["Saree Blouse", "Maggam Work", "Pattu Pavadai"],
                "portfolio_images": [
                    "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80",
                    "https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=800&q=80",
                ],
                "service_area": "Brodipet & Arundalpet, Guntur",
                "city": "Guntur",
                "availability": TailorProfile.AvailabilityStatus.AVAILABLE,
                "starting_price_inr": 450,
                "average_turnaround_days": 3,
                "rating_avg": 4.9,
                "reviews_count": 48,
                "completed_orders_count": 142,
                "shg": shg,
                "services": [
                    ("saree-blouse", "Lining Saree Blouse Stitching", "లైనింగ్ చీర బ్లౌజ్ కుట్టు", 500, 3),
                    ("bridal-lehenga", "Bridal Maggam Blouse", "బ్రైడల్ మగ్గం బ్లౌజ్", 2200, 6),
                ],
            },
            {
                "phone": "+919000000104",
                "full_name": "[DEV SEED] Padmavathi Rao",
                "avatar_url": "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=500&q=80",
                "display_name": "[DEV SEED] Sri Durga Home Tailoring",
                "display_name_te": "శ్రీ దుర్గ హోమ్ టైలరింగ్",
                "bio": "SHG senior trainer crafting comfortable cotton kurtis, salwars, and quick alterations.",
                "bio_te": "కుర్తీలు, సల్వార్ సూట్లు మరియు త్వరిత ఆల్టరేషన్లలో నిపుణురాలు.",
                "experience_years": 9,
                "specialties": ["Kurti & Salwar", "Alterations", "Cotton Suits"],
                "portfolio_images": [
                    "https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=800&q=80",
                ],
                "service_area": "Lakshmipuram, Guntur",
                "city": "Guntur",
                "availability": TailorProfile.AvailabilityStatus.AVAILABLE,
                "starting_price_inr": 380,
                "average_turnaround_days": 3,
                "rating_avg": 4.8,
                "reviews_count": 36,
                "completed_orders_count": 115,
                "shg": shg,
                "services": [
                    ("kurti-salwar", "Cotton Kurti & Pant Set", "కాటన్ కుర్తీ & ప్యాంట్ సెట్", 600, 3),
                    ("alterations", "Express Fit Alteration", "త్వరిత సైజు ఆల్టరేషన్", 180, 1),
                ],
            },
            {
                "phone": "+919000000105",
                "full_name": "[DEV SEED] Anitha Kumari",
                "avatar_url": "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=500&q=80",
                "display_name": "[DEV SEED] Anitha Boutique Stitchers",
                "display_name_te": "అనిత బొటిక్ స్టిచ్చర్స్",
                "bio": "Designer princess-cut blouses, kids pattu pavadai, and festive Indo-western wear.",
                "bio_te": "ప్రిన్సెస్ కట్ బ్లౌజులు మరియు పిల్లల పట్టు పావడాల ప్రత్యేకత.",
                "experience_years": 7,
                "specialties": ["Kids Ethnic", "Designer Blouses", "Anarkali"],
                "portfolio_images": [
                    "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=800&q=80",
                ],
                "service_area": "Pattabhipuram, Guntur",
                "city": "Guntur",
                "availability": TailorProfile.AvailabilityStatus.BUSY,
                "starting_price_inr": 500,
                "average_turnaround_days": 5,
                "rating_avg": 4.7,
                "reviews_count": 24,
                "completed_orders_count": 78,
                "shg": None,
                "services": [
                    ("kids-ethnic", "Kids Pattu Pavadai Set", "పిల్లల పట్టు పావడా సెట్", 550, 4),
                    ("saree-blouse", "Boat Neck Princess Blouse", "బోట్ నెక్ ప్రిన్సెస్ బ్లౌజ్", 650, 4),
                ],
            },
        ]

        for spec in tailor_specs:
            t_user, t_created = User.objects.update_or_create(
                phone=spec["phone"],
                defaults={
                    "full_name": spec["full_name"],
                    "avatar_url": spec["avatar_url"],
                    "role": UserRole.TAILOR,
                    "preferred_language": "te",
                    "city": spec["city"],
                    "is_phone_verified": True,
                },
            )
            if t_created:
                t_user.set_password("DevSeedPass@2026")
                t_user.save()

            t_profile, _ = TailorProfile.objects.update_or_create(
                user=t_user,
                defaults={
                    "shg": spec["shg"],
                    "display_name": spec["display_name"],
                    "display_name_te": spec["display_name_te"],
                    "bio": spec["bio"],
                    "bio_te": spec["bio_te"],
                    "experience_years": spec["experience_years"],
                    "specialties": spec["specialties"],
                    "portfolio_images": spec["portfolio_images"],
                    "service_area": spec["service_area"],
                    "city": spec["city"],
                    "availability": spec["availability"],
                    "starting_price_inr": spec["starting_price_inr"],
                    "average_turnaround_days": spec["average_turnaround_days"],
                    "rating_avg": spec["rating_avg"],
                    "reviews_count": spec["reviews_count"],
                    "completed_orders_count": spec["completed_orders_count"],
                    "verification_status": VerificationStatus.VERIFIED,
                },
            )
            for cat_slug, title, title_te, price_inr, days in spec["services"]:
                TailorService.objects.update_or_create(
                    tailor=t_profile,
                    category=cat_objs[cat_slug],
                    title=title,
                    defaults={
                        "title_te": title_te,
                        "price_inr": price_inr,
                        "estimated_days": days,
                        "is_active": True,
                    },
                )

        boutique_user, b_created = User.objects.update_or_create(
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

        boutique, _ = BoutiqueProfile.objects.update_or_create(
            user=boutique_user,
            defaults={
                "business_name": "[DEV SEED] Amaravati Weaves & Boutique",
                "business_name_te": "అమరావతి వీవ్స్ & బొటిక్",
                "slug": "dev-amaravati-weaves-guntur",
                "description": "Authentic Mangalagiri cotton kurtis and handloom sarees from Guntur district.",
                "logo_url": "https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=300&q=80",
                "cover_image_url": "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=80",
                "address_line": "4/2 Arundalpet Main Road, Guntur",
                "city": "Guntur",
                "rating_avg": 4.8,
                "reviews_count": 29,
                "verification_status": VerificationStatus.VERIFIED,
            },
        )

        product_specs = [
            {
                "slug": "dev-mangalagiri-cotton-kurti-wine",
                "category": "kurti-salwar",
                "name": "[DEV SEED] Mangalagiri Cotton Straight Kurti",
                "name_te": "మంగళగిరి కాటన్ స్ట్రెయిట్ కుర్తీ",
                "description": "Breathable Guntur handloom cotton kurti with classic Nizam zari border.",
                "fabric": "Mangalagiri Handloom Cotton",
                "craft_style": "Nizam Zari Border",
                "price_inr": 1450,
                "compare_at_price_inr": 1850,
                "ready_to_wear": True,
                "supports_custom_stitch": True,
                "rating_avg": 4.8,
                "reviews_count": 12,
                "images": [
                    ("https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=900&q=80", True),
                    ("https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=900&q=80", False),
                ],
                "variants": [
                    ("DEV-GNT-MGL-S-WINE", "S", "Deep Wine", "#641E36", 6),
                    ("DEV-GNT-MGL-M-WINE", "M", "Deep Wine", "#641E36", 10),
                    ("DEV-GNT-MGL-L-CREAM", "L", "Warm Cream", "#EDE2D5", 5),
                ],
            },
            {
                "slug": "dev-kanjeevaram-zari-blouse-piece",
                "category": "saree-blouse",
                "name": "[DEV SEED] Kanjeevaram Silk Brocade Blouse Fabric",
                "name_te": "కంజీవరం సిల్క్ బ్రొకేడ్ బ్లౌజ్ పీస్",
                "description": "Rich woven silk blouse material ready for custom tailoring in Guntur.",
                "fabric": "Pure Mulberry Silk Blend",
                "craft_style": "Temple Zari Weave",
                "price_inr": 1150,
                "compare_at_price_inr": 1499,
                "ready_to_wear": False,
                "supports_custom_stitch": True,
                "rating_avg": 4.9,
                "reviews_count": 19,
                "images": [
                    ("https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=900&q=80", True),
                ],
                "variants": [
                    ("DEV-GNT-KNJ-CUST-BURG", "Custom", "Burgundy", "#842D49", 14),
                    ("DEV-GNT-KNJ-CUST-ROSE", "Custom", "Rose Gold", "#D9A6A6", 8),
                ],
            },
            {
                "slug": "dev-festive-anarkali-organza-set",
                "category": "bridal-lehenga",
                "name": "[DEV SEED] Festive Chanderi Anarkali & Organza Dupatta",
                "name_te": "పండుగ చందేరి అనార్కలీ & ఆర్గాంజా దుపట్టా",
                "description": "Graceful floor-length Anarkali with hand-finished gota patti trim.",
                "fabric": "Chanderi Silk & Organza",
                "craft_style": "Gota Patti Trim",
                "price_inr": 3490,
                "compare_at_price_inr": 4200,
                "ready_to_wear": True,
                "supports_custom_stitch": True,
                "rating_avg": 4.9,
                "reviews_count": 8,
                "images": [
                    ("https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=900&q=80", True),
                ],
                "variants": [
                    ("DEV-GNT-ANR-M-WINE", "M", "Deep Wine", "#641E36", 4),
                    ("DEV-GNT-ANR-L-WINE", "L", "Deep Wine", "#641E36", 3),
                ],
            },
            {
                "slug": "dev-kids-pattu-pavadai-festive",
                "category": "kids-ethnic",
                "name": "[DEV SEED] Handloom Pattu Pavadai Festive Set",
                "name_te": "పిల్లల హ్యాండ్లూమ్ పట్టు పావడా సెట్",
                "description": "Soft silk-cotton traditional pattu pavadai crafted for comfort.",
                "fabric": "Mangalagiri Silk Cotton",
                "craft_style": "Contrast Zari Border",
                "price_inr": 1650,
                "compare_at_price_inr": 1950,
                "ready_to_wear": True,
                "supports_custom_stitch": True,
                "rating_avg": 4.7,
                "reviews_count": 6,
                "images": [
                    ("https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=900&q=80", True),
                ],
                "variants": [
                    ("DEV-GNT-KID-S-ROSE", "S", "Rose & Wine", "#D9A6A6", 7),
                    ("DEV-GNT-KID-M-ROSE", "M", "Rose & Wine", "#D9A6A6", 5),
                ],
            },
        ]

        for p_spec in product_specs:
            product, _ = Product.objects.update_or_create(
                slug=p_spec["slug"],
                defaults={
                    "boutique": boutique,
                    "category": cat_objs[p_spec["category"]],
                    "name": p_spec["name"],
                    "name_te": p_spec["name_te"],
                    "description": p_spec["description"],
                    "fabric": p_spec["fabric"],
                    "craft_style": p_spec["craft_style"],
                    "price_inr": p_spec["price_inr"],
                    "compare_at_price_inr": p_spec["compare_at_price_inr"],
                    "ready_to_wear": p_spec["ready_to_wear"],
                    "supports_custom_stitch": p_spec["supports_custom_stitch"],
                    "city": "Guntur",
                    "is_active": True,
                    "rating_avg": p_spec["rating_avg"],
                    "reviews_count": p_spec["reviews_count"],
                },
            )
            product.images.all().delete()
            for idx, (img_url, is_primary) in enumerate(p_spec["images"]):
                ProductImage.objects.create(
                    product=product,
                    image_url=img_url,
                    alt_text=p_spec["name"],
                    is_primary=is_primary,
                    sort_order=idx,
                )
            for sku, size, color_name, color_hex, qty in p_spec["variants"]:
                ProductVariant.objects.update_or_create(
                    sku=sku,
                    defaults={
                        "product": product,
                        "size": size,
                        "color_name": color_name,
                        "color_hex": color_hex,
                        "stock_quantity": qty,
                        "is_active": True,
                    },
                )

        self.stdout.write(self.style.SUCCESS("Development seed data for Guntur market ready."))
