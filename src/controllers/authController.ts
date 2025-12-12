// src/controllers/authController.ts
import { type Request, type Response } from "express";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import { sendPasswordResetEmail } from "../utils/emailService.js";
import dotenv from "dotenv";
dotenv.config();

const generateOTP = (): string => {
  return Math.floor(100000 + Math.random() * 900000).toString(); // 6 digits
};

const appName = process.env.APP_NAME || "";
const supportEmail = process.env.SUPPORTEMAIL || "";
const frontendUrl = process.env.FRONTEND_URL || "";

export const forgotPassword = async (req: Request, res: Response) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: "Please provide your email." });

    const user = await User.findOne({ email: email.toLowerCase() });

    // Always return generic message to avoid enumeration
    if (!user) {
      return res.status(200).json({
        message: "If an account exists for that email, a reset link with OTP has been sent.",
      });
    }

    // create plain token + otp
    const resetToken = crypto.randomBytes(32).toString("hex");
    const otp = generateOTP();

    // hash for storage
    const hashedToken = crypto.createHash("sha256").update(resetToken).digest("hex");
    const hashedOTP = crypto.createHash("sha256").update(otp).digest("hex");

    // expiry 5 minutes
    const expires = new Date(Date.now() + 5 * 60 * 1000);

    // save to user (hashed values)
    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpires = expires;
    user.resetPasswordOtp = hashedOTP;
    user.resetPasswordOtpExpires = expires;
    await user.save();

    // build reset url (frontend)
    const resetUrl = `${frontendUrl}/reset-password/${resetToken}`;

    // HTML email template
    const html = `
<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color:#f4f6f8;padding:24px 0;">
  <tr>
    <td align="center">
      <table width="600" cellpadding="0" cellspacing="0" role="presentation" style="background:#ffffff;border-radius:8px;overflow:hidden;font-family:Arial,Helvetica,sans-serif;color:#333;">
        <tr>
          <td style="padding:18px 24px;background:linear-gradient(90deg,#2b8cff,#1b6fe8);color:#fff;">
            <h1 style="margin:0;font-size:20px;font-weight:600;">${appName}</h1>
          </td>
        </tr>
        <tr>
          <td style="padding:24px;">
            <p style="margin:0 0 12px;font-size:16px;">Hi <strong style="color:#0b3b66;">${user.name || "there"}</strong>,</p>
            <p style="margin:0 0 18px;font-size:14px;line-height:1.5;color:#555;">
              You requested a password reset. For safety, this link and the OTP expire in <strong>5 minutes</strong>.
            </p>
            <p style="margin:0 0 20px;">
              <a href="${resetUrl}" style="display:inline-block;padding:12px 18px;background:#1b6fe8;color:#ffffff;text-decoration:none;border-radius:6px;font-weight:600;">
                Reset your password
              </a>
            </p>
            <p style="margin:0 0 18px;font-size:12px;color:#888;word-break:break-all;">
              If the button doesn't work, copy and paste this link into your browser:<br />
              <a href="${resetUrl}" style="color:#1b6fe8;">${resetUrl}</a>
            </p>
            <table cellpadding="0" cellspacing="0" role="presentation" style="width:100%;margin:18px 0;">
              <tr>
                <td style="background:#f7fbff;border:1px dashed #dbeeff;padding:16px;border-radius:6px;text-align:center;">
                  <div style="font-size:13px;color:#777;margin-bottom:8px;">Your One-Time Code (OTP)</div>
                  <div style="display:inline-block;background:#ffffff;border-radius:6px;padding:10px 18px;font-size:20px;font-weight:700;color:#0b3b66;letter-spacing:2px;border:1px solid #e6eefc;">
                    ${otp}
                  </div>
                </td>
              </tr>
            </table>
            <p style="margin:0 0 8px;font-size:13px;color:#666;">
              If you did not request this, please ignore this email or contact our support.
            </p>
            <p style="margin:16px 0 0;font-size:13px;color:#999;">
              This link and code will expire in 5 minutes for your security.
            </p>
          </td>
        </tr>
        <tr>
          <td style="padding:16px 24px;background:#fafafa;border-top:1px solid #efefef;font-size:13px;color:#666;">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
              <div style="font-size:13px;">
                Need help? 
                <a href="mailto:${supportEmail}" style="color:#1b6fe8;text-decoration:none;font-weight:600;">Contact support</a>
              </div>
              <div style="font-size:12px;color:#999;">© ${new Date().getFullYear()} ${appName}. All rights reserved.</div>
            </div>
          </td>
        </tr>
      </table>
      <div style="font-family:Arial,Helvetica,sans-serif;font-size:11px;color:#999;margin-top:10px;max-width:600px;text-align:center;">
        <p style="margin:6px 0;">You received this email because a password reset was requested for your account.</p>
      </div>
    </td>
  </tr>
</table>
`;

    // Attempt to send email; swallow send errors but do not reveal to client
    // Attempt to send email
    try {
      // Email service handles HTML template
      await sendPasswordResetEmail(user.email, resetUrl);
    } catch (sendErr: any) {
      console.error("Error sending reset email:", sendErr?.message ?? sendErr);
    }

    return res.status(200).json({
      message: "If an account exists for that email, a reset link with OTP has been sent.",
    });
  } catch (error: any) {
    console.error("FORGOT PASSWORD ERROR:", error);
    return res.status(500).json({ message: "Unable to process request. Try again later." });
  }
};

export const resetPassword = async (req: Request, res: Response) => {
  try {
    const rawToken = (req.params.token || "").toString().trim();
    const rawOtp = (req.body.otp || "").toString().trim();
    const { newPassword } = req.body;

    if (!rawToken) return res.status(400).json({ message: "Token missing." });
    if (!rawOtp) return res.status(400).json({ message: "Please provide the OTP sent to your email." });
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ message: "Please provide a new password (min 6 characters)." });
    }

    const hashedToken = crypto.createHash("sha256").update(rawToken).digest("hex");
    const hashedOTP = crypto.createHash("sha256").update(rawOtp).digest("hex");

    // Find user where both token and otp match and both not expired
    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: new Date() },
      resetPasswordOtp: hashedOTP,
      resetPasswordOtpExpires: { $gt: new Date() },
    });

    if (!user) {
      return res.status(400).json({ message: "Token or OTP is invalid or has expired." });
    }

    // update password
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);

    // clear reset fields and set passwordChangedAt
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    user.resetPasswordOtp = undefined;
    user.resetPasswordOtpExpires = undefined;
    user.passwordChangedAt = new Date();

    await user.save();

    return res.status(200).json({ message: "Password reset successful. You can now log in." });
  } catch (error: any) {
    console.error("RESET PASSWORD ERROR:", error);
    return res.status(500).json({ message: "Unable to reset password. Try again later." });
  }
};
