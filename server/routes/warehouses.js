const express = require('express')
const { getWarehouses, createWarehouse, updateWarehouse, deleteWarehouse } = require('../controllers/warehouseController')
const { protect, managerOnly } = require('../middleware/auth')

const router = express.Router()
router.use(protect)

router.get('/', getWarehouses)
router.post('/', managerOnly, createWarehouse)
router.put('/:id', managerOnly, updateWarehouse)
router.delete('/:id', managerOnly, deleteWarehouse)

module.exports = router
