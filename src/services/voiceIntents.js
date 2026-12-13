/**
 * Deterministic intent rules for the global KhetSaarthi AI voice assistant.
 *
 * Everything here is a pure function of (transcript, context) so the same rules
 * can be reasoned about and tested without a browser. Recognition itself lives
 * in VoiceAssistantContext, and every action is executed through the existing
 * application APIs — nothing is simulated here.
 */

export const VOICE_LANGUAGES = [
  { code: 'en', speech: 'en-IN', label: 'English' },
  { code: 'hi', speech: 'hi-IN', label: 'हिन्दी' },
  { code: 'mr', speech: 'mr-IN', label: 'मराठी' },
];

export function speechCodeFor(languageCode) {
  return VOICE_LANGUAGES.find((l) => l.code === languageCode)?.speech || 'en-IN';
}

// The roles the backend User model actually stores (server/models/User.js).
export const KNOWN_ROLES = ['farmer', 'buyer', 'admin'];

/**
 * Normalises a role coming from the API or the offline demo session.
 * Returns null when the value is missing or not one of the real roles, so a
 * broken value is never silently treated as a valid role.
 */
export function normalizeRole(role) {
  if (typeof role !== 'string') return null;
  const normalized = role.trim().toLowerCase();
  return KNOWN_ROLES.includes(normalized) ? normalized : null;
}

// Hindi / Marathi crop words that the browser recogniser returns instead of the
// English catalog names used by the API.
const CROP_ALIASES = {
  Tomato: ['tomato', 'tamatar', 'टमाटर', 'टोमॅटो'],
  Onion: ['onion', 'pyaz', 'प्याज', 'कांदा', 'कांदे'],
  Spinach: ['spinach', 'palak', 'पालक'],
  Pomegranate: ['pomegranate', 'anar', 'अनार', 'डाळिंब'],
  Okra: ['okra', 'bhindi', 'भिंडी', 'भेंडी'],
  Potato: ['potato', 'aloo', 'आलू', 'बटाटा', 'बटाटे'],
  Brinjal: ['brinjal', 'eggplant', 'baingan', 'बैंगन', 'वांगी', 'वांगे'],
  Cabbage: ['cabbage', 'patta gobi', 'पत्ता गोभी', 'कोबी'],
  Cauliflower: ['cauliflower', 'phool gobi', 'फूल गोभी', 'फुलकोबी'],
  Grapes: ['grapes', 'angur', 'अंगूर', 'द्राक्ष', 'द्राक्षे'],
  Sugarcane: ['sugarcane', 'ganna', 'गन्ना', 'ऊस'],
  Banana: ['banana', 'kela', 'केला', 'केळी'],
  Mango: ['mango', 'aam', 'आम', 'आंबा'],
  Chilli: ['chilli', 'chili', 'mirchi', 'मिर्च', 'मिरची'],
  Cucumber: ['cucumber', 'kheera', 'खीरा', 'काकडी'],
  Carrot: ['carrot', 'gajar', 'गाजर'],
  Wheat: ['wheat', 'gehun', 'गेहूं', 'गहू'],
  Rice: ['rice', 'paddy', 'chawal', 'चावल', 'भात', 'तांदूळ'],
};

const DEVANAGARI_DIGITS = {
  '०': '0',
  '१': '1',
  '२': '2',
  '३': '3',
  '४': '4',
  '५': '5',
  '६': '6',
  '७': '7',
  '८': '8',
  '९': '9',
};

const YES_WORDS = ['yes', 'yeah', 'confirm', 'ok', 'okay', 'do it', 'हाँ', 'हां', 'ठीक', 'हो', 'होय', 'करा'];
const NO_WORDS = ['no', 'cancel', 'stop', 'नहीं', 'नही', 'रद्द', 'नको', 'थांब'];

const DELETE_VERBS = ['delete', 'remove', 'हटाओ', 'हटा', 'डिलीट', 'मिटाओ', 'काढ', 'काढा', 'हटवा', 'काढून'];
const ADD_VERBS = ['add', 'create', 'new', 'जोड़', 'जोडा', 'नया', 'नई', 'नवीन', 'ॲड', 'ऐड'];
const UPDATE_VERBS = ['update', 'change', 'set', 'edit', 'बदल', 'बदला', 'अपडेट', 'कर', 'करा', 'ठेव'];
const PRICE_WORDS = ['price', 'rate', 'दाम', 'कीमत', 'भाव', 'रेट'];

export function normalizeTranscript(input) {
  if (typeof input !== 'string') return '';
  return input
    .toLowerCase()
    .replace(/[०-९]/g, (d) => DEVANAGARI_DIGITS[d] || d)
    .replace(/[.,!?;:"'`()\[\]{}]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractNumber(text) {
  const match = text.match(/(\d+(?:\.\d+)?)/);
  if (!match) return null;
  const value = Number(match[1]);
  return Number.isFinite(value) ? value : null;
}

function hasAny(text, words) {
  return words.some((word) => text.includes(word));
}

/**
 * Finds the crop a command is about.
 * Returns { crop } for one clear match, { ambiguous: [...] } for several, or {}.
 */
export function matchCrop(text, crops = []) {
  if (!Array.isArray(crops) || crops.length === 0) return {};

  const matches = [];
  crops.forEach((crop) => {
    const name = String(crop.cropName || '').toLowerCase();
    if (!name) return;

    const aliases = CROP_ALIASES[crop.cropName] || [];
    const hit =
      (name.length > 2 && text.includes(name)) ||
      aliases.some((alias) => text.includes(alias.toLowerCase()));

    if (hit) matches.push(crop);
  });

  const unique = matches.filter(
    (crop, index) => matches.findIndex((c) => c.id === crop.id) === index
  );

  if (unique.length === 1) return { crop: unique[0] };
  if (unique.length > 1) return { ambiguous: unique };
  return {};
}

const NAV_RULES = [
  {
    id: 'bachat',
    label: 'Bachat AI Studio',
    keywords: ['bachat', 'savings studio', 'बचत', 'बचत ai'],
    routes: { farmer: '/farmer/bachat-ai' },
  },
  {
    id: 'buyers',
    label: 'Find Buyers',
    keywords: ['buyer page', 'find buyers', 'find buyer', 'buyers', 'buyer', 'marketplace', 'market place', 'खरीदार', 'खरेदीदार', 'व्यापारी'],
    routes: { farmer: '/farmer/buyers', buyer: '/buyer/opportunities' },
  },
  {
    id: 'orders',
    label: 'Orders & Enquiries',
    keywords: ['orders', 'order', 'deals', 'deal', 'enquiries', 'enquiry', 'ऑर्डर', 'ऑर्डर्स', 'मागणी', 'व्यवहार', 'सौदा'],
    routes: { farmer: '/farmer/deals', buyer: '/buyer/enquiries' },
  },
  {
    id: 'payments',
    label: 'Earnings & Insights',
    keywords: ['payments', 'payment', 'earnings', 'earning', 'income', 'money', 'पेमेंट', 'भुगतान', 'कमाई', 'पैसा', 'उत्पन्न', 'जमा'],
    routes: { farmer: '/farmer/insights', buyer: '/buyer/dashboard' },
  },
  {
    id: 'insights',
    label: 'My Insights',
    keywords: ['insights', 'insight', 'analytics', 'reports', 'report', 'रिपोर्ट', 'विश्लेषण'],
    routes: { farmer: '/farmer/insights', buyer: '/buyer/dashboard', admin: '/admin/dashboard' },
  },
  {
    id: 'crops',
    label: 'My Farm / Crops',
    keywords: ['my crops', 'crops', 'crop', 'harvest', 'my farm', 'farm', 'फसल', 'फसलें', 'पीक', 'शेत', 'माझी शेती'],
    routes: { farmer: '/farmer/harvest', buyer: '/buyer/opportunities' },
  },
  {
    id: 'notifications',
    label: 'Notifications',
    keywords: ['notifications', 'notification', 'alerts', 'सूचना', 'नोटिफिकेशन', 'अधिसूचना'],
    routes: { farmer: '/farmer/notifications' },
  },
  {
    id: 'profile',
    label: 'Profile & Settings',
    keywords: [
      'profile',
      'settings',
      'my account',
      'account',
      'my details',
      'details',
      'प्रोफाइल',
      'प्रोफ़ाइल',
      'खाते',
      'माझी माहिती',
      'सेटिंग',
      'सेटिंग्ज',
    ],
    routes: { farmer: '/farmer/settings', buyer: '/buyer/profile', admin: '/admin/dashboard' },
  },
  {
    id: 'verifications',
    label: 'Farmer Verifications',
    keywords: ['verifications', 'verification', 'सत्यापन', 'पडताळणी'],
    routes: { admin: '/admin/verifications' },
  },
  {
    id: 'adminUsers',
    label: 'User Management',
    keywords: ['user management', 'users', 'उपयोगकर्ता', 'वापरकर्ते'],
    routes: { admin: '/admin/users' },
  },
  {
    id: 'dashboard',
    label: 'Dashboard',
    keywords: ['dashboard', 'home page', 'home', 'decide', 'डैशबोर्ड', 'डॅशबोर्ड', 'होम'],
    routes: { farmer: '/farmer/decide', buyer: '/buyer/dashboard', admin: '/admin/dashboard' },
  },
  {
    id: 'features',
    label: 'Features',
    keywords: ['features', 'feature', 'फीचर'],
    routes: { public: '/features' },
  },
  {
    id: 'about',
    label: 'About',
    keywords: ['about', 'बारे में', 'बद्दल'],
    routes: { public: '/about' },
  },
  {
    id: 'login',
    label: 'Sign in',
    keywords: ['login', 'log in', 'sign in', 'लॉगिन', 'साइन इन'],
    routes: { public: '/login' },
  },
  {
    id: 'register',
    label: 'Registration',
    keywords: ['register', 'sign up', 'registration', 'रजिस्टर', 'नोंदणी'],
    routes: { public: '/register' },
  },
];

function resolveRoute(rule, role) {
  if (!rule.routes) return null;
  return rule.routes[role] || rule.routes.public || null;
}

const NAV_RULES_BY_ID = NAV_RULES.reduce((acc, rule) => {
  acc[rule.id] = rule;
  return acc;
}, {});

/**
 * Single source of truth for "which page does this intent mean for this role".
 * Shared by the intent parser and the voice context so the dashboard, profile
 * and crop routes are never duplicated.
 */
export function resolveRolePath(intentId, role) {
  const rule = NAV_RULES_BY_ID[intentId];
  if (!rule) return null;
  return resolveRoute(rule, normalizeRole(role));
}

/**
 * Turns a transcript into one of:
 *   { type: 'navigate', path, label }
 *   { type: 'action', action: 'delete-crop' | 'update-crop-price' | 'add-crop' | 'update-profile', ... }
 *   { type: 'clarify', message }
 *   { type: 'confirm' | 'cancel' }
 *   { type: 'unknown', message }
 */
export function parseVoiceCommand(rawTranscript, { role = null, crops = [] } = {}) {
  const text = normalizeTranscript(rawTranscript);

  // Distinguish the three states that used to collapse into one unhelpful
  // answer: no session at all, a role we do not recognise, and a real role.
  const rawRole = typeof role === 'string' ? role.trim() : role;
  const activeRole = normalizeRole(rawRole);
  const signedOut = rawRole === null || rawRole === undefined || rawRole === '';
  const unknownRole = !signedOut && activeRole === null;

  if (!text) {
    return { type: 'unknown', message: 'I did not catch that. Please try again.' };
  }

  if (YES_WORDS.includes(text)) return { type: 'confirm' };
  if (NO_WORDS.includes(text)) return { type: 'cancel' };

  const wantsDelete = hasAny(text, DELETE_VERBS);
  const wantsAdd = hasAny(text, ADD_VERBS);
  const wantsPriceChange = hasAny(text, PRICE_WORDS) && hasAny(text, UPDATE_VERBS);
  const crop = matchCrop(text, crops);

  // --- Crop deletion (always requires explicit confirmation afterwards) ---
  if (wantsDelete && hasAny(text, ['crop', 'lot', 'फसल', 'पीक'])) {
    if (activeRole !== 'farmer') {
      return {
        type: 'clarify',
        message: signedOut
          ? 'Please sign in as a farmer to remove crop lots.'
          : unknownRole
          ? 'I could not recognise your account role. Please sign in again.'
          : 'Only a farmer account can remove crop lots.',
      };
    }
    if (crop.crop) {
      return { type: 'action', action: 'delete-crop', crop: crop.crop };
    }
    if (crop.ambiguous) {
      return {
        type: 'clarify',
        message: `Which crop should I remove? I can see ${crop.ambiguous
          .map((c) => c.cropName)
          .join(', ')}.`,
      };
    }
    return {
      type: 'clarify',
      message: 'I could not find that crop in your farm. Say "show my crops" to review the lots.',
    };
  }

  // --- Crop price update ---
  if (wantsPriceChange || (hasAny(text, PRICE_WORDS) && crop.crop)) {
    if (activeRole !== 'farmer') {
      return {
        type: 'clarify',
        message: signedOut
          ? 'Please sign in as a farmer to change crop prices.'
          : unknownRole
          ? 'I could not recognise your account role. Please sign in again.'
          : 'Only a farmer account can change crop prices.',
      };
    }
    if (!crop.crop) {
      return {
        type: 'clarify',
        message: 'Which crop price should I update? For example: "update tomato price to 30".',
      };
    }
    const value = extractNumber(text);
    if (!value || value <= 0) {
      return {
        type: 'clarify',
        message: `What price per kg should I set for ${crop.crop.cropName}? For example: "${crop.crop.cropName} price 30".`,
      };
    }
    return {
      type: 'action',
      action: 'update-crop-price',
      crop: crop.crop,
      price: value,
    };
  }

  // --- Add crop / update profile need form input, so we open the real form ---
  if (wantsAdd && hasAny(text, ['crop', 'lot', 'फसल', 'पीक'])) {
    if (activeRole !== 'farmer') {
      return {
        type: 'clarify',
        message: signedOut
          ? 'Please sign in as a farmer to add crops.'
          : unknownRole
          ? 'I could not recognise your account role. Please sign in again.'
          : 'Only a farmer account can add crop lots.',
      };
    }
    return { type: 'action', action: 'add-crop' };
  }
  if (hasAny(text, UPDATE_VERBS) && hasAny(text, ['profile', 'प्रोफाइल', 'प्रोफ़ाइल', 'settings', 'सेटिंग'])) {
    if (signedOut) {
      return { type: 'clarify', message: 'Please sign in to update your profile.' };
    }
    if (unknownRole) {
      return {
        type: 'clarify',
        message: 'I could not recognise your account role. Please sign in again.',
      };
    }
    return { type: 'action', action: 'update-profile' };
  }

  // --- Navigation ---
  for (const rule of NAV_RULES) {
    if (!hasAny(text, rule.keywords)) continue;

    const path = resolveRoute(rule, activeRole);
    if (path) return { type: 'navigate', path, label: rule.label };

    // No session: send the user to the existing login page instead of claiming
    // the page does not exist for them.
    if (signedOut) {
      return {
        type: 'navigate',
        path: '/login',
        label: 'the sign-in page',
        requiresAuth: true,
        message: `Please sign in to open ${rule.label}. Opening the sign-in page.`,
      };
    }

    // A role we do not recognise is a data problem, not a missing page.
    if (unknownRole) {
      return {
        type: 'clarify',
        message: `I could not recognise your account role, so I cannot open ${rule.label}. Please sign in again.`,
      };
    }

    return {
      type: 'clarify',
      message: `The ${rule.label} page is not available for your account role.`,
    };
  }

  return {
    type: 'unknown',
    message:
      'I can open your dashboard, crops, orders, payments or profile, and I can change a crop price or delete a crop. Please rephrase.',
  };
}
