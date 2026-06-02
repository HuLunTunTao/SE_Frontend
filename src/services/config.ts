const API_BASE = 'http://localhost:3000/api/v1';

export const apiConfig = {
  baseUrl: API_BASE,
  userPrefix: `${API_BASE}/user`,
  adminPrefix: `${API_BASE}/admin`,
  imagePrefix: `${API_BASE}/image`,
  timeout: 15000,
} as const;
