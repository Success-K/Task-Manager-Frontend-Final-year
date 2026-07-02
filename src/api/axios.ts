import axios from "axios";

// Centralized axios instance
// BaseURL is the point to the Backend API server
console.log("***************Backend url*********Base URL:", import.meta.env.VITE_BACKEND_URL);
const apiClient = axios.create({
  // baseURL: "/api/v1",
  baseURL: `${import.meta.env.VITE_BACKEND_URL}/api`,
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor — attach auth token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("taskmanager_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor — handle errors globally
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("taskmanager_token");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export default apiClient;
