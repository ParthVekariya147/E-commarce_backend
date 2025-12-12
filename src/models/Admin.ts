import mongoose, { Schema, Document } from 'mongoose';

export interface IAdmin extends Document {
  name: string;
  email: string;
  password: string;
  role: string;
  // Admin ને ફોન નંબર કે એડ્રેસ ની જરૂર નથી હોતી, એટલે એ ફિલ્ડ્સ અહીં નથી.
}

const AdminSchema: Schema = new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, default: 'admin' },
}, { timestamps: true });

export default mongoose.model<IAdmin>('Admin', AdminSchema);