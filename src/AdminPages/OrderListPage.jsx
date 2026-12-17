import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Package,
  Search,
  ChevronDown,
  RefreshCcw,
  Plus,
  Loader2,
  X,
  Eye,
} from "lucide-react";
import toast from "react-hot-toast";
import { adminApi } from "../api/adminApi";
import {
  PageContainer,
  PageHeader,
  StatusDot,
  DrawerShell,
} from "../components/AdminUI.jsx";
import CreateOrder from "../components/CreateOrder.jsx";

const statusToneMap = {
  Pending: "warning",
  Confirmed: "info",
  Processing: "neutral",
  Shipped: "info",
  Delivered: "success",
  Cancelled: "danger",
};

const DEFAULT_STATUSES = [
  "Pending",
  "Confirmed",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
];

function OrderListPage() {
  const [orders, setOrders] = useState([]);
  const [statusOptions, setStatusOptions] = useState(DEFAULT_STATUSES);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalOrders, setTotalOrders] = useState(0);
  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [userMap, setUserMap] = useState({});
  const [showCreateDrawer, setShowCreateDrawer] = useState(false);
  const navigate = useNavigate();

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    const safetyTimer = setTimeout(() => setLoading(false), 5000);
    try {
      const [statusResult, ordersResult] = await Promise.allSettled([
        adminApi.getOrderStatuses(),
        adminApi.getOrders(page, 50),
      ]);

      if (
        statusResult.status === "fulfilled" &&
        statusResult.value?.data?.success &&
        statusResult.value?.data?.statuses
      ) {
        setStatusOptions(statusResult.value.data.statuses);
      }

      if (
        ordersResult.status === "fulfilled" &&
        ordersResult.value?.data?.success
      ) {
        const fetchedOrders = ordersResult.value.data.orders || [];
        setOrders(fetchedOrders);
        setTotalPages(ordersResult.value.data.totalPages || 1);
        setTotalOrders(
          ordersResult.value.data.totalOrders ??
            ordersResult.value.data.total ??
            ordersResult.value.data.pagination?.total ??
            fetchedOrders.length
        );
      } else if (ordersResult.status === "rejected") {
        if (import.meta.env.DEV) {
          console.error("Error fetching orders:", ordersResult.reason);
        }
        toast.error("Failed to load orders");
      }
    } catch (error) {
      if (import.meta.env.DEV) console.error("Error fetching orders:", error);
      toast.error("Failed to load orders");
    } finally {
      clearTimeout(safetyTimer);
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  useEffect(() => {
    let cancelled = false;
    const fetchUsersMap = async () => {
      try {
        const limit = 200;
        let pageNumber = 1;
        let maxPages = 1;
        const allUsers = [];

        do {
          const res = await adminApi.getUsers(pageNumber, limit);
          const usersList = res?.data?.users || res?.data?.data || [];
          allUsers.push(...usersList);

          maxPages =
            res?.data?.totalPages || res?.data?.pagination?.totalPages || 1;

          if (!res?.data?.totalPages && usersList.length < limit) {
            break;
          }

          pageNumber += 1;
        } while (pageNumber <= maxPages && pageNumber <= 20 && !cancelled);

        if (cancelled) return;
        const map = {};
        allUsers.forEach((user) => {
          if (user?._id) {
            map[user._id] = user;
          }
        });

        if (Object.keys(map).length > 0) {
          setUserMap(map);
        }
      } catch (error) {
        if (import.meta.env.DEV) console.error("Error loading users:", error);
      }
    };

    fetchUsersMap();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      const normalizedStatus = newStatus || "";

      if (!normalizedStatus) {
        toast.error("Invalid status");
        return;
      }

      if (normalizedStatus === "Delivered") {
        navigate(`/order/${orderId}`);
        return;
      }

      setUpdatingOrderId(orderId);

      const response = await adminApi.updateOrderStatus(orderId, {
        orderStatus: normalizedStatus,
      });

      if (response.data.success) {
        setOrders((prev) =>
          prev.map((order) =>
            order.orderId === orderId
              ? { ...order, orderStatus: normalizedStatus }
              : order
          )
        );
        toast.success("Order status updated successfully");
      } else {
        toast.error(response.data.message || "Failed to update status");
      }
    } catch (error) {
      if (import.meta.env.DEV) console.error("Error updating status:", error);
      const errorMessage =
        error.response?.data?.message ||
        error.message ||
        "Failed to update status";
      toast.error(errorMessage);
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleRefresh = () => {
    setSearch("");
    setFilterStatus("All");
    fetchOrders();
  };

  const getCustomerName = (order) => {
    const userIdValue =
      typeof order?.userId === "string" ? order.userId : order?.userId?._id;
    const userFromMap = userIdValue ? userMap[userIdValue] : null;
    const user = userFromMap || order?.userId || order?.user || {};
    return (
      user.username ||
      user.name ||
      order?.customerName ||
      order?.userName ||
      order?.username ||
      order?.name ||
      "Customer"
    );
  };

  const stats = [
    { label: "All", value: totalOrders },
    {
      label: "Pending",
      value: orders.filter((o) => o.orderStatus === "Pending").length,
    },
    {
      label: "Confirmed",
      value: orders.filter((o) => o.orderStatus === "Confirmed").length,
    },
    {
      label: "Processing",
      value: orders.filter((o) => o.orderStatus === "Processing").length,
    },
    {
      label: "Shipped",
      value: orders.filter((o) => o.orderStatus === "Shipped").length,
    },
    {
      label: "Delivered",
      value: orders.filter((o) => o.orderStatus === "Delivered").length,
    },
    {
      label: "Cancelled",
      value: orders.filter((o) => o.orderStatus === "Cancelled").length,
    },
  ];

  const filteredOrders = orders.filter((order) => {
    const orderData = {
      id: order.orderId,
      customer: getCustomerName(order),
      email: order.userId?.email || order.email || "",
      status: order.orderStatus,
    };

    const matchesSearch =
      orderData.id?.toLowerCase().includes(search.toLowerCase()) ||
      orderData.customer?.toLowerCase().includes(search.toLowerCase()) ||
      orderData.email?.toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      filterStatus === "All" ||
      orderData.status?.toUpperCase() === filterStatus?.toUpperCase();

    return matchesSearch && matchesStatus;
  });

  return (
    <PageContainer>
      <PageHeader
        title="Orders"
        subtitle="Manage and track customer orders, fulfillment, and delivery status"
        syncing={loading}
        actions={
          <>
            <div className="relative w-full sm:w-64">
              <Search
                className="w-4 h-4 text-[#737373] dark:text-[#85858b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={1.5}
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search order, customer, email..."
                className="w-full h-9 pl-9 pr-8 rounded-[8px] bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[13px] text-[#171717] dark:text-[#ededed] placeholder-[#737373] dark:placeholder-[#85858b] focus:outline-none focus:ring-2 focus:ring-[#059669]"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#737373] hover:text-[#171717] dark:text-[#85858b] dark:hover:text-[#ededed]"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowCreateDrawer(true)}
              className="h-9 px-3.5 rounded-[8px] bg-[#171717] dark:bg-[#ededed] text-white dark:text-[#141415] text-[13px] font-medium flex items-center gap-1.5 hover:opacity-90 transition-opacity duration-150"
            >
              <Plus className="w-4 h-4" strokeWidth={1.5} />
              <span>New order</span>
            </button>

            <button
              type="button"
              onClick={handleRefresh}
              className="w-9 h-9 rounded-[8px] bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] flex items-center justify-center text-[#525252] dark:text-[#a1a1a6] hover:text-[#171717] dark:hover:text-[#ededed] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors duration-150"
              title="Refresh"
              aria-label="Refresh orders"
            >
              <RefreshCcw className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </>
        }
      />

      {/* Filter Tabs & Page Meta */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-4">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-[10px] bg-neutral-900/[0.04] dark:bg-white/[0.04] border border-neutral-900/[0.06] dark:border-white/[0.06]">
          {stats.map(({ label, value }) => {
            const active = filterStatus === label;
            return (
              <button
                key={label}
                type="button"
                onClick={() => setFilterStatus(label)}
                className={`h-8 px-3 rounded-[6px] text-[13px] font-medium flex items-center gap-2 transition-colors duration-150 ${
                  active
                    ? "bg-white dark:bg-[#232325] text-[#171717] dark:text-[#ededed] shadow-[0_1px_2px_rgba(0,0,0,0.05)] dark:shadow-none"
                    : "text-[#525252] dark:text-[#a1a1a6] hover:text-[#171717] dark:hover:text-[#ededed]"
                }`}
              >
                <span>{label}</span>
                <span className="font-mono text-[11px] tabular-nums text-[#737373] dark:text-[#85858b]">
                  {value}
                </span>
              </button>
            );
          })}
        </div>

        <div className="font-mono text-[12px] tabular-nums text-[#737373] dark:text-[#85858b]">
          Page {page} of {totalPages}
          {totalPages > 1 && " · Status counts reflect current page"}
        </div>
      </div>

      {/* Orders Table */}
      <div className="overflow-x-auto rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b]">
        {loading && orders.length === 0 ? (
          <div className="flex justify-center items-center py-20">
            <Loader2
              className="w-6 h-6 animate-spin text-[#059669] dark:text-[#10b981]"
              strokeWidth={1.5}
            />
          </div>
        ) : (
          <table className="min-w-full text-[13px] text-left">
            <thead className="bg-[#fafafa] dark:bg-[#141415] border-b border-neutral-900/[0.08] dark:border-white/[0.08]">
              <tr>
                <th className="px-4 py-3 font-medium text-[#525252] dark:text-[#a1a1a6]">
                  Order ID
                </th>
                <th className="px-4 py-3 font-medium text-[#525252] dark:text-[#a1a1a6]">
                  Customer
                </th>
                <th className="px-4 py-3 font-medium text-[#525252] dark:text-[#a1a1a6] hidden lg:table-cell">
                  Email
                </th>
                <th className="px-4 py-3 font-medium text-[#525252] dark:text-[#a1a1a6]">
                  Date
                </th>
                <th className="px-4 py-3 font-medium text-[#525252] dark:text-[#a1a1a6] text-right">
                  Amount
                </th>
                <th className="px-4 py-3 font-medium text-[#525252] dark:text-[#a1a1a6]">
                  Status
                </th>
                <th className="px-4 py-3 font-medium text-[#525252] dark:text-[#a1a1a6] text-right">
                  Update
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-900/[0.06] dark:divide-white/[0.06]">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td
                    colSpan="7"
                    className="text-center py-16 text-[#737373] dark:text-[#85858b]"
                  >
                    <Package
                      className="mx-auto w-8 h-8 mb-2 opacity-40"
                      strokeWidth={1.5}
                    />
                    <p className="text-[13px]">No orders found</p>
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => {
                  const normalizedStatus = order.orderStatus || "Pending";
                  const tone = statusToneMap[normalizedStatus] || "neutral";

                  return (
                    <tr
                      key={order._id || order.orderId}
                      className="hover:bg-[#f4f4f5]/60 dark:hover:bg-[#232325] transition-colors duration-150"
                    >
                      <td className="px-4 py-3 font-mono text-[12px] font-medium text-[#171717] dark:text-[#ededed]">
                        {order.orderId}
                      </td>
                      <td className="px-4 py-3 text-[#171717] dark:text-[#ededed] truncate max-w-[200px]">
                        {getCustomerName(order)}
                      </td>
                      <td className="px-4 py-3 text-[#525252] dark:text-[#a1a1a6] hidden lg:table-cell truncate max-w-[220px]">
                        {order.userId?.email || "—"}
                      </td>
                      <td className="px-4 py-3 font-mono text-[12px] tabular-nums text-[#525252] dark:text-[#a1a1a6]">
                        {new Date(order.createdAt).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                        })}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums font-medium text-[#171717] dark:text-[#ededed]">
                        ৳{order.totalAmount?.toFixed(2) || "0.00"}
                      </td>
                      <td className="px-4 py-3">
                        <StatusDot tone={tone} label={normalizedStatus} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          <div className="relative inline-block w-40">
                            {updatingOrderId === order.orderId && (
                              <Loader2
                                className="absolute right-7 top-1/2 -translate-y-1/2 w-3.5 h-3.5 animate-spin text-[#059669] dark:text-[#10b981] z-10 pointer-events-none"
                                strokeWidth={1.5}
                              />
                            )}
                            <select
                              value={normalizedStatus}
                              onChange={(e) =>
                                handleStatusChange(order.orderId, e.target.value)
                              }
                              disabled={updatingOrderId === order.orderId}
                              className="appearance-none w-full h-9 py-0 pl-3 pr-8 rounded-[8px] bg-white dark:bg-[#141415] border border-neutral-900/[0.14] dark:border-white/[0.14] text-[12.5px] font-medium leading-normal text-[#171717] dark:text-[#ededed] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#059669] disabled:opacity-50"
                            >
                              {statusOptions.map((status) => (
                                <option
                                  key={status}
                                  value={status}
                                  className="bg-white dark:bg-[#19191b] text-[#171717] dark:text-[#ededed]"
                                >
                                  {status}
                                </option>
                              ))}
                            </select>
                            <ChevronDown
                              className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 pointer-events-none text-[#737373] dark:text-[#85858b]"
                              strokeWidth={1.5}
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => navigate(`/order/${order.orderId}`)}
                            title="View order details"
                            aria-label={`View order ${order.orderId}`}
                            className="w-9 h-9 inline-flex items-center justify-center rounded-[8px] border border-neutral-900/[0.12] dark:border-white/[0.12] bg-white dark:bg-[#141415] text-[#525252] dark:text-[#a1a1a6] hover:text-[#059669] dark:hover:text-[#10b981] hover:border-[#059669]/40 transition-colors duration-150"
                          >
                            <Eye className="w-4 h-4" strokeWidth={1.5} />
                          </button>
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

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] px-4 py-3">
          <span className="font-mono text-[12px] tabular-nums text-[#737373] dark:text-[#85858b]">
            Page {page} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="h-8 px-3 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[13px] text-[#525252] dark:text-[#a1a1a6] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-150"
            >
              Previous
            </button>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="h-8 px-3 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[13px] text-[#525252] dark:text-[#a1a1a6] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-150"
            >
              Next
            </button>
          </div>
        </div>
      )}

      <DrawerShell
        isOpen={showCreateDrawer}
        onClose={() => setShowCreateDrawer(false)}
        title="Create order"
        subtitle="Select customer, products, and delivery details"
        width="max-w-2xl"
      >
        <CreateOrder
          onSuccess={() => {
            setShowCreateDrawer(false);
            fetchOrders();
          }}
          onCancel={() => setShowCreateDrawer(false)}
        />
      </DrawerShell>
    </PageContainer>
  );
}

export default OrderListPage;
