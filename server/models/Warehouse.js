const mongoose = require('mongoose')

const warehouseSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Warehouse name is required'],
    trim: true,
    maxlength: 200
  },
  code: {
    type: String,
    required: [true, 'Location code is required'],
    unique: true,
    uppercase: true,
    trim: true
  },
  type: {
    type: String,
    enum: ['warehouse', 'store', 'cold_storage', 'distribution'],
    default: 'warehouse'
  },
  address: { type: String, trim: true },
  capacity: { type: Number, default: 0, min: 0 },
  usedCapacity: { type: Number, default: 0, min: 0 },
  manager: { type: String, trim: true },
  phone: { type: String, trim: true },
  isActive: { type: Boolean, default: true },
}, { timestamps: true, strict: true })

warehouseSchema.index({ code: 1 }, { unique: true })
warehouseSchema.index({ isActive: 1 })

module.exports = mongoose.model('Warehouse', warehouseSchema)
