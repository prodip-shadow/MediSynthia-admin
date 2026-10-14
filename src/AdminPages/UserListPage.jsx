import React, { useEffect, useState } from "react";
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { adminApi } from "../api/adminApi";
import { Loader2, Search, RefreshCcw, Users, Shield, ShieldOff, ShoppingCart, X, DollarSign, Calendar, Package, Eye } from "lucide-react";
import toast from "react-hot-toast";
import { toast as toastify } from "react-toastify";
import Swal from "sweetalert2";

// Status configuration for orders
const orderStatusConfig = {
  Pending: { className: 'bg-yellow-100 text-yellow-700' },
  Confirmed: { className: 'bg-cyan-100 text-cyan-700' },
  Processing: { className: 'bg-purple-100 text-purple-700' },
  Shipped: { className: 'bg-blue-100 text-blue-700' },
  Delivered: { className: 'bg-green-100 text-green-700' },
  Cancelled: { className: 'bg-red-100 text-red-700' },
};

const StatCard = ({ title, value }) => (
  <div className="bg-white p-4 rounded-xl shadow-sm flex flex-col items-center hover:shadow-lg transition">
    <p className="text-sm text-gray-500">{title}</p>
    <h2 className="text-2xl font-bold text-gray-800 mt-1">{value}</h2>
  </div>
);

const ToggleSwitch = ({ isBlocked, userId, onToggle }) => {
  const [loading, setLoading] = useState(false);

  const handleToggle = async () => {
    setLoading(true);
    await onToggle(userId, !isBlocked);
    setLoading(false);
  };

  return (
    <button
      onClick={handleToggle}
      disabled={loading}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 ${isBlocked ? 'bg-red-500' : 'bg-emerald-500'}`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${isBlocked ? 'translate-x-1' : 'translate-x-6'}`}
      />
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center">
          <Loader2 className="w-4 h-4 animate-spin text-white" />
        </div>
      )}
    </button>
  );
};

// Modal Component (reused from OrderListPage)
const Modal = ({ isOpen, onClose, title, children, size = "md" }) => {
  if (!isOpen) return null;

  const sizeClasses = {
    sm: "max-w-md",
    md: "max-w-lg",
    lg: "max-w-2xl",
    xl: "max-w-4xl"
  };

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
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className={`relative bg-white rounded-2xl shadow-2xl w-full ${sizeClasses[size]} max-h-[90vh] overflow-hidden flex flex-col`}
      >
        <div className="flex items-center justify-between p-6 border-b bg-gray-50">
          <h2 className="text-xl font-semibold text-gray-800">{title}</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-200 rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>
        <div className="overflow-y-auto p-6 flex-1">
          {children}
        </div>
      </motion.div>
    </div>
  );
};

const FormField = ({ label, children, required = false, className = "" }) => (
  <div className={className}>
    <label className="block text-sm font-medium text-gray-700 mb-1.5">
      {label} {required && <span className="text-red-500">*</span>}
    </label>
    {children}
  </div>
);

const Input = ({ error, icon: Icon, ...props }) => (
  <div className="relative">
    {Icon && (
      <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
        <Icon className="w-5 h-5" />
      </div>
    )}
    <input
      {...props}
      className={`w-full px-4 py-3 bg-gray-50 border-2 rounded-xl appearance-none
        focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent
        transition-all duration-200 ${Icon ? 'pl-10' : ''} ${error ? 'border-red-300 bg-red-50' : 'border-gray-200 hover:border-emerald-300'}
        disabled:bg-gray-100 disabled:cursor-not-allowed`}
    />
  </div>
);

const Select = ({ value, onChange, options, placeholder, className = "", error, icon: Icon }) => (
  <div className="relative">
    {Icon && (
      <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
        <Icon className="w-5 h-5" />
      </div>
    )}
    <select
      value={value}
      onChange={onChange}
      className={`w-full px-4 py-3 bg-gray-50 border-2 rounded-xl appearance-none cursor-pointer 
        focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent
        transition-all duration-200 ${Icon ? 'pl-10' : ''} ${error ? 'border-red-300 bg-red-50' : 'border-gray-200 hover:border-emerald-300'}`}
    >
      <option value="">{placeholder}</option>
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  </div>
);

const UserListPage = () => {
  const [users, setUsers] = useState([]);
  const [totalUser,setTotalUser] = useState([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [loading, setLoading] = useState(false);
  const [totalPages, setTotalPages] = useState(1);
  const [sortOrder, setSortOrder] = useState("desc");
  const [filterStatus, setFilterStatus] = useState("All");

  // Order modal state
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [orderLoading, setOrderLoading] = useState(false);
  const [userOrders, setUserOrders] = useState([]);
  const [orderForm, setOrderForm] = useState({
    total: '',
    date: new Date().toISOString().split('T')[0],
    status: 'Pending'
  });

  const navigate = useNavigate();

  const filteredUsers = users.filter((u) => {
    if (filterStatus === "Active") return !u.isBlocked;
    if (filterStatus === "Blocked") return u.isBlocked;
    return true; // All
  });

  const total = users.length;

  useEffect(() => {
    fetchUsers();
  }, [page, sortOrder]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await adminApi.getUsers(page, limit, sortOrder);
      if (response.data.success) {
        setUsers(response.data.data || []);
        setTotalUser(response.data.data || []);
        setTotalPages(response.data.pagination?.totalPages || 1);
      }
    } catch (error) {
      toast.error("Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!search.trim()) return fetchUsers();
    try {
      setLoading(true);
      const response = await adminApi.searchUsers(search);
      if (response.data.success) {

        setUsers(response.data.results || []); // <-- corrected here

        setTotalPages(1);
        setPage(1);
      }
    } catch (error) {

      setUsers([])
    } finally {
      setLoading(false);
    }
  };

  const clearSearch = () => {
    setSearch("");
    fetchUsers();
  };

  const handleToggleUserStatus = async (userId, shouldBlock) => {
    const action = shouldBlock ? "block" : "unblock";
    const result = await Swal.fire({
      title: `${shouldBlock ? "Block" : "Unblock"} User?`,
      text: `Are you sure you want to ${action} this user?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: shouldBlock ? "#ef4444" : "#10b981",
      cancelButtonColor: "#6b7280",
      confirmButtonText: `Yes, ${action}`,
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    try {
      if (shouldBlock) {
        await adminApi.blockUser(userId);
      } else {
        await adminApi.unblockUser(userId);
      }

      // Update local state
      setUsers(prevUsers =>
        prevUsers.map(user =>
          user._id === userId ? { ...user, isBlocked: shouldBlock } : user
        )
      );
      toastify.success(shouldBlock ? "User blocked successfully" : "User unblocked successfully");
    } catch (error) {
      toastify.error("Failed to update user status");
      fetchUsers(); // Refresh to get original state
    }
  };

  // Order-related functions
  const openOrderModal = async (user) => {
    setSelectedUser(user);
    setOrderForm({
      total: '',
      date: new Date().toISOString().split('T')[0],
      status: 'Pending'
    });
    setShowOrderModal(true);

    // Fetch user's orders
    try {
      setOrderLoading(true);
      const response = await adminApi.getOrdersByUserId(user._id);
      if (response.data.success) {
        setUserOrders(response.data.orders || []);
      } else {
        setUserOrders([]);
      }
    } catch (error) {
      setUserOrders([]);
    } finally {
      setOrderLoading(false);
    }
  };

  const resetOrderForm = () => {
    setOrderForm({
      total: '',
      date: new Date().toISOString().split('T')[0],
      status: 'Pending'
    });
    setSelectedUser(null);
  };

  const handleCreateOrder = async (e) => {
    e.preventDefault();

    if (!orderForm.total) {
      toast.error("Please enter the order total amount");
      return;
    }

    setOrderLoading(true);

    try {
      // Simulate order creation - in real app, this would call an API
      await new Promise(resolve => setTimeout(resolve, 1000));

      toast.success(`Order created successfully for ${selectedUser.username}!`);
      setShowOrderModal(false);
      resetOrderForm();
    } catch (error) {
      console.error("Error creating order:", error);
      toast.error("Failed to create order");
    } finally {
      setOrderLoading(false);
    }
  };

  const handleRowClick = (userId) => {
    navigate(`/user/${userId}`);
  };


  return (
    <section className=" mx-auto mt-6 px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6 rounded-2xl bg-emerald-500 p-6 text-white shadow-lg"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex flex-col">
            <div className="flex items-center gap-3">
              <Users className="h-7 w-7" />
              <h1 className="text-2xl font-semibold"> Users</h1>
            </div>
            <p className="text-gray-200 text-sm mt-1">Monitor, block, or unblock users in your system</p>
          </div>

          {/* Search */}
          <div onKeyUp={handleSearch} className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search user..."
              className="w-full rounded-lg bg-white/90 pl-9 pr-10 py-2 text-sm sm:text-base text-gray-800 focus:outline-none focus:ring-2 focus:ring-white"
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
          </div>

          <button
            onClick={fetchUsers}
            className="flex items-center gap-1 bg-emerald-100 hover:bg-emerald-200 text-emerald-700 px-3 py-2 rounded-lg transition"
          >
            <RefreshCcw size={16} /> <span className="text-sm">Refresh</span>
          </button>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        {[
          { label: "Total Users", value: totalUser.length },
          { label: "Active", value: totalUser.filter(u => !u.isBlocked).length },
          { label: "Blocked", value: totalUser.filter(u => u.isBlocked).length },
          { label: "Verified", value: totalUser.filter(u => u.isVerified).length },
          { label: "Page", value: `${page}/${totalPages}`, infoOnly: true },
        ].map(({ label, value, infoOnly }) => {
          const isActive = filterStatus === label;

          return (
            <button
              key={label}
              disabled={infoOnly}
              onClick={() => !infoOnly && setFilterStatus(label)}
              className={`
          rounded-xl transition transform hover:scale-[1.02]
          ${isActive ? "ring-2 ring-emerald-500" : ""}
          ${infoOnly ? "cursor-default" : ""}
        `}
            >
              <StatCard title={label} value={value} />
            </button>
          );
        })}
      </div>
      {/* Table */}
      <div className="overflow-x-auto rounded-lg shadow border border-gray-200 bg-white">
        {loading ? (
          <div className="flex justify-center items-center py-10">
            <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
          </div>
        ) : (
          <table className="min-w-full text-sm text-gray-700">
            <thead className="bg-gray-50 text-gray-600 uppercase text-xs">
              <tr>
                <th className="px-4 py-3 text-left">#</th>
                <th className="px-4 py-3 text-left">Name</th>
                <th className="px-4 py-3 text-left">Email</th>
                <th className="px-4 py-3 text-left">Phone</th>
                <th className="px-4 py-3 text-left">Verified</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Registered</th>
                <th className="px-4 py-3 text-center">Actions</th>
                <th className="px-4 py-3 text-center">Order</th>
              </tr>
            </thead>
            <tbody>
              {users.length === 0 ? (
                <tr>
                  <td colSpan="9" className="text-center py-6 text-gray-500">
                    No users found.
                  </td>
                </tr>
              ) : (
                users.map((user, index) => (
                  <tr
                    key={user._id}
                    onClick={() => handleRowClick(user._id)}
                    className="hover:bg-emerald-50 transition-colors cursor-pointer"
                  >
                    <td className="px-4 py-3 border-t">
                      {(page - 1) * limit + index + 1}
                    </td>
                    <td className="px-4 py-3 border-t font-medium">
                      {user.username || "—"}
                    </td>
                    <td className="px-4 py-3 border-t">{user.email}</td>
                    <td className="px-4 py-3 border-t">{user.phone || "—"}</td>
                    <td className="px-4 py-3 border-t">
                      <span
                        className={`px-2 py-1 text-xs font-semibold rounded-full ${user.isVerified
                          ? "bg-green-100 text-green-700"
                          : "bg-yellow-100 text-yellow-700"
                          }`}
                      >
                        {user.isVerified ? "Yes" : "No"}
                      </span>
                    </td>
                    <td className="px-4 py-3 border-t">
                      <span
                        className={`px-2 py-1 text-xs font-semibold rounded-full ${user.isBlocked
                          ? "bg-red-100 text-red-700"
                          : "bg-green-100 text-green-700"
                          }`}
                      >
                        {user.isBlocked ? "Blocked" : "Active"}
                      </span>
                    </td>
                    <td className="px-4 py-3 border-t">
                      {new Date(user.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 border-t text-center" onClick={(e) => e.stopPropagation()}>
                      <ToggleSwitch
                        isBlocked={user.isBlocked}
                        userId={user._id}
                        onToggle={handleToggleUserStatus}
                      />
                    </td>
                    <td className="px-4 py-3 border-t text-center" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => openOrderModal(user)}
                        className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-lg text-xs font-medium transition-colors mx-auto"
                      >
                        <ShoppingCart className="w-3.5 h-3.5" />
                        Order
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      <div className="mt-6 flex justify-between items-center text-sm text-gray-600">
        <p>
          Page {page} of {totalPages}
        </p>
        <div className="flex gap-2">
          <button
            onClick={() => setPage((p) => Math.max(p - 1, 1))}
            disabled={page === 1}
            className="px-3 py-1 border rounded-md hover:bg-gray-100 disabled:opacity-40"
          >
            Prev
          </button>
          <button
            onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
            disabled={page === totalPages}
            className="px-3 py-1 border rounded-md hover:bg-gray-100 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>

      {/* User Orders Modal */}
      <Modal
        isOpen={showOrderModal}
        onClose={() => { setShowOrderModal(false); setSelectedUser(null); setUserOrders([]); }}
        title={`Orders for ${selectedUser?.username || 'User'}`}
        size="xl"
      >
        {orderLoading ? (
          <div className="flex justify-center items-center py-10">
            <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
          </div>
        ) : userOrders.length === 0 ? (
          <div className="text-center py-10">
            <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 text-lg">No orders found for this user</p>
          </div>
        ) : (
          <div className="space-y-4">
            {userOrders.map((order) => (
              <div
                key={order._id}
                className="bg-gray-50 rounded-lg p-4 border border-gray-200 hover:border-emerald-300 transition"
              >
                <div className="flex flex-wrap justify-between items-start gap-2 mb-3">
                  <div>
                    <p className="font-semibold text-gray-800">{order.orderId}</p>
                    <p className="text-sm text-gray-500">
                      {new Date(order.createdAt).toLocaleDateString("en-GB", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}

                    </p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-medium ${orderStatusConfig[order.orderStatus]?.className || 'bg-gray-100 text-gray-700'
                      }`}
                  >
                    {order.orderStatus}
                  </span>
                </div>

                <div className="space-y-2 mb-3">
                  {order.items?.map((item, idx) => (
                    <div key={idx} className="flex justify-between text-sm">
                      <span className="text-gray-600">
                        {item.name} x {item.quantity}
                      </span>
                      <span className="font-medium">৳{item.price?.toFixed(2)}</span>
                    </div>
                  ))}
                </div>

                <div className="flex justify-between items-center pt-3 border-t border-gray-200">
                  <span className="font-bold text-emerald-600">
                    Total: ৳{order.totalAmount?.toFixed(2)}
                  </span>
                  <button
                    onClick={() => navigate(`/order/${order.orderId}`)}
                    className="flex items-center gap-1 text-blue-600 hover:text-blue-800 text-sm font-medium"
                  >
                    <Eye className="w-4 h-4" />
                    View Details
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </section>
  );
};

export default UserListPage;
