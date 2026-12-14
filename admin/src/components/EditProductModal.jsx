import React, { useState, useEffect } from 'react';
import {
  X,
  Save,
  Package,
  Layers,
  Tag,
  DollarSign,
  AlertCircle,
  Sparkles,
  AlignLeft,
  CheckCircle2
} from 'lucide-react';
import CategoryMultiSelect from './CategoryMultiSelect.jsx';

export default function EditProductModal({
  isOpen,
  onClose,
  product,
  onSave,
  categories = [],
  showToast
}) {
  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    categoryIds: [],
    price: '',
    oldPrice: '',
    stock: 10,
    purchaseRate: '',
    supplierMargin: 20,
    retailPercentage: 20,
    minSaleQty: 1,
    stockAlertQty: 10,
    cashbackPercentage: 0,
    boxSize: 1,
    preOrderStatus: false,
    preOrderDays: 0,
    badge: 'In Stock',
    short: '',
    description: '',
    specs: ''
  });

  const [errorMsg, setErrorMsg] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (product) {
      setFormData({
        name: product.name || '',
        sku: product.sku || '',
        categoryIds: (() => {
          const sourceIds = Array.isArray(product.categoryIds) && product.categoryIds.length
            ? product.categoryIds
            : categories.filter((category) => (product.categories || [product.category]).includes(category.name)).map((category) => category.id);
          const seenNames = new Set();
          return sourceIds.map((id) => {
            const current = categories.find((category) => category.id === id);
            if (!current) return null;
            const canonical = categories.find((category) => category.name.trim().toLowerCase() === current.name.trim().toLowerCase()) || current;
            const key = canonical.name.trim().toLowerCase();
            if (seenNames.has(key)) return null;
            seenNames.add(key);
            return canonical.id;
          }).filter(Boolean);
        })(),
        price: product.price !== undefined ? product.price : '',
        oldPrice: product.oldPrice !== undefined && product.oldPrice !== null ? product.oldPrice : '',
        stock: product.stock !== undefined ? product.stock : 10,
        purchaseRate: product.purchaseRate ?? '',
        supplierMargin: product.supplierMargin ?? 20,
        retailPercentage: product.retailPercentage ?? 20,
        minSaleQty: product.minSaleQty ?? 1,
        stockAlertQty: product.stockAlertQty ?? 10,
        cashbackPercentage: product.cashbackPercentage ?? 0,
        boxSize: product.boxSize ?? 1,
        preOrderStatus: product.preOrderStatus === true || [1, '1', 'true', 'yes', 'Yes'].includes(product.preOrderStatus),
        preOrderDays: product.preOrderDays ?? 0,
        badge: product.badge || 'In Stock',
        short: product.short || '',
        description: product.description || '',
        specs: Array.isArray(product.specs)
          ? product.specs.join('\n')
          : typeof product.specs === 'string'
          ? product.specs
          : ''
      });
      setErrorMsg('');
    }
  }, [product]);

  if (!isOpen || !product) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setErrorMsg('Product name is required');
      return;
    }
    if (!formData.sku.trim()) {
      setErrorMsg('SKU code is required');
      return;
    }
    const priceNum = purchaseRate > 0 ? salePrice : parseFloat(formData.price);
    if (isNaN(priceNum) || priceNum <= 0) {
      setErrorMsg('Trade Price must be a valid positive number');
      return;
    }

    const updatedSpecs = formData.specs
      .split('\n')
      .map(s => s.trim())
      .filter(Boolean);

    const updatedProduct = {
      ...product,
      name: formData.name.trim(),
      sku: formData.sku.trim().toUpperCase(),
      categoryIds: formData.categoryIds,
      categories: categories.filter((category) => formData.categoryIds.includes(category.id)).map((category) => category.name),
      category: categories.find((category) => category.id === formData.categoryIds[0])?.name || '',
      price: priceNum,
      oldPrice: formData.oldPrice ? parseFloat(formData.oldPrice) : null,
      stock: parseInt(formData.stock) >= 0 ? parseInt(formData.stock) : 0,
      mrp: toOptionalNumber(formData.oldPrice),
      purchaseRate: toOptionalNumber(formData.purchaseRate),
      supplierMargin: Number(formData.supplierMargin) || 0,
      retailPercentage: Number(formData.retailPercentage) || 0,
      salePrice,
      retailPrice,
      minSaleQty: Math.max(1, parseInt(formData.minSaleQty, 10) || 1),
      stockAlertQty: Math.max(0, parseInt(formData.stockAlertQty, 10) || 0),
      cashbackPercentage: Number(formData.cashbackPercentage) || 0,
      boxSize: Math.max(1, Number(formData.boxSize) || 1),
      preOrderStatus: Boolean(formData.preOrderStatus),
      preOrderDays: Math.max(0, parseInt(formData.preOrderDays, 10) || 0),
      badge: formData.badge,
      short: formData.short.trim(),
      description: formData.description.trim() || formData.short.trim(),
      specs: updatedSpecs
    };

    setIsSaving(true);
    setErrorMsg('');
    try {
      await onSave(updatedProduct);
      onClose();
    } catch (error) {
      setErrorMsg(error.message || 'The product could not be saved. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const purchaseRate = Number(formData.purchaseRate) || 0;
  const salePrice = Math.round(purchaseRate * (1 + (Number(formData.supplierMargin) || 0) / 100));
  const retailPrice = Math.round(purchaseRate * (1 + (Number(formData.retailPercentage) || 0) / 100));
  const toOptionalNumber = (value) => value === '' ? null : Number(value);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div
        onClick={() => { if (!isSaving) onClose(); }}
        className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs transition-opacity"
      />

      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative w-full max-w-2xl rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden animate-pop-in">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-900 px-6 py-4 text-white">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-600/30 text-red-400 border border-red-500/40">
                <Package size={18} />
              </div>
              <div>
                <h3 className="text-base font-black">Edit Hardware Product</h3>
                <p className="text-[11px] text-slate-400 font-mono">
                  ID: {product.id} • SKU: {product.sku}
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="rounded-full p-2 text-slate-400 hover:bg-white/10 hover:text-white transition"
            >
              <X size={18} />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {errorMsg && (
              <div className="flex items-center gap-2 rounded-2xl bg-red-50 p-3 text-xs font-bold text-red-700 border border-red-200">
                <AlertCircle size={15} className="shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* SKU */}
              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                  SKU Code *
                </label>
                <input
                  type="text"
                  required
                  value={formData.sku}
                  onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                  placeholder="e.g. ITS-PWR-8CH"
                  className="w-full rounded-xl border border-slate-200 p-2.5 font-mono font-bold text-xs focus:border-red-600 focus:ring-1 focus:ring-red-600 outline-none text-slate-900"
                />
              </div>

              <CategoryMultiSelect categories={categories} value={formData.categoryIds} onChange={(categoryIds) => setFormData({ ...formData, categoryIds })} />
            </div>

            {/* Product Name */}
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                Product Title / Name *
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Full product model and title"
                className="w-full rounded-xl border border-slate-200 p-2.5 font-bold text-xs focus:border-red-600 focus:ring-1 focus:ring-red-600 outline-none text-slate-900"
              />
            </div>

            {/* Storefront wholesale price */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-500">Wholesale Price *</label>
                <input
                  type="number"
                  required
                  min="0"
                  step="0.01"
                  value={purchaseRate > 0 ? salePrice : formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  placeholder="Trade Price"
                  className="w-full rounded-xl border border-slate-200 p-2.5 font-black text-xs text-red-600 focus:border-red-600 focus:ring-1 focus:ring-red-600 outline-none"
                />
              </div>
            </div>

            <details open className="rounded-xl border border-slate-200">
              <summary className="cursor-pointer border-b border-slate-100 px-4 py-3 text-xs font-black text-slate-800">Inventory &amp; Prices</summary>
              <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 xl:grid-cols-4">
                <label className="space-y-1 text-[10px] font-bold text-slate-600">MRP *
                  <input type="number" min="0" step="0.01" value={formData.oldPrice} onChange={(e) => setFormData({ ...formData, oldPrice: e.target.value })} className="w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-normal" />
                </label>
                <label className="space-y-1 text-[10px] font-bold text-slate-600">Purchase Rate
                  <input type="number" min="0" step="0.01" value={formData.purchaseRate} onChange={(e) => setFormData({ ...formData, purchaseRate: e.target.value })} className="w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-normal" />
                </label>
                <label className="space-y-1 text-[10px] font-bold text-slate-600">Supplier Margin (%)
                  <input type="number" min="0" step="0.01" value={formData.supplierMargin} onChange={(e) => setFormData({ ...formData, supplierMargin: e.target.value })} className="w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-normal" />
                </label>
                <label className="space-y-1 text-[10px] font-bold text-slate-600">Retail Percentage
                  <input type="number" min="0" step="0.01" value={formData.retailPercentage} onChange={(e) => setFormData({ ...formData, retailPercentage: e.target.value })} className="w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-normal" />
                </label>
                <label className="space-y-1 text-[10px] font-bold text-slate-600">Sale Price (Purchase + Supplier Margin)
                  <input type="number" value={salePrice} readOnly className="w-full rounded border border-slate-200 bg-slate-100 px-2 py-1.5 text-xs" />
                </label>
                <label className="space-y-1 text-[10px] font-bold text-slate-600">Retail Price
                  <input type="number" value={retailPrice} readOnly className="w-full rounded border border-slate-200 bg-slate-100 px-2 py-1.5 text-xs" />
                </label>
                <label className="space-y-1 text-[10px] font-bold text-slate-600">Quantity *
                  <input type="number" min="0" step="1" value={formData.stock} onChange={(e) => setFormData({ ...formData, stock: e.target.value })} className="w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-normal" />
                </label>
                <label className="space-y-1 text-[10px] font-bold text-slate-600">Min Sale Qty
                  <input type="number" min="1" step="1" value={formData.minSaleQty} onChange={(e) => setFormData({ ...formData, minSaleQty: e.target.value })} className="w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-normal" />
                </label>
                <label className="space-y-1 text-[10px] font-bold text-slate-600">Stock Alert Qty
                  <input type="number" min="0" step="1" value={formData.stockAlertQty} onChange={(e) => setFormData({ ...formData, stockAlertQty: e.target.value })} className="w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-normal" />
                </label>
                <label className="space-y-1 text-[10px] font-bold text-slate-600">Cashback Percentage (%)
                  <input type="number" min="0" step="0.01" value={formData.cashbackPercentage} onChange={(e) => setFormData({ ...formData, cashbackPercentage: e.target.value })} className="w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-normal" />
                </label>
                <label className="space-y-1 text-[10px] font-bold text-slate-600">Box Size
                  <input type="number" min="1" step="1" value={formData.boxSize} onChange={(e) => setFormData({ ...formData, boxSize: e.target.value })} className="w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-normal" />
                </label>
                <label className="space-y-1 text-[10px] font-bold text-slate-600">Pre-order Status
                  <select value={formData.preOrderStatus ? 'Yes' : 'No'} onChange={(e) => setFormData({ ...formData, preOrderStatus: e.target.value === 'Yes' })} className="w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-xs font-normal">
                    <option value="No">No</option><option value="Yes">Yes</option>
                  </select>
                </label>
                <label className="space-y-1 text-[10px] font-bold text-slate-600">Pre-order Days
                  <input type="number" min="0" step="1" value={formData.preOrderDays} onChange={(e) => setFormData({ ...formData, preOrderDays: e.target.value })} className="w-full rounded border border-slate-300 px-2 py-1.5 text-xs font-normal" />
                </label>
              </div>
            </details>

            {/* Badge & Short description */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                  Badge Tag
                </label>
                <select
                  value={formData.badge}
                  onChange={(e) => setFormData({ ...formData, badge: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 p-2.5 font-bold text-xs bg-white focus:border-red-600 focus:ring-1 focus:ring-red-600 outline-none text-slate-900"
                >
                  <option value="In Stock">In Stock</option>
                  <option value="Best Seller">Best Seller</option>
                  <option value="Popular">Popular</option>
                  <option value="New">New Arrival</option>
                  <option value="Sale">Special Sale</option>
                  <option value="Hot Deal">Hot Deal</option>
                  <option value="Limited Stock">Limited Stock</option>
                  <option value="Out of Stock">Out of Stock</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                  Short Tagline
                </label>
                <input
                  type="text"
                  value={formData.short}
                  onChange={(e) => setFormData({ ...formData, short: e.target.value })}
                  placeholder="e.g. Pure Copper with Overload Surge Protection"
                  className="w-full rounded-xl border border-slate-200 p-2.5 font-medium text-xs focus:border-red-600 focus:ring-1 focus:ring-red-600 outline-none text-slate-900"
                />
              </div>
            </div>

            {/* Full Description */}
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                Detailed Product Description
              </label>
              <textarea
                rows={3}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Write detailed product information, use cases, compatibility..."
                className="w-full rounded-xl border border-slate-200 p-2.5 text-xs focus:border-red-600 focus:ring-1 focus:ring-red-600 outline-none text-slate-900"
              />
            </div>

            {/* Specs */}
            <div className="space-y-1">
              <label className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                Specifications (Enter each specification on a new line)
              </label>
              <textarea
                rows={3}
                value={formData.specs}
                onChange={(e) => setFormData({ ...formData, specs: e.target.value })}
                placeholder="Output: 12V DC 10A&#10;8 Individual Fuse Channels&#10;Pure Copper Wire Coil&#10;Warranty: 1 Year"
                className="w-full rounded-xl border border-slate-200 p-2.5 font-mono text-xs focus:border-red-600 focus:ring-1 focus:ring-red-600 outline-none text-slate-900"
              />
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between border-t border-slate-100 pt-4 mt-4">
              <button
                type="button"
                onClick={onClose}
                disabled={isSaving}
                className="rounded-2xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex items-center gap-2 rounded-2xl bg-red-600 hover:bg-red-700 px-6 py-2.5 text-xs font-black text-white shadow-lg shadow-red-900/20 transition"
              >
                <Save size={14} />
                {isSaving ? 'Saving to database…' : 'Save Product Changes'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
