import type { Request, Response } from 'express';
import Order from '../models/Order.js';

// --- Process Payment (Placeholder) ---
// In a real app, you would integrate Stripe or Razorpay here
export const processPayment = async (req: Request, res: Response) => {
    try {
        const { orderId, amount, paymentMethod } = req.body;

        // 1. Validate Order
        const order = await Order.findById(orderId);
        if (!order) {
            return res.status(404).json({ message: "Order not found" });
        }

        // 2. Mock Logic for External Payment Gateway
        // Simulate API call to Stripe/Razorpay
        // const paymentIntent = await stripe.paymentIntents.create({...});

        // For now, we simulate success
        const isSuccess = true;
        const mockTransactionId = `txn_${Date.now()}_${Math.random().toString(36).substring(7)}`;

        if (isSuccess) {
            // 3. Update Order Payment Status
            order.paymentStatus = 'Completed';
            order.paymentId = mockTransactionId;
            await order.save();

            res.status(200).json({
                message: "Payment successful",
                transactionId: mockTransactionId,
                status: "Completed"
            });
        } else {
            res.status(400).json({ message: "Payment failed" });
        }

    } catch (error: any) {
        console.error("Payment Error:", error);
        res.status(500).json({ message: "Server Error", error: error.message });
    }
};
