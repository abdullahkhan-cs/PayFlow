import axios from "axios";

const axiosClient = axios.create({
  baseURL: "http://localhost:5017/api",
});

axiosClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("payflow_token");
  console.log(`[axiosClient] Interceptor - URL: ${config.url}, Token exists: ${!!token}`);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default axiosClient;