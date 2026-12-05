import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IAdminConfig extends Document {
  key: string;
  name: string;
  email: string;
  passwordHash: string;
  passwordUpdatedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const AdminConfigSchema: Schema = new Schema(
  {
    key: {
      type: String,
      unique: true,
      immutable: true,
      enum: ['primary_admin'],
      default: 'primary_admin',
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    passwordUpdatedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

export const AdminConfigModel: Model<IAdminConfig> =
  (mongoose.models.AdminConfig as Model<IAdminConfig>) ||
  mongoose.model<IAdminConfig>('AdminConfig', AdminConfigSchema);
export default AdminConfigModel;
