/**
 * API Configuration for KhetSaarthi AI Phase 2 (Node.js/Express + MongoDB Atlas + JWT).
 */
export const API_CONFIG = {
  baseUrl:
    import.meta.env.VITE_API_BASE_URL ||
    (import.meta.env.DEV ? '/api' : 'http://localhost:5000/api'),
  endpoints: {
    health: '/health',
    auth: {
      register: '/auth/register',
      login: '/auth/login',
      me: '/auth/me',
      profile: '/auth/profile',
    },
    crops: {
      create: '/crops',
      myCrops: '/crops/my-crops',
      byId: (id) => `/crops/${id}`,
    },
    verification: {
      myStatus: '/verification/my-status',
      submit: '/verification/submit',
      adminList: '/verification/admin/list',
      adminReview: (id) => `/verification/admin/${id}/review`,
    },
    buyer: {
      opportunities: '/buyer/opportunities',
      profile: '/buyer/profile',
      enquiries: '/buyer/enquiries',
      enquiryStatus: (id) => `/buyer/enquiries/${id}/status`,
    },
    intelligence: {
      overview: '/intelligence/overview',
      demandRadar: '/intelligence/demand-radar',
      surplusRescue: '/intelligence/surplus-rescue',
      harvestClock: '/intelligence/harvest-clock',
      buyerMatches: '/intelligence/buyer-matches',
      priceSimulator: '/intelligence/price-simulator',
      whatIf: '/intelligence/what-if',
      negotiationCoach: '/intelligence/negotiation-coach',
      profitLeaks: '/intelligence/profit-leaks',
      impactMeter: '/intelligence/impact-meter',
      copilot: '/intelligence/copilot',
      history: '/intelligence/history',
      enquiries: '/intelligence/enquiries',
      enquiryStatus: (id) => `/intelligence/enquiries/${id}/status`,
    },
  },
};
