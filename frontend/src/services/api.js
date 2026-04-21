import axios from "axios";
import { supabase } from "./supabase";

const BASE_URL = process.env.REACT_APP_BACKEND_URL || "http://localhost:3001";

const apiClient = axios.create({ baseURL: BASE_URL });

apiClient.interceptors.request.use(async (config) => {
  const { data: { session } } = await supabase.auth.getSession();
  if (session?.access_token) {
    config.headers.Authorization = `Bearer ${session.access_token}`;
  }
  return config;
});

export const getProducts = (params) =>
  apiClient.get("/api/products", { params });

export const getProduct = (id) =>
  apiClient.get(`/api/products/${id}`);

export const createProduct = (formData) =>
  apiClient.post("/api/products", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });

export const updateProduct = (id, data) =>
  apiClient.patch(`/api/products/${id}`, data);

export const deleteProduct = (id) =>
  apiClient.delete(`/api/products/${id}`);

export const getSellerProducts = () =>
  apiClient.get("/api/products/mine");

export const createOrder = (payload) =>
  apiClient.post("/api/orders", payload);

export const getBuyerOrders = () =>
  apiClient.get("/api/orders/buyer");

export const getSellerOrders = () =>
  apiClient.get("/api/orders/seller");

export const updateOrderStatus = (id, status) =>
  apiClient.patch(`/api/orders/${id}/status`, { status });

export const getSellerProfile = () =>
  apiClient.get("/api/sellers/profile");

export const updateSellerProfile = (data) =>
  apiClient.post("/api/sellers/profile", data);