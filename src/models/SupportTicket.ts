// src/models/SupportTicket.ts
import mongoose, { Schema, Document, Types } from 'mongoose';

export interface ISupportTicket extends Document {
    ticketNumber: string;
    user: Types.ObjectId;
    subject: string;
    description: string;
    category: 'General' | 'Technical' | 'Billing' | 'Order' | 'Return' | 'Other';
    priority: 'Low' | 'Medium' | 'High' | 'Urgent';
    status: 'Open' | 'In Progress' | 'Awaiting Response' | 'Resolved' | 'Closed';
    assignedTo?: Types.ObjectId;
    orderId?: Types.ObjectId;
    tags: string[];
    lastMessageAt: Date;
    resolvedAt?: Date;
    closedAt?: Date;
    createdAt: Date;
    updatedAt: Date;
}

// Helper function to generate ticket number
const generateTicketNumber = (): string => {
    const date = new Date();
    const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
    const random = Math.floor(1000 + Math.random() * 9000);
    return `TKT-${dateStr}-${random}`;
};

const SupportTicketSchema: Schema = new Schema(
    {
        ticketNumber: {
            type: String,
            unique: true,
            default: generateTicketNumber
        },
        user: {
            type: Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },
        subject: {
            type: String,
            required: [true, 'Subject is required'],
            trim: true,
            maxlength: [200, 'Subject cannot exceed 200 characters']
        },
        description: {
            type: String,
            required: [true, 'Description is required'],
            trim: true,
            maxlength: [5000, 'Description cannot exceed 5000 characters']
        },
        category: {
            type: String,
            enum: ['General', 'Technical', 'Billing', 'Order', 'Return', 'Other'],
            default: 'General'
        },
        priority: {
            type: String,
            enum: ['Low', 'Medium', 'High', 'Urgent'],
            default: 'Medium'
        },
        status: {
            type: String,
            enum: ['Open', 'In Progress', 'Awaiting Response', 'Resolved', 'Closed'],
            default: 'Open'
        },
        assignedTo: {
            type: Schema.Types.ObjectId,
            ref: 'Admin'
        },
        orderId: {
            type: Schema.Types.ObjectId,
            ref: 'Order'
        },
        tags: [{
            type: String,
            trim: true
        }],
        lastMessageAt: {
            type: Date,
            default: Date.now
        },
        resolvedAt: {
            type: Date
        },
        closedAt: {
            type: Date
        }
    },
    { timestamps: true }
);

// Index for efficient querying
SupportTicketSchema.index({ user: 1, status: 1 });
SupportTicketSchema.index({ assignedTo: 1, status: 1 });
SupportTicketSchema.index({ ticketNumber: 1 });
SupportTicketSchema.index({ createdAt: -1 });

export default mongoose.model<ISupportTicket>('SupportTicket', SupportTicketSchema);
