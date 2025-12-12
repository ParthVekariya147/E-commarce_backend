// src/models/Contact.ts
import mongoose, { Schema, Document, Types } from 'mongoose';

// Reply interface for admin responses
export interface IContactReply {
    _id?: Types.ObjectId;
    adminId: Types.ObjectId;
    adminName: string;
    message: string;
    createdAt: Date;
}

export interface IContact extends Document {
    name: string;
    email: string;
    phone?: string;
    subject: string;
    message: string;
    status: 'New' | 'In Progress' | 'Replied' | 'Resolved' | 'Closed';
    replies: IContactReply[];
    lastReplyAt?: Date;
    createdAt: Date;
    updatedAt: Date;
}

// Sub-schema for replies
const ContactReplySchema: Schema = new Schema(
    {
        adminId: { type: Schema.Types.ObjectId, ref: 'Admin', required: true },
        adminName: { type: String, required: true },
        message: { type: String, required: true }
    },
    { timestamps: true }
);

const ContactSchema: Schema = new Schema(
    {
        name: { type: String, required: true, trim: true },
        email: { type: String, required: true, trim: true, lowercase: true },
        phone: { type: String, trim: true },
        subject: { type: String, default: 'No Subject', trim: true },
        message: { type: String, required: true, trim: true },
        status: {
            type: String,
            enum: ['New', 'In Progress', 'Replied', 'Resolved', 'Closed'],
            default: 'New'
        },
        replies: {
            type: [ContactReplySchema],
            default: []
        },
        lastReplyAt: { type: Date }
    },
    { timestamps: true }
);

// Index for efficient querying
ContactSchema.index({ status: 1, createdAt: -1 });
ContactSchema.index({ email: 1 });

export default mongoose.model<IContact>('Contact', ContactSchema);
