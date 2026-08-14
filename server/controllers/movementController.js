const StockMovement = require('../models/StockMovement')
const Product = require('../models/Product')
const mongoose = require('mongoose')

exports.getMovements = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1
    const limit = parseInt(req.query.limit, 10) || 15
    const skip = (page - 1) * limit

    const query = {}
    if (req.query.type) query.type = req.query.type
    if (req.query.product) query.product = req.query.product

    const movements = await StockMovement.find(query)
      .populate('product', 'name sku price costPrice')
      .populate('performedBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)

    const total = await StockMovement.countDocuments(query)

    res.json({ success: true, total, page, pages: Math.ceil(total / limit), movements })
  } catch (err) { next(err) }
}

// Record a stock movement with MongoDB transaction for ACID safety
exports.createMovement = async (req, res, next) => {
  const session = await mongoose.startSession()
  session.startTransaction()

  try {
    const { product: productId, type, quantity, reference, notes } = req.body
    const qty = Number(quantity)

    const product = await Product.findById(productId).session(session)
    if (!product) {
      await session.abortTransaction()
      session.endSession()
      return res.status(404).json({ message: 'Product not found' })
    }

    const previousQty = product.stockQuantity
    let newQty = previousQty

    const isInbound = ['purchase', 'return'].includes(type)
    const isOutbound = ['sale', 'damage'].includes(type)

    if (isInbound) {
      newQty += qty
    } else if (isOutbound) {
      if (previousQty < qty) {
        await session.abortTransaction()
        session.endSession()
        return res.status(400).json({ message: `Insufficient stock. Current: ${previousQty}, requested: ${qty}` })
      }
      newQty -= qty
    } else if (type === 'adjustment') {
      newQty = qty // set directly or diff
    }

    product.stockQuantity = newQty
    await product.save({ session })

    const movement = await StockMovement.create([{
      product: productId,
      type,
      quantity: qty,
      previousQty,
      newQty,
      reference,
      notes,
      performedBy: req.user.id
    }], { session })

    await session.commitTransaction()
    session.endSession()

    res.status(201).json({ success: true, movement: movement[0], updatedProductStock: newQty })
  } catch (err) {
    await session.abortTransaction()
    session.endSession()
    next(err)
  }
}
