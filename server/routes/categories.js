const express = require('express')
const { getCategories, createCategory, updateCategory, deleteCategory } = require('../controllers/categoryController')
const { protect, managerOnly } = require('../middleware/auth')

const router = express.Router()
router.use(protect)

router.get('/', getCategories)
router.post('/', managerOnly, createCategory)
router.put('/:id', managerOnly, updateCategory)
router.delete('/:id', managerOnly, deleteCategory)

module.exports = router
