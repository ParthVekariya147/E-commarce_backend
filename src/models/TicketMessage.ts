// src/models/TicketMessage.ts
import mongoose, { Schema, Document, Types } from 'mongoose';

export interface ITicketMessage extends Document {
    ticket: Types.ObjectId;
    sender: Types.ObjectId;
    senderType: 'user' | 'admin';
    message: string;
    attachments: string[];
    isInternal: boolean;  // Admin-only notes not visible to user
    readAt?: Date;
    createdAt: Date;
    updatedAt: Date;
}

const TicketMessageSchema: Schema = new Schema(
    {
        ticket: {
            type: Schema.Types.ObjectId,
            ref: 'SupportTicket',
            required: true,
            index: true
        },
        sender: {
            type: Schema.Types.ObjectId,
            refPath: 'senderModel',
            required: true
        },
        senderType: {
            type: String,
            enum: ['user', 'admin'],
            required: true
        },
        message: {
            type: String,
            required: [true, 'Message is required'],
            trim: true,
            maxlength: [10000, 'Message cannot exceed 10000 characters']
        },
        attachments: [{
            type: String,
            trim: true
        }],
        isInternal: {
            type: Boolean,
            default: false
        },
        readAt: {
            type: Date
        }
    },
    { timestamps: true }
);

// Virtual field for dynamic model reference
TicketMessageSchema.virtual('senderModel').get(function () {
    return this.senderType === 'admin' ? 'Admin' : 'User';
});

// Index for efficient querying
TicketMessageSchema.index({ ticket: 1, createdAt: 1 });
TicketMessageSchema.index({ sender: 1 });

export default mongoose.model<ITicketMessage>('TicketMessage', TicketMessageSchema);
