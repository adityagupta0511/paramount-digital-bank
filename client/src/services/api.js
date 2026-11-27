
import axios from "axios";

// Create Axios instance
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
  headers: {
    Accept: "application/json",
  },
});

// Keep CSRF token in memory (never in localStorage)
let csrfToken = null;
let csrfPromise = null;

// Get CSRF token from backend
export const getCsrfToken = async () => {
  if (csrfToken) {
    return csrfToken;
  }

  // Prevent multiple simultaneous CSRF requests
  if (!csrfPromise) {
    csrfPromise = api
      .get("/auth/csrf")
      .then((response) => {
        csrfToken = response.data?.data?.csrfToken;

        if (!csrfToken) {
          throw new Error("Unable to retrieve CSRF token");
        }

        return csrfToken;
      })
      .finally(() => {
        csrfPromise = null;
      });
  }

  return csrfPromise;
};

// Clear CSRF token from memory
export const clearCsrfToken = () => {
  csrfToken = null;
};

// Attach CSRF token to unsafe requests
api.interceptors.request.use(async (config) => {
  const method = config.method?.toLowerCase();

  const unsafeMethods = ["post", "put", "patch", "delete"];

  if (unsafeMethods.includes(method)) {
    const token = await getCsrfToken();

    config.headers["X-CSRF-Token"] = token;
  }

  return config;
});

// Centralized API error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      console.error(
        "API Error:",
        error.response.status,
        error.response.data?.message
      );
    } else if (error.request) {
      console.error("Network Error: Backend server is not responding.");
    } else {
      console.error("Request Error:", error.message);
    }

    return Promise.reject(error);
  }
);

export default api;
