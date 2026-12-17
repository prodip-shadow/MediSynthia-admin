import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { adminApi } from "../api/adminApi";
import {
  Loader2,
  Search,
  RefreshCcw,
  ShoppingCart,
  Package,
  Eye,
  Plus,
} from "lucide-react";
import toast from "react-hot-toast";
import Swal from "sweetalert2";
import CreateOrder from "../components/CreateOrder";
import {
  PageContainer,
  PageHeader,
  StatusDot,
  ModalShell,
} from "../components/AdminUI";

const orderStatusTone = {
  Pending: "warning",
  Confirmed: "info",
  Processing: "info",
  Shipped: "info",
  Delivered: "success",
  Cancelled: "danger",
};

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

const ToggleSwitch = ({ isBlocked, userId, onToggle }) => {
  const [loading, setLoading] = useState(false);

  const handleToggle = async () => {
    setLoading(true);
    await onToggle(userId, !isBlocked);
    setLoading(false);
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={loading}
      title={isBlocked ? "Click to unblock" : "Click to block"}
      className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors duration-150 focus:outline-none ${
        isBlocked
          ? "bg-[#dc2626] dark:bg-[#e5484d]"
          : "bg-[#059669] dark:bg-[#10b981]"
      }`}
    >
      <span
        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform duration-150 ${
          isBlocked ? "translate-x-1" : "translate-x-[18px]"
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

const UserListPage = () => {
  const [users, setUsers] = useState([]);
  const [totalUser, setTotalUser] = useState([]);
  const [totalUsersCount, setTotalUsersCount] = useState(0);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [loading, setLoading] = useState(true);
  const [totalPages, setTotalPages] = useState(1);
  const [sortOrder, setSortOrder] = useState("desc");
  const [filterStatus, setFilterStatus] = useState("All");

  // Order modal state
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [orderLoading, setOrderLoading] = useState(false);
  const [userOrders, setUserOrders] = useState([]);
  const [showCreateOrder, setShowCreateOrder] = useState(false);

  const navigate = useNavigate();

  const filteredUsers = users.filter((u) => {
    if (filterStatus === "Active") return !u.isBlocked;
    if (filterStatus === "Blocked") return u.isBlocked;
    if (filterStatus === "Verified") return u.isVerified;
    return true;
  });

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    const safetyTimer = setTimeout(() => setLoading(false), 5000);
    try {
      const response = await adminApi.getUsers(page, limit, sortOrder);
      if (response.data.success) {
        const list = response.data.data || [];
        setUsers(list);
        setTotalUser(list);
        setTotalUsersCount(response.data.pagination?.total ?? list.length);
        setTotalPages(response.data.pagination?.totalPages || 1);
      }
    } catch {
      toast.error("Failed to load users");
    } finally {
      clearTimeout(safetyTimer);
      setLoading(false);
    }
  }, [page, limit, sortOrder]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleSearch = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!search.trim()) return fetchUsers();
    setLoading(true);
    const safetyTimer = setTimeout(() => setLoading(false), 5000);
    try {
      const response = await adminApi.searchUsers(search);
      if (response.data.success) {
        const results = response.data.results || [];
        setUsers(results);
        setTotalUsersCount(results.length);
        setTotalPages(1);
        setPage(1);
      }
    } catch {
      setUsers([]);
    } finally {
      clearTimeout(safetyTimer);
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
      title: `${shouldBlock ? "Block" : "Unblock"} user?`,
      text: `Are you sure you want to ${action} this user?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: shouldBlock ? "#dc2626" : "#059669",
      cancelButtonColor: "#525252",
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

      setUsers((prevUsers) =>
        prevUsers.map((user) =>
          user._id === userId ? { ...user, isBlocked: shouldBlock } : user
        )
      );
      toast.success(
        shouldBlock ? "User blocked successfully" : "User unblocked successfully"
      );
    } catch {
      toast.error("Failed to update user status");
      fetchUsers();
    }
  };

  const openOrderModal = async (user) => {
    setSelectedUser(user);
    setShowOrderModal(true);

    try {
      setOrderLoading(true);
      const response = await adminApi.getOrdersByUserId(user._id);
      if (response.data.success) {
        setUserOrders(response.data.orders || []);
      } else {
        setUserOrders([]);
      }
    } catch {
      setUserOrders([]);
    } finally {
      setOrderLoading(false);
    }
  };

  const handleOrderCreated = async () => {
    setShowCreateOrder(false);
    if (selectedUser?._id) {
      try {
        setOrderLoading(true);
        const res = await adminApi.getOrdersByUserId(selectedUser._id);
        if (res.data?.success) {
          setUserOrders(res.data.orders || []);
        }
      } catch {
        // fail silently
      } finally {
        setOrderLoading(false);
      }
    }
  };

  const handleRowClick = (userId) => {
    navigate(`/user/${userId}`);
  };

  const statItems = [
    { label: "Total Users", filterKey: "All", value: totalUsersCount },
    {
      label: totalPages > 1 ? "Active (page)" : "Active",
      filterKey: "Active",
      value: totalUser.filter((u) => !u.isBlocked).length,
    },
    {
      label: totalPages > 1 ? "Blocked (page)" : "Blocked",
      filterKey: "Blocked",
      value: totalUser.filter((u) => u.isBlocked).length,
    },
    {
      label: totalPages > 1 ? "Verified (page)" : "Verified",
      filterKey: "Verified",
      value: totalUser.filter((u) => u.isVerified).length,
    },
    { label: "Page", value: `${page}/${totalPages}`, infoOnly: true },
  ];

  return (
    <PageContainer>
      <PageHeader
        title="Users"
        subtitle="Monitor customer accounts, manage access, and inspect user orders"
        syncing={loading}
        actions={
          <>
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              aria-label="Sort users"
              className="rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] px-3 py-2 text-[13px] font-medium text-[#171717] dark:text-[#ededed] focus:outline-none focus:border-[#059669]"
            >
              <option value="desc">Newest first</option>
              <option value="asc">Oldest first</option>
            </select>
            <button
              type="button"
              onClick={fetchUsers}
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
            onKeyUp={(e) => {
              if (e.key === "Enter") handleSearch(e);
            }}
            placeholder="Search user by name, email, or phone..."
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

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 mb-6">
        {statItems.map(({ label, filterKey, value, infoOnly }) => (
          <StatCard
            key={label}
            title={label}
            value={value}
            infoOnly={infoOnly}
            isActive={!infoOnly && filterStatus === filterKey}
            onClick={() => !infoOnly && setFilterStatus(filterKey)}
          />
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
              <th className="px-4 py-3 text-left font-medium">Verified</th>
              <th className="px-4 py-3 text-left font-medium">Status</th>
              <th className="px-4 py-3 text-left font-medium">Registered</th>
              <th className="px-4 py-3 text-center font-medium">Access</th>
              <th className="px-4 py-3 text-right font-medium">Orders</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-900/[0.06] dark:divide-white/[0.06]">
            {loading && users.length === 0 ? (
              <tr>
                <td
                  colSpan="9"
                  className="text-center py-12 text-[#737373] dark:text-[#85858b]"
                >
                  <Loader2
                    className="w-5 h-5 animate-spin mx-auto mb-2 text-[#059669] dark:text-[#10b981]"
                    strokeWidth={1.5}
                  />
                  <span>Loading users...</span>
                </td>
              </tr>
            ) : filteredUsers.length === 0 ? (
              <tr>
                <td
                  colSpan="9"
                  className="text-center py-12 text-[#737373] dark:text-[#85858b]"
                >
                  No users found.
                </td>
              </tr>
            ) : (
              filteredUsers.map((user, index) => (
                <tr
                  key={user._id}
                  onClick={() => handleRowClick(user._id)}
                  className="hover:bg-[#f4f4f5]/60 dark:hover:bg-[#232325]/60 transition-colors duration-150 cursor-pointer"
                >
                  <td className="px-4 py-3 font-mono tabular-nums text-[#737373] dark:text-[#85858b]">
                    {(page - 1) * limit + index + 1}
                  </td>
                  <td className="px-4 py-3 font-medium text-[#171717] dark:text-[#ededed]">
                    {user.username || "—"}
                  </td>
                  <td className="px-4 py-3 text-[#525252] dark:text-[#a1a1a6]">
                    {user.email}
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums text-[#525252] dark:text-[#a1a1a6]">
                    {user.phone || "—"}
                  </td>
                  <td className="px-4 py-3">
                    <StatusDot
                      tone={user.isVerified ? "success" : "warning"}
                      label={user.isVerified ? "Yes" : "No"}
                    />
                  </td>
                  <td className="px-4 py-3">
                    <StatusDot
                      tone={user.isBlocked ? "danger" : "success"}
                      label={user.isBlocked ? "Blocked" : "Active"}
                    />
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums text-[#737373] dark:text-[#85858b]">
                    {new Date(user.createdAt).toLocaleDateString()}
                  </td>
                  <td
                    className="px-4 py-3 text-center"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <ToggleSwitch
                      isBlocked={user.isBlocked}
                      userId={user._id}
                      onToggle={handleToggleUserStatus}
                    />
                  </td>
                  <td
                    className="px-4 py-3 text-right"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => openOrderModal(user)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] text-[#171717] dark:text-[#ededed] text-[12px] font-medium transition-colors duration-150"
                    >
                      <ShoppingCart
                        className="w-3.5 h-3.5 text-[#059669] dark:text-[#10b981]"
                        strokeWidth={1.5}
                      />
                      <span>Orders</span>
                    </button>
                  </td>
                </tr>
              ))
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

      {/* User Orders Modal */}
      <ModalShell
        isOpen={showOrderModal}
        onClose={() => {
          setShowOrderModal(false);
          setSelectedUser(null);
          setUserOrders([]);
        }}
        title={`Orders for ${selectedUser?.username || "User"}`}
        maxWidth="max-w-3xl"
      >
        <div className="flex justify-between items-center mb-4 pb-3 border-b border-neutral-900/[0.08] dark:border-white/[0.08]">
          <p className="text-[12px] text-[#737373] dark:text-[#85858b]">
            Total orders:{" "}
            <span className="font-mono tabular-nums font-medium text-[#171717] dark:text-[#ededed]">
              {userOrders.length}
            </span>
          </p>
          <button
            type="button"
            onClick={() => setShowCreateOrder(true)}
            className="inline-flex items-center gap-1.5 bg-[#059669] hover:bg-[#047857] text-white px-3 py-1.5 rounded-[8px] text-[12px] font-medium transition-colors duration-150"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Create order for user</span>
          </button>
        </div>

        {orderLoading ? (
          <div className="flex justify-center items-center py-12">
            <Loader2
              className="w-5 h-5 animate-spin text-[#059669] dark:text-[#10b981]"
              strokeWidth={1.5}
            />
          </div>
        ) : userOrders.length === 0 ? (
          <div className="text-center py-10">
            <Package
              className="w-10 h-10 text-[#737373] dark:text-[#85858b] mx-auto mb-3"
              strokeWidth={1.5}
            />
            <p className="text-[14px] text-[#525252] dark:text-[#a1a1a6] font-medium mb-3">
              No orders found for this user
            </p>
            <button
              type="button"
              onClick={() => setShowCreateOrder(true)}
              className="inline-flex items-center gap-1.5 bg-[#059669] hover:bg-[#047857] text-white px-3.5 py-2 rounded-[8px] text-[13px] font-medium transition-colors duration-150"
            >
              <Plus className="w-4 h-4" strokeWidth={1.5} />
              <span>Create first order</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {userOrders.map((order) => (
              <div
                key={order._id}
                className="rounded-[12px] p-4 border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415]"
              >
                <div className="flex flex-wrap justify-between items-start gap-2 mb-3">
                  <div>
                    <p className="font-mono tabular-nums text-[13px] font-medium text-[#171717] dark:text-[#ededed]">
                      {order.orderId}
                    </p>
                    <p className="font-mono tabular-nums text-[12px] text-[#737373] dark:text-[#85858b] mt-0.5">
                      {new Date(order.createdAt).toLocaleDateString("en-GB", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                  <StatusDot
                    tone={orderStatusTone[order.orderStatus] || "neutral"}
                    label={order.orderStatus}
                  />
                </div>

                <div className="space-y-1.5 mb-3">
                  {order.items?.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex justify-between text-[13px] text-[#525252] dark:text-[#a1a1a6]"
                    >
                      <span>
                        {item.name} x {item.quantity}
                      </span>
                      <span className="font-mono tabular-nums text-[#171717] dark:text-[#ededed]">
                        ৳{item.price?.toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex justify-between items-center pt-3 border-t border-neutral-900/[0.08] dark:border-white/[0.08]">
                  <span className="font-mono tabular-nums text-[13px] font-medium text-[#059669] dark:text-[#10b981]">
                    Total: ৳{order.totalAmount?.toFixed(2)}
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate(`/order/${order.orderId}`)}
                    className="inline-flex items-center gap-1.5 text-[#171717] dark:text-[#ededed] hover:text-[#059669] dark:hover:text-[#10b981] text-[12px] font-medium"
                  >
                    <Eye className="w-4 h-4" strokeWidth={1.5} />
                    <span>View details</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </ModalShell>

      <CreateOrder
        isOpen={showCreateOrder}
        onClose={() => setShowCreateOrder(false)}
        user={selectedUser}
        onOrderCreated={handleOrderCreated}
      />
    </PageContainer>
  );
};

export default UserListPage;
