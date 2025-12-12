import { type Request, type Response } from 'express';
import Contact from '../models/Contact.js';
import { sendContactReplyEmail } from '../utils/emailService.js';

/**
 * 1. PUBLIC: Submit Contact Form (No login required)
 * POST /api/contact
 */
export const submitContactForm = async (req: Request, res: Response) => {
    try {
        const { name, email, phone, subject, message } = req.body;

        if (!name || !email || !message) {
            return res.status(400).json({
                success: false,
                message: 'Name, email and message are required'
            });
        }

        // Basic email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a valid email address'
            });
        }

        const newContact = new Contact({
            name,
            email,
            phone,
            subject: subject || 'General Inquiry',
            message
        });

        await newContact.save();

        return res.status(201).json({
            success: true,
            message: 'Thank you for contacting us! We will get back to you soon.',
            contactId: newContact._id
        });

    } catch (err: any) {
        console.error('Submit contact form error:', err);
        return res.status(500).json({
            success: false,
            message: 'Server Error',
            error: err.message
        });
    }
};

/**
 * 2. ADMIN: Get All Messages with filters
 * GET /api/contact
 * Query: ?status=New&page=1&limit=20
 */
export const getAllMessages = async (req: Request, res: Response) => {
    try {
        const { status, page = 1, limit = 20, search } = req.query;

        const query: any = {};

        if (status) query.status = status;

        // Search by name or email
        if (search) {
            query.$or = [
                { name: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } },
                { subject: { $regex: search, $options: 'i' } }
            ];
        }

        const skip = (Number(page) - 1) * Number(limit);

        const [messages, total] = await Promise.all([
            Contact.find(query)
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(Number(limit)),
            Contact.countDocuments(query)
        ]);

        // Count by status for dashboard
        const statusCounts = await Contact.aggregate([
            { $group: { _id: '$status', count: { $sum: 1 } } }
        ]);

        return res.status(200).json({
            success: true,
            messages,
            pagination: {
                current: Number(page),
                pages: Math.ceil(total / Number(limit)),
                total
            },
            statusCounts: statusCounts.reduce((acc: any, item) => {
                acc[item._id] = item.count;
                return acc;
            }, {})
        });

    } catch (err: any) {
        console.error('Get all messages error:', err);
        return res.status(500).json({
            success: false,
            message: 'Server Error',
            error: err.message
        });
    }
};

/**
 * 3. ADMIN: Get Single Message with Replies
 * GET /api/contact/:id
 */
export const getMessageById = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;

        const contact = await Contact.findById(id);

        if (!contact) {
            return res.status(404).json({
                success: false,
                message: 'Message not found'
            });
        }

        return res.status(200).json({
            success: true,
            contact
        });

    } catch (err: any) {
        console.error('Get message by id error:', err);
        return res.status(500).json({
            success: false,
            message: 'Server Error',
            error: err.message
        });
    }
};

/**
 * 4. ADMIN: Reply to Contact Message (Sends email to user)
 * POST /api/contact/:id/reply
 * Body: { message: "Your reply message" }
 */
export const replyToMessage = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { message } = req.body;
        const admin = (req as any).user;

        if (!message) {
            return res.status(400).json({
                success: false,
                message: 'Reply message is required'
            });
        }

        const contact = await Contact.findById(id);

        if (!contact) {
            return res.status(404).json({
                success: false,
                message: 'Contact message not found'
            });
        }

        // Add reply to the contact
        const reply = {
            adminId: admin._id,
            adminName: admin.name || 'Support Team',
            message,
            createdAt: new Date()
        };

        contact.replies.push(reply as any);
        contact.status = 'Replied';
        contact.lastReplyAt = new Date();
        await contact.save();

        // Send email to the user
        await sendContactReplyEmail(contact, message);

        return res.status(200).json({
            success: true,
            message: 'Reply sent successfully',
            contact
        });

    } catch (err: any) {
        console.error('Reply to message error:', err);
        return res.status(500).json({
            success: false,
            message: 'Server Error',
            error: err.message
        });
    }
};

/**
 * 5. ADMIN: Update Message Status
 * PUT /api/contact/:id/status
 * Body: { status: 'Resolved' }
 */
export const updateMessageStatus = async (req: Request, res: Response) => {
    try {
        const { status } = req.body;
        const { id } = req.params;

        const validStatuses = ['New', 'In Progress', 'Replied', 'Resolved', 'Closed'];
        if (!status || !validStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Valid status is required'
            });
        }

        const contact = await Contact.findById(id);
        if (!contact) {
            return res.status(404).json({
                success: false,
                message: 'Message not found'
            });
        }

        contact.status = status;
        await contact.save();

        return res.status(200).json({
            success: true,
            message: 'Status updated',
            contact
        });

    } catch (err: any) {
        console.error('Update message status error:', err);
        return res.status(500).json({
            success: false,
            message: 'Server Error',
            error: err.message
        });
    }
};

/**
 * 6. ADMIN: Delete Contact Message
 * DELETE /api/contact/:id
 */
export const deleteMessage = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;

        const contact = await Contact.findByIdAndDelete(id);

        if (!contact) {
            return res.status(404).json({
                success: false,
                message: 'Message not found'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Message deleted successfully'
        });

    } catch (err: any) {
        console.error('Delete message error:', err);
        return res.status(500).json({
            success: false,
            message: 'Server Error',
            error: err.message
        });
    }
};
