const express = require('express')
const { getSuppliers, createSupplier, updateSupplier, deleteSupplier } = require('../controllers/supplierController')
const { protect, managerOnly } = require('../middleware/auth')

const router = express.Router()
router.use(protect)

router.get('/', getSuppliers)
router.post('/', managerOnly, createSupplier)
router.put('/:id', managerOnly, updateSupplier)
router.delete('/:id', managerOnly, deleteSupplier)

module.exports = router
