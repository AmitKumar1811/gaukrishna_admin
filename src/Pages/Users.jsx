import React, { useCallback, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { setUsers, setLoading, setPage, setLimit } from "../store/userSlice";
import api from "../../services/AxiosInstance";
import { USERS } from "../services/Admin/adminEndPoints";
import { toast } from "react-toastify";
import Pagination from "../components/Pagiantion";

import { useNavigate } from "react-router-dom";
import { 
    FiMoreVertical, 
    FiEye, 
    FiSlash, 
    FiCheckCircle, 
    FiSearch, 
    FiX, 
    FiRotateCcw, 
    FiUsers,
    FiClock
} from "react-icons/fi";

const Users = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { users, loading, totalUsers, page, limit } = useSelector((state) => state.users);

    const [activeDropdown, setActiveDropdown] = useState(null);
    const [searchTerm, setSearchTerm] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [sortBy, setSortBy] = useState("latest"); // default: newest first
    const [statusFilter, setStatusFilter] = useState("all");
    const [roleFilter, setRoleFilter] = useState("all");
    const [dateRange, setDateRange] = useState("all");
    const [hasPhone, setHasPhone] = useState("all");
    const [authMethod, setAuthMethod] = useState("all");

    // Debounce search input
    useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedSearch(searchTerm);
            dispatch(setPage(1));
        }, 300);
        return () => clearTimeout(handler);
    }, [searchTerm, dispatch]);

    const fetchUsers = useCallback(async () => {
        dispatch(setLoading(true));
        try {
            const currentLimit = limit || 10;
            const params = new URLSearchParams({
                page: String(page),
                limit: String(currentLimit),
                sortBy,
            });
            if (debouncedSearch) params.append("search", debouncedSearch);
            if (roleFilter !== "all") params.append("role", roleFilter);
            if (statusFilter !== "all") params.append("status", statusFilter);
            if (dateRange !== "all") params.append("dateRange", dateRange);
            if (hasPhone !== "all") params.append("hasPhone", hasPhone);
            if (authMethod !== "all") params.append("authMethod", authMethod);

            const response = await api.get(`${USERS}?${params.toString()}`);
            const payload = response.data;

            let usersData = [];
            let total = 0;

            if (Array.isArray(payload)) {
                // Client-side fallback if backend returns raw array
                let filtered = [...payload];
                if (debouncedSearch) {
                    const q = debouncedSearch.toLowerCase();
                    filtered = filtered.filter(u =>
                        (u.name && u.name.toLowerCase().includes(q)) ||
                        (u.email && u.email.toLowerCase().includes(q)) ||
                        (u.phone && u.phone.toLowerCase().includes(q))
                    );
                }
                if (roleFilter !== "all") {
                    filtered = filtered.filter(u => (u.role || "user").toLowerCase() === roleFilter.toLowerCase());
                }
                if (statusFilter === "active") {
                    filtered = filtered.filter(u => !u.isBlocked);
                } else if (statusFilter === "blocked") {
                    filtered = filtered.filter(u => u.isBlocked);
                }
                if (dateRange !== "all") {
                    const now = new Date();
                    filtered = filtered.filter(u => {
                        if (!u.createdAt) return false;
                        const d = new Date(u.createdAt);
                        if (dateRange === "today") {
                            const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
                            return d >= startOfToday;
                        } else if (dateRange === "yesterday") {
                            const startOfYesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 0, 0, 0, 0);
                            const endOfYesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
                            return d >= startOfYesterday && d < endOfYesterday;
                        } else if (dateRange === "week") {
                            const past7Days = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                            return d >= past7Days;
                        } else if (dateRange === "month") {
                            const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
                            return d >= startOfMonth;
                        }
                        return true;
                    });
                }
                if (hasPhone === "yes") {
                    filtered = filtered.filter(u => u.phone && String(u.phone).trim() !== "");
                } else if (hasPhone === "no") {
                    filtered = filtered.filter(u => !u.phone || String(u.phone).trim() === "");
                }
                if (authMethod === "google") {
                    filtered = filtered.filter(u => u.googleId);
                } else if (authMethod === "email") {
                    filtered = filtered.filter(u => !u.googleId);
                }

                // Sort: Default latest
                filtered.sort((a, b) => {
                    if (sortBy === "oldest") {
                        return new Date(a.createdAt || 0) - new Date(b.createdAt || 0);
                    } else if (sortBy === "name_asc") {
                        return (a.name || "").localeCompare(b.name || "");
                    } else if (sortBy === "name_desc") {
                        return (b.name || "").localeCompare(a.name || "");
                    }
                    return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
                });

                total = filtered.length;
                const start = (page - 1) * currentLimit;
                usersData = filtered.slice(start, start + currentLimit);
            } else {
                usersData = payload?.data || payload?.users || [];
                total = (payload?.totalUsers ?? payload?.total) ?? usersData.length;
            }

            dispatch(
                setUsers({
                    users: usersData,
                    total,
                    limit: currentLimit,
                }),
            );
        } catch (error) {
            console.error(error);
            toast.error("Failed to fetch users");
        } finally {
            dispatch(setLoading(false));
        }
    }, [dispatch, page, limit, sortBy, debouncedSearch, roleFilter, statusFilter, dateRange, hasPhone, authMethod]);

    useEffect(() => {
        fetchUsers();
    }, [fetchUsers]);

    const handlePageChange = (newPage) => {
        dispatch(setPage(newPage + 1));
    };

    const handleToggleBlock = async (userId) => {
        try {
            await api.patch(`${USERS}/${userId}/block`);
            toast.success("User status updated");
            fetchUsers();
        } catch (error) {
            console.error(error);
            toast.error("Failed to update user status");
        }
    };

    const hasActiveFilters = Boolean(
        searchTerm || 
        sortBy !== "latest" || 
        statusFilter !== "all" || 
        roleFilter !== "all" ||
        dateRange !== "all" ||
        hasPhone !== "all" ||
        authMethod !== "all"
    );

    const handleResetFilters = () => {
        setSearchTerm("");
        setDebouncedSearch("");
        setSortBy("latest");
        setStatusFilter("all");
        setRoleFilter("all");
        setDateRange("all");
        setHasPhone("all");
        setAuthMethod("all");
        dispatch(setPage(1));
    };

    const safeLimit = limit || 10;
    const totalPages = Math.max(1, Math.ceil((totalUsers || 0) / safeLimit));

    const formatDate = (value) => {
        if (!value) return "-";
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return "-";
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    };

    const formatTime = (value) => {
        if (!value) return "";
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return "";
        return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
    };

    return (
        <div className="p-6 md:p-8 bg-slate-50 min-h-screen animate-fade-in relative">
            <div className="max-w-7xl mx-auto space-y-6">
                
                {/* Page Header */}
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-slate-800 tracking-tight">Users</h1>
                        <p className="text-slate-500 text-sm font-medium mt-1">Manage registered customers and administrator accounts.</p>
                    </div>
                </div>

                {/* Filters & Search Toolbar */}
                <div className="bg-white p-4 md:p-5 rounded-2xl shadow-card border border-slate-100 flex flex-col gap-3">
                    {/* Top Row: Search + Reset */}
                    <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                        <div className="relative flex-1">
                            <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="Search by name, email, or phone..."
                                className="w-full pl-10 pr-9 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-[13px] text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-100 focus:border-brand-500 transition-all font-medium"
                            />
                            {searchTerm && (
                                <button
                                    type="button"
                                    onClick={() => setSearchTerm("")}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
                                >
                                    <FiX className="w-4 h-4" />
                                </button>
                            )}
                        </div>

                        {hasActiveFilters && (
                            <button
                                type="button"
                                onClick={handleResetFilters}
                                className="px-3.5 py-2.5 text-[12px] font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                                title="Reset all filters"
                            >
                                <FiRotateCcw className="w-3.5 h-3.5" />
                                Reset Filters
                            </button>
                        )}
                    </div>

                    {/* Bottom Row: Filter Dropdowns */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-2 border-t border-slate-100">
                        {/* Sort By (Default: Latest First) */}
                        <div>
                            <select
                                value={sortBy}
                                onChange={(e) => {
                                    setSortBy(e.target.value);
                                    dispatch(setPage(1));
                                }}
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[12px] font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-100 focus:border-brand-500 transition-all cursor-pointer"
                            >
                                <option value="latest">Sort: Newest First</option>
                                <option value="oldest">Sort: Oldest First</option>
                                <option value="name_asc">Name: A to Z</option>
                                <option value="name_desc">Name: Z to A</option>
                            </select>
                        </div>

                        {/* Joined Date Filter */}
                        <div>
                            <select
                                value={dateRange}
                                onChange={(e) => {
                                    setDateRange(e.target.value);
                                    dispatch(setPage(1));
                                }}
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[12px] font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-100 focus:border-brand-500 transition-all cursor-pointer"
                            >
                                <option value="all">Joined: All Time</option>
                                <option value="today">Joined: Today</option>
                                <option value="yesterday">Joined: Yesterday</option>
                                <option value="week">Joined: Last 7 Days</option>
                                <option value="month">Joined: This Month</option>
                            </select>
                        </div>

                        {/* Status Filter */}
                        <div>
                            <select
                                value={statusFilter}
                                onChange={(e) => {
                                    setStatusFilter(e.target.value);
                                    dispatch(setPage(1));
                                }}
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[12px] font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-100 focus:border-brand-500 transition-all cursor-pointer"
                            >
                                <option value="all">Status: All</option>
                                <option value="active">Active Only</option>
                                <option value="blocked">Blocked Only</option>
                            </select>
                        </div>

                        {/* Role Filter */}
                        <div>
                            <select
                                value={roleFilter}
                                onChange={(e) => {
                                    setRoleFilter(e.target.value);
                                    dispatch(setPage(1));
                                }}
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[12px] font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-100 focus:border-brand-500 transition-all cursor-pointer"
                            >
                                <option value="all">Role: All Roles</option>
                                <option value="user">Customers</option>
                                <option value="admin">Admins</option>
                            </select>
                        </div>

                        {/* Auth / Sign-in Provider */}
                        <div>
                            <select
                                value={authMethod}
                                onChange={(e) => {
                                    setAuthMethod(e.target.value);
                                    dispatch(setPage(1));
                                }}
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[12px] font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-100 focus:border-brand-500 transition-all cursor-pointer"
                            >
                                <option value="all">Auth: All Methods</option>
                                <option value="google">Google Login</option>
                                <option value="email">Email / Password</option>
                            </select>
                        </div>

                        {/* Limit / Page Size */}
                        <div>
                            <select
                                value={limit || 10}
                                onChange={(e) => {
                                    dispatch(setLimit(Number(e.target.value)));
                                }}
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[12px] font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-100 focus:border-brand-500 transition-all cursor-pointer"
                            >
                                <option value={10}>10 / page</option>
                                <option value={25}>25 / page</option>
                                <option value={50}>50 / page</option>
                            </select>
                        </div>
                    </div>
                </div>

                {/* Table Section */}
                <div className="bg-white rounded-2xl shadow-card border border-slate-100 overflow-visible">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-slate-50/50 text-slate-500">
                                <tr>
                                    <th className="py-4 px-6 font-semibold uppercase text-[11px] tracking-wider border-b border-slate-100 rounded-tl-2xl">User</th>
                                    <th className="py-4 px-6 font-semibold uppercase text-[11px] tracking-wider border-b border-slate-100">Contact</th>
                                    <th className="py-4 px-6 font-semibold uppercase text-[11px] tracking-wider border-b border-slate-100">Role</th>
                                    <th className="py-4 px-6 font-semibold uppercase text-[11px] tracking-wider border-b border-slate-100">Status</th>
                                    <th className="py-4 px-6 font-semibold uppercase text-[11px] tracking-wider border-b border-slate-100">Joined Date & Time</th>
                                    <th className="py-4 px-6 font-semibold uppercase text-[11px] tracking-wider border-b border-slate-100 text-right rounded-tr-2xl">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                                {loading ? (
                                    <tr>
                                        <td colSpan="6" className="py-20 text-center text-slate-400">
                                            <div className="flex flex-col items-center">
                                                <div className="w-8 h-8 border-[3px] border-slate-200 border-t-brand-600 rounded-full animate-spin mb-3"></div>
                                                <p className="text-sm mt-2 font-medium">Loading users...</p>
                                            </div>
                                        </td>
                                    </tr>
                                ) : users.length === 0 ? (
                                    <tr>
                                        <td colSpan="6" className="px-6 py-16 text-center text-slate-400">
                                            <div className="flex flex-col items-center">
                                                <div className="bg-slate-50 p-4 rounded-full mb-3">
                                                    <FiUsers className="w-8 h-8 text-slate-300 stroke-[1.5]" />
                                                </div>
                                                <p className="font-semibold text-slate-600 text-base">No users found</p>
                                                {hasActiveFilters && (
                                                    <button
                                                        onClick={handleResetFilters}
                                                        className="mt-2 text-xs text-brand-600 hover:text-brand-700 font-bold underline cursor-pointer"
                                                    >
                                                        Clear filters & search
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    users.map((user) => (
                                        <tr key={user._id || user.id} className="hover:bg-slate-50/50 transition-colors duration-150 group">
                                            <td className="px-6 py-4">
                                                <div className="flex flex-col">
                                                    <div className="flex items-center gap-1.5 flex-wrap">
                                                        <span className="font-semibold text-slate-800 text-[14px] capitalize">{user.name || "Unknown"}</span>
                                                        {user.googleId && (
                                                            <span className="inline-flex items-center px-1.5 py-0.5 bg-red-50 text-red-600 border border-red-200 rounded text-[9px] font-bold uppercase tracking-wider" title="Signed in with Google">
                                                                Google
                                                            </span>
                                                        )}
                                                    </div>
                                                    <span className="text-[11px] text-slate-400 font-mono tracking-wider mt-0.5">
                                                        ID: {(user._id || user.id || "").slice(-8) || "-"}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-slate-600">
                                                <div className="flex flex-col">
                                                    <span className="text-[13px] font-medium">{user.email || "-"}</span>
                                                    <span className="text-[12px] text-slate-400 font-medium mt-0.5">{user.phone || "-"}</span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider ${user.role === 'admin' ? 'bg-indigo-50 text-indigo-700' : 'bg-slate-100 text-slate-700'}`}>
                                                    {user.role || "User"}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider border ${!user.isBlocked ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>
                                                    {user.isBlocked ? "Blocked" : "Active"}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex flex-col">
                                                    <span className="text-[13px] font-semibold text-slate-800">
                                                        {formatDate(user.createdAt)}
                                                    </span>
                                                    {user.createdAt && (
                                                        <span className="text-[11px] text-slate-400 font-medium flex items-center gap-1 mt-0.5">
                                                            <FiClock className="w-3 h-3 text-slate-400" />
                                                            {formatTime(user.createdAt)}
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-right whitespace-nowrap relative">
                                                <button
                                                    onClick={() => setActiveDropdown(activeDropdown === (user._id || user.id) ? null : (user._id || user.id))}
                                                    className="p-2 text-slate-400 hover:text-brand-600 hover:bg-brand-50 rounded-full transition-all focus:outline-none cursor-pointer"
                                                >
                                                    <FiMoreVertical className="w-5 h-5" />
                                                </button>

                                                {activeDropdown === (user._id || user.id) && (
                                                    <>
                                                        <div
                                                            className="fixed inset-0 z-10"
                                                            onClick={() => setActiveDropdown(null)}
                                                        ></div>
                                                        <div className="absolute right-8 top-10 w-40 bg-white/90 backdrop-blur-xl rounded-xl shadow-lg border border-slate-100/50 py-1 z-20 animate-in fade-in slide-in-from-top-2 duration-150">
                                                            <button
                                                                onClick={() => {
                                                                    navigate(`/users/${user._id || user.id}`, { state: { user } });
                                                                    setActiveDropdown(null);
                                                                }}
                                                                className="w-full text-left px-4 py-2.5 text-[13px] text-slate-700 hover:bg-slate-50 hover:text-brand-600 transition-colors flex items-center gap-2.5 font-semibold cursor-pointer"
                                                            >
                                                                <FiEye className="w-4 h-4" />
                                                                View Details
                                                            </button>
                                                            <button
                                                                onClick={() => {
                                                                    handleToggleBlock(user._id || user.id);
                                                                    setActiveDropdown(null);
                                                                }}
                                                                className={`w-full text-left px-4 py-2.5 text-[13px] transition-colors flex items-center gap-2.5 font-semibold cursor-pointer ${user.isBlocked ? 'text-emerald-600 hover:bg-emerald-50' : 'text-rose-600 hover:bg-rose-50'}`}
                                                            >
                                                                {user.isBlocked ? (
                                                                    <><FiCheckCircle className="w-4 h-4" /> Unblock</>
                                                                ) : (
                                                                    <><FiSlash className="w-4 h-4" /> Block</>
                                                                )}
                                                            </button>
                                                        </div>
                                                    </>
                                                )}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                    
                    {/* Pagination & Count Footer */}
                    <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-3">
                        <p className="text-xs font-semibold text-slate-500">
                            {totalUsers === 0
                                ? "No users"
                                : `Showing ${Math.min((page - 1) * safeLimit + 1, totalUsers)}–${Math.min(page * safeLimit, totalUsers)} of ${totalUsers} users`}
                        </p>
                        <div className="flex justify-end">
                            <Pagination
                                pageCount={totalPages}
                                pageValue={page - 1}
                                setPage={handlePageChange}
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Users;
