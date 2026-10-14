// src/AdminPages/RetailersPage.jsx
import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Store,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  Filter,
  Eye,
  FileText,
  Phone,
  MapPin,
  TrendingUp,
  Package,
  ShoppingBag,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  RefreshCw,
  X,
  FileCheck,
} from "lucide-react";
import { adminApi } from "../api/adminApi";
import { toast } from "react-toastify";
import Swal from "sweetalert2";

export default function RetailersPage() {
  const [sellers, setSellers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Filters
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [search, setSearch] = useState("");

  // History / Details Modal
  const [selectedSeller, setSelectedSeller] = useState(null);
  const [historyData, setHistoryData] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fetchSellers = async () => {
    try {
      setLoading(true);
      const res = await adminApi.getRetailers({
        page,
        limit,
        status: statusFilter === "all" ? undefined : statusFilter,
        sellerType: typeFilter === "all" ? undefined : typeFilter,
        search: search.trim() || undefined,
      });

      if (res.data?.success) {
        setSellers(res.data.data || []);
        setTotalPages(res.data.pagination?.totalPages || 1);
        setTotalCount(res.data.pagination?.total || 0);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load retailers");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSellers();
  }, [page, statusFilter, typeFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchSellers();
  };

  // Verify Seller Handler with SweetAlert2
  const handleVerify = async (seller) => {
    const result = await Swal.fire({
      title: "Verify & Approve Seller",
      html: `Are you sure you want to approve <b>${seller.storeName}</b> (Owner: ${seller.ownerName})? This will allow them to sell products and participate in B2B medicine requisitions.`,
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#10b981",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Yes, Approve Seller",
      cancelButtonText: "Cancel",
    });

    if (result.isConfirmed) {
      try {
        const res = await adminApi.verifyRetailer(seller._id);
        if (res.data?.success) {
          Swal.fire({
            title: "Verified!",
            text: `${seller.storeName} is now an authorized seller on MediSynthia.`,
            icon: "success",
            confirmButtonColor: "#10b981",
          });
          toast.success(res.data.message || "Seller verified successfully");
          fetchSellers();
          if (selectedSeller?._id === seller._id) {
            fetchSellerHistory(seller._id);
          }
        }
      } catch (err) {
        toast.error(err.response?.data?.message || "Verification failed");
      }
    }
  };

  // Reject Seller Handler with SweetAlert2 text input
  const handleReject = async (seller) => {
    const { value: reason } = await Swal.fire({
      title: "Reject Seller Application",
      input: "textarea",
      inputLabel: `Rejection Reason for ${seller.storeName}:`,
      inputPlaceholder: "Specify missing documents, invalid drug license, or other verification issue...",
      inputAttributes: {
        "aria-label": "Type your rejection reason here",
      },
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Reject Application",
      cancelButtonText: "Cancel",
      inputValidator: (value) => {
        if (!value || !value.trim()) {
          return "You must provide a rejection reason for the applicant!";
        }
      },
    });

    if (reason) {
      try {
        const res = await adminApi.rejectRetailer(seller._id, reason.trim());
        if (res.data?.success) {
          Swal.fire({
            title: "Application Rejected",
            text: `Application has been marked as rejected with reason: "${reason}"`,
            icon: "info",
            confirmButtonColor: "#3b82f6",
          });
          toast.info("Seller application rejected");
          fetchSellers();
          if (selectedSeller?._id === seller._id) {
            fetchSellerHistory(seller._id);
          }
        }
      } catch (err) {
        toast.error(err.response?.data?.message || "Rejection failed");
      }
    }
  };

  // Open detailed History & Audit modal
  const fetchSellerHistory = async (id) => {
    try {
      setHistoryLoading(true);
      const res = await adminApi.getRetailerHistory(id);
      if (res.data?.success) {
        setHistoryData(res.data.data);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load seller history");
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleOpenDetails = (seller) => {
    setSelectedSeller(seller);
    setIsModalOpen(true);
    fetchSellerHistory(seller._id);
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case "approved":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Verified
          </span>
        );
      case "rejected":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-800 border border-red-200">
            <XCircle className="w-3.5 h-3.5 text-red-600" /> Rejected
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200">
            <Clock className="w-3.5 h-3.5 text-amber-600" /> Pending Review
          </span>
        );
    }
  };

  return (
    <div className="max-w-7xl mx-auto py-6 space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-emerald-700 via-teal-700 to-cyan-800 rounded-2xl p-6 text-white shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 bg-white/10 rounded-xl backdrop-blur-md">
              <Store className="w-6 h-6 text-emerald-200" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight">
              Retailers & Store Owners Management
            </h1>
          </div>
          <p className="text-sm text-emerald-100 mt-1 max-w-2xl">
            Admin verification, license review, and sales history for external store owners and retail sellers.
          </p>
        </div>

        <div className="flex items-center gap-3 bg-white/10 px-4 py-2 rounded-xl backdrop-blur-md">
          <ShieldCheck className="w-5 h-5 text-emerald-300" />
          <span className="text-sm font-medium">
            Total Sellers: <strong className="text-white text-base">{totalCount}</strong>
          </span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 flex flex-col md:flex-row gap-4 items-center justify-between">
        <form onSubmit={handleSearchSubmit} className="flex-1 w-full md:max-w-md relative">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by store name, owner, or license..."
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
          />
        </form>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {/* Status Filter */}
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-gray-400" />
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Verified / Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          {/* Seller Type Filter */}
          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="all">All Seller Types</option>
            <option value="store_owner">Store Owner (Medicine Provider)</option>
            <option value="retailer">Retail Seller</option>
          </select>

          <button
            onClick={() => {
              setSearch("");
              setStatusFilter("all");
              setTypeFilter("all");
              setPage(1);
              fetchSellers();
            }}
            title="Refresh"
            className="p-2 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 transition"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Sellers Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center text-gray-400">
            <RefreshCw className="w-8 h-8 animate-spin text-emerald-500 mb-2" />
            <p className="text-sm">Loading registered retailers...</p>
          </div>
        ) : sellers.length === 0 ? (
          <div className="py-20 flex flex-col items-center justify-center text-gray-400">
            <Store className="w-12 h-12 text-gray-300 mb-3" />
            <p className="text-base font-medium text-gray-600">No sellers found</p>
            <p className="text-sm text-gray-400">Try adjusting your filters or search query.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-semibold text-xs uppercase tracking-wider">
                  <th className="py-3.5 px-4">Store & Owner</th>
                  <th className="py-3.5 px-4">Seller Type</th>
                  <th className="py-3.5 px-4">Contact & Location</th>
                  <th className="py-3.5 px-4">Licenses & NID</th>
                  <th className="py-3.5 px-4">Verification</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {sellers.map((seller) => (
                  <tr key={seller._id} className="hover:bg-gray-50/70 transition">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-gray-900">{seller.storeName}</div>
                      <div className="text-xs text-gray-500">Owner: {seller.ownerName}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          seller.sellerType === "store_owner"
                            ? "bg-purple-100 text-purple-800 border border-purple-200"
                            : "bg-blue-100 text-blue-800 border border-blue-200"
                        }`}
                      >
                        {seller.sellerType === "store_owner" ? "Store Owner" : "Retail Seller"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-gray-600">
                      <div className="flex items-center gap-1 text-gray-800">
                        <Phone className="w-3.5 h-3.5 text-gray-400" />
                        {seller.phone}
                      </div>
                      {seller.storeAddress?.city && (
                        <div className="flex items-center gap-1 text-gray-500 mt-0.5">
                          <MapPin className="w-3.5 h-3.5 text-gray-400" />
                          {seller.storeAddress.city}, {seller.storeAddress.district || ""}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono text-gray-600">
                      <div>
                        Trade: <span className="font-medium text-gray-800">{seller.tradeLicenseNo}</span>
                      </div>
                      {seller.drugLicenseNo && (
                        <div>
                          Drug: <span className="font-medium text-gray-800">{seller.drugLicenseNo}</span>
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      {getStatusBadge(seller.verificationStatus)}
                      {seller.rejectionReason && (
                        <p className="text-[11px] text-red-500 mt-1 max-w-[200px] truncate" title={seller.rejectionReason}>
                          Reason: {seller.rejectionReason}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenDetails(seller)}
                          className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 border border-emerald-200 transition"
                          title="View History & Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        {seller.verificationStatus !== "approved" && (
                          <button
                            onClick={() => handleVerify(seller)}
                            className="p-1.5 rounded-lg text-emerald-700 bg-emerald-100 hover:bg-emerald-200 transition"
                            title="Verify / Approve Seller"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </button>
                        )}

                        {seller.verificationStatus !== "rejected" && (
                          <button
                            onClick={() => handleReject(seller)}
                            className="p-1.5 rounded-lg text-red-700 bg-red-100 hover:bg-red-200 transition"
                            title="Reject Application"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="py-3 px-4 border-t border-gray-100 flex items-center justify-between text-sm text-gray-500">
            <div>
              Showing page {page} of {totalPages}
            </div>
            <div className="flex gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 border border-gray-200 rounded-lg disabled:opacity-40 hover:bg-gray-50 transition"
              >
                Previous
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 border border-gray-200 rounded-lg disabled:opacity-40 hover:bg-gray-50 transition"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Seller History & Verification Audit Modal */}
      <AnimatePresence>
        {isModalOpen && selectedSeller && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col z-10"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between p-6 border-b border-gray-100 bg-gray-50">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-emerald-100 text-emerald-800 rounded-xl">
                    <Store className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-gray-900">
                      {selectedSeller.storeName}
                    </h2>
                    <p className="text-xs text-gray-500">
                      Owner: {selectedSeller.ownerName} &bull; Type:{" "}
                      <span className="capitalize font-semibold">
                        {selectedSeller.sellerType?.replace("_", " ")}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {getStatusBadge(selectedSeller.verificationStatus)}
                  <button
                    onClick={() => setIsModalOpen(false)}
                    className="p-2 hover:bg-gray-200 rounded-full transition text-gray-500"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Modal Body */}
              <div className="overflow-y-auto p-6 space-y-6 flex-1 text-sm">
                {/* Status and Action banner if not approved */}
                {selectedSeller.verificationStatus === "pending" && (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-amber-800">
                      <AlertCircle className="w-5 h-5 text-amber-600" />
                      <div>
                        <strong className="block text-sm">Application Pending Verification</strong>
                        <span className="text-xs">
                          Review documents below and verify or reject this seller application.
                        </span>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleVerify(selectedSeller)}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow transition"
                      >
                        Approve & Verify
                      </button>
                      <button
                        onClick={() => handleReject(selectedSeller)}
                        className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold shadow transition"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                )}

                {/* Profile & Legal Details Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 space-y-2">
                    <h3 className="font-semibold text-gray-900 flex items-center gap-2 text-xs uppercase tracking-wider text-emerald-800">
                      <FileCheck className="w-4 h-4" /> Legal & Registration Info
                    </h3>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-gray-400 block">Trade License:</span>
                        <strong className="text-gray-800 font-mono">
                          {selectedSeller.tradeLicenseNo}
                        </strong>
                      </div>
                      <div>
                        <span className="text-gray-400 block">Drug License:</span>
                        <strong className="text-gray-800 font-mono">
                          {selectedSeller.drugLicenseNo || "N/A"}
                        </strong>
                      </div>
                      <div>
                        <span className="text-gray-400 block">NID Number:</span>
                        <strong className="text-gray-800 font-mono">
                          {selectedSeller.nidNo}
                        </strong>
                      </div>
                      <div>
                        <span className="text-gray-400 block">Application Date:</span>
                        <strong className="text-gray-800">
                          {new Date(selectedSeller.createdAt).toLocaleDateString()}
                        </strong>
                      </div>
                    </div>
                  </div>

                  <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 space-y-2">
                    <h3 className="font-semibold text-gray-900 flex items-center gap-2 text-xs uppercase tracking-wider text-emerald-800">
                      <MapPin className="w-4 h-4" /> Store Location & Contact
                    </h3>
                    <div className="text-xs space-y-1">
                      <p>
                        <span className="text-gray-400">Phone: </span>
                        <strong>{selectedSeller.phone}</strong>
                      </p>
                      <p>
                        <span className="text-gray-400">Address: </span>
                        {selectedSeller.storeAddress?.street || ""},{" "}
                        {selectedSeller.storeAddress?.city || ""},{" "}
                        {selectedSeller.storeAddress?.district || ""}
                      </p>
                    </div>
                  </div>
                </div>

                {/* History Analytics Metrics (Criterion 27) */}
                {historyLoading ? (
                  <div className="py-12 flex justify-center text-gray-400">
                    <RefreshCw className="w-6 h-6 animate-spin text-emerald-500" />
                  </div>
                ) : historyData ? (
                  <div className="space-y-6">
                    <div>
                      <h3 className="font-bold text-gray-800 text-sm mb-3 flex items-center gap-2">
                        <TrendingUp className="w-4 h-4 text-emerald-600" /> Retailer Performance & Sales History
                      </h3>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div className="bg-emerald-50 border border-emerald-100 p-3 rounded-xl">
                          <p className="text-xs text-emerald-700">Listed Products</p>
                          <p className="text-xl font-bold text-emerald-900 mt-1">
                            {historyData.summary?.totalProductsListed || 0}
                          </p>
                        </div>
                        <div className="bg-blue-50 border border-blue-100 p-3 rounded-xl">
                          <p className="text-xs text-blue-700">Orders Handled</p>
                          <p className="text-xl font-bold text-blue-900 mt-1">
                            {historyData.summary?.totalOrdersCount || 0}
                          </p>
                        </div>
                        <div className="bg-purple-50 border border-purple-100 p-3 rounded-xl">
                          <p className="text-xs text-purple-700">Total Sales (৳)</p>
                          <p className="text-xl font-bold text-purple-900 mt-1">
                            ৳{historyData.summary?.totalSalesRevenue?.toFixed(2) || "0.00"}
                          </p>
                        </div>
                        <div className="bg-amber-50 border border-amber-100 p-3 rounded-xl">
                          <p className="text-xs text-amber-700">Items Sold</p>
                          <p className="text-xl font-bold text-amber-900 mt-1">
                            {historyData.summary?.totalItemsSold || 0}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Products Listed by this store */}
                    <div>
                      <h4 className="font-semibold text-gray-800 text-xs uppercase tracking-wider mb-2 flex items-center gap-1.5">
                        <Package className="w-4 h-4 text-gray-500" /> Medicines / Products in Store (
                        {historyData.products?.length || 0})
                      </h4>
                      {historyData.products?.length === 0 ? (
                        <p className="text-xs text-gray-400 bg-gray-50 p-3 rounded-lg">
                          No products listed yet by this seller.
                        </p>
                      ) : (
                        <div className="max-h-48 overflow-y-auto border border-gray-100 rounded-lg">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-gray-50 text-gray-500 border-b">
                              <tr>
                                <th className="p-2.5">Product Name</th>
                                <th className="p-2.5">Category</th>
                                <th className="p-2.5">Price</th>
                                <th className="p-2.5">Status</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                              {historyData.products?.map((p) => (
                                <tr key={p._id}>
                                  <td className="p-2.5 font-medium text-gray-800">{p.productName}</td>
                                  <td className="p-2.5 text-gray-500">{p.category?.categoryName || "-"}</td>
                                  <td className="p-2.5 font-semibold text-emerald-600">৳{p.productPrice}</td>
                                  <td className="p-2.5">
                                    <span
                                      className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                                        p.isAvailable ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                                      }`}
                                    >
                                      {p.isAvailable ? "In Stock" : "Unavailable"}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                    {/* Recent Orders containing products from this store */}
                    <div>
                      <h4 className="font-semibold text-gray-800 text-xs uppercase tracking-wider mb-2 flex items-center gap-1.5">
                        <ShoppingBag className="w-4 h-4 text-gray-500" /> Customer Orders Sourced from Store (
                        {historyData.orders?.length || 0})
                      </h4>
                      {historyData.orders?.length === 0 ? (
                        <p className="text-xs text-gray-400 bg-gray-50 p-3 rounded-lg">
                          No customer orders recorded for this store yet.
                        </p>
                      ) : (
                        <div className="max-h-48 overflow-y-auto border border-gray-100 rounded-lg">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-gray-50 text-gray-500 border-b">
                              <tr>
                                <th className="p-2.5">Order ID</th>
                                <th className="p-2.5">Customer</th>
                                <th className="p-2.5">Store Items</th>
                                <th className="p-2.5">Store Subtotal</th>
                                <th className="p-2.5">Status</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                              {historyData.orders?.map((ord) => (
                                <tr key={ord._id}>
                                  <td className="p-2.5 font-mono font-medium text-blue-600">{ord.orderId}</td>
                                  <td className="p-2.5 text-gray-700">
                                    {ord.customer?.username || ord.customer?.name || "Guest"}
                                  </td>
                                  <td className="p-2.5 text-gray-500">{ord.retailerItems?.length || 0} items</td>
                                  <td className="p-2.5 font-semibold text-emerald-600">
                                    ৳{ord.retailerOrderTotal?.toFixed(2)}
                                  </td>
                                  <td className="p-2.5 font-medium">{ord.orderStatus}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                ) : null}
              </div>

              {/* Modal Footer */}
              <div className="p-4 border-t border-gray-100 bg-gray-50 flex justify-end">
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold rounded-lg text-xs transition"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
