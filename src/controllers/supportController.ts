// src/controllers/supportController.ts
import { type Request, type Response } from 'express';
import SupportTicket, { type ISupportTicket } from '../models/SupportTicket.js';
import TicketMessage from '../models/TicketMessage.js';
import User from '../models/User.js';
import {
    sendTicketCreatedEmail,
    sendTicketReplyEmail,
    sendTicketResolvedEmail
} from '../utils/emailService.js';

// ============================================================================
// USER ENDPOINTS
// ============================================================================

/**
 * 1. Create Support Ticket
 * POST /api/support/tickets
 * @access Private (User)
 */
export const createTicket = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user._id;
        const { subject, description, category, priority, orderId, tags } = req.body;

        if (!subject || !description) {
            return res.status(400).json({
                success: false,
                message: 'Subject and description are required'
            });
        }

        const ticket = new SupportTicket({
            user: userId,
            subject,
            description,
            category: category || 'General',
            priority: priority || 'Medium',
            orderId,
            tags: tags || [],
            lastMessageAt: new Date()
        });

        await ticket.save();

        // Create initial message from description
        const initialMessage = new TicketMessage({
            ticket: ticket._id,
            sender: userId,
            senderType: 'user',
            message: description
        });
        await initialMessage.save();

        // Send confirmation email
        const user = await User.findById(userId);
        if (user) {
            await sendTicketCreatedEmail(user, ticket);
        }

        return res.status(201).json({
            success: true,
            message: 'Support ticket created successfully',
            ticket
        });

    } catch (err: any) {
        console.error('Create ticket error:', err);
        return res.status(500).json({
            success: false,
            message: 'Server Error',
            error: err.message
        });
    }
};

/**
 * 2. Get User's Tickets
 * GET /api/support/tickets
 * @access Private (User)
 */
export const getUserTickets = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user._id;
        const { status, category, priority, page = 1, limit = 10 } = req.query;

        const query: any = { user: userId };

        if (status) query.status = status;
        if (category) query.category = category;
        if (priority) query.priority = priority;

        const skip = (Number(page) - 1) * Number(limit);

        const [tickets, total] = await Promise.all([
            SupportTicket.find(query)
                .sort({ lastMessageAt: -1 })
                .skip(skip)
                .limit(Number(limit))
                .populate('assignedTo', 'name email'),
            SupportTicket.countDocuments(query)
        ]);

        return res.status(200).json({
            success: true,
            tickets,
            pagination: {
                current: Number(page),
                pages: Math.ceil(total / Number(limit)),
                total
            }
        });

    } catch (err: any) {
        console.error('Get user tickets error:', err);
        return res.status(500).json({
            success: false,
            message: 'Server Error',
            error: err.message
        });
    }
};

/**
 * 3. Get Single Ticket Details with Messages
 * GET /api/support/tickets/:id
 * @access Private (User - own tickets only)
 */
export const getTicketDetails = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user._id;
        const { id } = req.params;

        const ticket = await SupportTicket.findOne({ _id: id, user: userId })
            .populate('user', 'name email')
            .populate('assignedTo', 'name email')
            .populate('orderId', 'orderNumber totalAmount');

        if (!ticket) {
            return res.status(404).json({
                success: false,
                message: 'Ticket not found'
            });
        }

        // Get messages (exclude internal admin notes for users)
        const messages = await TicketMessage.find({
            ticket: id,
            isInternal: false
        })
            .sort({ createdAt: 1 })
            .populate('sender', 'name email');

        return res.status(200).json({
            success: true,
            ticket,
            messages
        });

    } catch (err: any) {
        console.error('Get ticket details error:', err);
        return res.status(500).json({
            success: false,
            message: 'Server Error',
            error: err.message
        });
    }
};

/**
 * 4. Add Message to Ticket
 * POST /api/support/tickets/:id/messages
 * @access Private (User)
 */
export const addUserMessage = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user._id;
        const { id } = req.params;
        const { message, attachments } = req.body;

        if (!message) {
            return res.status(400).json({
                success: false,
                message: 'Message is required'
            });
        }

        const ticket = await SupportTicket.findOne({ _id: id, user: userId });

        if (!ticket) {
            return res.status(404).json({
                success: false,
                message: 'Ticket not found'
            });
        }

        if (ticket.status === 'Closed') {
            return res.status(400).json({
                success: false,
                message: 'Cannot add message to closed ticket. Please reopen it first.'
            });
        }

        const newMessage = new TicketMessage({
            ticket: id,
            sender: userId,
            senderType: 'user',
            message,
            attachments: attachments || []
        });

        await newMessage.save();

        // Update ticket's last message time and status
        ticket.lastMessageAt = new Date();
        if (ticket.status === 'Awaiting Response') {
            ticket.status = 'In Progress';
        }
        await ticket.save();

        return res.status(201).json({
            success: true,
            message: 'Message added successfully',
            data: newMessage
        });

    } catch (err: any) {
        console.error('Add user message error:', err);
        return res.status(500).json({
            success: false,
            message: 'Server Error',
            error: err.message
        });
    }
};

/**
 * 5. Close Ticket
 * PUT /api/support/tickets/:id/close
 * @access Private (User)
 */
export const closeTicket = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user._id;
        const { id } = req.params;

        const ticket = await SupportTicket.findOne({ _id: id, user: userId });

        if (!ticket) {
            return res.status(404).json({
                success: false,
                message: 'Ticket not found'
            });
        }

        if (ticket.status === 'Closed') {
            return res.status(400).json({
                success: false,
                message: 'Ticket is already closed'
            });
        }

        ticket.status = 'Closed';
        ticket.closedAt = new Date();
        await ticket.save();

        return res.status(200).json({
            success: true,
            message: 'Ticket closed successfully',
            ticket
        });

    } catch (err: any) {
        console.error('Close ticket error:', err);
        return res.status(500).json({
            success: false,
            message: 'Server Error',
            error: err.message
        });
    }
};

/**
 * 6. Reopen Ticket
 * PUT /api/support/tickets/:id/reopen
 * @access Private (User)
 */
export const reopenTicket = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user._id;
        const { id } = req.params;

        const ticket = await SupportTicket.findOne({ _id: id, user: userId });

        if (!ticket) {
            return res.status(404).json({
                success: false,
                message: 'Ticket not found'
            });
        }

        if (ticket.status !== 'Closed' && ticket.status !== 'Resolved') {
            return res.status(400).json({
                success: false,
                message: 'Ticket is not closed or resolved'
            });
        }

        ticket.status = 'Open';
        ticket.closedAt = undefined;
        ticket.resolvedAt = undefined;
        await ticket.save();

        return res.status(200).json({
            success: true,
            message: 'Ticket reopened successfully',
            ticket
        });

    } catch (err: any) {
        console.error('Reopen ticket error:', err);
        return res.status(500).json({
            success: false,
            message: 'Server Error',
            error: err.message
        });
    }
};

// ============================================================================
// ADMIN ENDPOINTS
// ============================================================================

/**
 * 7. Get All Tickets (Admin)
 * GET /api/support/admin/tickets
 * @access Private (Admin)
 */
export const getAllTickets = async (req: Request, res: Response) => {
    try {
        const {
            status,
            category,
            priority,
            assignedTo,
            search,
            page = 1,
            limit = 20,
            sortBy = 'lastMessageAt',
            sortOrder = 'desc'
        } = req.query;

        const query: any = {};

        if (status) query.status = status;
        if (category) query.category = category;
        if (priority) query.priority = priority;
        if (assignedTo) query.assignedTo = assignedTo;

        // Search by ticket number or subject
        if (search) {
            query.$or = [
                { ticketNumber: { $regex: search, $options: 'i' } },
                { subject: { $regex: search, $options: 'i' } }
            ];
        }

        const skip = (Number(page) - 1) * Number(limit);
        const sortOptions: any = {};
        sortOptions[sortBy as string] = sortOrder === 'asc' ? 1 : -1;

        const [tickets, total] = await Promise.all([
            SupportTicket.find(query)
                .sort(sortOptions)
                .skip(skip)
                .limit(Number(limit))
                .populate('user', 'name email')
                .populate('assignedTo', 'name email'),
            SupportTicket.countDocuments(query)
        ]);

        return res.status(200).json({
            success: true,
            tickets,
            pagination: {
                current: Number(page),
                pages: Math.ceil(total / Number(limit)),
                total
            }
        });

    } catch (err: any) {
        console.error('Get all tickets error:', err);
        return res.status(500).json({
            success: false,
            message: 'Server Error',
            error: err.message
        });
    }
};

/**
 * 8. Get Any Ticket Details (Admin)
 * GET /api/support/admin/tickets/:id
 * @access Private (Admin)
 */
export const getAdminTicketDetails = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;

        const ticket = await SupportTicket.findById(id)
            .populate('user', 'name email phone')
            .populate('assignedTo', 'name email')
            .populate('orderId', 'orderNumber totalAmount orderStatus');

        if (!ticket) {
            return res.status(404).json({
                success: false,
                message: 'Ticket not found'
            });
        }

        // Get all messages including internal notes
        const messages = await TicketMessage.find({ ticket: id })
            .sort({ createdAt: 1 })
            .populate('sender', 'name email');

        return res.status(200).json({
            success: true,
            ticket,
            messages
        });

    } catch (err: any) {
        console.error('Get admin ticket details error:', err);
        return res.status(500).json({
            success: false,
            message: 'Server Error',
            error: err.message
        });
    }
};

/**
 * 9. Admin Reply to Ticket
 * POST /api/support/admin/tickets/:id/messages
 * @access Private (Admin)
 */
export const addAdminMessage = async (req: Request, res: Response) => {
    try {
        const adminId = (req as any).user._id;
        const { id } = req.params;
        const { message, attachments, isInternal } = req.body;

        if (!message) {
            return res.status(400).json({
                success: false,
                message: 'Message is required'
            });
        }

        const ticket = await SupportTicket.findById(id).populate('user', 'name email');

        if (!ticket) {
            return res.status(404).json({
                success: false,
                message: 'Ticket not found'
            });
        }

        const newMessage = new TicketMessage({
            ticket: id,
            sender: adminId,
            senderType: 'admin',
            message,
            attachments: attachments || [],
            isInternal: isInternal || false
        });

        await newMessage.save();

        // Update ticket
        ticket.lastMessageAt = new Date();
        if (!isInternal && ticket.status === 'Open') {
            ticket.status = 'In Progress';
        }
        if (!isInternal) {
            ticket.status = 'Awaiting Response';
        }
        await ticket.save();

        // Send email notification to user (if not internal note)
        if (!isInternal && ticket.user) {
            const user = ticket.user as any;
            await sendTicketReplyEmail(user, ticket, message);
        }

        return res.status(201).json({
            success: true,
            message: 'Reply added successfully',
            data: newMessage
        });

    } catch (err: any) {
        console.error('Add admin message error:', err);
        return res.status(500).json({
            success: false,
            message: 'Server Error',
            error: err.message
        });
    }
};

/**
 * 10. Assign Ticket to Admin
 * PUT /api/support/admin/tickets/:id/assign
 * @access Private (Admin)
 */
export const assignTicket = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { adminId } = req.body;

        if (!adminId) {
            return res.status(400).json({
                success: false,
                message: 'Admin ID is required'
            });
        }

        const ticket = await SupportTicket.findById(id);

        if (!ticket) {
            return res.status(404).json({
                success: false,
                message: 'Ticket not found'
            });
        }

        ticket.assignedTo = adminId;
        if (ticket.status === 'Open') {
            ticket.status = 'In Progress';
        }
        await ticket.save();

        const updatedTicket = await SupportTicket.findById(id)
            .populate('assignedTo', 'name email');

        return res.status(200).json({
            success: true,
            message: 'Ticket assigned successfully',
            ticket: updatedTicket
        });

    } catch (err: any) {
        console.error('Assign ticket error:', err);
        return res.status(500).json({
            success: false,
            message: 'Server Error',
            error: err.message
        });
    }
};

/**
 * 11. Update Ticket Priority
 * PUT /api/support/admin/tickets/:id/priority
 * @access Private (Admin)
 */
export const updateTicketPriority = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { priority } = req.body;

        const validPriorities = ['Low', 'Medium', 'High', 'Urgent'];
        if (!priority || !validPriorities.includes(priority)) {
            return res.status(400).json({
                success: false,
                message: 'Valid priority is required (Low, Medium, High, Urgent)'
            });
        }

        const ticket = await SupportTicket.findById(id);

        if (!ticket) {
            return res.status(404).json({
                success: false,
                message: 'Ticket not found'
            });
        }

        ticket.priority = priority;
        await ticket.save();

        return res.status(200).json({
            success: true,
            message: 'Priority updated successfully',
            ticket
        });

    } catch (err: any) {
        console.error('Update priority error:', err);
        return res.status(500).json({
            success: false,
            message: 'Server Error',
            error: err.message
        });
    }
};

/**
 * 12. Update Ticket Status
 * PUT /api/support/admin/tickets/:id/status
 * @access Private (Admin)
 */
export const updateTicketStatus = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        const validStatuses = ['Open', 'In Progress', 'Awaiting Response', 'Resolved', 'Closed'];
        if (!status || !validStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Valid status is required'
            });
        }

        const ticket = await SupportTicket.findById(id).populate('user', 'name email');

        if (!ticket) {
            return res.status(404).json({
                success: false,
                message: 'Ticket not found'
            });
        }

        const previousStatus = ticket.status;
        ticket.status = status;

        // Set timestamps based on status
        if (status === 'Resolved' && previousStatus !== 'Resolved') {
            ticket.resolvedAt = new Date();
            // Send resolved notification
            if (ticket.user) {
                const user = ticket.user as any;
                await sendTicketResolvedEmail(user, ticket);
            }
        }
        if (status === 'Closed' && previousStatus !== 'Closed') {
            ticket.closedAt = new Date();
        }

        await ticket.save();

        return res.status(200).json({
            success: true,
            message: 'Status updated successfully',
            ticket
        });

    } catch (err: any) {
        console.error('Update status error:', err);
        return res.status(500).json({
            success: false,
            message: 'Server Error',
            error: err.message
        });
    }
};

/**
 * 13. Get Support Dashboard Stats
 * GET /api/support/admin/stats
 * @access Private (Admin)
 */
export const getSupportStats = async (req: Request, res: Response) => {
    try {
        const [
            totalTickets,
            openTickets,
            inProgressTickets,
            awaitingResponseTickets,
            resolvedTickets,
            closedTickets,
            urgentTickets,
            unassignedTickets
        ] = await Promise.all([
            SupportTicket.countDocuments(),
            SupportTicket.countDocuments({ status: 'Open' }),
            SupportTicket.countDocuments({ status: 'In Progress' }),
            SupportTicket.countDocuments({ status: 'Awaiting Response' }),
            SupportTicket.countDocuments({ status: 'Resolved' }),
            SupportTicket.countDocuments({ status: 'Closed' }),
            SupportTicket.countDocuments({ priority: 'Urgent', status: { $nin: ['Resolved', 'Closed'] } }),
            SupportTicket.countDocuments({ assignedTo: { $exists: false }, status: { $nin: ['Resolved', 'Closed'] } })
        ]);

        // Calculate average resolution time (for resolved/closed tickets)
        const resolvedTicketsData = await SupportTicket.find({
            status: { $in: ['Resolved', 'Closed'] },
            resolvedAt: { $exists: true }
        }).select('createdAt resolvedAt');

        let avgResolutionTime = 0;
        if (resolvedTicketsData.length > 0) {
            const totalTime = resolvedTicketsData.reduce((acc, ticket) => {
                const resolutionTime = (ticket.resolvedAt!.getTime() - ticket.createdAt.getTime()) / (1000 * 60 * 60); // hours
                return acc + resolutionTime;
            }, 0);
            avgResolutionTime = Math.round(totalTime / resolvedTicketsData.length);
        }

        // Get tickets by category
        const ticketsByCategory = await SupportTicket.aggregate([
            { $group: { _id: '$category', count: { $sum: 1 } } },
            { $sort: { count: -1 } }
        ]);

        // Get recent tickets
        const recentTickets = await SupportTicket.find()
            .sort({ createdAt: -1 })
            .limit(5)
            .populate('user', 'name email');

        return res.status(200).json({
            success: true,
            stats: {
                totalTickets,
                openTickets,
                inProgressTickets,
                awaitingResponseTickets,
                resolvedTickets,
                closedTickets,
                urgentTickets,
                unassignedTickets,
                avgResolutionTimeHours: avgResolutionTime,
                ticketsByCategory,
                recentTickets
            }
        });

    } catch (err: any) {
        console.error('Get support stats error:', err);
        return res.status(500).json({
            success: false,
            message: 'Server Error',
            error: err.message
        });
    }
};
