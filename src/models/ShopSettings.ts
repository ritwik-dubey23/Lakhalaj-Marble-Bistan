import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ISlideshowItem {
  url: string;
  alt: string;
  title?: string;
  description?: string;
  enabled?: boolean;
  order: number;
  cloudinaryPublicId?: string;
}

export interface IShopSettings extends Document {
  shopName: string;
  shopNameEn?: string;
  locationShort?: string;
  ownerName: string;
  ownerPhone: string;
  secondaryContactName: string;
  secondaryPhone: string;
  address: string;
  notice: string;
  timings: string;
  categoriesEyebrow?: string;
  categoriesHeading?: string;
  showroomEyebrow?: string;
  showroomHeading?: string;
  showroomDescription?: string;
  showroomBadge?: string;
  aboutHeading?: string;
  aboutDescriptionEn?: string;
  footerIntroEn?: string;
  footerIntroHi?: string;
  footerCopyright?: string;
  slideshowImages: ISlideshowItem[];
  updatedAt: Date;
}

const SlideshowItemSchema = new Schema(
  {
    url: { type: String, required: true },
    alt: { type: String, default: '' },
    title: { type: String, default: '' },
    description: { type: String, default: '' },
    enabled: { type: Boolean, default: true },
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
    shopNameEn: {
      type: String,
      default: 'Lakhlaj Marble',
      trim: true,
    },
    locationShort: {
      type: String,
      default: 'भगवानपुरा रोड, बिस्टान (जिला खरगोन)',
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
      default:
        'हमारे यहाँ टाइल्स, ग्रेनाइट्स और मार्बल, किचन प्लेटफार्म, स्टेण्ड व एलिवेशन टाइल्स मार्केट से कम रेट में उपलब्ध हैं।',
      trim: true,
    },
    timings: {
      type: String,
      default: '9:00 AM – 7:30 PM',
      trim: true,
    },
    categoriesEyebrow: {
      type: String,
      default: 'लखलाज मार्बल • बिस्टान',
      trim: true,
    },
    categoriesHeading: {
      type: String,
      default: 'Categories / श्रेणियाँ',
      trim: true,
    },
    showroomEyebrow: {
      type: String,
      default: 'Showroom & Contact / शोरूम एवं संपर्क',
      trim: true,
    },
    showroomHeading: {
      type: String,
      default: 'Visit Lakhalaj Marble Bistan',
      trim: true,
    },
    showroomDescription: {
      type: String,
      default: '',
      trim: true,
    },
    showroomBadge: {
      type: String,
      default: 'बिस्टान शोरूम',
      trim: true,
    },
    aboutHeading: {
      type: String,
      default: 'लखलाज मार्बल — Lakhalaj Marble, Bistan',
      trim: true,
    },
    aboutDescriptionEn: {
      type: String,
      default:
        'Visit our showroom on Bhagwanpura Road, Bistan (District Khargone, Madhya Pradesh) to explore curated Bathroom Tiles, Flooring Marble, Parking Pavers, Kitchen Wall Slabs, and Granite collections.',
      trim: true,
    },
    footerIntroEn: {
      type: String,
      default:
        'Lakhlaj Marble offers a trusted collection of high-quality marble, granite, and wall & floor tiles for modern homes and commercial spaces in Bistan and surrounding regions.',
      trim: true,
    },
    footerIntroHi: {
      type: String,
      default:
        'लखलाज मार्बल में आपके घर एवं व्यापारिक प्रतिष्ठानों के लिए उच्च गुणवत्ता वाले मार्बल, ग्रेनाइट तथा आकर्षक टाइल्स उचित मूल्य पर उपलब्ध हैं।',
      trim: true,
    },
    footerCopyright: {
      type: String,
      default: '© 2026 Lakhlaj Marble. All Rights Reserved.',
      trim: true,
    },
    slideshowImages: {
      type: [SlideshowItemSchema],
      default: [
        {
          url: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCnFwOzrwPT4uSY_an1S-1MuEiQA9L4zokO1Rt3hxxcC4G-DH3S_2ZuS6dVzcL-twEStFIk57N24hf8uFx9NMSlwdPuQkuAGgAFO9j74M68DGKM_ahTWDPPqWbB4_wR7a8a6N_IvgRA2zl11G8YrpIfmtArdNelzgCyE_mIYyn1ehuB6v3Hh4JtPZPrwk4vyxKhbOSttXLvcuUwUCCVeY2TOWNDEa760jPVSk5vmnWBqT9mNUljaiWfqxyPjtV0NXEl',
          alt: 'लखलाज मार्बल शोरूम बिस्टान',
          title: 'शोरूम व्यू',
          description: '',
          enabled: true,
          order: 0,
        },
        {
          url: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB2Z58AacC_MpcSxJrm-3eNQju2_k5YsHPSyjgoPBbEU6wNeYLuu2R2NYzFrWRHeMToFjuUUH-bsX8ycP1i9GwFa5_TSQWDnfz6ATuReRrSb9t8NYLuKMNXxSH3CX0Qpl8zJbNKcT5iH5tVgGc_DGAvA4Y3F9jHkUc4KSC4ZqKI_fMJfnGRRxJWFQwWu7IVxDM442jqB020x1koORdjjFhjCyiSU2KjgwZvMZceKP_C_oYvhEkmhKz73PH5b8KJQN42',
          alt: 'लखलाज मार्बल प्रोडक्ट बोर्ड व संपर्क',
          title: 'प्रोडक्ट व संपर्क बोर्ड',
          description: '',
          enabled: true,
          order: 1,
        },
        {
          url: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAlnEhmg0egVOJ_iX7i9lnFnChZABXptdJyXR8ZdCQFoF2oYBqA9_QlNd3j2fGWU08TE0bo0kDG-Y3Avq9em9kZVGNZYxPcBRmavYsNjlWBPuBQV7cltVvTSFOGk6eudmJx32Uqmh0DX2xt2MsLK9cjmeCLHFiWk_mlP4ZKEMQBuO1VPQhPUA5FmbyugTgyh7deMNwtvG1ZcqDxZ6WB1Dk-xa2OE3ZKkSltpBp9eQKkHtqgHNUj2WLyQHbj9X0O5SW9',
          alt: 'लखलाज मार्बल लोगो व ब्रांड',
          title: 'ब्रांड लोगो',
          description: '',
          enabled: true,
          order: 2,
        },
      ],
    },
  },
  {
    timestamps: true,
  }
);

export const ShopSettingsModel: Model<IShopSettings> =
  (mongoose.models.ShopSettings as Model<IShopSettings>) ||
  mongoose.model<IShopSettings>('ShopSettings', ShopSettingsSchema);
export default ShopSettingsModel;
