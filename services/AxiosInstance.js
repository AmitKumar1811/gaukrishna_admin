import axios from "axios";
import {
  lsGetAccess,
  lsGetRefresh,
  lsSetTokens,
  lsClearTokens,
} from "../src/store/authSlice";

// ── Base instance ─────────────────────────────────────────────────────────────
const BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  "https://backend-gau.onrender.com/api/v1";

const axiosInstance = axios.create({ baseURL: BASE_URL });

// ── Request interceptor ───────────────────────────────────────────────────────
// Attach Authorization header from localStorage (always up-to-date after
// a silent token refresh, without needing the Redux store here).
axiosInstance.interceptors.request.use(
  (config) => {
    const token = lsGetAccess();
    if (token) {
      config.headers["Authorization"] = `Bearer ${token}`;
    }

    if (config.data instanceof FormData) {
      // Let the browser set the correct multipart boundary automatically
      delete config.headers["Content-Type"];
    } else {
      config.headers["Content-Type"] = "application/json";
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// ── Token-refresh state ───────────────────────────────────────────────────────
// Single in-flight refresh promise shared across all concurrent 401 retries
// so we only call POST /admin/refresh once even if multiple requests fail.
let refreshPromise = null;

const doRefresh = async () => {
  const refreshToken = lsGetRefresh();
  if (!refreshToken) throw new Error("No refresh token");

  // Use a plain axios call (not axiosInstance) to avoid interceptor loops
  const { data } = await axios.post(`${BASE_URL}/admin/refresh`, {
    refreshToken,
  });

  const newAccess  = data.accessToken;
  const newRefresh = data.refreshToken ?? refreshToken; // server may or may not rotate

  // Persist new tokens
  lsSetTokens(newAccess, newRefresh);

  // Also update Redux store + redux-persist so the app stays in sync
  // We import the store lazily to avoid circular deps at module load time
  const { store }          = await import("../src/store/store");
  const { setCredentials } = await import("../src/store/authSlice");
  const currentUser = store.getState().auth?.user ?? null;
  store.dispatch(
    setCredentials({
      token:        newAccess,
      refreshToken: newRefresh,
      user:         currentUser,
    })
  );

  return newAccess;
};

// ── Response interceptor ──────────────────────────────────────────────────────
axiosInstance.interceptors.response.use(
  (response) => response,

  async (error) => {
    const originalRequest = error.config;

    const is401        = error.response?.status === 401;
    const alreadyRetried = originalRequest._retried;
    // Skip refresh for the refresh call itself to prevent infinite loops
    const isRefreshCall  = originalRequest.url?.includes("/admin/refresh");

    if (is401 && !alreadyRetried && !isRefreshCall) {
      originalRequest._retried = true;

      try {
        // Queue all concurrent 401s behind a single refresh
        if (!refreshPromise) {
          refreshPromise = doRefresh().finally(() => {
            refreshPromise = null;
          });
        }

        const newAccessToken = await refreshPromise;

        // Patch the failed request with the fresh token and retry
        originalRequest.headers["Authorization"] = `Bearer ${newAccessToken}`;
        return axiosInstance(originalRequest);
      } catch (refreshError) {
        // Refresh itself failed → clear credentials and send admin to login
        lsClearTokens();

        const { store }   = await import("../src/store/store");
        const { logout }  = await import("../src/store/authSlice");
        store.dispatch(logout());

        // Hard redirect so React Router state is fully reset
        window.location.replace("/login");
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default axiosInstance;
