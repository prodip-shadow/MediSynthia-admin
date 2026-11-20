import React, { useEffect, useState, useCallback, useRef } from "react";
import { adminApi } from "../api/adminApi";
import { useAuth } from "../contexts/AuthContext";
import {
  Loader2,
  Search,
  RefreshCcw,
  Shield,
  Eye,
  EyeOff,
  Trash2,
  Crown,
  KeyRound,
  AlertTriangle,
  UserPlus,
} from "lucide-react";
import toast from "react-hot-toast";
import { toast as toastify } from "react-toastify";
import Swal from "sweetalert2";
import {
  PageContainer,
  PageHeader,
  StatusDot,
  ModalShell,
  DrawerShell,
} from "../components/AdminUI";

const StatCard = ({ title, value }) => (
  <div className="bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] p-4 rounded-[12px] flex flex-col justify-between">
    <p className="text-[12px] text-[#737373] dark:text-[#85858b]">{title}</p>
    <h2 className="text-[22px] font-mono tabular-nums font-medium text-[#171717] dark:text-[#ededed] mt-1">
      {value}
    </h2>
  </div>
);

const ToggleSwitch = ({ isBlocked, adminId, onToggle, disabled }) => {
  const [loading, setLoading] = useState(false);
  const handleToggle = async () => {
    if (disabled || loading) return;
    setLoading(true);
    await onToggle(adminId, !isBlocked);
    setLoading(false);
  };
  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={disabled || loading}
      title={
        disabled
          ? "Action disabled"
          : isBlocked
          ? "Click to unblock"
          : "Click to deactivate or block"
      }
      className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors duration-150 ${
        disabled
          ? "opacity-40 cursor-not-allowed bg-neutral-300 dark:bg-neutral-700"
          : isBlocked
          ? "bg-[#dc2626] dark:bg-[#e5484d]"
          : "bg-[#059669] dark:bg-[#10b981]"
      }`}
    >
      <span
        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform duration-150 ${
          isBlocked ? "translate-x-1" : "translate-x-4.5"
        }`}
      />
      {loading && (
        <span className="absolute inset-0 flex items-center justify-center">
          <Loader2 className="w-3 h-3 animate-spin text-white" strokeWidth={1.5} />
        </span>
      )}
    </button>
  );
};

const AdminListPage = () => {
  const { admin: currentAdmin } = useAuth();
  const storedRole = localStorage.getItem("role");
  const isSuperAdmin =
    currentAdmin?.role === "super_admin" || storedRole === "super_admin";
  const currentAdminId = currentAdmin?._id || currentAdmin?.id;
  const currentAdminEmail = (
    currentAdmin?.email ||
    localStorage.getItem("email") ||
    ""
  )
    .toLowerCase()
    .trim();

  const [admins, setAdmins] = useState([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [loading, setLoading] = useState(true);
  const [totalPages, setTotalPages] = useState(1);
  const [stats, setStats] = useState({
    total: 0,
    verified: 0,
    loggedIn: 0,
    blocked: 0,
  });
  const [selectedAdmin, setSelectedAdmin] = useState(null);

  // 2FA Delete Admin Modal States
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteTargetAdmin, setDeleteTargetAdmin] = useState(null);
  const [deleteStep, setDeleteStep] = useState(1);
  const [superAdminPassword, setSuperAdminPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [deleteOtp, setDeleteOtp] = useState(["", "", "", "", "", ""]);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [otpResendCooldown, setOtpResendCooldown] = useState(0);

  // Add New Admin Drawer States (Super Admin)
  const [addAdminModalOpen, setAddAdminModalOpen] = useState(false);
  const [addAdminData, setAddAdminData] = useState({
    username: "",
    email: "",
    phone: "",
    password: "",
  });
  const [addAdminLoading, setAddAdminLoading] = useState(false);

  const isFirstSearchMount = useRef(true);

  const isSelfAdmin = (targetAdmin) => {
    if (!targetAdmin) return false;
    if (
      currentAdminId &&
      (targetAdmin._id === currentAdminId || targetAdmin.id === currentAdminId)
    )
      return true;
    if (
      currentAdminEmail &&
      targetAdmin.email?.toLowerCase().trim() === currentAdminEmail
    )
      return true;
    return false;
  };

  const fetchAdminsAndStats = useCallback(
    async (targetPage = page) => {
      setLoading(true);
      const safetyTimer = setTimeout(() => setLoading(false), 5000);
      try {
        const [adminsRes, statsRes] = await Promise.allSettled([
          adminApi.getAdmins(targetPage, limit),
          adminApi.getAdminStats(),
        ]);

        if (
          adminsRes.status === "fulfilled" &&
          adminsRes.value?.data?.success
        ) {
          setAdmins(adminsRes.value.data.data || []);
          setTotalPages(adminsRes.value.data.pagination?.totalPages || 1);
        } else if (adminsRes.status === "rejected") {
          toast.error("Failed to load admins");
        }

        if (statsRes.status === "fulfilled" && statsRes.value?.data?.success) {
          setStats(
            statsRes.value.data.data || {
              total: 0,
              verified: 0,
              loggedIn: 0,
              blocked: 0,
            }
          );
        }
      } finally {
        clearTimeout(safetyTimer);
        setLoading(false);
      }
    },
    [limit, page]
  );

  const fetchAdmins = async () => {
    setLoading(true);
    const safetyTimer = setTimeout(() => setLoading(false), 5000);
    try {
      const response = await adminApi.getAdmins(page, limit);
      if (response.data.success) {
        setAdmins(response.data.data || []);
        setTotalPages(response.data.pagination?.totalPages || 1);
      }
    } catch (error) {
      toast.error("Failed to load admins");
    } finally {
      clearTimeout(safetyTimer);
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await adminApi.getAdminStats();
      if (response.data.success) {
        setStats(
          response.data.data || {
            total: 0,
            verified: 0,
            loggedIn: 0,
            blocked: 0,
          }
        );
      }
    } catch (error) {
      console.error("Error fetching stats:", error);
    }
  };

  useEffect(() => {
    fetchAdminsAndStats(page);
  }, [page]);

  useEffect(() => {
    if (otpResendCooldown > 0) {
      const timer = setTimeout(() => setOtpResendCooldown((c) => c - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [otpResendCooldown]);

  useEffect(() => {
    if (isFirstSearchMount.current) {
      isFirstSearchMount.current = false;
      return;
    }
    if (!search.trim()) {
      fetchAdmins();
      return;
    }

    const delay = setTimeout(() => {
      adminApi
        .searchAdmins(search)
        .then((res) => {
          if (res.data.success) {
            setAdmins(res.data.results || []);
            setTotalPages(1);
            setPage(1);
          }
        })
        .catch(() => toast.error("Search failed"));
    }, 150);

    return () => clearTimeout(delay);
  }, [search]);

  const handleToggleAdminStatus = async (adminId, shouldBlock) => {
    if (!isSuperAdmin) {
      toastify.error(
        "Access denied. Only Super Admin can change admin status."
      );
      return;
    }

    const target = admins.find((a) => a._id === adminId);
    if (isSelfAdmin(target)) {
      toastify.error(
        "Super Admin cannot deactivate or block their own account."
      );
      return;
    }

    const actionText = shouldBlock
      ? "deactivate / block"
      : "activate / unblock";
    const result = await Swal.fire({
      title: `Confirm ${shouldBlock ? "Deactivation" : "Activation"}`,
      text: `Are you sure you want to ${actionText} admin account "${
        target?.username || target?.email
      }"?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: shouldBlock ? "#dc2626" : "#059669",
      cancelButtonColor: "#525252",
      confirmButtonText: shouldBlock ? "Yes, deactivate" : "Yes, activate",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    try {
      if (shouldBlock) await adminApi.blockAdmin(adminId);
      else await adminApi.unblockAdmin(adminId);
      setAdmins((prev) =>
        prev.map((a) =>
          a._id === adminId ? { ...a, isBlocked: shouldBlock } : a
        )
      );
      toastify.success(
        shouldBlock
          ? "Admin deactivated/blocked successfully"
          : "Admin activated/unblocked successfully"
      );
      fetchStats();
    } catch (error) {
      toastify.error(
        error.response?.data?.message || "Failed to update status"
      );
      fetchAdmins();
    }
  };

  const openDeleteModal = (targetAdmin) => {
    if (!isSuperAdmin) {
      toast.error(
        "Access denied. Only Super Admin can delete admin accounts."
      );
      return;
    }
    if (isSelfAdmin(targetAdmin)) {
      toast.error("Super Admin cannot delete their own account.");
      return;
    }

    setDeleteTargetAdmin(targetAdmin);
    setDeleteStep(1);
    setSuperAdminPassword("");
    setShowPassword(false);
    setDeleteOtp(["", "", "", "", "", ""]);
    setDeleteLoading(false);
    setDeleteModalOpen(true);
  };

  const closeDeleteModal = () => {
    setDeleteModalOpen(false);
    setDeleteTargetAdmin(null);
    setDeleteStep(1);
    setSuperAdminPassword("");
    setShowPassword(false);
    setDeleteOtp(["", "", "", "", "", ""]);
    setDeleteLoading(false);
  };

  const handleRequestDeleteOtp = async () => {
    if (!superAdminPassword.trim()) {
      return toast.error("Please enter your Super Admin password");
    }

    setDeleteLoading(true);
    try {
      const res = await adminApi.requestDeleteAdminOtp({
        targetAdminId: deleteTargetAdmin._id,
        password: superAdminPassword,
      });

      if (res.data?.success) {
        toast.success(res.data.message || "2FA OTP sent to your email");
        setDeleteStep(2);
        setOtpResendCooldown(60);
      } else {
        toast.error(res.data?.message || "Failed to request deletion OTP");
      }
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          "Authentication failed. Check your password."
      );
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleConfirmDelete2FA = async () => {
    const otpValue = deleteOtp.join("").trim();
    if (otpValue.length !== 6) {
      return toastify.error("Please enter the complete 6-digit OTP code");
    }

    setDeleteLoading(true);
    try {
      const res = await adminApi.confirmDeleteAdmin2FA({
        targetAdminId: deleteTargetAdmin._id,
        password: superAdminPassword,
        otp: otpValue,
      });

      if (res.data?.success) {
        Swal.fire({
          title: "Admin deleted",
          text: `Admin account "${
            deleteTargetAdmin?.username || deleteTargetAdmin?.email
          }" has been permanently deleted with 2FA verification.`,
          icon: "success",
          confirmButtonColor: "#059669",
        });
        toastify.success(res.data.message || "Admin deleted permanently");
        setAdmins((prev) =>
          prev.filter((a) => a._id !== deleteTargetAdmin._id)
        );
        if (selectedAdmin?._id === deleteTargetAdmin._id)
          setSelectedAdmin(null);
        closeDeleteModal();
        fetchStats();
      } else {
        toastify.error(res.data?.message || "Failed to delete admin");
      }
    } catch (err) {
      toastify.error(
        err.response?.data?.message || "Incorrect OTP or operation failed"
      );
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleAddAdminSubmit = async (e) => {
    e.preventDefault();
    if (
      !addAdminData.username ||
      !addAdminData.email ||
      !addAdminData.phone ||
      !addAdminData.password
    ) {
      return toastify.error("Please fill in all required fields");
    }
    if (addAdminData.phone.length !== 11) {
      return toastify.error("Phone number must be exactly 11 digits");
    }
    setAddAdminLoading(true);
    try {
      const res = await adminApi.register(addAdminData);
      if (res.data?.success) {
        Swal.fire({
          title: "Admin registered",
          html: `Admin account <b>${addAdminData.username}</b> (${
            addAdminData.email
          }) was created successfully.<br/><br/><span class="text-sm text-gray-500">Security verification link has been sent to Super Admin email (${
            res.data.superAdminEmail || "your inbox"
          }).</span>`,
          icon: "success",
          confirmButtonColor: "#059669",
        });
        setAddAdminData({ username: "", email: "", phone: "", password: "" });
        setAddAdminModalOpen(false);
        fetchAdmins();
        fetchStats();
      } else {
        toastify.error(res.data?.message || "Failed to register admin");
      }
    } catch (err) {
      toastify.error(err.response?.data?.message || "Registration failed");
    } finally {
      setAddAdminLoading(false);
    }
  };

  const handleDeleteOtpChange = (index, value) => {
    if (value.length > 1) value = value.slice(-1);
    const newOtp = [...deleteOtp];
    newOtp[index] = value;
    setDeleteOtp(newOtp);

    if (value && index < 5) {
      const nextInput = document.getElementById(`delete-otp-${index + 1}`);
      if (nextInput) nextInput.focus();
    }
  };

  const handleDeleteOtpKeyDown = (index, e) => {
    if (e.key === "Backspace" && !deleteOtp[index] && index > 0) {
      const prevInput = document.getElementById(`delete-otp-${index - 1}`);
      if (prevInput) prevInput.focus();
    }
  };

  const handleDeleteOtpPaste = (e) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData("text").trim();
    if (/^\d{6}$/.test(pastedData)) {
      const digits = pastedData.split("");
      setDeleteOtp(digits);
      const lastInput = document.getElementById("delete-otp-5");
      if (lastInput) lastInput.focus();
    }
  };

  const statsData = [
    { label: "Total admins", value: stats.total },
    { label: "Verified", value: stats.verified },
    { label: "Online", value: stats.loggedIn },
    { label: "Blocked", value: stats.blocked },
    { label: "Page", value: `${page}/${totalPages}` },
  ];

  return (
    <PageContainer>
      <PageHeader
        title="Admins"
        subtitle={
          isSuperAdmin
            ? "Super Admin access — full control over administrator accounts"
            : "Admin directory — view-only access"
        }
        syncing={loading}
        actions={
          <>
            <button
              type="button"
              onClick={() => fetchAdminsAndStats(page)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] text-[13px] font-medium text-[#171717] dark:text-[#ededed] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors duration-150"
            >
              <RefreshCcw className="w-4 h-4 text-[#525252] dark:text-[#a1a1a6]" strokeWidth={1.5} />
              <span>Refresh</span>
            </button>
            {isSuperAdmin && (
              <button
                type="button"
                onClick={() => setAddAdminModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] bg-[#171717] dark:bg-[#ededed] text-white dark:text-[#141415] text-[13px] font-medium hover:opacity-90 transition-opacity duration-150"
              >
                <UserPlus className="w-4 h-4" strokeWidth={1.5} />
                <span>Add admin</span>
              </button>
            )}
          </>
        }
      />

      {/* Search bar */}
      <div className="mb-6">
        <form
          className="relative w-full sm:max-w-sm"
          onSubmit={(e) => e.preventDefault()}
        >
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#737373] dark:text-[#85858b]"
            strokeWidth={1.5}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search admin by name or email..."
            className="w-full rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] pl-9 pr-14 py-2 text-[13px] text-[#171717] dark:text-[#ededed] placeholder:text-[#737373] dark:placeholder:text-[#85858b] focus:outline-none focus:border-[#059669] dark:focus:border-[#10b981]"
          />
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                fetchAdmins();
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[12px] text-[#737373] dark:text-[#85858b] hover:text-[#171717] dark:hover:text-[#ededed]"
            >
              Clear
            </button>
          )}
        </form>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 mb-6">
        {statsData.map(({ label, value }) => (
          <StatCard key={label} title={label} value={value} />
        ))}
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b]">
        <table className="min-w-full text-[13px] text-[#171717] dark:text-[#ededed]">
          <thead className="bg-[#f4f4f5] dark:bg-[#232325] text-[#525252] dark:text-[#a1a1a6] border-b border-neutral-900/[0.08] dark:border-white/[0.08]">
            <tr>
              <th className="px-4 py-3 text-left font-medium">#</th>
              <th className="px-4 py-3 text-left font-medium">Name</th>
              <th className="px-4 py-3 text-left font-medium">Email</th>
              <th className="px-4 py-3 text-left font-medium">Phone</th>
              <th className="px-4 py-3 text-left font-medium">Role</th>
              <th className="px-4 py-3 text-left font-medium">Verified</th>
              <th className="px-4 py-3 text-left font-medium">Status</th>
              <th className="px-4 py-3 text-left font-medium">Online</th>
              <th className="px-4 py-3 text-left font-medium">Registered</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-900/[0.06] dark:divide-white/[0.06]">
            {loading && admins.length === 0 ? (
              <tr>
                <td
                  colSpan="10"
                  className="text-center py-12 text-[#737373] dark:text-[#85858b]"
                >
                  <Loader2
                    className="w-5 h-5 animate-spin mx-auto mb-2 text-[#059669] dark:text-[#10b981]"
                    strokeWidth={1.5}
                  />
                  <span>Loading administrators...</span>
                </td>
              </tr>
            ) : admins.length === 0 ? (
              <tr>
                <td
                  colSpan="10"
                  className="text-center py-12 text-[#737373] dark:text-[#85858b]"
                >
                  No admins found.
                </td>
              </tr>
            ) : (
              admins.map((admin, index) => {
                const isSelf = isSelfAdmin(admin);
                return (
                  <tr
                    key={admin._id}
                    className="hover:bg-[#f4f4f5]/60 dark:hover:bg-[#232325]/60 transition-colors duration-150"
                  >
                    <td className="px-4 py-3 font-mono tabular-nums text-[#737373] dark:text-[#85858b]">
                      {(page - 1) * limit + index + 1}
                    </td>
                    <td className="px-4 py-3 font-medium text-[#171717] dark:text-[#ededed]">
                      <div className="flex items-center gap-2">
                        <span>{admin.username || "—"}</span>
                        {isSelf && (
                          <span className="font-mono text-[11px] px-1.5 py-0.5 rounded-[6px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#232325] text-[#059669] dark:text-[#10b981]">
                            You
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[#525252] dark:text-[#a1a1a6]">
                      {admin.email}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-[#525252] dark:text-[#a1a1a6]">
                      {admin.phone || "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1.5 text-[12px] text-[#525252] dark:text-[#a1a1a6]">
                        {admin.role === "super_admin" ? (
                          <>
                            <Crown
                              className="w-3.5 h-3.5 text-[#d97706] dark:text-[#f59e0b]"
                              strokeWidth={1.5}
                            />
                            <span>Super Admin</span>
                          </>
                        ) : (
                          <>
                            <Shield
                              className="w-3.5 h-3.5 text-[#059669] dark:text-[#10b981]"
                              strokeWidth={1.5}
                            />
                            <span>Admin</span>
                          </>
                        )}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <StatusDot
                        tone={admin.isVerified ? "success" : "warning"}
                        label={admin.isVerified ? "Yes" : "No"}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <StatusDot
                        tone={admin.isBlocked ? "danger" : "success"}
                        label={admin.isBlocked ? "Blocked" : "Active"}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <StatusDot
                        tone={admin.isLoggedIn ? "info" : "neutral"}
                        label={admin.isLoggedIn ? "Online" : "Offline"}
                      />
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-[#737373] dark:text-[#85858b]">
                      {new Date(admin.createdAt).toLocaleDateString()}
                    </td>
                    <td
                      className="px-4 py-3 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedAdmin(admin)}
                          className="p-1.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[#525252] dark:text-[#a1a1a6] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors duration-150"
                          title="View details"
                        >
                          <Eye className="w-4 h-4" strokeWidth={1.5} />
                        </button>

                        {isSuperAdmin && (
                          <>
                            {isSelf ? (
                              <span
                                className="px-2 py-0.5 font-mono text-[11px] text-[#059669] dark:text-[#10b981] border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[6px] select-none"
                                title="Logged-in Super Admin account cannot be deactivated or deleted"
                              >
                                Self
                              </span>
                            ) : (
                              <>
                                <ToggleSwitch
                                  isBlocked={admin.isBlocked}
                                  adminId={admin._id}
                                  onToggle={handleToggleAdminStatus}
                                />
                                <button
                                  type="button"
                                  onClick={() => openDeleteModal(admin)}
                                  className="p-1.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[#dc2626] dark:text-[#e5484d] hover:bg-[#dc2626]/10 transition-colors duration-150"
                                  title="Delete admin (requires 2FA OTP)"
                                >
                                  <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                                </button>
                              </>
                            )}
                          </>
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

      {/* Pagination */}
      <div className="mt-6 flex justify-between items-center text-[13px] text-[#525252] dark:text-[#a1a1a6]">
        <p className="font-mono tabular-nums">
          Page {page} of {totalPages}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(p - 1, 1))}
            disabled={page === 1}
            className="px-3.5 py-1.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] text-[#171717] dark:text-[#ededed] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] disabled:opacity-40 transition-colors duration-150 font-medium"
          >
            Prev
          </button>
          <button
            type="button"
            onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
            disabled={page === totalPages}
            className="px-3.5 py-1.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] text-[#171717] dark:text-[#ededed] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] disabled:opacity-40 transition-colors duration-150 font-medium"
          >
            Next
          </button>
        </div>
      </div>

      {/* Admin Details Modal */}
      <ModalShell
        isOpen={!!selectedAdmin}
        onClose={() => setSelectedAdmin(null)}
        title="Admin profile details"
        maxWidth="max-w-lg"
      >
        {selectedAdmin && (
          <div className="space-y-4">
            <div className="flex items-center gap-4 p-4 rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415]">
              <div className="w-12 h-12 rounded-[10px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] flex items-center justify-center">
                {selectedAdmin.role === "super_admin" ? (
                  <Crown
                    className="w-5 h-5 text-[#d97706] dark:text-[#f59e0b]"
                    strokeWidth={1.5}
                  />
                ) : (
                  <Shield
                    className="w-5 h-5 text-[#059669] dark:text-[#10b981]"
                    strokeWidth={1.5}
                  />
                )}
              </div>
              <div>
                <h3 className="text-[16px] font-medium text-[#171717] dark:text-[#ededed] flex items-center gap-2">
                  <span>{selectedAdmin.username}</span>
                  {isSelfAdmin(selectedAdmin) && (
                    <span className="font-mono text-[11px] px-1.5 py-0.5 rounded-[6px] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[#059669] dark:text-[#10b981]">
                      You
                    </span>
                  )}
                </h3>
                <p className="text-[13px] text-[#737373] dark:text-[#85858b]">
                  {selectedAdmin.email}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415]">
                <p className="text-[12px] text-[#737373] dark:text-[#85858b]">
                  Role
                </p>
                <p className="text-[13px] font-medium text-[#171717] dark:text-[#ededed] mt-1">
                  {selectedAdmin.role === "super_admin"
                    ? "Super Admin"
                    : "Admin"}
                </p>
              </div>
              <div className="p-3 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415]">
                <p className="text-[12px] text-[#737373] dark:text-[#85858b]">
                  Phone
                </p>
                <p className="font-mono tabular-nums text-[13px] text-[#171717] dark:text-[#ededed] mt-1">
                  {selectedAdmin.phone || "—"}
                </p>
              </div>
              <div className="p-3 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415]">
                <p className="text-[12px] text-[#737373] dark:text-[#85858b]">
                  Status
                </p>
                <div className="mt-1">
                  <StatusDot
                    tone={selectedAdmin.isBlocked ? "danger" : "success"}
                    label={selectedAdmin.isBlocked ? "Blocked" : "Active"}
                  />
                </div>
              </div>
              <div className="p-3 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415]">
                <p className="text-[12px] text-[#737373] dark:text-[#85858b]">
                  Verified
                </p>
                <div className="mt-1">
                  <StatusDot
                    tone={selectedAdmin.isVerified ? "success" : "warning"}
                    label={selectedAdmin.isVerified ? "Yes" : "No"}
                  />
                </div>
              </div>
              <div className="p-3 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415]">
                <p className="text-[12px] text-[#737373] dark:text-[#85858b]">
                  Online session
                </p>
                <div className="mt-1">
                  <StatusDot
                    tone={selectedAdmin.isLoggedIn ? "info" : "neutral"}
                    label={selectedAdmin.isLoggedIn ? "Yes" : "No"}
                  />
                </div>
              </div>
              <div className="p-3 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415]">
                <p className="text-[12px] text-[#737373] dark:text-[#85858b]">
                  Registered on
                </p>
                <p className="font-mono tabular-nums text-[12px] text-[#171717] dark:text-[#ededed] mt-1">
                  {new Date(selectedAdmin.createdAt).toLocaleString()}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-3 border-t border-neutral-900/[0.08] dark:border-white/[0.08]">
              {isSuperAdmin && !isSelfAdmin(selectedAdmin) && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      handleToggleAdminStatus(
                        selectedAdmin._id,
                        !selectedAdmin.isBlocked
                      );
                      setSelectedAdmin((prev) =>
                        prev ? { ...prev, isBlocked: !prev.isBlocked } : null
                      );
                    }}
                    className={`flex-1 py-2 rounded-[8px] font-medium text-[13px] border transition-colors duration-150 ${
                      selectedAdmin.isBlocked
                        ? "border-[#059669]/30 text-[#059669] dark:text-[#10b981] hover:bg-[#059669]/10"
                        : "border-[#d97706]/30 text-[#d97706] dark:text-[#f59e0b] hover:bg-[#d97706]/10"
                    }`}
                  >
                    {selectedAdmin.isBlocked
                      ? "Unblock admin"
                      : "Deactivate admin"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const target = selectedAdmin;
                      setSelectedAdmin(null);
                      openDeleteModal(target);
                    }}
                    className="px-4 py-2 rounded-[8px] border border-[#dc2626]/30 text-[#dc2626] dark:text-[#e5484d] hover:bg-[#dc2626]/10 font-medium text-[13px] transition-colors duration-150 inline-flex items-center gap-1.5"
                  >
                    <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                    <span>Delete</span>
                  </button>
                </>
              )}

              {isSelfAdmin(selectedAdmin) && (
                <div className="flex-1 text-center py-2 text-[12px] text-[#737373] dark:text-[#85858b] bg-[#fafafa] dark:bg-[#141415] rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08]">
                  Protected logged-in Super Admin account
                </div>
              )}

              <button
                type="button"
                onClick={() => setSelectedAdmin(null)}
                className={`${
                  !isSuperAdmin || isSelfAdmin(selectedAdmin)
                    ? "flex-1"
                    : "px-4"
                } py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] text-[#171717] dark:text-[#ededed] font-medium text-[13px] transition-colors duration-150`}
              >
                Close
              </button>
            </div>
          </div>
        )}
      </ModalShell>

      {/* Super Admin 2FA Delete Admin Modal (1-field per step) */}
      <ModalShell
        isOpen={deleteModalOpen}
        onClose={closeDeleteModal}
        title="Delete admin (2-step verification)"
        maxWidth="max-w-md"
      >
        {deleteTargetAdmin && (
          <div className="space-y-5">
            <div className="p-4 rounded-[12px] border border-[#dc2626]/30 bg-[#dc2626]/[0.05] flex items-start gap-3">
              <AlertTriangle
                className="w-4 h-4 text-[#dc2626] dark:text-[#e5484d] shrink-0 mt-0.5"
                strokeWidth={1.5}
              />
              <div className="text-[13px]">
                <p className="font-medium text-[#dc2626] dark:text-[#e5484d]">
                  Permanent action warning
                </p>
                <p className="text-[#525252] dark:text-[#a1a1a6] mt-1 leading-relaxed">
                  You are about to permanently delete admin account{" "}
                  <span className="font-medium text-[#171717] dark:text-[#ededed]">
                    {deleteTargetAdmin.username}
                  </span>{" "}
                  ({deleteTargetAdmin.email}). All administrative access will be
                  revoked immediately.
                </p>
              </div>
            </div>

            {deleteStep === 1 ? (
              <div className="space-y-4">
                <p className="text-[13px] text-[#525252] dark:text-[#a1a1a6]">
                  <span className="font-medium text-[#171717] dark:text-[#ededed]">
                    Step 1 of 2:
                  </span>{" "}
                  Enter your Super Admin password to send a 2FA OTP to your
                  email.
                </p>

                <div>
                  <label className="block text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6] mb-1.5">
                    Super Admin password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={superAdminPassword}
                      onChange={(e) => setSuperAdminPassword(e.target.value)}
                      placeholder="Enter your Super Admin password"
                      className="w-full px-3.5 py-2 pr-10 border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#141415] text-[#171717] dark:text-[#ededed] rounded-[8px] focus:outline-none focus:border-[#dc2626] text-[13px]"
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && superAdminPassword)
                          handleRequestDeleteOtp();
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#737373] dark:text-[#85858b] hover:text-[#171717] dark:hover:text-[#ededed]"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" strokeWidth={1.5} />
                      ) : (
                        <Eye className="w-4 h-4" strokeWidth={1.5} />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={closeDeleteModal}
                    disabled={deleteLoading}
                    className="flex-1 py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] text-[#171717] dark:text-[#ededed] font-medium text-[13px] transition-colors duration-150"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleRequestDeleteOtp}
                    disabled={deleteLoading || !superAdminPassword.trim()}
                    className="flex-1 py-2 rounded-[8px] bg-[#dc2626] hover:bg-[#b91c1c] text-white font-medium text-[13px] transition-colors duration-150 inline-flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {deleteLoading ? (
                      <>
                        <Loader2
                          className="w-4 h-4 animate-spin"
                          strokeWidth={1.5}
                        />
                        <span>Verifying...</span>
                      </>
                    ) : (
                      <>
                        <KeyRound className="w-4 h-4" strokeWidth={1.5} />
                        <span>Send 2FA OTP</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-[13px] text-[#525252] dark:text-[#a1a1a6]">
                  <span className="font-medium text-[#171717] dark:text-[#ededed]">
                    Step 2 of 2:
                  </span>{" "}
                  Enter the 6-digit OTP sent to your Super Admin email (
                  {currentAdminEmail || "your registered email"}).
                </p>

                <div className="flex justify-center gap-2 my-4">
                  {deleteOtp.map((digit, index) => (
                    <input
                      key={index}
                      id={`delete-otp-${index}`}
                      type="text"
                      maxLength="1"
                      value={digit}
                      onChange={(e) =>
                        handleDeleteOtpChange(index, e.target.value)
                      }
                      onKeyDown={(e) => handleDeleteOtpKeyDown(index, e)}
                      onPaste={handleDeleteOtpPaste}
                      className="w-10 h-11 text-center font-mono text-[18px] font-medium border border-neutral-900/[0.15] dark:border-white/[0.15] bg-white dark:bg-[#141415] text-[#171717] dark:text-[#ededed] rounded-[8px] focus:border-[#dc2626] focus:outline-none"
                    />
                  ))}
                </div>

                <div className="flex items-center justify-between text-[12px] text-[#737373] dark:text-[#85858b]">
                  <button
                    type="button"
                    onClick={() => setDeleteStep(1)}
                    className="hover:underline text-[#525252] dark:text-[#a1a1a6]"
                  >
                    Back to step 1
                  </button>
                  {otpResendCooldown > 0 ? (
                    <span className="font-mono tabular-nums">
                      Resend OTP in {otpResendCooldown}s
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleRequestDeleteOtp}
                      className="text-[#dc2626] dark:text-[#e5484d] hover:underline font-medium"
                    >
                      Resend OTP
                    </button>
                  )}
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={closeDeleteModal}
                    disabled={deleteLoading}
                    className="flex-1 py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] text-[#171717] dark:text-[#ededed] font-medium text-[13px] transition-colors duration-150"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmDelete2FA}
                    disabled={
                      deleteLoading || deleteOtp.join("").trim().length !== 6
                    }
                    className="flex-1 py-2 rounded-[8px] bg-[#dc2626] hover:bg-[#b91c1c] text-white font-medium text-[13px] transition-colors duration-150 inline-flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {deleteLoading ? (
                      <>
                        <Loader2
                          className="w-4 h-4 animate-spin"
                          strokeWidth={1.5}
                        />
                        <span>Deleting...</span>
                      </>
                    ) : (
                      <>
                        <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                        <span>Confirm delete</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </ModalShell>

      {/* Add New Admin Drawer (4 fields -> DrawerShell) */}
      <DrawerShell
        isOpen={addAdminModalOpen}
        onClose={() => setAddAdminModalOpen(false)}
        title="Register new admin"
        subtitle="Creates a new administrator account requiring Super Admin verification"
      >
        <form onSubmit={handleAddAdminSubmit} className="space-y-4">
          <div>
            <label className="block text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6] mb-1.5">
              Full name / username <span className="text-[#dc2626]">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. John Doe"
              value={addAdminData.username}
              onChange={(e) =>
                setAddAdminData({ ...addAdminData, username: e.target.value })
              }
              className="w-full px-3.5 py-2 border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#141415] text-[#171717] dark:text-[#ededed] rounded-[8px] text-[13px] focus:outline-none focus:border-[#059669] dark:focus:border-[#10b981]"
            />
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6] mb-1.5">
              Email address <span className="text-[#dc2626]">*</span>
            </label>
            <input
              type="email"
              required
              placeholder="admin@medisynthia.com"
              value={addAdminData.email}
              onChange={(e) =>
                setAddAdminData({ ...addAdminData, email: e.target.value })
              }
              className="w-full px-3.5 py-2 border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#141415] text-[#171717] dark:text-[#ededed] rounded-[8px] text-[13px] focus:outline-none focus:border-[#059669] dark:focus:border-[#10b981]"
            />
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6] mb-1.5">
              Phone number (11 digits) <span className="text-[#dc2626]">*</span>
            </label>
            <input
              type="tel"
              required
              maxLength={11}
              placeholder="01XXXXXXXXX"
              value={addAdminData.phone}
              onChange={(e) =>
                setAddAdminData({
                  ...addAdminData,
                  phone: e.target.value.replace(/\D/g, ""),
                })
              }
              className="w-full px-3.5 py-2 border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#141415] text-[#171717] dark:text-[#ededed] font-mono text-[13px] rounded-[8px] focus:outline-none focus:border-[#059669] dark:focus:border-[#10b981]"
            />
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6] mb-1.5">
              Initial password <span className="text-[#dc2626]">*</span>
            </label>
            <input
              type="password"
              required
              placeholder="At least 6 characters"
              value={addAdminData.password}
              onChange={(e) =>
                setAddAdminData({ ...addAdminData, password: e.target.value })
              }
              className="w-full px-3.5 py-2 border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#141415] text-[#171717] dark:text-[#ededed] rounded-[8px] text-[13px] focus:outline-none focus:border-[#059669] dark:focus:border-[#10b981]"
            />
            <p className="text-[12px] text-[#737373] dark:text-[#85858b] mt-1.5">
              An approval email will be sent to the Super Admin email to
              activate this account.
            </p>
          </div>

          <div className="flex gap-2 pt-3 border-t border-neutral-900/[0.08] dark:border-white/[0.08]">
            <button
              type="button"
              onClick={() => setAddAdminModalOpen(false)}
              className="flex-1 py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] text-[#171717] dark:text-[#ededed] font-medium text-[13px] transition-colors duration-150"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={addAdminLoading}
              className="flex-1 py-2 rounded-[8px] bg-[#059669] hover:bg-[#047857] text-white font-medium text-[13px] transition-colors duration-150 inline-flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {addAdminLoading ? (
                <>
                  <Loader2
                    className="w-4 h-4 animate-spin"
                    strokeWidth={1.5}
                  />
                  <span>Registering...</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" strokeWidth={1.5} />
                  <span>Create admin</span>
                </>
              )}
            </button>
          </div>
        </form>
      </DrawerShell>
    </PageContainer>
  );
};

export default AdminListPage;
