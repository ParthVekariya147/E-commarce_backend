import { type Request, type Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import type { AuthRequest } from '../middleware/authMiddleware.js';
import mongoose from 'mongoose';

export const registerUser = async (req: Request, res: Response) => {
  try {
    const { name, email, password, phone } = req.body;

    // Step A: ઈમેલ ચેક કરો
    const existingEmail = await User.findOne({ email });
    if (existingEmail) {
      return res.status(400).json({ message: "Email already exists" });
    }

    // Step B: મોબાઈલ નંબર ચેક કરો (New Logic)
    const existingPhone = await User.findOne({ phone });
    if (existingPhone) {
      return res.status(400).json({ message: "Phone number already exists" });
    }

    // Step C: પાસવર્ડ હેશ કરો અને સેવ કરો
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = new User({
      name,
      email,
      password: hashedPassword,
      phone
    });

    await newUser.save();
    res.status(201).json({ message: "User registered successfully!" });

  } catch (error: any) {
    console.error("Register Error:", error);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

export const loginUser = async (req: Request, res: Response) => {
  try {
    // Frontend હવે 'identifier' મોકલશે (જેમાં Email અથવા Mobile હોઈ શકે)
    // અથવા તમે 'email' ફિલ્ડમાં જ મોબાઈલ નંબર મોકલો તો પણ ચાલે, પણ આપણે 'identifier' રાખીએ તો સ્પષ્ટ રહે.
    const { identifier, password } = req.body;

    // ડેટાબેઝમાં શોધો: ઈમેલ = identifier હોય અથવા ફોન = identifier હોય
    // $or નો ઉપયોગ કરીને બંને ચેક કરીએ છીએ
    const user = await User.findOne({
      $or: [{ email: identifier }, { phone: identifier }]
    });

    if (!user) {
      return res.status(404).json({ message: "User not found (Check Email or Mobile)" });
    }

    // Check if user is blocked
    if (user.isBlocked) {
      return res.status(403).json({ message: "Your account is blocked. Please contact admin." });
    }

    // પાસવર્ડ ચેક કરો
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid Credentials" });
    }

    // ટોકન બનાવો
    const token = jwt.sign(
      { id: user._id, role: 'user' },
      process.env.JWT_SECRET as string,
      { expiresIn: '1d' }
    );

    res.status(200).json({
      message: "Login Successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone
      }
    });

  } catch (error: any) {
    console.error("Login Error:", error);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

export const getUserProfile = async (req: AuthRequest, res: Response) => {
  try {
    // Middleware (protect) એ user શોધીને req.user માં મૂકી દીધો છે
    const user = req.user;

    if (user) {
      res.status(200).json({
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: 'user',
        address: user.addresses || []
      });
    } else {
      res.status(404).json({ message: "User not found" });
    }
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

export const updateUserProfile = async (req: AuthRequest, res: Response) => {
  try {
    const user = await User.findById(req.user._id);

    // --- User Not Found ---
    if (!user) {
      return res.status(404).json({
        message: "User not found. કૃપા કરીને ફરી પ્રયાસ કરો."
      });
    }

    const { name, phone, currentPassword, newPassword } = req.body;
    let isUpdated = false;

    if (newPassword) {

      // A. Current Password Required
      if (!currentPassword) {
        return res.status(400).json({
          message: "To change your password, please enter your current password."
        });
      }

      // B. New Password Same as Old?
      if (currentPassword === newPassword) {
        return res.status(400).json({
          message: "New password cannot be the same as the current password."
        });
      }

      // C. Check current password is correct
      const isMatch = await bcrypt.compare(currentPassword, user.password);
      if (!isMatch) {
        return res.status(400).json({
          message: "Your current password is incorrect."
        });
      }

      // Hash and Update Password
      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(newPassword, salt);
      isUpdated = true;
    }

    if (name && name !== user.name) {
      user.name = name;
      isUpdated = true;
    }

    if (phone && phone !== user.phone) {
      user.phone = phone;
      isUpdated = true;
    }

    if (isUpdated) {
      const updatedUser = await user.save();
      return res.status(200).json({
        id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        phone: updatedUser.phone,
        message: "Your profile has been updated successfully!✅"
      });
    }

    // Nothing Updated
    return res.status(200).json({
      message: "No changes detected. Your profile is already up to date."
    });

  } catch (error: any) {
    return res.status(500).json({
      message: "Something went wrong on the server. Please try again later.",
      error: error.message
    });
  }
};


export const getAllUsers = async (req: Request, res: Response) => {
  try {
    // પાસવર્ડ સિવાય બધો ડેટા લાવો
    const users = await User.find({}).select('-password');
    res.json(users);
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

export const deleteUser = async (req: Request, res: Response) => {
  try {
    const user = await User.findById(req.params.id);

    if (user) {
      await User.deleteOne({ _id: user._id });
      res.json({ message: "User removed successfully" });
    } else {
      res.status(404).json({ message: "User not found" });
    }
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

export const getUserById = async (req: Request, res: Response) => {
  try {
    // URL માં જે ID આવે તેને શોધો (જેમ કે: /api/users/12345)
    // .select('-password') લખવાથી પાસવર્ડ ક્યારેય Admin ને પણ નહીં દેખાય.
    const user = await User.findById(req.params.id).select('-password');

    if (user) {
      res.json(user);
    } else {
      res.status(404).json({ message: "User not found" });
    }
  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

// --- User Address Management ---

export const getUserAddresses = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?._id;
    if (!userId) return res.status(401).json({ message: 'Not authenticated' });

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json(user.addresses || []);

  } catch (error: any) {
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

export const saveUserAddress = async (req: AuthRequest, res: Response) => {
  // Reusing the logic from upsertAddress but simplified for the "Add Address" specific requirement
  // In a real scenario, we could just point the route to upsertAddress
  return upsertAddress(req, res);
};


export const upsertAddress = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?._id;
    if (!userId) return res.status(401).json({ message: 'Not authenticated' });

    const {
      id, // optional - address id for update
      label,
      addressLine1,
      addressLine2,
      city,
      state,
      country,
      postalCode,
      phone,
      isDefault,
    } = req.body as {
      id?: string;
      label?: string;
      addressLine1?: string;
      addressLine2?: string;
      city?: string;
      state?: string;
      country?: string;
      postalCode?: string;
      phone?: string;
      isDefault?: boolean;
    };

    if (!addressLine1 || !city || !country) {
      return res.status(400).json({ message: 'addressLine1, city and country are required' });
    }

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    // If isDefault true, unset other defaults
    if (isDefault) {
      user.addresses.forEach((a: any) => {
        a.isDefault = false;
      });
    }

    if (id) {
      // UPDATE: find address by _id string
      const addr = user.addresses.find((a: any) => a._id?.toString() === id);
      if (!addr) return res.status(404).json({ message: 'Address not found' });

      // assign only provided fields
      if (label !== undefined) addr.label = label;
      if (addressLine1 !== undefined) addr.addressLine1 = addressLine1;
      if (addressLine2 !== undefined) addr.addressLine2 = addressLine2;
      if (city !== undefined) addr.city = city;
      if (state !== undefined) addr.state = state;
      if (country !== undefined) addr.country = country;
      if (postalCode !== undefined) addr.postalCode = postalCode;
      if (phone !== undefined) addr.phone = phone;
      addr.isDefault = !!isDefault;

    } else {
      // ADD: push new address
      user.addresses.push({
        label,
        addressLine1,
        addressLine2,
        city,
        state,
        country,
        postalCode,
        phone,
        isDefault: !!isDefault,
      });
    }

    await user.save();

    return res.status(200).json({
      message: id ? 'Address updated successfully' : 'Address added successfully',
      addresses: user.addresses,
    });
  } catch (error: any) {
    console.error('ADDRESS UPSERT ERROR:', error);
    return res.status(500).json({ message: 'Server Error', error: error.message });
  }
};


export const deleteAddress = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?._id;
    const addressId = req.params.id;

    if (!userId) return res.status(401).json({ message: 'Not authenticated' });
    if (!mongoose.Types.ObjectId.isValid(addressId)) {
      return res.status(400).json({ message: 'Invalid address id' });
    }

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const index = user.addresses.findIndex((a: any) => a._id?.toString() === addressId);
    if (index === -1) return res.status(404).json({ message: 'Address not found' });

    const wasDefault = user.addresses[index].isDefault === true;

    // remove address by index
    user.addresses.splice(index, 1);

    // If removed address was default, and user still has addresses, set first as default
    if (wasDefault && user.addresses.length > 0) {
      user.addresses[0].isDefault = true;
    }

    await user.save();

    return res.status(200).json({ message: 'Address removed', addresses: user.addresses });
  } catch (error: any) {
    console.error('DELETE ADDRESS ERROR:', error);
    return res.status(500).json({ message: 'Server Error', error: error.message });
  }
};