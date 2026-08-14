const express = require('express')
const {
  getProducts, getProductById, createProduct, updateProduct, deleteProduct, exportProducts
} = require('../controllers/productController')
const { protect, managerOnly } = require('../middleware/auth')

const router = express.Router()

router.use(protect)

router.get('/', getProducts)
router.get('/export', exportProducts)
router.get('/:id', getProductById)
router.post('/', managerOnly, createProduct)
router.put('/:id', managerOnly, updateProduct)
router.delete('/:id', managerOnly, deleteProduct)

module.exports = router
