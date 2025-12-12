// src/routes/cartRoutes.ts
import express from 'express';
import {
    getCart,
    addToCart,
    updateCartItem,
    removeCartItem,
    clearCart,
    applyCoupon,
    removeCoupon // <--- 1. Aa import add karjo (jo controller ma hoy to)
} from '../controllers/cartController.js';
import { protect, userOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

// GET user's cart
router.get('/', protect, userOnly, getCart);

// Add to cart
router.post('/', protect, userOnly, addToCart);

// Update item qty
router.put('/item/:itemId', protect, userOnly, updateCartItem);

// Remove item
router.delete('/item/:itemId', protect, userOnly, removeCartItem);

// Clear cart
router.delete('/', protect, userOnly, clearCart);

// --- New Coupon Routes ---

// Apply Coupon (POST /api/cart/coupon)
router.post('/coupon', protect, userOnly, applyCoupon); // <--- 2. Aa line add karo

// Remove Coupon (DELETE /api/cart/coupon)
router.delete('/coupon', protect, userOnly, removeCoupon); // <--- 3. Aa option pan add kari sakay

export default router;