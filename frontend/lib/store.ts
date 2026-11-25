import { 
  User, UserRole, Boutique, Tailor, DeliveryAgent, Product, Collection, 
  DesignSpec, MeasurementRecord, FitProfile, CartItem, Order, OrderStatus, 
  DeliveryTask, AlterationRequest, SavedOutfit, Review, ProductVariant 
} from './types';
import { 
  DEMO_USERS, DEMO_BOUTIQUES, DEMO_TAILORS, DEMO_PRODUCTS, 
  DEMO_COLLECTIONS, DEMO_FIT_PROFILES, DEMO_ORDERS, 
  DEMO_DELIVERY_TASKS, DEMO_SAVED_OUTFITS, DEMO_REVIEWS 
} from './mock-data';

class TejstitchStore {
  private activeRole: UserRole = 'customer';
  private currentUser: User = DEMO_USERS[0];

  private products: Product[] = [...DEMO_PRODUCTS];
  private boutiques: Boutique[] = [...DEMO_BOUTIQUES];
  private tailors: Tailor[] = [...DEMO_TAILORS];
  private collections: Collection[] = [...DEMO_COLLECTIONS];
  private fitProfiles: FitProfile[] = [...DEMO_FIT_PROFILES];
  private cart: CartItem[] = [];
  private orders: Order[] = [...DEMO_ORDERS];
  private deliveryTasks: DeliveryTask[] = [...DEMO_DELIVERY_TASKS];
  private alterationRequests: AlterationRequest[] = [];
  private savedOutfits: SavedOutfit[] = [...DEMO_SAVED_OUTFITS];
  private reviews: Review[] = [...DEMO_REVIEWS];

  private listeners: Array<() => void> = [];

  constructor() {
    if (typeof window !== 'undefined') {
      this.loadFromLocalStorage();
    }
  }

  private notify() {
    this.saveToLocalStorage();
    this.listeners.forEach(fn => fn());
  }

  public subscribe(fn: () => void) {
    this.listeners.push(fn);
    return () => {
      this.listeners = this.listeners.filter(l => l !== fn);
    };
  }

  private saveToLocalStorage() {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem('tejstitch_active_role', this.activeRole);
      localStorage.setItem('tejstitch_cart', JSON.stringify(this.cart));
      localStorage.setItem('tejstitch_orders', JSON.stringify(this.orders));
      localStorage.setItem('tejstitch_products', JSON.stringify(this.products));
      localStorage.setItem('tejstitch_fit_profiles', JSON.stringify(this.fitProfiles));
      localStorage.setItem('tejstitch_delivery_tasks', JSON.stringify(this.deliveryTasks));
      localStorage.setItem('tejstitch_alteration_requests', JSON.stringify(this.alterationRequests));
      localStorage.setItem('tejstitch_tailors', JSON.stringify(this.tailors));
    } catch (e) {
      console.error('Storage error', e);
    }
  }

  private hydrateProductMetadata(product: Product): Product {
    const catalogProduct = DEMO_PRODUCTS.find(item => item.id === product.id);
    return {
      ...(catalogProduct || {}),
      ...product,
      craft: product.craft || catalogProduct?.craft || product.tags?.[0] || 'Custom tailoring',
      fabric: product.fabric || catalogProduct?.fabric || 'Selected fabric',
      region: product.region || catalogProduct?.region || 'Telangana',
      location: product.location || catalogProduct?.location || 'Hyderabad',
      occasions: product.occasions || catalogProduct?.occasions || ['Custom'],
      deliveryEstimate: product.deliveryEstimate || catalogProduct?.deliveryEstimate || '5–7 days'
    };
  }

  private loadFromLocalStorage() {
    try {
      const storedRole = localStorage.getItem('tejstitch_active_role') as UserRole;
      const validRoles: UserRole[] = ['customer', 'boutique', 'tailor', 'delivery_agent', 'admin'];
      if (validRoles.includes(storedRole)) {
        this.activeRole = storedRole;
        this.currentUser = DEMO_USERS.find(user => user.role === storedRole) || DEMO_USERS[0];
      }

      const storedProducts = localStorage.getItem('tejstitch_products');
      if (storedProducts) {
        const parsedProducts: unknown = JSON.parse(storedProducts);
        if (Array.isArray(parsedProducts)) {
          this.products = (parsedProducts as Product[]).map(product => this.hydrateProductMetadata(product));
        }
      }

      const storedCart = localStorage.getItem('tejstitch_cart');
      if (storedCart) {
        try {
          const parsed = JSON.parse(storedCart);
          if (Array.isArray(parsed)) {
            this.cart = parsed
              .map(i => this.sanitizeAndHydrateCartItem(i))
              .filter((i): i is CartItem => i !== null);
          }
        } catch (e) {
          this.cart = [];
        }
      }

      const storedOrders = localStorage.getItem('tejstitch_orders');
      if (storedOrders) this.orders = JSON.parse(storedOrders);

      const storedFit = localStorage.getItem('tejstitch_fit_profiles');
      if (storedFit) this.fitProfiles = JSON.parse(storedFit);

      const storedTasks = localStorage.getItem('tejstitch_delivery_tasks');
      if (storedTasks) this.deliveryTasks = JSON.parse(storedTasks);

      const storedTailors = localStorage.getItem('tejstitch_tailors');
      if (storedTailors) this.tailors = JSON.parse(storedTailors);
    } catch (e) {
      console.error('Load error', e);
    }
  }

  // --- ROLE MANAGEMENT & ACCESS CONTROL ---
  public getRole(): UserRole {
    return this.activeRole;
  }

  public setRole(role: UserRole) {
    this.activeRole = role;
    const match = DEMO_USERS.find(u => u.role === role);
    if (match) {
      this.currentUser = match;
    }
    this.notify();
  }

  public getCurrentUser(): User {
    return this.currentUser;
  }

  // --- PRODUCTS & INVENTORY LOGIC ---
  public getProducts(): Product[] {
    return this.products;
  }

  public getProductById(id: string): Product | undefined {
    return this.products.find(p => p.id === id);
  }

  public addProduct(product: Product) {
    this.products.unshift(product);
    this.notify();
  }

  public updateInventory(productId: string, variantId: string, deltaQuantity: number) {
    const prod = this.products.find(p => p.id === productId);
    if (!prod) return false;
    const variant = prod.variants.find(v => v.id === variantId);
    if (!variant) return false;

    if (variant.quantity + deltaQuantity < 0) {
      return false;
    }

    variant.quantity += deltaQuantity;
    this.notify();
    return true;
  }

  // --- BOUTIQUES & COLLECTIONS ---
  public getBoutiques(): Boutique[] {
    return this.boutiques;
  }

  public getBoutiqueById(id: string): Boutique | undefined {
    return this.boutiques.find(b => b.id === id);
  }

  public getCollections(): Collection[] {
    return this.collections;
  }

  public getCollectionById(id: string): Collection | undefined {
    return this.collections.find(c => c.id === id);
  }

  public createCollection(collection: Collection) {
    this.collections.unshift(collection);
    this.notify();
  }

  public generateShareableWhatsAppLink(collectionOrProduct: Collection | Product): string {
    const isCollection = 'productIds' in collectionOrProduct;
    const slug = isCollection ? collectionOrProduct.shareableSlug : collectionOrProduct.id;
    const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'https://tejstitch.com';
    const link = `${baseUrl}/${isCollection ? 'collection' : 'product'}/${slug}`;
    const text = encodeURIComponent(
      `✨ Discover the new collection "${collectionOrProduct.name}" by ${collectionOrProduct.boutiqueName} on Tejstitch!\n\nView & Shop now: ${link}`
    );
    return `https://wa.me/?text=${text}`;
  }

  // --- TAILORS ---
  public getTailors(): Tailor[] {
    return this.tailors;
  }

  public getTailorById(id: string): Tailor | undefined {
    return this.tailors.find(t => t.id === id);
  }

  public toggleTailorAvailability(tailorId: string, status: 'Available' | 'Busy' | 'Fully Booked') {
    const tailor = this.tailors.find(t => t.id === tailorId);
    if (tailor) {
      tailor.availability = status;
      this.notify();
    }
  }

  // --- CART HYDRATION & DEFENSIVE SANITIZATION ---
  public sanitizeAndHydrateCartItem(item: any): CartItem | null {
    if (!item || typeof item !== 'object') return null;

    const id = item.id || `cart_${Math.random().toString(36).substring(2, 9)}`;
    const productId = item.productId || item.product?.id || 'prod_1';
    const quantity = typeof item.quantity === 'number' && item.quantity > 0 ? item.quantity : 1;
    const price = typeof item.price === 'number' ? item.price : (item.product?.price || 1999);
    const size = item.size || 'M';
    const color = item.color || 'Standard';
    const variantId = item.variantId || 'var_1';
    const isCustomStitch = Boolean(item.isCustomStitch);
    const designSpec = item.designSpec;

    let resolvedProduct: Product | undefined = item.product;

    if (!resolvedProduct || !resolvedProduct.images || !resolvedProduct.images.front) {
      const foundInCatalog = this.products.find(p => p.id === productId);
      if (foundInCatalog) {
        resolvedProduct = foundInCatalog;
      }
    }
    if (resolvedProduct) {
      resolvedProduct = this.hydrateProductMetadata(resolvedProduct);
    }

    const fallbackImg = 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=800&q=80';

    if (!resolvedProduct) {
      resolvedProduct = {
        id: productId,
        boutiqueId: 'btq_1',
        boutiqueName: 'Tejstitch Boutique',
        name: 'Custom Fashion Garment',
        price: price,
        category: 'Dress',
        description: 'Handcrafted custom couture garment',
        craft: 'Custom tailoring',
        fabric: 'Selected with tailor',
        region: 'Telangana',
        location: 'Hyderabad',
        occasions: ['Custom'],
        deliveryEstimate: '7–10 days',
        images: { front: fallbackImg },
        colors: [color],
        tags: ['Custom'],
        readyToWear: false,
        supportsCustomStitch: true,
        supportsMixMatch: false,
        variants: [{ id: variantId, productId, size: size as any, color, colorHex: '#000', quantity: 10, reservedQuantity: 0, sku: 'TS-CUST' }],
        rating: 4.9,
        reviewsCount: 10,
        createdAt: new Date().toISOString()
      };
    } else {
      const safeImages = {
        front: resolvedProduct.images?.front || resolvedProduct.images?.model || fallbackImg,
        back: resolvedProduct.images?.back,
        detail: resolvedProduct.images?.detail,
        fabric: resolvedProduct.images?.fabric,
        model: resolvedProduct.images?.model
      };
      resolvedProduct = {
        ...resolvedProduct,
        images: safeImages,
        name: resolvedProduct.name || 'Couture Garment',
        boutiqueName: resolvedProduct.boutiqueName || 'Local Boutique'
      };
    }

    return {
      id,
      productId,
      product: resolvedProduct,
      variantId,
      size,
      color,
      quantity,
      price,
      isCustomStitch,
      designSpec
    };
  }

  public getCartItemImage(item: CartItem): string {
    const fallback = 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=400&q=80';
    if (!item || !item.product) return fallback;
    return item.product.images?.front || item.product.images?.model || fallback;
  }

  public getCartItemName(item: CartItem): string {
    return item?.product?.name || 'Couture Garment';
  }

  public getCartItemBoutique(item: CartItem): string {
    return item?.product?.boutiqueName || 'Local Boutique';
  }

  // --- CART & CHECKOUT ---
  public getCart(): CartItem[] {
    this.cart = this.cart
      .map(i => this.sanitizeAndHydrateCartItem(i))
      .filter((i): i is CartItem => i !== null);
    return this.cart;
  }

  public addToCart(item: CartItem) {
    const hydrated = this.sanitizeAndHydrateCartItem(item);
    if (!hydrated) return;

    const prod = this.getProductById(hydrated.productId);
    if (prod) {
      const variant = prod.variants.find(v => v.id === hydrated.variantId || v.size === hydrated.size);
      if (variant && variant.quantity <= 0) {
        throw new Error(`Item ${prod.name} (${hydrated.size}) is currently out of stock.`);
      }
    }

    const existingIndex = this.cart.findIndex(
      ci => ci.productId === hydrated.productId && ci.size === hydrated.size && ci.color === hydrated.color
    );

    if (existingIndex > -1) {
      this.cart[existingIndex].quantity += hydrated.quantity;
    } else {
      this.cart.push(hydrated);
    }
    this.notify();
  }

  public updateCartQuantity(cartItemId: string, newQuantity: number) {
    if (newQuantity <= 0) {
      this.removeFromCart(cartItemId);
      return;
    }
    const item = this.cart.find(c => c.id === cartItemId);
    if (item) {
      item.quantity = newQuantity;
      this.notify();
    }
  }

  public removeFromCart(cartItemId: string) {
    this.cart = this.cart.filter(c => c.id !== cartItemId);
    this.notify();
  }

  public clearCart() {
    this.cart = [];
    this.notify();
  }

  public getCartTotal(): number {
    return this.cart.reduce((sum, item) => sum + (item.price || 0) * (item.quantity || 1), 0);
  }

  // --- SHARED ORDER LIFECYCLE & WORKFLOW ENGINE ---
  public getOrders(): Order[] {
    return this.orders;
  }

  public getOrderById(id: string): Order | undefined {
    return this.orders.find(o => o.id === id);
  }

  public placeOrder(paymentMethod: Order['paymentMethod'], shippingAddress: string, selectedTailorId?: string): Order {
    if (this.cart.length === 0) {
      throw new Error('Cart is empty');
    }

    if (!shippingAddress.trim()) {
      throw new Error('A delivery address is required');
    }

    const inventoryAdjustments: Array<{ variant: Product['variants'][number]; quantity: number }> = [];
    for (const item of this.cart) {
      const prod = this.getProductById(item.productId);
      if (!prod) {
        if (item.isCustomStitch) continue;
        throw new Error(`Product ${item.productId} is no longer available`);
      }

      const variant = prod.variants.find(v => v.id === item.variantId || v.size === item.size);
      if (!variant) {
        if (item.isCustomStitch) continue;
        throw new Error(`Size ${item.size} is no longer available for ${prod.name}`);
      }
      if (variant.quantity < item.quantity) {
        throw new Error(`Insufficient inventory for ${prod.name} (${item.size}). Available: ${variant.quantity}`);
      }
      inventoryAdjustments.push({ variant, quantity: item.quantity });
    }

    inventoryAdjustments.forEach(({ variant, quantity }) => {
      variant.quantity -= quantity;
    });

    const subtotal = this.getCartTotal();
    const deliveryFee = 99;
    const tax = Math.round(subtotal * 0.05);
    const totalAmount = subtotal + deliveryFee + tax;

    const uniqueBoutiqueIds = Array.from(new Set(this.cart.map(i => i.product.boutiqueId)));
    const isCustom = this.cart.some(i => i.isCustomStitch);
    const orderId = `ord_${Date.now()}`;
    const orderNumber = `TS-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    const newOrder: Order = {
      id: orderId,
      orderNumber,
      userId: this.currentUser.id,
      userName: this.currentUser.name,
      userPhone: this.currentUser.phone,
      items: [...this.cart],
      totalAmount,
      deliveryFee,
      tax,
      status: isCustom ? 'tailor_pending' : 'placed',
      paymentStatus: 'demo',
      paymentMethod,
      shippingAddress: shippingAddress.trim(),
      boutiqueIds: uniqueBoutiqueIds,
      tailorId: selectedTailorId || (isCustom ? 'tlr_1' : undefined),
      deliveryAgentId: 'usr_del_1',
      qrCodeUrl: `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=TEJSTITCH-ORD-${orderNumber}`,
      isCustomOrder: isCustom,
      measurementRecordId: this.cart.find(item => item.designSpec?.measurementRecordId)?.designSpec?.measurementRecordId,
      designSpecId: this.cart.find(item => item.designSpec)?.designSpec?.id,
      createdAt: new Date().toLocaleString(),
      estimatedDeliveryDate: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toLocaleDateString(),
      trackingTimeline: [
        {
          step: 'placed',
          title: 'Order Placed & Payment Confirmed',
          description: `Order ${orderNumber} placed via ${paymentMethod}. Total ₹${totalAmount}.`,
          timestamp: new Date().toLocaleString(),
          completed: true
        },
        {
          step: 'tailor_pending',
          title: isCustom ? 'Tailor Review Pending' : 'Boutique Dispatch Scheduled',
          description: isCustom ? 'Master tailor reviewing Design Spec & Fit Blueprint.' : 'Boutique preparing package.',
          timestamp: new Date().toLocaleString(),
          completed: true
        },
        {
          step: 'tailor_assigned',
          title: 'Tailor Accepted',
          description: 'Waiting for tailor acceptance.',
          timestamp: 'Pending',
          completed: false
        },
        {
          step: 'measurement_confirmed',
          title: 'Measurements Confirmed',
          description: 'Tailor will review the selected fit profile and measurements.',
          timestamp: 'Pending',
          completed: false
        },
        {
          step: 'cutting',
          title: 'Pattern Cutting',
          description: 'Pattern cutting will begin after fit confirmation.',
          timestamp: 'Pending',
          completed: false
        },
        {
          step: 'in_stitching',
          title: isCustom ? 'Custom Stitching in Progress' : 'In Logistics Hub',
          description: 'Garment pattern cutting and precision stitching.',
          timestamp: 'Pending',
          completed: false
        },
        {
          step: 'quality_check',
          title: 'Tejstitch Quality Check Passed',
          description: 'Seam durability and measurement accuracy verified.',
          timestamp: 'Pending',
          completed: false
        },
        {
          step: 'ready_for_pickup',
          title: 'Garment Ready for Pickup',
          description: 'Tailor completed outfit. Awaiting courier pickup.',
          timestamp: 'Pending',
          completed: false
        },
        {
          step: 'out_for_delivery',
          title: 'Out For Delivery',
          description: 'Package in transit with delivery partner Vikram Singh.',
          timestamp: 'Pending',
          completed: false
        },
        {
          step: 'delivered',
          title: 'Delivered',
          description: 'Verified with Customer OTP.',
          timestamp: 'Pending',
          completed: false
        }
      ]
    };

    this.orders.unshift(newOrder);

    const deliveryTask: DeliveryTask = {
      id: `tsk_${Date.now()}`,
      orderId,
      orderNumber,
      agentId: 'usr_del_1',
      taskType: isCustom ? 'tailor_to_customer' : 'boutique_to_customer',
      pickupAddress: isCustom
        ? this.tailors.find(tailor => tailor.id === (selectedTailorId || 'tlr_1'))?.location || 'Master Tailor Studio, Hyderabad'
        : DEMO_BOUTIQUES.find(b => b.id === uniqueBoutiqueIds[0])?.location || 'Boutique Hub, Jubilee Hills',
      deliveryAddress: shippingAddress.trim(),
      senderName: isCustom
        ? this.tailors.find(tailor => tailor.id === (selectedTailorId || 'tlr_1'))?.name || 'Master Tailor Studio'
        : DEMO_BOUTIQUES.find(b => b.id === uniqueBoutiqueIds[0])?.name || 'Tejstitch Boutique',
      senderPhone: isCustom ? '+91 98888 77777' : '+91 91234 56789',
      recipientName: this.currentUser.name,
      recipientPhone: this.currentUser.phone,
      status: 'assigned',
      packageQrCode: `TEJSTITCH-ORD-${orderNumber}`,
      deliveryOtp: `${Math.floor(1000 + Math.random() * 9000)}`,
      earnings: 120,
      assignedAt: new Date().toLocaleString()
    };

    this.deliveryTasks.unshift(deliveryTask);
    this.clearCart();
    this.notify();

    return newOrder;
  }

  // --- ADMIN ACTIONS FOR SHARED ORDER & ECOSYSTEM ---
  public assignTailorToOrder(orderId: string, tailorId: string) {
    const order = this.orders.find(o => o.id === orderId);
    const tailor = this.tailors.find(t => t.id === tailorId);
    if (!order || !tailor) return;

    order.tailorId = tailorId;
    order.status = 'tailor_assigned';
    
    const timestamp = new Date().toLocaleString();
    const pendingStep = order.trackingTimeline.find(step => step.step === 'tailor_pending');
    if (pendingStep) {
      pendingStep.completed = true;
      pendingStep.timestamp = timestamp;
    }
    const assignedStep = order.trackingTimeline.find(step => step.step === 'tailor_assigned');
    if (assignedStep) {
      assignedStep.completed = true;
      assignedStep.timestamp = timestamp;
      assignedStep.description = `${tailor.name} accepted the tailoring order.`;
    }

    this.notify();
  }

  public assignDeliveryAgentToOrder(orderId: string, agentId: string) {
    const order = this.orders.find(o => o.id === orderId);
    if (!order) return;

    order.deliveryAgentId = agentId;
    let task = this.deliveryTasks.find(t => t.orderId === orderId);
    if (task) {
      task.agentId = agentId;
      task.status = 'assigned';
    } else {
      task = {
        id: `tsk_${Date.now()}`,
        orderId: order.id,
        orderNumber: order.orderNumber,
        agentId,
        taskType: order.isCustomOrder ? 'tailor_to_customer' : 'boutique_to_customer',
        pickupAddress: 'Master Ramesh Tailor Studio, Madhapur',
        deliveryAddress: order.shippingAddress,
        senderName: 'Master Ramesh Tailors',
        senderPhone: '+91 98888 77777',
        recipientName: order.userName,
        recipientPhone: order.userPhone,
        status: 'assigned',
        packageQrCode: `TEJSTITCH-ORD-${order.orderNumber}`,
        deliveryOtp: `${Math.floor(1000 + Math.random() * 9000)}`,
        earnings: 140,
        assignedAt: new Date().toLocaleString()
      };
      this.deliveryTasks.unshift(task);
    }

    this.notify();
  }

  public updateOrderStatus(orderId: string, status: OrderStatus, note?: string, proofImageUrl?: string) {
    const order = this.orders.find(o => o.id === orderId);
    if (!order) return;

    order.status = status;
    const timelineStep = order.trackingTimeline.find(t => t.step === status || (status === 'in_stitching' && t.step === 'in_stitching'));
    if (timelineStep) {
      timelineStep.completed = true;
      timelineStep.timestamp = new Date().toLocaleString();
      if (note) timelineStep.description = note;
      if (proofImageUrl) timelineStep.proofImageUrl = proofImageUrl;
    }

    const task = this.deliveryTasks.find(t => t.orderId === orderId);
    if (task) {
      if (status === 'picked_up') task.status = 'picked_up';
      if (status === 'out_for_delivery') task.status = 'in_transit';
      if (status === 'delivered') task.status = 'completed';
    }

    this.notify();
  }

  // --- FIT PROFILES & MEASUREMENTS ---
  public getFitProfiles(): FitProfile[] {
    return this.fitProfiles;
  }

  public saveFitProfile(profile: FitProfile) {
    const index = this.fitProfiles.findIndex(p => p.id === profile.id);
    if (index > -1) {
      this.fitProfiles[index] = profile;
    } else {
      this.fitProfiles.push(profile);
    }
    this.notify();
  }

  public validateMeasurementConsistency(newValues: Record<string, number | undefined>, previousValues?: Record<string, number | undefined>): { valid: boolean; warning?: string } {
    if (!previousValues) return { valid: true };

    for (const key in newValues) {
      const newVal = newValues[key];
      const prevVal = previousValues[key];
      if (newVal !== undefined && prevVal !== undefined) {
        const diff = Math.abs(newVal - prevVal);
        if (diff > 5) {
          return {
            valid: false,
            warning: `Measurement "${key}" changed by ${diff} inches (${prevVal} -> ${newVal}). Please double-check for accuracy.`
          };
        }
      }
    }
    return { valid: true };
  }

  // --- DELIVERY AGENT ACTIONS ---
  public getDeliveryTasks(agentId?: string): DeliveryTask[] {
    if (agentId) return this.deliveryTasks.filter(t => t.agentId === agentId);
    return this.deliveryTasks;
  }

  public updateDeliveryTaskStatus(
    taskId: string, 
    status: DeliveryTask['status'], 
    scannedQrCode?: string, 
    enteredOtp?: string,
    proofUrl?: string
  ) {
    const task = this.deliveryTasks.find(t => t.id === taskId);
    if (!task) return { success: false, message: 'Task not found' };

    if (status === 'picked_up') {
      if (task.status !== 'assigned') return { success: false, message: 'This pickup has already been started or completed.' };
      const order = this.getOrderById(task.orderId);
      if (task.taskType === 'tailor_to_customer' && order?.status !== 'ready_for_pickup') {
        return { success: false, message: 'The tailor has not marked this garment ready for pickup.' };
      }
      if (!scannedQrCode?.trim()) return { success: false, message: 'Scan or enter the package QR code before pickup.' };
      if (scannedQrCode.trim() !== task.packageQrCode) {
        return { success: false, message: 'The scanned QR code does not match this package.' };
      }
      task.pickupProofUrl = proofUrl || 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=400&q=80';
    }

    if (status === 'in_transit') {
      if (task.status !== 'picked_up') return { success: false, message: 'Pick up the package before starting delivery.' };
      task.status = 'in_transit';
      this.updateOrderStatus(task.orderId, 'out_for_delivery', 'Delivery agent started the route to the customer.');
      return { success: true, message: 'Delivery route started' };
    }

    if (status === 'completed') {
      if (task.status !== 'in_transit') return { success: false, message: 'Start the delivery route before completing delivery.' };
      if (!enteredOtp?.trim()) return { success: false, message: 'Enter the customer delivery OTP before completing delivery.' };
      if (enteredOtp.trim() !== task.deliveryOtp) {
        return { success: false, message: 'The delivery OTP is incorrect. Please confirm it with the customer.' };
      }
      task.deliveryProofUrl = proofUrl || 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=400&q=80';
    }

    task.status = status;

    if (status === 'picked_up') {
      this.updateOrderStatus(task.orderId, 'picked_up', 'Package scanned and collected by delivery agent.', proofUrl);
    } else if (status === 'completed') {
      this.updateOrderStatus(task.orderId, 'delivered', 'Handed to customer. OTP verified successfully.', proofUrl);
    }

    this.notify();
    return { success: true, message: `Task status updated to ${status}` };
  }

  // --- ALTERATIONS ---
  public createAlterationRequest(req: Omit<AlterationRequest, 'id' | 'requestedAt' | 'status'>) {
    const newReq: AlterationRequest = {
      ...req,
      id: `alt_${Date.now()}`,
      status: 'submitted',
      requestedAt: new Date().toLocaleString()
    };
    this.alterationRequests.unshift(newReq);
    this.updateOrderStatus(req.orderId, 'alteration_requested', `Customer requested alteration: ${req.details}`);
    this.notify();
    return newReq;
  }

  public getAlterationRequests(): AlterationRequest[] {
    return this.alterationRequests;
  }

  // --- SAVED OUTFITS ---
  public getSavedOutfits(): SavedOutfit[] {
    return this.savedOutfits;
  }

  public saveOutfit(outfit: Omit<SavedOutfit, 'id' | 'createdAt'>) {
    const newOutfit: SavedOutfit = {
      ...outfit,
      id: `outfit_${Date.now()}`,
      createdAt: new Date().toLocaleDateString()
    };
    this.savedOutfits.unshift(newOutfit);
    this.notify();
    return newOutfit;
  }

  public deleteSavedOutfit(id: string) {
    this.savedOutfits = this.savedOutfits.filter(o => o.id !== id);
    this.notify();
  }

  // --- REVIEWS ---
  public getReviews(): Review[] {
    return this.reviews;
  }

  public addReview(review: Omit<Review, 'id' | 'date'>) {
    const newReview: Review = {
      ...review,
      id: `rev_${Date.now()}`,
      date: new Date().toLocaleDateString()
    };
    this.reviews.unshift(newReview);
    this.notify();
  }
}

export const store = new TejstitchStore();
