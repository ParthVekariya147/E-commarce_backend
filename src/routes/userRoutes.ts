import express from 'express';
import { registerUser, loginUser, getUserProfile, updateUserProfile, getAllUsers, deleteUser, getUserById, deleteAddress, upsertAddress, getUserAddresses, saveUserAddress } from '../controllers/userController.js';

// Middleware Import
import { protect, admin, userOnly } from '../middleware/authMiddleware.js';
import { forgotPassword, resetPassword } from '../controllers/authController.js';
import { forgotLimiter } from '../middleware/rateLimit.js';

const router = express.Router();

// Public Routes
router.post('/register', registerUser);
router.post('/login', loginUser);


router.get('/profile', protect, userOnly, getUserProfile);
router.put('/profile', protect, userOnly, updateUserProfile);
router.get('/', protect, admin, getAllUsers);
router.delete('/:id', protect, admin, deleteUser);
router.get('/:id', protect, admin, getUserById);
router.put('/address', protect, userOnly, upsertAddress);
router.delete('/address/:id', protect, userOnly, deleteAddress);
// Explicit address management routes as requested
router.get('/profile/addresses', protect, userOnly, getUserAddresses);
router.post('/profile/addresses', protect, userOnly, saveUserAddress);


router.post('/forgot-password', forgotLimiter, forgotPassword);
router.post('/reset-password/:token', resetPassword);

export default router;