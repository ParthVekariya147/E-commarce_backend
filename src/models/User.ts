// src/models/User.ts
import mongoose, { Schema, Document } from 'mongoose';
import bcrypt from 'bcryptjs';

export interface IAddress {
  _id?: mongoose.Types.ObjectId;
  label?: string; // e.g., "Home", "Office"
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state?: string;
  country: string;
  postalCode?: string;
  phone?: string;
  isDefault?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IUser extends Document {
  name: string;
  email: string;
  password: string;
  phone: string;
  role: string;
  isBlocked: boolean; // <-- NEW
  addresses: IAddress[]; // <-- NEW
  resetPasswordToken?: string | undefined;
  resetPasswordExpires?: Date | undefined;
  resetPasswordOtp?: string | undefined;
  resetPasswordOtpExpires?: Date | undefined;
  passwordChangedAt?: Date | undefined;
  matchPassword?: (enteredPassword: string) => Promise<boolean>;
}

const AddressSchema: Schema = new Schema(
  {
    label: { type: String }, // "Home", "Office"
    addressLine1: { type: String, required: true },
    addressLine2: { type: String },
    city: { type: String, required: true },
    state: { type: String },
    country: { type: String, required: true },
    postalCode: { type: String },
    phone: { type: String },
    isDefault: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const UserSchema: Schema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true },
    phone: { type: String, required: true, unique: true },
    role: { type: String, default: 'user' },
    isBlocked: { type: Boolean, default: false },

    // addresses array
    addresses: {
      type: [AddressSchema],
      default: [],
    },

    // Password reset fields:
    resetPasswordToken: { type: String },
    resetPasswordExpires: { type: Date },
    resetPasswordOtp: { type: String },
    resetPasswordOtpExpires: { type: Date },
    passwordChangedAt: { type: Date },
  },
  { timestamps: true }
);

// Optional helper: compare password
UserSchema.methods.matchPassword = async function (enteredPassword: string) {
  return await bcrypt.compare(enteredPassword, this.password);
};

export default mongoose.model<IUser>('User', UserSchema);
