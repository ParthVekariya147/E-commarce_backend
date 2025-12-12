import type { Request, Response } from 'express';
import Order from '../models/Order.js';
import Cart from '../models/Cart.js';
import User from '../models/User.js';
import type { AuthRequest } from '../middleware/authMiddleware.js';
import {
    sendOrderConfirmationEmail,
    sendOrderShippedEmail,
    sendOrderDeliveredEmail,
    sendOrderCancelledEmail
} from '../utils/emailService.js';

// --- Create Order (from Cart) ---
export const createOrder = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user._id;
        // Refactor: Expect shippingAddressId instead of full object
        const { shippingAddressId, paymentMethod, paymentResult } = req.body;

        // 1. Fetch User and Cart
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const cart: any = await Cart.findOne({ user: userId }).populate('items.product');

        if (!cart || cart.items.length === 0) {
            return res.status(400).json({ message: "Cart is empty" });
        }

        // 2. Validate and Get Address from Profile
        if (!shippingAddressId) {
            return res.status(400).json({ message: "Shipping Address ID is required" });
        }

        const selectedAddress = user.addresses.find((addr: any) => addr._id.toString() === shippingAddressId);

        if (!selectedAddress) {
            return res.status(400).json({ message: "Address not found in your profile" });
        }

        // Map to Order Schema format
        const shippingAddress = {
            address: selectedAddress.addressLine1 + (selectedAddress.addressLine2 ? ', ' + selectedAddress.addressLine2 : ''),
            city: selectedAddress.city,
            postalCode: selectedAddress.postalCode || '',
            country: selectedAddress.country,
            // Assuming phone might be in address or fallback to user phone
            // The Order model doesn't explicitly mandate a phone inside shippingAddress object structure 
            // defined in previous steps, but let's check the interface if needed. 
            // Looking at previous Order.ts view: shippingAddress has { address, city, postalCode, country }.
            // So we map those.
        };

        // 3. Calculate Total & Prepare Order Products
        // Refactor: Use Cart's calculated total and persist coupon info
        const orderProducts = cart.items.map((item: any) => {
            const price = item.product.price || 0;
            const qty = item.qty || item.quantity || 1; // Handle both 'qty' and 'quantity' just in case
            return {
                product: item.product._id,
                quantity: qty,
                price: price
            };
        });

        const calculatedSubtotal = cart.items.reduce((acc: number, item: any) => {
            return acc + (item.product.price || 0) * (item.qty || item.quantity || 1);
        }, 0);

        const subtotal = cart.subtotal || calculatedSubtotal; // Fallback to calculated if not set
        const discountAmount = cart.coupon ? cart.coupon.discountAmount : 0;
        const couponCode = cart.coupon ? cart.coupon.code : null;
        const finalTotalAmount = cart.totalPrice; // Trust the cart's calculation logic

        // 4. Payment Logic Branching
        let isPaid = false;
        let paidAt: Date | undefined;
        let finalPaymentResult;
        let finalPaymentDetails;
        let finalPaymentStatus: 'Pending' | 'Completed' | 'Failed' = 'Pending';

        if (paymentMethod === 'COD') {
            isPaid = false;
            finalPaymentResult = { id: 'COD', status: 'Pending', update_time: String(Date.now()), email_address: '' };
            finalPaymentDetails = { transactionId: 'COD', method: 'COD', status: 'Pending' };
            finalPaymentStatus = 'Pending';
        } else if (['Razorpay', 'GooglePay', 'UPI', 'NetBanking', 'Card'].includes(paymentMethod)) {
            if (!paymentResult || !paymentResult.id) {
                return res.status(400).json({ message: `Payment Result (Transaction ID) is missing for ${paymentMethod} order` });
            }
            isPaid = true;
            paidAt = new Date();

            finalPaymentResult = {
                id: paymentResult.id,
                status: paymentResult.status || 'Completed',
                email_address: paymentResult.email_address || '',
                update_time: String(Date.now())
            };

            finalPaymentDetails = {
                transactionId: paymentResult.id,
                method: paymentMethod,
                status: finalPaymentResult.status,
                email_address: paymentResult.email_address
            };

            finalPaymentStatus = 'Completed';
        } else {
            return res.status(400).json({ message: "Invalid Payment Method" });
        }

        // 5. Create Order
        const newOrder = new Order({
            user: userId,
            products: orderProducts,
            totalAmount: finalTotalAmount,
            subtotal,
            discountAmount,
            couponCode,
            shippingAddress, // Mapped from user profile
            paymentMethod,
            paymentResult: finalPaymentResult,
            paymentDetails: finalPaymentDetails,
            paymentStatus: finalPaymentStatus,
            orderStatus: 'Pending', // NEW: Start as Pending, admin confirms
            isPaid,
            paidAt
        });

        const savedOrder = await newOrder.save();

        // 6. Clear Cart (Fix: Properly reset all fields)
        cart.items = [];
        cart.totalPrice = 0;
        cart.subtotal = 0;
        cart.coupon = null; // Clear applied coupon
        await cart.save();

        // 7. Email will be sent AFTER admin confirms the order (not here)
        // This ensures proper workflow: Pending -> Admin Confirms -> Email Sent

        res.status(201).json({
            message: "Order placed successfully! Your order will be confirmed within 24 hours.",
            order: savedOrder
        });

    } catch (error: any) {
        console.error("Error creating order:", error);
        res.status(500).json({ message: "Server Error", error: error.message });
    }
};

// --- Get My Orders (User) ---
export const getMyOrders = async (req: AuthRequest, res: Response) => {
    try {
        const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
        res.json(orders);
    } catch (error: any) {
        res.status(500).json({ message: "Server Error", error: error.message });
    }
};

// --- Get All Orders (Admin) ---
export const getAllOrders = async (req: Request, res: Response) => {
    try {
        // Populate user details if needed (e.g., name, email)
        const orders = await Order.find()
            .populate('user', 'name email')
            .sort({ createdAt: -1 });

        res.json(orders);
    } catch (error: any) {
        res.status(500).json({ message: "Server Error", error: error.message });
    }
};

// --- Update Order Status (Admin) ---
export const updateOrderStatus = async (req: Request, res: Response) => {
    try {
        const { orderId } = req.params;
        const { status } = req.body; // Expecting: 'Shipped', 'Delivered', etc.

        const order = await Order.findById(orderId);

        if (!order) {
            return res.status(404).json({ message: "Order not found" });
        }

        const allowedStatuses = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({ message: "Invalid status" });
        }

        order.orderStatus = status;

        // If delivering, maybe update payment status too if needed, or update deliveredAt
        if (status === 'Delivered') {
            order.paymentStatus = 'Completed'; // Assuming COD or confirming payment on delivery
            if (!order.isPaid) {
                order.isPaid = true;
                order.paidAt = new Date();
            }
        }

        await order.save();

        // Send Email Notification
        const user = await User.findById(order.user);
        if (user) {
            if (status === 'Shipped') {
                sendOrderShippedEmail(user, order).catch(err => console.error(err));
            } else if (status === 'Delivered') {
                sendOrderDeliveredEmail(user, order).catch(err => console.error(err));
            } else if (status === 'Cancelled') {
                sendOrderCancelledEmail(user, order).catch(err => console.error(err));
            }
        }

        res.json({ message: "Order status updated", order });

    } catch (error: any) {
        res.status(500).json({ message: "Server Error", error: error.message });
    }
};

// --- Track Order (User) ---
export const trackOrder = async (req: AuthRequest, res: Response) => {
    try {
        const order = await Order.findById(req.params.id)
            .populate('products.product', 'name image brand')
            .select('orderStatus trackingId estimatedDelivery shippingAddress paymentMethod paymentStatus createdAt confirmedAt');

        if (!order) {
            return res.status(404).json({ message: "Order not found" });
        }

        // Check if user owns this order
        if (order.user && order.user.toString() !== req.user._id.toString() && !req.user.isAdmin) {
            return res.status(401).json({ message: "Not authorized to track this order" });
        }

        const trackingInfo = {
            orderId: order._id,
            orderStatus: order.orderStatus,
            trackingId: order.trackingId || null,
            estimatedDelivery: order.estimatedDelivery || null,
            paymentStatus: order.paymentStatus,
            paymentMethod: order.paymentMethod,
            shippingAddress: order.shippingAddress,
            placedAt: order.createdAt,
            confirmedAt: order.confirmedAt || null,
            statusTimeline: [
                { status: 'Pending', message: 'Order placed, awaiting confirmation' },
                { status: 'Processing', message: 'Order confirmed, preparing for shipment' },
                { status: 'Shipped', message: 'Order shipped, on the way' },
                { status: 'Delivered', message: 'Order delivered successfully' }
            ]
        };

        res.json(trackingInfo);
    } catch (error: any) {
        res.status(500).json({ message: "Server Error", error: error.message });
    }
};

// --- Get Order By ID (Secure) ---
export const getOrderById = async (req: AuthRequest, res: Response) => {
    try {
        const order = await Order.findById(req.params.id).populate('user', 'name email');

        if (order) {
            // Check authorization: Owner or Admin
            if (
                order.user._id.toString() === req.user._id.toString() ||
                req.user.isAdmin
            ) {
                res.json(order);
            } else {
                res.status(401).json({ message: "Not authorized to view this order" });
            }
        } else {
            res.status(404).json({ message: "Order not found" });
        }
    } catch (error: any) {
        res.status(500).json({ message: "Server Error", error: error.message });
    }
};

// --- Bulk Update Order Status (Admin) ---
export const bulkUpdateOrderStatus = async (req: Request, res: Response) => {
    try {
        const { orderIds, status } = req.body;

        // Validate inputs
        if (!orderIds || !Array.isArray(orderIds) || orderIds.length === 0) {
            return res.status(400).json({ message: "Order IDs array is required" });
        }

        const allowedStatuses = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
        if (!status || !allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: "Invalid status",
                allowedStatuses
            });
        }

        // Find all orders that exist
        const orders = await Order.find({ _id: { $in: orderIds } }).populate('user', 'name email');

        if (orders.length === 0) {
            return res.status(404).json({ message: "No orders found with provided IDs" });
        }

        const results = {
            requested: orderIds.length,
            updated: 0,
            failed: 0,
            notFound: orderIds.length - orders.length,
            details: [] as any[]
        };

        // Update each order and send emails
        for (const order of orders) {
            try {
                const previousStatus = order.orderStatus;
                order.orderStatus = status;

                // Handle special cases
                if (status === 'Processing' && !order.confirmedAt) {
                    order.confirmedAt = new Date();
                }

                if (status === 'Delivered') {
                    order.paymentStatus = 'Completed';
                    if (!order.isPaid) {
                        order.isPaid = true;
                        order.paidAt = new Date();
                    }
                }

                await order.save();
                results.updated++;

                // Send email notifications (non-blocking)
                const user = order.user as any;
                if (user && user.email) {
                    if (status === 'Processing' && previousStatus === 'Pending') {
                        sendOrderConfirmationEmail(user, order).catch(err => console.error(err));
                    } else if (status === 'Shipped') {
                        sendOrderShippedEmail(user, order).catch(err => console.error(err));
                    } else if (status === 'Delivered') {
                        sendOrderDeliveredEmail(user, order).catch(err => console.error(err));
                    } else if (status === 'Cancelled') {
                        sendOrderCancelledEmail(user, order).catch(err => console.error(err));
                    }
                }

                results.details.push({
                    orderId: order._id,
                    previousStatus,
                    newStatus: status,
                    success: true
                });
            } catch (err: any) {
                results.failed++;
                results.details.push({
                    orderId: order._id,
                    success: false,
                    error: err.message
                });
            }
        }

        res.json({
            message: "Bulk status update completed",
            summary: {
                requested: results.requested,
                updated: results.updated,
                failed: results.failed,
                notFound: results.notFound
            },
            details: results.details
        });

    } catch (error: any) {
        console.error("Error in bulk status update:", error);
        res.status(500).json({ message: "Server Error", error: error.message });
    }
};

// --- Bulk Cancel Orders (Admin) - Fast Cancel Shortcut ---
export const bulkCancelOrders = async (req: Request, res: Response) => {
    try {
        const { orderIds } = req.body;

        // Validate inputs
        if (!orderIds || !Array.isArray(orderIds) || orderIds.length === 0) {
            return res.status(400).json({ message: "Order IDs array is required" });
        }

        // Find all orders that exist and are not already cancelled/delivered
        const orders = await Order.find({
            _id: { $in: orderIds },
            orderStatus: { $nin: ['Cancelled', 'Delivered'] }
        }).populate('user', 'name email');

        if (orders.length === 0) {
            return res.status(400).json({
                message: "No cancellable orders found. Orders may already be cancelled or delivered."
            });
        }

        const results = {
            requested: orderIds.length,
            cancelled: 0,
            skipped: orderIds.length - orders.length,
            failed: 0,
            details: [] as any[]
        };

        // Cancel each order and send emails
        for (const order of orders) {
            try {
                const previousStatus = order.orderStatus;
                order.orderStatus = 'Cancelled';
                await order.save();
                results.cancelled++;

                // Send cancellation email (non-blocking)
                const user = order.user as any;
                if (user && user.email) {
                    sendOrderCancelledEmail(user, order).catch(err => console.error(err));
                }

                results.details.push({
                    orderId: order._id,
                    previousStatus,
                    success: true
                });
            } catch (err: any) {
                results.failed++;
                results.details.push({
                    orderId: order._id,
                    success: false,
                    error: err.message
                });
            }
        }

        res.json({
            message: "Bulk cancellation completed",
            summary: {
                requested: results.requested,
                cancelled: results.cancelled,
                skipped: results.skipped,
                failed: results.failed
            },
            details: results.details
        });

    } catch (error: any) {
        console.error("Error in bulk cancel:", error);
        res.status(500).json({ message: "Server Error", error: error.message });
    }
};
