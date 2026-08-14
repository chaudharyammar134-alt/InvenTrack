const express = require('express')
const { getDashboardStats, getFullReport, exportReport } = require('../controllers/reportController')
const { protect } = require('../middleware/auth')

const router = express.Router()
router.use(protect)

router.get('/dashboard', getDashboardStats)
router.get('/full', getFullReport)
router.get('/export', exportReport)

module.exports = router
