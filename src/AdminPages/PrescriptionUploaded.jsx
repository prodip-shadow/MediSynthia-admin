import React, { useEffect, useState } from "react";
import { adminApi, API_URL } from "../api/adminApi";
import { useNavigate } from "react-router-dom";
import { motion } from 'framer-motion';
import {
  FileText, Search, RefreshCcw, Eye, Download,
  CheckCircle, XCircle, Clock, Trash2, User, Mail,
  Calendar, Lock, Package, AlertCircle, Loader2, ChevronDown, X, MessageCircle
} from "lucide-react";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import { useAuth } from "../hooks/useAuth";

// Status configuration
const statusConfig = {
  Pending: {
    className: 'bg-yellow-100 text-yellow-700',
    icon: Clock,
  },
  Approved: {
    className: 'bg-green-100 text-green-700',
    icon: CheckCircle,
  },
  Rejected: {
    className: 'bg-red-100 text-red-700',
    icon: XCircle,
  },
};

const statusOptions = ['Pending', 'Approved', 'Rejected'];

// Color map for stat cards
const statColorMap = {
  All: "bg-white text-gray-700 hover:bg-gray-50",
  Pending: "bg-white text-yellow-700 hover:bg-yellow-50",
  Approved: "bg-white text-green-700 hover:bg-green-50",
  Rejected: "bg-white text-red-700 hover:bg-red-50",
};

const StatCard = ({ title, value, isActive, onClick }) => (
  <button
    onClick={onClick}
    className={`w-full p-4 rounded-xl shadow-sm flex flex-col items-center transition-all duration-300 transform hover:scale-[1.02]
      ${isActive ? "ring-2 ring-emerald-500" : ""}
      ${statColorMap[title] || "bg-white text-gray-700 hover:bg-gray-50"}`}
  >
    <p className="text-sm font-medium">{title}</p>
    <h2 className="text-2xl font-bold mt-1">{value}</h2>
  </button>
);

// Loading Skeleton
const LoadingSkeleton = () => (
  <div className="space-y-4 animate-pulse">
    {[...Array(5)].map((_, i) => (
      <div key={i} className="h-16 bg-gray-200 rounded-xl"></div>
    ))}
  </div>
);

// Empty State
const EmptyState = ({ text = "No data found" }) => (
  <div className="text-center py-20 text-gray-500">
    <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
    <p className="text-lg font-medium">{text}</p>
  </div>
);

const PrescriptionListPage = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit] = useState(10); // Show 10 items per page
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [filterStatus, setFilterStatus] = useState("All");
  const [sortBy, setSortBy] = useState("newest");

  // Purge old prescriptions by date states
  const [purgeModalOpen, setPurgeModalOpen] = useState(false);
  const [purgeDate, setPurgeDate] = useState("");
  const [purging, setPurging] = useState(false);

  // Fetch all prescriptions by paginating through all backend pages
  const fetchPrescriptions = async () => {
    try {
      setLoading(true);
      setError(null);

      let allPrescriptions = [];
      let currentPage = 1;
      let totalPages = 1;
      const pageSize = 100; // Fetch 100 at a time from backend

      // Fetch first page to get total page count
      try {
        const firstRes = await adminApi.getAllPrescriptions(1, pageSize);
        const payload = firstRes?.data || {};
        const prescriptionsList = payload.prescriptions || [];

        if (Array.isArray(prescriptionsList) && prescriptionsList.length > 0) {
          allPrescriptions = [...allPrescriptions, ...prescriptionsList];
        }

        totalPages = payload.totalPages || 1;
      } catch (err) {
        console.error("Error fetching first page:", err);
        throw err;
      }

      // Fetch remaining pages
      if (totalPages > 1) {
        for (let page = 2; page <= totalPages; page++) {
          try {
            const res = await adminApi.getAllPrescriptions(page, pageSize);
            const payload = res?.data || {};
            const prescriptionsList = payload.prescriptions || [];

            if (Array.isArray(prescriptionsList) && prescriptionsList.length > 0) {
              allPrescriptions = [...allPrescriptions, ...prescriptionsList];
            }
          } catch (pageErr) {
            console.error(`Error fetching page ${page}:`, pageErr);
            // Continue with what we have instead of failing completely
            break;
          }
        }
      }

      setPrescriptions(allPrescriptions);
      setTotal(allPrescriptions.length);
      setPage(1); // Reset to page 1 after loading all data

      if (allPrescriptions.length === 0) {
        setError("No prescriptions found");
      }

    } catch (err) {

      if (err.response?.status === 401) {
        setError("Session expired. Please login again.");
        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");
      } else {
        setError(err.response?.data?.message || "Failed to load prescriptions");
      }
      toast.error(err.response?.data?.message || "Failed to load prescriptions");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPrescriptions();
  }, []);

  useEffect(() => {
    setPage(1);
  }, [search, filterStatus, sortBy]);

  // Compute stats based on all loaded prescriptions
  const pendingCount = prescriptions.filter(p => p.status === "Pending").length;
  const approvedCount = prescriptions.filter(p => p.status === "Approved").length;
  const rejectedCount = prescriptions.filter(p => p.status === "Rejected").length;

  const stats = [
    { label: "All", value: prescriptions.length },
    { label: "Pending", value: pendingCount },
    { label: "Approved", value: approvedCount },
    { label: "Rejected", value: rejectedCount },
  ];

  // Combined filtering across all prescriptions
  const allFilteredPrescriptions = prescriptions.filter(prescription => {
    const matchesSearch = !search.trim() ||
      prescription._id?.toLowerCase().includes(search.toLowerCase()) ||
      prescription.userId?.name?.toLowerCase().includes(search.toLowerCase()) ||
      prescription.userId?.email?.toLowerCase().includes(search.toLowerCase()) ||
      prescription.notes?.toLowerCase().includes(search.toLowerCase());

    const matchesStatus = filterStatus === "All" || prescription.status === filterStatus;

    return matchesSearch && matchesStatus;
  });

  // Sort filtered prescriptions (latest first by default)
  const sortedPrescriptions = [...allFilteredPrescriptions].sort((a, b) => {
    const dateA = new Date(a.dateIssued || a.createdAt || a.uploadedAt || 0).getTime();
    const dateB = new Date(b.dateIssued || b.createdAt || b.uploadedAt || 0).getTime();

    switch (sortBy) {
      case "oldest":
        return dateA - dateB;
      case "name_asc":
        return (a.userId?.username || a.userId?.name || "").localeCompare(
          b.userId?.username || b.userId?.name || ""
        );
      case "name_desc":
        return (b.userId?.username || b.userId?.name || "").localeCompare(
          a.userId?.username || a.userId?.name || ""
        );
      case "status": {
        const order = { Pending: 1, Approved: 2, Rejected: 3 };
        return (order[a.status] || 99) - (order[b.status] || 99);
      }
      case "newest":
      default:
        return dateB - dateA;
    }
  });

  // Paginate the sorted results
  const totalFilteredPages = Math.ceil(sortedPrescriptions.length / limit);
  const filteredPrescriptions = sortedPrescriptions.slice(
    (page - 1) * limit,
    page * limit
  );

  // Handle status change
  const handleStatusChange = async (id, newStatus) => {
    try {
      const response = await adminApi.updatePrescriptionStatus(id, { status: newStatus });

      if (response.data.success) {
        setPrescriptions(prev =>
          prev.map(p => p._id === id ? { ...p, status: newStatus } : p)
        );
      } else {
        toast.error(response.data.message || "Failed to update status");
      }
    } catch (err) {
      console.error("Failed to update status", err);
      toast.error(err.response?.data?.message || "Failed to update status");
    }
  };

  // Handle delete
  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: "Delete Prescription?",
      text: "Are you sure you want to permanently delete this prescription?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Yes, Delete",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    try {
      setLoading(true);
      await adminApi.deletePrescription(id);
      Swal.fire({
        title: "Deleted!",
        text: "Prescription deleted successfully.",
        icon: "success",
        confirmButtonColor: "#10b981",
      });
      toast.success("Prescription deleted");
      fetchPrescriptions();
    } catch (err) {
      console.error("Delete failed", err?.response || err);
      toast.error(err?.response?.data?.message || "Failed to delete prescription");
    } finally {
      setLoading(false);
    }
  };

  // Bulk purge old prescriptions before cutoff date
  const handlePurgeOld = async () => {
    if (!purgeDate) {
      toast.error("Please select a cutoff date");
      return;
    }

    const result = await Swal.fire({
      title: "Purge Old Prescriptions?",
      html: `Are you sure you want to permanently delete all prescriptions uploaded before <b>${purgeDate}</b>?<br/><span class="text-xs text-red-500 font-semibold mt-1 block">⚠️ This action cannot be reversed.</span>`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Yes, Purge Now",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    try {
      setPurging(true);
      const res = await adminApi.deleteOldPrescriptions(purgeDate);
      if (res?.data?.success) {
        Swal.fire({
          title: "Cleaned Successfully!",
          text: res.data.message || "Old prescriptions deleted successfully.",
          icon: "success",
          confirmButtonColor: "#10b981",
        });
        setPurgeModalOpen(false);
        setPurgeDate("");
        fetchPrescriptions();
      } else {
        toast.error(res?.data?.message || "Failed to purge prescriptions");
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to purge prescriptions");
    } finally {
      setPurging(false);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!search.trim()) {
      fetchPrescriptions();
      return;
    }
    const filtered = prescriptions.filter(p =>
      p._id?.toLowerCase().includes(search.toLowerCase()) ||
      p.userId?.name?.toLowerCase().includes(search.toLowerCase()) ||
      p.notes?.toLowerCase().includes(search.toLowerCase())
    );
    setPrescriptions(filtered);
    setPage(1);
  };

  const clearSearch = () => {
    setSearch("");
    fetchPrescriptions();
  };

  const handleRefresh = () => {
    setSearch("");
    setFilterStatus("All");
    setSortBy("newest");
    setPage(1);
    fetchPrescriptions();
  };

  // Get image URL
  const getPrescriptionUrl = (url) => {
    if (!url) return null;
    if (url.startsWith('http')) return url;
    const normalizedUrl = url.startsWith('/prescriptions/')
      ? `/uploads${url}`
      : url.startsWith('/uploads')
        ? url
        : `/uploads/prescriptions/${url.replace(/^\/?prescriptions\//, '')}`;
    return `${API_URL}${normalizedUrl}`;
  };

  // Login required state
  if (error && error.includes("login")) {
    return (
      <div className="mx-auto mt-6 px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 rounded-2xl bg-gradient-to-r from-emerald-600 to-emerald-500 p-6 text-white shadow-lg"
        >
          <div className="flex items-center gap-3">
            <FileText className="h-8 w-8" />
            <h1 className="text-2xl font-semibold">Prescriptions</h1>
          </div>
        </motion.div>

        <div className="bg-white rounded-2xl shadow-md p-12 text-center">
          <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Lock className="w-10 h-10 text-red-500" />
          </div>
          <h2 className="text-xl font-semibold text-gray-800 mb-2">Authentication Required</h2>
          <p className="text-gray-600 mb-6">{error}</p>
          <button
            onClick={() => navigate("/login")}
            className="px-6 py-3 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition font-medium"
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto mt-6 px-4">
      {/* HEADER */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6 rounded-2xl bg-gradient-to-r from-emerald-600 to-emerald-500 p-6 text-white shadow-lg"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex flex-col">
            <div className="flex items-center gap-3">
              <FileText className="h-8 w-8" />
              <h1 className="text-2xl font-semibold">Prescriptions</h1>
            </div>
            <p className="text-white/80 text-sm mt-1">View and manage all prescriptions uploaded by users</p>
          </div>

          {/* Search */}
          <form onSubmit={handleSearch} className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search prescription..."
              className="w-full rounded-lg bg-white/90 pl-9 pr-20 py-2 text-sm sm:text-base text-gray-800 focus:outline-none focus:ring-2 focus:ring-white"
            />
            {search && (
              <button
                type="button"
                onClick={clearSearch}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-sm"
              >
                clear
              </button>
            )}
          </form>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort prescriptions"
              className="rounded-lg bg-white/95 text-gray-800 px-3 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-white shadow-sm cursor-pointer"
            >
              <option value="newest">Sort: Latest First</option>
              <option value="oldest">Sort: Oldest First</option>
              <option value="name_asc">Sort: User (A → Z)</option>
              <option value="name_desc">Sort: User (Z → A)</option>
              <option value="status">Sort: Status</option>
            </select>
            <button
              onClick={() => setPurgeModalOpen(true)}
              className="flex items-center gap-2 bg-red-500/80 hover:bg-red-600 text-white px-3 py-2 rounded-lg transition font-medium text-sm shadow-sm"
              title="Delete old prescriptions before a date"
            >
              <Trash2 size={16} /> <span>Clean Old</span>
            </button>
            <button
              onClick={handleRefresh}
              className="flex items-center gap-2 bg-white/20 hover:bg-white/30 text-white px-3 py-2 rounded-lg transition"
            >
              <RefreshCcw size={16} /> <span className="text-sm">Refresh</span>
            </button>
          </div>
        </div>
      </motion.div>

      {/* Stats + Filters */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        {stats.map(({ label, value }) => {
          const isActive = filterStatus === label;
          return (
            <div
              key={label}
              className="rounded-xl transition transform hover:scale-[1.02] cursor-pointer"
              onClick={() => setFilterStatus(label)}
            >
              <StatCard
                title={label}
                value={value}
                isActive={isActive}
                onClick={() => setFilterStatus(label)}
              />
            </div>
          );
        })}
        <div className="bg-white rounded-xl p-4 shadow-sm flex flex-col items-center">
          <p className="text-sm text-gray-500">Page</p>
          <p className="text-2xl font-bold text-gray-800">{page}</p>
        </div>
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block bg-white rounded-2xl shadow-md overflow-hidden">
        <table className="w-full text-sm sm:text-base">
          <thead className="bg-gray-50 text-gray-600">
            <tr>
              <th className="px-6 py-4 text-left">#</th>
              <th className="px-6 py-4 text-left">Prescription</th>
              <th className="px-6 py-4 text-left">User</th>
              <th className="px-6 py-4 text-left">Notes</th>
              <th className="px-6 py-4 text-left">Date</th>
              <th className="px-6 py-4 text-left">Status</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="6" className="px-6 py-8">
                  <div className="flex justify-center items-center py-8">
                    <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
                  </div>
                </td>
              </tr>
            ) : filteredPrescriptions.length === 0 ? (
              <tr>
                <td colSpan="6">
                  <EmptyState text="No prescriptions found" />
                </td>
              </tr>
            ) : (
              filteredPrescriptions.map((prescription, idx) => {
                const StatusIcon = statusConfig[prescription.status]?.icon || Clock;
                const prescriptionUrl = getPrescriptionUrl(prescription.prescriptionUrl);

                return (
                  <tr
                    key={prescription._id}
                    onClick={() => navigate(`/prescription/${prescription._id}`)}
                    className="border-t hover:bg-emerald-50 hover:cursor-pointer transition active:bg-emerald-100"
                  >
                    <td className="px-6 py-4 font-medium">
                      {(page - 1) * limit + idx + 1}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        {prescriptionUrl ? (
                          <div className="w-12 h-12 rounded-lg overflow-hidden bg-gray-100 flex items-center justify-center">
                            <img
                              src={prescriptionUrl}
                              alt="Prescription"
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.target.onerror = null;
                                e.target.style.display = 'none';
                              }}
                            />
                          </div>
                        ) : (
                          <div className="w-12 h-12 rounded-lg bg-gray-100 flex items-center justify-center">
                            <FileText className="w-6 h-6 text-gray-400" />
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="font-medium">
                          {prescription?.userId?.username || "Unknown User"}
                        </span>
                        <span className="text-xs text-gray-500">
                          {prescription?.userId?.email || "—"}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-gray-600 truncate max-w-[200px]" title={prescription.notes}>
                        {prescription.notes || "—"}
                      </p>
                    </td>
                    <td className="px-6 py-4 text-gray-600">
                      {(prescription.dateIssued || prescription.createdAt)
                        ? new Date(prescription.dateIssued || prescription.createdAt).toLocaleString("en-GB", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                            hour12: true,
                          })
                        : "—"
                      }
                    </td>
                    <td className="px-6 py-4" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center gap-2">
                        <div className="relative">
                          <select
                            value={prescription.status}
                            onChange={(e) => {
                              handleStatusChange(prescription._id, e.target.value);
                            }}
                            className={`appearance-none cursor-pointer px-3 py-2 pr-8 rounded-full text-sm font-medium outline-none transition
                              ${statusConfig[prescription.status]?.className || 'bg-gray-100 text-gray-700'}
                              hover:shadow-lg`}
                          >
                            {statusOptions.map((status) => (
                              <option key={status} value={status}>
                                {status}
                              </option>
                            ))}
                          </select>
                        </div>
                        {prescription.status === 'Approved' && prescription.userId?._id && (
                          <button
                            onClick={() =>
                              navigate('/messenger', {
                                state: {
                                  chatUser: {
                                    _id: prescription.userId._id,
                                    username: prescription.userId.username || prescription.userId.name || 'Patient',
                                    name: prescription.userId.name || prescription.userId.username || 'Patient',
                                    email: prescription.userId.email,
                                    phone: prescription.userId.phone,
                                  },
                                },
                              })
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium shadow-sm transition"
                            title="Live Chat with Patient"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            Chat
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <div className="md:hidden space-y-4">
        {loading ? (
          <LoadingSkeleton />
        ) : filteredPrescriptions.length === 0 ? (
          <EmptyState text="No prescriptions found" />
        ) : (
          filteredPrescriptions.map((prescription, idx) => {
            const StatusIcon = statusConfig[prescription.status]?.icon || Clock;
            const prescriptionUrl = getPrescriptionUrl(prescription.prescriptionUrl);

            return (
              <motion.div
                key={prescription._id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                onClick={() => navigate(`/prescription/${prescription._id}`)}
                className="bg-white rounded-2xl shadow-md p-4 hover:shadow-lg hover:border-emerald-200 transition-all cursor-pointer border border-gray-100"
              >
                <div className="flex justify-between items-center mb-3">
                  <span className="font-medium text-gray-800">
                    #{(page - 1) * limit + idx + 1}
                  </span>
                  <div className="relative" onClick={(e) => e.stopPropagation()}>
                    <select
                      value={prescription.status}
                      onChange={(e) => {
                        handleStatusChange(prescription._id, e.target.value);
                      }}
                      className={`appearance-none cursor-pointer px-3 py-1 pr-8 rounded-full text-sm font-medium outline-none transition
                        ${statusConfig[prescription.status]?.className || 'bg-gray-100 text-gray-700'}
                        hover:shadow-lg`}
                    >
                      {statusOptions.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-1 top-1/2 -translate-y-1/2 h-4 w-4 pointer-events-none text-inherit" />
                  </div>
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2 text-gray-600">
                    <User className="w-4 h-4" />
                    <span>{prescription.userId?.name || "Unknown User"}</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-600">
                    <Mail className="w-4 h-4" />
                    <span>{prescription.userId?.email || "—"}</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-600">
                    <Calendar className="w-4 h-4" />
                    <span>
                      {(prescription.dateIssued || prescription.createdAt)
                        ? new Date(prescription.dateIssued || prescription.createdAt).toLocaleString("en-GB", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                            hour12: true,
                          })
                        : "—"
                      }
                    </span>
                  </div>
                  {prescription.notes && (
                    <p className="text-gray-600 bg-gray-50 p-2 rounded-lg">
                      {prescription.notes}
                    </p>
                  )}
                </div>
              </motion.div>
            );
          })
        )}
      </div>

      {/* Pagination */}
      <div className="mt-6 flex justify-between items-center text-sm text-gray-600">
        <p>Page {page} of {totalFilteredPages || 1} (Total: {allFilteredPrescriptions.length} results)</p>
        <div className="flex gap-2">
          <button
            onClick={() => setPage((p) => Math.max(p - 1, 1))}
            disabled={page === 1}
            className="px-4 py-2 border rounded-lg hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            Previous
          </button>
          <button
            onClick={() => setPage((p) => Math.min(p + 1, totalFilteredPages || 1))}
            disabled={page >= (totalFilteredPages || 1)}
            className="px-4 py-2 border rounded-lg hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            Next
          </button>
        </div>
      </div>

      {/* Bulk Delete / Purge Modal */}
      {purgeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-100 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2 text-red-600 font-bold text-base">
                <Trash2 className="w-5 h-5" />
                <h3>Purge Old Prescriptions</h3>
              </div>
              <button
                onClick={() => setPurgeModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 p-1 rounded-full transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <p className="text-sm text-gray-600">
                Select a cutoff date. All prescriptions uploaded <b className="text-gray-900">before this date</b> will be permanently removed to free database space.
              </p>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Cutoff Date
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="date"
                    value={purgeDate}
                    onChange={(e) => setPurgeDate(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-red-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="p-3 bg-red-50 rounded-xl border border-red-100 text-xs text-red-700 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-red-500" />
                <span>
                  <b>Caution:</b> This operation permanently deletes database records and stored prescription images before the chosen date.
                </span>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setPurgeModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-xl transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handlePurgeOld}
                disabled={purging || !purgeDate}
                className="flex items-center gap-1.5 px-4 py-2 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-xs font-semibold rounded-xl shadow-md transition"
              >
                {purging ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Purging...
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" /> Confirm Purge
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PrescriptionListPage;

