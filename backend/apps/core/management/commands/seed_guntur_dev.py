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
                "Sarees",
                "చీరలు",
                "sarees",
                "Mangalagiri, Uppada, Gadwal, Kalamkari, and festive silk saree collections & fall/pico.",
                "మంగళగిరి, ఉప్పాడ, గద్వాల్, కలంకారీ మరియు పండుగ పట్టు చీరలు.",
                "/images/indian/cat-sarees.jpg",
                450,
                1,
            ),
            (
                "Blouses",
                "బ్లౌజులు",
                "saree-blouse",
                "Princess-cut, boat neck, potli, and intricate bridal maggam blouse stitching.",
                "ప్రిన్సెస్ కట్, బోట్ నెక్, పోట్లీ మరియు బ్రైడల్ మగ్గం బ్లౌజుల కుట్టు.",
                "/images/indian/cat-blouses.jpg",
                450,
                2,
            ),
            (
                "Kurtis",
                "కుర్తీలు",
                "kurti-salwar",
                "Breathable Mangalagiri handloom cotton kurtis, straight cuts, and daily wear.",
                "మంగళగిరి కాటన్ కుర్తీలు, స్ట్రెయిట్ కట్ మరియు రోజువారీ దుస్తులు.",
                "/images/indian/cat-kurtis.jpg",
                550,
                3,
            ),
            (
                "Salwar Suits",
                "సల్వార్ సూట్లు",
                "salwar-suits",
                "Custom Patiala, churidar, Anarkali, and cotton palazzo suit stitching.",
                "సల్వార్ కమీజ్, చుడీదార్, పలాజ్జో మరియు అనార్కలీ సూట్ల కుట్టు.",
                "/images/indian/cat-kurtis.jpg",
                650,
                4,
            ),
            (
                "Lehengas",
                "లెహంగాలు",
                "lehengas",
                "Flared festive lehengas, can-can lining, and matching embroidered cholis.",
                "పండుగ లెహంగాలు, క్యాన్-క్యాన్ లైనింగ్ మరియు చోళీల కుట్టు.",
                "/images/indian/cat-lehengas.jpg",
                1600,
                5,
            ),
            (
                "Half Sarees (Langa Voni)",
                "హాఫ్ శారీస్ (లంగా వోణీ)",
                "half-sarees",
                "Traditional South Indian pattu langa voni sets & custom silk pleats.",
                "సంప్రదాయ పట్టు లంగా వోణీ సెట్లు మరియు కస్టమ్ కుట్టు.",
                "/images/indian/cat-half-sarees.jpg",
                1200,
                6,
            ),
            (
                "Bridal Wear",
                "పెళ్లి దుస్తులు",
                "bridal-lehenga",
                "Muhurtham maggam blouses, zardosi trousseaus, and custom wedding ensembles.",
                "ముహూర్తం మగ్గం బ్లౌజులు, జర్దోసీ మరియు పెళ్లి కూతురు దుస్తులు.",
                "/images/indian/hero-ap-saree.jpg",
                2200,
                7,
            ),
            (
                "Dress Materials",
                "డ్రెస్ మెటీరియల్స్",
                "dress-materials",
                "Unstitched Kalamkari, Gadwal, and Mangalagiri cotton-silk suit & top sets.",
                "కుట్టడానికి సిద్ధంగా ఉన్న కలంకారీ, గద్వాల్ & మంగళగిరి డ్రెస్ మెటీరియల్స్.",
                "/images/indian/fabric-kalamkari.jpg",
                650,
                8,
            ),
            (
                "Kidswear",
                "పిల్లల దుస్తులు",
                "kids-ethnic",
                "Traditional pattu pavadai, lehenga sets, and festive ethnic wear for children.",
                "పిల్లల పట్టు పావడాలు, లెహంగాలు మరియు పండుగ దుస్తులు.",
                "/images/indian/cat-half-sarees.jpg",
                400,
                9,
            ),
            (
                "Men's Ethnic Wear",
                "పురుషుల సంప్రదాయ దుస్తులు",
                "mens-ethnic",
                "Handloom cotton kurtas, pyjamas, dhoti sets, and tailored Nehru jackets.",
                "కాటన్ కుర్తా పైజామా, పంచె కట్టు మరియు నెహ్రూ జాకెట్ల కుట్టు.",
                "/images/indian/cat-mens-ethnic.jpg",
                650,
                10,
            ),
            (
                "Custom Stitching",
                "కస్టమ్ కుట్టు సేవలు",
                "custom-stitching",
                "Doorstep measurement & personalized tailoring with local Guntur SHG artisans.",
                "ఇంటి వద్ద కొలతలు & మీ అభిరుచికి తగిన కస్టమ్ టైలరింగ్.",
                "/images/indian/cat-tailoring-craft.jpg",
                400,
                11,
            ),
            (
                "Fabrics & Materials",
                "ఫ్యాబ్రిక్స్ & మెటీరియల్",
                "fabrics-materials",
                "Mangalagiri cotton, Kalamkari prints, Uppada silk, and brocade dress materials.",
                "మంగళగిరి కాటన్, కలంకారీ, ఉప్పాడ పట్టు & బ్రొకేడ్ ఫ్యాబ్రిక్స్.",
                "/images/indian/fabric-mangalagiri.jpg",
                380,
                12,
            ),
            (
                "Alterations",
                "ఆల్టరేషన్లు",
                "alterations",
                "Express size adjustments, saree fall & pico, blouse refitting, and finishing.",
                "త్వరిత సైజు సర్దుబాట్లు, చీర ఫాల్ & పీకో మరియు రీఫిట్టింగ్.",
                "/images/indian/cat-tailoring-craft.jpg",
                150,
                13,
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
                "avatar_url": "/images/indian/tailor-indian-portrait-1.jpg",
                "display_name": "[DEV SEED] Lakshmi Ladies Tailors",
                "display_name_te": "లక్ష్మి లేడీస్ టైలర్స్",
                "bio": "12+ years specializing in Pattu saree blouses and Maggam work in Brodipet.",
                "bio_te": "బ్రోడిపేటలో పట్టు చీర బ్లౌజులు మరియు మగ్గం వర్క్‌లో 12 ఏళ్ల అనుభవం.",
                "experience_years": 12,
                "specialties": ["Saree Blouse", "Maggam Work", "Pattu Pavadai"],
                "portfolio_images": [
                    "/images/indian/cat-blouses.jpg",
                    "/images/indian/hero-ap-saree.jpg",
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
                "avatar_url": "/images/indian/cat-kurtis.jpg",
                "display_name": "[DEV SEED] Sri Durga Home Tailoring",
                "display_name_te": "శ్రీ దుర్గ హోమ్ టైలరింగ్",
                "bio": "SHG senior trainer crafting comfortable cotton kurtis, salwars, and quick alterations.",
                "bio_te": "కుర్తీలు, సల్వార్ సూట్లు మరియు త్వరిత ఆల్టరేషన్లలో నిపుణురాలు.",
                "experience_years": 9,
                "specialties": ["Kurti & Salwar", "Alterations", "Cotton Suits"],
                "portfolio_images": [
                    "/images/indian/cat-kurtis.jpg",
                    "/images/indian/cat-tailoring-craft.jpg",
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
                "avatar_url": "/images/indian/cat-half-sarees.jpg",
                "display_name": "[DEV SEED] Anitha Boutique Stitchers",
                "display_name_te": "అనిత బొటిక్ స్టిచ్చర్స్",
                "bio": "Designer princess-cut blouses, kids pattu pavadai, and festive Langa Voni sets.",
                "bio_te": "ప్రిన్సెస్ కట్ బ్లౌజులు, లంగా వోణీ మరియు పిల్లల పట్టు పావడాల ప్రత్యేకత.",
                "experience_years": 7,
                "specialties": ["Kids Ethnic", "Designer Blouses", "Half Sarees"],
                "portfolio_images": [
                    "/images/indian/cat-half-sarees.jpg",
                    "/images/indian/cat-lehengas.jpg",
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
                "logo_url": "/images/indian/cat-sarees.jpg",
                "cover_image_url": "/images/indian/cat-mens-ethnic.jpg",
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
                "regional_tradition": "Mangalagiri",
                "occasion": "Daily & Festive",
                "price_inr": 1450,
                "compare_at_price_inr": 1850,
                "ready_to_wear": True,
                "supports_custom_stitch": True,
                "rating_avg": 4.8,
                "reviews_count": 12,
                "images": [
                    ("/images/indian/cat-kurtis.jpg", True),
                    ("/images/indian/fabric-mangalagiri.jpg", False),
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
                "regional_tradition": "Kanchipuram",
                "occasion": "Bridal & Wedding",
                "price_inr": 1150,
                "compare_at_price_inr": 1499,
                "ready_to_wear": False,
                "supports_custom_stitch": True,
                "rating_avg": 4.9,
                "reviews_count": 19,
                "images": [
                    ("/images/indian/cat-blouses.jpg", True),
                    ("/images/indian/fabric-uppada.jpg", False),
                ],
                "variants": [
                    ("DEV-GNT-KNJ-CUST-BURG", "Custom", "Burgundy", "#842D49", 14),
                    ("DEV-GNT-KNJ-CUST-ROSE", "Custom", "Antique Gold", "#B68D40", 8),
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
                "regional_tradition": "Other Regional",
                "occasion": "Festive & Sangeet",
                "price_inr": 3490,
                "compare_at_price_inr": 4200,
                "ready_to_wear": True,
                "supports_custom_stitch": True,
                "rating_avg": 4.9,
                "reviews_count": 8,
                "images": [
                    ("/images/indian/cat-lehengas.jpg", True),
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
                "regional_tradition": "Mangalagiri",
                "occasion": "Festive & Puja",
                "price_inr": 1650,
                "compare_at_price_inr": 1950,
                "ready_to_wear": True,
                "supports_custom_stitch": True,
                "rating_avg": 4.7,
                "reviews_count": 6,
                "images": [
                    ("/images/indian/cat-half-sarees.jpg", True),
                    ("/images/indian/fabric-gadwal.jpg", False),
                ],
                "variants": [
                    ("DEV-GNT-KID-S-ROSE", "S", "Emerald & Gold", "#1B4D3E", 7),
                    ("DEV-GNT-KID-M-ROSE", "M", "Deep Wine", "#641E36", 5),
                ],
            },
            {
                "slug": "dev-uppada-silk-tissue-zari-saree",
                "category": "sarees",
                "name": "[DEV SEED] Uppada Silk Tissue Zari Saree",
                "name_te": "ఉప్పాడ పట్టు టిష్యూ జరీ చీర",
                "description": "Lightweight woven Uppada saree with unstitched matching silk blouse piece.",
                "fabric": "Uppada Tissue Silk",
                "craft_style": "Jamdani Pallu Weave",
                "regional_tradition": "Uppada",
                "occasion": "Bridal & Wedding",
                "price_inr": 4850,
                "compare_at_price_inr": 5600,
                "ready_to_wear": True,
                "supports_custom_stitch": True,
                "rating_avg": 4.9,
                "reviews_count": 21,
                "images": [
                    ("/images/indian/cat-sarees.jpg", True),
                    ("/images/indian/fabric-uppada.jpg", False),
                ],
                "variants": [
                    ("DEV-GNT-UPP-FS-ROSE", "Free Size", "Antique Gold", "#B68D40", 4),
                    ("DEV-GNT-UPP-FS-WINE", "Free Size", "Deep Wine", "#641E36", 3),
                ],
            },
            {
                "slug": "dev-kalamkari-cotton-dress-material",
                "category": "dress-materials",
                "name": "[DEV SEED] Kalamkari Cotton 3-Piece Dress Material",
                "name_te": "కలంకారీ కాటన్ 3-పీస్ డ్రెస్ మెటీరియల్",
                "description": "Unstitched Kalamkari block-printed top, bottom & matching dupatta ready for custom tailoring.",
                "fabric": "Kalamkari Hand-Block Cotton",
                "craft_style": "Hand-Block Natural Dye",
                "regional_tradition": "Kalamkari",
                "occasion": "Daily & Office",
                "price_inr": 1190,
                "compare_at_price_inr": 1450,
                "ready_to_wear": False,
                "supports_custom_stitch": True,
                "rating_avg": 4.7,
                "reviews_count": 14,
                "images": [
                    ("/images/indian/fabric-kalamkari.jpg", True),
                    ("/images/indian/fabric-venkatagiri.jpg", False),
                ],
                "variants": [
                    ("DEV-GNT-KLM-FS-TER", "Unstitched", "Terracotta Rust", "#B85A3A", 11),
                ],
            },
            {
                "slug": "dev-mangalagiri-handloom-mens-kurta",
                "category": "mens-ethnic",
                "name": "[DEV SEED] Mangalagiri Handloom Cotton Kurta",
                "name_te": "మంగళగిరి హ్యాండ్లూమ్ కాటన్ కుర్తా",
                "description": "Breathable handloom cotton men's ethnic kurta with subtle zari placket finish.",
                "fabric": "Mangalagiri Handloom Cotton",
                "craft_style": "Handloom Slub Weave",
                "regional_tradition": "Mangalagiri",
                "occasion": "Festive & Puja",
                "price_inr": 1350,
                "compare_at_price_inr": 1650,
                "ready_to_wear": True,
                "supports_custom_stitch": True,
                "rating_avg": 4.8,
                "reviews_count": 9,
                "images": [
                    ("/images/indian/cat-mens-ethnic.jpg", True),
                ],
                "variants": [
                    ("DEV-GNT-MEN-M-IVR", "M", "Warm Ivory", "#EDE2D5", 6),
                    ("DEV-GNT-MEN-L-IVR", "L", "Warm Ivory", "#EDE2D5", 5),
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
                    "regional_tradition": p_spec.get("regional_tradition", ""),
                    "occasion": p_spec.get("occasion", ""),
                    "is_handloom_verified": False,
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
