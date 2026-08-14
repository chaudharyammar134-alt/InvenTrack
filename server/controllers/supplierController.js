const Supplier = require('../models/Supplier')
const Product = require('../models/Product')

exports.getSuppliers = async (req, res, next) => {
  try {
    const query = {}
    if (req.query.q) {
      query.$or = [
        { name: { $regex: req.query.q, $options: 'i' } },
        { email: { $regex: req.query.q, $options: 'i' } },
        { contactPerson: { $regex: req.query.q, $options: 'i' } }
      ]
    }
    const suppliers = await Supplier.find(query).sort({ name: 1 })
    
    const suppliersWithCount = await Promise.all(suppliers.map(async (sup) => {
      const productCount = await Product.countDocuments({ supplier: sup._id, isActive: true })
      return { ...sup.toObject(), productCount }
    }))

    res.json({ success: true, suppliers: suppliersWithCount })
  } catch (err) { next(err) }
}

exports.createSupplier = async (req, res, next) => {
  try {
    const supplier = await Supplier.create(req.body)
    res.status(201).json({ success: true, supplier })
  } catch (err) { next(err) }
}

exports.updateSupplier = async (req, res, next) => {
  try {
    const supplier = await Supplier.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
    if (!supplier) return res.status(404).json({ message: 'Supplier not found' })
    res.json({ success: true, supplier })
  } catch (err) { next(err) }
}

exports.deleteSupplier = async (req, res, next) => {
  try {
    const supplier = await Supplier.findByIdAndDelete(req.params.id)
    if (!supplier) return res.status(404).json({ message: 'Supplier not found' })
    res.json({ success: true, message: 'Supplier deleted' })
  } catch (err) { next(err) }
}
