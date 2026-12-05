import mongoose, { Schema, Document } from 'mongoose';

export interface IProduct extends Document {
  title: string;
  description?: string;
  category: string;
  categoryName: string;
  imageUrl: string;
  images?: string[];
  cloudinaryPublicId?: string;
  finish?: string;
  thickness?: string;
  origin?: string;
  inStock: boolean;
  isFeatured: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ProductSchema: Schema = new Schema(
  {
    title: {
      type: String,
      required: [true, 'Product title is required'],
      trim: true,
      maxlength: [150, 'Title cannot exceed 150 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
      default: '',
    },
    category: {
      type: String,
      required: [true, 'Category reference is required'],
      trim: true,
    },
    categoryName: {
      type: String,
      required: true,
      trim: true,
    },
    imageUrl: {
      type: String,
      required: [true, 'Image URL is required'],
    },
    images: {
      type: [String],
      default: [],
    },
    cloudinaryPublicId: {
      type: String,
      default: '',
    },
    finish: {
      type: String,
      default: 'Polished',
      trim: true,
    },
    thickness: {
      type: String,
      default: '18mm',
      trim: true,
    },
    origin: {
      type: String,
      default: 'Bistan Yard',
      trim: true,
    },
    inStock: {
      type: Boolean,
      default: true,
    },
    isFeatured: {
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

ProductSchema.index({ category: 1, createdAt: -1 });
ProductSchema.index({ title: 'text', description: 'text', finish: 'text' });

export const ProductModel = mongoose.models.Product || mongoose.model<IProduct>('Product', ProductSchema);
export default ProductModel;
