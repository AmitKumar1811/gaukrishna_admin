import React, { useCallback, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { setTransactions, setLoading } from "../store/transactionSlice";
import api from "../../services/AxiosInstance";
import { TRANSACTIONS } from "../../services/Admin/adminEndPoints";
import { toast } from "react-toastify";
import Pagination from "../components/Pagiantion";
import QuickDateFilterBar from "../components/QuickDateFilterBar";
import { appendDateFilterParams } from "../utils/dateFilters";
import { useNavigate, useSearchParams } from "react-router-dom";
import { FiCalendar, FiCheckCircle, FiCreditCard, FiDollarSign, FiEye } from "react-icons/fi";

const Transactions = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const { transactions, loading } = useSelector((state) => state.transactions);

    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalCount, setTotalCount] = useState(0);
    const [summary, setSummary] = useState({ todayTransactions: 0, totalAmount: 0, paidAmount: 0 });
    const limit = 15;

    const [dateRange, setDateRange] = useState(searchParams.get("dateRange") || "all");
    const [customStart, setCustomStart] = useState("");
    const [customEnd, setCustomEnd] = useState("");
    const [paymentMode, setPaymentMode] = useState("all");
    const [paymentStatus, setPaymentStatus] = useState("all");
    const [searchTerm, setSearchTerm] = useState(searchParams.get("search") || "");
    const [debouncedSearch, setDebouncedSearch] = useState((searchParams.get("search") || "").trim());

    useEffect(() => {
        const paramRange = searchParams.get("dateRange");
        if (paramRange && paramRange !== dateRange) {
            setDateRange(paramRange);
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

    const fetchTransactions = useCallback(async () => {
        dispatch(setLoading(true));
        try {
            const params = new URLSearchParams({
                page: String(page),
                limit: String(limit),
            });
            appendDateFilterParams(params, dateRange, customStart, customEnd);
            if (paymentMode !== "all") params.append("paymentMethod", paymentMode);
            if (paymentStatus !== "all") params.append("paymentStatus", paymentStatus);
            if (debouncedSearch) params.append("search", debouncedSearch);

            const response = await api.get(`${TRANSACTIONS}?${params.toString()}`);
            dispatch(setTransactions(response.data?.data || []));
            const totalTransactions = response.data?.totalTransactions ?? response.data?.total ?? 0;
            setTotalCount(totalTransactions);
            const pages =
                response.data?.pages ??
                (totalTransactions ? Math.ceil(totalTransactions / limit) : 1);
            setTotalPages(pages || 1);
            if (response.data?.summary) {
                setSummary(response.data.summary);
            }
        } catch (error) {
            console.error(error);
            toast.error("Failed to fetch transactions");
        } finally {
            dispatch(setLoading(false));
        }
    }, [dispatch, page, limit, dateRange, customStart, customEnd, paymentMode, paymentStatus, debouncedSearch]);

    useEffect(() => {
        fetchTransactions();
    }, [fetchTransactions]);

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
        paymentMode !== "all" ||
        paymentStatus !== "all"
    );

    const handleResetFilters = () => {
        setSearchTerm("");
        setDebouncedSearch("");
        setDateRange("all");
        setCustomStart("");
        setCustomEnd("");
        setPaymentMode("all");
        setPaymentStatus("all");
        setPage(1);
        searchParams.delete("dateRange");
        setSearchParams(searchParams, { replace: true });
    };

    const getStatusColor = (status, method) => {
        const s = status?.toLowerCase();
        if (s === "success" || s === "paid" || s === "completed") {
            return "bg-emerald-50 text-emerald-700 border-emerald-200";
        }
        if (s === "pending") {
            return (method || "").toUpperCase() === "COD"
                ? "bg-amber-50 text-amber-700 border-amber-200"
                : "bg-gold-50 text-gold-700 border-gold-200";
        }
        if (s === "failed" || s === "cancelled" || s === "canceled") {
            return "bg-rose-50 text-rose-700 border-rose-200";
        }
        return "bg-slate-100 text-slate-700 border-slate-200";
    };

    const formatDateTime = (value) => {
        if (!value) return "-";
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return "-";
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    };

    const getTxnStatus = (txn) => txn?.paymentStatus || txn?.orderStatus || txn?.status || "pending";
    const getPaymentMode = (txn) => (txn?.paymentMethod || (txn?.cashfreePaymentId ? "PREPAID" : "COD")).toUpperCase();

    return (
        <div className="p-5 md:p-8 bg-slate-50 min-h-screen animate-fade-in relative">
            <div className="max-w-7xl mx-auto space-y-6">
                {/* Page Header */}
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-slate-800 tracking-tight">Transactions</h1>
                        <p className="text-slate-500 text-sm font-medium mt-1">View and filter all Cashfree &amp; COD payment activity.</p>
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
                        Today&apos;s Transactions ({summary.todayTransactions ?? 0})
                    </button>
                </div>

                {/* Summary Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-card flex items-center justify-between">
                        <div>
                            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Filtered Transactions</p>
                            <p className="text-2xl font-bold text-slate-800 mt-1">{totalCount}</p>
                        </div>
                        <div className="p-3 rounded-xl bg-brand-50 text-brand-700">
                            <FiCreditCard className="w-5 h-5" />
                        </div>
                    </div>
                    <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-card flex items-center justify-between">
                        <div>
                            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Collected (Paid)</p>
                            <p className="text-2xl font-bold text-emerald-700 mt-1">₹{Number(summary.paidAmount || 0).toLocaleString()}</p>
                        </div>
                        <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700">
                            <FiCheckCircle className="w-5 h-5" />
                        </div>
                    </div>
                    <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-card flex items-center justify-between">
                        <div>
                            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Volume</p>
                            <p className="text-2xl font-bold text-slate-800 mt-1">₹{Number(summary.totalAmount || 0).toLocaleString()}</p>
                        </div>
                        <div className="p-3 rounded-xl bg-gold-50 text-gold-700">
                            <FiDollarSign className="w-5 h-5" />
                        </div>
                    </div>
                </div>

                {/* Filter Bar */}
                <QuickDateFilterBar
                    searchTerm={searchTerm}
                    onSearchChange={setSearchTerm}
                    searchPlaceholder="Search Txn ID, Cashfree Ref, Customer, or Order ID..."
                    dateRange={dateRange}
                    onDateRangeChange={handleDateRangeChange}
                    customStart={customStart}
                    onCustomStartChange={(val) => { setCustomStart(val); setPage(1); }}
                    customEnd={customEnd}
                    onCustomEndChange={(val) => { setCustomEnd(val); setPage(1); }}
                    hasActiveFilters={hasActiveFilters}
                    onReset={handleResetFilters}
                    todayLabel="Today Txns"
                >
                    <select
                        value={paymentMode}
                        onChange={(e) => { setPaymentMode(e.target.value); setPage(1); }}
                        className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[12px] font-semibold text-slate-700 focus:outline-none focus:border-brand-500 cursor-pointer"
                    >
                        <option value="all">Mode: All</option>
                        <option value="PREPAID">Online (Cashfree)</option>
                        <option value="COD">COD</option>
                    </select>

                    <select
                        value={paymentStatus}
                        onChange={(e) => { setPaymentStatus(e.target.value); setPage(1); }}
                        className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[12px] font-semibold text-slate-700 focus:outline-none focus:border-brand-500 cursor-pointer"
                    >
                        <option value="all">Status: All</option>
                        <option value="paid">Paid</option>
                        <option value="pending">Pending</option>
                        <option value="failed">Failed</option>
                    </select>
                </QuickDateFilterBar>

                <div className="bg-white rounded-2xl shadow-card border border-slate-100 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead className="bg-slate-50/70 text-slate-500 uppercase text-[11px] font-semibold tracking-wider">
                                <tr>
                                    <th className="px-6 py-4 border-b border-slate-100">Transaction ID</th>
                                    <th className="px-6 py-4 border-b border-slate-100">Customer</th>
                                    <th className="px-6 py-4 border-b border-slate-100">Amount</th>
                                    <th className="px-6 py-4 border-b border-slate-100">Payment Mode</th>
                                    <th className="px-6 py-4 border-b border-slate-100">Payment Status</th>
                                    <th className="px-6 py-4 border-b border-slate-100">Date &amp; Time</th>
                                    <th className="px-6 py-4 text-right border-b border-slate-100">Order</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                                {loading ? (
                                    <tr>
                                        <td colSpan="7" className="px-6 py-20 text-center text-slate-400">
                                            <div className="flex flex-col items-center">
                                                <div className="w-8 h-8 border-[3px] border-slate-200 border-t-brand-600 rounded-full animate-spin mb-3"></div>
                                                <span className="text-sm font-medium">Loading transactions...</span>
                                            </div>
                                        </td>
                                    </tr>
                                ) : transactions.length === 0 ? (
                                    <tr>
                                        <td colSpan="7" className="px-6 py-16 text-center text-slate-400">
                                            <div className="flex flex-col items-center">
                                                <div className="bg-slate-50 p-4 rounded-full mb-3">
                                                    <FiCreditCard className="w-8 h-8 text-slate-300 stroke-[1.5]" />
                                                </div>
                                                <p className="font-semibold text-slate-600 text-base">No transactions found</p>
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
                                    transactions.map((txn, idx) => {
                                        const mode = getPaymentMode(txn);
                                        const isCod = mode === "COD";
                                        const status = getTxnStatus(txn);
                                        const txnId = txn.transactionId || txn.cashfreePaymentId || (isCod ? `COD-${(txn.customOrderId || txn.orderId || `TXN${idx}`).slice(-8).toUpperCase()}` : txn.cashfreeOrderId || txn.orderId);

                                        return (
                                            <tr
                                                key={txn.transactionId || txn.cashfreePaymentId || txn.orderId || idx}
                                                onClick={() => txn.orderId && navigate(`/orders/${txn.orderId}`)}
                                                className="hover:bg-slate-50/80 transition-colors duration-150 group cursor-pointer"
                                            >
                                                <td className="px-6 py-4">
                                                    <div className="font-mono text-[12px] font-semibold text-slate-700 tracking-wider">{txnId}</div>
                                                    {txn.customOrderId && (
                                                        <div className="text-[11px] text-slate-400 font-mono">Order: {txn.customOrderId}</div>
                                                    )}
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="font-semibold text-slate-800 text-[14px]">{txn.user?.name || "Customer"}</div>
                                                    {txn.user?.email && <div className="text-[11px] text-slate-400">{txn.user.email}</div>}
                                                </td>
                                                <td className="px-6 py-4 font-bold text-slate-800 text-[14px]">₹{txn.totalAmount ?? txn.amount ?? 0}</td>
                                                <td className="px-6 py-4">
                                                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider border ${
                                                        isCod
                                                            ? "bg-purple-50 text-purple-700 border-purple-200"
                                                            : "bg-blue-50 text-blue-700 border-blue-200"
                                                    }`}>
                                                        {mode}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${getStatusColor(status, mode)}`}>
                                                        ● {status}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-slate-500 text-[13px] font-medium whitespace-nowrap">
                                                    {formatDateTime(txn.timestamp || txn.createdAt)}
                                                </td>
                                                <td className="px-6 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                                                    {txn.orderId && (
                                                        <button
                                                            type="button"
                                                            onClick={() => navigate(`/orders/${txn.orderId}`)}
                                                            className="p-2 text-slate-400 hover:text-brand-600 hover:bg-brand-50 rounded-full transition-all cursor-pointer"
                                                            title="View Order"
                                                        >
                                                            <FiEye className="w-4 h-4" />
                                                        </button>
                                                    )}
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
                            {totalCount === 0
                                ? "No transactions"
                                : `Showing ${Math.min((page - 1) * limit + 1, totalCount)}-${Math.min(page * limit, totalCount)} of ${totalCount} transactions`}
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

export default Transactions;
