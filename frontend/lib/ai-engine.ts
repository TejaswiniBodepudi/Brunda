import { Product, DesignSpec, MeasurementValues } from './types';

export interface OutfitPreviewRequest {
  topProduct?: Product;
  bottomProduct?: Product;
  footwearProduct?: Product;
  accessoryProduct?: Product;
  userPhotoUrl?: string;
  userAvatarType?: 'model_female_1' | 'model_female_2' | 'custom_upload';
  occasion?: string;
  colorPreference?: string;
  accessoryPreference?: string;
  footwearPreference?: string;
}

export interface OutfitPreviewResponse {
  previewImageUrl: string;
  isVisualApproximation: boolean;
  disclaimer: string;
  styleTags: string[];
}

export interface SearchQueryAnalysis {
  category?: string;
  maxPrice?: number;
  color?: string;
  occasion?: string;
  locationNearMe?: boolean;
  keywords: string[];
}

export class AIServiceLayer {
  /**
   * Provides a deterministic local styling suggestion until a model service is connected.
   */
  public async generateOutfitPreview(req: OutfitPreviewRequest): Promise<OutfitPreviewResponse> {
    const selectedProducts = [req.topProduct, req.bottomProduct].filter(
      (product): product is Product => Boolean(product)
    );
    const previewImage = req.topProduct?.images.front || req.bottomProduct?.images.front ||
      'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=800&q=80';
    const styleTags = Array.from(new Set(
      [req.occasion, req.colorPreference, ...selectedProducts.flatMap(product => product.tags)]
        .filter((tag): tag is string => Boolean(tag))
        .filter(tag => !/ready today|custom stitch/i.test(tag))
    )).slice(0, 3);

    return {
      previewImageUrl: previewImage,
      isVisualApproximation: true,
      disclaimer: 'Demo styling suggestion based on catalog colors and tags. No external AI inference or virtual try-on is connected.',
      styleTags
    };
  }

  /**
   * Parses natural language customer search queries like "black party wear dress under 1500"
   */
  public parseSearchQuery(query: string): SearchQueryAnalysis {
    const q = query.toLowerCase();
    const analysis: SearchQueryAnalysis = {
      keywords: q.split(' ').filter(w => w.length > 2)
    };

    // Category matching
    if (q.includes('blouse')) analysis.category = 'Blouse';
    else if (q.includes('kurti') || q.includes('tunic')) analysis.category = 'Kurti';
    else if (q.includes('dress') || q.includes('cape')) analysis.category = 'Dress';
    else if (q.includes('pant') || q.includes('trouser')) analysis.category = 'Pants';
    else if (q.includes('skirt') || q.includes('lehenga')) analysis.category = 'Skirt';
    else if (q.includes('anarkali')) analysis.category = 'Anarkali';

    // Price extraction ("under 1500", "below 5000", "< 3000")
    const priceMatch = q.match(/(?:under|below|<|upto)\s*₹?\s*(\d+)/i) || q.match(/(\d+)\s*(?:rs|inr|rupees)/i);
    if (priceMatch) {
      analysis.maxPrice = parseInt(priceMatch[1], 10);
    }

    // Color extraction
    const colors = ['red', 'crimson', 'black', 'white', 'ivory', 'green', 'emerald', 'rose', 'pink', 'gold', 'indigo'];
    for (const c of colors) {
      if (q.includes(c)) {
        analysis.color = c;
        break;
      }
    }

    // Occasion extraction
    if (q.includes('wedding') || q.includes('bridal')) analysis.occasion = 'Wedding';
    else if (q.includes('festive') || q.includes('diwali')) analysis.occasion = 'Festive';
    else if (q.includes('office') || q.includes('work')) analysis.occasion = 'Office Wear';
    else if (q.includes('party')) analysis.occasion = 'Party Wear';

    // Location near me
    if (q.includes('near me') || q.includes('local') || q.includes('nearby')) {
      analysis.locationNearMe = true;
    }

    return analysis;
  }

  /**
   * Generates structured Design Specification Card from user inspiration inputs
   */
  public generateDesignSpec(
    garmentType: string, 
    userInputs: Partial<DesignSpec>
  ): DesignSpec {
    return {
      id: `spec_${Date.now()}`,
      userId: userInputs.userId || 'usr_cust_1',
      garmentType: garmentType || 'Blouse',
      neckStyle: userInputs.neckStyle || 'Sweetheart Neck',
      sleeveStyle: userInputs.sleeveStyle || 'Elbow Length',
      lengthStyle: userInputs.lengthStyle || 'Standard (14 in)',
      fitType: userInputs.fitType || 'Padded Firm Fit',
      backDesign: userInputs.backDesign || 'Deep U with Potli Tassels',
      fabricChoice: userInputs.fabricChoice || 'Raw Silk Velvet',
      colorChoice: userInputs.colorChoice || 'Crimson Red',
      embroideryDetails: userInputs.embroideryDetails || 'Intricate Zardozi & Antique Gold Aari Work',
      specialInstructions: userInputs.specialInstructions || 'No special instructions',
      referenceImages: userInputs.referenceImages || [
        'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=600&q=80'
      ],
      selectedTailorId: userInputs.selectedTailorId,
      estimatedPrice: userInputs.estimatedPrice,
      createdAt: new Date().toLocaleDateString()
    };
  }

  /**
   * Cross-boutique "Complete The Look" AI recommendation logic
   */
  public recommendCompleteLook(targetProduct: Product, allProducts: Product[]): {
    suggestedTops: Product[];
    suggestedBottoms: Product[];
    suggestedAccessories: Product[];
  } {
    const suggestedTops = allProducts.filter(
      p => (p.category === 'Blouse' || p.category === 'Kurti') && p.id !== targetProduct.id
    ).slice(0, 2);

    const suggestedBottoms = allProducts.filter(
      p => (p.category === 'Skirt' || p.category === 'Pants') && p.id !== targetProduct.id
    ).slice(0, 2);

    return {
      suggestedTops,
      suggestedBottoms,
      suggestedAccessories: []
    };
  }
}

export const aiEngine = new AIServiceLayer();
