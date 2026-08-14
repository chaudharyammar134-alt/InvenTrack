const express = require('express')
const { getOrders, getOrderById, createOrder, updateOrderStatus } = require('../controllers/orderController')
const { protect, managerOnly } = require('../middleware/auth')

const router = express.Router()
router.use(protect)

router.get('/', getOrders)
router.get('/:id', getOrderById)
router.post('/', managerOnly, createOrder)
router.patch('/:id/status', managerOnly, updateOrderStatus)

module.exports = router
