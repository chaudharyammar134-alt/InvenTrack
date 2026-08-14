const Category = require('../models/Category')
const Product = require('../models/Product')

exports.getCategories = async (req, res, next) => {
  try {
    const categories = await Category.find({ isActive: true }).sort({ name: 1 })
    
    // Add product counts
    const categoriesWithCount = await Promise.all(categories.map(async (cat) => {
      const productCount = await Product.countDocuments({ category: cat._id, isActive: true })
      return { ...cat.toObject(), productCount }
    }))

    res.json({ success: true, categories: categoriesWithCount })
  } catch (err) { next(err) }
}

exports.createCategory = async (req, res, next) => {
  try {
    const category = await Category.create(req.body)
    res.status(201).json({ success: true, category })
  } catch (err) { next(err) }
}

exports.updateCategory = async (req, res, next) => {
  try {
    const category = await Category.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
    if (!category) return res.status(404).json({ message: 'Category not found' })
    res.json({ success: true, category })
  } catch (err) { next(err) }
}

exports.deleteCategory = async (req, res, next) => {
  try {
    const category = await Category.findByIdAndDelete(req.params.id)
    if (!category) return res.status(404).json({ message: 'Category not found' })
    res.json({ success: true, message: 'Category deleted' })
  } catch (err) { next(err) }
}
