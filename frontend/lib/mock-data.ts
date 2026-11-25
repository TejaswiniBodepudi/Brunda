import { User, Boutique, Tailor, DeliveryAgent, Product, Collection, FitProfile, Order, DeliveryTask, SavedOutfit, Review } from './types';

export const DEMO_USERS: User[] = [
  {
    id: 'usr_cust_1',
    name: 'Ananya Sharma',
    email: 'ananya@example.com',
    phone: '+91 98765 43210',
    role: 'customer',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
    address: 'Flat 402, Lotus Heights, Road No. 36, Jubilee Hills, Hyderabad',
    city: 'Hyderabad'
  },
  {
    id: 'usr_btq_1',
    name: 'Priya Reddy (Zari & Silk)',
    email: 'priya@zarisilk.in',
    phone: '+91 91234 56789',
    role: 'boutique',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80',
    address: 'Plot 18, Designer Square, Road No. 10, Banjara Hills, Hyderabad',
    city: 'Hyderabad'
  },
  {
    id: 'usr_tlr_1',
    name: 'Master Ramesh Tailors',
    email: 'ramesh.tailor@example.com',
    phone: '+91 98888 77777',
    role: 'tailor',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
    address: 'Shop 4, Tailor Lane, Near Metro Station, Madhapur, Hyderabad',
    city: 'Hyderabad'
  },
  {
    id: 'usr_del_1',
    name: 'Vikram Singh (Express Courier)',
    email: 'vikram.delivery@example.com',
    phone: '+91 99999 11111',
    role: 'delivery_agent',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80',
    address: 'Hub 3, Hitec City Delivery Center, Hyderabad',
    city: 'Hyderabad'
  },
  {
    id: 'usr_adm_1',
    name: 'Tejstitch Super Admin',
    email: 'admin@tejstitch.com',
    phone: '+91 80000 00000',
    role: 'admin',
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=400&q=80',
    address: 'Tejstitch HQ, Financial District, Nanakramguda, Hyderabad',
    city: 'Hyderabad'
  }
];

export const DEMO_BOUTIQUES: Boutique[] = [
  {
    id: 'btq_1',
    userId: 'usr_btq_1',
    name: 'Zari & Silk Studio',
    logo: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=200&q=80',
    coverImage: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=80',
    location: 'Banjara Hills, Hyderabad',
    city: 'Hyderabad',
    openingHours: '10:00 AM - 9:00 PM',
    rating: 4.9,
    reviewsCount: 142,
    followersCount: 3890,
    isVerified: true,
    description: 'Bespoke bridal blouses, handwoven Kanjeevaram sarees, and festive contemporary ensembles.',
    phone: '+91 91234 56789',
    shareableSlug: 'zari-silk-studio'
  },
  {
    id: 'btq_2',
    userId: 'usr_btq_2',
    name: 'Nizam Heritage Couture',
    logo: 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=200&q=80',
    coverImage: 'https://images.unsplash.com/photo-1479064555552-3ef4979f8908?auto=format&fit=crop&w=1200&q=80',
    location: 'Jubilee Hills, Hyderabad',
    city: 'Hyderabad',
    openingHours: '10:30 AM - 8:30 PM',
    rating: 4.8,
    reviewsCount: 98,
    followersCount: 2450,
    isVerified: true,
    description: 'Royal Hyderabadi handcrafted Zardozi, royal Anarkalis, and signature organza dupattas.',
    phone: '+91 92345 67890',
    shareableSlug: 'nizam-heritage-couture'
  },
  {
    id: 'btq_3',
    userId: 'usr_btq_3',
    name: 'KalaKriti Handlooms',
    logo: 'https://images.unsplash.com/photo-1528459801416-a9e53bbf4e17?auto=format&fit=crop&w=200&q=80',
    coverImage: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1200&q=80',
    location: 'Gachibowli, Hyderabad',
    city: 'Hyderabad',
    openingHours: '10:00 AM - 8:00 PM',
    rating: 4.7,
    reviewsCount: 86,
    followersCount: 1820,
    isVerified: true,
    description: 'Sustainable organic cotton Kurtis, Ikkat waistcoats, and everyday breathable Indian workwear.',
    phone: '+91 93456 78901',
    shareableSlug: 'kalakriti-handlooms'
  },
  {
    id: 'btq_4',
    userId: 'usr_btq_4',
    name: 'Atelier Maya',
    logo: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=200&q=80',
    coverImage: 'https://images.unsplash.com/photo-1469334031218-e382a71b716b?auto=format&fit=crop&w=1200&q=80',
    location: 'Indiranagar, Bengaluru',
    city: 'Bengaluru',
    openingHours: '11:00 AM - 9:00 PM',
    rating: 4.9,
    reviewsCount: 210,
    followersCount: 5400,
    isVerified: true,
    description: 'Modern Indo-Western fusion wear, tailored corsets, structural pantsuits, and cocktail silhouettes.',
    phone: '+91 94567 89012',
    shareableSlug: 'atelier-maya'
  }
];

export const DEMO_TAILORS: Tailor[] = [
  {
    id: 'tlr_1',
    userId: 'usr_tlr_1',
    name: 'Master Ramesh Tailors',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
    location: 'Madhapur, Hyderabad',
    city: 'Hyderabad',
    specialties: ['Bridal Blouses', 'Deep Neck Cut', 'Zardozi Embroidery', 'Padded Fit'],
    portfolioImages: [
      'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=600&q=80'
    ],
    priceRange: '₹800 - ₹3,500',
    turnaroundTime: '48 - 72 Hours',
    availability: 'Available',
    rating: 4.9,
    reviewsCount: 310,
    completedOrdersCount: 1450,
    bio: 'Over 22 years of master craftsmanship creating precision-fit saree blouses, padded corsets, and festival garments.'
  },
  {
    id: 'tlr_2',
    userId: 'usr_tlr_2',
    name: 'Silk & Stitch Studio (Craftsman Farooq)',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80',
    location: 'Charminar Heritage Quarter, Hyderabad',
    city: 'Hyderabad',
    specialties: ['Royal Anarkalis', 'Lehenga Latkan', 'Hyderabadi Khada Dupatta', 'Maggan Work'],
    portfolioImages: [
      'https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=600&q=80'
    ],
    priceRange: '₹1,200 - ₹6,000',
    turnaroundTime: '3 - 5 Days',
    availability: 'Available',
    rating: 4.8,
    reviewsCount: 184,
    completedOrdersCount: 890,
    bio: 'Heritage master tailor preserving traditional Hyderabadi handwork with modern laser precision measurements.'
  },
  {
    id: 'tlr_3',
    userId: 'usr_tlr_3',
    name: 'Bespoke Atelier Nazia',
    avatar: 'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?auto=format&fit=crop&w=400&q=80',
    location: 'Jubilee Hills, Hyderabad',
    city: 'Hyderabad',
    specialties: ['Indo-Western Trousers', 'Corset Blouses', 'Drape Sarees', '24h Alteration'],
    portfolioImages: [
      'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=600&q=80'
    ],
    priceRange: '₹1,500 - ₹5,000',
    turnaroundTime: '24 - 48 Hours',
    availability: 'Available',
    rating: 5.0,
    reviewsCount: 92,
    completedOrdersCount: 420,
    bio: 'Specialized fashion institute graduate offering high-fashion precision tailoring, rapid 24h alteration turnarounds, and custom sample development.'
  }
];

export const DEMO_PRODUCTS: Product[] = [
  {
    id: 'prod_1',
    boutiqueId: 'btq_1',
    boutiqueName: 'Zari & Silk Studio',
    name: 'Crimson Velvet Bridal Silk Blouse',
    price: 3499,
    originalPrice: 4500,
    category: 'Blouse',
    description: 'Exquisite royal crimson velvet blouse featuring handcrafted Aari embroidery, sweetheart neckline, padded interior, and potli tassel back closure.',
    craft: 'Aari embroidery & zari work',
    fabric: 'Silk velvet',
    region: 'Telangana',
    location: 'Banjara Hills, Hyderabad',
    occasions: ['Wedding', 'Festive', 'Party Wear'],
    deliveryEstimate: '3–5 days',
    images: {
      front: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80',
      back: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=800&q=80',
      detail: 'https://images.unsplash.com/photo-1609357605129-26f69add5d6e?auto=format&fit=crop&w=800&q=80',
      fabric: 'https://images.unsplash.com/photo-1528459801416-a9e53bbf4e17?auto=format&fit=crop&w=800&q=80',
      model: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=800&q=80'
    },
    colors: ['Crimson Red', 'Obsidian Black', 'Muted Gold'],
    tags: ['Wedding', 'Bridal', 'Velvet', 'Festive', 'HANDLOOM', 'CUSTOM STITCH'],
    readyToWear: true,
    supportsCustomStitch: true,
    supportsMixMatch: true,
    rating: 4.9,
    reviewsCount: 38,
    createdAt: '2026-09-15',
    variants: [
      { id: 'var_1_s', productId: 'prod_1', size: 'S', color: 'Crimson Red', colorHex: '#A93226', quantity: 3, reservedQuantity: 0, sku: 'ZARI-BLS-RED-S' },
      { id: 'var_1_m', productId: 'prod_1', size: 'M', color: 'Crimson Red', colorHex: '#A93226', quantity: 5, reservedQuantity: 1, sku: 'ZARI-BLS-RED-M' },
      { id: 'var_1_l', productId: 'prod_1', size: 'L', color: 'Crimson Red', colorHex: '#A93226', quantity: 1, reservedQuantity: 0, sku: 'ZARI-BLS-RED-L' },
      { id: 'var_1_xl', productId: 'prod_1', size: 'XL', color: 'Crimson Red', colorHex: '#A93226', quantity: 0, reservedQuantity: 0, sku: 'ZARI-BLS-RED-XL' }
    ]
  },
  {
    id: 'prod_2',
    boutiqueId: 'btq_1',
    boutiqueName: 'Zari & Silk Studio',
    name: 'Raw Silk Pleated Tiered Skirt',
    price: 4999,
    originalPrice: 6200,
    category: 'Skirt',
    description: 'Sculpted raw silk skirt with intricate gold zari piping along the hemline. High-waisted structured silhouette.',
    craft: 'Zari border work',
    fabric: 'Raw silk',
    region: 'Telangana',
    location: 'Banjara Hills, Hyderabad',
    occasions: ['Wedding', 'Festive', 'Party Wear'],
    deliveryEstimate: '2–4 days',
    images: {
      front: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=800&q=80',
      back: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=800&q=80',
      detail: 'https://images.unsplash.com/photo-1528459801416-a9e53bbf4e17?auto=format&fit=crop&w=800&q=80'
    },
    colors: ['Ivory Cream', 'Obsidian Black'],
    tags: ['Lehenga', 'Festive', 'Zari', 'Party Wear', 'READY TODAY'],
    readyToWear: true,
    supportsCustomStitch: true,
    supportsMixMatch: true,
    rating: 4.8,
    reviewsCount: 29,
    createdAt: '2026-09-18',
    variants: [
      { id: 'var_2_s', productId: 'prod_2', size: 'S', color: 'Ivory Cream', colorHex: '#FAF7F2', quantity: 4, reservedQuantity: 0, sku: 'ZARI-SKT-IVR-S' },
      { id: 'var_2_m', productId: 'prod_2', size: 'M', color: 'Ivory Cream', colorHex: '#FAF7F2', quantity: 2, reservedQuantity: 0, sku: 'ZARI-SKT-IVR-M' },
      { id: 'var_2_l', productId: 'prod_2', size: 'L', color: 'Ivory Cream', colorHex: '#FAF7F2', quantity: 3, reservedQuantity: 0, sku: 'ZARI-SKT-IVR-L' }
    ]
  },
  {
    id: 'prod_3',
    boutiqueId: 'btq_2',
    boutiqueName: 'Nizam Heritage Couture',
    name: 'Emerald Green Zardozi Anarkali Suit',
    price: 8999,
    originalPrice: 11500,
    category: 'Anarkali',
    description: 'Floor-length pure chanderi silk Anarkali in deep forest emerald green, embellished with antique copper Zardozi embroidery.',
    craft: 'Zardozi hand embroidery',
    fabric: 'Chanderi silk',
    region: 'Telangana',
    location: 'Jubilee Hills, Hyderabad',
    occasions: ['Wedding', 'Festive'],
    deliveryEstimate: '4–6 days',
    images: {
      front: 'https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=800&q=80',
      back: 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=800&q=80'
    },
    colors: ['Emerald Green', 'Royal Gold'],
    tags: ['Anarkali', 'Wedding', 'Festive', 'Royal', 'NEAR YOU'],
    readyToWear: true,
    supportsCustomStitch: true,
    supportsMixMatch: false,
    rating: 5.0,
    reviewsCount: 45,
    createdAt: '2026-09-10',
    variants: [
      { id: 'var_3_m', productId: 'prod_3', size: 'M', color: 'Emerald Green', colorHex: '#1E4620', quantity: 2, reservedQuantity: 0, sku: 'NZM-ANK-GRN-M' },
      { id: 'var_3_l', productId: 'prod_3', size: 'L', color: 'Emerald Green', colorHex: '#1E4620', quantity: 4, reservedQuantity: 0, sku: 'NZM-ANK-GRN-L' }
    ]
  },
  {
    id: 'prod_4',
    boutiqueId: 'btq_3',
    boutiqueName: 'KalaKriti Handlooms',
    name: 'Pochampally Ikkat Cotton Kurti Tunic',
    price: 1899,
    originalPrice: 2400,
    category: 'Kurti',
    description: 'Handwoven 100% organic cotton geometric Ikkat tunic with wooden button details and breathable side slits.',
    craft: 'Pochampally Ikat',
    fabric: 'Organic cotton',
    region: 'Telangana',
    location: 'Gachibowli, Hyderabad',
    occasions: ['Casual', 'Office Wear'],
    deliveryEstimate: '1–3 days',
    images: {
      front: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=800&q=80',
      detail: 'https://images.unsplash.com/photo-1528459801416-a9e53bbf4e17?auto=format&fit=crop&w=800&q=80'
    },
    colors: ['Indigo Earth', 'Terracotta'],
    tags: ['Casual', 'HANDLOOM', 'Ikkat', 'Office Wear', 'READY TODAY'],
    readyToWear: true,
    supportsCustomStitch: true,
    supportsMixMatch: true,
    rating: 4.7,
    reviewsCount: 62,
    createdAt: '2026-09-20',
    variants: [
      { id: 'var_4_s', productId: 'prod_4', size: 'S', color: 'Indigo Earth', colorHex: '#332313', quantity: 8, reservedQuantity: 0, sku: 'KK-KRT-IKT-S' },
      { id: 'var_4_m', productId: 'prod_4', size: 'M', color: 'Indigo Earth', colorHex: '#332313', quantity: 12, reservedQuantity: 0, sku: 'KK-KRT-IKT-M' },
      { id: 'var_4_l', productId: 'prod_4', size: 'L', color: 'Indigo Earth', colorHex: '#332313', quantity: 5, reservedQuantity: 0, sku: 'KK-KRT-IKT-L' }
    ]
  },
  {
    id: 'prod_5',
    boutiqueId: 'btq_3',
    boutiqueName: 'KalaKriti Handlooms',
    name: 'Tailored Linen Straight Trouser Pants',
    price: 1599,
    originalPrice: 1999,
    category: 'Pants',
    description: 'High-waisted tailored linen trousers with elastic back band, deep pockets, and ankle slits. Perfect for daily office chic.',
    craft: 'Contemporary tailoring',
    fabric: 'Linen',
    region: 'Telangana',
    location: 'Gachibowli, Hyderabad',
    occasions: ['Office Wear', 'Casual'],
    deliveryEstimate: '2–4 days',
    images: {
      front: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=800&q=80'
    },
    colors: ['Sand Beige', 'Obsidian Black'],
    tags: ['Pants', 'Office Wear', 'Linen', 'Minimal'],
    readyToWear: true,
    supportsCustomStitch: true,
    supportsMixMatch: true,
    rating: 4.8,
    reviewsCount: 54,
    createdAt: '2026-09-21',
    variants: [
      { id: 'var_5_s', productId: 'prod_5', size: 'S', color: 'Sand Beige', colorHex: '#F2ECE1', quantity: 6, reservedQuantity: 0, sku: 'KK-PNT-BGE-S' },
      { id: 'var_5_m', productId: 'prod_5', size: 'M', color: 'Sand Beige', colorHex: '#F2ECE1', quantity: 9, reservedQuantity: 0, sku: 'KK-PNT-BGE-M' }
    ]
  },
  {
    id: 'prod_6',
    boutiqueId: 'btq_4',
    boutiqueName: 'Atelier Maya',
    name: 'Dusty Rose Organza Embroidered Cape Set',
    price: 6499,
    originalPrice: 7999,
    category: 'Dress',
    description: '3-piece modern silhouette: Embroidered bustier, sheer flowy organza cape, and tailored satin cigarette pants.',
    craft: 'Hand embroidery',
    fabric: 'Organza & satin',
    region: 'Karnataka',
    location: 'Indiranagar, Bengaluru',
    occasions: ['Party Wear', 'Wedding'],
    deliveryEstimate: '3–5 days',
    images: {
      front: 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=800&q=80'
    },
    colors: ['Dusty Rose', 'Terracotta Red'],
    tags: ['Indo-Western', 'Party Wear', 'Organza', 'Designer'],
    readyToWear: true,
    supportsCustomStitch: true,
    supportsMixMatch: true,
    rating: 4.9,
    reviewsCount: 31,
    createdAt: '2026-09-22',
    variants: [
      { id: 'var_6_s', productId: 'prod_6', size: 'S', color: 'Dusty Rose', colorHex: '#D9C8AE', quantity: 2, reservedQuantity: 0, sku: 'MYA-CPS-RSE-S' },
      { id: 'var_6_m', productId: 'prod_6', size: 'M', color: 'Dusty Rose', colorHex: '#D9C8AE', quantity: 4, reservedQuantity: 0, sku: 'MYA-CPS-RSE-M' }
    ]
  }
];

export const DEMO_COLLECTIONS: Collection[] = [
  {
    id: 'col_1',
    boutiqueId: 'btq_1',
    boutiqueName: 'Zari & Silk Studio',
    name: 'Diwali Festive Couture 2026',
    bannerImage: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=80',
    description: 'Handcrafted Kanjeevaram silken blouses, zardozi waistcoats, and custom stitched royal festive ensembles.',
    tags: ['Diwali', 'Festive', 'Silk', 'Bespoke'],
    productIds: ['prod_1', 'prod_2'],
    isPublished: true,
    shareableSlug: 'diwali-festive-couture-2026',
    createdAt: '2026-09-25'
  },
  {
    id: 'col_2',
    boutiqueId: 'btq_2',
    boutiqueName: 'Nizam Heritage Couture',
    name: 'Royal Bridal Velvet Edit',
    bannerImage: 'https://images.unsplash.com/photo-1479064555552-3ef4979f8908?auto=format&fit=crop&w=1200&q=80',
    description: 'Royal Hyderabadi heritage Zardozi bridal collection designed for grand wedding celebrations.',
    tags: ['Bridal', 'Velvet', 'Hyderabadi', 'Zardozi'],
    productIds: ['prod_3'],
    isPublished: true,
    shareableSlug: 'royal-bridal-velvet-edit',
    createdAt: '2026-09-26'
  },
  {
    id: 'col_3',
    boutiqueId: 'btq_3',
    boutiqueName: 'KalaKriti Handlooms',
    name: 'Sustainable Daily Workwear',
    bannerImage: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1200&q=80',
    description: 'Breathable organic handwoven Ikkat tunics, linen tailored trousers, and soft everyday silhouettes.',
    tags: ['Workwear', 'Handloom', 'Ikkat', 'Linen'],
    productIds: ['prod_4', 'prod_5'],
    isPublished: true,
    shareableSlug: 'sustainable-daily-workwear',
    createdAt: '2026-09-28'
  }
];

export const DEMO_FIT_PROFILES: FitProfile[] = [
  {
    id: 'fp_1',
    userId: 'usr_cust_1',
    profileName: 'Ananya\'s Saree Blouse Fit',
    bodyShape: 'Hourglass',
    heightInches: 65,
    isDefault: true,
    notes: 'Prefers deep back neck (10.5 in) with tight armhole fit and firm padded bust.',
    favoriteTailorId: 'tlr_1',
    measurements: [
      {
        id: 'ms_1',
        userId: 'usr_cust_1',
        garmentType: 'Blouse',
        values: {
          bust: 34.5,
          waist: 28.0,
          shoulder: 14.5,
          armhole: 15.0,
          bicep: 11.5,
          sleeveLength: 10.0,
          garmentLength: 14.0,
          neckDepthFront: 7.5,
          neckDepthBack: 10.5
        },
        unit: 'inches',
        measuredBy: 'strip_qr',
        verified: true,
        updatedAt: '2026-09-20'
      }
    ]
  }
];

export const DEMO_ORDERS: Order[] = [
  {
    id: 'ord_1001',
    orderNumber: 'TS-2026-8941',
    userId: 'usr_cust_1',
    userName: 'Ananya Sharma',
    userPhone: '+91 98765 43210',
    items: [
      {
        id: 'item_1',
        productId: 'prod_1',
        product: DEMO_PRODUCTS[0],
        variantId: 'var_1_m',
        size: 'M',
        color: 'Crimson Red',
        quantity: 1,
        price: 3499,
        isCustomStitch: true
      }
    ],
    totalAmount: 3698,
    deliveryFee: 99,
    tax: 100,
    status: 'in_stitching',
    paymentStatus: 'demo',
    paymentMethod: 'UPI',
    shippingAddress: 'Flat 402, Lotus Heights, Road No. 36, Jubilee Hills, Hyderabad',
    boutiqueIds: ['btq_1'],
    tailorId: 'tlr_1',
    deliveryAgentId: 'usr_del_1',
    qrCodeUrl: 'https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=TEJSTITCH-ORD-1001',
    isCustomOrder: true,
    designSpecId: 'spec_1',
    measurementRecordId: 'ms_1',
    createdAt: '2026-10-01 11:30 AM',
    estimatedDeliveryDate: '2026-10-05',
    trackingTimeline: [
      { step: 'placed', title: 'Order Placed & Payment Confirmed', description: 'Customer confirmed order via Google Pay UPI.', timestamp: '2026-10-01 11:30 AM', completed: true },
      { step: 'pickup_scheduled', title: 'Pickup & Agent Assigned', description: 'Agent Vikram assigned to collect package from boutique.', timestamp: '2026-10-01 02:00 PM', completed: true },
      { step: 'picked_up', title: 'Picked Up by Delivery Partner', description: 'QR Code verified at pickup boutique.', timestamp: '2026-10-01 04:15 PM', completed: true, proofImageUrl: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=400&q=80' },
      { step: 'at_boutique', title: 'With Master Tailor Ramesh', description: 'Tailor reviewing Design Spec and Fit Profile.', timestamp: '2026-10-02 10:00 AM', completed: true },
      { step: 'in_stitching', title: 'Custom Stitching in Progress', description: 'Master Ramesh crafting deep U-neck crimson velvet blouse.', timestamp: '2026-10-03 09:00 AM', completed: true },
      { step: 'quality_check', title: 'Tejstitch Quality Check Passed', description: 'Inspecting seam durability, finish, and accurate specifications.', timestamp: 'Pending', completed: false },
      { step: 'out_for_delivery', title: 'Out For Delivery', description: 'Package in transit with delivery agent.', timestamp: 'Pending', completed: false },
      { step: 'delivered', title: 'Delivered', description: 'Verified with Customer OTP.', timestamp: 'Pending', completed: false }
    ]
  }
];

export const DEMO_DELIVERY_TASKS: DeliveryTask[] = [
  {
    id: 'tsk_501',
    orderId: 'ord_1001',
    orderNumber: 'TS-2026-8941',
    agentId: 'usr_del_1',
    taskType: 'tailor_to_customer',
    pickupAddress: 'Master Ramesh Tailors, Shop 4, Madhapur, Hyderabad',
    deliveryAddress: 'Flat 402, Lotus Heights, Road No. 36, Jubilee Hills, Hyderabad',
    senderName: 'Master Ramesh',
    senderPhone: '+91 98888 77777',
    recipientName: 'Ananya Sharma',
    recipientPhone: '+91 98765 43210',
    status: 'assigned',
    packageQrCode: 'TEJSTITCH-ORD-1001',
    deliveryOtp: '4892',
    earnings: 140,
    assignedAt: '2026-10-03 02:00 PM'
  }
];

export const DEMO_SAVED_OUTFITS: SavedOutfit[] = [
  {
    id: 'outfit_1',
    userId: 'usr_cust_1',
    title: 'Festive Velvet & Cream Silk Ensemble',
    topProduct: DEMO_PRODUCTS[0],
    bottomProduct: DEMO_PRODUCTS[1],
    previewImageUrl: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=800&q=80',
    totalPrice: 8498,
    createdAt: '2026-09-30'
  }
];

export const DEMO_REVIEWS: Review[] = [
  {
    id: 'rev_1',
    targetType: 'boutique',
    targetId: 'btq_1',
    userId: 'usr_cust_1',
    userName: 'Ananya S.',
    userAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80',
    rating: 5,
    comment: 'The stitching quality on my velvet bridal blouse was impeccable! Master Ramesh got the bust and back neck depth exactly as requested on my Fit Profile.',
    fitFeedback: 'Fit Status: Perfect',
    date: '2026-09-28'
  }
];
