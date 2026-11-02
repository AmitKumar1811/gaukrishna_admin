import { createSlice } from "@reduxjs/toolkit";

// ── localStorage helpers ──────────────────────────────────────────────────────
// Redux-Persist already handles rehydration, but we also mirror the tokens in
// plain localStorage keys so the Axios interceptor can read/write them without
// needing a store reference (avoids circular-import issues).

const LS_ACCESS  = "gk_access_token";
const LS_REFRESH = "gk_refresh_token";

export const lsGetAccess  = ()    => localStorage.getItem(LS_ACCESS);
export const lsGetRefresh = ()    => localStorage.getItem(LS_REFRESH);
export const lsSetTokens  = (a, r) => {
  localStorage.setItem(LS_ACCESS,  a);
  localStorage.setItem(LS_REFRESH, r);
};
export const lsClearTokens = () => {
  localStorage.removeItem(LS_ACCESS);
  localStorage.removeItem(LS_REFRESH);
};
// ─────────────────────────────────────────────────────────────────────────────

const initialState = {
  user: null,
  token: null,
  refreshToken: null,
  isAuthenticated: false,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setCredentials: (state, action) => {
      const { user, token, refreshToken } = action.payload;
      state.user          = user ?? state.user;
      state.token         = token;
      state.refreshToken  = refreshToken;
      state.isAuthenticated = true;
      // Mirror to localStorage for the Axios interceptor
      lsSetTokens(token, refreshToken);
    },
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.refreshToken = null;
      state.isAuthenticated = false;
      lsClearTokens();
    },
    setNumber: (state, action) => {
      state.number = action.payload;
    },
  },
});

export const { setCredentials, logout, setNumber } = authSlice.actions;
export default authSlice.reducer;
