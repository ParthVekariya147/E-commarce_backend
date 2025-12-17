import express from 'express';
import {
    registerAdmin,
    loginAdmin,
    getAdminProfile,
    updateAdminProfile,
    getDashboardStats,
    getRecentOrders,
    getSalesChart,
    getLowStockProducts,
    // Advanced Controllers
    cancelOrderByAdmin,
    getAllOrdersAdvanced,
    getUserProfileByAdmin,
    toggleUserBlockStatus,
    exportSalesStats,
    // Order Management
    confirmOrder,
    getOrderByIdAdmin,
    getInvoice,
    viewInvoice,
    regenerateInvoice,
    updateOrderStatusAdmin,
    // Stock Management
    getStockLogs,
    // Invoice
    resendInvoiceEmail
} from '../controllers/adminController.js';
import { admin, protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Auth & Profile
router.post('/register', registerAdmin);
router.post('/login', loginAdmin);
router.get('/profile', protect, admin, getAdminProfile);
router.put('/profile', protect, admin, updateAdminProfile);

// Dashboard Routes
router.get('/dashboard/stats', protect, admin, getDashboardStats);
router.get('/orders/recent', protect, admin, getRecentOrders);
router.get('/dashboard/sales-chart', protect, admin, getSalesChart);
router.get('/products/low-stock', protect, admin, getLowStockProducts);

// 🚀 Order Management
router.get('/orders', protect, admin, getAllOrdersAdvanced); // Filtering via query params
router.get('/orders/:orderId', protect, admin, getOrderByIdAdmin); // Get single order
router.put('/orders/:orderId/confirm', protect, admin, confirmOrder); // Confirm pending order
router.put('/orders/:orderId/status', protect, admin, updateOrderStatusAdmin); // Update status with tracking
router.put('/orders/:orderId/cancel', protect, admin, cancelOrderByAdmin); // Cancel & restock

// 📄 Invoice Management
router.get('/orders/:orderId/invoice', protect, admin, getInvoice); // Download invoice PDF
router.get('/orders/:orderId/invoice/view', protect, admin, viewInvoice); // View invoice data (JSON)
router.post('/orders/:orderId/invoice/regenerate', protect, admin, regenerateInvoice); // Regenerate invoice PDF
router.post('/orders/:orderId/invoice/resend', protect, admin, resendInvoiceEmail); // Resend invoice email

// User Management (Customer 360)
router.get('/users/:userId', protect, admin, getUserProfileByAdmin);
router.put('/users/:userId/block', protect, admin, toggleUserBlockStatus);

// 📦 Stock Management
router.get('/stock-logs/:productId', protect, admin, getStockLogs); // View stock logs for a product (use 'all' for all products)

// Reporting
router.get('/reports/sales', protect, admin, exportSalesStats);

export default router;