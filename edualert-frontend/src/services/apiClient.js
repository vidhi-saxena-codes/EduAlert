import axios from "axios";

const API_ORIGIN = import.meta.env.VITE_API_ORIGIN || "http://localhost:5000";

const apiClient = axios.create({
  baseURL: API_ORIGIN,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json"
  }
});

apiClient.interceptors.response.use(
  response => response.data,
  error => {
    const message =
      error.response?.data?.message ||
      error.message ||
      "Unable to reach EduAlert backend server.";
    const wrapped = new Error(message);
    wrapped.status = error.response?.status;
    return Promise.reject(wrapped);
  }
);

export { API_ORIGIN };
export default apiClient;
