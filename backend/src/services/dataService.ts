import fs from 'fs';
import path from 'path';
import CategoryModel, { ICategory } from '../models/Category.js';
import ProductModel, { IProduct } from '../models/Product.js';
import ShopSettingsModel, { IShopSettings } from '../models/ShopSettings.js';
import EnquiryModel, { IEnquiry } from '../models/Enquiry.js';
import { isDbConnected } from '../config/database.js';

interface LocalDBData {
  categories: any[];
  products: any[];
  shopSettings: any;
  enquiries: any[];
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

const INITIAL_CATEGORIES = [
  {
    name: 'Bathroom',
    slug: 'bathroom',
    description: 'Honed and bookmatched non-porous marble slabs curated specifically for high-moisture master suites and luxury bathrooms.',
    coverImage: 'https://lh3.googleusercontent.com/aida-public/AB6AXuC4Ov9c6fgNUB9i_hnBk5I83ZTmJijjBWUtIb1PNMUpD9BOV2NrHfVl5NbgaNpGFPtw3d6T8zTT3zwsM8VmR7kwHPd4dOwp_ofYYBPs1u7tlVml35Yz8b-bua9XURq-FzgXCqXKekB0MrlGq8CkFFjsigR7uxmOlUJ7zR5JkTF_nOjfFlCgPJzde2_1M44JWSAeqBpYYmMLpW1k4d_l_cw2mgrqp7nfbrU8iSBlharOZ5MMyG2ptDk',
    order: 1,
    isActive: true,
  },
  {
    name: 'Floor',
    slug: 'floor',
    description: 'Large format Calacatta & Statuario flooring with calibrated waterjet joints and mirror gloss polish.',
    coverImage: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAMO4JaXyivjDmQCfyozKjeJ6xV0OvB9BDoa6rlVP8nvtIz2PsX_RmJ-Guol3FFy1s2hc31LxmVksauujgdB5lXqknAy_B3XxQDdNlWC1M1V9Y96QeXcI1PHvCmLe24gtpZabIe1sRy_F028pwN2WQpmOSsUEyktzZ0d4zgR2YORHwVtRhh7OPlh2eQDHRDDU2cojUfqTf-LC5nr9yJT7YqRs3gUKcEdjWqZ3kBB0mMRLE-pm--BXA',
    order: 2,
    isActive: true,
  },
  {
    name: 'Parking',
    slug: 'parking',
    description: 'Heavy-duty exterior driveway paved with thick textured dark flamed granite and slip-resistant vitrified stone blocks.',
    coverImage: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCG_lN7bSzOmvQL_-JYk1RWaCAn1Qp-7OyjArerjKFiSZJwegR3WAsCzU0PJk5PBiEF9AFuhknVoEIovAZHNwf-W_pFhJ82mUKgpq2kj5yTSuol72VjaI4taKmfIJD1RrxGApgc3sFxN-UCqK2NHJAKmNolWKvyrH54I-sbzzx8QCFP5hDgZA68IRL93an_S1PXHFVe_DMNL7c76N2MEKs4m5OGE1VrJO2c2HXBBLj_Gdg2na_dHBw',
    order: 3,
    isActive: true,
  },
  {
    name: 'Kitchen Wall',
    slug: 'kitchen-wall',
    description: 'Contemporary kitchen backdrop showcasing polished slab quartz and white marble waterfall edge with stain resistance.',
    coverImage: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAmxP_e96l1cIyhOI_W18Swx6sv_mJsdkP9JEZyQnjuPP-shk5p2R8BiVB2-9sbneSgTEhtScTR_2IlavVoPpACQA9D3Iu6Hqu8TNsoq-eqtGW4uyuo83d3FQvn2yPcElFSqa4g6kfgSyYA_kaYx1zKTHZzf196dCG65Tczo7ARu6I2EG4ynqC7PA9QW2uiBkNEhvGsHGonOgrO0a1Jy_7QGgqKiF7APtWoCuQQwI4YHwdhgDfEWQA',
    order: 4,
    isActive: true,
  },
  {
    name: 'Granite',
    slug: 'granite',
    description: 'Pristine Black Galaxy, Tan Brown and premium granite slabs with crystalline golden flakes and polished deep mineral depth.',
    coverImage: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBpOtFbIqxoXsT6G_9kY_q1d1H_jyfzIVMnKp6n74Rc-lbNiUndzWljTLveX_TChYupApl_LHyiBCUU2aI1Hrt-HEnFOBxjBNYbb33RorUCt32yXOU7pYATVpVsk5r8ptuyfgo2dOa0FZ0RMVAYmgp6HWRl6vVhXrFIZNeLnUwXlS-rLHQgCwQqkW-RW5NqaDWFzEuJcx4aNlv9fz-fh8vXTEe0_aX2xCpHDlkOedxrgEmPP2DCt6I',
    order: 5,
    isActive: true,
  },
];

const INITIAL_PRODUCTS = [
  {
    title: 'Royal Statuario White',
    description: 'Glazed Vitrified Tile with deep grey veining across pristine white stone. Ideal for luxury bathroom suites.',
    categoryName: 'Bathroom',
    imageUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuACNncvKan3sxZzyOho2x4ZHyFd9KN1VBbsR76IWdkxZNXIHQzITs8eVpQAdfiFRqE6QJbphNNR97zX2glntekT3XbY8M-4ZAsE0bQ1OJFsZRmRL7W2rRpwnAcbIFRkJllFyeXjLtHoe01lR0mpQYtGvaDp-AUy3bFlODSzclpL8eD1PLRMnTHqjRUyCN4EdWtk6Ao2WMnNBWajRPZJM_KUCiSvIK9ZAHXigRrdCOAJOY_Ehu6Yu_s',
    finish: 'Polished',
    thickness: '800x1600mm',
    origin: 'Bistan Yard',
    inStock: true,
    isFeatured: true,
  },
  {
    title: 'Carrara Mist Italian Slab',
    description: 'Bookmatched Italian marble slab with mirror grain texture. Satin silk finish perfect for wall and vanity applications.',
    categoryName: 'Bathroom',
    imageUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBlUXmHSjC6NY61zt0xgiitk0rvCpP0ylU7wjGfGUKTrzgwmUjnWZ6vBxBFgHG1_N7nejZoNSRukqlMNXLC17qP35ZFuUIuNZ6ktTD0BS7vX2HRtzTEGaWWsk_3ieV1yMwM4raF7MLFT93ZnHinAdB1SGjf8pZO1LnSG8NmmN79l2uP0FEA1_3N1_4P0FHx_A2yRveXCcGpzwGT9rrHHNcJzWPYDckVrjyfYqVWYeov0yYfbtMv14w',
    finish: 'Bookmatched',
    thickness: '18mm',
    origin: 'Carrara, Italy',
    inStock: true,
    isFeatured: true,
  },
  {
    title: 'Crema Marfil Fluted Stone',
    description: 'Warm beige fluted stone wall tile with architectural tactile 3D relief ribbed patterns. Matte natural stone finish.',
    categoryName: 'Bathroom',
    imageUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDRx3h_9nYdyjpG8yvddsHkL6YCVN8gfVc5g-QwmVcuHVs5u_sJbufcKev3-mgmSxPzZkCsJNRm2D_Ioiyu7MDQ393xZmnPd-4vWYIB96vvA7QRlgvpAlK-bRzHUpyghrK2ApbJopmAVWbASU8RweBvNnp51aZ57RdPV9BomYROA9MTcfk07INAh-lQYFc33gU9sZxtftRzLB95Me94lxdZL4ob0H6mbfytwjBgp418PjZH5vcf9tQ',
    finish: 'Matte/Satin',
    thickness: '600x1200mm',
    origin: 'Bistan Yard',
    inStock: true,
    isFeatured: false,
  },
  {
    title: 'Translucent Onyx Pearl',
    description: 'Backlit luxury stone mosaic revealing warm amber tones and crystalline layering for designer shower niches.',
    categoryName: 'Bathroom',
    imageUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuC6DEeufQuSW6vA2RXf2aKnhbpHtj2LWP0s2dCQSdXtuj01aAFL5G8hGAbLRnb75Lfqyu0YZAOT3T71TQsAsXRQCCym-ryK2g8KUQ5Efui_P1VUYGZHJieDnDd1n-DsO-krgBjKDwW7sCmJCorPN70csCjhFKGyhVg6zGV9CUqCjfqNW5y81hasO1jM2yUsAl_lkQiWjlqcywN-b6xrbFD94vpvlJ1KaZO622qnw5h9IHr34wsRc8Q',
    finish: 'Polished',
    thickness: '12mm',
    origin: 'Bistan Yard',
    inStock: true,
    isFeatured: false,
  },
  {
    title: 'Armani Grey Anti-Skid Floor',
    description: 'Subtle micro-textured bathroom floor tile with fine mineral veins. Superior wet grip and durability.',
    categoryName: 'Bathroom',
    imageUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBeg7r4j310C22Q3QBAFOB-mMKHYCreu60bIJXU4XRMt_Eud0Ooicasvm8764ZbNeLu0liTBz_I4qlgq_exWJRRe64aX8KC5pBhStDpc3Pumq_VxmEN682QqnOnCg5nrXgClL367z-wPM_RbMIiktAtLMNf_V_a4GzCKnjxaz_rQSVCvS5II5xRccgtaRginbHUWXh1Q0SdLOofmw4n7Hg9P_l_QaXKKWtt1dH-aebchQfWjRB0O5o',
    finish: 'Matte/Satin',
    thickness: '600x600mm',
    origin: 'Bistan Yard',
    inStock: true,
    isFeatured: false,
  },
  {
    title: 'Calacatta Gold Fabricated Slab',
    description: 'Fabricated luxury marble vanity countertop with seamless waterfall edges and golden ochre veining.',
    categoryName: 'Bathroom',
    imageUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBTK9_uNQ5njQshsx2d5j4ziRxFLRq0enBki8MRHcxqC873VAPDxnic-tw6hCHb5yHQMYmhUaD49X3dBdMaxbU1CAC95P2gXZ1a5VwSdyEYhUpJLt2QlzTQkKsXE7T9itVVe-yZBDk_nYO2_63ZH8tzGmr2Gco3cDPYGdTbs2nkRoIe4WbWtJhHle5WRFEkAaZPmvnJyRRjgYbmxkZCOBIy2IlaIwYqiRusdG3VktNkcVGzTZNHM10',
    finish: 'Polished',
    thickness: '20mm',
    origin: 'Carrara, Italy',
    inStock: true,
    isFeatured: true,
  },
  {
    title: 'Calacatta Gold Palace Foyer',
    description: 'High-end palace foyer floor layout with bookmatched Calacatta Gold and grey vein marble tiles polished to mirror-like gloss.',
    categoryName: 'Floor',
    imageUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAMO4JaXyivjDmQCfyozKjeJ6xV0OvB9BDoa6rlVP8nvtIz2PsX_RmJ-Guol3FFy1s2hc31LxmVksauujgdB5lXqknAy_B3XxQDdNlWC1M1V9Y96QeXcI1PHvCmLe24gtpZabIe1sRy_F028pwN2WQpmOSsUEyktzZ0d4zgR2YORHwVtRhh7OPlh2eQDHRDDU2cojUfqTf-LC5nr9yJT7YqRs3gUKcEdjWqZ3kBB0mMRLE-pm--BXA',
    finish: 'Polished',
    thickness: '1200x2400mm',
    origin: 'Carrara, Italy',
    inStock: true,
    isFeatured: true,
  },
  {
    title: 'Honey Onyx Translucent Floor',
    description: 'Translucent honeycomb honey onyx panel with soft ambient lighting revealing honey-gold stratification.',
    categoryName: 'Floor',
    imageUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDNcxY-rwD0Lswb6CrJLS1S047iahx39ex2MPMLO-KHY3OslR3O8cyiCbY3D2QvH9izP6yxHUrMArj3YO3kMw3ibKNB7hNRrZz251GWNGbZBPjRd99wN0JCo8_qCqEbJXzTCBJcsp9ttmPSEIl1hiKhfTSSSGmIGcfuds0qByqTfzIQEzfzpBJPBoxEV6wXhszfzegpHy88LJblglfW6ww-cXRkJy9jKjNru1hPromxk2Mri9_gRXU',
    finish: 'Matte/Satin',
    thickness: '18mm',
    origin: 'Bistan Yard',
    inStock: true,
    isFeatured: false,
  },
  {
    title: 'Flamed Dark Driveway Paver',
    description: 'Heavy-duty exterior driveway paved with thick textured dark flamed granite and slip-resistant vitrified stone blocks.',
    categoryName: 'Parking',
    imageUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCG_lN7bSzOmvQL_-JYk1RWaCAn1Qp-7OyjArerjKFiSZJwegR3WAsCzU0PJk5PBiEF9AFuhknVoEIovAZHNwf-W_pFhJ82mUKgpq2kj5yTSuol72VjaI4taKmfIJD1RrxGApgc3sFxN-UCqK2NHJAKmNolWKvyrH54I-sbzzx8QCFP5hDgZA68IRL93an_S1PXHFVe_DMNL7c76N2MEKs4m5OGE1VrJO2c2HXBBLj_Gdg2na_dHBw',
    finish: 'Matte/Satin',
    thickness: '60mm',
    origin: 'Bistan Yard',
    inStock: true,
    isFeatured: true,
  },
  {
    title: 'Calacatta Vein Backsplash',
    description: 'Calacatta vein marble kitchen backsplash slab with striking warm ochre and graphite crystalline ribbons.',
    categoryName: 'Kitchen Wall',
    imageUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDLPMRjgSxrWMqyTf1N7a-2hXYTvL7ntF_egF13XRjH2dJ7z-ZWk8oKWXgHJm0rCmPYG0PR18u-6yYSit2lPVhoI3m9Lux-VY5D7pP1tXkahT6trQ6dmS5CPIAyFwLbs2ewTw_h31pj-qgi4_-jm1Cwzvh4eDMDbUSNXNYa4diYtDzPbswo2_4LnGmRIGhbkIU1M42eIZ1fQoRNEJRPlTxyC0u_7YqqxJEk3XZu1_m8-EPKwwQDCkY',
    finish: 'Polished',
    thickness: '800x1600mm',
    origin: 'Carrara, Italy',
    inStock: true,
    isFeatured: true,
  },
  {
    title: 'Black Galaxy Gold Specimen',
    description: 'Pristine Black Galaxy granite slab with crystalline golden flakes and polished deep obsidian mineral depth.',
    categoryName: 'Granite',
    imageUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBpOtFbIqxoXsT6G_9kY_q1d1H_jyfzIVMnKp6n74Rc-lbNiUndzWljTLveX_TChYupApl_LHyiBCUU2aI1Hrt-HEnFOBxjBNYbb33RorUCt32yXOU7pYATVpVsk5r8ptuyfgo2dOa0FZ0RMVAYmgp6HWRl6vVhXrFIZNeLnUwXlS-rLHQgCwQqkW-RW5NqaDWFzEuJcx4aNlv9fz-fh8vXTEe0_aX2xCpHDlkOedxrgEmPP2DCt6I',
    finish: 'Polished',
    thickness: '20mm',
    origin: 'Andhra Pradesh, India',
    inStock: true,
    isFeatured: true,
  },
];

const INITIAL_SHOP_SETTINGS = {
  shopName: 'लखलाज मार्बल',
  ownerName: 'प्रो. हरिओम नायक',
  ownerPhone: '7772864837',
  secondaryContactName: 'अजय नायक',
  secondaryPhone: '7804040397',
  address: 'भगवानपुरा रोड, बिस्टान, जिला खरगोन, मध्य प्रदेश।',
  notice: 'हमारे यहाँ टाइल्स, ग्रेनाइट्स और मार्बल, किचन प्लेटफार्म, स्टेण्ड व एलिवेशन टाइल्स मार्केट से कम रेट में उपलब्ध हैं।',
  timings: '9:00 AM – 7:30 PM',
  slideshowImages: [
    {
      id: 'slide-1',
      url: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCnFwOzrwPT4uSY_an1S-1MuEiQA9L4zokO1Rt3hxxcC4G-DH3S_2ZuS6dVzcL-twEStFIk57N24hf8uFx9NMSlwdPuQkuAGgAFO9j74M68DGKM_ahTWDPPqWbB4_wR7a8a6N_IvgRA2zl11G8YrpIfmtArdNelzgCyE_mIYyn1ehuB6v3Hh4JtPZPrwk4vyxKhbOSttXLvcuUwUCCVeY2TOWNDEa760jPVSk5vmnWBqT9mNUljaiWfqxyPjtV0NXEl',
      alt: 'लखलाज मार्बल शोरूम बिस्टान',
      title: 'शोरूम व्यू',
      order: 0,
    },
    {
      id: 'slide-2',
      url: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB2Z58AacC_MpcSxJrm-3eNQju2_k5YsHPSyjgoPBbEU6wNeYLuu2R2NYzFrWRHeMToFjuUUH-bsX8ycP1i9GwFa5_TSQWDnfz6ATuReRrSb9t8NYLuKMNXxSH3CX0Qpl8zJbNKcT5iH5tVgGc_DGAvA4Y3F9jHkUc4KSC4ZqKI_fMJfnGRRxJWFQwWu7IVxDM442jqB020x1koORdjjFhjCyiSU2KjgwZvMZceKP_C_oYvhEkmhKz73PH5b8KJQN42',
      alt: 'लखलाज मार्बल प्रोडक्ट बोर्ड व संपर्क',
      title: 'प्रोडक्ट व संपर्क बोर्ड',
      order: 1,
    },
    {
      id: 'slide-3',
      url: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAlnEhmg0egVOJ_iX7i9lnFnChZABXptdJyXR8ZdCQFoF2oYBqA9_QlNd3j2fGWU08TE0bo0kDG-Y3Avq9em9kZVGNZYxPcBRmavYsNjlWBPuBQV7cltVvTSFOGk6eudmJx32Uqmh0DX2xt2MsLK9cjmeCLHFiWk_mlP4ZKEMQBuO1VPQhPUA5FmbyugTgyh7deMNwtvG1ZcqDxZ6WB1Dk-xa2OE3ZKkSltpBp9eQKkHtqgHNUj2WLyQHbj9X0O5SW9',
      alt: 'लखलाज मार्बल लोगो व ब्रांड',
      title: 'ब्रांड लोगो',
      order: 2,
    },
  ],
};

function readLocalDB(): LocalDBData {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      parsed.enquiries = parsed.enquiries || [];
      if (Array.isArray(parsed.products)) {
        parsed.products.forEach((p: any) => {
          if (!p.images || !Array.isArray(p.images) || p.images.length === 0) {
            p.images = p.imageUrl ? [p.imageUrl] : [];
          }
        });
      }
      return parsed;
    } catch (e) {
      console.warn('Error reading local db.json, re-initializing.');
    }
  }

  // Seed default data
  const data: LocalDBData = {
    categories: INITIAL_CATEGORIES.map((cat, idx) => ({
      _id: `cat_${idx + 1}`,
      id: `cat_${idx + 1}`,
      ...cat,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    })),
    products: INITIAL_PRODUCTS.map((prod, idx) => ({
      _id: `prod_${idx + 1}`,
      id: `prod_${idx + 1}`,
      ...prod,
      images: [prod.imageUrl],
      category: `cat_${(idx % 5) + 1}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    })),
    shopSettings: {
      ...INITIAL_SHOP_SETTINGS,
      updatedAt: new Date().toISOString(),
    },
    enquiries: [],
  };

  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
  return data;
}

function writeLocalDB(data: LocalDBData) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

export class DataService {
  /**
   * Seed database if empty or missing initial records
   */
  static async seedInitialData() {
    if (isDbConnected()) {
      try {
        const catCount = await CategoryModel.countDocuments();
        if (catCount === 0) {
          console.log('🌱 Seeding initial categories into MongoDB...');
          const createdCats: any[] = [];
          for (const cat of INITIAL_CATEGORIES) {
            const doc = await CategoryModel.create(cat);
            createdCats.push(doc);
          }

          console.log('🌱 Seeding initial products into MongoDB...');
          for (let i = 0; i < INITIAL_PRODUCTS.length; i++) {
            const p = INITIAL_PRODUCTS[i];
            const matchingCat = createdCats.find(c => c.name.toLowerCase() === p.categoryName.toLowerCase()) || createdCats[0];
            await ProductModel.create({
              ...p,
              images: [p.imageUrl],
              category: matchingCat._id.toString(),
              categoryName: matchingCat.name,
            });
          }
        }

        const settingsCount = await ShopSettingsModel.countDocuments();
        if (settingsCount === 0) {
          await ShopSettingsModel.create(INITIAL_SHOP_SETTINGS);
        }
        console.log('✅ MongoDB database verified & seeded.');
      } catch (err: any) {
        console.warn('MongoDB seed error:', err.message);
      }
    } else {
      // Local DB
      readLocalDB();
      console.log('✅ Local file database verified & seeded.');
    }
  }

  // --- CATEGORIES ---

  static async getCategories(): Promise<any[]> {
    if (isDbConnected()) {
      const cats = await CategoryModel.find({ isActive: true }).sort({ order: 1, createdAt: 1 }).lean();
      // compute product counts
      const counts = await ProductModel.aggregate([
        { $group: { _id: '$category', count: { $sum: 1 } } }
      ]);
      const countMap: Record<string, number> = {};
      counts.forEach((c: any) => {
        countMap[c._id.toString()] = c.count;
      });

      return cats.map((cat: any) => ({
        ...cat,
        id: cat._id.toString(),
        productCount: countMap[cat._id.toString()] || 0,
      }));
    } else {
      const db = readLocalDB();
      const productCounts: Record<string, number> = {};
      db.products.forEach(p => {
        const catId = p.category;
        productCounts[catId] = (productCounts[catId] || 0) + 1;
        if (p.categoryName) {
          productCounts[p.categoryName] = (productCounts[p.categoryName] || 0) + 1;
        }
      });

      return db.categories
        .filter(c => c.isActive !== false)
        .sort((a, b) => (a.order || 0) - (b.order || 0))
        .map(c => ({
          ...c,
          id: c._id || c.id,
          productCount: productCounts[c._id] || productCounts[c.id] || productCounts[c.name] || 0,
        }));
    }
  }

  static async getCategoryById(idOrSlug: string): Promise<any | null> {
    if (isDbConnected()) {
      let cat: any = null;
      if (idOrSlug.match(/^[0-9a-fA-F]{24}$/)) {
        cat = await CategoryModel.findById(idOrSlug).lean();
      }
      if (!cat) {
        cat = await CategoryModel.findOne({
          $or: [{ slug: idOrSlug.toLowerCase() }, { name: { $regex: new RegExp(`^${idOrSlug}$`, 'i') } }]
        }).lean();
      }
      if (cat) {
        const count = await ProductModel.countDocuments({ category: cat._id.toString() });
        return { ...cat, id: cat._id.toString(), productCount: count };
      }
      return null;
    } else {
      const db = readLocalDB();
      const cat = db.categories.find(c =>
        c._id === idOrSlug || c.id === idOrSlug || c.slug === idOrSlug.toLowerCase() || c.name.toLowerCase() === idOrSlug.toLowerCase()
      );
      if (!cat) return null;
      const count = db.products.filter(p => p.category === cat._id || p.category === cat.id || p.categoryName === cat.name).length;
      return { ...cat, id: cat._id || cat.id, productCount: count };
    }
  }

  static async createCategory(data: Partial<ICategory>): Promise<any> {
    const slug = data.name ? data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '') : '';

    if (isDbConnected()) {
      const existing = await CategoryModel.findOne({
        name: { $regex: new RegExp(`^${data.name?.trim()}$`, 'i') }
      });
      if (existing) {
        throw new Error(`Category with name "${data.name}" already exists.`);
      }
      const newCat = await CategoryModel.create({
        ...data,
        slug,
      });
      return { ...newCat.toObject(), id: newCat._id.toString(), productCount: 0 };
    } else {
      const db = readLocalDB();
      const existing = db.categories.find(c => c.name.toLowerCase() === data.name?.trim().toLowerCase());
      if (existing) {
        throw new Error(`Category with name "${data.name}" already exists.`);
      }

      const id = `cat_${Date.now()}`;
      const newCat = {
        _id: id,
        id,
        name: data.name?.trim(),
        slug,
        description: data.description || '',
        coverImage: data.coverImage || '',
        cloudinaryPublicId: data.cloudinaryPublicId || '',
        order: data.order || db.categories.length + 1,
        isActive: data.isActive !== undefined ? data.isActive : true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      db.categories.push(newCat);
      writeLocalDB(db);
      return { ...newCat, productCount: 0 };
    }
  }

  static async updateCategory(id: string, data: Partial<ICategory>): Promise<any | null> {
    if (isDbConnected()) {
      let cat: any = null;
      if (id.match(/^[0-9a-fA-F]{24}$/)) {
        cat = await CategoryModel.findById(id);
      }
      if (!cat) {
        cat = await CategoryModel.findOne({ slug: id.toLowerCase() });
      }
      if (!cat) return null;

      if (data.name && data.name.trim().toLowerCase() !== cat.name.toLowerCase()) {
        const duplicate = await CategoryModel.findOne({
          name: { $regex: new RegExp(`^${data.name.trim()}$`, 'i') },
          _id: { $ne: cat._id }
        });
        if (duplicate) {
          throw new Error(`Another category with name "${data.name}" already exists.`);
        }
        // Also update product categoryName if name changed
        await ProductModel.updateMany(
          { category: cat._id.toString() },
          { $set: { categoryName: data.name.trim() } }
        );
        cat.name = data.name.trim();
        cat.slug = data.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
      }

      if (data.description !== undefined) cat.description = data.description;
      if (data.coverImage !== undefined) cat.coverImage = data.coverImage;
      if (data.cloudinaryPublicId !== undefined) cat.cloudinaryPublicId = data.cloudinaryPublicId;
      if (data.order !== undefined) cat.order = data.order;
      if (data.isActive !== undefined) cat.isActive = data.isActive;

      await cat.save();
      const count = await ProductModel.countDocuments({ category: cat._id.toString() });
      return { ...cat.toObject(), id: cat._id.toString(), productCount: count };
    } else {
      const db = readLocalDB();
      const catIndex = db.categories.findIndex(c => c._id === id || c.id === id || c.slug === id.toLowerCase());
      if (catIndex === -1) return null;

      const cat = db.categories[catIndex];

      if (data.name && data.name.trim().toLowerCase() !== cat.name.toLowerCase()) {
        const duplicate = db.categories.find(c => c._id !== cat._id && c.name.toLowerCase() === data.name!.trim().toLowerCase());
        if (duplicate) {
          throw new Error(`Another category with name "${data.name}" already exists.`);
        }
        // update products referencing old category name
        db.products.forEach(p => {
          if (p.category === cat._id || p.category === cat.id || p.categoryName === cat.name) {
            p.categoryName = data.name!.trim();
          }
        });
        cat.name = data.name.trim();
        cat.slug = data.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
      }

      if (data.description !== undefined) cat.description = data.description;
      if (data.coverImage !== undefined) cat.coverImage = data.coverImage;
      if (data.cloudinaryPublicId !== undefined) cat.cloudinaryPublicId = data.cloudinaryPublicId;
      if (data.order !== undefined) cat.order = data.order;
      if (data.isActive !== undefined) cat.isActive = data.isActive;
      cat.updatedAt = new Date().toISOString();

      db.categories[catIndex] = cat;
      writeLocalDB(db);

      const count = db.products.filter(p => p.category === cat._id || p.category === cat.id).length;
      return { ...cat, productCount: count };
    }
  }

  static async deleteCategory(id: string): Promise<{ success: boolean; reallocatedCount: number }> {
    if (isDbConnected()) {
      let cat: any = null;
      if (id.match(/^[0-9a-fA-F]{24}$/)) {
        cat = await CategoryModel.findById(id);
      }
      if (!cat) {
        cat = await CategoryModel.findOne({ slug: id.toLowerCase() });
      }
      if (!cat) {
        throw new Error('Category not found');
      }

      // Safe deletion safeguard: ensure 'Uncategorized' category exists or reallocate
      let fallbackCat = await CategoryModel.findOne({ name: 'Uncategorized' });
      if (!fallbackCat) {
        fallbackCat = await CategoryModel.create({
          name: 'Uncategorized',
          slug: 'uncategorized',
          description: 'Archived products from deleted categories',
          order: 999,
          isActive: true,
        });
      }

      // Reallocate products safely so images and listings are never orphaned
      const updateResult = await ProductModel.updateMany(
        { category: cat._id.toString() },
        {
          $set: {
            category: fallbackCat._id.toString(),
            categoryName: fallbackCat.name,
          }
        }
      );

      await CategoryModel.findByIdAndDelete(cat._id);
      return { success: true, reallocatedCount: updateResult.modifiedCount };
    } else {
      const db = readLocalDB();
      const catIndex = db.categories.findIndex(c => c._id === id || c.id === id || c.slug === id.toLowerCase());
      if (catIndex === -1) {
        throw new Error('Category not found');
      }
      const cat = db.categories[catIndex];

      // Find or create Uncategorized
      let fallbackCat = db.categories.find(c => c.name.toLowerCase() === 'uncategorized');
      if (!fallbackCat) {
        fallbackCat = {
          _id: 'cat_uncategorized',
          id: 'cat_uncategorized',
          name: 'Uncategorized',
          slug: 'uncategorized',
          description: 'Archived products from deleted categories',
          order: 999,
          isActive: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        db.categories.push(fallbackCat);
      }

      let reallocated = 0;
      db.products.forEach(p => {
        if (p.category === cat._id || p.category === cat.id || p.categoryName === cat.name) {
          p.category = fallbackCat!._id;
          p.categoryName = fallbackCat!.name;
          reallocated++;
        }
      });

      db.categories.splice(catIndex, 1);
      writeLocalDB(db);
      return { success: true, reallocatedCount: reallocated };
    }
  }

  // --- PRODUCTS ---

  static async getProducts(filter: {
    category?: string;
    search?: string;
    finish?: string;
    page?: number;
    limit?: number;
  } = {}): Promise<{ products: any[]; total: number; page: number; limit: number; totalPages: number }> {
    const page = Math.max(1, filter.page || 1);
    const limit = Math.max(1, filter.limit || 50);

    if (isDbConnected()) {
      const query: any = {};

      if (filter.category && filter.category !== 'All') {
        const cat = await this.getCategoryById(filter.category);
        if (cat) {
          query.$or = [{ category: cat.id }, { categoryName: cat.name }];
        } else {
          query.categoryName = new RegExp(`^${filter.category}$`, 'i');
        }
      }

      if (filter.search && filter.search.trim()) {
        const term = filter.search.trim();
        query.$or = [
          { title: { $regex: term, $options: 'i' } },
          { description: { $regex: term, $options: 'i' } },
          { finish: { $regex: term, $options: 'i' } },
          { categoryName: { $regex: term, $options: 'i' } },
        ];
      }

      if (filter.finish && filter.finish !== 'all') {
        query.finish = { $regex: filter.finish, $options: 'i' };
      }

      const total = await ProductModel.countDocuments(query);
      const docs = await ProductModel.find(query)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean();

      return {
        products: docs.map((d: any) => ({ ...d, id: d._id.toString() })),
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      };
    } else {
      const db = readLocalDB();
      let list = [...db.products];

      if (filter.category && filter.category !== 'All') {
        const cat = db.categories.find(c => c._id === filter.category || c.id === filter.category || c.name.toLowerCase() === filter.category?.toLowerCase() || c.slug === filter.category?.toLowerCase());
        const matchId = cat ? cat._id || cat.id : filter.category;
        const matchName = cat ? cat.name.toLowerCase() : filter.category.toLowerCase();
        list = list.filter(p => p.category === matchId || p.categoryName?.toLowerCase() === matchName);
      }

      if (filter.search && filter.search.trim()) {
        const term = filter.search.trim().toLowerCase();
        list = list.filter(p =>
          (p.title && p.title.toLowerCase().includes(term)) ||
          (p.description && p.description.toLowerCase().includes(term)) ||
          (p.finish && p.finish.toLowerCase().includes(term)) ||
          (p.categoryName && p.categoryName.toLowerCase().includes(term))
        );
      }

      if (filter.finish && filter.finish !== 'all') {
        const fTerm = filter.finish.toLowerCase();
        list = list.filter(p => p.finish && p.finish.toLowerCase().includes(fTerm));
      }

      list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      const total = list.length;
      const startIndex = (page - 1) * limit;
      const paginated = list.slice(startIndex, startIndex + limit);

      return {
        products: paginated.map(p => ({ ...p, id: p._id || p.id })),
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      };
    }
  }

  static async getProductById(id: string): Promise<any | null> {
    if (isDbConnected()) {
      if (!id.match(/^[0-9a-fA-F]{24}$/)) return null;
      const doc = await ProductModel.findById(id).lean();
      return doc ? { ...doc, id: (doc as any)._id.toString() } : null;
    } else {
      const db = readLocalDB();
      const p = db.products.find(item => item._id === id || item.id === id);
      return p ? { ...p, id: p._id || p.id } : null;
    }
  }

  static async createProduct(data: Partial<IProduct>): Promise<any> {
    // Resolve category name if missing or id
    let categoryName = data.categoryName || '';
    let categoryId = data.category || '';

    const cat = await this.getCategoryById(categoryId || categoryName);
    if (cat) {
      categoryId = cat.id;
      categoryName = cat.name;
    }

    // Ensure images array is properly populated
    let images: string[] = [];
    if (Array.isArray(data.images) && data.images.length > 0) {
      images = data.images.filter(img => typeof img === 'string' && img.trim());
    } else if (data.imageUrl && data.imageUrl.trim()) {
      images = [data.imageUrl.trim()];
    }

    const primaryImageUrl = (images.length > 0 ? images[0] : (data.imageUrl || '')).trim();

    if (isDbConnected()) {
      const doc = await ProductModel.create({
        ...data,
        category: categoryId,
        categoryName: categoryName || 'Uncategorized',
        imageUrl: primaryImageUrl,
        images,
      });
      return { ...doc.toObject(), id: doc._id.toString() };
    } else {
      const db = readLocalDB();
      const id = `prod_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
      const newProd = {
        _id: id,
        id,
        title: data.title?.trim() || 'Untitled Specimen',
        description: data.description || '',
        category: categoryId,
        categoryName: categoryName || 'Uncategorized',
        imageUrl: primaryImageUrl,
        images,
        cloudinaryPublicId: data.cloudinaryPublicId || '',
        finish: data.finish || 'Polished',
        thickness: data.thickness || '18mm',
        origin: data.origin || 'Bistan Yard',
        inStock: data.inStock !== undefined ? data.inStock : true,
        isFeatured: data.isFeatured !== undefined ? data.isFeatured : false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      db.products.unshift(newProd);
      writeLocalDB(db);
      return newProd;
    }
  }

  static async updateProduct(id: string, data: Partial<IProduct>): Promise<any | null> {
    if (data.category) {
      const cat = await this.getCategoryById(data.category);
      if (cat) {
        data.category = cat.id;
        data.categoryName = cat.name;
      }
    }

    // Keep images and imageUrl in sync
    if (Array.isArray(data.images)) {
      data.images = data.images.filter(img => typeof img === 'string' && img.trim());
      if (data.images.length > 0 && !data.imageUrl) {
        data.imageUrl = data.images[0];
      }
    } else if (data.imageUrl && !data.images) {
      // If imageUrl updated without explicit images array, make sure images array has it
      data.images = [data.imageUrl];
    }

    if (isDbConnected()) {
      if (!id.match(/^[0-9a-fA-F]{24}$/)) return null;
      const updated = await ProductModel.findByIdAndUpdate(
        id,
        { $set: data },
        { new: true, runValidators: true }
      ).lean();
      return updated ? { ...updated, id: (updated as any)._id.toString() } : null;
    } else {
      const db = readLocalDB();
      const idx = db.products.findIndex(p => p._id === id || p.id === id);
      if (idx === -1) return null;

      const current = db.products[idx];
      const merged = {
        ...current,
        ...data,
        images: Array.isArray(data.images)
          ? data.images
          : (current.images || (current.imageUrl ? [current.imageUrl] : [])),
        updatedAt: new Date().toISOString(),
      };
      if (merged.images && merged.images.length > 0 && !data.imageUrl) {
        merged.imageUrl = merged.images[0];
      }
      db.products[idx] = merged;
      writeLocalDB(db);
      return { ...merged, id: merged._id || merged.id };
    }
  }

  static async deleteProduct(id: string): Promise<any | null> {
    if (isDbConnected()) {
      if (!id.match(/^[0-9a-fA-F]{24}$/)) return null;
      const doc = await ProductModel.findByIdAndDelete(id).lean();
      return doc ? { ...doc, id: (doc as any)._id.toString() } : null;
    } else {
      const db = readLocalDB();
      const idx = db.products.findIndex(p => p._id === id || p.id === id);
      if (idx === -1) return null;
      const [deleted] = db.products.splice(idx, 1);
      writeLocalDB(db);
      return { ...deleted, id: deleted._id || deleted.id };
    }
  }

  // --- DASHBOARD METRICS ---

  static async getDashboardStats() {
    const categories = await this.getCategories();
    const productsRes = await this.getProducts({ limit: 10000 });
    const allProducts = productsRes.products;

    const totalCategories = categories.length;
    const totalProducts = allProducts.length;

    let populatedCategories = 0;
    let emptyCategories = 0;

    categories.forEach(cat => {
      if ((cat.productCount || 0) > 0) {
        populatedCategories++;
      } else {
        emptyCategories++;
      }
    });

    const categoryDistribution = categories.map(cat => ({
      id: cat.id,
      name: cat.name,
      productCount: cat.productCount || 0,
      coverImage: cat.coverImage,
    }));

    return {
      totalCategories,
      totalProducts,
      populatedCategories,
      emptyCategories,
      coveragePercentage: totalCategories > 0 ? Math.round((populatedCategories / totalCategories) * 100) : 0,
      categoryDistribution,
    };
  }

  static async getRecentUploads(limit: number = 8) {
    const res = await this.getProducts({ limit });
    return res.products;
  }

  // --- SHOP SETTINGS ---

  static async getShopSettings(): Promise<any> {
    if (isDbConnected()) {
      let doc = await ShopSettingsModel.findOne().lean();
      if (!doc) {
        doc = await ShopSettingsModel.create(INITIAL_SHOP_SETTINGS);
      }
      return doc;
    } else {
      const db = readLocalDB();
      if (!db.shopSettings) {
        db.shopSettings = INITIAL_SHOP_SETTINGS;
        writeLocalDB(db);
      }
      return db.shopSettings;
    }
  }

  static async updateShopSettings(data: any): Promise<any> {
    if (isDbConnected()) {
      let doc = await ShopSettingsModel.findOne();
      if (!doc) {
        doc = new ShopSettingsModel(data);
      } else {
        Object.assign(doc, data);
      }
      await doc.save();
      return doc.toObject();
    } else {
      const db = readLocalDB();
      db.shopSettings = {
        ...db.shopSettings,
        ...data,
        updatedAt: new Date().toISOString(),
      };
      writeLocalDB(db);
      return db.shopSettings;
    }
  }

  // --- REAL-TIME CUSTOMER ENQUIRIES ---

  static async getEnquiries(filter: { status?: string } = {}): Promise<any[]> {
    if (isDbConnected()) {
      const query: any = {};
      if (filter.status && filter.status !== 'all') {
        query.status = filter.status;
      }
      const docs = await EnquiryModel.find(query).sort({ createdAt: -1 }).lean();
      return docs.map((d: any) => ({ ...d, id: d._id.toString() }));
    } else {
      const db = readLocalDB();
      let list = [...(db.enquiries || [])];
      if (filter.status && filter.status !== 'all') {
        list = list.filter(e => e.status.toLowerCase() === filter.status!.toLowerCase());
      }
      list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      return list.map(e => ({ ...e, id: e._id || e.id }));
    }
  }

  static async getEnquiryById(id: string): Promise<any | null> {
    if (isDbConnected()) {
      if (!id.match(/^[0-9a-fA-F]{24}$/)) return null;
      const doc = await EnquiryModel.findById(id).lean();
      return doc ? { ...doc, id: (doc as any)._id.toString() } : null;
    } else {
      const db = readLocalDB();
      const doc = (db.enquiries || []).find(e => e._id === id || e.id === id);
      return doc ? { ...doc, id: doc._id || doc.id } : null;
    }
  }

  static async createEnquiry(data: Partial<IEnquiry>): Promise<any> {
    if (isDbConnected()) {
      const doc = await EnquiryModel.create({
        customerName: data.customerName || 'Guest Customer',
        customerPhone: data.customerPhone || '',
        message: data.message || '',
        imageUrl: data.imageUrl,
        cloudinaryPublicId: data.cloudinaryPublicId || '',
        categoryInterest: data.categoryInterest || 'General',
        status: 'Pending',
        isRead: false,
      });
      return { ...doc.toObject(), id: doc._id.toString() };
    } else {
      const db = readLocalDB();
      const id = `enq_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
      const newEnquiry = {
        _id: id,
        id,
        customerName: data.customerName || 'Guest Customer',
        customerPhone: data.customerPhone || '',
        message: data.message || '',
        imageUrl: data.imageUrl,
        cloudinaryPublicId: data.cloudinaryPublicId || '',
        categoryInterest: data.categoryInterest || 'General',
        status: 'Pending',
        ownerReply: '',
        isRead: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      db.enquiries = db.enquiries || [];
      db.enquiries.unshift(newEnquiry);
      writeLocalDB(db);
      return newEnquiry;
    }
  }

  static async updateEnquiry(id: string, data: Partial<IEnquiry>): Promise<any | null> {
    if (isDbConnected()) {
      if (!id.match(/^[0-9a-fA-F]{24}$/)) return null;
      const updated = await EnquiryModel.findByIdAndUpdate(
        id,
        { $set: data },
        { new: true, runValidators: true }
      ).lean();
      return updated ? { ...updated, id: (updated as any)._id.toString() } : null;
    } else {
      const db = readLocalDB();
      db.enquiries = db.enquiries || [];
      const idx = db.enquiries.findIndex(e => e._id === id || e.id === id);
      if (idx === -1) return null;
      const updated = {
        ...db.enquiries[idx],
        ...data,
        updatedAt: new Date().toISOString(),
      };
      db.enquiries[idx] = updated;
      writeLocalDB(db);
      return { ...updated, id: updated._id || updated.id };
    }
  }

  static async deleteEnquiry(id: string): Promise<any | null> {
    if (isDbConnected()) {
      if (!id.match(/^[0-9a-fA-F]{24}$/)) return null;
      const doc = await EnquiryModel.findByIdAndDelete(id).lean();
      return doc ? { ...doc, id: (doc as any)._id.toString() } : null;
    } else {
      const db = readLocalDB();
      db.enquiries = db.enquiries || [];
      const idx = db.enquiries.findIndex(e => e._id === id || e.id === id);
      if (idx === -1) return null;
      const [deleted] = db.enquiries.splice(idx, 1);
      writeLocalDB(db);
      return { ...deleted, id: deleted._id || deleted.id };
    }
  }
}

export default DataService;
