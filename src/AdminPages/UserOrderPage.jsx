import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { adminApi, API_URL } from "../api/adminApi";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  Package,
  ShoppingCart,
  Calendar,
  MapPin,
  Eye,
  Loader2,
} from "lucide-react";
import { PageContainer, PageHeader, StatusDot } from "../components/AdminUI";

const statusToneMap = {
  delivered: "success",
  shipped: "info",
  confirmed: "warning",
  processing: "warning",
  cancelled: "danger",
  pending: "neutral",
};

const UserOrderPage = () => {
  const { userId } = useParams();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      const safetyTimer = setTimeout(() => setLoading(false), 5000);
      try {
        const [usersRes, ordersRes] = await Promise.allSettled([
          adminApi.getUsers(1, 100),
          adminApi.getOrdersByUserId(userId),
        ]);

        if (usersRes.status === "fulfilled") {
          const users = usersRes.value?.data?.data || [];
          const foundUser = users.find((u) => u._id === userId);
          if (foundUser) {
            setUser(foundUser);
          }
        }

        if (ordersRes.status === "fulfilled") {
          setOrders(ordersRes.value?.data?.orders || []);
        } else {
          console.error("Error loading orders:", ordersRes.reason);
          toast.error("Failed to load orders");
        }
      } finally {
        clearTimeout(safetyTimer);
        setLoading(false);
      }
    };
    loadData();
  }, [userId]);

  return (
    <PageContainer>
      <div className="mb-4">
        <button
          type="button"
          onClick={() => navigate(`/user/${userId}`)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] text-[13px] font-medium text-[#525252] dark:text-[#a1a1a6] hover:text-[#171717] dark:hover:text-[#ededed] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors duration-150"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
          <span>Back to user details</span>
        </button>
      </div>

      <PageHeader
        title="User orders"
        subtitle={
          user
            ? `${user.username} (${user.email}) — ${orders.length} order${
                orders.length !== 1 ? "s" : ""
              }`
            : `${orders.length} order${orders.length !== 1 ? "s" : ""} found`
        }
        syncing={loading}
      />

      {user && (
        <div className="rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-4 mb-6 flex items-center gap-3">
          <div className="w-10 h-10 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] flex items-center justify-center text-[#059669] dark:text-[#10b981] font-medium text-[15px]">
            {user.username?.charAt(0).toUpperCase()}
          </div>
          <div>
            <h2 className="text-[14px] font-medium text-[#171717] dark:text-[#ededed]">
              {user.username}
            </h2>
            <p className="text-[12px] text-[#737373] dark:text-[#85858b]">
              {user.email}
            </p>
          </div>
        </div>
      )}

      {loading && orders.length === 0 ? (
        <div className="rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-12 flex flex-col items-center justify-center gap-3 text-[#737373] dark:text-[#85858b]">
          <Loader2
            className="w-5 h-5 animate-spin text-[#059669] dark:text-[#10b981]"
            strokeWidth={1.5}
          />
          <p className="text-[13px]">Loading orders...</p>
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-12 text-center">
          <Package
            className="w-10 h-10 text-[#737373] dark:text-[#85858b] mx-auto mb-3"
            strokeWidth={1.5}
          />
          <h3 className="text-[15px] font-medium text-[#171717] dark:text-[#ededed] mb-1">
            No orders found
          </h3>
          <p className="text-[13px] text-[#737373] dark:text-[#85858b]">
            This user has not placed any orders yet.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const normalizedStatus = (order.orderStatus || "").toLowerCase();
            return (
              <div
                key={order._id}
                onClick={() => navigate(`/order/${order.orderId}`)}
                className="rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] overflow-hidden hover:border-[#059669]/40 dark:hover:border-[#10b981]/40 transition-colors duration-150 cursor-pointer"
              >
                {/* Order Header */}
                <div className="bg-[#fafafa] dark:bg-[#141415] px-5 py-3.5 border-b border-neutral-900/[0.08] dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      <ShoppingCart
                        className="w-4 h-4 text-[#059669] dark:text-[#10b981]"
                        strokeWidth={1.5}
                      />
                      <span className="font-mono tabular-nums text-[13px] font-medium text-[#171717] dark:text-[#ededed]">
                        {order.orderId}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 font-mono tabular-nums text-[12px] text-[#737373] dark:text-[#85858b]">
                      <Calendar className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>
                        {new Date(order.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <StatusDot
                      tone={statusToneMap[normalizedStatus] || "neutral"}
                      label={order.orderStatus}
                    />
                    <span className="font-mono tabular-nums text-[14px] font-medium text-[#059669] dark:text-[#10b981]">
                      ৳{order.totalAmount?.toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* Order Items */}
                <div className="p-5">
                  <div className="grid gap-2.5">
                    {order.items?.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-3 p-3 rounded-[8px] border border-neutral-900/[0.06] dark:border-white/[0.06] bg-[#fafafa] dark:bg-[#141415]"
                      >
                        {item.productId?.productImgUrl && (
                          <img
                            src={
                              item.productId.productImgUrl.startsWith("http")
                                ? item.productId.productImgUrl
                                : `${API_URL}${item.productId.productImgUrl}`
                            }
                            alt={item.name}
                            className="w-12 h-12 object-cover rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08]"
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.src =
                                'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="%2385858b" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>';
                            }}
                          />
                        )}
                        <div className="flex-1 min-w-0">
                          <h4 className="text-[13px] font-medium text-[#171717] dark:text-[#ededed] truncate">
                            {item.name}
                          </h4>
                          <p className="font-mono tabular-nums text-[12px] text-[#737373] dark:text-[#85858b]">
                            Qty: {item.quantity} × ৳{item.price?.toFixed(2)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-mono tabular-nums text-[13px] font-medium text-[#171717] dark:text-[#ededed]">
                            ৳{(item.quantity * item.price)?.toFixed(2)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {order.shippingAddress && (
                    <div className="mt-4 p-3.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415]">
                      <h4 className="flex items-center gap-1.5 text-[12px] font-medium text-[#171717] dark:text-[#ededed] mb-1">
                        <MapPin
                          className="w-3.5 h-3.5 text-[#059669] dark:text-[#10b981]"
                          strokeWidth={1.5}
                        />
                        <span>Shipping address</span>
                      </h4>
                      <p className="text-[13px] text-[#525252] dark:text-[#a1a1a6]">
                        {order.shippingAddress.street},{" "}
                        {order.shippingAddress.city},{" "}
                        {order.shippingAddress.state}{" "}
                        {order.shippingAddress.zipCode}
                      </p>
                    </div>
                  )}

                  {order.trackingNumber && (
                    <div className="mt-3 flex items-center gap-2 text-[12px]">
                      <span className="text-[#737373] dark:text-[#85858b]">
                        Tracking:
                      </span>
                      <span className="font-mono bg-[#f4f4f5] dark:bg-[#232325] text-[#171717] dark:text-[#ededed] px-2 py-0.5 rounded-[6px]">
                        {order.trackingNumber}
                      </span>
                      {order.carrier && (
                        <span className="text-[#737373] dark:text-[#85858b]">
                          via {order.carrier}
                        </span>
                      )}
                    </div>
                  )}

                  {order.deliveryDate && (
                    <div className="mt-3 flex items-center gap-2 text-[12px]">
                      <span className="text-[#737373] dark:text-[#85858b]">
                        Expected delivery:
                      </span>
                      <span className="font-mono tabular-nums font-medium text-[#059669] dark:text-[#10b981]">
                        {new Date(order.deliveryDate).toLocaleDateString()}
                      </span>
                    </div>
                  )}
                </div>

                {/* Footer */}
                <div className="bg-[#fafafa] dark:bg-[#141415] px-5 py-3 border-t border-neutral-900/[0.08] dark:border-white/[0.08] flex flex-wrap justify-between items-center gap-2">
                  <span className="text-[12px] text-[#737373] dark:text-[#85858b]">
                    Payment:{" "}
                    <span className="font-medium text-[#171717] dark:text-[#ededed]">
                      {order.paymentMethod?.replace(/_/g, " ")}
                    </span>
                  </span>
                  <div className="flex items-center gap-4">
                    <StatusDot
                      tone={
                        order.paymentStatus === "completed"
                          ? "success"
                          : order.paymentStatus === "failed"
                          ? "danger"
                          : "warning"
                      }
                      label={order.paymentStatus || "pending"}
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/order/${order.orderId}`);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-[#171717] dark:bg-[#ededed] text-white dark:text-[#141415] hover:opacity-90 transition-opacity duration-150 text-[12px] font-medium"
                    >
                      <Eye className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>View details</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </PageContainer>
  );
};

export default UserOrderPage;
