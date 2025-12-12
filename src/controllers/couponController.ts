// src/controllers/couponController.ts
import { type Request, type Response } from 'express';
import Coupon from '../models/Coupon.js';
import type { AuthRequest } from '../middleware/authMiddleware.js';

/**
 * Admin: create coupon
 * POST /api/coupons
 * body: { code, type: 'percent'|'fixed', amount, minPurchase?, expiresAt?, usageLimit? }
 */
export const createCoupon = async (req: AuthRequest, res: Response) => {
    try {
        // admin middleware already ensures req.user.isAdmin
        const { code, type, amount, minPurchase, expiresAt, usageLimit } = req.body;

        if (!code || !type || !amount) {
            return res.status(400).json({ message: 'code, type and amount are required' });
        }

        const existing = await Coupon.findOne({ code: code.toUpperCase().trim() });
        if (existing) return res.status(400).json({ message: 'Coupon code already exists' });

        const coupon = new Coupon({
            code: code.toUpperCase().trim(),
            type,
            amount,
            minPurchase: minPurchase || 0,
            expiresAt: expiresAt ? new Date(expiresAt) : undefined,
            usageLimit,
            usedCount: 0,
            active: true,
        });

        await coupon.save();
        return res.status(201).json({ message: 'Coupon created', coupon });
    } catch (err: any) {
        console.error('CREATE COUPON ERR:', err);
        return res.status(500).json({ message: 'Server Error', error: err.message });
    }
};

/**
 * Admin: delete coupon
 * DELETE /api/coupons/:id
 */
export const deleteCoupon = async (req: AuthRequest, res: Response) => {
    try {
        const id = req.params.id;
        const coupon = await Coupon.findById(id);
        if (!coupon) return res.status(404).json({ message: 'Coupon not found' });

        await Coupon.deleteOne({ _id: id });
        return res.status(200).json({ message: 'Coupon deleted' });
    } catch (err: any) {
        console.error('DELETE COUPON ERR:', err);
        return res.status(500).json({ message: 'Server Error', error: err.message });
    }
};

/**
 * Admin: list coupons
 * GET /api/coupons  (optional ?active=true)
 */
export const listCoupons = async (req: AuthRequest, res: Response) => {
    try {
        const filter: any = {};
        if (req.query.active !== undefined) filter.active = req.query.active === 'true';
        const coupons = await Coupon.find(filter).sort({ createdAt: -1 });
        return res.status(200).json(coupons);
    } catch (err: any) {
        console.error('LIST COUPONS ERR:', err);
        return res.status(500).json({ message: 'Server Error', error: err.message });
    }
};

/**
 * Admin: get coupon by id
 * GET /api/coupons/:id
 */
export const getCouponById = async (req: AuthRequest, res: Response) => {
    try {
        const coupon = await Coupon.findById(req.params.id);
        if (!coupon) return res.status(404).json({ message: 'Coupon not found' });
        return res.status(200).json(coupon);
    } catch (err: any) {
        console.error('GET COUPON ERR:', err);
        return res.status(500).json({ message: 'Server Error', error: err.message });
    }
};

/**
 * User: Get all valid/active coupons
 * GET /api/coupons/available
 */
export const getAvailableCoupons = async (req: Request, res: Response) => {
    try {
        const currentDate = new Date();

        // એવા કૂપન શોધો જે:
        // 1. Active હોય
        // 2. Expiry date હજુ બાકી હોય (અથવા expiry date સેટ જ ના હોય)
        // 3. Usage limit પૂરી ના થઈ હોય
        const coupons = await Coupon.find({
            active: true,
            $or: [
                { expiresAt: { $gt: currentDate } }, // Expiry date ભવિષ્યમાં હોય
                { expiresAt: { $exists: false } },   // અથવા Expiry date હોય જ નહિ
                { expiresAt: null }
            ]
        }).select('code type amount minPurchase description expiresAt'); // User ને બધું બતાવવાની જરૂર નથી

        // હજુ એક ફિલ્ટર: જો usageLimit પૂરી થઈ ગઈ હોય તો લિસ્ટમાં ન બતાવો
        const validCoupons = coupons.filter(c => {
            if ((c as any).usageLimit && (c as any).usedCount >= (c as any).usageLimit) {
                return false;
            }
            return true;
        });

        return res.status(200).json(validCoupons);
    } catch (err: any) {
        console.error('GET AVAILABLE COUPONS ERR:', err);
        return res.status(500).json({ message: 'Server Error', error: err.message });
    }
};
