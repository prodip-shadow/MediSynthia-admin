import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Package,
  User,
  Mail,
  Phone,
  MapPin,
  Calendar,
  DollarSign,
  ShoppingBag,
  ExternalLink,
  Loader2,
  CheckCircle,
  ChevronDown,
  Trash2,
  Printer,
  Store,
  KeyRound,
  ShieldCheck,
  Edit3,
  Truck,
  Send,
  Copy,
  Check,
} from "lucide-react";
import { adminApi, API_URL } from "../api/adminApi";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import {
  PageContainer,
  PageHeader,
  StatusDot,
  ModalShell,
  DrawerShell,
} from "../components/AdminUI.jsx";

const statusToneMap = {
  Pending: "warning",
  Confirmed: "info",
  Processing: "neutral",
  Shipped: "info",
  Delivered: "success",
  Cancelled: "danger",
};

const statusOptions = [
  "Pending",
  "Confirmed",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
];

function OrderDetailsPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [userMap, setUserMap] = useState({});
  const [isInvoiceOpen, setIsInvoiceOpen] = useState(false);

  const [isEditAddressOpen, setIsEditAddressOpen] = useState(false);
  const [addressForm, setAddressForm] = useState({
    street: "",
    city: "",
    state: "",
    zipCode: "",
    country: "Bangladesh",
    paymentMethod: "cash_on_delivery",
  });
  const [savingAddress, setSavingAddress] = useState(false);

  const [isDispatchModalOpen, setIsDispatchModalOpen] = useState(false);
  const [dispatchForm, setDispatchForm] = useState({
    carrier: "Steadfast Courier",
    parcelWeight: 0.5,
    customNotes: "",
    deliveryType: 24,
  });
  const [dispatchingDelivery, setDispatchingDelivery] = useState(false);
  const [copiedTracking, setCopiedTracking] = useState(false);
  const [carriers, setCarriers] = useState([]);
  const [fetchingTracking, setFetchingTracking] = useState(false);
  const [fetchingInvoice, setFetchingInvoice] = useState(false);

  const handleOpenDispatchModal = async () => {
    setDispatchForm({
      carrier:
        order?.carrier ||
        order?.deliveryPartner?.partnerName ||
        "Steadfast Courier",
      parcelWeight: order?.deliveryPartner?.weight || 0.5,
      customNotes:
        order?.deliveryPartner?.courierNotes ||
        order?.deliveryNotes ||
        "Handle with care - Medicine parcel",
      deliveryType: 24,
    });
    setIsDispatchModalOpen(true);
    try {
      const res = await adminApi.getDeliveryCarriers();
      if (res.data?.success && Array.isArray(res.data.carriers)) {
        setCarriers(res.data.carriers);
      }
    } catch (err) {
      // keep default carrier options
    }
  };

  const handleFetchLiveTracking = async () => {
    const code =
      order?.trackingNumber ||
      order?.deliveryPartner?.trackingCode ||
      order?.orderId;
    if (!code) return;
    try {
      setFetchingTracking(true);
      const res = await adminApi.getParcelTracking(code);
      if (res.data?.success && res.data.consignment) {
        const c = res.data.consignment;
        Swal.fire({
          title: "Live parcel tracking",
          html: `<div style="text-align:left;font-size:13px;line-height:1.7;">
            <p><b>Order ID:</b> ${c.orderId}</p>
            <p><b>Carrier:</b> ${c.carrier}</p>
            <p><b>Tracking Code:</b> <span style="font-family:monospace;">${c.trackingCode || "N/A"}</span></p>
            <p><b>Consignment ID:</b> <span style="font-family:monospace;">${c.consignmentId || "N/A"}</span></p>
            <p><b>Courier Status:</b> <span style="font-weight:bold;color:#059669;">${c.deliveryStatus}</span></p>
            <p><b>Order Status:</b> ${c.orderStatus}</p>
          </div>`,
          icon: "info",
          confirmButtonColor: "#059669",
        });
      }
    } catch (err) {
      toast.error(
        err.response?.data?.message || "No live tracking consignment found"
      );
    } finally {
      setFetchingTracking(false);
    }
  };

  const handleFetchBackendInvoice = async () => {
    if (!order?.orderId) return;
    try {
      setFetchingInvoice(true);
      const res = await adminApi.getOrderInvoice(order.orderId);
      if (res.data?.success && res.data.invoice) {
        toast.success(
          `Official invoice ${
            res.data.invoice.invoiceNumber || order.orderId
          } verified`
        );
        setIsInvoiceOpen(true);
      }
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Failed to load backend invoice"
      );
    } finally {
      setFetchingInvoice(false);
    }
  };

  const handleDispatchToDeliveryApp = async (e) => {
    e.preventDefault();
    if (!order) return;
    try {
      setDispatchingDelivery(true);
      const res = await adminApi.dispatchOrderToDeliveryApp(
        order.orderId,
        dispatchForm
      );
      if (res.data?.success) {
        setOrder(res.data.order);
        setIsDispatchModalOpen(false);
        Swal.fire({
          title: "Dispatched to delivery app",
          html: `<div style="text-align: left; font-size: 13px; line-height: 1.6;">
            <p><b>Carrier:</b> ${res.data.dispatchResult.carrier}</p>
            <p><b>Consignment ID:</b> ${res.data.dispatchResult.consignmentId}</p>
            <p><b>Tracking Code:</b> <span style="font-family: monospace; color: #059669; font-weight: bold;">${res.data.dispatchResult.trackingCode}</span></p>
            <p style="color: #059669; font-weight: 500; margin-top: 10px;">Order delivery data has been passed to the delivery app successfully.</p>
          </div>`,
          icon: "success",
          confirmButtonColor: "#059669",
        });
        toast.success(`Dispatched via ${res.data.dispatchResult.carrier}`);
      }
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          "Failed to dispatch order to delivery app"
      );
    } finally {
      setDispatchingDelivery(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    const safetyTimer = setTimeout(() => {
      if (!cancelled) setLoading(false);
    }, 5000);

    const fetchOrderAndUsers = async () => {
      setLoading(true);
      try {
        const [orderResult, usersResult] = await Promise.allSettled([
          adminApi.getOrderById(orderId),
          adminApi.getUsers(1, 200),
        ]);

        if (cancelled) return;

        if (orderResult.status === "fulfilled") {
          if (orderResult.value?.data?.success) {
            setOrder(orderResult.value.data.order);
          } else {
            toast.error("Order not found");
          }
        } else {
          console.error("Error fetching order:", orderResult.reason);
          toast.error("Failed to load order details");
        }

        if (usersResult.status === "fulfilled") {
          const usersList =
            usersResult.value?.data?.users ||
            usersResult.value?.data?.data ||
            [];
          const map = {};
          usersList.forEach((u) => {
            if (u?._id) map[u._id] = u;
          });
          if (Object.keys(map).length > 0) {
            setUserMap(map);
          }
        }
      } catch (error) {
        console.error("Error loading order details:", error);
      } finally {
        clearTimeout(safetyTimer);
        if (!cancelled) setLoading(false);
      }
    };

    fetchOrderAndUsers();
    return () => {
      cancelled = true;
      clearTimeout(safetyTimer);
    };
  }, [orderId]);

  const handleDeleteOrder = async () => {
    const result = await Swal.fire({
      title: "Delete order",
      text: "Are you sure you want to permanently delete this order? This action cannot be undone.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#525252",
      confirmButtonText: "Delete",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    try {
      setDeleting(true);
      const response = await adminApi.deleteOrder(order.orderId);

      if (response.data.success) {
        Swal.fire({
          title: "Order deleted",
          text: "The order has been removed.",
          icon: "success",
          confirmButtonColor: "#059669",
        });
        toast.success("Order deleted successfully");
        navigate("/orders-list");
      } else {
        toast.error(response.data.message || "Failed to delete order");
      }
    } catch (error) {
      console.error("Error deleting order:", error);
      toast.error(error.response?.data?.message || "Failed to delete order");
    } finally {
      setDeleting(false);
    }
  };

  const handleStatusChange = async (newStatus) => {
    if (newStatus === "Delivered") {
      await handleConfirmDeliveryWithOtp();
      return;
    }

    const result = await Swal.fire({
      title: "Update order status",
      text: `Change order status to "${newStatus}"?`,
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#059669",
      cancelButtonColor: "#525252",
      confirmButtonText: "Update",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    try {
      setUpdating(true);
      const response = await adminApi.updateOrderStatus(order.orderId, {
        orderStatus: newStatus,
      });

      if (response.data.success) {
        setOrder({ ...order, orderStatus: newStatus });
        toast.success(`Order status updated to ${newStatus}`);
      } else {
        toast.error(response.data.message || "Failed to update status");
      }
    } catch (error) {
      console.error("Error updating status:", error);
      toast.error(error.response?.data?.message || "Failed to update status");
    } finally {
      setUpdating(false);
    }
  };

  const handleConfirmDeliveryWithOtp = async () => {
    const { value: inputOtp } = await Swal.fire({
      title: "Confirm delivery with OTP",
      input: "text",
      inputLabel: `Enter customer's delivery OTP (Expected: ${
        order.deliveryOtp ||
        order.deliveryVerificationCode ||
        "Sent to customer"
      }):`,
      inputPlaceholder: "Enter 6-digit OTP code",
      inputValue: order.deliveryOtp || "",
      showCancelButton: true,
      confirmButtonColor: "#059669",
      cancelButtonColor: "#525252",
      confirmButtonText: "Verify and mark delivered",
      cancelButtonText: "Cancel",
      inputValidator: (val) => {
        if (!val || !val.trim()) return "Delivery OTP is required";
      },
    });

    if (inputOtp) {
      try {
        setUpdating(true);
        const res = await adminApi.confirmOrderDelivery(
          order.orderId,
          inputOtp.trim()
        );
        if (res.data?.success) {
          Swal.fire({
            title: "Delivery confirmed",
            text: `Order #${order.orderId} is confirmed and marked as Delivered.`,
            icon: "success",
            confirmButtonColor: "#059669",
          });
          toast.success("Delivery verified with OTP successfully");
          setOrder((prev) => ({
            ...prev,
            orderStatus: "Delivered",
            paymentStatus: "completed",
          }));
        }
      } catch (err) {
        toast.error(
          err.response?.data?.message ||
            "Invalid OTP code or confirmation failed"
        );
      } finally {
        setUpdating(false);
      }
    }
  };

  const handleOpenEditAddress = () => {
    setAddressForm({
      street: order.shippingAddress?.street || "",
      city: order.shippingAddress?.city || "",
      state: order.shippingAddress?.state || "",
      zipCode:
        order.shippingAddress?.zipCode ||
        order.shippingAddress?.postalCode ||
        "",
      country: order.shippingAddress?.country || "Bangladesh",
      paymentMethod: order.paymentMethod || "cash_on_delivery",
    });
    setIsEditAddressOpen(true);
  };

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    const userIdVal = order.userId?._id || order.userId || null;

    try {
      setSavingAddress(true);
      const res = await adminApi.updateOrderByAdmin({
        orderId: order.orderId,
        ...(userIdVal ? { userId: userIdVal } : {}),
        shippingAddress: {
          street: addressForm.street,
          city: addressForm.city,
          state: addressForm.state,
          zipCode: addressForm.zipCode,
          country: addressForm.country,
        },
        paymentMethod: addressForm.paymentMethod,
      });

      if (res.data?.success) {
        setOrder((prev) => ({
          ...prev,
          shippingAddress: {
            ...prev.shippingAddress,
            street: addressForm.street,
            city: addressForm.city,
            state: addressForm.state,
            zipCode: addressForm.zipCode,
            country: addressForm.country,
          },
          paymentMethod: addressForm.paymentMethod,
        }));
        toast.success("Delivery details updated successfully");
        setIsEditAddressOpen(false);
      } else {
        toast.error(res.data?.message || "Failed to update order details");
      }
    } catch (err) {
      console.error("Failed to update order details:", err);
      toast.error(
        err.response?.data?.message || "Failed to update order details"
      );
    } finally {
      setSavingAddress(false);
    }
  };

  const headerActions = (
    <>
      <button
        type="button"
        onClick={() => navigate("/orders-list")}
        className="h-9 px-3.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] text-[13px] font-medium text-[#525252] dark:text-[#a1a1a6] hover:text-[#171717] dark:hover:text-[#ededed] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] flex items-center gap-1.5 transition-colors duration-150"
      >
        <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
        <span>Back to orders</span>
      </button>

      {order && (
        <button
          type="button"
          onClick={() => setIsInvoiceOpen(true)}
          className="h-9 px-3.5 rounded-[8px] bg-[#171717] dark:bg-[#ededed] text-white dark:text-[#141415] text-[13px] font-medium flex items-center gap-1.5 hover:opacity-90 transition-opacity duration-150"
        >
          <Printer className="w-4 h-4" strokeWidth={1.5} />
          <span>Invoice</span>
        </button>
      )}
    </>
  );

  if (loading && !order) {
    return (
      <PageContainer>
        <PageHeader
          title="Order details"
          subtitle={`Order #${orderId}`}
          syncing={true}
          actions={headerActions}
        />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-6 space-y-4">
            <div className="h-5 w-40 rounded bg-neutral-900/[0.06] dark:bg-white/[0.06]" />
            <div className="h-20 rounded-[8px] bg-neutral-900/[0.04] dark:bg-white/[0.04]" />
            <div className="h-20 rounded-[8px] bg-neutral-900/[0.04] dark:bg-white/[0.04]" />
          </div>
          <div className="rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-6 space-y-3">
            <div className="h-5 w-32 rounded bg-neutral-900/[0.06] dark:bg-white/[0.06]" />
            <div className="h-12 rounded-[8px] bg-neutral-900/[0.04] dark:bg-white/[0.04]" />
            <div className="h-12 rounded-[8px] bg-neutral-900/[0.04] dark:bg-white/[0.04]" />
          </div>
        </div>
      </PageContainer>
    );
  }

  if (!loading && !order) {
    return (
      <PageContainer>
        <PageHeader
          title="Order details"
          subtitle="Order record could not be loaded"
          actions={headerActions}
        />
        <div className="rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] py-16 text-center">
          <Package
            className="w-8 h-8 mx-auto mb-2 text-[#737373] dark:text-[#85858b] opacity-50"
            strokeWidth={1.5}
          />
          <p className="text-[14px] font-medium text-[#171717] dark:text-[#ededed]">
            Order not found
          </p>
        </div>
      </PageContainer>
    );
  }

  const {
    userId,
    shippingAddress,
    items,
    totalAmount,
    paymentMethod,
    createdAt,
    guestInfo,
    isGuestOrder,
    deliveryOtp,
    deliveryVerificationCode,
  } = order;

  const isGuest = isGuestOrder || (!userId && guestInfo);
  const customerName = isGuest
    ? guestInfo?.name || "Guest customer"
    : (() => {
        const userIdValue = typeof userId === "string" ? userId : userId?._id;
        const userFromMap = userIdValue ? userMap[userIdValue] : null;
        const user = userFromMap || userId || order?.user || {};
        return (
          user.username ||
          user.name ||
          order?.customerName ||
          order?.userName ||
          order?.username ||
          "Customer"
        );
      })();

  const customerEmail = isGuest
    ? guestInfo?.email || "—"
    : userId?.email || "—";
  const customerPhone = isGuest
    ? guestInfo?.phone || "—"
    : userId?.phone || "—";

  const subtotal =
    items?.reduce((sum, item) => sum + item.price * item.quantity, 0) || 0;

  return (
    <PageContainer>
      <PageHeader
        title={`Order ${order.orderId}`}
        subtitle={
          <span className="inline-flex items-center gap-2 font-mono text-[12px] tabular-nums">
            <span>{new Date(createdAt).toLocaleString()}</span>
            {isGuest && (
              <span className="px-2 py-0.5 rounded-[6px] bg-amber-500/10 text-[#d97706] dark:text-[#f59e0b]">
                Guest order
              </span>
            )}
          </span>
        }
        syncing={loading}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {(deliveryOtp || deliveryVerificationCode) && (
              <span className="h-9 px-3 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] font-mono text-[12px] text-[#171717] dark:text-[#ededed] inline-flex items-center gap-1.5">
                <KeyRound
                  className="w-3.5 h-3.5 text-[#059669] dark:text-[#10b981]"
                  strokeWidth={1.5}
                />
                <span>OTP: {deliveryOtp || deliveryVerificationCode}</span>
              </span>
            )}

            {order.orderStatus !== "Delivered" &&
              (deliveryOtp || deliveryVerificationCode) && (
                <button
                  type="button"
                  onClick={handleConfirmDeliveryWithOtp}
                  disabled={updating}
                  className="h-9 px-3 rounded-[8px] bg-[#059669] hover:opacity-90 text-white text-[13px] font-medium flex items-center gap-1.5 disabled:opacity-50 transition-opacity duration-150"
                >
                  <CheckCircle className="w-4 h-4" strokeWidth={1.5} />
                  <span>Confirm OTP delivery</span>
                </button>
              )}

            <div className="relative">
              <select
                value={order.orderStatus}
                onChange={(e) => handleStatusChange(e.target.value)}
                disabled={updating}
                className="appearance-none h-9 pl-3 pr-8 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] text-[13px] font-medium text-[#171717] dark:text-[#ededed] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#059669] disabled:opacity-50"
              >
                {statusOptions.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="w-3.5 h-3.5 text-[#737373] dark:text-[#85858b] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={1.5}
              />
            </div>

            {headerActions}
          </div>
        }
      />

      {/* Status Strip */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] px-4 py-3">
        <div className="flex items-center gap-4">
          <StatusDot
            tone={statusToneMap[order.orderStatus] || "neutral"}
            label={order.orderStatus}
          />
          <span className="text-[12px] text-[#737373] dark:text-[#85858b]">
            Payment:{" "}
            <span className="text-[#171717] dark:text-[#ededed] capitalize">
              {paymentMethod?.replace(/_/g, " ") || "Cash on delivery"}
            </span>
          </span>
        </div>
        <div className="font-mono text-[14px] tabular-nums font-medium text-[#171717] dark:text-[#ededed]">
          Total: ৳{totalAmount?.toFixed(2)}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Items & Address */}
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-6">
            <h2 className="text-[15px] font-medium text-[#171717] dark:text-[#ededed] mb-4 flex items-center gap-2">
              <ShoppingBag
                className="w-4 h-4 text-[#737373] dark:text-[#85858b]"
                strokeWidth={1.5}
              />
              <span>Ordered items and store sourcing ({items?.length || 0})</span>
            </h2>

            <div className="space-y-3">
              {items?.map((item, idx) => {
                const storeOwner = item.productId?.storeOwner;
                return (
                  <div
                    key={idx}
                    className="p-4 rounded-[10px] border border-neutral-900/[0.06] dark:border-white/[0.06] bg-[#fafafa] dark:bg-[#141415] space-y-3"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="w-12 h-12 bg-white dark:bg-[#19191b] rounded-[8px] overflow-hidden border border-neutral-900/[0.08] dark:border-white/[0.08] shrink-0 flex items-center justify-center">
                        {item.image ? (
                          <img
                            src={
                              item.image.startsWith("http")
                                ? item.image
                                : `${API_URL}${item.image}`
                            }
                            alt={item.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Package
                            className="w-5 h-5 text-[#737373] dark:text-[#85858b]"
                            strokeWidth={1.5}
                          />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <h3 className="text-[14px] font-medium text-[#171717] dark:text-[#ededed] truncate">
                          {item.name}
                        </h3>
                        <p className="font-mono text-[12px] tabular-nums text-[#737373] dark:text-[#85858b] mt-0.5">
                          Qty: {item.quantity} × ৳{item.price?.toFixed(2)}
                        </p>
                      </div>

                      <div className="text-right font-mono tabular-nums text-[14px] font-medium text-[#171717] dark:text-[#ededed]">
                        ৳{(item.price * item.quantity)?.toFixed(2)}
                      </div>
                    </div>

                    {storeOwner ? (
                      <div className="px-3 py-2 rounded-[8px] border border-[#059669]/20 bg-[#059669]/[0.06] text-[12px] flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-[#171717] dark:text-[#ededed]">
                          <Store
                            className="w-4 h-4 text-[#059669] dark:text-[#10b981] shrink-0"
                            strokeWidth={1.5}
                          />
                          <div>
                            <span className="font-medium">
                              Sourced from: {storeOwner.storeName}
                            </span>
                            <span className="text-[#525252] dark:text-[#a1a1a6] block text-[11px]">
                              Owner: {storeOwner.ownerName} • Phone:{" "}
                              {storeOwner.phone}
                            </span>
                          </div>
                        </div>
                        <span className="font-mono text-[11px] px-2 py-0.5 rounded-[6px] bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[#059669] dark:text-[#10b981]">
                          External store
                        </span>
                      </div>
                    ) : (
                      <div className="text-[12px] text-[#737373] dark:text-[#85858b] flex items-center gap-1.5">
                        <ShieldCheck
                          className="w-3.5 h-3.5 text-[#059669] dark:text-[#10b981]"
                          strokeWidth={1.5}
                        />
                        <span>Supplied from MediSynthia Central Warehouse</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Totals */}
            <div className="mt-6 pt-4 border-t border-neutral-900/[0.08] dark:border-white/[0.08] flex justify-end">
              <div className="w-64 space-y-2 text-[13px]">
                <div className="flex justify-between text-[#525252] dark:text-[#a1a1a6]">
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums text-[#171717] dark:text-[#ededed]">
                    ৳{subtotal.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-[#525252] dark:text-[#a1a1a6]">
                  <span>Delivery charge</span>
                  <span className="font-mono tabular-nums text-[#171717] dark:text-[#ededed]">
                    ৳{(order.deliveryCharge || 120).toFixed(2)}
                  </span>
                </div>
                {order.couponDiscount ? (
                  <div className="flex justify-between text-[#059669] dark:text-[#10b981]">
                    <span>Coupon discount</span>
                    <span className="font-mono tabular-nums">
                      -৳{Number(order.couponDiscount).toFixed(2)}
                    </span>
                  </div>
                ) : null}
                <div className="flex justify-between pt-2 border-t border-neutral-900/[0.08] dark:border-white/[0.08] text-[15px] font-medium text-[#171717] dark:text-[#ededed]">
                  <span>Grand total</span>
                  <span className="font-mono tabular-nums text-[#059669] dark:text-[#10b981]">
                    ৳{totalAmount?.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Shipping Address */}
          <div className="rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-[15px] font-medium text-[#171717] dark:text-[#ededed] flex items-center gap-2">
                <MapPin
                  className="w-4 h-4 text-[#737373] dark:text-[#85858b]"
                  strokeWidth={1.5}
                />
                <span>Delivery address</span>
              </h2>
              <button
                type="button"
                onClick={handleOpenEditAddress}
                className="h-8 px-3 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6] hover:text-[#171717] dark:hover:text-[#ededed] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] flex items-center gap-1.5 transition-colors duration-150"
              >
                <Edit3 className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Edit details</span>
              </button>
            </div>
            <div className="p-4 rounded-[10px] bg-[#fafafa] dark:bg-[#141415] border border-neutral-900/[0.06] dark:border-white/[0.06] text-[13px] space-y-1">
              <p className="font-medium text-[#171717] dark:text-[#ededed]">
                {shippingAddress?.street || "—"}
              </p>
              <p className="text-[#525252] dark:text-[#a1a1a6]">
                {[
                  shippingAddress?.city,
                  shippingAddress?.state,
                  shippingAddress?.zipCode,
                ]
                  .filter(Boolean)
                  .join(", ") || "—"}
              </p>
              <p className="text-[#737373] dark:text-[#85858b]">
                {shippingAddress?.country || "Bangladesh"}
              </p>
            </div>
          </div>
        </div>

        {/* Right: Customer & Delivery Integration */}
        <div className="space-y-6">
          <div className="rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-6 space-y-4">
            <h2 className="text-[15px] font-medium text-[#171717] dark:text-[#ededed] flex items-center gap-2">
              <User
                className="w-4 h-4 text-[#737373] dark:text-[#85858b]"
                strokeWidth={1.5}
              />
              <span>Customer information</span>
            </h2>

            <div className="space-y-2.5 text-[13px]">
              <div className="p-3 rounded-[10px] bg-[#fafafa] dark:bg-[#141415] border border-neutral-900/[0.06] dark:border-white/[0.06] flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-[#059669]/10 text-[#059669] dark:text-[#10b981] flex items-center justify-center font-medium shrink-0">
                  {customerName.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-[#171717] dark:text-[#ededed] truncate">
                    {customerName}
                  </p>
                  <p className="text-[12px] text-[#737373] dark:text-[#85858b]">
                    {isGuest ? "Guest customer" : "Registered user"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 px-3 py-2 rounded-[8px] bg-[#fafafa] dark:bg-[#141415] text-[#525252] dark:text-[#a1a1a6]">
                <Mail className="w-4 h-4 text-[#737373] dark:text-[#85858b] shrink-0" strokeWidth={1.5} />
                <span className="truncate text-[12px]">{customerEmail}</span>
              </div>

              <div className="flex items-center gap-2.5 px-3 py-2 rounded-[8px] bg-[#fafafa] dark:bg-[#141415] text-[#525252] dark:text-[#a1a1a6]">
                <Phone className="w-4 h-4 text-[#737373] dark:text-[#85858b] shrink-0" strokeWidth={1.5} />
                <span className="font-mono text-[12px]">{customerPhone}</span>
              </div>

              <div className="flex items-center gap-2.5 px-3 py-2 rounded-[8px] bg-[#fafafa] dark:bg-[#141415] text-[#525252] dark:text-[#a1a1a6]">
                <Calendar className="w-4 h-4 text-[#737373] dark:text-[#85858b] shrink-0" strokeWidth={1.5} />
                <span className="font-mono text-[12px]">
                  {new Date(createdAt).toLocaleDateString()}
                </span>
              </div>

              <div className="flex items-center gap-2.5 px-3 py-2 rounded-[8px] bg-[#fafafa] dark:bg-[#141415] text-[#525252] dark:text-[#a1a1a6]">
                <DollarSign className="w-4 h-4 text-[#737373] dark:text-[#85858b] shrink-0" strokeWidth={1.5} />
                <span className="text-[12px] capitalize">
                  {paymentMethod?.replace(/_/g, " ") || "Cash on delivery"}
                </span>
              </div>
            </div>

            <div className="space-y-2 pt-3 border-t border-neutral-900/[0.08] dark:border-white/[0.08]">
              {!isGuest && userId && (
                <button
                  type="button"
                  onClick={() => navigate(`/user/${userId?._id || userId}`)}
                  className="w-full h-9 px-3 rounded-[8px] bg-[#171717] dark:bg-[#ededed] text-white dark:text-[#141415] text-[13px] font-medium flex items-center justify-center gap-1.5 hover:opacity-90 transition-opacity duration-150"
                >
                  <ExternalLink className="w-4 h-4" strokeWidth={1.5} />
                  <span>View customer profile</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleDeleteOrder}
                disabled={deleting}
                className="w-full h-9 px-3 rounded-[8px] border border-[#dc2626]/20 text-[#dc2626] dark:text-[#e5484d] hover:bg-[#dc2626]/[0.06] text-[13px] font-medium flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors duration-150"
              >
                <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                <span>Delete order</span>
              </button>
            </div>
          </div>

          {/* Delivery App & Courier Integration */}
          <div className="rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-6 space-y-4">
            <h2 className="text-[15px] font-medium text-[#171717] dark:text-[#ededed] flex items-center gap-2">
              <Truck
                className="w-4 h-4 text-[#059669] dark:text-[#10b981]"
                strokeWidth={1.5}
              />
              <span>Delivery app integration</span>
            </h2>

            {order.deliveryPartner?.consignmentId || order.trackingNumber ? (
              <div className="space-y-3">
                <div className="p-3.5 rounded-[10px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] space-y-2.5">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="text-[#737373] dark:text-[#85858b]">
                      Carrier
                    </span>
                    <span className="font-medium text-[#171717] dark:text-[#ededed]">
                      {order.deliveryPartner?.partnerName ||
                        order.carrier ||
                        "Steadfast Courier"}
                    </span>
                  </div>

                  <div>
                    <span className="text-[11px] text-[#737373] dark:text-[#85858b] block">
                      Consignment ID
                    </span>
                    <span className="font-mono text-[12px] text-[#171717] dark:text-[#ededed]">
                      {order.deliveryPartner?.consignmentId || "N/A"}
                    </span>
                  </div>

                  <div>
                    <span className="text-[11px] text-[#737373] dark:text-[#85858b] block">
                      Tracking code
                    </span>
                    <div className="flex items-center justify-between mt-0.5">
                      <span className="font-mono text-[13px] font-medium text-[#059669] dark:text-[#10b981]">
                        {order.trackingNumber ||
                          order.deliveryPartner?.trackingCode}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(
                            order.trackingNumber ||
                              order.deliveryPartner?.trackingCode ||
                              ""
                          );
                          setCopiedTracking(true);
                          setTimeout(() => setCopiedTracking(false), 2000);
                          toast.success("Tracking code copied");
                        }}
                        className="w-7 h-7 rounded-[6px] flex items-center justify-center text-[#737373] hover:bg-neutral-900/[0.06] dark:hover:bg-white/[0.06] transition-colors duration-150"
                        title="Copy tracking code"
                      >
                        {copiedTracking ? (
                          <Check className="w-3.5 h-3.5 text-[#059669]" strokeWidth={1.5} />
                        ) : (
                          <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-neutral-900/[0.06] dark:border-white/[0.06] flex items-center justify-between text-[12px]">
                    <span className="text-[#737373] dark:text-[#85858b]">
                      Courier status
                    </span>
                    <StatusDot
                      tone="info"
                      label={
                        order.deliveryPartner?.deliveryStatus ||
                        order.orderStatus
                      }
                    />
                  </div>
                </div>

                {order.deliveryPartner?.trackingUrl && (
                  <a
                    href={order.deliveryPartner.trackingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full h-9 px-3 rounded-[8px] bg-[#059669] hover:opacity-90 text-white text-[13px] font-medium flex items-center justify-center gap-1.5 transition-opacity duration-150"
                  >
                    <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>Track on courier portal</span>
                  </a>
                )}

                <button
                  type="button"
                  onClick={handleFetchLiveTracking}
                  disabled={fetchingTracking}
                  className="w-full h-9 px-3 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[13px] font-medium text-[#171717] dark:text-[#ededed] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] flex items-center justify-center gap-1.5 disabled:opacity-50 transition-colors duration-150"
                >
                  <Truck className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>
                    {fetchingTracking
                      ? "Checking live status..."
                      : "Check live parcel tracking"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleOpenDispatchModal}
                  className="w-full h-9 px-3 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[13px] font-medium text-[#525252] dark:text-[#a1a1a6] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] flex items-center justify-center gap-1.5 transition-colors duration-150"
                >
                  <Send className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>Re-dispatch / update parcel</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-[12px] text-[#737373] dark:text-[#85858b] leading-relaxed">
                  Pass customer address, COD amount, and items directly to a
                  delivery partner (Steadfast, Pathao, RedX, or Express Rider).
                </p>
                <button
                  type="button"
                  onClick={handleOpenDispatchModal}
                  disabled={order.orderStatus === "Cancelled"}
                  className="w-full h-9 px-4 rounded-[8px] bg-[#059669] hover:opacity-90 text-white text-[13px] font-medium flex items-center justify-center gap-1.5 disabled:opacity-50 transition-opacity duration-150"
                >
                  <Truck className="w-4 h-4" strokeWidth={1.5} />
                  <span>Dispatch to delivery app</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Invoice Modal */}
      <ModalShell
        isOpen={isInvoiceOpen}
        onClose={() => setIsInvoiceOpen(false)}
        title={`Customer invoice — ${order.orderId}`}
        maxWidth="max-w-3xl"
      >
        <div className="space-y-6">
          <div className="flex items-center justify-end gap-2 pb-4 border-b border-neutral-900/[0.08] dark:border-white/[0.08] print:hidden">
            <button
              type="button"
              onClick={handleFetchBackendInvoice}
              disabled={fetchingInvoice}
              className="h-8 px-3 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] disabled:opacity-50"
            >
              {fetchingInvoice ? "Syncing..." : "Verify official invoice"}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="h-8 px-3 rounded-[8px] bg-[#059669] text-white text-[12px] font-medium flex items-center gap-1.5 hover:opacity-90"
            >
              <Printer className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>Print invoice</span>
            </button>
          </div>

          <div className="p-6 rounded-[10px] bg-white text-[#171717] border border-neutral-900/[0.08] space-y-6">
            <div className="flex justify-between items-start border-b border-neutral-900/[0.12] pb-4">
              <div>
                <h1 className="text-[20px] font-semibold text-[#171717]">
                  MediSynthia
                </h1>
                <p className="text-[12px] text-[#737373]">
                  Healthcare & Pharmacy Platform
                </p>
              </div>
              <div className="text-right">
                <h2 className="text-[15px] font-medium text-[#171717]">
                  Invoice
                </h2>
                <p className="font-mono text-[12px] text-[#525252]">
                  {order.orderId}
                </p>
                <p className="font-mono text-[11px] text-[#737373]">
                  {new Date(order.createdAt).toLocaleDateString()}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6 text-[12px] bg-[#fafafa] p-4 rounded-[8px] border border-neutral-900/[0.06]">
              <div>
                <span className="font-medium text-[#059669] block mb-1">
                  Billed and delivered to
                </span>
                <p className="font-medium text-[13px] text-[#171717]">
                  {customerName}
                </p>
                <p className="text-[#525252]">{customerPhone}</p>
                <p className="text-[#525252]">{customerEmail}</p>
                <p className="text-[#525252] mt-1">
                  {shippingAddress?.street}, {shippingAddress?.city}
                </p>
              </div>

              <div>
                <span className="font-medium text-[#059669] block mb-1">
                  Payment and order status
                </span>
                <p>
                  <strong>Payment method: </strong>
                  <span className="capitalize">
                    {paymentMethod?.replace(/_/g, " ") || "Cash on delivery"}
                  </span>
                </p>
                <p>
                  <strong>Payment status: </strong>
                  <span className="capitalize">
                    {order.paymentStatus || "Pending"}
                  </span>
                </p>
                <p>
                  <strong>Delivery status: </strong>
                  <span>{order.orderStatus}</span>
                </p>
              </div>
            </div>

            <table className="w-full text-left border-collapse text-[12px] border border-neutral-900/[0.1]">
              <thead>
                <tr className="bg-[#fafafa] border-b border-neutral-900/[0.1] font-medium text-[#525252]">
                  <th className="p-2.5 border-r border-neutral-900/[0.08]">
                    Item description
                  </th>
                  <th className="p-2.5 border-r border-neutral-900/[0.08] text-center">
                    Qty
                  </th>
                  <th className="p-2.5 border-r border-neutral-900/[0.08] text-right">
                    Unit price
                  </th>
                  <th className="p-2.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-900/[0.08]">
                {items?.map((item, i) => (
                  <tr key={i}>
                    <td className="p-2.5 border-r border-neutral-900/[0.08] font-medium text-[#171717]">
                      {item.name}
                      {item.productId?.storeOwner && (
                        <span className="text-[11px] text-[#737373] block font-normal">
                          Vendor: {item.productId.storeOwner.storeName}
                        </span>
                      )}
                    </td>
                    <td className="p-2.5 border-r border-neutral-900/[0.08] text-center font-mono tabular-nums">
                      {item.quantity}
                    </td>
                    <td className="p-2.5 border-r border-neutral-900/[0.08] text-right font-mono tabular-nums">
                      ৳{item.price?.toFixed(2)}
                    </td>
                    <td className="p-2.5 text-right font-mono tabular-nums font-medium">
                      ৳{(item.price * item.quantity)?.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-neutral-900/[0.1]">
                  <td colSpan={3} className="p-2.5 text-right text-[#525252]">
                    Subtotal
                  </td>
                  <td className="p-2.5 text-right font-mono tabular-nums">
                    ৳{subtotal.toFixed(2)}
                  </td>
                </tr>
                <tr>
                  <td colSpan={3} className="p-2.5 text-right text-[#525252]">
                    Delivery charge
                  </td>
                  <td className="p-2.5 text-right font-mono tabular-nums">
                    ৳{(order.deliveryCharge || 120).toFixed(2)}
                  </td>
                </tr>
                <tr className="border-t border-neutral-900/[0.15] font-medium text-[13px] bg-[#fafafa]">
                  <td colSpan={3} className="p-2.5 text-right">
                    Total payable
                  </td>
                  <td className="p-2.5 text-right font-mono tabular-nums text-[#059669]">
                    ৳{totalAmount?.toFixed(2)}
                  </td>
                </tr>
              </tfoot>
            </table>

            <p className="text-center text-[11px] text-[#737373] border-t border-neutral-900/[0.08] pt-4">
              Thank you for using MediSynthia. For support, contact
              support@medisynthia.com.
            </p>
          </div>
        </div>
      </ModalShell>

      {/* Edit Address & Payment Details Drawer (6 fields) */}
      <DrawerShell
        isOpen={isEditAddressOpen}
        onClose={() => setIsEditAddressOpen(false)}
        title="Update delivery details"
        subtitle={`Order #${order.orderId}`}
      >
        <form onSubmit={handleSaveAddress} className="space-y-4">
          <div>
            <label className="block text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6] mb-1.5">
              Street address
            </label>
            <input
              type="text"
              required
              value={addressForm.street}
              onChange={(e) =>
                setAddressForm({ ...addressForm, street: e.target.value })
              }
              placeholder="e.g. House 12, Road 4, Sector 7"
              className="w-full h-10 px-3 rounded-[8px] bg-[#fafafa] dark:bg-[#141415] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[13px] text-[#171717] dark:text-[#ededed] focus:outline-none focus:ring-2 focus:ring-[#059669]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6] mb-1.5">
                City
              </label>
              <input
                type="text"
                required
                value={addressForm.city}
                onChange={(e) =>
                  setAddressForm({ ...addressForm, city: e.target.value })
                }
                placeholder="e.g. Dhaka"
                className="w-full h-10 px-3 rounded-[8px] bg-[#fafafa] dark:bg-[#141415] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[13px] text-[#171717] dark:text-[#ededed] focus:outline-none focus:ring-2 focus:ring-[#059669]"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6] mb-1.5">
                State / division
              </label>
              <input
                type="text"
                value={addressForm.state}
                onChange={(e) =>
                  setAddressForm({ ...addressForm, state: e.target.value })
                }
                placeholder="e.g. Dhaka Division"
                className="w-full h-10 px-3 rounded-[8px] bg-[#fafafa] dark:bg-[#141415] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[13px] text-[#171717] dark:text-[#ededed] focus:outline-none focus:ring-2 focus:ring-[#059669]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6] mb-1.5">
                Postal code / ZIP
              </label>
              <input
                type="text"
                value={addressForm.zipCode}
                onChange={(e) =>
                  setAddressForm({ ...addressForm, zipCode: e.target.value })
                }
                placeholder="e.g. 1230"
                className="w-full h-10 px-3 rounded-[8px] bg-[#fafafa] dark:bg-[#141415] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[13px] font-mono text-[#171717] dark:text-[#ededed] focus:outline-none focus:ring-2 focus:ring-[#059669]"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6] mb-1.5">
                Country
              </label>
              <input
                type="text"
                value={addressForm.country}
                onChange={(e) =>
                  setAddressForm({ ...addressForm, country: e.target.value })
                }
                className="w-full h-10 px-3 rounded-[8px] bg-[#fafafa] dark:bg-[#141415] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[13px] text-[#171717] dark:text-[#ededed] focus:outline-none focus:ring-2 focus:ring-[#059669]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6] mb-1.5">
              Payment method
            </label>
            <select
              value={addressForm.paymentMethod}
              onChange={(e) =>
                setAddressForm({
                  ...addressForm,
                  paymentMethod: e.target.value,
                })
              }
              className="w-full h-10 px-3 rounded-[8px] bg-[#fafafa] dark:bg-[#141415] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[13px] text-[#171717] dark:text-[#ededed] focus:outline-none focus:ring-2 focus:ring-[#059669]"
            >
              <option value="cash_on_delivery">Cash on delivery</option>
              <option value="sslcommerz">SSLCommerz (Online)</option>
              <option value="bkash">bKash</option>
              <option value="nagad">Nagad</option>
              <option value="card">Credit / debit card</option>
            </select>
          </div>

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-neutral-900/[0.08] dark:border-white/[0.08]">
            <button
              type="button"
              onClick={() => setIsEditAddressOpen(false)}
              className="h-9 px-4 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[13px] font-medium text-[#525252] dark:text-[#a1a1a6] hover:bg-[#f4f4f5] dark:hover:bg-[#232325]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingAddress}
              className="h-9 px-4 rounded-[8px] bg-[#059669] hover:opacity-90 text-white text-[13px] font-medium flex items-center gap-1.5 disabled:opacity-50"
            >
              {savingAddress ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.5} />
                  <span>Saving...</span>
                </>
              ) : (
                <span>Save changes</span>
              )}
            </button>
          </div>
        </form>
      </DrawerShell>

      {/* Dispatch to Delivery App Drawer (4 fields) */}
      <DrawerShell
        isOpen={isDispatchModalOpen}
        onClose={() => !dispatchingDelivery && setIsDispatchModalOpen(false)}
        title="Dispatch to delivery app"
        subtitle={`Transmit order #${order.orderId} directly to courier`}
        width="max-w-lg"
      >
        <form onSubmit={handleDispatchToDeliveryApp} className="space-y-4">
          <div>
            <label className="block text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6] mb-1.5">
              Select delivery partner
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {(carriers.length > 0
                ? carriers.map((c) => ({
                    name: c.name || c.id || c,
                    badge: c.type || c.coverage || "Partner",
                    desc: c.estimatedDelivery || "API integrated",
                  }))
                : [
                    {
                      name: "Steadfast Courier",
                      badge: "Nationwide",
                      desc: "API integrated",
                    },
                    {
                      name: "Pathao Courier",
                      badge: "Dhaka & Cities",
                      desc: "Aladdin Hermes",
                    },
                    {
                      name: "RedX Delivery",
                      badge: "Doorstep",
                      desc: "Enterprise logistics",
                    },
                    {
                      name: "MediSynthia Express Rider",
                      badge: "Internal",
                      desc: "Same-day dispatch",
                    },
                  ]
              ).map((c) => {
                const isSelected = dispatchForm.carrier === c.name;
                return (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() =>
                      setDispatchForm({ ...dispatchForm, carrier: c.name })
                    }
                    className={`p-3 rounded-[10px] border text-left transition-colors duration-150 ${
                      isSelected
                        ? "border-[#059669] bg-[#059669]/[0.06]"
                        : "border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] hover:border-neutral-900/20 dark:hover:border-white/20"
                    }`}
                  >
                    <div className="text-[12px] font-medium text-[#171717] dark:text-[#ededed]">
                      {c.name}
                    </div>
                    <div className="text-[11px] text-[#737373] dark:text-[#85858b] mt-0.5">
                      {c.badge} • {c.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6] mb-1.5">
                Parcel weight (kg)
              </label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                required
                value={dispatchForm.parcelWeight}
                onChange={(e) =>
                  setDispatchForm({
                    ...dispatchForm,
                    parcelWeight: parseFloat(e.target.value) || 0.5,
                  })
                }
                className="w-full h-10 px-3 rounded-[8px] bg-[#fafafa] dark:bg-[#141415] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[13px] font-mono tabular-nums text-[#171717] dark:text-[#ededed] focus:outline-none focus:ring-2 focus:ring-[#059669]"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6] mb-1.5">
                Delivery speed
              </label>
              <select
                value={dispatchForm.deliveryType}
                onChange={(e) =>
                  setDispatchForm({
                    ...dispatchForm,
                    deliveryType: Number(e.target.value),
                  })
                }
                className="w-full h-10 px-3 rounded-[8px] bg-[#fafafa] dark:bg-[#141415] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[13px] text-[#171717] dark:text-[#ededed] focus:outline-none focus:ring-2 focus:ring-[#059669]"
              >
                <option value={12}>Express (Within 12 hours)</option>
                <option value={24}>Standard (24 hours)</option>
                <option value={48}>Nationwide (48 hours)</option>
              </select>
            </div>
          </div>

          <div className="rounded-[10px] p-3.5 border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] text-[12px] space-y-2">
            <div className="font-medium text-[#171717] dark:text-[#ededed] pb-1.5 border-b border-neutral-900/[0.06] dark:border-white/[0.06]">
              Transmitted payload preview
            </div>
            <div className="grid grid-cols-2 gap-2 text-[#525252] dark:text-[#a1a1a6]">
              <div>
                <span className="text-[11px] text-[#737373] dark:text-[#85858b] block">
                  Recipient
                </span>
                <span className="font-medium text-[#171717] dark:text-[#ededed]">
                  {order.userId?.username ||
                    order.guestInfo?.name ||
                    "Customer"}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-[#737373] dark:text-[#85858b] block">
                  Phone
                </span>
                <span className="font-mono text-[#171717] dark:text-[#ededed]">
                  {order.userId?.phone || order.guestInfo?.phone || "N/A"}
                </span>
              </div>
              <div className="col-span-2">
                <span className="text-[11px] text-[#737373] dark:text-[#85858b] block">
                  Shipping address
                </span>
                <span className="text-[#171717] dark:text-[#ededed]">
                  {[
                    order.shippingAddress?.street,
                    order.shippingAddress?.city,
                    order.shippingAddress?.state,
                    order.shippingAddress?.zipCode,
                  ]
                    .filter(Boolean)
                    .join(", ") || "Address not provided"}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-[#737373] dark:text-[#85858b] block">
                  Collectable COD
                </span>
                <span className="font-mono font-medium text-[#059669] dark:text-[#10b981]">
                  {order.paymentMethod === "cash_on_delivery"
                    ? `৳${order.totalAmount?.toFixed(2)}`
                    : "৳0.00 (Prepaid)"}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-[#737373] dark:text-[#85858b] block">
                  Delivery OTP
                </span>
                <span className="font-mono font-medium text-[#171717] dark:text-[#ededed]">
                  {order.deliveryOtp || "Enabled"}
                </span>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6] mb-1.5">
              Handling notes
            </label>
            <textarea
              rows={2}
              value={dispatchForm.customNotes}
              onChange={(e) =>
                setDispatchForm({
                  ...dispatchForm,
                  customNotes: e.target.value,
                })
              }
              placeholder="e.g. Temperature-sensitive pharmaceuticals. Verify OTP before delivery."
              className="w-full px-3 py-2 rounded-[8px] bg-[#fafafa] dark:bg-[#141415] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[13px] text-[#171717] dark:text-[#ededed] focus:outline-none focus:ring-2 focus:ring-[#059669]"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-neutral-900/[0.08] dark:border-white/[0.08]">
            <button
              type="button"
              onClick={() => setIsDispatchModalOpen(false)}
              disabled={dispatchingDelivery}
              className="h-9 px-4 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[13px] font-medium text-[#525252] dark:text-[#a1a1a6] hover:bg-[#f4f4f5] dark:hover:bg-[#232325]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={dispatchingDelivery}
              className="h-9 px-4 rounded-[8px] bg-[#059669] hover:opacity-90 text-white text-[13px] font-medium flex items-center gap-1.5 disabled:opacity-50"
            >
              {dispatchingDelivery ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.5} />
                  <span>Dispatching...</span>
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>Dispatch parcel</span>
                </>
              )}
            </button>
          </div>
        </form>
      </DrawerShell>
    </PageContainer>
  );
}

export default OrderDetailsPage;
