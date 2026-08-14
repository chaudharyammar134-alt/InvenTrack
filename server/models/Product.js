const mongoose = require('mongoose')

const productSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Product name is required'],
    trim: true,
    maxlength: [200, 'Name too long']
  },
  sku: {
    type: String,
    required: [true, 'SKU is required'],
    unique: true,
    uppercase: true,
    trim: true
  },
  description: { type: String, trim: true },
  category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category' },
  supplier: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier' },
  location: { type: mongoose.Schema.Types.ObjectId, ref: 'Warehouse' },
  unit: {
    type: String,
    default: 'pcs',
    enum: ['pcs', 'kg', 'g', 'ltr', 'ml', 'box', 'pack', 'set', 'pair', 'dozen', 'roll', 'sheet', 'bag']
  },
  price: {
    type: Number,
    required: [true, 'Price is required'],
    min: [0, 'Price cannot be negative']
  },
  costPrice: { type: Number, default: 0, min: 0 },
  stockQuantity: {
    type: Number,
    required: true,
    default: 0,
    min: [0, 'Stock cannot be negative']
  },
  minStockLevel: { type: Number, default: 10, min: 0 },
  maxStockLevel: { type: Number, default: 1000, min: 0 },
  barcode: { type: String, trim: true },
  tags: [{ type: String, trim: true, lowercase: true }],
  expiryDate: Date,
  isActive: { type: Boolean, default: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, {
  timestamps: true,
  strict: true
})

// -----------------------------------------------
// INDEXES — Critical for performance at scale
// -----------------------------------------------
productSchema.index({ name: 'text', sku: 'text', barcode: 'text', tags: 'text' })  // Full-text search
productSchema.index({ category: 1, isActive: 1 })                                    // Filter by category
productSchema.index({ supplier: 1 })                                                   // Supplier lookups
productSchema.index({ stockQuantity: 1, minStockLevel: 1 })                           // Low-stock queries
productSchema.index({ sku: 1 }, { unique: true })                                     // SKU uniqueness
productSchema.index({ createdAt: -1 })                                                 // Date-based sorting
productSchema.index({ price: 1 })                                                      // Price sorting
productSchema.index({ location: 1, isActive: 1 })                                     // Warehouse queries

// Virtual: is stock low?
productSchema.virtual('isLowStock').get(function () {
  return this.stockQuantity <= this.minStockLevel
})

// Virtual: stock value
productSchema.virtual('stockValue').get(function () {
  return this.stockQuantity * this.costPrice
})

// Virtual: profit margin
productSchema.virtual('profitMargin').get(function () {
  if (!this.costPrice || this.costPrice === 0) return 0
  return ((this.price - this.costPrice) / this.price) * 100
})

module.exports = mongoose.model('Product', productSchema)
