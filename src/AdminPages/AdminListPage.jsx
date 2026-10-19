import React, { useEffect, useState } from "react";
import { motion } from 'framer-motion';
import { adminApi } from "../api/adminApi";
import { useAuth } from "../contexts/AuthContext";
import { 
  Loader2, 
  Search, 
  RefreshCcw, 
  Shield, 
  ShieldOff, 
  X, 
  Eye, 
  EyeOff, 
  Trash2, 
  Crown, 
  KeyRound, 
  AlertTriangle,
  UserPlus
} from "lucide-react";
import toast from "react-hot-toast";
import { toast as toastify } from "react-toastify";
import Swal from "sweetalert2";

const StatCard = ({ title, value }) => (
  <div className="bg-white p-4 rounded-xl shadow-sm flex flex-col items-center hover:shadow-lg transition">
    <p className="text-sm text-gray-500">{title}</p>
    <h2 className="text-2xl font-bold text-gray-800 mt-1">{value}</h2>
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
      onClick={handleToggle} 
      disabled={disabled || loading} 
      title={disabled ? "Action disabled" : isBlocked ? "Click to unblock" : "Click to deactivate/block"}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
        disabled ? 'opacity-40 cursor-not-allowed bg-gray-300' : isBlocked ? 'bg-red-500' : 'bg-emerald-500'
      }`}
    >
      <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${isBlocked ? 'translate-x-1' : 'translate-x-6'}`} />
      {loading && <div className="absolute inset-0 flex items-center justify-center"><Loader2 className="w-4 h-4 animate-spin text-white" /></div>}
    </button>
  );
};

const Modal = ({ isOpen, onClose, title, children, size = "md" }) => {
  if (!isOpen) return null;
  const sizeClasses = { sm: "max-w-md", md: "max-w-lg", lg: "max-w-2xl", xl: "max-w-4xl" };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }} 
        animate={{ opacity: 1 }} 
        exit={{ opacity: 0 }} 
        onClick={onClose} 
        className="absolute inset-0 bg-black/50 backdrop-blur-sm" 
      />
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }} 
        animate={{ opacity: 1, scale: 1 }} 
        className={`relative bg-white rounded-2xl shadow-2xl w-full ${sizeClasses[size]} max-h-[90vh] overflow-hidden flex flex-col`}
      >
        <div className="flex items-center justify-between p-6 border-b bg-gray-50">
          <h2 className="text-xl font-semibold text-gray-800">{title}</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-full transition"><X className="w-5 h-5 text-gray-500" /></button>
        </div>
        <div className="overflow-y-auto p-6 flex-1">{children}</div>
      </motion.div>
    </div>
  );
};

const AdminListPage = () => {
  const { admin: currentAdmin } = useAuth();
  const storedRole = localStorage.getItem("role");
  const isSuperAdmin = currentAdmin?.role === "super_admin" || storedRole === "super_admin";
  const currentAdminId = currentAdmin?._id || currentAdmin?.id;
  const currentAdminEmail = (currentAdmin?.email || localStorage.getItem("email") || "").toLowerCase().trim();

  const [admins, setAdmins] = useState([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [loading, setLoading] = useState(false);
  const [totalPages, setTotalPages] = useState(1);
  const [stats, setStats] = useState({ total: 0, verified: 0, loggedIn: 0, blocked: 0 });
  const [selectedAdmin, setSelectedAdmin] = useState(null);

  // 2FA Delete Admin Modal States
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteTargetAdmin, setDeleteTargetAdmin] = useState(null);
  const [deleteStep, setDeleteStep] = useState(1); // 1 = Password, 2 = 2FA OTP
  const [superAdminPassword, setSuperAdminPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [deleteOtp, setDeleteOtp] = useState(["", "", "", "", "", ""]);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [otpResendCooldown, setOtpResendCooldown] = useState(0);

  // Add New Admin Modal States (Super Admin)
  const [addAdminModalOpen, setAddAdminModalOpen] = useState(false);
  const [addAdminData, setAddAdminData] = useState({
    username: "",
    email: "",
    phone: "",
    password: "",
  });
  const [addAdminLoading, setAddAdminLoading] = useState(false);

  // Helper: check if target admin is the logged in super admin
  const isSelfAdmin = (targetAdmin) => {
    if (!targetAdmin) return false;
    if (currentAdminId && (targetAdmin._id === currentAdminId || targetAdmin.id === currentAdminId)) return true;
    if (currentAdminEmail && targetAdmin.email?.toLowerCase().trim() === currentAdminEmail) return true;
    return false;
  };

  useEffect(() => { 
    fetchAdmins(); 
    fetchStats(); 
  }, [page]);

  // Resend cooldown timer
  useEffect(() => {
    if (otpResendCooldown > 0) {
      const timer = setTimeout(() => setOtpResendCooldown(c => c - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [otpResendCooldown]);

  const fetchAdmins = async () => {
    try { 
      setLoading(true); 
      const response = await adminApi.getAdmins(page, limit); 
      if (response.data.success) { 
        setAdmins(response.data.data || []); 
        setTotalPages(response.data.pagination?.totalPages || 1); 
      } 
    } 
    catch (error) { 
      toast.error("Failed to load admins"); 
    } 
    finally { 
      setLoading(false); 
    }
  };

  const fetchStats = async () => {
    try { 
      const response = await adminApi.getAdminStats(); 
      if (response.data.success) { 
        setStats(response.data.data || { total: 0, verified: 0, loggedIn: 0, blocked: 0 }); 
      } 
    } 
    catch (error) { 
      console.error("Error fetching stats:", error); 
    }
  };

  useEffect(() => {
    if (!search.trim()) {
      fetchAdmins();
      return;
    }

    const delay = setTimeout(() => {
      adminApi.searchAdmins(search)
        .then(res => {
          if (res.data.success) {
            setAdmins(res.data.results || []);
            setTotalPages(1);
            setPage(1);
          }
        })
        .catch(() => toast.error("Search failed"));
    }, 40); // debounce

    return () => clearTimeout(delay);
  }, [search]);

  // Toggle admin active/deactivated status
  const handleToggleAdminStatus = async (adminId, shouldBlock) => {
    if (!isSuperAdmin) {
      toastify.error("Access denied. Only Super Admin can change admin status.");
      return;
    }

    const target = admins.find(a => a._id === adminId);
    if (isSelfAdmin(target)) {
      toastify.error("Super Admin cannot deactivate or block their own account.");
      return;
    }

    const actionText = shouldBlock ? "deactivate / block" : "activate / unblock";
    const result = await Swal.fire({
      title: `Confirm ${shouldBlock ? "Deactivation" : "Activation"}`,
      text: `Are you sure you want to ${actionText} admin account "${target?.username || target?.email}"?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: shouldBlock ? "#ef4444" : "#10b981",
      cancelButtonColor: "#6b7280",
      confirmButtonText: shouldBlock ? "Yes, Deactivate" : "Yes, Activate",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    try { 
      if (shouldBlock) await adminApi.blockAdmin(adminId); 
      else await adminApi.unblockAdmin(adminId); 
      setAdmins(prev => prev.map(a => a._id === adminId ? { ...a, isBlocked: shouldBlock } : a)); 
      toastify.success(shouldBlock ? "Admin deactivated/blocked successfully" : "Admin activated/unblocked successfully"); 
      fetchStats(); 
    } 
    catch (error) { 
      toastify.error(error.response?.data?.message || "Failed to update status"); 
      fetchAdmins(); 
    }
  };

  // Open 2FA Delete Modal
  const openDeleteModal = (targetAdmin) => {
    if (!isSuperAdmin) {
      toast.error("Access denied. Only Super Admin can delete admin accounts.");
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

  // Step 1: Request 2FA OTP for deletion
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
        toast.success(res.data.message || "2FA OTP sent to your email!");
        setDeleteStep(2);
        setOtpResendCooldown(60);
      } else {
        toast.error(res.data?.message || "Failed to request deletion OTP");
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Authentication failed. Check your password.");
    } finally {
      setDeleteLoading(false);
    }
  };

  // Step 2: Confirm 2FA OTP & permanently delete admin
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
          title: "Admin Deleted!",
          text: `Admin account "${deleteTargetAdmin?.username || deleteTargetAdmin?.email}" has been permanently deleted with 2FA verification.`,
          icon: "success",
          confirmButtonColor: "#10b981",
        });
        toastify.success(res.data.message || "Admin deleted permanently!");
        setAdmins(prev => prev.filter(a => a._id !== deleteTargetAdmin._id));
        if (selectedAdmin?._id === deleteTargetAdmin._id) setSelectedAdmin(null);
        closeDeleteModal();
        fetchStats();
      } else {
        toastify.error(res.data?.message || "Failed to delete admin");
      }
    } catch (err) {
      toastify.error(err.response?.data?.message || "Incorrect OTP or operation failed");
    } finally {
      setDeleteLoading(false);
    }
  };

  // Add Admin Handler (Super Admin)
  const handleAddAdminSubmit = async (e) => {
    e.preventDefault();
    if (!addAdminData.username || !addAdminData.email || !addAdminData.phone || !addAdminData.password) {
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
          title: "Admin Registered!",
          html: `Admin account <b>${addAdminData.username}</b> (${addAdminData.email}) was created successfully.<br/><br/><span class="text-sm text-gray-500">Security verification link has been sent to Super Admin email (${res.data.superAdminEmail || "your inbox"}).</span>`,
          icon: "success",
          confirmButtonColor: "#10b981",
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

  // OTP Input event handlers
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
    { label: "Total", value: stats.total },
    { label: "Verified", value: stats.verified },
    { label: "Online", value: stats.loggedIn },
    { label: "Blocked", value: stats.blocked },
    { label: "Page", value: `${page}/${totalPages}`, infoOnly: true },
  ];

  return (
    <section className="mx-auto mt-6 px-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }} 
        animate={{ opacity: 1, y: 0 }} 
        className="mb-6 rounded-2xl bg-emerald-500 p-6 text-white shadow-lg"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <Shield className="h-7 w-7" />
            <div>
              <h1 className="text-2xl font-semibold">Admins</h1>
              <p className="text-emerald-100 text-xs mt-0.5">
                {isSuperAdmin ? "Super Admin Access — Full control over admin accounts" : "Admin View — View-only access"}
              </p>
            </div>
          </div>
          <form className="relative w-full sm:w-72" onSubmit={(e) => e.preventDefault()}>
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input 
              type="text" 
              value={search} 
              onChange={(e) => setSearch(e.target.value)} 
              placeholder="Search admin..." 
              className="w-full rounded-lg bg-white/90 pl-9 pr-10 py-2 text-gray-800 focus:outline-none focus:ring-2 focus:ring-white text-sm" 
            />
            {search && (
              <button 
                type="button" 
                onClick={() => { setSearch(""); fetchAdmins(); }} 
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-sm font-medium"
              >
                clear
              </button>
            )}
          </form>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => { fetchAdmins(); fetchStats(); }} 
              className="flex items-center gap-1.5 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 px-3.5 py-2 rounded-lg transition font-medium text-sm"
            >
              <RefreshCcw size={16} />
              <span>Refresh</span>
            </button>
            {isSuperAdmin && (
              <button 
                onClick={() => setAddAdminModalOpen(true)}
                className="flex items-center gap-1.5 bg-white hover:bg-emerald-50 text-emerald-800 px-3.5 py-2 rounded-lg transition font-medium text-sm shadow-sm"
              >
                <UserPlus size={16} />
                <span>Add Admin</span>
              </button>
            )}
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4 mb-6">
        {statsData.map(({ label, value, infoOnly }) => (
          <div key={label} className={`rounded-xl transition transform hover:scale-[1.02] ${infoOnly ? "" : ""}`}>
            <StatCard title={label} value={value} />
          </div>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl shadow-sm border border-gray-200 bg-white">
        {loading ? (
          <div className="flex justify-center items-center py-12">
            <Loader2 className="w-7 h-7 animate-spin text-emerald-600" />
          </div>
        ) : (
          <table className="min-w-full text-sm text-gray-700">
            <thead className="bg-gray-50 text-gray-600 uppercase text-xs tracking-wider border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left">#</th>
                <th className="px-4 py-3 text-left">Name</th>
                <th className="px-4 py-3 text-left">Email</th>
                <th className="px-4 py-3 text-left">Phone</th>
                <th className="px-4 py-3 text-left">Role</th>
                <th className="px-4 py-3 text-left">Verified</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Online</th>
                <th className="px-4 py-3 text-left">Registered</th>
                <th className="px-4 py-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {admins.length === 0 ? (
                <tr>
                  <td colSpan="10" className="text-center py-10 text-gray-500">No admins found.</td>
                </tr>
              ) : (
                admins.map((admin, index) => {
                  const isSelf = isSelfAdmin(admin);
                  return (
                    <tr key={admin._id} className="hover:bg-emerald-50/50 transition-colors">
                      <td className="px-4 py-3 font-medium text-gray-500">{(page - 1) * limit + index + 1}</td>
                      <td className="px-4 py-3 font-semibold text-gray-900 flex items-center gap-1.5">
                        {admin.username || "—"}
                        {isSelf && (
                          <span className="text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded font-bold">
                            You
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-gray-600">{admin.email}</td>
                      <td className="px-4 py-3 text-gray-600">{admin.phone || "—"}</td>
                      
                      {/* Role Column */}
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-full border shadow-sm ${
                          admin.role === 'super_admin'
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        }`}>
                          {admin.role === 'super_admin' ? (
                            <>
                              <Crown className="w-3.5 h-3.5 text-amber-500" />
                              Super Admin
                            </>
                          ) : (
                            <>
                              <Shield className="w-3.5 h-3.5 text-emerald-600" />
                              Admin
                            </>
                          )}
                        </span>
                      </td>

                      <td className="px-4 py-3">
                        <span className={`px-2.5 py-0.5 text-xs font-semibold rounded-full ${admin.isVerified ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"}`}>
                          {admin.isVerified ? "Yes" : "No"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2.5 py-0.5 text-xs font-semibold rounded-full ${admin.isBlocked ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"}`}>
                          {admin.isBlocked ? "Blocked" : "Active"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2.5 py-0.5 text-xs font-semibold rounded-full ${admin.isLoggedIn ? "bg-emerald-100 text-emerald-700" : "bg-gray-100 text-gray-500"}`}>
                          {admin.isLoggedIn ? "Online" : "Offline"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-500">{new Date(admin.createdAt).toLocaleDateString()}</td>

                      {/* Actions Column */}
                      <td className="px-4 py-3 text-center" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-center gap-2">
                          {/* View details button (for everyone) */}
                          <button 
                            onClick={() => setSelectedAdmin(admin)} 
                            className="p-1.5 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg transition"
                            title="View Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {/* Super Admin Actions Only */}
                          {isSuperAdmin && (
                            <>
                              {isSelf ? (
                                <span 
                                  className="px-2 py-0.5 text-[11px] font-medium text-emerald-700 bg-emerald-50 rounded border border-emerald-200 select-none"
                                  title="Logged-in Super Admin account cannot be deactivated or deleted"
                                >
                                  Self
                                </span>
                              ) : (
                                <>
                                  {/* Deactivate/Block Toggle */}
                                  <ToggleSwitch 
                                    isBlocked={admin.isBlocked} 
                                    adminId={admin._id} 
                                    onToggle={handleToggleAdminStatus} 
                                  />

                                  {/* Delete Admin Button (with 2FA) */}
                                  <button
                                    onClick={() => openDeleteModal(admin)}
                                    className="p-1.5 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg transition"
                                    title="Delete Admin (Requires 2FA OTP)"
                                  >
                                    <Trash2 className="w-4 h-4" />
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
        )}
      </div>

      <div className="mt-6 flex justify-between items-center text-sm text-gray-600">
        <p>Page {page} of {totalPages}</p>
        <div className="flex gap-2">
          <button 
            onClick={() => setPage(p => Math.max(p - 1, 1))} 
            disabled={page === 1} 
            className="px-3.5 py-1.5 border rounded-lg hover:bg-gray-50 disabled:opacity-40 transition font-medium text-sm"
          >
            Prev
          </button>
          <button 
            onClick={() => setPage(p => Math.min(p + 1, totalPages))} 
            disabled={page === totalPages} 
            className="px-3.5 py-1.5 border rounded-lg hover:bg-gray-50 disabled:opacity-40 transition font-medium text-sm"
          >
            Next
          </button>
        </div>
      </div>

      {/* Admin Details Modal */}
      <Modal 
        isOpen={!!selectedAdmin} 
        onClose={() => setSelectedAdmin(null)} 
        title="Admin Profile Details" 
        size="md"
      >
        {selectedAdmin && (
          <div className="space-y-4">
            <div className="flex items-center gap-4 bg-gray-50 p-4 rounded-xl border border-gray-100">
              <div className={`w-14 h-14 rounded-full flex items-center justify-center ${
                selectedAdmin.role === 'super_admin' ? 'bg-amber-100 text-amber-600' : 'bg-emerald-100 text-emerald-600'
              }`}>
                {selectedAdmin.role === 'super_admin' ? <Crown className="w-7 h-7" /> : <Shield className="w-7 h-7" />}
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                  {selectedAdmin.username}
                  {isSelfAdmin(selectedAdmin) && (
                    <span className="text-xs bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-medium">
                      You
                    </span>
                  )}
                </h3>
                <p className="text-gray-500 text-sm">{selectedAdmin.email}</p>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 bg-gray-50 rounded-lg border border-gray-100">
                <p className="text-xs text-gray-500">Role</p>
                <span className={`inline-flex items-center gap-1 mt-1 px-2.5 py-0.5 text-xs font-semibold rounded-full ${
                  selectedAdmin.role === 'super_admin' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                }`}>
                  {selectedAdmin.role === 'super_admin' ? 'Super Admin' : 'Admin'}
                </span>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg border border-gray-100">
                <p className="text-xs text-gray-500">Phone</p>
                <p className="font-medium text-sm text-gray-800 mt-1">{selectedAdmin.phone || "—"}</p>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg border border-gray-100">
                <p className="text-xs text-gray-500">Status</p>
                <span className={`inline-block mt-1 px-2.5 py-0.5 text-xs font-semibold rounded-full ${selectedAdmin.isBlocked ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"}`}>
                  {selectedAdmin.isBlocked ? "Blocked" : "Active"}
                </span>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg border border-gray-100">
                <p className="text-xs text-gray-500">Verified</p>
                <span className={`inline-block mt-1 px-2.5 py-0.5 text-xs font-semibold rounded-full ${selectedAdmin.isVerified ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"}`}>
                  {selectedAdmin.isVerified ? "Yes" : "No"}
                </span>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg border border-gray-100">
                <p className="text-xs text-gray-500">Online Session</p>
                <span className={`inline-block mt-1 px-2.5 py-0.5 text-xs font-semibold rounded-full ${selectedAdmin.isLoggedIn ? "bg-emerald-100 text-emerald-700" : "bg-gray-100 text-gray-500"}`}>
                  {selectedAdmin.isLoggedIn ? "Yes" : "No"}
                </span>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg border border-gray-100">
                <p className="text-xs text-gray-500">Registered On</p>
                <p className="font-medium text-xs text-gray-800 mt-1">{new Date(selectedAdmin.createdAt).toLocaleString()}</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3 pt-3 border-t">
              {/* Only Super Admin can deactivate or delete other admins */}
              {isSuperAdmin && !isSelfAdmin(selectedAdmin) && (
                <>
                  <button 
                    onClick={() => { 
                      handleToggleAdminStatus(selectedAdmin._id, !selectedAdmin.isBlocked); 
                      setSelectedAdmin(prev => prev ? { ...prev, isBlocked: !prev.isBlocked } : null);
                    }} 
                    className={`flex-1 py-2.5 rounded-lg font-medium text-sm transition ${
                      selectedAdmin.isBlocked ? "bg-green-100 text-green-700 hover:bg-green-200" : "bg-amber-100 text-amber-700 hover:bg-amber-200"
                    }`}
                  >
                    {selectedAdmin.isBlocked ? "Unblock Admin" : "Deactivate Admin"}
                  </button>
                  <button
                    onClick={() => {
                      const target = selectedAdmin;
                      setSelectedAdmin(null);
                      openDeleteModal(target);
                    }}
                    className="px-4 py-2.5 bg-red-100 text-red-700 hover:bg-red-200 rounded-lg font-medium text-sm transition flex items-center gap-1.5"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </button>
                </>
              )}

              {isSelfAdmin(selectedAdmin) && (
                <div className="flex-1 text-center py-2 text-xs text-gray-500 bg-gray-50 rounded-lg font-medium border border-gray-100">
                  This is your logged-in Super Admin account (Protected)
                </div>
              )}

              <button 
                onClick={() => setSelectedAdmin(null)} 
                className={`${!isSuperAdmin || isSelfAdmin(selectedAdmin) ? "flex-1" : "px-5"} py-2.5 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg font-medium text-sm transition`}
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Super Admin 2FA Delete Admin Modal */}
      <Modal
        isOpen={deleteModalOpen}
        onClose={closeDeleteModal}
        title="Delete Admin (2-Step Verification)"
        size="md"
      >
        {deleteTargetAdmin && (
          <div className="space-y-5">
            {/* Warning Info */}
            <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3">
              <div className="p-2 bg-red-100 rounded-lg text-red-600 mt-0.5">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="text-sm">
                <p className="font-semibold text-red-900">Permanent Action Warning</p>
                <p className="text-red-700 mt-0.5 leading-relaxed">
                  You are about to permanently delete admin account <span className="font-bold">{deleteTargetAdmin.username}</span> ({deleteTargetAdmin.email}).
                  All administrative access for this user will be revoked immediately.
                </p>
              </div>
            </div>

            {deleteStep === 1 ? (
              <div className="space-y-4">
                <div className="text-sm text-gray-600">
                  <span className="font-medium text-gray-800">Step 1 of 2:</span> Enter your Super Admin password to verify your credentials and send a security 2FA OTP to your email.
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Super Admin Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={superAdminPassword}
                      onChange={(e) => setSuperAdminPassword(e.target.value)}
                      placeholder="Enter your Super Admin password"
                      className="w-full px-3.5 py-2.5 pr-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 text-sm"
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && superAdminPassword) handleRequestDeleteOtp();
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    onClick={closeDeleteModal}
                    disabled={deleteLoading}
                    className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-medium text-sm transition"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleRequestDeleteOtp}
                    disabled={deleteLoading || !superAdminPassword.trim()}
                    className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium text-sm transition flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {deleteLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Verifying...</span>
                      </>
                    ) : (
                      <>
                        <KeyRound className="w-4 h-4" />
                        <span>Send 2FA OTP</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="text-sm text-gray-600">
                  <span className="font-medium text-gray-800">Step 2 of 2:</span> Enter the 6-digit OTP sent to your Super Admin email ({currentAdminEmail || "your registered email"}).
                </div>

                <div className="flex justify-center gap-2 my-4">
                  {deleteOtp.map((digit, index) => (
                    <input
                      key={index}
                      id={`delete-otp-${index}`}
                      type="text"
                      maxLength="1"
                      value={digit}
                      onChange={(e) => handleDeleteOtpChange(index, e.target.value)}
                      onKeyDown={(e) => handleDeleteOtpKeyDown(index, e)}
                      onPaste={handleDeleteOtpPaste}
                      className="w-11 h-12 text-center text-xl font-bold border-2 border-gray-300 rounded-lg focus:border-red-500 focus:outline-none transition"
                    />
                  ))}
                </div>

                <div className="flex items-center justify-between text-xs text-gray-500">
                  <button
                    type="button"
                    onClick={() => setDeleteStep(1)}
                    className="text-gray-600 hover:underline"
                  >
                    ← Back to Step 1
                  </button>
                  {otpResendCooldown > 0 ? (
                    <span>Resend OTP in {otpResendCooldown}s</span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleRequestDeleteOtp}
                      className="text-red-600 hover:underline font-medium"
                    >
                      Resend OTP
                    </button>
                  )}
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    onClick={closeDeleteModal}
                    disabled={deleteLoading}
                    className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-medium text-sm transition"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleConfirmDelete2FA}
                    disabled={deleteLoading || deleteOtp.join("").trim().length !== 6}
                    className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium text-sm transition flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {deleteLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Deleting Admin...</span>
                      </>
                    ) : (
                      <>
                        <Trash2 className="w-4 h-4" />
                        <span>Confirm Permanent Delete</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Add New Admin Modal (Super Admin) */}
      <Modal
        isOpen={addAdminModalOpen}
        onClose={() => setAddAdminModalOpen(false)}
        title="Register New Admin"
        size="md"
      >
        <form onSubmit={handleAddAdminSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1">
              Full Name / Username <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. John Doe"
              value={addAdminData.username}
              onChange={(e) => setAddAdminData({ ...addAdminData, username: e.target.value })}
              className="w-full px-3.5 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1">
              Email Address <span className="text-red-500">*</span>
            </label>
            <input
              type="email"
              required
              placeholder="admin@medisynthia.com"
              value={addAdminData.email}
              onChange={(e) => setAddAdminData({ ...addAdminData, email: e.target.value })}
              className="w-full px-3.5 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1">
              Phone Number (11 digits) <span className="text-red-500">*</span>
            </label>
            <input
              type="tel"
              required
              maxLength={11}
              placeholder="01XXXXXXXXX"
              value={addAdminData.phone}
              onChange={(e) => setAddAdminData({ ...addAdminData, phone: e.target.value.replace(/\D/g, "") })}
              className="w-full px-3.5 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1">
              Initial Password <span className="text-red-500">*</span>
            </label>
            <input
              type="password"
              required
              placeholder="At least 6 characters"
              value={addAdminData.password}
              onChange={(e) => setAddAdminData({ ...addAdminData, password: e.target.value })}
              className="w-full px-3.5 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <p className="text-[11px] text-gray-400 mt-1">
              Note: An approval email will be sent to the Super Admin email to activate this new account.
            </p>
          </div>

          <div className="flex gap-3 pt-3">
            <button
              type="button"
              onClick={() => setAddAdminModalOpen(false)}
              className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-medium text-sm transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={addAdminLoading}
              className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium text-sm transition flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {addAdminLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Registering...</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  <span>Create Admin</span>
                </>
              )}
            </button>
          </div>
        </form>
      </Modal>
    </section>
  );
};

export default AdminListPage;
