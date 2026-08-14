const mongoose = require('mongoose')

const orderItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  quantity: { type: Number, required: true, min: 1 },
  unitPrice: { type: Number, required: true, min: 0 },
  totalPrice: { type: Number, required: true },
  receivedQty: { type: Number, default: 0 },
}, { _id: false })

const orderSchema = new mongoose.Schema({
  orderNumber: {
    type: String,
    unique: true,
    // Auto-generated in pre-save hook
  },
  type: {
    type: String,
    required: true,
    enum: ['purchase', 'sale']
  },
  // For purchase orders
  supplier: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier' },
  // For sales orders
  customer: {
    name: { type: String, trim: true },
    email: { type: String, trim: true },
    phone: { type: String, trim: true },
    address: { type: String, trim: true },
  },
  items: [orderItemSchema],
  status: {
    type: String,
    enum: ['pending', 'approved', 'processing', 'received', 'fulfilled', 'cancelled', 'partial'],
    default: 'pending'
  },
  totalAmount: { type: Number, default: 0 },
  discount: { type: Number, default: 0 },
  tax: { type: Number, default: 0 },
  expectedDate: Date,
  notes: { type: String, trim: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  statusHistory: [{
    status: String,
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    changedAt: { type: Date, default: Date.now },
    notes: String,
  }]
}, {
  timestamps: true,
  strict: true
})

// Auto-generate order number (e.g., PO-2024-0001)
orderSchema.pre('save', async function (next) {
  if (this.orderNumber) return next()
  const prefix = this.type === 'purchase' ? 'PO' : 'SO'
  const year = new Date().getFullYear()
  const count = await this.constructor.countDocuments({ type: this.type })
  this.orderNumber = `${prefix}-${year}-${String(count + 1).padStart(4, '0')}`
  next()
})

// Auto-calculate totalAmount from items
orderSchema.pre('save', function (next) {
  if (this.items && this.items.length) {
    this.totalAmount = this.items.reduce((sum, item) => sum + item.totalPrice, 0)
    this.totalAmount = this.totalAmount * (1 - (this.discount / 100)) * (1 + (this.tax / 100))
  }
  next()
})

// Indexes
orderSchema.index({ type: 1, status: 1, createdAt: -1 })
orderSchema.index({ orderNumber: 1 }, { unique: true })
orderSchema.index({ supplier: 1, createdAt: -1 })
orderSchema.index({ 'customer.name': 1, createdAt: -1 })
orderSchema.index({ createdBy: 1, createdAt: -1 })

module.exports = mongoose.model('Order', orderSchema)
