import nodemailer from 'nodemailer';
import { generateInvoicePDF } from './invoiceGenerator.js';
import dotenv from 'dotenv';

dotenv.config();

console.log("SMTP Config - USER:", process.env.SMTP_USER);
console.log("SMTP Config - PASS:", process.env.SMTP_PASS ? "********" : "Missing");

const transporter = nodemailer.createTransport({
    // For Gmail, simple service usage is often easiest:
    service: 'gmail',
    // host: process.env.SMTP_HOST || 'smtp.gmail.com', // Optional if service is set
    // port: Number(process.env.SMTP_PORT || 587),
    // secure: process.env.SMTP_SECURE === 'true',
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
    },
});

// Helper for sending
export const sendMail = async (to: string, subject: string, html: string, attachments: any[] = []) => {
    try {
        console.log(`[EMAIL SIMULATION] Sending email to ${to} with subject: "${subject}"`);
        // In a real scenario (or if user provides creds), this sends actual email
        if (process.env.SMTP_USER && process.env.SMTP_PASS) {
            await transporter.sendMail({
                from: process.env.SMTP_FROM || `"E-Commerce" <no-reply@example.com>`,
                to,
                subject,
                html,
                attachments
            });
            console.log("Email actually sent (SMTP configured).");
        } else {
            console.log("SMTP not configured, skipping actual network call.");
        }
    } catch (error) {
        console.error("Error sending email:", error);
        // Do not throw error to avoid crashing the main request flow
    }
};

// 1. Password Reset
export const sendPasswordResetEmail = async (email: string, resetUrl: string) => {
    const html = `
        <h3>Password Reset Request</h3>
        <p>Click the link below to reset your password. It expires in 10 minutes.</p>
        <a href="${resetUrl}">Reset Password</a>
    `;
    await sendMail(email, "Reset Your Password", html);
};

// 2. Order Confirmation (with Invoice)
export const sendOrderConfirmationEmail = async (user: any, order: any) => {
    let attachments: any[] = [];
    try {
        const invoiceBuffer = await generateInvoicePDF(order, user);
        attachments = [{
            filename: `Invoice_${order._id}.pdf`,
            content: invoiceBuffer
        }];
    } catch (err) {
        console.error("Error generating invoice for email:", err);
    }

    const html = `
        <h2>Thanks for your order, ${user.name}!</h2>
        <p>Your order ID is <strong>${order._id}</strong>.</p>
        <p>We will notify you when your items are shipped.</p>
        <p>Please find your invoice attached.</p>
    `;
    await sendMail(user.email, `Order Confirmation - ${order._id}`, html, attachments);
};

// 3. Order Shipped
export const sendOrderShippedEmail = async (user: any, order: any, trackingId: string = 'N/A') => {
    const html = `
        <h2>Good news! Your order has been shipped.</h2>
        <p>Order ID: ${order._id}</p>
        <p>Tracking ID: <strong>${trackingId}</strong></p>
        <p>You can track your package on our website.</p>
    `;
    await sendMail(user.email, `Order Shipped - ${order._id}`, html);
};

// 4. Order Delivered (with Invoice)
export const sendOrderDeliveredEmail = async (user: any, order: any) => {
    // Generate invoice PDF (same as resendInvoiceEmail API)
    let attachments: any[] = [];
    try {
        const invoiceBuffer = await generateInvoicePDF(order, user);
        attachments = [{
            filename: `Invoice_${order._id}.pdf`,
            content: invoiceBuffer
        }];
    } catch (err) {
        console.error("Error generating invoice for delivery email:", err);
    }

    const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #10b981;">🎉 Your Order Has Been Delivered!</h2>
            <p>Hi ${user.name},</p>
            <p>Great news! Your order has been successfully delivered.</p>
            
            <div style="background: #f3f4f6; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <p><strong>Order ID:</strong> ${order._id}</p>
                <p><strong>Total Amount:</strong> ₹${order.totalAmount.toLocaleString('en-IN')}</p>
                <p><strong>Delivered On:</strong> ${new Date().toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    })}</p>
            </div>
            
            <p>📄 <strong>Your invoice is attached to this email.</strong></p>
            <p>We hope you enjoy your purchase! Please take a moment to leave a review and share your experience.</p>
            
            <p>If you have any questions or concerns, feel free to contact our support team.</p>
            <p>Thank you for shopping with us!</p>
            
            <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;">
            <p style="color: #6b7280; font-size: 12px;">This is an automated message.</p>
        </div>
    `;

    await sendMail(user.email, `Order Delivered - ${order._id}`, html, attachments);
};

// 5. Order Cancelled
export const sendOrderCancelledEmail = async (user: any, order: any) => {
    const html = `
        <h2>Order Cancelled</h2>
        <p>Your order ${order._id} has been cancelled.</p>
        <p>If you paid online, a refund has been initiated.</p>
    `;
    await sendMail(user.email, `Order Cancelled - ${order._id}`, html);
};

// ============================================================================
// SUPPORT TICKET EMAILS
// ============================================================================

// 6. Ticket Created Confirmation
export const sendTicketCreatedEmail = async (user: any, ticket: any) => {
    const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #2563eb;">Support Ticket Created</h2>
            <p>Hi ${user.name},</p>
            <p>Your support ticket has been successfully created. Our team will review it and get back to you as soon as possible.</p>
            
            <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
                <p><strong>Ticket Number:</strong> ${ticket.ticketNumber}</p>
                <p><strong>Subject:</strong> ${ticket.subject}</p>
                <p><strong>Category:</strong> ${ticket.category}</p>
                <p><strong>Priority:</strong> ${ticket.priority}</p>
                <p><strong>Status:</strong> ${ticket.status}</p>
            </div>
            
            <p>You can track your ticket status by logging into your account.</p>
            <p>Thank you for contacting us!</p>
            
            <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;">
            <p style="color: #6b7280; font-size: 12px;">This is an automated message. Please do not reply directly to this email.</p>
        </div>
    `;
    await sendMail(user.email, `Support Ticket Created - ${ticket.ticketNumber}`, html);
};

// 7. Ticket Reply Notification
export const sendTicketReplyEmail = async (user: any, ticket: any, replyMessage: string) => {
    const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #2563eb;">New Reply on Your Support Ticket</h2>
            <p>Hi ${user.name},</p>
            <p>Our support team has replied to your ticket.</p>
            
            <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
                <p><strong>Ticket Number:</strong> ${ticket.ticketNumber}</p>
                <p><strong>Subject:</strong> ${ticket.subject}</p>
            </div>
            
            <div style="background: #ecfdf5; border-left: 4px solid #10b981; padding: 15px; margin: 20px 0;">
                <p style="margin: 0; color: #065f46;"><strong>Reply:</strong></p>
                <p style="margin: 10px 0 0 0;">${replyMessage}</p>
            </div>
            
            <p>Please log in to your account to view the full conversation and respond.</p>
            
            <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;">
            <p style="color: #6b7280; font-size: 12px;">This is an automated message. Please do not reply directly to this email.</p>
        </div>
    `;
    await sendMail(user.email, `New Reply - ${ticket.ticketNumber}`, html);
};

// 8. Ticket Resolved Notification
export const sendTicketResolvedEmail = async (user: any, ticket: any) => {
    const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #10b981;">Your Support Ticket Has Been Resolved</h2>
            <p>Hi ${user.name},</p>
            <p>Great news! Your support ticket has been marked as resolved.</p>
            
            <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
                <p><strong>Ticket Number:</strong> ${ticket.ticketNumber}</p>
                <p><strong>Subject:</strong> ${ticket.subject}</p>
                <p><strong>Status:</strong> <span style="color: #10b981; font-weight: bold;">Resolved</span></p>
            </div>
            
            <p>If you feel this issue has not been fully addressed, you can reopen the ticket by logging into your account.</p>
            <p>We hope we were able to help! Thank you for choosing us.</p>
            
            <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;">
            <p style="color: #6b7280; font-size: 12px;">This is an automated message. Please do not reply directly to this email.</p>
        </div>
    `;
    await sendMail(user.email, `Ticket Resolved - ${ticket.ticketNumber}`, html);
};

// ============================================================================
// CONTACT US EMAILS
// ============================================================================

// 9. Contact Reply Email (Admin replies to user inquiry)
export const sendContactReplyEmail = async (contact: any, replyMessage: string) => {
    const html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #2563eb;">Response to Your Inquiry</h2>
            <p>Hi ${contact.name},</p>
            <p>Thank you for contacting us. Here is our response to your inquiry:</p>
            
            <div style="background: #f3f4f6; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <p style="margin: 0; color: #6b7280; font-size: 14px;"><strong>Your Message:</strong></p>
                <p style="margin: 10px 0 0 0;">${contact.subject}</p>
                <p style="margin: 5px 0 0 0; color: #4b5563;">${contact.message}</p>
            </div>
            
            <div style="background: #ecfdf5; border-left: 4px solid #10b981; padding: 15px; margin: 20px 0;">
                <p style="margin: 0; color: #065f46;"><strong>Our Response:</strong></p>
                <p style="margin: 10px 0 0 0;">${replyMessage}</p>
            </div>
            
            <p>If you have any further questions, feel free to reach out to us again.</p>
            <p>Best regards,<br>Customer Support Team</p>
            
            <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;">
            <p style="color: #6b7280; font-size: 12px;">This is an automated message. Please do not reply directly to this email.</p>
        </div>
    `;
    await sendMail(contact.email, `Re: ${contact.subject}`, html);
};
