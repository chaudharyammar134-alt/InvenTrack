const mongoose = require('mongoose')

const stockMovementSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: [true, 'Product is required']
  },
  type: {
    type: String,
    required: [true, 'Movement type is required'],
    enum: ['purchase', 'sale', 'transfer', 'return', 'adjustment', 'damage']
  },
  quantity: {
    type: Number,
    required: [true, 'Quantity is required'],
    min: [1, 'Quantity must be at least 1']
  },
  previousQty: { type: Number, required: true },
  newQty: { type: Number, required: true },
  reference: { type: String, trim: true },    // PO/SO number
  notes: { type: String, trim: true },
  fromLocation: { type: mongoose.Schema.Types.ObjectId, ref: 'Warehouse' },
  toLocation: { type: mongoose.Schema.Types.ObjectId, ref: 'Warehouse' },
  performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
}, {
  timestamps: true,
  strict: true
})

// Indexes for audit trail queries
stockMovementSchema.index({ product: 1, createdAt: -1 })    // Product movement history
stockMovementSchema.index({ type: 1, createdAt: -1 })        // Filter by type
stockMovementSchema.index({ performedBy: 1, createdAt: -1 }) // User audit trail
stockMovementSchema.index({ createdAt: -1 })                  // Time-based queries
stockMovementSchema.index({ reference: 1 })                   // Search by PO/SO reference

module.exports = mongoose.model('StockMovement', stockMovementSchema)
