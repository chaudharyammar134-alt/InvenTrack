require('dotenv').config()
const mongoose = require('mongoose')
const User = require('./models/User')
const Category = require('./models/Category')
const Supplier = require('./models/Supplier')
const Warehouse = require('./models/Warehouse')
const Product = require('./models/Product')
const StockMovement = require('./models/StockMovement')
const Order = require('./models/Order')

const seedData = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/inventory_db')
    console.log('Connected to MongoDB for seeding...')

    // Clear existing
    await User.deleteMany()
    await Category.deleteMany()
    await Supplier.deleteMany()
    await Warehouse.deleteMany()
    await Product.deleteMany()
    await StockMovement.deleteMany()
    await Order.deleteMany()

    console.log('Cleared database...')

    // Create Users
    const admin = await User.create({
      name: 'Admin User',
      email: 'admin@inventrack.com',
      password: 'Admin@123',
      role: 'admin'
    })

    const manager = await User.create({
      name: 'Inventory Manager',
      email: 'manager@inventrack.com',
      password: 'Manager@123',
      role: 'manager'
    })

    console.log('Created default admin & manager users...')

    // Create Categories
    const electronics = await Category.create({ name: 'Electronics', description: 'Gadgets and hardware', color: '#0EA5E9' })
    const clothing = await Category.create({ name: 'Clothing', description: 'Apparel and accessories', color: '#10B981' })
    const food = await Category.create({ name: 'Food & Beverage', description: 'Consumables', color: '#F59E0B' })

    // Create Suppliers
    const supplier1 = await Supplier.create({
      name: 'TechWorld Ltd',
      contactPerson: 'John Smith',
      email: 'john@techworld.com',
      phone: '+1-555-0101',
      paymentTerms: 'Net 30',
      rating: 5
    })

    const supplier2 = await Supplier.create({
      name: 'GlobalParts Inc',
      contactPerson: 'Sarah Lee',
      email: 'sarah@globalparts.com',
      phone: '+1-555-0202',
      paymentTerms: 'Net 15',
      rating: 4
    })

    // Create Warehouses
    const mainWh = await Warehouse.create({
      name: 'Main Warehouse',
      code: 'WH-001',
      type: 'warehouse',
      address: '100 Industrial Park, Chicago, IL',
      capacity: 10000,
      usedCapacity: 5000,
      manager: 'Bob Wilson'
    })

    // Create Products
    const p1 = await Product.create({
      name: 'iPhone 15 Case',
      sku: 'PHN-1234',
      description: 'Durable clear protective phone case',
      category: electronics._id,
      supplier: supplier1._id,
      location: mainWh._id,
      unit: 'pcs',
      price: 19.99,
      costPrice: 8.50,
      stockQuantity: 145,
      minStockLevel: 20,
      maxStockLevel: 500,
      barcode: '8901234567890',
      createdBy: admin._id
    })

    const p2 = await Product.create({
      name: 'Wireless Keyboard',
      sku: 'KEY-5678',
      description: 'Ergonomic Bluetooth mechanical keyboard',
      category: electronics._id,
      supplier: supplier2._id,
      location: mainWh._id,
      unit: 'pcs',
      price: 79.99,
      costPrice: 42.00,
      stockQuantity: 8,
      minStockLevel: 15,
      maxStockLevel: 100,
      createdBy: manager._id
    })

    console.log('Created sample products...')

    // Create Stock Movements
    await StockMovement.create({
      product: p1._id,
      type: 'purchase',
      quantity: 100,
      previousQty: 45,
      newQty: 145,
      reference: 'PO-2024-001',
      notes: 'Initial stock intake',
      performedBy: admin._id
    })

    console.log('✅ Seed completed successfully!')
    process.exit(0)
  } catch (err) {
    console.error('❌ Seed error:', err)
    process.exit(1)
  }
}

seedData()
