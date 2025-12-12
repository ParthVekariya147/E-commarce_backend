import express from 'express';
import { toggleWishlist, getWishlist } from '../controllers/wishlistController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', protect, toggleWishlist); // Toggle (Add/Remove)
router.get('/', protect, getWishlist);     // Get My Wishlist

export default router;
