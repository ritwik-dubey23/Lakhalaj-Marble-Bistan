import fs from 'fs';
import path from 'path';
import connectDB, { isDbConnected } from './db';
import CategoryModel, { ICategory } from '@/models/Category';
import ProductModel, { IProduct } from '@/models/Product';
import ShopSettingsModel from '@/models/ShopSettings';
import { getHindiCategoryName } from './hindiCategories';
import { escapeRegex } from './apiHelpers';

interface LocalDBData {
  categories: any[];
  products: any[];
  shopSettings: any;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

const INITIAL_CATEGORIES = [
  {
    name: 'Bathroom',
    nameHi: 'बाथरूम',
    slug: 'bathroom',
    description:
      'Honed and bookmatched non-porous marble slabs curated specifically for high-moisture master suites and luxury bathrooms.',
    coverImage:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuC4Ov9c6fgNUB9i_hnBk5I83ZTmJijjBWUtIb1PNMUpD9BOV2NrHfVl5NbgaNpGFPtw3d6T8zTT3zwsM8VmR7kwHPd4dOwp_ofYYBPs1u7tlVml35Yz8b-bua9XURq-FzgXCqXKekB0MrlGq8CkFFjsigR7uxmOlUJ7zR5JkTF_nOjfFlCgPJzde2_1M44JWSAeqBpYYmMLpW1k4d_l_cw2mgrqp7nfbrU8iSBlharOZ5MMyG2ptDk',
    order: 1,
    isActive: true,
  },
  {
    name: 'Floor',
    nameHi: 'फ्लोर',
    slug: 'floor',
    description:
      'Large format Calacatta & Statuario flooring with calibrated waterjet joints and mirror gloss polish.',
    coverImage:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAMO4JaXyivjDmQCfyozKjeJ6xV0OvB9BDoa6rlVP8nvtIz2PsX_RmJ-Guol3FFy1s2hc31LxmVksauujgdB5lXqknAy_B3XxQDdNlWC1M1V9Y96QeXcI1PHvCmLe24gtpZabIe1sRy_F028pwN2WQpmOSsUEyktzZ0d4zgR2YORHwVtRhh7OPlh2eQDHRDDU2cojUfqTf-LC5nr9yJT7YqRs3gUKcEdjWqZ3kBB0mMRLE-pm--BXA',
    order: 2,
    isActive: true,
  },
  {
    name: 'Parking',
    nameHi: 'पार्किंग',
    slug: 'parking',
    description:
      'Heavy-duty exterior driveway paved with thick textured dark flamed granite and slip-resistant vitrified stone blocks.',
    coverImage:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCG_lN7bSzOmvQL_-JYk1RWaCAn1Qp-7OyjArerjKFiSZJwegR3WAsCzU0PJk5PBiEF9AFuhknVoEIovAZHNwf-W_pFhJ82mUKgpq2kj5yTSuol72VjaI4taKmfIJD1RrxGApgc3sFxN-UCqK2NHJAKmNolWKvyrH54I-sbzzx8QCFP5hDgZA68IRL93an_S1PXHFVe_DMNL7c76N2MEKs4m5OGE1VrJO2c2HXBBLj_Gdg2na_dHBw',
    order: 3,
    isActive: true,
  },
  {
    name: 'Kitchen Wall',
    nameHi: 'किचन वॉल',
    slug: 'kitchen-wall',
    description:
      'Contemporary kitchen backdrop showcasing polished slab quartz and white marble waterfall edge with stain resistance.',
    coverImage:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAmxP_e96l1cIyhOI_W18Swx6sv_mJsdkP9JEZyQnjuPP-shk5p2R8BiVB2-9sbneSgTEhtScTR_2IlavVoPpACQA9D3Iu6Hqu8TNsoq-eqtGW4uyuo83d3FQvn2yPcElFSqa4g6kfgSyYA_kaYx1zKTHZzf196dCG65Tczo7ARu6I2EG4ynqC7PA9QW2uiBkNEhvGsHGonOgrO0a1Jy_7QGgqKiF7APtWoCuQQwI4YHwdhgDfEWQA',
    order: 4,
    isActive: true,
  },
  {
    name: 'Granite',
    nameHi: 'ग्रेनाइट',
    slug: 'granite',
    description:
      'Pristine Black Galaxy, Tan Brown and premium granite slabs with crystalline golden flakes and polished deep mineral depth.',
    coverImage:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBpOtFbIqxoXsT6G_9kY_q1d1H_jyfzIVMnKp6n74Rc-lbNiUndzWljTLveX_TChYupApl_LHyiBCUU2aI1Hrt-HEnFOBxjBNYbb33RorUCt32yXOU7pYATVpVsk5r8ptuyfgo2dOa0FZ0RMVAYmgp6HWRl6vVhXrFIZNeLnUwXlS-rLHQgCwQqkW-RW5NqaDWFzEuJcx4aNlv9fz-fh8vXTEe0_aX2xCpHDlkOedxrgEmPP2DCt6I',
    order: 5,
    isActive: true,
  },
];

const INITIAL_PRODUCTS = [
  {
    title: 'Royal Statuario White',
    description:
      'Glazed Vitrified Tile with deep grey veining across pristine white stone. Ideal for luxury bathroom suites.',
    categoryName: 'Bathroom',
    imageUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuACNncvKan3sxZzyOho2x4ZHyFd9KN1VBbsR76IWdkxZNXIHQzITs8eVpQAdfiFRqE6QJbphNNR97zX2glntekT3XbY8M-4ZAsE0bQ1OJFsZRmRL7W2rRpwnAcbIFRkJllFyeXjLtHoe01lR0mpQYtGvaDp-AUy3bFlODSzclpL8eD1PLRMnTHqjRUyCN4EdWtk6Ao2WMnNBWajRPZJM_KUCiSvIK9ZAHXigRrdCOAJOY_Ehu6Yu_s',
    finish: 'Polished',
    thickness: '800x1600mm',
    origin: 'Bistan Yard',
    quantity: '',
    inStock: true,
    isFeatured: true,
  },
  {
    title: 'Carrara Mist Italian Slab',
    description:
      'Bookmatched Italian marble slab with mirror grain texture. Satin silk finish perfect for wall and vanity applications.',
    categoryName: 'Bathroom',
    imageUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBlUXmHSjC6NY61zt0xgiitk0rvCpP0ylU7wjGfGUKTrzgwmUjnWZ6vBxBFgHG1_N7nejZoNSRukqlMNXLC17qP35ZFuUIuNZ6ktTD0BS7vX2HRtzTEGaWWsk_3ieV1yMwM4raF7MLFT93ZnHinAdB1SGjf8pZO1LnSG8NmmN79l2uP0FEA1_3N1_4P0FHx_A2yRveXCcGpzwGT9rrHHNcJzWPYDckVrjyfYqVWYeov0yYfbtMv14w',
    finish: 'Bookmatched',
    thickness: '18mm',
    origin: 'Carrara, Italy',
    quantity: '',
    inStock: true,
    isFeatured: true,
  },
  {
    title: 'Crema Marfil Fluted Stone',
    description:
      'Warm beige fluted stone wall tile with architectural tactile 3D relief ribbed patterns. Matte natural stone finish.',
    categoryName: 'Bathroom',
    imageUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDRx3h_9nYdyjpG8yvddsHkL6YCVN8gfVc5g-QwmVcuHVs5u_sJbufcKev3-mgmSxPzZkCsJNRm2D_Ioiyu7MDQ393xZmnPd-4vWYIB96vvA7QRlgvpAlK-bRzHUpyghrK2ApbJopmAVWbASU8RweBvNnp51aZ57RdPV9BomYROA9MTcfk07INAh-lQYFc33gU9sZxtftRzLB95Me94lxdZL4ob0H6mbfytwjBgp418PjZH5vcf9tQ',
    finish: 'Matte/Satin',
    thickness: '600x1200mm',
    origin: 'Bistan Yard',
    quantity: '',
    inStock: true,
    isFeatured: false,
  },
  {
    title: 'Translucent Onyx Pearl',
    description:
      'Backlit luxury stone mosaic revealing warm amber tones and crystalline layering for designer shower niches.',
    categoryName: 'Bathroom',
    imageUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuC6DEeufQuSW6vA2RXf2aKnhbpHtj2LWP0s2dCQSdXtuj01aAFL5G8hGAbLRnb75Lfqyu0YZAOT3T71TQsAsXRQCCym-ryK2g8KUQ5Efui_P1VUYGZHJieDnDd1n-DsO-krgBjKDwW7sCmJCorPN70csCjhFKGyhVg6zGV9CUqCjfqNW5y81hasO1jM2yUsAl_lkQiWjlqcywN-b6xrbFD94vpvlJ1KaZO622qnw5h9IHr34wsRc8Q',
    finish: 'Polished',
    thickness: '12mm',
    origin: 'Bistan Yard',
    quantity: '',
    inStock: true,
    isFeatured: false,
  },
  {
    title: 'Armani Grey Anti-Skid Floor',
    description:
      'Subtle micro-textured bathroom floor tile with fine mineral veins. Superior wet grip and durability.',
    categoryName: 'Bathroom',
    imageUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBeg7r4j310C22Q3QBAFOB-mMKHYCreu60bIJXU4XRMt_Eud0Ooicasvm8764ZbNeLu0liTBz_I4qlgq_exWJRRe64aX8KC5pBhStDpc3Pumq_VxmEN682QqnOnCg5nrXgClL367z-wPM_RbMIiktAtLMNf_V_a4GzCKnjxaz_rQSVCvS5II5xRccgtaRginbHUWXh1Q0SdLOofmw4n7Hg9P_l_QaXKKWtt1dH-aebchQfWjRB0O5o',
    finish: 'Matte/Satin',
    thickness: '600x600mm',
    origin: 'Bistan Yard',
    quantity: '',
    inStock: true,
    isFeatured: false,
  },
  {
    title: 'Calacatta Gold Fabricated Slab',
    description:
      'Fabricated luxury marble vanity countertop with seamless waterfall edges and golden ochre veining.',
    categoryName: 'Bathroom',
    imageUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBTK9_uNQ5njQshsx2d5j4ziRxFLRq0enBki8MRHcxqC873VAPDxnic-tw6hCHb5yHQMYmhUaD49X3dBdMaxbU1CAC95P2gXZ1a5VwSdyEYhUpJLt2QlzTQkKsXE7T9itVVe-yZBDk_nYO2_63ZH8tzGmr2Gco3cDPYGdTbs2nkRoIe4WbWtJhHle5WRFEkAaZPmvnJyRRjgYbmxkZCOBIy2IlaIwYqiRusdG3VktNkcVGzTZNHM10',
    finish: 'Polished',
    thickness: '20mm',
    origin: 'Carrara, Italy',
    quantity: '',
    inStock: true,
    isFeatured: true,
  },
  {
    title: 'Calacatta Gold Palace Foyer',
    description:
      'High-end palace foyer floor layout with bookmatched Calacatta Gold and grey vein marble tiles polished to mirror-like gloss.',
    categoryName: 'Floor',
    imageUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAMO4JaXyivjDmQCfyozKjeJ6xV0OvB9BDoa6rlVP8nvtIz2PsX_RmJ-Guol3FFy1s2hc31LxmVksauujgdB5lXqknAy_B3XxQDdNlWC1M1V9Y96QeXcI1PHvCmLe24gtpZabIe1sRy_F028pwN2WQpmOSsUEyktzZ0d4zgR2YORHwVtRhh7OPlh2eQDHRDDU2cojUfqTf-LC5nr9yJT7YqRs3gUKcEdjWqZ3kBB0mMRLE-pm--BXA',
    finish: 'Polished',
    thickness: '1200x2400mm',
    origin: 'Carrara, Italy',
    quantity: '',
    inStock: true,
    isFeatured: true,
  },
  {
    title: 'Honey Onyx Translucent Floor',
    description:
      'Translucent honeycomb honey onyx panel with soft ambient lighting revealing honey-gold stratification.',
    categoryName: 'Floor',
    imageUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDNcxY-rwD0Lswb6CrJLS1S047iahx39ex2MPMLO-KHY3OslR3O8cyiCbY3D2QvH9izP6yxHUrMArj3YO3kMw3ibKNB7hNRrZz251GWNGbZBPjRd99wN0JCo8_qCqEbJXzTCBJcsp9ttmPSEIl1hiKhfTSSSGmIGcfuds0qByqTfzIQEzfzpBJPBoxEV6wXhszfzegpHy88LJblglfW6ww-cXRkJy9jKjNru1hPromxk2Mri9_gRXU',
    finish: 'Matte/Satin',
    thickness: '18mm',
    origin: 'Bistan Yard',
    quantity: '',
    inStock: true,
    isFeatured: false,
  },
  {
    title: 'Flamed Dark Driveway Paver',
    description:
      'Heavy-duty exterior driveway paved with thick textured dark flamed granite and slip-resistant vitrified stone blocks.',
    categoryName: 'Parking',
    imageUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCG_lN7bSzOmvQL_-JYk1RWaCAn1Qp-7OyjArerjKFiSZJwegR3WAsCzU0PJk5PBiEF9AFuhknVoEIovAZHNwf-W_pFhJ82mUKgpq2kj5yTSuol72VjaI4taKmfIJD1RrxGApgc3sFxN-UCqK2NHJAKmNolWKvyrH54I-sbzzx8QCFP5hDgZA68IRL93an_S1PXHFVe_DMNL7c76N2MEKs4m5OGE1VrJO2c2HXBBLj_Gdg2na_dHBw',
    finish: 'Matte/Satin',
    thickness: '60mm',
    origin: 'Bistan Yard',
    quantity: '',
    inStock: true,
    isFeatured: true,
  },
  {
    title: 'Calacatta Vein Backsplash',
    description:
      'Calacatta vein marble kitchen backsplash slab with striking warm ochre and graphite crystalline ribbons.',
    categoryName: 'Kitchen Wall',
    imageUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDLPMRjgSxrWMqyTf1N7a-2hXYTvL7ntF_egF13XRjH2dJ7z-ZWk8oKWXgHJm0rCmPYG0PR18u-6yYSit2lPVhoI3m9Lux-VY5D7pP1tXkahT6trQ6dmS5CPIAyFwLbs2ewTw_h31pj-qgi4_-jm1Cwzvh4eDMDbUSNXNYa4diYtDzPbswo2_4LnGmRIGhbkIU1M42eIZ1fQoRNEJRPlTxyC0u_7YqqxJEk3XZu1_m8-EPKwwQDCkY',
    finish: 'Polished',
    thickness: '800x1600mm',
    origin: 'Carrara, Italy',
    quantity: '',
    inStock: true,
    isFeatured: true,
  },
  {
    title: 'Black Galaxy Gold Specimen',
    description:
      'Pristine Black Galaxy granite slab with crystalline golden flakes and polished deep obsidian mineral depth.',
    categoryName: 'Granite',
    imageUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBpOtFbIqxoXsT6G_9kY_q1d1H_jyfzIVMnKp6n74Rc-lbNiUndzWljTLveX_TChYupApl_LHyiBCUU2aI1Hrt-HEnFOBxjBNYbb33RorUCt32yXOU7pYATVpVsk5r8ptuyfgo2dOa0FZ0RMVAYmgp6HWRl6vVhXrFIZNeLnUwXlS-rLHQgCwQqkW-RW5NqaDWFzEuJcx4aNlv9fz-fh8vXTEe0_aX2xCpHDlkOedxrgEmPP2DCt6I',
    finish: 'Polished',
    thickness: '20mm',
    origin: 'Andhra Pradesh, India',
    quantity: '',
    inStock: true,
    isFeatured: true,
  },
];

const INITIAL_SHOP_SETTINGS = {
  shopName: 'लखलाज मार्बल',
  shopNameEn: 'Lakhlaj Marble',
  locationShort: 'भगवानपुरा रोड, बिस्टान (जिला खरगोन)',
  ownerName: 'प्रो. हरिओम नायक',
  ownerPhone: '7772864837',
  secondaryContactName: 'अजय नायक',
  secondaryPhone: '7804040397',
  address: 'भगवानपुरा रोड, बिस्टान, जिला खरगोन, मध्य प्रदेश।',
  notice:
    'हमारे यहाँ टाइल्स, ग्रेनाइट्स और मार्बल, किचन प्लेटफार्म, स्टेण्ड व एलिवेशन टाइल्स मार्केट से कम रेट में उपलब्ध हैं।',
  timings: '9:00 AM – 7:30 PM',
  categoriesEyebrow: 'लखलाज मार्बल • बिस्टान',
  categoriesHeading: 'Categories / श्रेणियाँ',
  showroomEyebrow: 'Showroom & Contact / शोरूम एवं संपर्क',
  showroomHeading: 'Visit Lakhalaj Marble Bistan',
  showroomDescription: '',
  showroomBadge: 'बिस्टान शोरूम',
  aboutHeading: 'लखलाज मार्बल — Lakhalaj Marble, Bistan',
  aboutDescriptionEn:
    'Visit our showroom on Bhagwanpura Road, Bistan (District Khargone, Madhya Pradesh) to explore curated Bathroom Tiles, Flooring Marble, Parking Pavers, Kitchen Wall Slabs, and Granite collections.',
  footerIntroEn:
    'Lakhlaj Marble offers a trusted collection of high-quality marble, granite, and wall & floor tiles for modern homes and commercial spaces in Bistan and surrounding regions.',
  footerIntroHi:
    'लखलाज मार्बल में आपके घर एवं व्यापारिक प्रतिष्ठानों के लिए उच्च गुणवत्ता वाले मार्बल, ग्रेनाइट तथा आकर्षक टाइल्स उचित मूल्य पर उपलब्ध हैं।',
  footerCopyright: '© 2026 Lakhlaj Marble. All Rights Reserved.',
  slideshowImages: [
    {
      id: 'slide-1',
      url: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCnFwOzrwPT4uSY_an1S-1MuEiQA9L4zokO1Rt3hxxcC4G-DH3S_2ZuS6dVzcL-twEStFIk57N24hf8uFx9NMSlwdPuQkuAGgAFO9j74M68DGKM_ahTWDPPqWbB4_wR7a8a6N_IvgRA2zl11G8YrpIfmtArdNelzgCyE_mIYyn1ehuB6v3Hh4JtPZPrwk4vyxKhbOSttXLvcuUwUCCVeY2TOWNDEa760jPVSk5vmnWBqT9mNUljaiWfqxyPjtV0NXEl',
      alt: 'लखलाज मार्बल शोरूम बिस्टान',
      title: 'शोरूम व्यू',
      description: '',
      enabled: true,
      order: 0,
    },
    {
      id: 'slide-2',
      url: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB2Z58AacC_MpcSxJrm-3eNQju2_k5YsHPSyjgoPBbEU6wNeYLuu2R2NYzFrWRHeMToFjuUUH-bsX8ycP1i9GwFa5_TSQWDnfz6ATuReRrSb9t8NYLuKMNXxSH3CX0Qpl8zJbNKcT5iH5tVgGc_DGAvA4Y3F9jHkUc4KSC4ZqKI_fMJfnGRRxJWFQwWu7IVxDM442jqB020x1koORdjjFhjCyiSU2KjgwZvMZceKP_C_oYvhEkmhKz73PH5b8KJQN42',
      alt: 'लखलाज मार्बल प्रोडक्ट बोर्ड व संपर्क',
      title: 'प्रोडक्ट व संपर्क बोर्ड',
      description: '',
      enabled: true,
      order: 1,
    },
    {
      id: 'slide-3',
      url: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAlnEhmg0egVOJ_iX7i9lnFnChZABXptdJyXR8ZdCQFoF2oYBqA9_QlNd3j2fGWU08TE0bo0kDG-Y3Avq9em9kZVGNZYxPcBRmavYsNjlWBPuBQV7cltVvTSFOGk6eudmJx32Uqmh0DX2xt2MsLK9cjmeCLHFiWk_mlP4ZKEMQBuO1VPQhPUA5FmbyugTgyh7deMNwtvG1ZcqDxZ6WB1Dk-xa2OE3ZKkSltpBp9eQKkHtqgHNUj2WLyQHbj9X0O5SW9',
      alt: 'लखलाज मार्बल लोगो व ब्रांड',
      title: 'ब्रांड लोगो',
      description: '',
      enabled: true,
      order: 2,
    },
  ],
};

declare global {
  // eslint-disable-next-line no-var
  var __lakhalajMemoryFallback: LocalDBData | undefined;
  // eslint-disable-next-line no-var
  var __lakhalajSeeded: boolean | undefined;
}

function buildSeedData(): LocalDBData {
  const categories = INITIAL_CATEGORIES.map((cat, idx) => ({
    _id: `cat_${idx + 1}`,
    id: `cat_${idx + 1}`,
    ...cat,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }));

  const catIdByName: Record<string, string> = {};
  categories.forEach((c) => {
    catIdByName[c.name.toLowerCase()] = c._id;
  });

  return {
    categories,
    products: INITIAL_PRODUCTS.map((prod, idx) => ({
      _id: `prod_${idx + 1}`,
      id: `prod_${idx + 1}`,
      ...prod,
      images: [prod.imageUrl],
      category: catIdByName[prod.categoryName.toLowerCase()] || 'cat_1',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    })),
    shopSettings: {
      ...INITIAL_SHOP_SETTINGS,
      updatedAt: new Date().toISOString(),
    },
  };
}

function readLocalDB(): LocalDBData {
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.categories)) {
        parsed.categories.forEach((c: any) => {
          if (!c.nameHi) {
            c.nameHi = getHindiCategoryName(c.name);
          }
          if (!c.slug) {
            c.slug = String(c.name || '')
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/(^-|-$)+/g, '');
          }
        });
      }
      if (Array.isArray(parsed.products)) {
        parsed.products.forEach((p: any) => {
          if (!p.images || !Array.isArray(p.images) || p.images.length === 0) {
            p.images = p.imageUrl ? [p.imageUrl] : [];
          }
        });
      }
      return parsed;
    } catch {
      // Fallback below
    }
  }

  if (globalThis.__lakhalajMemoryFallback) {
    return globalThis.__lakhalajMemoryFallback;
  }

  const data = buildSeedData();
  globalThis.__lakhalajMemoryFallback = data;

  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
  } catch {
    // Read-only filesystem (e.g. Vercel serverless) — keep in memory
  }
  return data;
}

function writeLocalDB(data: LocalDBData) {
  globalThis.__lakhalajMemoryFallback = data;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
  } catch {
    // Ignore read-only filesystem on serverless
  }
}

async function ensureReady(forceRetry = false) {
  await connectDB(forceRetry);
  if (isDbConnected() && !globalThis.__lakhalajSeeded) {
    globalThis.__lakhalajSeeded = true;
    try {
      const catCount = await CategoryModel.countDocuments();
      if (catCount === 0) {
        const createdCats: any[] = [];
        for (const cat of INITIAL_CATEGORIES) {
          const doc = await CategoryModel.create(cat);
          createdCats.push(doc);
        }
        for (const p of INITIAL_PRODUCTS) {
          const matchingCat =
            createdCats.find((c) => c.name.toLowerCase() === p.categoryName.toLowerCase()) ||
            createdCats[0];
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
    } catch (err: any) {
      console.warn('MongoDB initial seed check skipped:', err?.message);
    }
  }
}

/**
 * Ensures write operations always persist to MongoDB on serverless production (Vercel)
 * instead of silently saving into ephemeral single-instance lambda memory where
 * changes appear in Admin but disappear from the Public Website or after refresh.
 */
async function ensureWritableReady() {
  await ensureReady(true);
  if (process.env.VERCEL && !isDbConnected()) {
    throw new Error(
      'Database connection unavailable. Changes cannot be saved to ephemeral serverless memory. Please verify MONGODB_URI and MongoDB Atlas Network Access (allow 0.0.0.0/0).'
    );
  }
}

function buildSafeSlug(name: string, fallbackSuffix?: string): string {
  const base = String(name || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
  if (base) return base;
  return `cat-${fallbackSuffix || Date.now()}`;
}

export class DataService {
  // --- CATEGORIES ---

  static async getCategories(): Promise<any[]> {
    await ensureReady();

    if (isDbConnected()) {
      const cats = await CategoryModel.find({ isActive: { $ne: false } })
        .sort({ order: 1, createdAt: 1 })
        .lean();
      const allProducts = await ProductModel.find(
        {},
        { category: 1, categoryName: 1, imageUrl: 1, images: 1 }
      ).lean();

      const countById: Record<string, number> = {};
      const countByName: Record<string, number> = {};
      const photosById: Record<string, Set<string>> = {};
      const photosByName: Record<string, Set<string>> = {};

      allProducts.forEach((p: any) => {
        const urls =
          Array.isArray(p.images) && p.images.length > 0
            ? p.images
            : p.imageUrl
            ? [p.imageUrl]
            : [];
        if (p.category) {
          const cid = String(p.category);
          countById[cid] = (countById[cid] || 0) + 1;
          if (!photosById[cid]) photosById[cid] = new Set();
          urls.forEach((u: string) => u && u.trim() && photosById[cid].add(u.trim()));
        }
        if (p.categoryName) {
          const k = String(p.categoryName).toLowerCase().trim();
          countByName[k] = (countByName[k] || 0) + 1;
          if (!photosByName[k]) photosByName[k] = new Set();
          urls.forEach((u: string) => u && u.trim() && photosByName[k].add(u.trim()));
        }
      });

      return cats.map((cat: any) => {
        const idStr = cat._id.toString();
        const nameKey = String(cat.name || '').toLowerCase().trim();
        const count = Math.max(countById[idStr] || 0, countByName[nameKey] || 0);
        const catPhotoSet = new Set<string>();
        if (Array.isArray(cat.images)) {
          cat.images.forEach((u: string) => typeof u === 'string' && u.trim() && catPhotoSet.add(u.trim()));
        }
        if (cat.coverImage && cat.coverImage.trim()) catPhotoSet.add(cat.coverImage.trim());
        photosById[idStr]?.forEach((u) => catPhotoSet.add(u));
        photosByName[nameKey]?.forEach((u) => catPhotoSet.add(u));

        return {
          ...cat,
          _id: idStr,
          id: idStr,
          images: Array.isArray(cat.images) ? cat.images : [],
          nameHi: getHindiCategoryName(cat.name, cat.nameHi),
          slug:
            cat.slug ||
            String(cat.name || '')
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/(^-|-$)+/g, ''),
          productCount: count,
          photoCount: catPhotoSet.size,
        };
      });
    }

    const db = readLocalDB();
    const countById: Record<string, number> = {};
    const countByName: Record<string, number> = {};
    const photosById: Record<string, Set<string>> = {};
    const photosByName: Record<string, Set<string>> = {};

    db.products.forEach((p) => {
      const urls =
        Array.isArray(p.images) && p.images.length > 0
          ? p.images
          : p.imageUrl
          ? [p.imageUrl]
          : [];
      if (p.category) {
        countById[p.category] = (countById[p.category] || 0) + 1;
        if (!photosById[p.category]) photosById[p.category] = new Set();
        urls.forEach((u: string) => u && u.trim() && photosById[p.category].add(u.trim()));
      }
      if (p.categoryName) {
        const k = String(p.categoryName).toLowerCase().trim();
        countByName[k] = (countByName[k] || 0) + 1;
        if (!photosByName[k]) photosByName[k] = new Set();
        urls.forEach((u: string) => u && u.trim() && photosByName[k].add(u.trim()));
      }
    });

    return db.categories
      .filter((c) => c.isActive !== false)
      .sort((a, b) => (a.order || 0) - (b.order || 0))
      .map((c) => {
        const idStr = c._id || c.id;
        const nameKey = String(c.name || '').toLowerCase().trim();
        const catPhotoSet = new Set<string>();
        if (Array.isArray(c.images)) {
          c.images.forEach((u: string) => typeof u === 'string' && u.trim() && catPhotoSet.add(u.trim()));
        }
        if (c.coverImage && c.coverImage.trim()) catPhotoSet.add(c.coverImage.trim());
        photosById[idStr]?.forEach((u) => catPhotoSet.add(u));
        photosByName[nameKey]?.forEach((u) => catPhotoSet.add(u));

        return {
          ...c,
          id: idStr,
          images: Array.isArray(c.images) ? c.images : [],
          nameHi: getHindiCategoryName(c.name, c.nameHi),
          slug:
            c.slug ||
            String(c.name || '')
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/(^-|-$)+/g, ''),
          productCount: Math.max(countById[idStr] || 0, countByName[nameKey] || 0),
          photoCount: catPhotoSet.size,
        };
      });
  }

  static async getCategoryById(idOrSlug: string): Promise<any | null> {
    await ensureReady();
    if (!idOrSlug || typeof idOrSlug !== 'string') return null;
    const key = decodeURIComponent(idOrSlug).trim();

    if (isDbConnected()) {
      let cat: any = null;
      if (key.match(/^[0-9a-fA-F]{24}$/)) {
        cat = await CategoryModel.findById(key).lean();
      }
      if (!cat) {
        cat = await CategoryModel.findOne({ slug: key.toLowerCase() }).lean();
      }
      if (!cat) {
        cat = await CategoryModel.findOne({
          name: new RegExp(`^${escapeRegex(key)}$`, 'i'),
        }).lean();
      }
      if (!cat) return null;
      const idStr = cat._id.toString();
      return {
        ...cat,
        _id: idStr,
        id: idStr,
        images: Array.isArray(cat.images) ? cat.images : [],
        nameHi: getHindiCategoryName(cat.name, cat.nameHi),
      };
    }

    const db = readLocalDB();
    const lower = key.toLowerCase();
    const cat = db.categories.find(
      (c) =>
        c._id === key ||
        c.id === key ||
        (c.slug && c.slug.toLowerCase() === lower) ||
        (c.name && c.name.toLowerCase() === lower)
    );
    if (!cat) return null;
    return {
      ...cat,
      id: cat._id || cat.id,
      images: Array.isArray(cat.images) ? cat.images : [],
      nameHi: getHindiCategoryName(cat.name, cat.nameHi),
    };
  }

  static async getCategoryPhotos(idOrSlug: string): Promise<{
    category: any;
    photos: Array<{ url: string; label: string; source: 'category' | 'product' | 'cover' }>;
  } | null> {
    const category = await this.getCategoryById(idOrSlug);
    if (!category) return null;

    const productsRes = await this.getProducts({ category: category.id, limit: 1000 });
    const seen = new Set<string>();
    const photos: Array<{ url: string; label: string; source: 'category' | 'product' | 'cover' }> =
      [];
    let idxCounter = 1;

    const add = (url: string | undefined, label: string, source: 'category' | 'product' | 'cover') => {
      const clean = typeof url === 'string' ? url.trim() : '';
      if (!clean || seen.has(clean)) return;
      seen.add(clean);
      photos.push({ url: clean, label: label || `${category.name} Photo ${idxCounter}`, source });
      idxCounter++;
    };

    if (Array.isArray(category.images)) {
      category.images.forEach((u: string, i: number) =>
        add(u, `${category.name} Photo ${i + 1}`, 'category')
      );
    }

    productsRes.products.forEach((p: any) => {
      const imgs =
        Array.isArray(p.images) && p.images.length > 0 ? p.images : p.imageUrl ? [p.imageUrl] : [];
      imgs.forEach((u: string, i: number) =>
        add(u, imgs.length > 1 ? `${p.title} - Photo ${i + 1}` : p.title, 'product')
      );
    });

    if (category.coverImage) {
      add(category.coverImage, `${category.name} Cover Photo`, 'cover');
    }

    return { category, photos };
  }

  static async addCategoryImages(idOrSlug: string, newUrls: string[]): Promise<any | null> {
    await ensureWritableReady();
    const cleaned = newUrls
      .filter((u) => typeof u === 'string' && u.trim().length > 0)
      .map((u) => u.trim());
    if (cleaned.length === 0) return this.getCategoryById(idOrSlug);

    if (isDbConnected()) {
      let existing: any = null;
      if (idOrSlug.match(/^[0-9a-fA-F]{24}$/)) {
        existing = await CategoryModel.findById(idOrSlug);
      }
      if (!existing) {
        existing = await CategoryModel.findOne({ slug: idOrSlug.toLowerCase() });
      }
      if (!existing) return null;

      const currentImages: string[] = Array.isArray(existing.images) ? [...existing.images] : [];
      cleaned.forEach((url) => {
        if (!currentImages.includes(url)) currentImages.push(url);
      });
      existing.images = currentImages;
      if (!existing.coverImage && currentImages.length > 0) {
        existing.coverImage = currentImages[0];
      }
      await existing.save();
      const obj = existing.toObject();
      return {
        ...obj,
        _id: existing._id.toString(),
        id: existing._id.toString(),
        images: Array.isArray(obj.images) ? obj.images : [],
        nameHi: getHindiCategoryName(obj.name, obj.nameHi),
      };
    }

    const db = readLocalDB();
    const lower = idOrSlug.toLowerCase();
    const idx = db.categories.findIndex(
      (c) => c._id === idOrSlug || c.id === idOrSlug || (c.slug && c.slug.toLowerCase() === lower)
    );
    if (idx === -1) return null;

    const cat = { ...db.categories[idx] };
    const currentImages: string[] = Array.isArray(cat.images) ? [...cat.images] : [];
    cleaned.forEach((url) => {
      if (!currentImages.includes(url)) currentImages.push(url);
    });
    cat.images = currentImages;
    if (!cat.coverImage && currentImages.length > 0) {
      cat.coverImage = currentImages[0];
    }
    cat.updatedAt = new Date().toISOString();
    db.categories[idx] = cat;
    writeLocalDB(db);
    return {
      ...cat,
      id: cat._id || cat.id,
      images: cat.images,
      nameHi: getHindiCategoryName(cat.name, cat.nameHi),
    };
  }

  static async removeCategoryImage(idOrSlug: string, imageUrl: string): Promise<any | null> {
    await ensureWritableReady();
    const targetUrl = String(imageUrl || '').trim();
    if (!targetUrl) return this.getCategoryById(idOrSlug);

    if (isDbConnected()) {
      let existing: any = null;
      if (idOrSlug.match(/^[0-9a-fA-F]{24}$/)) {
        existing = await CategoryModel.findById(idOrSlug);
      }
      if (!existing) {
        existing = await CategoryModel.findOne({ slug: idOrSlug.toLowerCase() });
      }
      if (!existing) return null;

      const catId = existing._id.toString();
      const remainingCategoryImgs = (Array.isArray(existing.images) ? existing.images : []).filter(
        (u: string) => u.trim() !== targetUrl
      );
      existing.images = remainingCategoryImgs;

      // Also remove from any product inside this category containing that exact photo
      const matchingProducts = await ProductModel.find({
        $or: [
          { category: catId },
          { categoryName: new RegExp(`^${escapeRegex(existing.name)}$`, 'i') },
        ],
      });

      for (const prod of matchingProducts) {
        const imgs = Array.isArray(prod.images) ? prod.images : prod.imageUrl ? [prod.imageUrl] : [];
        if (imgs.includes(targetUrl) || prod.imageUrl === targetUrl) {
          const nextImgs = imgs.filter((u: string) => u.trim() !== targetUrl);
          if (nextImgs.length === 0) {
            await ProductModel.findByIdAndDelete(prod._id);
          } else {
            prod.images = nextImgs;
            prod.imageUrl = nextImgs[0];
            await prod.save();
          }
        }
      }

      if (existing.coverImage && existing.coverImage.trim() === targetUrl) {
        const nextRemainingProd: any = await ProductModel.findOne({
          $or: [
            { category: catId },
            { categoryName: new RegExp(`^${escapeRegex(existing.name)}$`, 'i') },
          ],
        }).lean();
        existing.coverImage =
          remainingCategoryImgs[0] || nextRemainingProd?.imageUrl || '';
      }

      await existing.save();
      const obj = existing.toObject();
      return {
        ...obj,
        _id: catId,
        id: catId,
        images: Array.isArray(obj.images) ? obj.images : [],
        nameHi: getHindiCategoryName(obj.name, obj.nameHi),
      };
    }

    const db = readLocalDB();
    const lower = idOrSlug.toLowerCase();
    const idx = db.categories.findIndex(
      (c) => c._id === idOrSlug || c.id === idOrSlug || (c.slug && c.slug.toLowerCase() === lower)
    );
    if (idx === -1) return null;

    const cat = { ...db.categories[idx] };
    const catId = cat._id || cat.id;
    const catNameLower = String(cat.name || '').toLowerCase();

    cat.images = (Array.isArray(cat.images) ? cat.images : []).filter(
      (u: string) => u.trim() !== targetUrl
    );

    // Also update or clean matching product images in this category
    const nextProducts: any[] = [];
    for (const p of db.products) {
      const inCategory =
        p.category === catId || (p.categoryName && p.categoryName.toLowerCase() === catNameLower);
      if (inCategory) {
        const imgs = Array.isArray(p.images) ? p.images : p.imageUrl ? [p.imageUrl] : [];
        if (imgs.includes(targetUrl) || p.imageUrl === targetUrl) {
          const remaining = imgs.filter((u: string) => u.trim() !== targetUrl);
          if (remaining.length === 0) {
            continue; // remove product that had only this deleted photo
          }
          nextProducts.push({
            ...p,
            images: remaining,
            imageUrl: remaining[0],
            updatedAt: new Date().toISOString(),
          });
          continue;
        }
      }
      nextProducts.push(p);
    }
    db.products = nextProducts;

    if (cat.coverImage && cat.coverImage.trim() === targetUrl) {
      const fallbackProd = db.products.find(
        (p) =>
          p.category === catId ||
          (p.categoryName && p.categoryName.toLowerCase() === catNameLower)
      );
      cat.coverImage = cat.images[0] || fallbackProd?.imageUrl || '';
    }

    cat.updatedAt = new Date().toISOString();
    db.categories[idx] = cat;
    writeLocalDB(db);
    return {
      ...cat,
      id: catId,
      images: cat.images,
      nameHi: getHindiCategoryName(cat.name, cat.nameHi),
    };
  }

  static async createCategory(data: {
    name: string;
    nameHi?: string;
    description?: string;
    coverImage?: string;
    cloudinaryPublicId?: string;
    order?: number;
  }): Promise<any> {
    await ensureWritableReady();
    const trimmedName = data.name.trim();
    let slug = buildSafeSlug(trimmedName);
    const resolvedHi = getHindiCategoryName(trimmedName, data.nameHi);

    if (isDbConnected()) {
      const existing = await CategoryModel.findOne({
        name: new RegExp(`^${escapeRegex(trimmedName)}$`, 'i'),
      });
      if (existing) {
        throw new Error(`Category "${trimmedName}" already exists.`);
      }
      const slugTaken = await CategoryModel.findOne({ slug }).lean();
      if (slugTaken) {
        slug = `${slug}-${Date.now().toString(36)}`;
      }
      const cover = data.coverImage?.trim() || '';
      const doc = await CategoryModel.create({
        name: trimmedName,
        nameHi: resolvedHi,
        slug,
        description: data.description?.trim() || '',
        coverImage: cover,
        images: [],
        cloudinaryPublicId: data.cloudinaryPublicId || '',
        order: Number(data.order) || 0,
        isActive: true,
      });
      const obj = doc.toObject();
      return {
        ...obj,
        _id: doc._id.toString(),
        id: doc._id.toString(),
        images: Array.isArray(obj.images) ? obj.images : [],
        productCount: 0,
        photoCount: cover ? 1 : 0,
      };
    }

    const db = readLocalDB();
    if (db.categories.some((c) => c.name.toLowerCase() === trimmedName.toLowerCase())) {
      throw new Error(`Category "${trimmedName}" already exists.`);
    }
    if (db.categories.some((c) => c.slug && c.slug.toLowerCase() === slug.toLowerCase())) {
      slug = `${slug}-${Date.now().toString(36)}`;
    }
    const id = `cat_${Date.now()}`;
    const cover = data.coverImage?.trim() || '';
    const created = {
      _id: id,
      id,
      name: trimmedName,
      nameHi: resolvedHi,
      slug,
      description: data.description?.trim() || '',
      coverImage: cover,
      images: [] as string[],
      cloudinaryPublicId: data.cloudinaryPublicId || '',
      order: Number(data.order) || 0,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.categories.push(created);
    writeLocalDB(db);
    return { ...created, productCount: 0, photoCount: cover ? 1 : 0 };
  }

  static async updateCategory(
    id: string,
    data: {
      name?: string;
      nameHi?: string;
      description?: string;
      coverImage?: string;
      cloudinaryPublicId?: string;
      order?: number;
      isActive?: boolean;
    }
  ): Promise<any | null> {
    await ensureWritableReady();

    if (isDbConnected()) {
      let existing: any = null;
      if (id.match(/^[0-9a-fA-F]{24}$/)) {
        existing = await CategoryModel.findById(id);
      }
      if (!existing) {
        existing = await CategoryModel.findOne({ slug: id.toLowerCase() });
      }
      if (!existing) return null;

      const oldName = existing.name;
      if (data.name !== undefined && data.name.trim()) {
        const trimmed = data.name.trim();
        const dup = await CategoryModel.findOne({
          _id: { $ne: existing._id },
          name: new RegExp(`^${escapeRegex(trimmed)}$`, 'i'),
        });
        if (dup) throw new Error(`Category "${trimmed}" already exists.`);
        existing.name = trimmed;
        existing.slug = trimmed
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)+/g, '');
      }
      if (data.nameHi !== undefined) existing.nameHi = data.nameHi.trim();
      if (data.description !== undefined) existing.description = data.description.trim();
      if (data.coverImage !== undefined) existing.coverImage = data.coverImage.trim();
      if (data.cloudinaryPublicId !== undefined) existing.cloudinaryPublicId = data.cloudinaryPublicId;
      if (data.order !== undefined) existing.order = Number(data.order) || 0;
      if (data.isActive !== undefined) existing.isActive = Boolean(data.isActive);

      await existing.save();

      // Keep product categoryName synchronized if category was renamed
      if (existing.name !== oldName) {
        await ProductModel.updateMany(
          { $or: [{ category: existing._id.toString() }, { categoryName: oldName }] },
          { $set: { categoryName: existing.name, category: existing._id.toString() } }
        );
      }

      const obj = existing.toObject();
      return {
        ...obj,
        _id: existing._id.toString(),
        id: existing._id.toString(),
        nameHi: getHindiCategoryName(obj.name, obj.nameHi),
      };
    }

    const db = readLocalDB();
    const idx = db.categories.findIndex(
      (c) => c._id === id || c.id === id || c.slug === id.toLowerCase()
    );
    if (idx === -1) return null;

    const cat = { ...db.categories[idx] };
    const oldName = cat.name;
    if (data.name !== undefined && data.name.trim()) {
      const trimmed = data.name.trim();
      const dup = db.categories.some(
        (c, i) => i !== idx && c.name.toLowerCase() === trimmed.toLowerCase()
      );
      if (dup) throw new Error(`Category "${trimmed}" already exists.`);
      cat.name = trimmed;
      cat.slug = trimmed
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '');
    }
    if (data.nameHi !== undefined) cat.nameHi = data.nameHi.trim();
    if (data.description !== undefined) cat.description = data.description.trim();
    if (data.coverImage !== undefined) cat.coverImage = data.coverImage.trim();
    if (data.cloudinaryPublicId !== undefined) cat.cloudinaryPublicId = data.cloudinaryPublicId;
    if (data.order !== undefined) cat.order = Number(data.order) || 0;
    if (data.isActive !== undefined) cat.isActive = Boolean(data.isActive);
    cat.updatedAt = new Date().toISOString();

    db.categories[idx] = cat;
    if (cat.name !== oldName) {
      db.products.forEach((p) => {
        if (p.category === cat._id || p.category === cat.id || p.categoryName === oldName) {
          p.categoryName = cat.name;
          p.category = cat._id || cat.id;
        }
      });
    }
    writeLocalDB(db);
    return { ...cat, id: cat._id || cat.id, nameHi: getHindiCategoryName(cat.name, cat.nameHi) };
  }

  static async deleteCategory(
    id: string,
    options: { photoAction?: 'move' | 'delete'; targetCategoryId?: string } = {}
  ): Promise<{ success: boolean; reallocatedCount: number; deletedPhotosCount: number; removedUrls: string[] }> {
    await ensureWritableReady();
    const photoAction = options.photoAction === 'delete' ? 'delete' : 'move';
    const targetCategoryId = options.targetCategoryId?.trim() || '';

    if (isDbConnected()) {
      let cat: any = null;
      if (id.match(/^[0-9a-fA-F]{24}$/)) {
        cat = await CategoryModel.findById(id);
      }
      if (!cat) {
        cat = await CategoryModel.findOne({ slug: id.toLowerCase() });
      }
      if (!cat) throw new Error('Category not found');

      const catIdStr = cat._id.toString();
      const directImages: string[] = Array.isArray(cat.images) ? [...cat.images] : [];
      const removedUrls: string[] = [];

      if (photoAction === 'delete') {
        const productsToRemove = await ProductModel.find({
          $or: [{ category: catIdStr }, { categoryName: cat.name }],
        }).lean();

        productsToRemove.forEach((p: any) => {
          if (Array.isArray(p.images)) {
            p.images.forEach((u: string) => u && removedUrls.push(u));
          } else if (p.imageUrl) {
            removedUrls.push(p.imageUrl);
          }
        });
        directImages.forEach((u) => u && removedUrls.push(u));
        if (cat.coverImage) removedUrls.push(cat.coverImage);

        const delRes = await ProductModel.deleteMany({
          $or: [{ category: catIdStr }, { categoryName: cat.name }],
        });
        await CategoryModel.findByIdAndDelete(cat._id);
        return {
          success: true,
          reallocatedCount: 0,
          deletedPhotosCount: directImages.length + delRes.deletedCount,
          removedUrls: Array.from(new Set(removedUrls)),
        };
      }

      // Move photos & products to target category (or Uncategorized fallback)
      let targetCat: any = null;
      if (targetCategoryId && targetCategoryId !== catIdStr) {
        if (targetCategoryId.match(/^[0-9a-fA-F]{24}$/)) {
          targetCat = await CategoryModel.findById(targetCategoryId);
        }
        if (!targetCat) {
          targetCat = await CategoryModel.findOne({ slug: targetCategoryId.toLowerCase() });
        }
      }

      if (!targetCat || targetCat._id.toString() === catIdStr) {
        targetCat = await CategoryModel.findOne({ name: 'Uncategorized' });
        if (!targetCat) {
          targetCat = await CategoryModel.create({
            name: 'Uncategorized',
            nameHi: 'अन्य',
            slug: 'uncategorized',
            description: 'Archived products from deleted categories',
            order: 999,
            isActive: true,
          });
        }
      }

      if (directImages.length > 0) {
        const targetImgs: string[] = Array.isArray(targetCat.images) ? [...targetCat.images] : [];
        directImages.forEach((u) => {
          if (u && !targetImgs.includes(u)) targetImgs.push(u);
        });
        targetCat.images = targetImgs;
        await targetCat.save();
      }

      const updateResult = await ProductModel.updateMany(
        { $or: [{ category: catIdStr }, { categoryName: cat.name }] },
        {
          $set: {
            category: targetCat._id.toString(),
            categoryName: targetCat.name,
          },
        }
      );

      await CategoryModel.findByIdAndDelete(cat._id);
      return {
        success: true,
        reallocatedCount: updateResult.modifiedCount + directImages.length,
        deletedPhotosCount: 0,
        removedUrls: [],
      };
    }

    const db = readLocalDB();
    const catIndex = db.categories.findIndex(
      (c) => c._id === id || c.id === id || c.slug === id.toLowerCase()
    );
    if (catIndex === -1) throw new Error('Category not found');
    const cat = db.categories[catIndex];
    const catIdStr = cat._id || cat.id;
    const directImages: string[] = Array.isArray(cat.images) ? [...cat.images] : [];
    const removedUrls: string[] = [];

    if (photoAction === 'delete') {
      let deletedProducts = 0;
      db.products = db.products.filter((p) => {
        const matches = p.category === catIdStr || p.categoryName === cat.name;
        if (matches) {
          deletedProducts++;
          if (Array.isArray(p.images)) p.images.forEach((u: string) => u && removedUrls.push(u));
          else if (p.imageUrl) removedUrls.push(p.imageUrl);
          return false;
        }
        return true;
      });
      directImages.forEach((u) => u && removedUrls.push(u));
      if (cat.coverImage) removedUrls.push(cat.coverImage);

      db.categories.splice(catIndex, 1);
      writeLocalDB(db);
      return {
        success: true,
        reallocatedCount: 0,
        deletedPhotosCount: directImages.length + deletedProducts,
        removedUrls: Array.from(new Set(removedUrls)),
      };
    }

    let targetCat = targetCategoryId
      ? db.categories.find(
          (c) =>
            (c._id === targetCategoryId ||
              c.id === targetCategoryId ||
              c.slug === targetCategoryId.toLowerCase()) &&
            c._id !== catIdStr &&
            c.id !== catIdStr
        )
      : null;

    if (!targetCat) {
      targetCat = db.categories.find((c) => c.name.toLowerCase() === 'uncategorized');
      if (!targetCat) {
        targetCat = {
          _id: 'cat_uncategorized',
          id: 'cat_uncategorized',
          name: 'Uncategorized',
          nameHi: 'अन्य',
          slug: 'uncategorized',
          description: 'Archived products from deleted categories',
          images: [],
          order: 999,
          isActive: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        db.categories.push(targetCat);
      }
    }

    if (directImages.length > 0) {
      targetCat.images = Array.isArray(targetCat.images) ? targetCat.images : [];
      directImages.forEach((u) => {
        if (u && !targetCat.images.includes(u)) targetCat.images.push(u);
      });
    }

    let reallocated = directImages.length;
    db.products.forEach((p) => {
      if (p.category === catIdStr || p.categoryName === cat.name) {
        p.category = targetCat._id || targetCat.id;
        p.categoryName = targetCat.name;
        reallocated++;
      }
    });

    db.categories.splice(catIndex, 1);
    writeLocalDB(db);
    return {
      success: true,
      reallocatedCount: reallocated,
      deletedPhotosCount: 0,
      removedUrls: [],
    };
  }

  // --- PRODUCTS ---

  static async getProducts(
    filter: {
      category?: string;
      search?: string;
      finish?: string;
      page?: number;
      limit?: number;
    } = {}
  ): Promise<{ products: any[]; total: number; page: number; limit: number; totalPages: number }> {
    await ensureReady();
    const page = Math.max(1, filter.page || 1);
    const limit = Math.max(1, Math.min(10000, filter.limit || 1000));

    if (isDbConnected()) {
      const andClauses: any[] = [];

      if (filter.category && filter.category !== 'All') {
        const cat = await this.getCategoryById(filter.category);
        if (cat) {
          andClauses.push({
            $or: [
              { category: cat.id },
              { categoryName: new RegExp(`^${escapeRegex(cat.name)}$`, 'i') },
            ],
          });
        } else {
          andClauses.push({
            categoryName: new RegExp(`^${escapeRegex(filter.category)}$`, 'i'),
          });
        }
      }

      if (filter.search && filter.search.trim()) {
        const safeTerm = escapeRegex(filter.search.trim());
        andClauses.push({
          $or: [
            { title: { $regex: safeTerm, $options: 'i' } },
            { description: { $regex: safeTerm, $options: 'i' } },
            { finish: { $regex: safeTerm, $options: 'i' } },
            { categoryName: { $regex: safeTerm, $options: 'i' } },
          ],
        });
      }

      if (filter.finish && filter.finish !== 'all') {
        andClauses.push({
          finish: { $regex: escapeRegex(filter.finish), $options: 'i' },
        });
      }

      const query = andClauses.length > 0 ? { $and: andClauses } : {};
      const total = await ProductModel.countDocuments(query);
      const docs = await ProductModel.find(query)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean();

      return {
        products: docs.map((d: any) => ({
          ...d,
          _id: d._id.toString(),
          id: d._id.toString(),
          images:
            Array.isArray(d.images) && d.images.length > 0
              ? d.images
              : d.imageUrl
              ? [d.imageUrl]
              : [],
        })),
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      };
    }

    const db = readLocalDB();
    let list = [...db.products];

    if (filter.category && filter.category !== 'All') {
      const cat = db.categories.find(
        (c) =>
          c._id === filter.category ||
          c.id === filter.category ||
          c.name.toLowerCase() === filter.category!.toLowerCase() ||
          c.slug === filter.category!.toLowerCase()
      );
      const matchId = cat ? cat._id || cat.id : filter.category;
      const matchName = cat ? cat.name.toLowerCase() : filter.category.toLowerCase();
      list = list.filter(
        (p) =>
          p.categoryName?.toLowerCase() === matchName ||
          (p.category === matchId && (!p.categoryName || p.categoryName.toLowerCase() === matchName))
      );
    }

    if (filter.search && filter.search.trim()) {
      const term = filter.search.trim().toLowerCase();
      list = list.filter(
        (p) =>
          (p.title && p.title.toLowerCase().includes(term)) ||
          (p.description && p.description.toLowerCase().includes(term)) ||
          (p.finish && p.finish.toLowerCase().includes(term)) ||
          (p.categoryName && p.categoryName.toLowerCase().includes(term))
      );
    }

    if (filter.finish && filter.finish !== 'all') {
      const fTerm = filter.finish.toLowerCase();
      list = list.filter((p) => p.finish && p.finish.toLowerCase().includes(fTerm));
    }

    list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const total = list.length;
    const startIndex = (page - 1) * limit;
    const paginated = list.slice(startIndex, startIndex + limit);

    return {
      products: paginated.map((p) => ({
        ...p,
        id: p._id || p.id,
        images:
          Array.isArray(p.images) && p.images.length > 0
            ? p.images
            : p.imageUrl
            ? [p.imageUrl]
            : [],
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  static async getProductById(id: string): Promise<any | null> {
    await ensureReady();
    if (!id || typeof id !== 'string') return null;

    if (isDbConnected()) {
      if (!id.match(/^[0-9a-fA-F]{24}$/)) return null;
      const doc: any = await ProductModel.findById(id).lean();
      if (!doc) return null;
      return {
        ...doc,
        _id: doc._id.toString(),
        id: doc._id.toString(),
        images:
          Array.isArray(doc.images) && doc.images.length > 0
            ? doc.images
            : doc.imageUrl
            ? [doc.imageUrl]
            : [],
      };
    }

    const db = readLocalDB();
    const p = db.products.find((item) => item._id === id || item.id === id);
    if (!p) return null;
    return {
      ...p,
      id: p._id || p.id,
      images:
        Array.isArray(p.images) && p.images.length > 0 ? p.images : p.imageUrl ? [p.imageUrl] : [],
    };
  }

  static async createProduct(data: Partial<IProduct>): Promise<any> {
    await ensureWritableReady();
    let categoryName = data.categoryName || '';
    let categoryId = data.category || '';

    const cat = await this.getCategoryById(categoryId || categoryName);
    if (cat) {
      categoryId = cat.id;
      categoryName = cat.name;
    }

    let images: string[] = [];
    if (Array.isArray(data.images) && data.images.length > 0) {
      images = data.images.filter((img) => typeof img === 'string' && img.trim());
    } else if (data.imageUrl && data.imageUrl.trim()) {
      images = [data.imageUrl.trim()];
    }

    const primaryImageUrl = (images.length > 0 ? images[0] : data.imageUrl || '').trim();

    if (isDbConnected()) {
      const doc = await ProductModel.create({
        title: data.title?.trim() || 'Untitled Specimen',
        description: data.description?.trim() || '',
        category: categoryId,
        categoryName: categoryName || 'Uncategorized',
        imageUrl: primaryImageUrl,
        images,
        cloudinaryPublicId: data.cloudinaryPublicId || '',
        finish: data.finish || 'Polished',
        thickness: data.thickness || '18mm',
        origin: data.origin || 'Bistan Yard',
        quantity: data.quantity?.trim() || '',
        inStock: data.inStock !== undefined ? Boolean(data.inStock) : true,
        isFeatured: data.isFeatured !== undefined ? Boolean(data.isFeatured) : false,
      });
      const obj = doc.toObject();
      return { ...obj, _id: doc._id.toString(), id: doc._id.toString() };
    }

    const db = readLocalDB();
    const id = `prod_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const newProd = {
      _id: id,
      id,
      title: data.title?.trim() || 'Untitled Specimen',
      description: data.description?.trim() || '',
      category: categoryId,
      categoryName: categoryName || 'Uncategorized',
      imageUrl: primaryImageUrl,
      images,
      cloudinaryPublicId: data.cloudinaryPublicId || '',
      finish: data.finish || 'Polished',
      thickness: data.thickness || '18mm',
      origin: data.origin || 'Bistan Yard',
      quantity: data.quantity?.trim() || '',
      inStock: data.inStock !== undefined ? Boolean(data.inStock) : true,
      isFeatured: data.isFeatured !== undefined ? Boolean(data.isFeatured) : false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.products.unshift(newProd);
    writeLocalDB(db);
    return newProd;
  }

  static async updateProduct(id: string, data: Partial<IProduct>): Promise<any | null> {
    await ensureWritableReady();

    const safeUpdate: Record<string, any> = {};
    if (data.title !== undefined) safeUpdate.title = String(data.title).trim();
    if (data.description !== undefined) safeUpdate.description = String(data.description).trim();
    if (data.finish !== undefined) safeUpdate.finish = String(data.finish).trim();
    if (data.thickness !== undefined) safeUpdate.thickness = String(data.thickness).trim();
    if (data.origin !== undefined) safeUpdate.origin = String(data.origin).trim();
    if (data.quantity !== undefined) safeUpdate.quantity = String(data.quantity).trim();
    if (data.inStock !== undefined) safeUpdate.inStock = Boolean(data.inStock);
    if (data.isFeatured !== undefined) safeUpdate.isFeatured = Boolean(data.isFeatured);
    if (data.cloudinaryPublicId !== undefined)
      safeUpdate.cloudinaryPublicId = String(data.cloudinaryPublicId);

    if (data.category || data.categoryName) {
      const cat = await this.getCategoryById(data.category || data.categoryName || '');
      if (cat) {
        safeUpdate.category = cat.id;
        safeUpdate.categoryName = cat.name;
      } else if (data.categoryName) {
        safeUpdate.categoryName = String(data.categoryName).trim();
      }
    }

    if (Array.isArray(data.images)) {
      const cleaned = data.images.filter((img) => typeof img === 'string' && img.trim());
      if (cleaned.length > 0) {
        safeUpdate.images = cleaned;
        safeUpdate.imageUrl = data.imageUrl && data.imageUrl.trim() ? data.imageUrl.trim() : cleaned[0];
      }
    } else if (data.imageUrl && data.imageUrl.trim()) {
      safeUpdate.imageUrl = data.imageUrl.trim();
    }

    if (isDbConnected()) {
      if (!id.match(/^[0-9a-fA-F]{24}$/)) return null;
      const updated: any = await ProductModel.findByIdAndUpdate(
        id,
        { $set: safeUpdate },
        { new: true, runValidators: true }
      ).lean();
      return updated ? { ...updated, _id: updated._id.toString(), id: updated._id.toString() } : null;
    }

    const db = readLocalDB();
    const idx = db.products.findIndex((p) => p._id === id || p.id === id);
    if (idx === -1) return null;

    const current = db.products[idx];
    const merged = {
      ...current,
      ...safeUpdate,
      updatedAt: new Date().toISOString(),
    };
    if (merged.images && merged.images.length > 0 && !safeUpdate.imageUrl) {
      merged.imageUrl = merged.images[0];
    }
    db.products[idx] = merged;
    writeLocalDB(db);
    return { ...merged, id: merged._id || merged.id };
  }

  static async deleteProduct(id: string): Promise<any | null> {
    await ensureWritableReady();

    if (isDbConnected()) {
      if (!id.match(/^[0-9a-fA-F]{24}$/)) return null;
      const doc: any = await ProductModel.findByIdAndDelete(id).lean();
      return doc ? { ...doc, _id: doc._id.toString(), id: doc._id.toString() } : null;
    }

    const db = readLocalDB();
    const idx = db.products.findIndex((p) => p._id === id || p.id === id);
    if (idx === -1) return null;
    const [deleted] = db.products.splice(idx, 1);
    writeLocalDB(db);
    return { ...deleted, id: deleted._id || deleted.id };
  }

  // --- DASHBOARD METRICS ---

  static async getDashboardStats() {
    const categories = await this.getCategories();
    const productsRes = await this.getProducts({ limit: 10000 });
    const allProducts = productsRes.products;

    const totalCategories = categories.length;
    const totalProducts = allProducts.length;

    // Count all unique uploaded photos across products and category covers
    const photoSet = new Set<string>();
    allProducts.forEach((p: any) => {
      if (Array.isArray(p.images) && p.images.length > 0) {
        p.images.forEach((u: string) => {
          if (u && u.trim()) photoSet.add(u.trim());
        });
      } else if (p.imageUrl && p.imageUrl.trim()) {
        photoSet.add(p.imageUrl.trim());
      }
    });
    categories.forEach((c: any) => {
      if (c.coverImage && c.coverImage.trim()) photoSet.add(c.coverImage.trim());
      if (Array.isArray(c.images)) {
        c.images.forEach((u: string) => {
          if (typeof u === 'string' && u.trim()) photoSet.add(u.trim());
        });
      }
    });

    let populatedCategories = 0;
    let emptyCategories = 0;

    categories.forEach((cat) => {
      if ((cat.productCount || 0) > 0) {
        populatedCategories++;
      } else {
        emptyCategories++;
      }
    });

    const categoryDistribution = categories.map((cat) => ({
      id: cat.id,
      name: cat.name,
      nameHi: cat.nameHi,
      productCount: cat.productCount || 0,
      coverImage: cat.coverImage,
    }));

    return {
      totalCategories,
      totalProducts,
      totalPhotos: photoSet.size,
      populatedCategories,
      emptyCategories,
      coveragePercentage:
        totalCategories > 0 ? Math.round((populatedCategories / totalCategories) * 100) : 0,
      categoryDistribution,
    };
  }

  static async getRecentUploads(limit: number = 8) {
    const res = await this.getProducts({ limit });
    return res.products;
  }

  // --- SHOP SETTINGS ---

  static async getShopSettings(): Promise<any> {
    await ensureReady();

    const normalizeSettings = (raw: any) => {
      const merged = {
        ...INITIAL_SHOP_SETTINGS,
        ...(raw || {}),
      };
      merged.slideshowImages = (
        Array.isArray(merged.slideshowImages) ? merged.slideshowImages : INITIAL_SHOP_SETTINGS.slideshowImages
      )
        .map((s: any, idx: number) => ({
          ...s,
          url: String(s.url || '').trim(),
          alt: String(s.alt || '').trim(),
          title: String(s.title || '').trim(),
          description: String(s.description || '').trim(),
          enabled: s.enabled !== false,
          order: typeof s.order === 'number' ? s.order : idx,
          cloudinaryPublicId: String(s.cloudinaryPublicId || ''),
        }))
        .sort((a: any, b: any) => (a.order ?? 0) - (b.order ?? 0));
      return merged;
    };

    if (isDbConnected()) {
      let doc: any = await ShopSettingsModel.findOne().lean();
      if (!doc) {
        const created = await ShopSettingsModel.create(INITIAL_SHOP_SETTINGS);
        doc = created.toObject();
      }
      return normalizeSettings(doc);
    }

    const db = readLocalDB();
    if (!db.shopSettings) {
      db.shopSettings = INITIAL_SHOP_SETTINGS;
      writeLocalDB(db);
    }
    return normalizeSettings(db.shopSettings);
  }

  static async updateShopSettings(data: any): Promise<any> {
    await ensureWritableReady();

    const allowedStringFields = [
      'shopName',
      'shopNameEn',
      'locationShort',
      'ownerName',
      'ownerPhone',
      'secondaryContactName',
      'secondaryPhone',
      'address',
      'notice',
      'timings',
      'categoriesEyebrow',
      'categoriesHeading',
      'showroomEyebrow',
      'showroomHeading',
      'showroomDescription',
      'showroomBadge',
      'aboutHeading',
      'aboutDescriptionEn',
      'footerIntroEn',
      'footerIntroHi',
      'footerCopyright',
    ];

    const safeData: Record<string, any> = {};
    for (const key of allowedStringFields) {
      if (typeof data[key] === 'string') {
        safeData[key] = data[key].trim().slice(0, 1500);
      }
    }

    if (Array.isArray(data.slideshowImages)) {
      safeData.slideshowImages = data.slideshowImages.map((s: any, idx: number) => ({
        url: String(s.url || '').trim(),
        alt: String(s.alt || '').trim().slice(0, 300),
        title: String(s.title || '').trim().slice(0, 200),
        description: String(s.description || '').trim().slice(0, 500),
        enabled: s.enabled !== false,
        order: typeof s.order === 'number' ? s.order : idx,
        cloudinaryPublicId: String(s.cloudinaryPublicId || ''),
      }));
    }

    if (isDbConnected()) {
      let doc = await ShopSettingsModel.findOne();
      if (!doc) {
        doc = new ShopSettingsModel({ ...INITIAL_SHOP_SETTINGS, ...safeData });
      } else {
        Object.assign(doc, safeData);
      }
      await doc.save();
      return this.getShopSettings();
    }

    const db = readLocalDB();
    db.shopSettings = {
      ...INITIAL_SHOP_SETTINGS,
      ...(db.shopSettings || {}),
      ...safeData,
      updatedAt: new Date().toISOString(),
    };
    writeLocalDB(db);
    return this.getShopSettings();
  }
}

export default DataService;
