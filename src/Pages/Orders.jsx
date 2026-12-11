import React, { useCallback, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { setOrders, setLoading } from "../store/orderSlice";
import api from "../../services/AxiosInstance";
import { ORDERS } from "../../services/Admin/adminEndPoints";
import { toast } from "react-toastify";
import Pagination from "../components/Pagiantion";
import QuickDateFilterBar from "../components/QuickDateFilterBar";
import { appendDateFilterParams } from "../utils/dateFilters";
import { useNavigate, useSearchParams } from "react-router-dom";
import { FiAlertCircle, FiAlertTriangle, FiCalendar, FiCheckCircle, FiClock, FiDollarSign, FiEye, FiShoppingBag, FiTruck } from "react-icons/fi";

const Orders = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const { orders, loading } = useSelector((state) => state.orders);

    const [page, setPage] = useState(1);
    const [totalItems, setTotalItems] = useState(0);
    const [summary, setSummary] = useState({
        todayOrders: 0,
        todayCompletedCount: 0,
        todayCompletedAmount: 0,
        todayIncompleteCount: 0,
        todayIncompleteAmount: 0,
        allCount: 0,
        completedCount: 0,
        incompleteCount: 0,
        totalAmount: 0,
        paidAmount: 0,
        incompleteAmount: 0,
    });
    const limit = 15;

    const [dateRange, setDateRange] = useState(searchParams.get("dateRange") || "all");
    const [customStart, setCustomStart] = useState("");
    const [customEnd, setCustomEnd] = useState("");
    const [orderStatus, setOrderStatus] = useState(searchParams.get("orderStatus") || "all");
    const [paymentStatus, setPaymentStatus] = useState("all");
    const [paymentMethod, setPaymentMethod] = useState("all");
    const [completionType, setCompletionType] = useState(searchParams.get("completionType") || "all");
    const [searchTerm, setSearchTerm] = useState(searchParams.get("search") || "");
    const [debouncedSearch, setDebouncedSearch] = useState((searchParams.get("search") || "").trim());

    useEffect(() => {
        const paramRange = searchParams.get("dateRange");
        if (paramRange && paramRange !== dateRange) {
            setDateRange(paramRange);
            setPage(1);
        }
        const paramCompletion = searchParams.get("completionType");
        if (paramCompletion && paramCompletion !== completionType) {
            setCompletionType(paramCompletion);
            setPage(1);
        }
        const paramSearch = searchParams.get("search");
        if (paramSearch !== null && paramSearch !== searchTerm) {
            setSearchTerm(paramSearch);
            setDebouncedSearch(paramSearch.trim());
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
            if (completionType !== "all") params.append("completionType", completionType);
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
    }, [dispatch, page, limit, dateRange, customStart, customEnd, orderStatus, paymentStatus, paymentMethod, completionType, debouncedSearch]);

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

    const handleCompletionTypeChange = (nextType) => {
        setCompletionType(nextType);
        setPage(1);
        const nextParams = new URLSearchParams(searchParams);
        if (nextType === "all") {
            nextParams.delete("completionType");
        } else {
            nextParams.set("completionType", nextType);
        }
        setSearchParams(nextParams, { replace: true });
    };

    const handleTodayPreset = (nextCompletion) => {
        const isAlreadyActive = dateRange === "today" && completionType === nextCompletion;
        const nextRange = isAlreadyActive ? "all" : "today";
        const nextType = isAlreadyActive ? "all" : nextCompletion;
        setDateRange(nextRange);
        setCompletionType(nextType);
        setPage(1);
        const nextParams = new URLSearchParams(searchParams);
        if (nextRange === "all") nextParams.delete("dateRange");
        else nextParams.set("dateRange", nextRange);
        if (nextType === "all") nextParams.delete("completionType");
        else nextParams.set("completionType", nextType);
        setSearchParams(nextParams, { replace: true });
    };

    const hasActiveFilters = Boolean(
        debouncedSearch ||
        dateRange !== "all" ||
        orderStatus !== "all" ||
        paymentStatus !== "all" ||
        paymentMethod !== "all" ||
        completionType !== "all"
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
        setCompletionType("all");
        setPage(1);
        const nextParams = new URLSearchParams(searchParams);
        nextParams.delete("dateRange");
        nextParams.delete("orderStatus");
        nextParams.delete("completionType");
        nextParams.delete("search");
        setSearchParams(nextParams, { replace: true });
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
                        <p className="text-slate-500 text-sm font-medium mt-1">
                            Separate completed transactions from incomplete checkout attempts for today or any range.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => handleTodayPreset("completed")}
                            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                                dateRange === "today" && completionType === "completed"
                                    ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                                    : "bg-white text-emerald-700 border-emerald-200 hover:bg-emerald-50"
                            }`}
                        >
                            <FiCheckCircle className="w-4 h-4" />
                            Today Completed ({summary.todayCompletedCount ?? 0})
                        </button>
                        <button
                            type="button"
                            onClick={() => handleTodayPreset("incomplete")}
                            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                                dateRange === "today" && completionType === "incomplete"
                                    ? "bg-amber-500 text-white border-amber-500 shadow-sm"
                                    : "bg-white text-amber-700 border-amber-200 hover:bg-amber-50"
                            }`}
                        >
                            <FiClock className="w-4 h-4" />
                            Today Trying / Incomplete ({summary.todayIncompleteCount ?? 0})
                        </button>
                        <button
                            type="button"
                            onClick={() => handleTodayPreset("all")}
                            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                                dateRange === "today" && completionType === "all"
                                    ? "bg-brand-700 text-white border-brand-700 shadow-sm"
                                    : "bg-white text-brand-700 border-brand-200 hover:bg-brand-50"
                            }`}
                        >
                            <FiCalendar className="w-4 h-4" />
                            All Today ({summary.todayOrders ?? 0})
                        </button>
                    </div>
                </div>

                {/* Summary Strip (Clickable Split Cards) */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <button
                        type="button"
                        onClick={() => handleCompletionTypeChange("completed")}
                        className={`text-left bg-white p-4 rounded-2xl border shadow-card flex items-center justify-between transition-all cursor-pointer ${
                            completionType === "completed"
                                ? "border-emerald-400 ring-2 ring-emerald-500/15"
                                : "border-slate-100 hover:border-emerald-200"
                        }`}
                    >
                        <div>
                            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                                Proper Completed ({summary.completedCount ?? 0})
                            </p>
                            <p className="text-2xl font-bold text-slate-900 mt-1">
                                ₹{Number(summary.paidAmount || 0).toLocaleString("en-IN")}
                            </p>
                            <p className="text-[11px] font-semibold text-slate-500 mt-1">
                                Today: {summary.todayCompletedCount ?? 0} paid (₹{Number(summary.todayCompletedAmount || 0).toLocaleString("en-IN")})
                            </p>
                        </div>
                        <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700">
                            <FiCheckCircle className="w-5 h-5" />
                        </div>
                    </button>

                    <button
                        type="button"
                        onClick={() => handleCompletionTypeChange("incomplete")}
                        className={`text-left bg-white p-4 rounded-2xl border shadow-card flex items-center justify-between transition-all cursor-pointer ${
                            completionType === "incomplete"
                                ? "border-amber-400 ring-2 ring-amber-500/15"
                                : "border-slate-100 hover:border-amber-200"
                        }`}
                    >
                        <div>
                            <p className="text-xs font-bold uppercase tracking-wider text-amber-700">
                                Trying / Not Completed ({summary.incompleteCount ?? 0})
                            </p>
                            <p className="text-2xl font-bold text-slate-900 mt-1">
                                ₹{Number(summary.incompleteAmount || 0).toLocaleString("en-IN")}
                            </p>
                            <p className="text-[11px] font-semibold text-slate-500 mt-1">
                                Today: {summary.todayIncompleteCount ?? 0} incomplete (₹{Number(summary.todayIncompleteAmount || 0).toLocaleString("en-IN")})
                            </p>
                        </div>
                        <div className="p-3 rounded-xl bg-amber-50 text-amber-700">
                            <FiAlertCircle className="w-5 h-5" />
                        </div>
                    </button>

                    <button
                        type="button"
                        onClick={() => handleCompletionTypeChange("all")}
                        className={`text-left bg-white p-4 rounded-2xl border shadow-card flex items-center justify-between transition-all cursor-pointer ${
                            completionType === "all"
                                ? "border-brand-400 ring-2 ring-brand-500/15"
                                : "border-slate-100 hover:border-slate-200"
                        }`}
                    >
                        <div>
                            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                Total Filtered ({summary.allCount ?? totalItems})
                            </p>
                            <p className="text-2xl font-bold text-slate-800 mt-1">
                                ₹{Number(summary.totalAmount || 0).toLocaleString("en-IN")}
                            </p>
                            <p className="text-[11px] font-semibold text-slate-500 mt-1">
                                Today Total: {summary.todayOrders ?? 0} attempts &amp; orders
                            </p>
                        </div>
                        <div className="p-3 rounded-xl bg-gold-50 text-gold-700">
                            <FiDollarSign className="w-5 h-5" />
                        </div>
                    </button>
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

                {/* Segmented View Tabs: All vs Completed vs Trying / Incomplete */}
                <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-2 rounded-2xl border border-slate-100 shadow-sm">
                    <div className="flex flex-wrap items-center gap-1.5">
                        <button
                            type="button"
                            onClick={() => handleCompletionTypeChange("completed")}
                            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                completionType === "completed"
                                    ? "bg-emerald-600 text-white shadow-sm"
                                    : "text-slate-600 hover:bg-emerald-50 hover:text-emerald-700"
                            }`}
                        >
                            <FiCheckCircle className="w-3.5 h-3.5" />
                            Completed Transactions
                            <span className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                                completionType === "completed" ? "bg-white/20 text-white" : "bg-emerald-50 text-emerald-700"
                            }`}>
                                {summary.completedCount ?? 0}
                            </span>
                        </button>

                        <button
                            type="button"
                            onClick={() => handleCompletionTypeChange("incomplete")}
                            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                completionType === "incomplete"
                                    ? "bg-amber-500 text-white shadow-sm"
                                    : "text-slate-600 hover:bg-amber-50 hover:text-amber-700"
                            }`}
                        >
                            <FiAlertCircle className="w-3.5 h-3.5" />
                            Trying / Not Completed
                            <span className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                                completionType === "incomplete" ? "bg-white/20 text-white" : "bg-amber-50 text-amber-700"
                            }`}>
                                {summary.incompleteCount ?? 0}
                            </span>
                        </button>

                        <button
                            type="button"
                            onClick={() => handleCompletionTypeChange("all")}
                            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                completionType === "all"
                                    ? "bg-slate-800 text-white shadow-sm"
                                    : "text-slate-600 hover:bg-slate-100"
                            }`}
                        >
                            All Orders
                            <span className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                                completionType === "all" ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                            }`}>
                                {summary.allCount ?? totalItems}
                            </span>
                        </button>
                    </div>

                    <p className="text-[11px] font-medium text-slate-500 px-2">
                        {completionType === "completed"
                            ? "Showing only verified paid orders"
                            : completionType === "incomplete"
                                ? "Showing checkout attempts where payment is pending or failed"
                                : "Showing both completed and incomplete orders"}
                    </p>
                </div>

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
                                        const payStatus = (order.paymentStatus || (isCod ? "pending" : "pending")).toLowerCase();
                                        const isPaidComplete = payStatus === "paid";
                                        const orderWaybill = order.delhiveryWaybill || order.shipmentWaybill || "";
                                        const isCancelled = (order.orderStatus || order.status || "").toLowerCase() === "cancelled";
                                        const isPaidNoWaybill = isPaidComplete && !orderWaybill && !isCancelled;

                                        return (
                                            <tr
                                                key={order._id || order.id}
                                                onClick={() => navigate(`/orders/${order._id || order.id}`)}
                                                className={`transition-colors duration-150 group cursor-pointer border-l-4 ${
                                                    isPaidNoWaybill
                                                        ? "border-l-rose-500 bg-rose-50/20 hover:bg-rose-50/40"
                                                        : isPaidComplete
                                                            ? "border-l-emerald-500 hover:bg-emerald-50/30"
                                                            : payStatus === "failed"
                                                                ? "border-l-rose-400 bg-rose-50/15 hover:bg-rose-50/30"
                                                                : "border-l-amber-400 bg-amber-50/15 hover:bg-amber-50/30"
                                                }`}
                                            >
                                                <td className="px-6 py-4 font-mono text-[12px] font-semibold text-slate-600 tracking-wider">
                                                    <div>{order.customOrderId || (order._id || order.id).slice(-8).toUpperCase()}</div>
                                                    {order.cashfreePaymentId && (
                                                        <div className="text-[10px] text-emerald-700 font-medium mt-0.5">
                                                            Txn: {order.cashfreePaymentId}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="font-semibold text-slate-800 text-[14px]">
                                                        {order.userId?.name || order.user?.name || order.addressSnapshot?.fullName || "Order Customer"}
                                                    </div>
                                                    <div className="text-[11px] text-slate-400 font-medium">
                                                        {order.addressSnapshot?.phone || order.userId?.phone || order.guestEmail || order.userId?.email || ""}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 font-bold text-slate-800 text-[14px]">₹{order.totalAmount}</td>
                                                <td className="px-6 py-4">
                                                    <div className="flex flex-col gap-1 items-start">
                                                        <div className="flex items-center gap-1.5">
                                                            <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${
                                                                isCod
                                                                    ? "bg-purple-50 text-purple-700 border-purple-200"
                                                                    : "bg-blue-50 text-blue-700 border-blue-200"
                                                            }`}>
                                                                {payMethod}
                                                            </span>
                                                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                                                                isPaidComplete
                                                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                                                    : payStatus === "failed"
                                                                        ? "bg-rose-50 text-rose-700 border-rose-200"
                                                                        : "bg-amber-50 text-amber-700 border-amber-200"
                                                            }`}>
                                                                {isPaidComplete
                                                                    ? "Paid Complete"
                                                                    : payStatus === "failed"
                                                                        ? "Payment Failed"
                                                                        : isCod
                                                                            ? "COD Pending"
                                                                            : "Trying / Incomplete"}
                                                            </span>
                                                        </div>
                                                        {!isPaidComplete && (
                                                            <span className="text-[10px] font-medium text-slate-500">
                                                                {payStatus === "failed"
                                                                    ? "Customer payment failed"
                                                                    : isCod
                                                                        ? "Cash on Delivery"
                                                                        : "Started checkout, payment not completed"}
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="flex flex-col gap-1.5 items-start">
                                                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${getStatusColor(order.orderStatus || order.status)}`}>
                                                            {order.orderStatus || order.status || "Unknown"}
                                                        </span>
                                                        {isPaidNoWaybill ? (
                                                            <span
                                                                title={order.checkoutStatusNote || order.delhiveryShipmentStatus || "Payment done but Delhivery waybill not generated"}
                                                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-rose-100 text-rose-800 border border-rose-300"
                                                            >
                                                                <FiAlertTriangle className="w-3 h-3 shrink-0" />
                                                                {order.delhiveryShipmentStatus === "Pending Address"
                                                                    ? "No Waybill · Address Missing"
                                                                    : order.delhiveryShipmentStatus === "Dispatch Failed"
                                                                        ? "No Waybill · Dispatch Failed"
                                                                        : "Paid · No Waybill"}
                                                            </span>
                                                        ) : orderWaybill ? (
                                                            <span className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200/70">
                                                                <FiTruck className="w-3 h-3 shrink-0" />
                                                                {orderWaybill}
                                                            </span>
                                                        ) : null}
                                                    </div>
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
