import express from 'express';
import { getBanners, createBanner, deleteBanner } from '../controllers/bannerController.js';
import { protect, admin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', getBanners);
router.post('/', protect, admin, createBanner);
router.delete('/:id', protect, admin, deleteBanner);

export default router;
