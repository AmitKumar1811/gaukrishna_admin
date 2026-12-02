import React, { useCallback, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { setOrders, setLoading } from "../store/orderSlice";
import api from "../../services/AxiosInstance";
import { ORDERS } from "../../services/Admin/adminEndPoints";
import { toast } from "react-toastify";
import Pagination from "../components/Pagiantion";
import QuickDateFilterBar from "../Components/QuickDateFilterBar";
import { appendDateFilterParams } from "../utils/dateFilters";
import { useNavigate, useSearchParams } from "react-router-dom";
import { FiCalendar, FiCheckCircle, FiDollarSign, FiEye, FiShoppingBag } from "react-icons/fi";

const Orders = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const { orders, loading } = useSelector((state) => state.orders);

    const [page, setPage] = useState(1);
    const [totalItems, setTotalItems] = useState(0);
    const [summary, setSummary] = useState({ todayOrders: 0, totalAmount: 0, paidAmount: 0 });
    const limit = 15;

    const [dateRange, setDateRange] = useState(searchParams.get("dateRange") || "all");
    const [customStart, setCustomStart] = useState("");
    const [customEnd, setCustomEnd] = useState("");
    const [orderStatus, setOrderStatus] = useState(searchParams.get("orderStatus") || "all");
    const [paymentStatus, setPaymentStatus] = useState("all");
    const [paymentMethod, setPaymentMethod] = useState("all");
    const [searchTerm, setSearchTerm] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");

    useEffect(() => {
        const paramRange = searchParams.get("dateRange");
        if (paramRange && paramRange !== dateRange) {
            setDateRange(paramRange);
            setPage(1);
        }
    }, [searchParams]);

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchTerm.trim());
            setPage(1);
        }, 300);
        return () => clearTimeout(timer);
    }, [searchTerm]);

    const fetchOrders = useCallback(async () => {
        dispatch(setLoading(true));
        try {
            const params = new URLSearchParams({
                page: String(page),
                limit: String(limit),
            });
            appendDateFilterParams(params, dateRange, customStart, customEnd);
            if (orderStatus !== "all") params.append("orderStatus", orderStatus);
            if (paymentStatus !== "all") params.append("paymentStatus", paymentStatus);
            if (paymentMethod !== "all") params.append("paymentMethod", paymentMethod);
            if (debouncedSearch) params.append("search", debouncedSearch);

            const response = await api.get(`${ORDERS}?${params.toString()}`);
            const payload = response.data;
            const rawOrders = Array.isArray(payload) ? payload : (payload.data || []);
            const total = Number(payload.total);
            const serverPaginated = !Array.isArray(payload) && Array.isArray(payload.data) && Number.isFinite(total);

            const pageOrders = serverPaginated
                ? rawOrders.slice(0, limit)
                : rawOrders.slice((page - 1) * limit, page * limit);

            dispatch(setOrders(pageOrders));
            setTotalItems(serverPaginated ? total : rawOrders.length);
            if (payload?.summary) {
                setSummary(payload.summary);
            }
        } catch (error) {
            console.error(error);
            toast.error("Failed to fetch orders");
        } finally {
            dispatch(setLoading(false));
        }
    }, [dispatch, page, limit, dateRange, customStart, customEnd, orderStatus, paymentStatus, paymentMethod, debouncedSearch]);

    const totalPages = Math.max(1, Math.ceil(totalItems / limit));

    useEffect(() => {
        fetchOrders();
    }, [fetchOrders]);

    useEffect(() => {
        if (totalPages > 0 && page > totalPages) {
            setPage(totalPages);
        }
    }, [page, totalPages]);

    const handleDateRangeChange = (nextRange) => {
        setDateRange(nextRange);
        setPage(1);
        if (nextRange === "all") {
            searchParams.delete("dateRange");
        } else {
            searchParams.set("dateRange", nextRange);
        }
        setSearchParams(searchParams, { replace: true });
    };

    const hasActiveFilters = Boolean(
        debouncedSearch ||
        dateRange !== "all" ||
        orderStatus !== "all" ||
        paymentStatus !== "all" ||
        paymentMethod !== "all"
    );

    const handleResetFilters = () => {
        setSearchTerm("");
        setDebouncedSearch("");
        setDateRange("all");
        setCustomStart("");
        setCustomEnd("");
        setOrderStatus("all");
        setPaymentStatus("all");
        setPaymentMethod("all");
        setPage(1);
        searchParams.delete("dateRange");
        searchParams.delete("orderStatus");
        setSearchParams(searchParams, { replace: true });
    };

    const getStatusColor = (status) => {
        switch (status?.toLowerCase()) {
            case "pending": return "bg-gold-50 text-gold-700 border-gold-200";
            case "paid": return "bg-emerald-50 text-emerald-700 border-emerald-200";
            case "confirmed": return "bg-blue-50 text-blue-700 border-blue-200";
            case "processing": return "bg-brand-50 text-brand-700 border-brand-200";
            case "packing": return "bg-purple-50 text-purple-700 border-purple-200";
            case "shipped": return "bg-orange-50 text-orange-700 border-orange-200";
            case "delivered":
            case "completed": return "bg-emerald-50 text-emerald-700 border-emerald-200";
            case "cancelled": return "bg-rose-50 text-rose-700 border-rose-200";
            default: return "bg-slate-100 text-slate-700 border-slate-200";
        }
    };

    return (
        <div className="p-5 md:p-8 bg-slate-50 min-h-screen animate-fade-in relative">
            <div className="max-w-7xl mx-auto space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-slate-800 tracking-tight">Orders</h1>
                        <p className="text-slate-500 text-sm font-medium mt-1">Monitor customer orders with today &amp; status filters.</p>
                    </div>
                    <button
                        type="button"
                        onClick={() => handleDateRangeChange(dateRange === "today" ? "all" : "today")}
                        className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                            dateRange === "today"
                                ? "bg-brand-700 text-white border-brand-700 shadow-sm"
                                : "bg-white text-brand-700 border-brand-200 hover:bg-brand-50"
                        }`}
                    >
                        <FiCalendar className="w-4 h-4" />
                        Today&apos;s Orders ({summary.todayOrders ?? 0})
                    </button>
                </div>

                {/* Summary Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-card flex items-center justify-between">
                        <div>
                            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Filtered Orders</p>
                            <p className="text-2xl font-bold text-slate-800 mt-1">{totalItems}</p>
                        </div>
                        <div className="p-3 rounded-xl bg-brand-50 text-brand-700">
                            <FiShoppingBag className="w-5 h-5" />
                        </div>
                    </div>
                    <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-card flex items-center justify-between">
                        <div>
                            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Paid Revenue (Filtered)</p>
                            <p className="text-2xl font-bold text-emerald-700 mt-1">₹{Number(summary.paidAmount || 0).toLocaleString()}</p>
                        </div>
                        <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700">
                            <FiCheckCircle className="w-5 h-5" />
                        </div>
                    </div>
                    <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-card flex items-center justify-between">
                        <div>
                            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Order Value</p>
                            <p className="text-2xl font-bold text-slate-800 mt-1">₹{Number(summary.totalAmount || 0).toLocaleString()}</p>
                        </div>
                        <div className="p-3 rounded-xl bg-gold-50 text-gold-700">
                            <FiDollarSign className="w-5 h-5" />
                        </div>
                    </div>
                </div>

                {/* Modern Filter Toolbar */}
                <QuickDateFilterBar
                    searchTerm={searchTerm}
                    onSearchChange={setSearchTerm}
                    searchPlaceholder="Search Order ID, customer, phone, or waybill..."
                    dateRange={dateRange}
                    onDateRangeChange={handleDateRangeChange}
                    customStart={customStart}
                    onCustomStartChange={(val) => { setCustomStart(val); setPage(1); }}
                    customEnd={customEnd}
                    onCustomEndChange={(val) => { setCustomEnd(val); setPage(1); }}
                    hasActiveFilters={hasActiveFilters}
                    onReset={handleResetFilters}
                    todayLabel="Today Orders"
                >
                    <select
                        value={orderStatus}
                        onChange={(e) => { setOrderStatus(e.target.value); setPage(1); }}
                        className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[12px] font-semibold text-slate-700 focus:outline-none focus:border-brand-500 cursor-pointer"
                    >
                        <option value="all">Order Status: All</option>
                        <option value="pending">Pending</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="processing">Processing</option>
                        <option value="packing">Packing</option>
                        <option value="shipped">Shipped</option>
                        <option value="delivered">Delivered</option>
                        <option value="cancelled">Cancelled</option>
                    </select>

                    <select
                        value={paymentStatus}
                        onChange={(e) => { setPaymentStatus(e.target.value); setPage(1); }}
                        className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[12px] font-semibold text-slate-700 focus:outline-none focus:border-brand-500 cursor-pointer"
                    >
                        <option value="all">Payment: All</option>
                        <option value="paid">Paid</option>
                        <option value="pending">Pending</option>
                        <option value="failed">Failed</option>
                    </select>

                    <select
                        value={paymentMethod}
                        onChange={(e) => { setPaymentMethod(e.target.value); setPage(1); }}
                        className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[12px] font-semibold text-slate-700 focus:outline-none focus:border-brand-500 cursor-pointer"
                    >
                        <option value="all">Mode: All</option>
                        <option value="PREPAID">Online (Prepaid)</option>
                        <option value="COD">COD</option>
                    </select>
                </QuickDateFilterBar>

                <div className="bg-white rounded-2xl shadow-card border border-slate-100 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead className="bg-slate-50/70 text-slate-500 uppercase text-[11px] font-semibold tracking-wider">
                                <tr>
                                    <th className="px-6 py-4 border-b border-slate-100">Order ID</th>
                                    <th className="px-6 py-4 border-b border-slate-100">Customer</th>
                                    <th className="px-6 py-4 border-b border-slate-100">Total</th>
                                    <th className="px-6 py-4 border-b border-slate-100">Payment</th>
                                    <th className="px-6 py-4 border-b border-slate-100">Status</th>
                                    <th className="px-6 py-4 border-b border-slate-100">Date &amp; Time</th>
                                    <th className="px-6 py-4 text-right border-b border-slate-100">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                                {loading ? (
                                    <tr>
                                        <td colSpan="7" className="py-20 text-center text-slate-400">
                                            <div className="flex flex-col items-center">
                                                <div className="w-8 h-8 border-[3px] border-slate-200 border-t-brand-600 rounded-full animate-spin mb-3"></div>
                                                <p className="text-sm mt-2 font-medium">Loading orders...</p>
                                            </div>
                                        </td>
                                    </tr>
                                ) : orders.length === 0 ? (
                                    <tr>
                                        <td colSpan="7" className="px-6 py-16 text-center text-slate-400">
                                            <div className="flex flex-col items-center">
                                                <div className="bg-slate-50 p-4 rounded-full mb-3">
                                                    <FiShoppingBag className="w-8 h-8 text-slate-300 stroke-[1.5]" />
                                                </div>
                                                <p className="font-semibold text-slate-600 text-base">No orders found</p>
                                                {hasActiveFilters && (
                                                    <button
                                                        type="button"
                                                        onClick={handleResetFilters}
                                                        className="mt-2 text-xs text-brand-700 font-bold underline cursor-pointer"
                                                    >
                                                        Clear filters
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    orders.map((order) => {
                                        const isCod = (order.paymentMethod || "").toUpperCase() === "COD" || (!order.cashfreePaymentId && !order.paymentMethod);
                                        const payMethod = order.paymentMethod || (order.cashfreePaymentId ? "PREPAID" : "COD");
                                        const payStatus = order.paymentStatus || (isCod ? "pending" : "unpaid");

                                        return (
                                            <tr
                                                key={order._id || order.id}
                                                onClick={() => navigate(`/orders/${order._id || order.id}`)}
                                                className="hover:bg-slate-50/80 transition-colors duration-150 group cursor-pointer"
                                            >
                                                <td className="px-6 py-4 font-mono text-[12px] font-semibold text-slate-600 tracking-wider">
                                                    {order.customOrderId || (order._id || order.id).slice(-8).toUpperCase()}
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="font-semibold text-slate-800 text-[14px]">
                                                        {order.userId?.name || order.user?.name || order.addressSnapshot?.fullName || "Order Customer"}
                                                    </div>
                                                    <div className="text-[11px] text-slate-400 font-medium">
                                                        {order.addressSnapshot?.phone || order.userId?.phone || order.userId?.email || ""}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 font-bold text-slate-800 text-[14px]">₹{order.totalAmount}</td>
                                                <td className="px-6 py-4">
                                                    <div className="flex flex-col gap-1 items-start">
                                                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${
                                                            isCod
                                                                ? "bg-purple-50 text-purple-700 border-purple-200"
                                                                : "bg-blue-50 text-blue-700 border-blue-200"
                                                        }`}>
                                                            {payMethod}
                                                        </span>
                                                        <span className={`text-[10px] font-bold uppercase tracking-wider ${
                                                            payStatus === "paid" ? "text-emerald-600" : payStatus === "failed" ? "text-rose-600" : "text-amber-600"
                                                        }`}>
                                                            ● {payStatus}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${getStatusColor(order.orderStatus || order.status)}`}>
                                                        {order.orderStatus || order.status || "Unknown"}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-slate-500 text-[12px] font-medium whitespace-nowrap">
                                                    <div>{new Date(order.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</div>
                                                    <div className="text-[11px] text-slate-400">
                                                        {new Date(order.createdAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                                                    <button
                                                        onClick={() => navigate(`/orders/${order._id || order.id}`)}
                                                        title="View Details"
                                                        className="p-2 text-slate-400 hover:text-brand-600 hover:bg-brand-50 rounded-full transition-all focus:outline-none cursor-pointer"
                                                    >
                                                        <FiEye className="w-5 h-5" />
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                    <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <p className="text-xs font-medium text-slate-500">
                            {totalItems === 0
                                ? "No orders"
                                : `Showing ${Math.min((page - 1) * limit + 1, totalItems)}-${Math.min(page * limit, totalItems)} of ${totalItems} orders`}
                        </p>
                        <Pagination
                            pageCount={totalPages}
                            pageValue={page - 1}
                            setPage={(p) => setPage(p + 1)}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Orders;
