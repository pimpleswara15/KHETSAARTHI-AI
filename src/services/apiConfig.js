
/**
 * API Configuration for KhetSaarthi AI.
 *
 * Development:
 *   Uses Vite's /api proxy to the local Express server.
 *
 * Production:
 *   Uses VITE_API_BASE_URL when configured.
 *   Falls back to same-origin /api when frontend and backend
 *   are served behind the same domain/reverse proxy.
 */

const configuredApiUrl = import.meta.env.VITE_API_BASE_URL?.trim();

const apiBaseUrl = (configuredApiUrl || '/api').replace(/\/+$/, '');

export const API_CONFIG = {
  baseUrl: apiBaseUrl,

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
