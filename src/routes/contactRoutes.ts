import express from 'express';
import {
    submitContactForm,
    getAllMessages,
    getMessageById,
    replyToMessage,
    updateMessageStatus,
    deleteMessage
} from '../controllers/contactController.js';
import { protect, admin } from '../middleware/authMiddleware.js';

const router = express.Router();

// ============================================================================
// PUBLIC ROUTES (No login required)
// ============================================================================

// User submits contact form (no login needed)
router.post('/', submitContactForm);

// ============================================================================
// ADMIN ROUTES (Requires Admin Authentication)
// ============================================================================

// Get all messages with filters & pagination
router.get('/', protect, admin, getAllMessages);

// Get single message with replies
router.get('/:id', protect, admin, getMessageById);

// Reply to a message (sends email to user)
router.post('/:id/reply', protect, admin, replyToMessage);

// Update message status
router.put('/:id/status', protect, admin, updateMessageStatus);

// Delete a message
router.delete('/:id', protect, admin, deleteMessage);

export default router;