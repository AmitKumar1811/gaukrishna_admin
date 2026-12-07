import React, { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import {
  FiMenu,
  FiSearch,
  FiBell,
  FiChevronDown,
  FiLock,
  FiLogOut,
  FiShoppingBag,
  FiUsers,
  FiPackage,
  FiCreditCard,
  FiAlertTriangle,
  FiRefreshCw,
  FiArrowRight,
  FiX,
} from "react-icons/fi";
import { logout } from "../store/authSlice";
import { toast } from "react-toastify";
import api from "../../services/AxiosInstance";
import { DASHBOARD } from "../../services/Admin/adminEndPoints";

const QUICK_NAV_ITEMS = [
  { label: "Dashboard Overview", keywords: "dashboard home stats analytics", path: "/" },
  { label: "Today's Completed Orders", keywords: "today completed paid orders", path: "/orders?dateRange=today&completionType=completed" },
  { label: "Today's Trying / Incomplete Orders", keywords: "today incomplete failed pending trying orders", path: "/orders?dateRange=today&completionType=incomplete" },
  { label: "Today's Orders (All)", keywords: "today orders recent", path: "/orders?dateRange=today" },
  { label: "All Orders", keywords: "orders shipments delhivery waybill", path: "/orders" },
  { label: "Today's Transactions", keywords: "today transactions payments cashfree", path: "/transactions?dateRange=today" },
  { label: "All Transactions", keywords: "transactions payments revenue", path: "/transactions" },
  { label: "Products Catalog", keywords: "products inventory stock sku", path: "/products" },
  { label: "Add New Product", keywords: "add create product", path: "/products/add" },
  { label: "Categories", keywords: "categories collection", path: "/categories" },
  { label: "Coupons & Discounts", keywords: "coupons promo discount", path: "/coupons" },
  { label: "Today's New Users", keywords: "today users customers signups", path: "/users?dateRange=today" },
  { label: "All Users", keywords: "users customers blocked", path: "/users" },
  { label: "Blogs & Articles", keywords: "blogs posts articles", path: "/blogs" },
  { label: "Support Inquiries", keywords: "support contact messages inquiries", path: "/contact-us" },
  { label: "Change Password", keywords: "change password security account", path: "/change-password" },
];

export default function Header({ onMenuClick }) {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const location = useLocation();
  const user = useSelector((state) => state.auth.user);

  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [localSearch, setLocalSearch] = useState("");
  const [avatarError, setAvatarError] = useState(false);

  const [notifStats, setNotifStats] = useState(null);
  const [notifLoading, setNotifLoading] = useState(false);

  const menuRef = useRef(null);
  const notifRef = useRef(null);
  const searchRef = useRef(null);
  const searchInputRef = useRef(null);

  const fetchAlertSummary = useCallback(async () => {
    setNotifLoading(true);
    try {
      const response = await api.get(DASHBOARD);
      setNotifStats(response.data?.data || null);
    } catch {
      // Keep header quiet if network fails intermittently
    } finally {
      setNotifLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAlertSummary();
  }, [fetchAlertSummary]);

  useEffect(() => {
    setIsSearchOpen(false);
    setIsProfileMenuOpen(false);
    setIsNotifOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsProfileMenuOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setIsNotifOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setIsSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (
        event.key === "/" &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || "")
      ) {
        event.preventDefault();
        searchInputRef.current?.focus();
        setIsSearchOpen(true);
      } else if (event.key === "Escape") {
        setIsSearchOpen(false);
        setIsNotifOpen(false);
        setIsProfileMenuOpen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  const filteredPages = useMemo(() => {
    const q = localSearch.trim().toLowerCase();
    if (!q) return QUICK_NAV_ITEMS.slice(0, 6);
    return QUICK_NAV_ITEMS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q)
    ).slice(0, 6);
  }, [localSearch]);

  const navigateWithQuery = (path) => {
    setIsSearchOpen(false);
    setLocalSearch("");
    navigate(path);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = localSearch.trim();
    if (!q) {
      setIsSearchOpen(true);
      return;
    }
    const exactPage = QUICK_NAV_ITEMS.find(
      (item) => item.label.toLowerCase() === q.toLowerCase()
    );
    if (exactPage) {
      navigateWithQuery(exactPage.path);
      return;
    }
    navigateWithQuery(`/orders?search=${encodeURIComponent(q)}`);
  };

  const handleLogout = () => {
    try {
      dispatch(logout());
      toast.success("Logged out successfully");
      navigate("/login");
    } catch (err) {
      console.error(err);
      toast.error("Failed to logout.");
    }
  };

  const lowStockProducts = notifStats?.lowStockProducts || [];
  const todayOrders = notifStats?.todayOrders || 0;
  const todayUsers = notifStats?.todayUsers || 0;
  const todayRevenue = notifStats?.todayRevenue || 0;
  const alertCount = lowStockProducts.length + (todayOrders > 0 ? 1 : 0);

  return (
    <header className="w-full h-20 flex items-center justify-between px-4 sm:px-6 bg-white/85 backdrop-blur-xl border-b border-slate-200 sticky top-0 z-20">
      {/* Left: Menu Toggle + Quick Search */}
      <div className="flex items-center gap-4 sm:gap-6 flex-1">
        <button
          onClick={onMenuClick}
          aria-label="Toggle menu"
          className="text-slate-500 hover:text-brand-900 hover:bg-brand-50 p-2 rounded-lg transition-colors cursor-pointer"
        >
          <FiMenu className="w-6 h-6 stroke-[2.5]" />
        </button>

        {/* Global Quick Search & Jump */}
        <div className="relative w-full max-w-md hidden md:block" ref={searchRef}>
          <form onSubmit={handleSearchSubmit} className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
              <FiSearch className="text-slate-400 w-4 h-4" />
            </div>
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search orders, products, users or jump to page..."
              className="w-full py-2.5 pl-10 pr-16 text-[13px] font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-full focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all placeholder:text-slate-400"
              value={localSearch}
              onFocus={() => setIsSearchOpen(true)}
              onChange={(e) => {
                setLocalSearch(e.target.value);
                setIsSearchOpen(true);
              }}
            />
            {localSearch ? (
              <button
                type="button"
                onClick={() => setLocalSearch("")}
                aria-label="Clear search"
                className="absolute inset-y-0 right-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <FiX className="w-4 h-4" />
              </button>
            ) : (
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400 bg-white border border-slate-200 px-1.5 py-0.5 rounded">
                /
              </span>
            )}
          </form>

          {isSearchOpen && (
            <div className="absolute left-0 right-0 top-[50px] bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden z-50">
              {localSearch.trim() && (
                <div className="p-2 border-b border-slate-100 bg-slate-50/60">
                  <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Search Records For "{localSearch.trim()}"
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      navigateWithQuery(`/orders?search=${encodeURIComponent(localSearch.trim())}`)
                    }
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-brand-50 hover:text-brand-800 transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <FiShoppingBag className="w-3.5 h-3.5 text-brand-600" />
                      Search Orders
                    </span>
                    <FiArrowRight className="w-3.5 h-3.5 text-slate-400" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      navigateWithQuery(`/products?search=${encodeURIComponent(localSearch.trim())}`)
                    }
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-brand-50 hover:text-brand-800 transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <FiPackage className="w-3.5 h-3.5 text-emerald-600" />
                      Search Products
                    </span>
                    <FiArrowRight className="w-3.5 h-3.5 text-slate-400" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      navigateWithQuery(`/users?search=${encodeURIComponent(localSearch.trim())}`)
                    }
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-brand-50 hover:text-brand-800 transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <FiUsers className="w-3.5 h-3.5 text-blue-600" />
                      Search Users
                    </span>
                    <FiArrowRight className="w-3.5 h-3.5 text-slate-400" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      navigateWithQuery(`/transactions?search=${encodeURIComponent(localSearch.trim())}`)
                    }
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-brand-50 hover:text-brand-800 transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <FiCreditCard className="w-3.5 h-3.5 text-amber-600" />
                      Search Transactions
                    </span>
                    <FiArrowRight className="w-3.5 h-3.5 text-slate-400" />
                  </button>
                </div>
              )}

              <div className="p-2">
                <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {localSearch.trim() ? "Matching Sections" : "Quick Navigation"}
                </p>
                {filteredPages.length === 0 ? (
                  <p className="px-3 py-2.5 text-xs text-slate-400">
                    Press Enter to search orders for "{localSearch.trim()}"
                  </p>
                ) : (
                  filteredPages.map((item) => (
                    <button
                      key={item.path}
                      type="button"
                      onClick={() => navigateWithQuery(item.path)}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-brand-800 transition-colors cursor-pointer"
                    >
                      <span>{item.label}</span>
                      <FiArrowRight className="w-3.5 h-3.5 text-slate-300" />
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right: Notifications + Profile */}
      <div className="flex items-center gap-3 sm:gap-4 relative">
        {/* Notifications Bell */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => {
              const nextOpen = !isNotifOpen;
              setIsNotifOpen(nextOpen);
              setIsProfileMenuOpen(false);
              if (nextOpen) fetchAlertSummary();
            }}
            aria-label="Store notifications"
            className="relative p-2 text-slate-500 hover:text-brand-900 hover:bg-brand-50 rounded-full transition-colors cursor-pointer"
          >
            <FiBell className="w-5 h-5 stroke-[2.2]" />
            {alertCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 flex items-center justify-center text-[10px] font-bold text-white bg-rose-500 border-2 border-white rounded-full">
                {alertCount > 9 ? "9+" : alertCount}
              </span>
            )}
          </button>

          {isNotifOpen && (
            <div className="absolute right-0 top-[52px] w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden z-50">
              <div className="px-4 py-3 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-800">Today & Store Alerts</h3>
                  <p className="text-[11px] text-slate-500">Live snapshot of today's activity & stock</p>
                </div>
                <button
                  type="button"
                  onClick={fetchAlertSummary}
                  disabled={notifLoading}
                  title="Refresh"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-brand-700 hover:bg-white transition-colors cursor-pointer"
                >
                  <FiRefreshCw className={`w-4 h-4 ${notifLoading ? "animate-spin" : ""}`} />
                </button>
              </div>

              <div className="p-3 space-y-2.5 max-h-96 overflow-y-auto">
                {/* Today's Activity */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsNotifOpen(false);
                      navigate("/orders?dateRange=today");
                    }}
                    className="p-3 rounded-xl bg-brand-50/70 hover:bg-brand-50 border border-brand-100 text-left transition-colors cursor-pointer"
                  >
                    <p className="text-[11px] font-bold text-brand-700">Today's Orders</p>
                    <p className="text-lg font-extrabold text-slate-900 mt-0.5">{todayOrders}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Paid: ₹{Number(todayRevenue || 0).toLocaleString("en-IN")}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsNotifOpen(false);
                      navigate("/users?dateRange=today");
                    }}
                    className="p-3 rounded-xl bg-blue-50/70 hover:bg-blue-50 border border-blue-100 text-left transition-colors cursor-pointer"
                  >
                    <p className="text-[11px] font-bold text-blue-700">New Users Today</p>
                    <p className="text-lg font-extrabold text-slate-900 mt-0.5">{todayUsers}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">View today signups</p>
                  </button>
                </div>

                {/* Low Stock Alerts */}
                <div className="pt-1">
                  <div className="flex items-center justify-between px-1 mb-1.5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      <FiAlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                      Low Stock Products ({lowStockProducts.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setIsNotifOpen(false);
                        navigate("/products");
                      }}
                      className="text-[11px] font-bold text-brand-700 hover:underline cursor-pointer"
                    >
                      All Products
                    </button>
                  </div>

                  {lowStockProducts.length === 0 ? (
                    <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-100 text-xs font-medium text-emerald-700">
                      All products have healthy stock levels (10+ units).
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {lowStockProducts.slice(0, 5).map((item) => (
                        <button
                          key={item._id}
                          type="button"
                          onClick={() => {
                            setIsNotifOpen(false);
                            if (item.slug) {
                              navigate(`/products/edit/${item.slug}`, { state: { product: item } });
                            } else {
                              navigate("/products");
                            }
                          }}
                          className="w-full flex items-center justify-between gap-3 p-2.5 rounded-xl border border-slate-100 hover:bg-slate-50 text-left transition-colors cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-800 truncate">{item.name}</p>
                            <p className="text-[11px] text-slate-400">₹{item.price}</p>
                          </div>
                          <span
                            className={`flex-shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              Number(item.stock) <= 0
                                ? "bg-rose-50 text-rose-700 border border-rose-200"
                                : "bg-amber-50 text-amber-700 border border-amber-200"
                            }`}
                          >
                            {Number(item.stock) <= 0 ? "Out of stock" : `${item.stock} left`}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="w-px h-6 bg-slate-200 mx-1 hidden sm:block"></div>

        {/* Profile Dropdown */}
        <div
          className="flex items-center gap-3 pl-2 pr-1 py-1 rounded-full cursor-pointer hover:bg-slate-50 transition-colors"
          onClick={() => {
            setIsProfileMenuOpen(!isProfileMenuOpen);
            setIsNotifOpen(false);
          }}
          ref={menuRef}
        >
          <div className="hidden sm:flex flex-col items-end">
            <span className="text-[13px] font-bold text-slate-700 leading-none">{user?.name || "Admin"}</span>
            <span className="text-[11px] font-medium text-slate-500 mt-1">
              {user?.email || "Super Admin"}
            </span>
          </div>

          <div className="relative w-10 h-10 rounded-full bg-brand-700 text-white border-2 border-white shadow-sm overflow-hidden flex items-center justify-center font-bold text-sm">
            {!avatarError && (user?.avatar || user?.photo) ? (
              <img
                src={user?.avatar || user?.photo}
                alt={user?.name || "Admin"}
                onError={() => setAvatarError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <span>{(user?.name || "A").charAt(0).toUpperCase()}</span>
            )}
          </div>
          <FiChevronDown className="w-4 h-4 text-slate-400" />

          {/* Dropdown Menu */}
          {isProfileMenuOpen && (
            <div className="absolute right-0 top-[60px] w-60 bg-white rounded-2xl shadow-card border border-slate-100 overflow-hidden z-50 animate-fade-in origin-top-right">
              <div className="px-4 py-3 bg-slate-50 border-b border-slate-100">
                <p className="text-sm font-bold text-slate-800 truncate">{user?.name || "Admin"}</p>
                <p className="text-xs text-slate-500 truncate">{user?.email || "Super Admin"}</p>
              </div>

              <div className="p-2">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsProfileMenuOpen(false);
                    navigate("/change-password");
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 text-[13px] font-semibold text-slate-600 hover:text-brand-900 hover:bg-brand-50 rounded-lg transition-colors cursor-pointer"
                >
                  <FiLock className="w-4 h-4" />
                  Change Password
                </button>

                <div className="h-px bg-slate-100 my-1"></div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleLogout();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 text-[13px] font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                >
                  <FiLogOut className="w-4 h-4" />
                  Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
