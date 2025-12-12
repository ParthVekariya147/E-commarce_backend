// src/controllers/cartController.ts
import { type Request, type Response } from 'express';
import mongoose from 'mongoose';
import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import type { AuthRequest } from '../middleware/authMiddleware.js';
import Coupon from '../models/Coupon.js';

/**
 * GET /api/cart
 * Return user's cart (create empty if not exists)
 */
export const getCart = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?._id;
        if (!userId) return res.status(401).json({ message: 'Not authenticated' });

        let cart = await Cart.findOne({ user: userId }).populate('items.product', 'name image price');
        if (!cart) {
            cart = new Cart({ user: userId });
            await cart.save();
        }

        return res.status(200).json(cart);
    } catch (err: any) {
        console.error('GET CART ERROR:', err);
        return res.status(500).json({ message: 'Server Error', error: err.message });
    }
};

/**
 * POST /api/cart
 * Add product to cart (or increase qty)
 * body: { productId, qty = 1, options? }
 */
export const addToCart = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?._id;
        if (!userId) return res.status(401).json({ message: 'Not authenticated' });

        const { productId, qty = 1, options } = req.body as { productId: string; qty?: number; options?: any };
        if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
            return res.status(400).json({ message: 'Valid productId is required' });
        }
        const product = await Product.findById(productId);
        if (!product) return res.status(404).json({ message: 'Product not found' });

        let cart = await Cart.findOne({ user: userId });
        if (!cart) {
            cart = new Cart({ user: userId, items: [] });
        }

        // try to find same item (match product + options if provided)
        const matchIndex = cart.items.findIndex((it: any) => {
            if (it.product.toString() !== productId) return false;
            if (!options && !it.options) return true;
            try {
                return JSON.stringify(it.options || {}) === JSON.stringify(options || {});
            } catch {
                return false;
            }
        });

        if (matchIndex > -1) {
            // increase qty
            cart.items[matchIndex].qty = cart.items[matchIndex].qty + Math.max(1, Number(qty));
        } else {
            // push new item; snapshot price and name
            cart.items.push({
                product: product._id,
                qty: Math.max(1, Number(qty)),
                price: product.price,
                name: product.name,
                options: options || undefined,
            } as any);
        }

        // recalc totals
        cart.recalculate();
        await cart.save();

        const populated = await Cart.findById(cart._id).populate('items.product', 'name image price');
        return res.status(200).json(populated);
    } catch (err: any) {
        console.error('ADD TO CART ERROR:', err);
        return res.status(500).json({ message: 'Server Error', error: err.message });
    }
};

/**
 * PUT /api/cart/item/:itemId
 * Update quantity (body: { qty })
 */
export const updateCartItem = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?._id;
        const itemId = req.params.itemId;
        const { qty } = req.body as { qty: number };

        if (!userId) return res.status(401).json({ message: 'Not authenticated' });
        if (!mongoose.Types.ObjectId.isValid(itemId)) return res.status(400).json({ message: 'Invalid itemId' });

        const cart = await Cart.findOne({ user: userId });
        if (!cart) return res.status(404).json({ message: 'Cart not found' });

        const index = cart.items.findIndex((it: any) => it._id?.toString() === itemId);
        if (index === -1) return res.status(404).json({ message: 'Cart item not found' });

        if (!qty || qty <= 0) {
            // remove item
            cart.items.splice(index, 1);
        } else {
            cart.items[index].qty = Math.floor(qty);
        }

        cart.recalculate();
        await cart.save();

        const populated = await Cart.findById(cart._id).populate('items.product', 'name image price');
        return res.status(200).json(populated);
    } catch (err: any) {
        console.error('UPDATE CART ITEM ERROR:', err);
        return res.status(500).json({ message: 'Server Error', error: err.message });
    }
};

/**
 * DELETE /api/cart/item/:itemId
 * Remove single item
 */
export const removeCartItem = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?._id;
        const itemId = req.params.itemId;
        if (!userId) return res.status(401).json({ message: 'Not authenticated' });
        if (!mongoose.Types.ObjectId.isValid(itemId)) return res.status(400).json({ message: 'Invalid itemId' });

        const cart = await Cart.findOne({ user: userId });
        if (!cart) return res.status(404).json({ message: 'Cart not found' });

        const index = cart.items.findIndex((it: any) => it._id?.toString() === itemId);
        if (index === -1) return res.status(404).json({ message: 'Cart item not found' });

        cart.items.splice(index, 1);
        cart.recalculate();
        await cart.save();

        const populated = await Cart.findById(cart._id).populate('items.product', 'name image price');
        return res.status(200).json(populated);
    } catch (err: any) {
        console.error('REMOVE CART ITEM ERROR:', err);
        return res.status(500).json({ message: 'Server Error', error: err.message });
    }
};

/**
 * DELETE /api/cart
 * Clear cart
 */
export const clearCart = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?._id;
        if (!userId) return res.status(401).json({ message: 'Not authenticated' });

        const cart = await Cart.findOne({ user: userId });
        if (!cart) return res.status(200).json({ message: 'Cart already empty' });

        cart.items = [];
        cart.recalculate();
        await cart.save();

        return res.status(200).json({ message: 'Cart cleared', cart });
    } catch (err: any) {
        console.error('CLEAR CART ERROR:', err);
        return res.status(500).json({ message: 'Server Error', error: err.message });
    }
};

/**
 * POST /api/cart/coupon
 * Apply a coupon code
 * body: { code }
 */
export const applyCoupon = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?._id;
        const { code } = req.body;

        if (!code) return res.status(400).json({ message: 'Coupon code is required' });

        // 1. Find the Cart
        const cart = await Cart.findOne({ user: userId });
        if (!cart || cart.items.length === 0) {
            return res.status(400).json({ message: 'Cart is empty' });
        }

        // 2. Find the Coupon
        const coupon = await Coupon.findOne({ code: code.toUpperCase().trim() });
        if (!coupon) {
            return res.status(404).json({ message: 'Invalid coupon code' });
        }

        // 3. Validate Coupon Logic
        if (!coupon.active) {
            return res.status(400).json({ message: 'This coupon is inactive' });
        }
        if (coupon.expiresAt && new Date() > coupon.expiresAt) {
            return res.status(400).json({ message: 'This coupon has expired' });
        }
        // FIX 1: Add || 0 to handle possibly undefined values safely
        if (coupon.usageLimit && (coupon.usedCount || 0) >= coupon.usageLimit) {
            return res.status(400).json({ message: 'Coupon usage limit reached' });
        }

        // 4. Calculate Cart Total (Pre-discount)
        // Ensure totals are fresh before checking minPurchase
        cart.recalculate();

        // FIX 2: Use cart.subtotal for verification check, and handle undefined minPurchase
        if (cart.subtotal < (coupon.minPurchase || 0)) {
            return res.status(400).json({
                message: `Minimum purchase of $${coupon.minPurchase} required for this coupon`
            });
        }

        // 5. Calculate Discount (Use subtotal to calculate percentage)
        let discountAmount = 0;
        if (coupon.type === 'percent') {
            discountAmount = (cart.subtotal * coupon.amount) / 100;
        } else if (coupon.type === 'fixed') {
            discountAmount = coupon.amount;
        }

        // Prevent discount from exceeding total price
        if (discountAmount > cart.subtotal) {
            discountAmount = cart.subtotal;
        }

        // 6. Save to Cart
        // FIX 3: Store structure matches the ICart interface: coupon { code, discountAmount }
        cart.coupon = {
            code: coupon.code,
            discountAmount: Number(discountAmount.toFixed(2))
        };

        // FIX 4: Removed cart.discount and cart.totalAfterDiscount
        // Call recalculate to update totalPrice based on the new coupon data
        cart.recalculate();

        await cart.save();

        return res.status(200).json({
            message: 'Coupon applied',
            cart
        });

    } catch (err: any) {
        console.error('APPLY COUPON ERROR:', err);
        return res.status(500).json({ message: 'Server Error', error: err.message });
    }
};

/**
 * DELETE /api/cart/coupon
 * Remove currently applied coupon
 */
export const removeCoupon = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?._id;
        const cart = await Cart.findOne({ user: userId });

        if (!cart) return res.status(404).json({ message: 'Cart not found' });

        // Reset coupon fields
        // FIX 5: Set coupon to null/undefined instead of resetting specific fields
        cart.coupon = null;

        // Recalculate will reset totalPrice to match subtotal since coupon is null
        cart.recalculate();

        await cart.save();

        return res.status(200).json({ message: 'Coupon removed', cart });
    } catch (err: any) {
        console.error('REMOVE COUPON ERROR:', err);
        return res.status(500).json({ message: 'Server Error', error: err.message });
    }
};