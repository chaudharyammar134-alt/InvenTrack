const express = require('express')
const { getUsers, createUser, updateUser, deleteUser, updateProfile, updatePassword } = require('../controllers/userController')
const { protect, adminOnly } = require('../middleware/auth')

const router = express.Router()
router.use(protect)

router.put('/me', updateProfile)
router.put('/me/password', updatePassword)

router.get('/', adminOnly, getUsers)
router.post('/', adminOnly, createUser)
router.put('/:id', adminOnly, updateUser)
router.delete('/:id', adminOnly, deleteUser)

module.exports = router
