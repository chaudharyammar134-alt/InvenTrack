const Product = require('../models/Product')
const StockMovement = require('../models/StockMovement')

// @desc    Get all products with pagination, search, filter
// @route   GET /api/products
// @access  Private
exports.getProducts = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1
    const limit = parseInt(req.query.limit, 10) || 15
    const skip = (page - 1) * limit
    const sortBy = req.query.sortBy || 'createdAt'
    const sortDir = parseInt(req.query.sortDir, 10) || -1

    const query = { isActive: true }

    // Search query (text or regex)
    if (req.query.q) {
      query.$or = [
        { name: { $regex: req.query.q, $options: 'i' } },
        { sku: { $regex: req.query.q, $options: 'i' } },
        { barcode: { $regex: req.query.q, $options: 'i' } }
      ]
    }

    if (req.query.category) {
      query.category = req.query.category
    }

    if (req.query.lowStock === 'true') {
      query.$expr = { $lte: ['$stockQuantity', '$minStockLevel'] }
    }

    if (req.query.outOfStock === 'true') {
      query.stockQuantity = 0
    }

    const products = await Product.find(query)
      .populate('category', 'name color')
      .populate('supplier', 'name email phone')
      .populate('location', 'name code')
      .sort({ [sortBy]: sortDir })
      .skip(skip)
      .limit(limit)

    const total = await Product.countDocuments(query)
    const lowStockTotal = await Product.countDocuments({
      isActive: true,
      $expr: { $lte: ['$stockQuantity', '$minStockLevel'] }
    })

    res.json({
      success: true,
      total,
      lowStockTotal,
      page,
      pages: Math.ceil(total / limit),
      products
    })
  } catch (err) {
    next(err)
  }
}

// @desc    Get single product by ID
// @route   GET /api/products/:id
// @access  Private
exports.getProductById = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('category')
      .populate('supplier')
      .populate('location')

    if (!product) {
      return res.status(404).json({ message: 'Product not found' })
    }

    res.json({ success: true, product })
  } catch (err) {
    next(err)
  }
}

// @desc    Create new product
// @route   POST /api/products
// @access  Private (Manager/Admin)
exports.createProduct = async (req, res, next) => {
  try {
    req.body.createdBy = req.user.id
    const product = await Product.create(req.body)

    // Initial stock movement record if stock > 0
    if (product.stockQuantity > 0) {
      await StockMovement.create({
        product: product._id,
        type: 'adjustment',
        quantity: product.stockQuantity,
        previousQty: 0,
        newQty: product.stockQuantity,
        notes: 'Initial inventory stock',
        performedBy: req.user.id
      })
    }

    res.status(201).json({ success: true, product })
  } catch (err) {
    next(err)
  }
}

// @desc    Update product
// @route   PUT /api/products/:id
// @access  Private (Manager/Admin)
exports.updateProduct = async (req, res, next) => {
  try {
    let product = await Product.findById(req.params.id)
    if (!product) {
      return res.status(404).json({ message: 'Product not found' })
    }

    const oldQty = product.stockQuantity
    const newQty = req.body.stockQuantity !== undefined ? Number(req.body.stockQuantity) : oldQty

    product = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    })

    // If stock level changed manually in edit
    if (newQty !== oldQty) {
      const diff = newQty - oldQty
      await StockMovement.create({
        product: product._id,
        type: 'adjustment',
        quantity: Math.abs(diff),
        previousQty: oldQty,
        newQty: newQty,
        notes: 'Manual inventory adjustment',
        performedBy: req.user.id
      })
    }

    res.json({ success: true, product })
  } catch (err) {
    next(err)
  }
}

// @desc    Delete product (Soft delete or hard delete)
// @route   DELETE /api/products/:id
// @access  Private (Manager/Admin)
exports.deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id)
    if (!product) {
      return res.status(404).json({ message: 'Product not found' })
    }

    await product.deleteOne()
    res.json({ success: true, message: 'Product removed' })
  } catch (err) {
    next(err)
  }
}

// @desc    Export products as CSV
// @route   GET /api/products/export
// @access  Private
exports.exportProducts = async (req, res, next) => {
  try {
    const products = await Product.find({ isActive: true })
      .populate('category', 'name')
      .populate('supplier', 'name')

    let csv = 'Name,SKU,Category,Stock,Unit,Price,CostPrice,Supplier\n'
    products.forEach(p => {
      csv += `"${p.name}","${p.sku}","${p.category?.name || ''}",${p.stockQuantity},"${p.unit}",${p.price},${p.costPrice},"${p.supplier?.name || ''}"\n`
    })

    res.setHeader('Content-Type', 'text/csv')
    res.setHeader('Content-Disposition', 'attachment; filename=products.csv')
    res.status(200).send(csv)
  } catch (err) {
    next(err)
  }
}
