import mongoose, { Schema, Document } from 'mongoose';

export interface ISlideshowItem {
  url: string;
  alt: string;
  title?: string;
  order: number;
  cloudinaryPublicId?: string;
}

export interface IShopSettings extends Document {
  shopName: string;
  ownerName: string;
  ownerPhone: string;
  secondaryContactName: string;
  secondaryPhone: string;
  address: string;
  notice: string;
  timings: string;
  slideshowImages: ISlideshowItem[];
  updatedAt: Date;
}

const SlideshowItemSchema = new Schema(
  {
    url: { type: String, required: true },
    alt: { type: String, default: '' },
    title: { type: String, default: '' },
    order: { type: Number, default: 0 },
    cloudinaryPublicId: { type: String, default: '' },
  },
  { _id: true }
);

const ShopSettingsSchema: Schema = new Schema(
  {
    shopName: {
      type: String,
      default: 'लखलाज मार्बल',
      trim: true,
    },
    ownerName: {
      type: String,
      default: 'प्रो. हरिओम नायक',
      trim: true,
    },
    ownerPhone: {
      type: String,
      default: '7772864837',
      trim: true,
    },
    secondaryContactName: {
      type: String,
      default: 'अजय नायक',
      trim: true,
    },
    secondaryPhone: {
      type: String,
      default: '7804040397',
      trim: true,
    },
    address: {
      type: String,
      default: 'भगवानपुरा रोड, बिस्टान, जिला खरगोन, मध्य प्रदेश।',
      trim: true,
    },
    notice: {
      type: String,
      default: 'हमारे यहाँ टाइल्स, ग्रेनाइट्स और मार्बल, किचन प्लेटफार्म, स्टेण्ड व एलिवेशन टाइल्स मार्केट से कम रेट में उपलब्ध हैं।',
      trim: true,
    },
    timings: {
      type: String,
      default: '9:00 AM – 7:30 PM',
      trim: true,
    },
    slideshowImages: {
      type: [SlideshowItemSchema],
      default: [
        {
          url: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCnFwOzrwPT4uSY_an1S-1MuEiQA9L4zokO1Rt3hxxcC4G-DH3S_2ZuS6dVzcL-twEStFIk57N24hf8uFx9NMSlwdPuQkuAGgAFO9j74M68DGKM_ahTWDPPqWbB4_wR7a8a6N_IvgRA2zl11G8YrpIfmtArdNelzgCyE_mIYyn1ehuB6v3Hh4JtPZPrwk4vyxKhbOSttXLvcuUwUCCVeY2TOWNDEa760jPVSk5vmnWBqT9mNUljaiWfqxyPjtV0NXEl',
          alt: 'लखलाज मार्बल शोरूम बिस्टान',
          title: 'शोरूम व्यू',
          order: 0,
        },
        {
          url: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB2Z58AacC_MpcSxJrm-3eNQju2_k5YsHPSyjgoPBbEU6wNeYLuu2R2NYzFrWRHeMToFjuUUH-bsX8ycP1i9GwFa5_TSQWDnfz6ATuReRrSb9t8NYLuKMNXxSH3CX0Qpl8zJbNKcT5iH5tVgGc_DGAvA4Y3F9jHkUc4KSC4ZqKI_fMJfnGRRxJWFQwWu7IVxDM442jqB020x1koORdjjFhjCyiSU2KjgwZvMZceKP_C_oYvhEkmhKz73PH5b8KJQN42',
          alt: 'लखलाज मार्बल प्रोडक्ट बोर्ड व संपर्क',
          title: 'प्रोडक्ट व संपर्क बोर्ड',
          order: 1,
        },
        {
          url: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAlnEhmg0egVOJ_iX7i9lnFnChZABXptdJyXR8ZdCQFoF2oYBqA9_QlNd3j2fGWU08TE0bo0kDG-Y3Avq9em9kZVGNZYxPcBRmavYsNjlWBPuBQV7cltVvTSFOGk6eudmJx32Uqmh0DX2xt2MsLK9cjmeCLHFiWk_mlP4ZKEMQBuO1VPQhPUA5FmbyugTgyh7deMNwtvG1ZcqDxZ6WB1Dk-xa2OE3ZKkSltpBp9eQKkHtqgHNUj2WLyQHbj9X0O5SW9',
          alt: 'लखलाज मार्बल लोगो व ब्रांड',
          title: 'ब्रांड लोगो',
          order: 2,
        },
      ],
    },
  },
  {
    timestamps: true,
  }
);

export const ShopSettingsModel =
  mongoose.models.ShopSettings || mongoose.model<IShopSettings>('ShopSettings', ShopSettingsSchema);
export default ShopSettingsModel;
