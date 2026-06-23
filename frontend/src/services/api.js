import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  headers: {
    Accept: 'application/json',
  },
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('asset-manager-token');
  if (token && token !== 'guest') {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
