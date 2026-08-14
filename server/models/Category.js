const mongoose = require('mongoose')

const categorySchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Category name is required'],
    unique: true,
    trim: true,
    maxlength: 100
  },
  description: { type: String, trim: true },
  color: { type: String, default: '#0EA5E9' },
  parent: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null }, // Nested categories
  isActive: { type: Boolean, default: true },
}, { timestamps: true, strict: true })

categorySchema.index({ name: 1 })
categorySchema.index({ parent: 1 })

// Virtual product count (populated from aggregation)
categorySchema.virtual('productCount', { ref: 'Product', localField: '_id', foreignField: 'category', count: true })

module.exports = mongoose.model('Category', categorySchema)
