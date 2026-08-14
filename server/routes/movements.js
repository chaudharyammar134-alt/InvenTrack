const express = require('express')
const { getMovements, createMovement } = require('../controllers/movementController')
const { protect } = require('../middleware/auth')

const router = express.Router()
router.use(protect)

router.get('/', getMovements)
router.post('/', createMovement)

module.exports = router
