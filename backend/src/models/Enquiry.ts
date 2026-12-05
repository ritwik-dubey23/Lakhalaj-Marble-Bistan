import mongoose, { Schema, Document } from 'mongoose';

export interface IEnquiry extends Document {
  customerName?: string;
  customerPhone?: string;
  message?: string;
  imageUrl: string;
  cloudinaryPublicId?: string;
  categoryInterest?: string;
  status: 'Pending' | 'Responded' | 'Completed';
  ownerReply?: string;
  isRead: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const EnquirySchema: Schema = new Schema(
  {
    customerName: {
      type: String,
      trim: true,
      default: 'Guest Customer',
    },
    customerPhone: {
      type: String,
      trim: true,
      default: '',
    },
    message: {
      type: String,
      trim: true,
      default: '',
    },
    imageUrl: {
      type: String,
      required: [true, 'Enquiry image URL is required'],
    },
    cloudinaryPublicId: {
      type: String,
      default: '',
    },
    categoryInterest: {
      type: String,
      default: 'General',
    },
    status: {
      type: String,
      enum: ['Pending', 'Responded', 'Completed'],
      default: 'Pending',
    },
    ownerReply: {
      type: String,
      default: '',
    },
    isRead: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

EnquirySchema.index({ createdAt: -1 });
EnquirySchema.index({ status: 1 });

export const EnquiryModel = mongoose.models.Enquiry || mongoose.model<IEnquiry>('Enquiry', EnquirySchema);
export default EnquiryModel;
