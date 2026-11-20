import React, { useEffect, useState, useCallback } from "react";
import { adminApi, API_URL } from "../api/adminApi";
import { useNavigate } from "react-router-dom";
import {
  FileText,
  Search,
  RefreshCcw,
  Trash2,
  User,
  Mail,
  Calendar,
  Lock,
  AlertCircle,
  Loader2,
  ChevronDown,
  MessageCircle,
} from "lucide-react";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import { useAuth } from "../hooks/useAuth";
import {
  PageContainer,
  PageHeader,
  StatusDot,
  ModalShell,
} from "../components/AdminUI";

const statusToneMap = {
  Pending: "warning",
  Approved: "success",
  Rejected: "danger",
};

const statusOptions = ["Pending", "Approved", "Rejected"];

const StatCard = ({ title, value, isActive, onClick, infoOnly }) => {
  const Tag = infoOnly ? "div" : "button";
  return (
    <Tag
      type={infoOnly ? undefined : "button"}
      onClick={infoOnly ? undefined : onClick}
      className={`w-full text-left bg-white dark:bg-[#19191b] border p-4 rounded-[12px] flex flex-col justify-between transition-colors duration-150 ${
        isActive
          ? "border-[#059669] dark:border-[#10b981]"
          : "border-neutral-900/[0.08] dark:border-white/[0.08]"
      } ${!infoOnly ? "hover:bg-[#fafafa] dark:hover:bg-[#232325] cursor-pointer" : ""}`}
    >
      <p className="text-[12px] text-[#737373] dark:text-[#85858b]">{title}</p>
      <h2 className="text-[22px] font-mono tabular-nums font-medium text-[#171717] dark:text-[#ededed] mt-1">
        {value}
      </h2>
    </Tag>
  );
};

const EmptyState = ({ text = "No data found" }) => (
  <div className="text-center py-14 text-[#737373] dark:text-[#85858b]">
    <FileText className="w-10 h-10 mx-auto mb-3 opacity-60" strokeWidth={1.5} />
    <p className="text-[14px] font-medium text-[#525252] dark:text-[#a1a1a6]">
      {text}
    </p>
  </div>
);

const PrescriptionListPage = () => {
  const navigate = useNavigate();
  useAuth();

  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [filterStatus, setFilterStatus] = useState("All");
  const [sortBy, setSortBy] = useState("newest");

  // Purge old prescriptions by date states
  const [purgeModalOpen, setPurgeModalOpen] = useState(false);
  const [purgeDate, setPurgeDate] = useState("");
  const [purging, setPurging] = useState(false);

  const fetchPrescriptions = useCallback(async () => {
    setLoading(true);
    setError(null);
    const safetyTimer = setTimeout(() => setLoading(false), 5000);

    try {
      let allPrescriptions = [];
      let totalPagesCount = 1;
      const pageSize = 100;

      const firstRes = await adminApi.getAllPrescriptions(1, pageSize);
      const payload = firstRes?.data || {};
      const prescriptionsList = payload.prescriptions || [];

      if (Array.isArray(prescriptionsList) && prescriptionsList.length > 0) {
        allPrescriptions = [...prescriptionsList];
      }

      totalPagesCount = payload.totalPages || 1;

      if (totalPagesCount > 1) {
        const remainingPromises = [];
        for (let p = 2; p <= totalPagesCount; p++) {
          remainingPromises.push(adminApi.getAllPrescriptions(p, pageSize));
        }
        const results = await Promise.allSettled(remainingPromises);
        results.forEach((res) => {
          if (res.status === "fulfilled") {
            const list = res.value?.data?.prescriptions || [];
            if (Array.isArray(list) && list.length > 0) {
              allPrescriptions = [...allPrescriptions, ...list];
            }
          }
        });
      }

      setPrescriptions(allPrescriptions);
      setPage(1);

      if (allPrescriptions.length === 0) {
        setError("No prescriptions found");
      }
    } catch (err) {
      if (err.response?.status === 401) {
        setError("Session expired. Please login again.");
        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");
      } else {
        setError(
          err.response?.data?.message || "Failed to load prescriptions"
        );
      }
      toast.error(
        err.response?.data?.message || "Failed to load prescriptions"
      );
    } finally {
      clearTimeout(safetyTimer);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPrescriptions();
  }, [fetchPrescriptions]);

  useEffect(() => {
    setPage(1);
  }, [search, filterStatus, sortBy]);

  const pendingCount = prescriptions.filter(
    (p) => p.status === "Pending"
  ).length;
  const approvedCount = prescriptions.filter(
    (p) => p.status === "Approved"
  ).length;
  const rejectedCount = prescriptions.filter(
    (p) => p.status === "Rejected"
  ).length;

  const stats = [
    { label: "All", value: prescriptions.length },
    { label: "Pending", value: pendingCount },
    { label: "Approved", value: approvedCount },
    { label: "Rejected", value: rejectedCount },
  ];

  const allFilteredPrescriptions = prescriptions.filter((prescription) => {
    const matchesSearch =
      !search.trim() ||
      prescription._id?.toLowerCase().includes(search.toLowerCase()) ||
      prescription.userId?.name?.toLowerCase().includes(search.toLowerCase()) ||
      prescription.userId?.username
        ?.toLowerCase()
        .includes(search.toLowerCase()) ||
      prescription.userId?.email
        ?.toLowerCase()
        .includes(search.toLowerCase()) ||
      prescription.notes?.toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      filterStatus === "All" || prescription.status === filterStatus;

    return matchesSearch && matchesStatus;
  });

  const sortedPrescriptions = [...allFilteredPrescriptions].sort((a, b) => {
    const dateA = new Date(
      a.dateIssued || a.createdAt || a.uploadedAt || 0
    ).getTime();
    const dateB = new Date(
      b.dateIssued || b.createdAt || b.uploadedAt || 0
    ).getTime();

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

  const totalFilteredPages = Math.ceil(sortedPrescriptions.length / limit);
  const filteredPrescriptions = sortedPrescriptions.slice(
    (page - 1) * limit,
    page * limit
  );

  const handleStatusChange = async (id, newStatus) => {
    try {
      const response = await adminApi.updatePrescriptionStatus(id, {
        status: newStatus,
      });

      if (response.data.success) {
        setPrescriptions((prev) =>
          prev.map((p) => (p._id === id ? { ...p, status: newStatus } : p))
        );
      } else {
        toast.error(response.data.message || "Failed to update status");
      }
    } catch (err) {
      console.error("Failed to update status", err);
      toast.error(err.response?.data?.message || "Failed to update status");
    }
  };

  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: "Delete prescription?",
      text: "Are you sure you want to permanently delete this prescription?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#525252",
      confirmButtonText: "Yes, delete",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    try {
      setLoading(true);
      await adminApi.deletePrescription(id);
      Swal.fire({
        title: "Deleted",
        text: "Prescription deleted successfully.",
        icon: "success",
        confirmButtonColor: "#059669",
      });
      toast.success("Prescription deleted");
      fetchPrescriptions();
    } catch (err) {
      console.error("Delete failed", err?.response || err);
      toast.error(
        err?.response?.data?.message || "Failed to delete prescription"
      );
    } finally {
      setLoading(false);
    }
  };

  const handlePurgeOld = async () => {
    if (!purgeDate) {
      toast.error("Please select a cutoff date");
      return;
    }

    const result = await Swal.fire({
      title: "Purge old prescriptions?",
      html: `Are you sure you want to permanently delete all prescriptions uploaded before <b>${purgeDate}</b>?<br/><span class="text-xs text-red-500 font-semibold mt-1 block">This action cannot be reversed.</span>`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#525252",
      confirmButtonText: "Yes, purge now",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    try {
      setPurging(true);
      const res = await adminApi.deleteOldPrescriptions(purgeDate);
      if (res?.data?.success) {
        Swal.fire({
          title: "Cleaned successfully",
          text:
            res.data.message || "Old prescriptions deleted successfully.",
          icon: "success",
          confirmButtonColor: "#059669",
        });
        setPurgeModalOpen(false);
        setPurgeDate("");
        fetchPrescriptions();
      } else {
        toast.error(res?.data?.message || "Failed to purge prescriptions");
      }
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "Failed to purge prescriptions"
      );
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
    const filtered = prescriptions.filter(
      (p) =>
        p._id?.toLowerCase().includes(search.toLowerCase()) ||
        p.userId?.name?.toLowerCase().includes(search.toLowerCase()) ||
        p.userId?.username?.toLowerCase().includes(search.toLowerCase()) ||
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

  const getPrescriptionUrl = (url) => {
    if (!url) return null;
    if (url.startsWith("http")) return url;
    const normalizedUrl = url.startsWith("/prescriptions/")
      ? `/uploads${url}`
      : url.startsWith("/uploads")
      ? url
      : `/uploads/prescriptions/${url.replace(/^\/?prescriptions\//, "")}`;
    return `${API_URL}${normalizedUrl}`;
  };

  if (error && error.includes("login")) {
    return (
      <PageContainer>
        <PageHeader title="Prescriptions" syncing={false} />
        <div className="rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-12 text-center">
          <div className="w-12 h-12 rounded-[10px] border border-[#dc2626]/30 bg-[#dc2626]/10 flex items-center justify-center mx-auto mb-4">
            <Lock className="w-5 h-5 text-[#dc2626] dark:text-[#e5484d]" strokeWidth={1.5} />
          </div>
          <h2 className="text-[16px] font-medium text-[#171717] dark:text-[#ededed] mb-1">
            Authentication required
          </h2>
          <p className="text-[13px] text-[#737373] dark:text-[#85858b] mb-5">
            {error}
          </p>
          <button
            type="button"
            onClick={() => navigate("/login")}
            className="px-4 py-2 bg-[#171717] dark:bg-[#ededed] text-white dark:text-[#141415] rounded-[8px] text-[13px] font-medium"
          >
            Go to login
          </button>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <PageHeader
        title="Prescriptions"
        subtitle="Review, approve, or manage prescriptions uploaded by customers"
        syncing={loading}
        actions={
          <>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort prescriptions"
              className="rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] px-3 py-2 text-[13px] font-medium text-[#171717] dark:text-[#ededed] focus:outline-none focus:border-[#059669]"
            >
              <option value="newest">Sort: Latest first</option>
              <option value="oldest">Sort: Oldest first</option>
              <option value="name_asc">Sort: User (A to Z)</option>
              <option value="name_desc">Sort: User (Z to A)</option>
              <option value="status">Sort: Status</option>
            </select>
            <button
              type="button"
              onClick={() => setPurgeModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] border border-[#dc2626]/30 text-[#dc2626] dark:text-[#e5484d] bg-white dark:bg-[#19191b] hover:bg-[#dc2626]/10 text-[13px] font-medium transition-colors duration-150"
              title="Delete old prescriptions before a date"
            >
              <Trash2 className="w-4 h-4" strokeWidth={1.5} />
              <span>Clean old</span>
            </button>
            <button
              type="button"
              onClick={handleRefresh}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] text-[13px] font-medium text-[#171717] dark:text-[#ededed] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors duration-150"
            >
              <RefreshCcw
                className="w-4 h-4 text-[#525252] dark:text-[#a1a1a6]"
                strokeWidth={1.5}
              />
              <span>Refresh</span>
            </button>
          </>
        }
      />

      {/* Search */}
      <div className="mb-6">
        <form onSubmit={handleSearch} className="relative w-full sm:max-w-sm">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#737373] dark:text-[#85858b]"
            strokeWidth={1.5}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search prescription by ID, user, or notes..."
            className="w-full rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] pl-9 pr-14 py-2 text-[13px] text-[#171717] dark:text-[#ededed] placeholder:text-[#737373] dark:placeholder:text-[#85858b] focus:outline-none focus:border-[#059669] dark:focus:border-[#10b981]"
          />
          {search && (
            <button
              type="button"
              onClick={clearSearch}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[12px] text-[#737373] dark:text-[#85858b] hover:text-[#171717] dark:hover:text-[#ededed]"
            >
              Clear
            </button>
          )}
        </form>
      </div>

      {/* Stats + Filters */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
        {stats.map(({ label, value }) => (
          <StatCard
            key={label}
            title={label}
            value={value}
            isActive={filterStatus === label}
            onClick={() => setFilterStatus(label)}
          />
        ))}
        <StatCard title="Page" value={page} infoOnly />
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block overflow-x-auto rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b]">
        <table className="w-full text-[13px] text-[#171717] dark:text-[#ededed]">
          <thead className="bg-[#f4f4f5] dark:bg-[#232325] text-[#525252] dark:text-[#a1a1a6] border-b border-neutral-900/[0.08] dark:border-white/[0.08]">
            <tr>
              <th className="px-4 py-3 text-left font-medium">#</th>
              <th className="px-4 py-3 text-left font-medium">Prescription</th>
              <th className="px-4 py-3 text-left font-medium">User</th>
              <th className="px-4 py-3 text-left font-medium">Notes</th>
              <th className="px-4 py-3 text-left font-medium">Date</th>
              <th className="px-4 py-3 text-left font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-900/[0.06] dark:divide-white/[0.06]">
            {loading && prescriptions.length === 0 ? (
              <tr>
                <td
                  colSpan="6"
                  className="px-4 py-12 text-center text-[#737373] dark:text-[#85858b]"
                >
                  <Loader2
                    className="w-5 h-5 animate-spin mx-auto mb-2 text-[#059669] dark:text-[#10b981]"
                    strokeWidth={1.5}
                  />
                  <span>Loading prescriptions...</span>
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
                const prescriptionUrl = getPrescriptionUrl(
                  prescription.prescriptionUrl
                );

                return (
                  <tr
                    key={prescription._id}
                    onClick={() =>
                      navigate(`/prescription/${prescription._id}`)
                    }
                    className="hover:bg-[#f4f4f5]/60 dark:hover:bg-[#232325]/60 cursor-pointer transition-colors duration-150"
                  >
                    <td className="px-4 py-3 font-mono tabular-nums text-[#737373] dark:text-[#85858b]">
                      {(page - 1) * limit + idx + 1}
                    </td>
                    <td className="px-4 py-3">
                      {prescriptionUrl ? (
                        <div className="w-10 h-10 rounded-[8px] overflow-hidden border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] flex items-center justify-center">
                          <img
                            src={prescriptionUrl}
                            alt="Prescription"
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.style.display = "none";
                            }}
                          />
                        </div>
                      ) : (
                        <div className="w-10 h-10 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] flex items-center justify-center">
                          <FileText
                            className="w-4 h-4 text-[#737373] dark:text-[#85858b]"
                            strokeWidth={1.5}
                          />
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col">
                        <span className="font-medium text-[#171717] dark:text-[#ededed]">
                          {prescription?.userId?.username ||
                            prescription?.userId?.name ||
                            "Unknown user"}
                        </span>
                        <span className="text-[12px] text-[#737373] dark:text-[#85858b]">
                          {prescription?.userId?.email || "—"}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p
                        className="text-[#525252] dark:text-[#a1a1a6] truncate max-w-[200px]"
                        title={prescription.notes}
                      >
                        {prescription.notes || "—"}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-[12px] text-[#737373] dark:text-[#85858b]">
                      {prescription.dateIssued || prescription.createdAt
                        ? new Date(
                            prescription.dateIssued || prescription.createdAt
                          ).toLocaleString("en-GB", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                            hour12: true,
                          })
                        : "—"}
                    </td>
                    <td
                      className="px-4 py-3"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center gap-2">
                        <div className="relative">
                          <select
                            value={prescription.status}
                            onChange={(e) =>
                              handleStatusChange(
                                prescription._id,
                                e.target.value
                              )
                            }
                            className="appearance-none cursor-pointer pl-3 pr-7 py-1.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] text-[12px] font-medium text-[#171717] dark:text-[#ededed] focus:outline-none focus:border-[#059669]"
                          >
                            {statusOptions.map((status) => (
                              <option key={status} value={status}>
                                {status}
                              </option>
                            ))}
                          </select>
                          <ChevronDown
                            className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 pointer-events-none text-[#737373]"
                            strokeWidth={1.5}
                          />
                        </div>
                        <StatusDot
                          tone={statusToneMap[prescription.status] || "warning"}
                          label={prescription.status || "Pending"}
                        />
                        {prescription.status === "Approved" &&
                          prescription.userId?._id && (
                            <button
                              type="button"
                              onClick={() =>
                                navigate("/messenger", {
                                  state: {
                                    chatUser: {
                                      _id: prescription.userId._id,
                                      username:
                                        prescription.userId.username ||
                                        prescription.userId.name ||
                                        "Patient",
                                      name:
                                        prescription.userId.name ||
                                        prescription.userId.username ||
                                        "Patient",
                                      email: prescription.userId.email,
                                      phone: prescription.userId.phone,
                                    },
                                  },
                                })
                              }
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[8px] bg-[#059669] hover:bg-[#047857] text-white text-[12px] font-medium transition-colors duration-150"
                              title="Live chat with patient"
                            >
                              <MessageCircle
                                className="w-3.5 h-3.5"
                                strokeWidth={1.5}
                              />
                              <span>Chat</span>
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
      <div className="md:hidden space-y-3">
        {loading && prescriptions.length === 0 ? (
          <div className="rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-10 text-center text-[#737373]">
            <Loader2
              className="w-5 h-5 animate-spin mx-auto mb-2 text-[#059669]"
              strokeWidth={1.5}
            />
            <span className="text-[13px]">Loading prescriptions...</span>
          </div>
        ) : filteredPrescriptions.length === 0 ? (
          <div className="rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b]">
            <EmptyState text="No prescriptions found" />
          </div>
        ) : (
          filteredPrescriptions.map((prescription, idx) => (
            <div
              key={prescription._id}
              onClick={() => navigate(`/prescription/${prescription._id}`)}
              className="rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-4 cursor-pointer"
            >
              <div className="flex justify-between items-center mb-3">
                <span className="font-mono tabular-nums text-[13px] font-medium text-[#171717] dark:text-[#ededed]">
                  #{(page - 1) * limit + idx + 1}
                </span>
                <div
                  className="relative"
                  onClick={(e) => e.stopPropagation()}
                >
                  <select
                    value={prescription.status}
                    onChange={(e) =>
                      handleStatusChange(prescription._id, e.target.value)
                    }
                    className="appearance-none cursor-pointer pl-3 pr-7 py-1 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] text-[12px] font-medium text-[#171717] dark:text-[#ededed]"
                  >
                    {statusOptions.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="absolute right-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 pointer-events-none text-[#737373]"
                    strokeWidth={1.5}
                  />
                </div>
              </div>

              <div className="space-y-1.5 text-[13px] text-[#525252] dark:text-[#a1a1a6]">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-[#737373]" strokeWidth={1.5} />
                  <span>
                    {prescription.userId?.username ||
                      prescription.userId?.name ||
                      "Unknown user"}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-[#737373]" strokeWidth={1.5} />
                  <span>{prescription.userId?.email || "—"}</span>
                </div>
                <div className="flex items-center gap-2 font-mono tabular-nums text-[12px]">
                  <Calendar
                    className="w-4 h-4 text-[#737373]"
                    strokeWidth={1.5}
                  />
                  <span>
                    {prescription.dateIssued || prescription.createdAt
                      ? new Date(
                          prescription.dateIssued || prescription.createdAt
                        ).toLocaleString("en-GB", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                          hour12: true,
                        })
                      : "—"}
                  </span>
                </div>
                {prescription.notes && (
                  <p className="text-[12px] bg-[#fafafa] dark:bg-[#141415] p-2.5 rounded-[8px] border border-neutral-900/[0.06] dark:border-white/[0.06] mt-2">
                    {prescription.notes}
                  </p>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Pagination */}
      <div className="mt-6 flex justify-between items-center text-[13px] text-[#525252] dark:text-[#a1a1a6]">
        <p className="font-mono tabular-nums">
          Page {page} of {totalFilteredPages || 1} (Total:{" "}
          {allFilteredPrescriptions.length})
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(p - 1, 1))}
            disabled={page === 1}
            className="px-3.5 py-1.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] text-[#171717] dark:text-[#ededed] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] disabled:opacity-40 transition-colors duration-150 font-medium"
          >
            Previous
          </button>
          <button
            type="button"
            onClick={() =>
              setPage((p) => Math.min(p + 1, totalFilteredPages || 1))
            }
            disabled={page >= (totalFilteredPages || 1)}
            className="px-3.5 py-1.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] text-[#171717] dark:text-[#ededed] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] disabled:opacity-40 transition-colors duration-150 font-medium"
          >
            Next
          </button>
        </div>
      </div>

      {/* Bulk Delete / Purge Modal (1 field -> ModalShell) */}
      <ModalShell
        isOpen={purgeModalOpen}
        onClose={() => setPurgeModalOpen(false)}
        title="Purge old prescriptions"
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-[13px] text-[#525252] dark:text-[#a1a1a6]">
            Select a cutoff date. All prescriptions uploaded{" "}
            <span className="font-medium text-[#171717] dark:text-[#ededed]">
              before this date
            </span>{" "}
            will be permanently removed.
          </p>

          <div>
            <label className="block text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6] mb-1.5">
              Cutoff date
            </label>
            <div className="relative">
              <Calendar
                className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#737373]"
                strokeWidth={1.5}
              />
              <input
                type="date"
                value={purgeDate}
                onChange={(e) => setPurgeDate(e.target.value)}
                className="w-full pl-9 pr-3 py-2 border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#141415] text-[#171717] dark:text-[#ededed] rounded-[8px] text-[13px] font-mono focus:border-[#dc2626] focus:outline-none"
              />
            </div>
          </div>

          <div className="p-3 rounded-[8px] border border-[#dc2626]/30 bg-[#dc2626]/[0.05] text-[12px] text-[#dc2626] dark:text-[#e5484d] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
            <span>
              Caution: This operation permanently deletes database records and
              stored prescription images before the chosen date.
            </span>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-neutral-900/[0.08] dark:border-white/[0.08]">
            <button
              type="button"
              onClick={() => setPurgeModalOpen(false)}
              className="px-4 py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] text-[13px] font-medium text-[#171717] dark:text-[#ededed] transition-colors duration-150"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handlePurgeOld}
              disabled={purging || !purgeDate}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#dc2626] hover:bg-[#b91c1c] disabled:opacity-50 text-white text-[13px] font-medium rounded-[8px] transition-colors duration-150"
            >
              {purging ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
                  <span>Purging...</span>
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                  <span>Confirm purge</span>
                </>
              )}
            </button>
          </div>
        </div>
      </ModalShell>
    </PageContainer>
  );
};

export default PrescriptionListPage;
