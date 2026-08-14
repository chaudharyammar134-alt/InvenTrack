const Order = require('../models/Order')
const Product = require('../models/Product')
const StockMovement = require('../models/StockMovement')
const mongoose = require('mongoose')

exports.getOrders = async (req, res, next) => {
  try {
    const query = {}
    if (req.query.type) query.type = req.query.type
    if (req.query.status) query.status = req.query.status
    if (req.query.q) {
      query.$or = [
        { orderNumber: { $regex: req.query.q, $options: 'i' } },
        { 'customer.name': { $regex: req.query.q, $options: 'i' } }
      ]
    }

    const orders = await Order.find(query)
      .populate('supplier', 'name email')
      .populate('items.product', 'name sku price costPrice')
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 })

    res.json({ success: true, count: orders.length, orders })
  } catch (err) { next(err) }
}

exports.getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('supplier')
      .populate('items.product')
      .populate('createdBy')
    if (!order) return res.status(404).json({ message: 'Order not found' })
    res.json({ success: true, order })
  } catch (err) { next(err) }
}

exports.createOrder = async (req, res, next) => {
  try {
    req.body.createdBy = req.user.id
    const order = await Order.create(req.body)
    res.status(201).json({ success: true, order })
  } catch (err) { next(err) }
}

exports.updateOrderStatus = async (req, res, next) => {
  const session = await mongoose.startSession()
  session.startTransaction()

  try {
    const { status } = req.body
    const order = await Order.findById(req.params.id).session(session)

    if (!order) {
      await session.abortTransaction()
      session.endSession()
      return res.status(404).json({ message: 'Order not found' })
    }

    const oldStatus = order.status
    order.status = status
    order.statusHistory.push({
      status,
      changedBy: req.user.id,
      changedAt: new Date()
    })

    await order.save({ session })

    // Automatic Stock Update on Fulfillment / Receiving
    if (order.type === 'purchase' && status === 'received' && oldStatus !== 'received') {
      for (const item of order.items) {
        const product = await Product.findById(item.product).session(session)
        if (product) {
          const prev = product.stockQuantity
          product.stockQuantity += item.quantity
          await product.save({ session })

          await StockMovement.create([{
            product: product._id,
            type: 'purchase',
            quantity: item.quantity,
            previousQty: prev,
            newQty: product.stockQuantity,
            reference: order.orderNumber,
            order: order._id,
            performedBy: req.user.id
          }], { session })
        }
      }
    } else if (order.type === 'sale' && status === 'fulfilled' && oldStatus !== 'fulfilled') {
      for (const item of order.items) {
        const product = await Product.findById(item.product).session(session)
        if (product) {
          const prev = product.stockQuantity
          product.stockQuantity = Math.max(0, product.stockQuantity - item.quantity)
          await product.save({ session })

          await StockMovement.create([{
            product: product._id,
            type: 'sale',
            quantity: item.quantity,
            previousQty: prev,
            newQty: product.stockQuantity,
            reference: order.orderNumber,
            order: order._id,
            performedBy: req.user.id
          }], { session })
        }
      }
    }

    await session.commitTransaction()
    session.endSession()

    res.json({ success: true, order })
  } catch (err) {
    await session.abortTransaction()
    session.endSession()
    next(err)
  }
}
