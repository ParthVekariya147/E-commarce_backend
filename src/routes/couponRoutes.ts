// src/routes/couponRoutes.ts
import express from 'express';
import { createCoupon, deleteCoupon, listCoupons, getCouponById, getAvailableCoupons } from '../controllers/couponController.js';
import { protect, admin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/available', protect, getAvailableCoupons);

// Admin-only CRUD
router.post('/', protect, admin, createCoupon);
router.get('/', protect, admin, listCoupons);
router.get('/:id', protect, admin, getCouponById);
router.delete('/:id', protect, admin, deleteCoupon);

export default router;
