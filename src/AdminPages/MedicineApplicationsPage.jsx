// src/AdminPages/MedicineApplicationsPage.jsx
import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FileText,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  Filter,
  Eye,
  Store,
  Phone,
  RefreshCw,
  X,
  AlertCircle,
  Pill,
} from "lucide-react";
import { adminApi } from "../api/adminApi";
import { toast } from "react-toastify";
import Swal from "sweetalert2";

export default function MedicineApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedApp, setSelectedApp] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fetchApplications = async () => {
    try {
      setLoading(true);
      const res = await adminApi.getMedicineApplications({
        page,
        limit,
        status: statusFilter === "all" ? undefined : statusFilter,
        search: search.trim() || undefined,
      });

      if (res.data?.success) {
        setApplications(res.data.data || []);
        setTotalPages(res.data.pagination?.totalPages || 1);
        setTotalCount(res.data.pagination?.total || 0);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load medicine applications");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, [page, statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchApplications();
  };

  // Approve Application via SweetAlert2
  const handleApprove = async (app) => {
    const result = await Swal.fire({
      title: "Approve Medicine Application?",
      html: `Are you sure you want to approve medicine sales permission for <b>${app.storeName || "this store"}</b>?`,
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#10b981",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Yes, Approve",
      cancelButtonText: "Cancel",
    });

    if (result.isConfirmed) {
      try {
        const res = await adminApi.approveMedicineApplication(app._id);
        if (res.data?.success) {
          Swal.fire({
            title: "Application Approved!",
            text: "Store owner has been granted permission to sell medicines.",
            icon: "success",
            confirmButtonColor: "#10b981",
          });
          toast.success(res.data.message || "Medicine application approved!");
          fetchApplications();
          if (selectedApp?._id === app._id) setIsModalOpen(false);
        }
      } catch (err) {
        toast.error(err.response?.data?.message || "Failed to approve application");
      }
    }
  };

  // Reject Application via SweetAlert2 text prompt
  const handleReject = async (app) => {
    const { value: reason } = await Swal.fire({
      title: "Reject Medicine Application",
      input: "textarea",
      inputLabel: "Rejection Reason:",
      inputPlaceholder: "Specify missing drug license, unverified medicine items, etc...",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Reject Application",
      cancelButtonText: "Cancel",
      inputValidator: (value) => {
        if (!value || !value.trim()) {
          return "Please enter a reason for rejecting this application!";
        }
      },
    });

    if (reason) {
      try {
        const res = await adminApi.rejectMedicineApplication(app._id, reason.trim());
        if (res.data?.success) {
          Swal.fire({
            title: "Application Rejected",
            text: `Reason: ${reason}`,
            icon: "info",
            confirmButtonColor: "#3b82f6",
          });
          toast.info("Medicine application rejected");
          fetchApplications();
          if (selectedApp?._id === app._id) setIsModalOpen(false);
        }
      } catch (err) {
        toast.error(err.response?.data?.message || "Failed to reject application");
      }
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case "approved":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Approved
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
      <div className="bg-gradient-to-r from-teal-700 via-cyan-800 to-emerald-800 rounded-2xl p-6 text-white shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 bg-white/10 rounded-xl backdrop-blur-md">
              <Pill className="w-6 h-6 text-cyan-200" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight">
              Medicine Applications Oversight
            </h1>
          </div>
          <p className="text-sm text-cyan-100 mt-1 max-w-2xl">
            Review and approve third-party store owners applying to supply and sell medicines on MediSynthia.
          </p>
        </div>

        <div className="flex items-center gap-3 bg-white/10 px-4 py-2 rounded-xl backdrop-blur-md">
          <FileText className="w-5 h-5 text-cyan-300" />
          <span className="text-sm font-medium">
            Applications: <strong className="text-white text-base">{totalCount}</strong>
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
            placeholder="Search by store name or applicant phone..."
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
          />
        </form>

        <div className="flex items-center gap-3">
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
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          <button
            onClick={() => {
              setSearch("");
              setStatusFilter("all");
              setPage(1);
              fetchApplications();
            }}
            title="Refresh"
            className="p-2 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 transition"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Applications Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center text-gray-400">
            <RefreshCw className="w-8 h-8 animate-spin text-emerald-500 mb-2" />
            <p className="text-sm">Loading applications...</p>
          </div>
        ) : applications.length === 0 ? (
          <div className="py-20 flex flex-col items-center justify-center text-gray-400">
            <Pill className="w-12 h-12 text-gray-300 mb-3" />
            <p className="text-base font-medium text-gray-600">No medicine applications found</p>
            <p className="text-sm text-gray-400">Try adjusting your filters.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-semibold text-xs uppercase tracking-wider">
                  <th className="py-3.5 px-4">Store Name</th>
                  <th className="py-3.5 px-4">Applicant & Contact</th>
                  <th className="py-3.5 px-4">Proposed Medicines</th>
                  <th className="py-3.5 px-4">Submitted Date</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {applications.map((app) => (
                  <tr key={app._id} className="hover:bg-gray-50/70 transition">
                    <td className="py-3.5 px-4 font-semibold text-gray-900">
                      <div className="flex items-center gap-2">
                        <Store className="w-4 h-4 text-teal-600" />
                        {app.storeName || "External Store"}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-gray-600">
                      <div className="font-medium text-gray-800">
                        {app.applicantName || app.storeOwnerId?.username || "Store Owner"}
                      </div>
                      <div className="flex items-center gap-1 text-gray-500 mt-0.5">
                        <Phone className="w-3.5 h-3.5 text-gray-400" />
                        {app.contactPhone || app.storeOwnerId?.phone || "-"}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-gray-600">
                      {app.proposedMedicines?.length ? (
                        <span>{app.proposedMedicines.length} medicine items</span>
                      ) : (
                        <span className="text-gray-400 italic">Catalog permission</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-gray-500">
                      {new Date(app.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-4">
                      {getStatusBadge(app.status)}
                      {app.rejectionReason && (
                        <p className="text-[11px] text-red-500 mt-1 max-w-[200px] truncate" title={app.rejectionReason}>
                          {app.rejectionReason}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => {
                            setSelectedApp(app);
                            setIsModalOpen(true);
                          }}
                          className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 border border-emerald-200 transition"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        {app.status === "pending" && (
                          <>
                            <button
                              onClick={() => handleApprove(app)}
                              className="p-1.5 rounded-lg text-emerald-700 bg-emerald-100 hover:bg-emerald-200 transition"
                              title="Approve"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleReject(app)}
                              className="p-1.5 rounded-lg text-red-700 bg-red-100 hover:bg-red-200 transition"
                              title="Reject"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          </>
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

      {/* Application Details Modal */}
      <AnimatePresence>
        {isModalOpen && selectedApp && (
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
              className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col z-10"
            >
              <div className="flex items-center justify-between p-6 border-b border-gray-100 bg-gray-50">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-teal-100 text-teal-800 rounded-xl">
                    <Pill className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-gray-900">
                      {selectedApp.storeName || "Medicine Application"}
                    </h2>
                    <p className="text-xs text-gray-500">
                      Applicant: {selectedApp.applicantName || selectedApp.storeOwnerId?.username}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {getStatusBadge(selectedApp.status)}
                  <button
                    onClick={() => setIsModalOpen(false)}
                    className="p-2 hover:bg-gray-200 rounded-full transition text-gray-500"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="overflow-y-auto p-6 space-y-4 flex-1 text-sm">
                <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 space-y-2 text-xs">
                  <p>
                    <span className="text-gray-400">Phone: </span>
                    <strong className="text-gray-800">{selectedApp.contactPhone || selectedApp.storeOwnerId?.phone}</strong>
                  </p>
                  <p>
                    <span className="text-gray-400">Drug License / Cert: </span>
                    <strong className="text-gray-800 font-mono">{selectedApp.drugLicenseNo || "Submitted with Retailer profile"}</strong>
                  </p>
                  {selectedApp.message && (
                    <div className="pt-2 border-t border-gray-200">
                      <span className="text-gray-400 block mb-1">Applicant Note:</span>
                      <p className="text-gray-700 italic bg-white p-2.5 rounded border border-gray-100">
                        "{selectedApp.message}"
                      </p>
                    </div>
                  )}
                </div>

                {selectedApp.proposedMedicines?.length > 0 && (
                  <div>
                    <h3 className="font-bold text-xs uppercase tracking-wider text-gray-700 mb-2">
                      Proposed Medicine Items
                    </h3>
                    <div className="border border-gray-100 rounded-lg overflow-hidden">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-gray-50 text-gray-500 border-b">
                          <tr>
                            <th className="p-2.5">Medicine Name</th>
                            <th className="p-2.5">Generic</th>
                            <th className="p-2.5">Price</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {selectedApp.proposedMedicines.map((m, idx) => (
                            <tr key={idx}>
                              <td className="p-2.5 font-medium text-gray-800">{m.name}</td>
                              <td className="p-2.5 text-gray-500">{m.generic || "-"}</td>
                              <td className="p-2.5 font-semibold text-emerald-600">৳{m.price || "-"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>

              <div className="p-4 border-t border-gray-100 bg-gray-50 flex justify-between items-center">
                {selectedApp.status === "pending" ? (
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleApprove(selectedApp)}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow transition"
                    >
                      Approve Application
                    </button>
                    <button
                      onClick={() => handleReject(selectedApp)}
                      className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold shadow transition"
                    >
                      Reject Application
                    </button>
                  </div>
                ) : (
                  <div />
                )}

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
