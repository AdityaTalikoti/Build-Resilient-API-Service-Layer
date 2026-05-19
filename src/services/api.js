import axios from 'axios';

// Create axios instance using environment variable, falling back to FakeStoreAPI
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'https://fakestoreapi.com',
});

// Request Interceptor: Automatically attach the token if it exists in localStorage
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth_token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response Interceptor: Globally capture HTTP error statuses (401, 403, 5xx)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;

    if (status === 401) {
      console.warn("Global 401 handler triggered: Session expired or unauthorized.");
      // In a real application, you might redirect to login, clear local storage, etc.
    } else if (status === 403) {
      console.warn("Global 403 handler triggered: Forbidden access.");
    } else if (status >= 500) {
      console.error(`Global 5xx handler triggered: Server error with status code ${status}.`);
    } else {
      console.error("Global error handler triggered:", error.message || error);
    }

    return Promise.reject(error);
  }
);

/**
 * Shared Enrichment Helper
 * Centralizes the custom product properties mapping used across multiple screens
 */
export const enrichProduct = (p) => ({
  ...p,
  type: ['API', 'Template', 'CLI Tool', 'SDK', 'Plugin'][p.id % 5],
  pricing: p.id % 3 === 0 ? 'free' : 'paid',
  stars: (3.5 + (p.id % 15) / 10).toFixed(1),
  downloads: Math.floor(p.id * 847 + 1200),
  version: `v${Math.floor(p.id / 3) + 1}.${p.id % 10}.0`,
  language: ['TypeScript', 'Python', 'Go', 'Rust', 'JavaScript'][p.id % 5],
});

// Named API service functions
export const getProducts = () => 
  api.get('/products').then((res) => res.data);

export const getCategories = () => 
  api.get('/products/categories').then((res) => res.data);

export const getProductById = (id) => 
  api.get(`/products/${id}`).then((res) => res.data);

export const getProductsByCategory = (category) => 
  api.get(`/products/category/${category}`).then((res) => res.data);

export const addToCart = (userId, productId, quantity = 1) => 
  api.post('/carts', {
    userId,
    date: new Date().toISOString(),
    products: [{ productId, quantity }],
  }).then((res) => res.data);

export const getUserCart = (userId = 1) => 
  api.get(`/carts/user/${userId}`).then((res) => res.data);

export const removeCart = (cartId) => 
  api.delete(`/carts/${cartId}`).then((res) => res.data);

export const submitReview = (productId, rating = 5) => 
  api.post('/users', {
    productId,
    rating,
  }).then((res) => res.data);

export const getUserProfile = (userId = 1) => 
  api.get(`/users/${userId}`).then((res) => res.data);

export const updateUserProfile = (userId = 1, profileData) => 
  api.put(`/users/${userId}`, profileData).then((res) => res.data);

export default api;
