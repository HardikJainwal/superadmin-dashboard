import axios from 'axios';
import { AuthManager } from '@/lib/auth-manager';


const CENTRAL_API_BASE = "http://api.devdoot.org";

const client = axios.create({
  baseURL: `${CENTRAL_API_BASE}/v1/api/admin`,
  headers: {
    // ngrok free tier shows an HTML warning page to browser requests without this
    'ngrok-skip-browser-warning': 'true',
  },
});

client.interceptors.request.use((config) => {
  const token = AuthManager.getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Mirrors backend DTO: only these keys are sent
const createPromoCodeDto = (data) => {
  const {
    code,
    discountType,
    discountAmount,
    minimumAmount,
    usage_limit,
    valid_from,
    valid_to,
    is_active,
    country_usage,
    visibility,
  } = data;

  return {
    code,
    discountType,
    discountAmount,
    minimumAmount,
    usage_limit,
    valid_from,
    valid_to,
    is_active,
    country_usage,
    visibility,
  };
};

// PATCH body: no valid_from, has description. undefined keys dropped by JSON.
const updatePromoCodeDto = (data) => {
  const {
    code,
    discountType,
    discountAmount,
    minimumAmount,
    usage_limit,
    valid_to,
    is_active,
    country_usage,
    visibility,
    description,
  } = data;

  return {
    code,
    discountType,
    discountAmount,
    minimumAmount,
    usage_limit,
    valid_to,
    is_active,
    country_usage,
    visibility,
    description,
  };
};

export const PromoCodeAPI = {
  // GET /v1/api/admin/promocode
  list: async ({ page = 1, limit = 10 } = {}) => {
    const res = await client.get('/promocode', { params: { page, limit } });
    return res.data;
  },

  // POST /v1/api/admin/promocode
  create: async (data) => {
    const res = await client.post('/promocode', createPromoCodeDto(data));
    return res.data;
  },

  // PATCH /v1/api/admin/promocode/:id
  update: async (id, data) => {
    const res = await client.patch(`/promocode/${id}`, updatePromoCodeDto(data));
    return res.data;
  },

  // PATCH /v1/api/admin/promocode/:id/activate
  activate: async (id) => {
    const res = await client.patch(`/promocode/${id}/activate`);
    return res.data;
  },

  // PATCH /v1/api/admin/promocode/:id/deactivate
  deactivate: async (id) => {
    const res = await client.patch(`/promocode/${id}/deactivate`);
    return res.data;
  },

  // DELETE /v1/api/admin/promocode/:id
  remove: async (id) => {
    const res = await client.delete(`/promocode/${id}`);
    return res.data;
  },
};