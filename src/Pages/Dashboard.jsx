import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../services/AxiosInstance";
import { DASHBOARD } from "../../services/Admin/adminEndPoints";
import { toast } from "react-toastify";
import Chart from "react-apexcharts";
import {
  FiUsers,
  FiPackage,
  FiGrid,
  FiDollarSign,
  FiRefreshCw,
  FiArrowRight,
  FiShoppingCart,
  FiCreditCard,
  FiUserPlus,
} from "react-icons/fi";

const Dashboard = () => {
  const navigate = useNavigate();
  const emptyStats = useMemo(
    () => ({
      counts: {
        totalUsers: 0,
        totalOrders: 0,
        totalProducts: 0,
        totalRevenue: 0,
        todayUsers: 0,
        todayOrders: 0,
        todayRevenue: 0,
        todayTransactions: 0,
        userGrowth: 0,
        orderGrowth: 0,
        revenueGrowth: 0,
      },
      lowStockProducts: [],
      recentOrders: [],
    }),
    []
  );

  const [stats, setStats] = useState(emptyStats);
  const [initialLoading, setInitialLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdatedAt, setLastUpdatedAt] = useState(null);
  const [trendRange, setTrendRange] = useState("weekly");
  const isMountedRef = useRef(true);

  const fetchDashboardStats = useCallback(async ({ silent = false } = {}) => {
    try {
      if (!silent) setRefreshing(true);
      const response = await api.get(DASHBOARD);

      if (!isMountedRef.current) return;

      setStats((prev) => ({ ...prev, ...(response?.data?.data || {}) }));
      setLastUpdatedAt(new Date());
    } catch (error) {
      console.error(error);
      if (!silent) toast.error("Failed to fetch dashboard stats");
    } finally {
      if (isMountedRef.current) {
        setInitialLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    fetchDashboardStats();
    return () => {
      isMountedRef.current = false;
    };
  }, [fetchDashboardStats]);

  const StatCard = ({ title, value, colorClass, icon: Icon, growth, onClick }) => (
    <div
      onClick={onClick}
      className={`bg-white p-6 rounded-2xl shadow-card border border-slate-100 flex items-center justify-between transition-all duration-300 hover:-translate-y-1 ${
        onClick ? "cursor-pointer hover:border-brand-200 hover:shadow-md" : ""
      }`}
    >
      <div>
        <h3 className="text-slate-500 text-sm font-semibold mb-1.5 tracking-wide uppercase">{title}</h3>
        <div className="flex items-baseline gap-3">
          <p className="text-3xl font-bold text-slate-800 tracking-tight">{value}</p>
          {growth !== undefined && (
            <span
              className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                growth >= 0 ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"
              }`}
            >
              {growth > 0 ? "+" : ""}
              {growth}%
            </span>
          )}
        </div>
      </div>
      <div className={`p-4 rounded-xl ${colorClass}`}>
        <Icon className="w-6 h-6 stroke-[2.5]" />
      </div>
    </div>
  );

  const formattedUpdatedAt = useMemo(() => {
    if (!lastUpdatedAt) return "";
    return lastUpdatedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }, [lastUpdatedAt]);

  const salesTrend = useMemo(() => {
    const points = stats?.graphs?.salesTrend || [];
    return trendRange === "weekly" ? points.slice(-7) : points;
  }, [stats?.graphs?.salesTrend, trendRange]);

  if (initialLoading) {
    return (
      <div className="flex flex-col justify-center items-center h-[calc(100vh-80px)] bg-slate-50">
        <div className="w-10 h-10 border-[3px] border-slate-200 border-t-brand-600 rounded-full animate-spin mb-3"></div>
        <span className="text-sm text-slate-400 font-medium">Loading dashboard...</span>
      </div>
    );
  }

  return (
    <div className="p-5 md:p-8 min-h-screen bg-slate-50 animate-fade-in">
      <div className="max-w-7xl mx-auto space-y-7">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-800 tracking-tight">Dashboard Overview</h1>
            <p className="text-slate-500 text-sm font-medium mt-1">Here&apos;s what&apos;s happening in your store today.</p>
          </div>
          <div className="flex items-center gap-3">
            {formattedUpdatedAt && (
              <span className="text-xs font-medium text-slate-400">Updated today at {formattedUpdatedAt}</span>
            )}
            <button
              onClick={() => fetchDashboardStats()}
              disabled={refreshing}
              className="flex items-center gap-2 text-[13px] font-semibold text-brand-700 bg-brand-50 px-4 py-2 rounded-lg hover:bg-brand-100 transition-colors border border-brand-100 disabled:opacity-50 cursor-pointer"
            >
              <FiRefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
              {refreshing ? "Refreshing..." : "Refresh"}
            </button>
          </div>
        </div>

        {/* Stat Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
          <StatCard
            title="Total Users"
            value={stats?.counts?.totalUsers || "0"}
            growth={stats?.counts?.userGrowth}
            colorClass="bg-blue-50 text-blue-600"
            icon={FiUsers}
            onClick={() => navigate("/users")}
          />
          <StatCard
            title="Total Orders"
            value={stats?.counts?.totalOrders || "0"}
            growth={stats?.counts?.orderGrowth}
            colorClass="bg-emerald-50 text-emerald-600"
            icon={FiPackage}
            onClick={() => navigate("/orders")}
          />
          <StatCard
            title="Total Products"
            value={stats?.counts?.totalProducts || "0"}
            colorClass="bg-purple-50 text-purple-600"
            icon={FiGrid}
            onClick={() => navigate("/products")}
          />
          <StatCard
            title="Total Revenue"
            value={`₹${stats?.counts?.totalRevenue || "0"}`}
            growth={stats?.counts?.revenueGrowth}
            colorClass="bg-gold-50 text-gold-600"
            icon={FiDollarSign}
            onClick={() => navigate("/transactions")}
          />
        </div>

        {/* Today's Quick Pulse Strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => navigate("/orders?dateRange=today")}
            className="text-left bg-gradient-to-br from-brand-900 to-brand-700 text-white p-5 rounded-2xl shadow-sm hover:shadow-md transition-all flex items-center justify-between group cursor-pointer"
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-brand-100/80">Today&apos;s Orders</p>
              <p className="text-2xl font-bold mt-1">{stats?.counts?.todayOrders ?? 0}</p>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-gold-300 mt-1.5 group-hover:translate-x-0.5 transition-transform">
                Filter today&apos;s orders <FiArrowRight className="w-3 h-3" />
              </span>
            </div>
            <div className="p-3 rounded-xl bg-white/15">
              <FiShoppingCart className="w-6 h-6" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate("/transactions?dateRange=today")}
            className="text-left bg-white p-5 rounded-2xl border border-emerald-100 shadow-card hover:border-emerald-300 transition-all flex items-center justify-between group cursor-pointer"
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Today&apos;s Transactions</p>
              <p className="text-2xl font-bold text-emerald-700 mt-1">
                ₹{Number(stats?.counts?.todayRevenue || 0).toLocaleString()}
                <span className="text-xs font-semibold text-slate-400 ml-2">
                  ({stats?.counts?.todayTransactions ?? 0} txns)
                </span>
              </p>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 mt-1.5 group-hover:translate-x-0.5 transition-transform">
                View today&apos;s transactions <FiArrowRight className="w-3 h-3" />
              </span>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700">
              <FiCreditCard className="w-6 h-6" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate("/users?dateRange=today")}
            className="text-left bg-white p-5 rounded-2xl border border-blue-100 shadow-card hover:border-blue-300 transition-all flex items-center justify-between group cursor-pointer"
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">New Users Today</p>
              <p className="text-2xl font-bold text-blue-700 mt-1">{stats?.counts?.todayUsers ?? 0}</p>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 mt-1.5 group-hover:translate-x-0.5 transition-transform">
                View new users today <FiArrowRight className="w-3 h-3" />
              </span>
            </div>
            <div className="p-3 rounded-xl bg-blue-50 text-blue-600">
              <FiUserPlus className="w-6 h-6" />
            </div>
          </button>
        </div>

        {/* Charts & Tables Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Sales Trend Chart */}
          <div className="bg-white p-6 rounded-2xl shadow-card border border-slate-100">
            <div className="flex items-center justify-between gap-3 mb-6">
              <h3 className="font-bold text-slate-800 text-lg tracking-tight">Sales &amp; Orders Trend</h3>
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                {[
                  { key: "weekly", label: "Weekly" },
                  { key: "monthly", label: "Monthly" },
                ].map((option) => (
                  <button
                    key={option.key}
                    type="button"
                    onClick={() => setTrendRange(option.key)}
                    className={`px-3 py-1.5 rounded-md text-[12px] font-bold transition-all cursor-pointer ${
                      trendRange === option.key
                        ? "bg-brand-600 text-white shadow-sm"
                        : "text-slate-500 hover:text-slate-700"
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="h-72">
              <Chart
                key={trendRange}
                options={{
                  chart: {
                    type: "area",
                    toolbar: { show: false },
                    fontFamily: "Inter, sans-serif",
                    zoom: { enabled: false },
                  },
                  colors: ["#3a6b35", "#4e8f47"],
                  fill: {
                    type: "gradient",
                    gradient: { shadeIntensity: 1, opacityFrom: 0.4, opacityTo: 0.05, stops: [0, 100] },
                  },
                  dataLabels: { enabled: false },
                  stroke: { curve: "smooth", width: 3 },
                  xaxis: {
                    categories: salesTrend.map((item) =>
                      new Date(item.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })
                    ),
                    labels: { style: { colors: "#64748b", fontWeight: 500 } },
                    axisBorder: { show: false },
                    axisTicks: { show: false },
                  },
                  yaxis: [
                    { labels: { style: { colors: "#64748b", fontWeight: 500 } } },
                    { opposite: true, labels: { style: { colors: "#64748b", fontWeight: 500 } } },
                  ],
                  grid: { borderColor: "#f1f5f9", strokeDashArray: 4, xaxis: { lines: { show: false } } },
                  legend: { position: "top", horizontalAlign: "right", fontWeight: 600, markers: { radius: 12 } },
                  tooltip: {
                    theme: "light",
                    y: {
                      formatter: function (y, { seriesIndex }) {
                        if (typeof y !== "undefined") {
                          return seriesIndex === 0 ? "₹" + y.toFixed(0) : y.toFixed(0);
                        }
                        return y;
                      },
                    },
                  },
                }}
                series={[
                  { name: "Revenue (₹)", data: salesTrend.map((item) => item.revenue) },
                  { name: "Orders", data: salesTrend.map((item) => item.orders) },
                ]}
                type="area"
                height="100%"
                width="100%"
              />
            </div>
          </div>

          {/* Top Selling Products */}
          <div className="bg-white p-6 rounded-2xl shadow-card border border-slate-100 flex flex-col">
            <h3 className="font-bold text-slate-800 text-lg mb-6 tracking-tight">Top Selling Products</h3>
            <div className="flex-1 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-500 border-b border-slate-100">
                    <th className="pb-3 pr-3 font-semibold uppercase text-xs tracking-wider">Product</th>
                    <th className="pb-3 pr-3 font-semibold uppercase text-xs tracking-wider text-center">Sold</th>
                    <th className="pb-3 font-semibold uppercase text-xs tracking-wider text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {(stats?.graphs?.topProducts || []).slice(0, 5).map((p, idx) => (
                    <tr key={p?.productId || idx} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-4 pr-3">
                        <div className="font-semibold text-slate-800 capitalize">{p?.name || "Unknown Product"}</div>
                      </td>
                      <td className="py-4 pr-3 text-center">
                        <span className="inline-flex items-center justify-center bg-brand-50 text-brand-700 px-2.5 py-1 rounded-full text-xs font-bold">
                          {p?.totalSold || 0}
                        </span>
                      </td>
                      <td className="py-4 text-right font-bold text-slate-800">₹{p?.revenue || 0}</td>
                    </tr>
                  ))}
                  {(!stats?.graphs?.topProducts || stats.graphs.topProducts.length === 0) && (
                    <tr>
                      <td colSpan="3" className="text-center text-slate-400 py-10 font-medium">
                        No sales data available yet
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Recent Orders */}
        <div className="bg-white p-6 rounded-2xl shadow-card border border-slate-100">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-slate-800 text-lg tracking-tight">Recent Orders</h3>
            <button
              type="button"
              onClick={() => navigate("/orders")}
              className="text-[13px] font-semibold text-brand-700 hover:text-brand-800 transition-colors cursor-pointer"
            >
              View All &rarr;
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50/50 text-slate-500">
                <tr>
                  <th className="py-3 px-4 font-semibold uppercase text-xs tracking-wider rounded-tl-lg border-b border-slate-100">
                    Order ID
                  </th>
                  <th className="py-3 px-4 font-semibold uppercase text-xs tracking-wider border-b border-slate-100">
                    Customer
                  </th>
                  <th className="py-3 px-4 font-semibold uppercase text-xs tracking-wider border-b border-slate-100">
                    Date
                  </th>
                  <th className="py-3 px-4 font-semibold uppercase text-xs tracking-wider border-b border-slate-100">
                    Amount
                  </th>
                  <th className="py-3 px-4 font-semibold uppercase text-xs tracking-wider rounded-tr-lg border-b border-slate-100">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(stats?.recentOrders || []).map((order) => (
                  <tr
                    key={order.orderId}
                    onClick={() => navigate(`/orders/${order.orderId}`)}
                    className="hover:bg-slate-50/80 transition-colors group cursor-pointer"
                  >
                    <td className="py-4 px-4 text-slate-500 font-mono text-xs">{order.orderId}</td>
                    <td className="py-4 px-4">
                      <p className="font-semibold text-slate-800 capitalize">{order.user?.name || "Unknown"}</p>
                      <p className="text-xs text-slate-500 font-medium">{order.user?.email || ""}</p>
                    </td>
                    <td className="py-4 px-4 text-slate-600 font-medium">
                      {new Date(order.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </td>
                    <td className="py-4 px-4 font-bold text-slate-800">₹{order.totalAmount}</td>
                    <td className="py-4 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                          order.orderStatus === "confirmed"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : order.orderStatus === "pending"
                            ? "bg-gold-50 text-gold-700 border border-gold-200"
                            : "bg-slate-100 text-slate-700 border border-slate-200"
                        }`}
                      >
                        {order.orderStatus}
                      </span>
                    </td>
                  </tr>
                ))}
                {(!stats?.recentOrders || stats.recentOrders.length === 0) && (
                  <tr>
                    <td colSpan="5" className="text-center text-slate-400 py-10 font-medium">
                      No recent orders found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
