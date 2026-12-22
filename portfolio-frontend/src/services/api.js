import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor (ready for JWT injection)
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Helper to extract readable backend errors
export const getErrorMessage = (error, fallback = 'An unexpected error occurred') => {
  if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
    return 'Cannot connect to backend server at http://localhost:8080. Please ensure Spring Boot and MySQL are running.';
  }
  if (error.code === 'ECONNABORTED') {
    return 'Request timed out while waiting for market data provider.';
  }
  return (
    error.response?.data?.message ||
    error.response?.data?.error ||
    error.message ||
    fallback
  );
};

// Response interceptor
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = getErrorMessage(error);
    console.error('API Error:', message);
    return Promise.reject(error);
  }
);

export default api;
