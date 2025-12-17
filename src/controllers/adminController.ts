import { type Request, type Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import Admin from '../models/Admin.js';
import Order from '../models/Order.js';
import User from '../models/User.js';
import Product from '../models/Product.js';
import StockLog from '../models/StockLog.js';
import type { AuthRequest } from '../middleware/authMiddleware.js';
import {
  sendOrderShippedEmail,
  sendOrderDeliveredEmail,
  sendOrderCancelledEmail
} from '../utils/emailService.js';

// --- Admin Register ---
export const registerAdmin = async (req: Request, res: Response) => {
  try {
    const { name, email, password, adminSecret } = req.body;

    // 1. Secret Key Check
    if (adminSecret !== process.env.ADMIN_SECRET) {
      return res.status(403).json({ message: "Invalid Secret Key" });
    }

    // 2. Check if Admin exists in ADMIN table
    const existingAdmin = await Admin.findOne({ email });
    if (existingAdmin) {
      return res.status(400).json({ message: "Admin already exists" });
    }

    // 3. Hash Password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // 4. Save to ADMIN table
    const newAdmin = new Admin({
      name,
      email,
      password: hashedPassword
    });

    await newAdmin.save();

    res.status(201).json({ message: "Admin registered successfully" });

  } catch (error: any) {
    console.error("Error in Admin Register:", error);
    res.status(500).json({
      message: "Server Error",
      error: error.message || error
    });
  }
};

// --- Admin Login ---
export const loginAdmin = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    // 1. Find in ADMIN table
    const admin = await Admin.findOne({ email });
    if (!admin) return res.status(404).json({ message: "Admin not found" });

    // 2. Check Password
    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) return res.status(400).json({ message: "Invalid Password" });

    // 3. Generate Token (Role: 'admin')
    const token = jwt.sign(
      { id: admin._id, role: 'admin' },
      process.env.JWT_SECRET as string,
      { expiresIn: '1h' }
    );

    res.json({
      message: "Admin Login Successful",
      token,
      admin: { id: admin._id, name: admin.name, email: admin.email }
    });

  } catch (error) {
    res.status(500).json({ message: "Server Error", error });
  }
};

export const getAdminProfile = async (req: AuthRequest, res: Response) => {
  try {
    const admin = req.user;

    if (admin) {
      res.json({
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: 'admin',
        phone: admin.phone
      });
    } else {
      res.status(404).json({ message: "Admin not found" });
    }
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

export const updateAdminProfile = async (req: AuthRequest, res: Response) => {
  try {
    const admin = await Admin.findById(req.user._id);

    // --- Admin Not Found ---
    if (!admin) {
      return res.status(404).json({
        message: "Admin account not found."
      });
    }

    const { name, currentPassword, newPassword } = req.body;
    let isUpdated = false;

    if (newPassword) {

      // A. Current password required
      if (!currentPassword) {
        return res.status(400).json({
          message: "Please enter your current password to set a new password."
        });
      }

      // B. New password should not match old one
      if (currentPassword === newPassword) {
        return res.status(400).json({
          message: "New password cannot be the same as your current password."
        });
      }

      // C. Validate old password
      const isMatch = await bcrypt.compare(currentPassword, admin.password);
      if (!isMatch) {
        return res.status(400).json({
          message: "The current password you entered is incorrect."
        });
      }

      // D. Hash and store new password
      const salt = await bcrypt.genSalt(10);
      admin.password = await bcrypt.hash(newPassword, salt);
      isUpdated = true;
    }

    if (name && name !== admin.name) {
      admin.name = name;
      isUpdated = true;
    }

    if (isUpdated) {
      const updatedAdmin = await admin.save();

      return res.status(200).json({
        id: updatedAdmin._id,
        name: updatedAdmin.name,
        email: updatedAdmin.email,
        role: "admin",
        message: "Admin profile updated successfully."
      });
    }

    // If nothing updated
    return res.status(200).json({
      message: "No changes detected. Your profile is already up to date."
    });

  } catch (error: any) {
    return res.status(500).json({
      message: "An unexpected server error occurred. Please try again later.",
      error: error.message
    });
  }
};

// --- Dashboard Stats ---
export const getDashboardStats = async (req: Request, res: Response) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalProducts = await Product.countDocuments();
    const totalOrders = await Order.countDocuments();

    // Revenue: Sum of totalAmount for all 'Completed' orders
    const revenueAgg = await Order.aggregate([
      { $match: { paymentStatus: 'Completed' } },
      { $group: { _id: null, totalRevenue: { $sum: "$totalAmount" } } }
    ]);
    const totalRevenue = revenueAgg.length > 0 ? revenueAgg[0].totalRevenue : 0;

    res.json({
      totalUsers,
      totalOrders,
      totalProducts,
      totalRevenue
    });
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// --- Recent Orders ---
export const getRecentOrders = async (req: Request, res: Response) => {
  try {
    const recentOrders = await Order.find()
      .populate('user', 'name') // Fetch user's name
      .select('user totalAmount orderStatus createdAt')
      .sort({ createdAt: -1 })
      .limit(5);

    // Transform to match requirement: User name, Total Price, Status
    const formattedOrders = recentOrders.map((order: any) => ({
      _id: order._id,
      userName: order.user ? order.user.name : "Unknown User",
      totalPrice: order.totalAmount,
      status: order.orderStatus,
      createdAt: order.createdAt
    }));

    res.json(formattedOrders);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// --- Sales Graph (Aggregation) ---
export const getSalesChart = async (req: Request, res: Response) => {
  try {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const salesData = await Order.aggregate([
      {
        $match: {
          createdAt: { $gte: sevenDaysAgo },
          paymentStatus: 'Completed' // Only count paid orders
        }
      },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          dailySales: { $sum: "$totalAmount" },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } } // Sort by date ascending
    ]);

    res.json(salesData);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// --- Low Stock Warning ---
export const getLowStockProducts = async (req: Request, res: Response) => {
  try {
    const lowStockProducts = await Product.find({ countInStock: { $lt: 10 } })
      .select('name countInStock price image');

    res.json(lowStockProducts);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// === 🚀 ADVANCED ADMIN FEATURES 🚀 ===

// 1. Cancel Order with Restock
export const cancelOrderByAdmin = async (req: Request, res: Response) => {
  try {
    const { orderId } = req.params;
    const order = await Order.findById(orderId);

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    if (order.orderStatus === 'Cancelled') {
      return res.status(400).json({ message: "Order is already cancelled" });
    }

    // A. Update Status
    order.orderStatus = 'Cancelled';
    await order.save();

    // B. Email Notification
    const user = await User.findById(order.user);
    if (user) {
      sendOrderCancelledEmail(user, order);
    }

    // C. Restock Products with Atomic Update & Logging
    for (const item of order.products) {
      // Get current stock before update for logging
      const productBefore = await Product.findById(item.product);
      if (!productBefore) continue;

      const previousStock = productBefore.countInStock;

      // Atomic restock
      const updatedProduct = await Product.findByIdAndUpdate(
        item.product,
        { $inc: { countInStock: item.quantity } },
        { new: true }
      );

      if (updatedProduct) {
        // Log the stock change
        await StockLog.create({
          product: item.product,
          order: order._id,
          changeType: 'RESTOCK',
          quantity: item.quantity,
          previousStock: previousStock,
          newStock: updatedProduct.countInStock,
          reason: `Order cancelled by admin: ${order._id}`
        });
      }
    }

    res.json({ message: "Order cancelled and products restocked successfully" });

  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// 2. Advanced Order Filtering
export const getAllOrdersAdvanced = async (req: Request, res: Response) => {
  try {
    const { status, date, payment } = req.query;

    // Build Query Object
    let query: any = {};

    // Status Filter
    if (status) {
      query.orderStatus = status;
    }

    // Payment Status Filter
    if (payment) {
      query.paymentStatus = payment;
    }

    // Date Filter (Today)
    if (date === 'today') {
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);

      const endOfDay = new Date();
      endOfDay.setHours(23, 59, 59, 999);

      query.createdAt = { $gte: startOfDay, $lt: endOfDay };
    }

    const orders = await Order.find(query)
      .populate('user', 'name email')
      .populate('products.product', 'name price image brand category')
      .sort({ createdAt: -1 });

    res.json(orders);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// 3. User Details (Customer 360)
export const getUserProfileByAdmin = async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    // A. Get User Info
    const user = await User.findById(userId).select('-password');
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // B. Get Last 5 Orders
    const lastOrders = await Order.find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(5);

    // C. Calculate Total Amount Spent (Completed Orders Only)
    const aggregationResult = await Order.aggregate([
      { $match: { user: user._id, paymentStatus: 'Completed' } },
      { $group: { _id: null, totalSpent: { $sum: '$totalAmount' } } }
    ]);

    const totalSpent = aggregationResult.length > 0 ? aggregationResult[0].totalSpent : 0;

    res.json({
      user,
      totalSpent,
      lastFiveOrders: lastOrders
    });

  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// 4. Block/Unblock User
export const toggleUserBlockStatus = async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Toggle status
    user.isBlocked = !user.isBlocked;
    await user.save();

    res.json({
      message: `User ${user.isBlocked ? 'Blocked' : 'Unblocked'} successfully`,
      isBlocked: user.isBlocked
    });

  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// 5. Export Sales Report (CSV)
export const exportSalesStats = async (req: Request, res: Response) => {
  try {
    const orders = await Order.find()
      .populate('user', 'name')
      .sort({ createdAt: -1 });

    // Simple CSV generation
    const fields = ['OrderID', 'Date', 'UserName', 'TotalAmount', 'Status'];
    let csv = fields.join(',') + '\n';

    orders.forEach((order: any) => {
      const date = new Date(order.createdAt).toISOString().split('T')[0];
      const userName = order.user ? order.user.name : 'Unknown';
      const row = [
        order._id,
        date,
        `"${userName}"`, // Quote name to handle commas
        order.totalAmount,
        order.orderStatus
      ];
      csv += row.join(',') + '\n';
    });

    // Set Headers for Download
    res.header('Content-Type', 'text/csv');
    res.attachment('sales-report.csv');
    res.send(csv);

  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// 6. Confirm Order (Admin) - Generates Invoice & Sends Email
export const confirmOrder = async (req: Request, res: Response) => {
  try {
    const { orderId } = req.params;
    const order = await Order.findById(orderId).populate('products.product');

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    if (order.orderStatus !== 'Pending') {
      return res.status(400).json({
        message: `Order is already ${order.orderStatus}. Can only confirm Pending orders.`
      });
    }

    // Update status to Processing
    order.orderStatus = 'Processing';
    order.confirmedAt = new Date();
    await order.save();

    // Get user for email
    const user = await User.findById(order.user);
    if (user) {
      // Import and send confirmation email with invoice
      const { sendOrderConfirmationEmail } = await import('../utils/emailService.js');
      sendOrderConfirmationEmail(user, order).catch(err => console.error("Email error:", err));
    }

    res.json({
      message: "Order confirmed successfully! Confirmation email with invoice sent to customer.",
      order
    });

  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// 7. Get Order By ID (Admin)
export const getOrderByIdAdmin = async (req: Request, res: Response) => {
  try {
    const order = await Order.findById(req.params.orderId)
      .populate('user', 'name email phone')
      .populate('products.product', 'name image brand category price');

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    res.json(order);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// 8. Get Invoice PDF (Admin)
export const getInvoice = async (req: Request, res: Response) => {
  try {
    const { orderId } = req.params;
    const order = await Order.findById(orderId).populate('products.product');

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    if (order.orderStatus === 'Pending') {
      return res.status(400).json({
        message: "Invoice can only be generated for confirmed orders"
      });
    }

    const user = await User.findById(order.user);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Generate PDF
    const { generateInvoicePDF } = await import('../utils/invoiceGenerator.js');
    const pdfBuffer = await generateInvoicePDF(order, user);

    // Set headers for PDF download
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=Invoice_${orderId}.pdf`);
    res.send(pdfBuffer);

  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// 9. View Invoice Data (Admin) - Returns JSON for preview
export const viewInvoice = async (req: Request, res: Response) => {
  try {
    const { orderId } = req.params;
    const order = await Order.findById(orderId)
      .populate('user', 'name email phone')
      .populate('products.product', 'name image brand category price');

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    if (order.orderStatus === 'Pending') {
      return res.status(400).json({
        message: "Invoice can only be viewed for confirmed orders"
      });
    }

    const user = order.user as any;
    const orderData = order as any;

    // Format invoice data for admin preview
    const invoiceData = {
      invoiceNumber: `INV-${orderData._id.toString().slice(-8).toUpperCase()}`,
      orderDetails: {
        orderId: order._id,
        orderDate: order.createdAt,
        confirmedAt: order.confirmedAt,
        orderStatus: order.orderStatus,
        paymentStatus: order.paymentStatus,
        paymentMethod: order.paymentMethod,
      },
      customer: {
        name: user?.name || 'N/A',
        email: user?.email || 'N/A',
        phone: user?.phone || 'N/A',
      },
      shippingAddress: order.shippingAddress,
      products: order.products.map((item: any) => ({
        productId: item.product?._id || item.product,
        name: item.product?.name || 'Product',
        brand: item.product?.brand || '',
        category: item.product?.category || '',
        image: item.product?.image || '',
        unitPrice: item.price,
        quantity: item.quantity,
        lineTotal: item.price * item.quantity,
      })),
      pricing: {
        subtotal: order.subtotal || order.totalAmount,
        discountAmount: order.discountAmount || 0,
        couponCode: order.couponCode || null,
        shipping: 0, // Free shipping
        grandTotal: order.totalAmount,
      },
      payment: {
        method: order.paymentMethod,
        status: order.paymentStatus,
        transactionId: order.paymentDetails?.transactionId || null,
        paidAt: order.paidAt || null,
      },
      tracking: {
        trackingId: order.trackingId || null,
        estimatedDelivery: order.estimatedDelivery || null,
      }
    };

    res.json({
      message: "Invoice data retrieved successfully",
      invoice: invoiceData
    });

  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// 10. Regenerate Invoice PDF (Admin) - Force regenerate and return PDF
export const regenerateInvoice = async (req: Request, res: Response) => {
  try {
    const { orderId } = req.params;
    const order = await Order.findById(orderId).populate('products.product');

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    if (order.orderStatus === 'Pending') {
      return res.status(400).json({
        message: "Invoice can only be regenerated for confirmed orders"
      });
    }

    const user = await User.findById(order.user);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Force regenerate PDF
    const { generateInvoicePDF } = await import('../utils/invoiceGenerator.js');
    const pdfBuffer = await generateInvoicePDF(order, user);

    console.log(`Invoice regenerated for Order: ${orderId} by Admin at ${new Date().toISOString()}`);

    // Set headers for PDF download
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=Invoice_${orderId}_regenerated.pdf`);
    res.send(pdfBuffer);

  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// 11. Update Order Status with Tracking (Admin)
export const updateOrderStatusAdmin = async (req: Request, res: Response) => {
  try {
    const { orderId } = req.params;
    const { status, trackingId, estimatedDelivery } = req.body;

    const order = await Order.findById(orderId);

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    const allowedStatuses = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
    if (status && !allowedStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }

    // Update fields
    if (status) order.orderStatus = status;
    if (trackingId) order.trackingId = trackingId;
    if (estimatedDelivery) order.estimatedDelivery = new Date(estimatedDelivery);

    // Auto-update payment on delivery for COD
    if (status === 'Delivered' && order.paymentMethod === 'COD') {
      order.paymentStatus = 'Completed';
      if (!order.isPaid) {
        order.isPaid = true;
        order.paidAt = new Date();
      }
    }

    await order.save();

    // Send appropriate email
    const user = await User.findById(order.user);
    if (user && status) {
      if (status === 'Shipped') {
        sendOrderShippedEmail(user, order, trackingId || 'N/A').catch(err => console.error(err));
      } else if (status === 'Delivered') {
        sendOrderDeliveredEmail(user, order).catch(err => console.error(err));
      } else if (status === 'Cancelled') {
        sendOrderCancelledEmail(user, order).catch(err => console.error(err));
      }
    }

    res.json({ message: "Order updated successfully", order });

  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// 12. Get Stock Logs (Admin) - View stock change history
export const getStockLogs = async (req: Request, res: Response) => {
  try {
    const { productId } = req.params;
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const changeType = req.query.changeType as string;

    // Build query
    const query: any = {};

    if (productId && productId !== 'all') {
      query.product = productId;
    }

    if (changeType && ['DEDUCTION', 'RESTOCK', 'ADJUSTMENT'].includes(changeType)) {
      query.changeType = changeType;
    }

    const skip = (page - 1) * limit;

    const [total, logs] = await Promise.all([
      StockLog.countDocuments(query),
      StockLog.find(query)
        .populate('product', 'name image')
        .populate('order', 'orderStatus totalAmount')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
    ]);

    res.json({
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      logs
    });

  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// 13. Resend Invoice Email (Admin) - Resend invoice to customer
export const resendInvoiceEmail = async (req: Request, res: Response) => {
  try {
    const { orderId } = req.params;

    // Fetch order with populated products
    const order = await Order.findById(orderId).populate('products.product');

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    // Only allow resending for confirmed orders
    if (order.orderStatus === 'Pending') {
      return res.status(400).json({
        message: "Invoice can only be sent for confirmed orders. Please confirm the order first."
      });
    }

    // Fetch user details
    const user = await User.findById(order.user);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Generate the invoice PDF (same as original - we generate on demand)
    const { generateInvoicePDF } = await import('../utils/invoiceGenerator.js');
    const pdfBuffer = await generateInvoicePDF(order, user);

    // Import sendMail for email
    const { sendMail } = await import('../utils/emailService.js');

    // Send email with invoice attachment
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2563eb;">Invoice Resent</h2>
        <p>Hi ${user.name},</p>
        <p>As requested, please find your invoice for order <strong>${order._id}</strong> attached to this email.</p>
        
        <div style="background: #f3f4f6; padding: 15px; border-radius: 8px; margin: 20px 0;">
          <p><strong>Order ID:</strong> ${order._id}</p>
          <p><strong>Order Status:</strong> ${order.orderStatus}</p>
          <p><strong>Total Amount:</strong> ₹${order.totalAmount.toLocaleString('en-IN')}</p>
        </div>
        
        <p>If you have any questions, please contact our support team.</p>
        <p>Thank you for shopping with us!</p>
        
        <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;">
        <p style="color: #6b7280; font-size: 12px;">This is an automated message.</p>
      </div>
    `;

    const attachments = [{
      filename: `Invoice_${order._id}.pdf`,
      content: pdfBuffer
    }];

    await sendMail(user.email, `Invoice Resent - Order ${order._id}`, html, attachments);

    // Update invoiceResentAt timestamp
    order.invoiceResentAt = new Date();
    await order.save();

    res.json({
      message: "Invoice email resent successfully",
      sentTo: user.email,
      orderId: order._id,
      invoiceResentAt: order.invoiceResentAt
    });

  } catch (error: any) {
    console.error("Error resending invoice:", error);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};
