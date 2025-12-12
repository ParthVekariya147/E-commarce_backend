import express from 'express';
import { createOrder, getMyOrders, getAllOrders, updateOrderStatus, getOrderById, trackOrder, bulkUpdateOrderStatus, bulkCancelOrders } from '../controllers/orderController.js';
import { protect, admin } from '../middleware/authMiddleware.js';

const router = express.Router();

// User Routes
router.post('/createorder', protect, createOrder);
router.get('/myorders', protect, getMyOrders);
router.get('/:id/track', protect, trackOrder); // User order tracking

// Admin Routes
router.get('/getallorders', protect, admin, getAllOrders);
router.put('/:id/status', protect, admin, updateOrderStatus);

// Bulk Operations (Admin) - Fast order processing
router.put('/bulk/status', protect, admin, bulkUpdateOrderStatus);
router.put('/bulk/cancel', protect, admin, bulkCancelOrders);

router.get('/:id', protect, getOrderById); // User (owner) or Admin


export default router;

