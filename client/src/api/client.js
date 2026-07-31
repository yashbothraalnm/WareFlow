import axios from "axios";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

let accessToken = null;

export function setAccessToken(token) {
  accessToken = token;
}

export function getAccessToken() {
  return accessToken;
}

export const api = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

let refreshPromise = null;

async function refreshAccessToken() {
  const res = await axios.post(`${BASE_URL}/auth/refresh`, {}, { withCredentials: true });
  const newToken = res.data.accessToken;
  setAccessToken(newToken);
  return newToken;
}

// A 401 from these endpoints just means "not logged in yet" — retrying a refresh
// here is what causes reload loops, so we skip it entirely for these paths.
const AUTH_ENDPOINTS = ["/auth/refresh", "/auth/login", "/auth/register"];
function isAuthEndpoint(url = "") {
  return AUTH_ENDPOINTS.some((path) => url.includes(path));
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;
    const url = originalRequest?.url || "";

    if (status === 401 && originalRequest && !originalRequest._retry && !isAuthEndpoint(url)) {
      originalRequest._retry = true;
      try {
        refreshPromise = refreshPromise || refreshAccessToken();
        const newToken = await refreshPromise;
        refreshPromise = null;
        originalRequest.headers = originalRequest.headers || {};
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        refreshPromise = null;
        setAccessToken(null);
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);
