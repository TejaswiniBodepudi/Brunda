'use client';

import React, { useState, useEffect } from 'react';
import { 
  Store, Package, Plus, Share2, TrendingUp, Users, Heart, 
  DollarSign, AlertCircle, Edit, Check, Eye, ExternalLink, Sparkles 
} from 'lucide-react';
import { store } from '@/lib/store';
import { Boutique, Product, Collection } from '@/lib/types';

export const BoutiqueDashboard: React.FC = () => {
  const [boutique, setBoutique] = useState<Boutique>(store.getBoutiques()[0]);
  const [products, setProducts] = useState<Product[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);

  // Modal / Form States
  const [activeTab, setActiveTab] = useState<'products' | 'collections' | 'inventory' | 'analytics'>('products');
  const [isCreatingCollection, setIsCreatingCollection] = useState(false);
  const [newCollectionName, setNewCollectionName] = useState('Diwali Festive Edit 2026');
  const [newCollectionDesc, setNewCollectionDesc] = useState('Royal silk blouses and handcrafted festive lehengas.');
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    const btqs = store.getBoutiques();
    if (btqs.length > 0) setBoutique(btqs[0]);

    const update = () => {
      const allProds = store.getProducts();
      setProducts(allProds.filter(p => p.boutiqueId === btqs[0]?.id));
      setCollections(store.getCollections().filter(c => c.boutiqueId === btqs[0]?.id));
    };
    update();
    return store.subscribe(update);
  }, []);

  const handleShareWhatsAppCollection = (col: Collection) => {
    const url = store.generateShareableWhatsAppLink(col);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url);
      setToastMsg(`WhatsApp link copied for "${col.name}"!`);
      setTimeout(() => setToastMsg(null), 3500);
    }
    window.open(url, '_blank');
  };

  const handleCreateCollection = (e: React.FormEvent) => {
    e.preventDefault();
    const newCol: Collection = {
      id: `col_${Date.now()}`,
      boutiqueId: boutique.id,
      boutiqueName: boutique.name,
      name: newCollectionName,
      bannerImage: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=80',
      description: newCollectionDesc,
      tags: ['Festive', 'New'],
      productIds: selectedProductIds.length > 0 ? selectedProductIds : products.map(p => p.id),
      isPublished: true,
      shareableSlug: newCollectionName.toLowerCase().replace(/\s+/g, '-'),
      createdAt: new Date().toLocaleDateString()
    };
    store.createCollection(newCol);
    setIsCreatingCollection(false);
    setToastMsg(`Published new collection "${newCollectionName}"!`);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const handleInventoryChange = (productId: string, variantId: string, delta: number) => {
    store.updateInventory(productId, variantId, delta);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 pb-20">
      {/* Toast */}
      {toastMsg && (
        <div className="fixed top-20 right-4 z-50 bg-[#1A1817] text-[#FAF7F2] text-xs px-4 py-3 rounded-xl shadow-2xl border border-amber-500/40 flex items-center gap-2">
          <Share2 className="w-4 h-4 text-amber-400" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* BOUTIQUE DIGITAL STOREFRONT COVER & HEADER */}
      <div className="relative rounded-3xl overflow-hidden bg-[#1A1817] text-[#FAF7F2] shadow-2xl border border-[#E6DEC9]">
        <img 
          src={boutique.coverImage} 
          alt={boutique.name}
          className="w-full h-48 sm:h-64 object-cover opacity-40 mix-blend-overlay"
        />

        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent p-6 flex flex-col justify-end">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
            <div className="flex items-center gap-4">
              <img 
                src={boutique.logo} 
                alt={boutique.name} 
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-white shadow-lg"
              />
              <div>
                <span className="text-[10px] font-mono text-amber-300 uppercase tracking-wider font-bold">
                  TEJSTITCH DEMO STOREFRONT
                </span>
                <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-white">{boutique.name}</h1>
                <p className="text-xs text-stone-300">{boutique.location} • {boutique.openingHours}</p>
              </div>
            </div>

            <div className="flex gap-2">
              <button 
                onClick={() => setIsCreatingCollection(true)}
                className="px-4 py-2 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white text-xs font-bold rounded-xl shadow-lg flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> CREATE NEW COLLECTION
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* METRICS & OVERVIEW CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-[#E6DEC9] space-y-1">
          <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">MONTHLY REVENUE</span>
          <div className="text-2xl font-bold text-stone-900">₹1,84,500</div>
          <span className="text-[10px] text-emerald-700 font-bold">+18% from last month</span>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-[#E6DEC9] space-y-1">
          <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">TOTAL STORE SAVES</span>
          <div className="text-2xl font-bold text-stone-900">3,890</div>
          <span className="text-[10px] text-amber-700 font-bold">Followers & Fans</span>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-[#E6DEC9] space-y-1">
          <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">ACTIVE COLLECTIONS</span>
          <div className="text-2xl font-bold text-stone-900">{collections.length}</div>
          <span className="text-[10px] text-stone-500">WhatsApp Shareable</span>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-[#E6DEC9] space-y-1">
          <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">LOW STOCK ALERTS</span>
          <div className="text-2xl font-bold text-amber-600">2 Items</div>
          <span className="text-[10px] text-stone-500">Action Required</span>
        </div>
      </div>

      {/* TABS TOOLBAR */}
      <div className="flex border-b border-[#E6DEC9] text-xs font-bold gap-6">
        <button
          onClick={() => setActiveTab('products')}
          className={`pb-3 transition-colors ${activeTab === 'products' ? 'text-[#A93226] border-b-2 border-[#A93226]' : 'text-stone-500'}`}
        >
          PRODUCTS & VARIANT INVENTORY
        </button>
        <button
          onClick={() => setActiveTab('collections')}
          className={`pb-3 transition-colors ${activeTab === 'collections' ? 'text-[#A93226] border-b-2 border-[#A93226]' : 'text-stone-500'}`}
        >
          COLLECTIONS & WHATSAPP SHARING
        </button>
      </div>

      {/* TAB 1: PRODUCTS & REAL INVENTORY LOGIC */}
      {activeTab === 'products' && (
        <div className="bg-white rounded-2xl border border-[#E6DEC9] overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF7F2] border-b border-[#E6DEC9] text-stone-600 font-bold uppercase text-[10px]">
              <tr>
                <th className="p-4">PRODUCT</th>
                <th className="p-4">CATEGORY</th>
                <th className="p-4">PRICE</th>
                <th className="p-4">REAL VARIANT INVENTORY</th>
                <th className="p-4">STOCK STATUS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {products.map((prod) => (
                <tr key={prod.id} className="hover:bg-stone-50">
                  <td className="p-4 font-bold text-stone-900 flex items-center gap-3">
                    <img src={prod.images.front} alt={prod.name} className="w-10 h-12 object-cover rounded-lg bg-stone-100" />
                    <span>{prod.name}</span>
                  </td>
                  <td className="p-4 text-stone-600">{prod.category}</td>
                  <td className="p-4 font-bold text-stone-900">₹{prod.price.toLocaleString()}</td>
                  <td className="p-4 space-y-1">
                    {prod.variants.map((v) => (
                      <div key={v.id} className="flex items-center gap-2">
                        <span className="font-mono text-[10px] w-6 text-stone-500">{v.size}:</span>
                        <div className="flex items-center gap-1">
                          <button 
                            onClick={() => handleInventoryChange(prod.id, v.id, -1)}
                            className="w-5 h-5 bg-stone-200 hover:bg-stone-300 rounded font-bold text-stone-800 text-xs flex items-center justify-center"
                          >
                            -
                          </button>
                          <span className="font-bold w-6 text-center">{v.quantity}</span>
                          <button 
                            onClick={() => handleInventoryChange(prod.id, v.id, 1)}
                            className="w-5 h-5 bg-stone-200 hover:bg-stone-300 rounded font-bold text-stone-800 text-xs flex items-center justify-center"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    ))}
                  </td>
                  <td className="p-4">
                    {prod.variants.reduce((sum, v) => sum + v.quantity, 0) === 0 ? (
                      <span className="bg-rose-100 text-rose-800 text-[10px] font-bold px-2.5 py-1 rounded-full">Out of Stock</span>
                    ) : prod.variants.reduce((sum, v) => sum + v.quantity, 0) <= 3 ? (
                      <span className="bg-amber-100 text-amber-900 text-[10px] font-bold px-2.5 py-1 rounded-full">Low Stock</span>
                    ) : (
                      <span className="bg-emerald-100 text-emerald-900 text-[10px] font-bold px-2.5 py-1 rounded-full">In Stock</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 2: COLLECTIONS & WHATSAPP SOCIAL SHARING */}
      {activeTab === 'collections' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {collections.map((col) => (
            <div key={col.id} className="bg-white rounded-2xl border border-[#E6DEC9] p-5 space-y-3 shadow-sm">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                    Published Collection
                  </span>
                  <h3 className="font-editorial text-xl font-bold text-stone-900 mt-1">{col.name}</h3>
                </div>

                <button
                  onClick={() => handleShareWhatsAppCollection(col)}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow flex items-center gap-1.5"
                >
                  <Share2 className="w-3.5 h-3.5" /> Share on WhatsApp
                </button>
              </div>

              <p className="text-xs text-stone-600">{col.description}</p>
              <div className="text-[11px] text-stone-500 font-mono">
                Shareable Tejstitch URL: https://tejstitch.com/collection/{col.shareableSlug}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* CREATE COLLECTION MODAL */}
      {isCreatingCollection && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleCreateCollection} className="bg-[#FAF7F2] p-6 rounded-3xl max-w-lg w-full space-y-4 border border-[#E6DEC9]">
            <h3 className="font-editorial text-xl font-bold text-stone-900">Create New Collection</h3>
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">COLLECTION NAME</label>
              <input 
                type="text" 
                value={newCollectionName} 
                onChange={e => setNewCollectionName(e.target.value)} 
                className="w-full bg-white border border-[#E6DEC9] rounded-xl p-2.5 text-xs text-stone-900 font-bold" 
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">DESCRIPTION</label>
              <textarea 
                rows={2} 
                value={newCollectionDesc} 
                onChange={e => setNewCollectionDesc(e.target.value)} 
                className="w-full bg-white border border-[#E6DEC9] rounded-xl p-2.5 text-xs text-stone-900 font-medium" 
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setIsCreatingCollection(false)} className="px-4 py-2 text-xs font-bold text-stone-600">Cancel</button>
              <button type="submit" className="px-6 py-2 bg-[#A93226] text-white font-bold rounded-xl text-xs shadow">Publish & Generate WhatsApp Link</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
