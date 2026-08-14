const Warehouse = require('../models/Warehouse')
const Product = require('../models/Product')

exports.getWarehouses = async (req, res, next) => {
  try {
    const warehouses = await Warehouse.find().sort({ name: 1 })
    const result = await Promise.all(warehouses.map(async (wh) => {
      const productCount = await Product.countDocuments({ location: wh._id, isActive: true })
      return { ...wh.toObject(), productCount }
    }))
    res.json({ success: true, warehouses: result })
  } catch (err) { next(err) }
}

exports.createWarehouse = async (req, res, next) => {
  try {
    const warehouse = await Warehouse.create(req.body)
    res.status(201).json({ success: true, warehouse })
  } catch (err) { next(err) }
}

exports.updateWarehouse = async (req, res, next) => {
  try {
    const warehouse = await Warehouse.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
    if (!warehouse) return res.status(404).json({ message: 'Warehouse not found' })
    res.json({ success: true, warehouse })
  } catch (err) { next(err) }
}

exports.deleteWarehouse = async (req, res, next) => {
  try {
    const warehouse = await Warehouse.findByIdAndDelete(req.params.id)
    if (!warehouse) return res.status(404).json({ message: 'Warehouse not found' })
    res.json({ success: true, message: 'Warehouse deleted' })
  } catch (err) { next(err) }
}
