const mongoose = require('mongoose')

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/inventory_db', {
      // Connection pool — key for handling large data at scale
      maxPoolSize: 10,
      minPoolSize: 5,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
      family: 4,

      // Write concern — ensures data durability
      writeConcern: {
        w: 'majority',
        j: true,      // Wait for journal commit
        wtimeout: 5000
      },
    })

    console.log(`✅ MongoDB Connected: ${conn.connection.host}`)
    console.log(`📦 Database: ${conn.connection.name}`)

    // Connection event handlers
    mongoose.connection.on('error', (err) => {
      console.error('MongoDB connection error:', err)
    })

    mongoose.connection.on('disconnected', () => {
      console.warn('MongoDB disconnected — attempting reconnect...')
    })

    mongoose.connection.on('reconnected', () => {
      console.log('MongoDB reconnected')
    })

    // Graceful shutdown
    process.on('SIGINT', async () => {
      await mongoose.connection.close()
      console.log('MongoDB connection closed gracefully')
      process.exit(0)
    })

  } catch (err) {
    console.error('❌ MongoDB connection failed:', err.message)
    console.error('Make sure MongoDB is running: mongod')
    process.exit(1)
  }
}

module.exports = connectDB
