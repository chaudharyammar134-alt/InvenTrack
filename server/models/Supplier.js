const mongoose = require('mongoose')

const supplierSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Supplier name is required'],
    trim: true,
    maxlength: 200
  },
  contactPerson: { type: String, trim: true },
  email: {
    type: String,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Invalid email']
  },
  phone: { type: String, trim: true },
  website: { type: String, trim: true },
  address: { type: String, trim: true },
  paymentTerms: {
    type: String,
    enum: ['Net 15', 'Net 30', 'Net 45', 'Net 60', 'Prepaid', 'COD', ''],
    default: ''
  },
  rating: { type: Number, min: 1, max: 5 },
  notes: { type: String, trim: true },
  isActive: { type: Boolean, default: true },
}, { timestamps: true, strict: true })

supplierSchema.index({ name: 'text', email: 'text' })
supplierSchema.index({ isActive: 1 })

module.exports = mongoose.model('Supplier', supplierSchema)
