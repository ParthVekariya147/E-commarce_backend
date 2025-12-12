// src/routes/supportRoutes.ts
import express from 'express';
import {
    // User endpoints
    createTicket,
    getUserTickets,
    getTicketDetails,
    addUserMessage,
    closeTicket,
    reopenTicket,
    // Admin endpoints
    getAllTickets,
    getAdminTicketDetails,
    addAdminMessage,
    assignTicket,
    updateTicketPriority,
    updateTicketStatus,
    getSupportStats
} from '../controllers/supportController.js';
import { protect, admin } from '../middleware/authMiddleware.js';

const router = express.Router();

// ============================================================================
// USER ROUTES (Requires Authentication)
// ============================================================================

// Create new support ticket
router.post('/tickets', protect, createTicket);

// Get user's tickets with pagination & filters
router.get('/tickets', protect, getUserTickets);

// Get single ticket details with messages
router.get('/tickets/:id', protect, getTicketDetails);

// Add message to ticket
router.post('/tickets/:id/messages', protect, addUserMessage);

// Close ticket
router.put('/tickets/:id/close', protect, closeTicket);

// Reopen closed/resolved ticket
router.put('/tickets/:id/reopen', protect, reopenTicket);

// ============================================================================
// ADMIN ROUTES (Requires Admin Authentication)
// ============================================================================

// Get support dashboard stats
router.get('/admin/stats', protect, admin, getSupportStats);

// Get all tickets with filters
router.get('/admin/tickets', protect, admin, getAllTickets);

// Get any ticket details (admin view)
router.get('/admin/tickets/:id', protect, admin, getAdminTicketDetails);

// Admin reply to ticket
router.post('/admin/tickets/:id/messages', protect, admin, addAdminMessage);

// Assign ticket to admin
router.put('/admin/tickets/:id/assign', protect, admin, assignTicket);

// Update ticket priority
router.put('/admin/tickets/:id/priority', protect, admin, updateTicketPriority);

// Update ticket status
router.put('/admin/tickets/:id/status', protect, admin, updateTicketStatus);

export default router;
