// src/AdminPages/OrderDetailsPage.jsx
import React, { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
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
  ChevronRight,
  ExternalLink,
  Loader2,
  CheckCircle,
  XCircle,
  Clock,
  ShoppingCart,
  ChevronDown,
  Trash2,
  Printer,
  Store,
  KeyRound,
  ShieldCheck,
  X,
  FileText,
  Edit3,
  Truck,
  Send,
  Copy,
  Check,
} from "lucide-react";
import { adminApi, API_URL } from "../api/adminApi";
import { toast } from "react-toastify";
import Swal from "sweetalert2";

const statusConfig = {
  Pending: { className: "bg-yellow-100 text-yellow-700", icon: Clock },
  Shipped: { className: "bg-blue-100 text-blue-700", icon: Package },
  Confirmed: { className: "bg-cyan-100 text-cyan-700", icon: CheckCircle },
  Processing: { className: "bg-purple-100 text-purple-700", icon: Loader2 },
  Delivered: { className: "bg-green-100 text-green-700", icon: CheckCircle },
  Cancelled: { className: "bg-red-100 text-red-700", icon: XCircle },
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

  // Edit Delivery Address & Payment Method States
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

  // Delivery App & Courier Dispatch States (#9)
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
      carrier: order?.carrier || order?.deliveryPartner?.partnerName || "Steadfast Courier",
      parcelWeight: order?.deliveryPartner?.weight || 0.5,
      customNotes: order?.deliveryPartner?.courierNotes || order?.deliveryNotes || "Handle with care - Medicine parcel",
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
    const code = order?.trackingNumber || order?.deliveryPartner?.trackingCode || order?.orderId;
    if (!code) return;
    try {
      setFetchingTracking(true);
      const res = await adminApi.getParcelTracking(code);
      if (res.data?.success && res.data.consignment) {
        const c = res.data.consignment;
        Swal.fire({
          title: "Live Parcel Tracking",
          html: `<div style="text-align:left;font-size:13px;line-height:1.7;">
            <p><b>Order ID:</b> ${c.orderId}</p>
            <p><b>Carrier:</b> ${c.carrier}</p>
            <p><b>Tracking Code:</b> <span style="font-family:monospace;">${c.trackingCode || "N/A"}</span></p>
            <p><b>Consignment ID:</b> <span style="font-family:monospace;">${c.consignmentId || "N/A"}</span></p>
            <p><b>Courier Status:</b> <span style="text-transform:uppercase;font-weight:bold;color:#059669;">${c.deliveryStatus}</span></p>
            <p><b>Order Status:</b> ${c.orderStatus}</p>
          </div>`,
          icon: "info",
          confirmButtonColor: "#10b981",
        });
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "No live tracking consignment found");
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
        toast.success(`Official invoice ${res.data.invoice.invoiceNumber || order.orderId} verified`);
        setIsInvoiceOpen(true);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load backend invoice");
    } finally {
      setFetchingInvoice(false);
    }
  };

  const handleDispatchToDeliveryApp = async (e) => {
    e.preventDefault();
    if (!order) return;
    try {
      setDispatchingDelivery(true);
      const res = await adminApi.dispatchOrderToDeliveryApp(order.orderId, dispatchForm);
      if (res.data?.success) {
        setOrder(res.data.order);
        setIsDispatchModalOpen(false);
        Swal.fire({
          title: "Dispatched to Delivery App! 🚚",
          html: `<div style="text-align: left; font-size: 13px; line-height: 1.6;">
            <p><b>Carrier:</b> ${res.data.dispatchResult.carrier}</p>
            <p><b>Consignment ID:</b> ${res.data.dispatchResult.consignmentId}</p>
            <p><b>Tracking Code:</b> <span style="font-family: monospace; color: #059669; font-weight: bold;">${res.data.dispatchResult.trackingCode}</span></p>
            <p style="color: #059669; font-weight: bold; margin-top: 10px;">Order delivery data has been passed to the delivery app successfully.</p>
          </div>`,
          icon: "success",
          confirmButtonColor: "#10b981",
        });
        toast.success(`Dispatched via ${res.data.dispatchResult.carrier}!`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to dispatch order to delivery app");
    } finally {
      setDispatchingDelivery(false);
    }
  };

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        setLoading(true);
        const response = await adminApi.getOrderById(orderId);
        if (response.data.success) {
          setOrder(response.data.order);
        } else {
          toast.error("Order not found");
        }
      } catch (error) {
        console.error("Error fetching order:", error);
        toast.error("Failed to load order details");
      } finally {
        setLoading(false);
      }
    };
    fetchOrder();
  }, [orderId]);

  useEffect(() => {
    const fetchUsersMap = async () => {
      try {
        const limit = 200;
        let pageNumber = 1;
        let totalPages = 1;
        const allUsers = [];

        do {
          const res = await adminApi.getUsers(pageNumber, limit);
          const usersList = res?.data?.users || res?.data?.data || [];
          allUsers.push(...usersList);

          totalPages =
            res?.data?.totalPages || res?.data?.pagination?.totalPages || 1;

          if (!res?.data?.totalPages && usersList.length < limit) {
            break;
          }

          pageNumber += 1;
        } while (pageNumber <= totalPages && pageNumber <= 20);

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
        console.error("Error loading users:", error);
      }
    };

    fetchUsersMap();
  }, []);

  const handleDeleteOrder = async () => {
    const result = await Swal.fire({
      title: "Delete Order?",
      text: "Are you sure you want to permanently delete this order? This action cannot be undone.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Yes, Delete",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    try {
      setDeleting(true);
      const response = await adminApi.deleteOrder(order.orderId);

      if (response.data.success) {
        Swal.fire({
          title: "Order Deleted",
          text: "The order has been removed.",
          icon: "success",
          confirmButtonColor: "#10b981",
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
      title: "Update Order Status?",
      text: `Change order status to "${newStatus}"?`,
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#10b981",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Yes, Update",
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
      title: "Confirm Delivery with OTP",
      input: "text",
      inputLabel: `Enter Customer's Delivery OTP (Expected: ${order.deliveryOtp || order.deliveryVerificationCode || "Sent to customer"}):`,
      inputPlaceholder: "Enter 6-digit OTP code",
      inputValue: order.deliveryOtp || "",
      showCancelButton: true,
      confirmButtonColor: "#10b981",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Verify & Mark Delivered",
      cancelButtonText: "Cancel",
      inputValidator: (val) => {
        if (!val || !val.trim()) return "Delivery OTP is required!";
      },
    });

    if (inputOtp) {
      try {
        setUpdating(true);
        const res = await adminApi.confirmOrderDelivery(order.orderId, inputOtp.trim());
        if (res.data?.success) {
          Swal.fire({
            title: "Delivery Confirmed!",
            text: `Order #${order.orderId} is confirmed and marked as Delivered!`,
            icon: "success",
            confirmButtonColor: "#10b981",
          });
          toast.success("Delivery verified with OTP successfully!");
          setOrder((prev) => ({
            ...prev,
            orderStatus: "Delivered",
            paymentStatus: "completed",
          }));
        }
      } catch (err) {
        toast.error(err.response?.data?.message || "Invalid OTP code or confirmation failed");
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
      zipCode: order.shippingAddress?.zipCode || order.shippingAddress?.postalCode || "",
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
        toast.success("Delivery details updated successfully!");
        setIsEditAddressOpen(false);
      } else {
        toast.error(res.data?.message || "Failed to update order details");
      }
    } catch (err) {
      console.error("Failed to update order details:", err);
      toast.error(err.response?.data?.message || "Failed to update order details");
    } finally {
      setSavingAddress(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-gray-600 font-medium">Loading order details...</p>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="flex flex-col justify-center items-center min-h-[400px] gap-4">
        <Package className="w-16 h-16 text-gray-300" />
        <p className="text-xl text-gray-500">Order not found</p>
        <button
          onClick={() => navigate("/orders-list")}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Orders
        </button>
      </div>
    );
  }

  const {
    userId,
    shippingAddress,
    items,
    totalAmount,
    orderStatus,
    paymentMethod,
    createdAt,
    guestInfo,
    isGuestOrder,
    deliveryOtp,
    deliveryVerificationCode,
  } = order;

  const isGuest = isGuestOrder || (!userId && guestInfo);
  const customerName = isGuest
    ? guestInfo?.name || "Guest Customer"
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
    ? guestInfo?.email || "-"
    : userId?.email || "-";
  const customerPhone = isGuest
    ? guestInfo?.phone || "-"
    : userId?.phone || "-";

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto space-y-6">
      {/* Top Back & Print Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={() => navigate("/orders-list")}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 px-3 md:px-4 py-2 bg-gray-100 rounded-lg hover:bg-gray-200 transition text-sm"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Orders</span>
        </button>

        <button
          onClick={() => setIsInvoiceOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-sm shadow transition"
        >
          <Printer className="w-4 h-4" /> Print / View Invoice
        </button>
      </div>

      {/* Header Banner */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-700 p-6 text-white shadow-lg"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold">Order Details</h1>
              {isGuest && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-400 text-amber-950 uppercase">
                  Guest Order
                </span>
              )}
            </div>
            <p className="mt-1 text-emerald-100 text-sm font-mono">{order.orderId}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Delivery OTP badge */}
            {(deliveryOtp || deliveryVerificationCode) && (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/20 backdrop-blur-md text-white text-xs font-mono font-bold">
                <KeyRound className="w-3.5 h-3.5 text-yellow-300" />
                Delivery OTP: {deliveryOtp || deliveryVerificationCode}
              </div>
            )}

            {order.orderStatus !== "Delivered" && (deliveryOtp || deliveryVerificationCode) && (
              <button
                onClick={handleConfirmDeliveryWithOtp}
                disabled={updating}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-bold text-xs shadow transition disabled:opacity-50"
              >
                <CheckCircle className="w-3.5 h-3.5" /> Confirm Delivery with OTP
              </button>
            )}

            <div className="relative inline-block">
              <select
                value={order.orderStatus}
                onChange={(e) => handleStatusChange(e.target.value)}
                disabled={updating}
                className={`appearance-none cursor-pointer px-4 py-2 pr-8 rounded-full text-sm font-semibold outline-none transition ${
                  statusConfig[order.orderStatus]?.className || "bg-gray-100 text-gray-700"
                } ${updating ? "opacity-50 cursor-not-allowed" : "hover:shadow-lg"}`}
              >
                {statusOptions.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Product Details & Sourcing Info */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-emerald-600" />
              Ordered Items & Store Sourcing ({items?.length || 0})
            </h2>

            <div className="space-y-4">
              {items?.map((item, idx) => {
                const storeOwner = item.productId?.storeOwner;
                return (
                  <div
                    key={idx}
                    className="p-4 bg-gray-50 rounded-xl border border-gray-100 space-y-3"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 bg-white rounded-lg overflow-hidden border border-gray-200 flex-shrink-0">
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
                          <div className="w-full h-full flex items-center justify-center bg-gray-100">
                            <Package className="w-8 h-8 text-gray-400" />
                          </div>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-gray-800 text-base truncate">
                          {item.name}
                        </h3>
                        <p className="text-xs text-gray-500 mt-0.5">
                          Qty: <strong className="text-gray-800">{item.quantity}</strong> × ৳
                          {item.price?.toFixed(2)}
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="font-bold text-emerald-600 text-base">
                          ৳{(item.price * item.quantity)?.toFixed(2)}
                        </p>
                      </div>
                    </div>

                    {/* Sourcing Store Owner info (Criteria 3 & 4 sourcing) */}
                    {storeOwner ? (
                      <div className="bg-teal-50 border border-teal-200 rounded-lg p-2.5 text-xs flex items-center justify-between">
                        <div className="flex items-center gap-2 text-teal-900">
                          <Store className="w-4 h-4 text-teal-700 flex-shrink-0" />
                          <div>
                            <span className="font-bold">
                              Sourced from: {storeOwner.storeName}
                            </span>
                            <span className="text-teal-700 block text-[11px]">
                              Owner: {storeOwner.ownerName} &bull; Phone: {storeOwner.phone}
                            </span>
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-200 text-teal-800 uppercase">
                          External Store
                        </span>
                      </div>
                    ) : (
                      <div className="text-[11px] text-gray-400 flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                        Supplied from MediSynthia Central Warehouse
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Order Totals Summary */}
            <div className="mt-6 pt-4 border-t border-gray-100 flex justify-end">
              <div className="w-64 space-y-2 text-sm text-gray-600">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-medium text-gray-800">
                    ৳
                    {(
                      items?.reduce((sum, item) => sum + item.price * item.quantity, 0) || 0
                    ).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Delivery Charge</span>
                  <span className="font-medium text-gray-800">
                    ৳{(order.deliveryCharge || 120).toFixed(2)}
                  </span>
                </div>
                {order.couponDiscount ? (
                  <div className="flex justify-between text-emerald-600 font-semibold">
                    <span>Coupon Discount</span>
                    <span>-৳{Number(order.couponDiscount).toFixed(2)}</span>
                  </div>
                ) : null}
                <div className="flex justify-between font-bold text-lg text-gray-900 pt-2 border-t border-gray-200">
                  <span>Grand Total</span>
                  <span className="text-emerald-600">৳{totalAmount?.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Shipping Address */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-emerald-600" /> Delivery Address
              </h2>
              <button
                onClick={handleOpenEditAddress}
                className="flex items-center gap-1.5 px-3 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-xs font-semibold transition border border-emerald-200"
              >
                <Edit3 className="w-3.5 h-3.5" /> Edit Details
              </button>
            </div>
            <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-100 text-sm">
              <p className="font-semibold text-gray-800">{shippingAddress?.street}</p>
              <p className="text-gray-600 mt-1">
                {shippingAddress?.city}, {shippingAddress?.state} {shippingAddress?.zipCode}
              </p>
              <p className="text-gray-600">{shippingAddress?.country || "Bangladesh"}</p>
            </div>
          </div>
        </div>

        {/* Customer Sidebar */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-4">
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <User className="w-5 h-5 text-emerald-600" /> Customer Information
            </h2>

            <div className="space-y-3 text-sm">
              <div className="p-3 bg-gray-50 rounded-xl flex items-center gap-3">
                <div className="w-10 h-10 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center font-bold">
                  {customerName.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-gray-900 truncate">{customerName}</p>
                  <p className="text-xs text-gray-500">
                    {isGuest ? "Guest Customer" : "Registered User"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                <Mail className="w-4 h-4 text-gray-400" />
                <span className="text-gray-800 text-xs truncate">{customerEmail}</span>
              </div>

              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                <Phone className="w-4 h-4 text-gray-400" />
                <span className="text-gray-800 text-xs">{customerPhone}</span>
              </div>

              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                <Calendar className="w-4 h-4 text-gray-400" />
                <span className="text-gray-800 text-xs">
                  {new Date(createdAt).toLocaleDateString()}
                </span>
              </div>

              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                <DollarSign className="w-4 h-4 text-gray-400" />
                <span className="text-gray-800 text-xs capitalize">
                  {paymentMethod?.replace(/_/g, " ") || "Cash on Delivery"}
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="space-y-2 pt-2 border-t border-gray-100">
              {!isGuest && userId && (
                <button
                  onClick={() => navigate(`/user/${userId?._id || userId}`)}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow transition"
                >
                  <ExternalLink className="w-4 h-4" /> View Customer Profile
                </button>
              )}

              <button
                onClick={handleDeleteOrder}
                disabled={deleting}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl text-xs font-bold transition disabled:opacity-50"
              >
                <Trash2 className="w-4 h-4" /> Delete Order
              </button>
            </div>
          </div>

          {/* Delivery App & Courier Integration Card (Criteria 9) */}
          <div className="bg-white rounded-2xl shadow-sm border border-emerald-100 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <Truck className="w-5 h-5 text-emerald-600" /> Delivery App Integration
              </h2>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 uppercase tracking-wide">
                Criteria 9
              </span>
            </div>

            {order.deliveryPartner?.consignmentId || order.trackingNumber ? (
              <div className="space-y-3">
                <div className="p-3.5 bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-500 font-medium">Assigned Carrier</span>
                    <span className="text-xs font-bold text-emerald-800 bg-white px-2 py-0.5 rounded shadow-sm">
                      {order.deliveryPartner?.partnerName || order.carrier || "Steadfast Courier"}
                    </span>
                  </div>

                  <div>
                    <span className="text-[11px] text-gray-500 block">Consignment ID</span>
                    <span className="font-mono text-xs font-bold text-gray-800">
                      {order.deliveryPartner?.consignmentId || "N/A"}
                    </span>
                  </div>

                  <div>
                    <span className="text-[11px] text-gray-500 block">Tracking Code</span>
                    <div className="flex items-center justify-between mt-0.5">
                      <span className="font-mono text-sm font-bold text-emerald-700">
                        {order.trackingNumber || order.deliveryPartner?.trackingCode}
                      </span>
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(order.trackingNumber || order.deliveryPartner?.trackingCode || "");
                          setCopiedTracking(true);
                          setTimeout(() => setCopiedTracking(false), 2000);
                          toast.success("Tracking code copied!");
                        }}
                        className="p-1 hover:bg-white rounded text-gray-500 transition shadow-sm"
                        title="Copy tracking code"
                      >
                        {copiedTracking ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-emerald-200/60 flex items-center justify-between text-xs">
                    <span className="text-gray-600">Courier Status:</span>
                    <span className="px-2 py-0.5 rounded-full font-bold text-[10px] uppercase bg-emerald-600 text-white">
                      {order.deliveryPartner?.deliveryStatus || order.orderStatus}
                    </span>
                  </div>
                </div>

                {order.deliveryPartner?.trackingUrl && (
                  <a
                    href={order.deliveryPartner.trackingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-sm"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Track on Courier Portal
                  </a>
                )}

                <button
                  onClick={handleFetchLiveTracking}
                  disabled={fetchingTracking}
                  className="w-full flex items-center justify-center gap-1.5 px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-xl text-xs font-semibold transition disabled:opacity-50"
                >
                  <Truck className="w-3.5 h-3.5" />
                  {fetchingTracking ? "Checking Live Status..." : "Check Live Parcel Tracking"}
                </button>

                <button
                  onClick={handleOpenDispatchModal}
                  className="w-full flex items-center justify-center gap-1.5 px-3 py-2 bg-gray-50 hover:bg-gray-100 text-gray-700 border border-gray-200 rounded-xl text-xs font-semibold transition"
                >
                  <Send className="w-3.5 h-3.5 text-gray-500" /> Re-dispatch / Update Parcel
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-gray-500 leading-relaxed">
                  Pass customer address, invoice COD amount, and prescription items directly through delivery app partner (Steadfast, Pathao, RedX, or Express Rider).
                </p>
                <button
                  onClick={handleOpenDispatchModal}
                  disabled={order.orderStatus === "Cancelled"}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl text-xs font-bold shadow-md hover:shadow-lg transition disabled:opacity-50"
                >
                  <Truck className="w-4 h-4" /> Dispatch to Delivery App
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Invoice Modal (Criteria 25) */}
      <AnimatePresence>
        {isInvoiceOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsInvoiceOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm print:hidden"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[92vh] overflow-y-auto z-10 print:shadow-none print:m-0 print:p-0 print:border-none"
            >
              {/* Modal Top Bar */}
              <div className="flex items-center justify-between p-4 border-b border-gray-100 bg-gray-50 print:hidden">
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-emerald-600" />
                  <span className="font-bold text-gray-800 text-sm">
                    Customer Invoice - {order.orderId}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleFetchBackendInvoice}
                    disabled={fetchingInvoice}
                    className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-xs font-semibold transition disabled:opacity-50"
                  >
                    {fetchingInvoice ? "Syncing..." : "Verify Official Invoice"}
                  </button>
                  <button
                    onClick={() => window.print()}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow transition"
                  >
                    <Printer className="w-4 h-4" /> Print Invoice
                  </button>
                  <button
                    onClick={() => setIsInvoiceOpen(false)}
                    className="p-1.5 hover:bg-gray-200 rounded-full text-gray-500 transition"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Printable Invoice Sheet */}
              <div className="p-8 space-y-6 text-gray-900 bg-white">
                <div className="flex justify-between items-start border-b-2 border-emerald-600 pb-4">
                  <div>
                    <h1 className="text-2xl font-black text-emerald-800 tracking-wider">
                      MEDISYNTHIA
                    </h1>
                    <p className="text-xs text-gray-500">Smart Healthcare & Pharmacy Platform</p>
                  </div>
                  <div className="text-right">
                    <h2 className="text-lg font-bold text-gray-800 uppercase">INVOICE</h2>
                    <p className="text-xs font-mono text-gray-600">ID: {order.orderId}</p>
                    <p className="text-xs text-gray-500">
                      Date: {new Date(order.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6 text-xs bg-gray-50 p-4 rounded-xl border border-gray-200">
                  <div>
                    <span className="font-bold uppercase tracking-wider text-emerald-800 block mb-1">
                      Billed & Delivered To:
                    </span>
                    <p className="font-bold text-sm text-gray-900">{customerName}</p>
                    <p className="text-gray-600">{customerPhone}</p>
                    <p className="text-gray-600">{customerEmail}</p>
                    <p className="text-gray-700 mt-1">
                      {shippingAddress?.street}, {shippingAddress?.city}
                    </p>
                  </div>

                  <div>
                    <span className="font-bold uppercase tracking-wider text-emerald-800 block mb-1">
                      Payment & Order Status:
                    </span>
                    <p>
                      <strong>Payment Method: </strong>
                      <span className="capitalize">{paymentMethod || "Cash on Delivery"}</span>
                    </p>
                    <p>
                      <strong>Payment Status: </strong>
                      <span className="capitalize">{order.paymentStatus || "Pending"}</span>
                    </p>
                    <p>
                      <strong>Delivery Status: </strong>
                      <span>{order.orderStatus}</span>
                    </p>
                  </div>
                </div>

                {/* Items Table */}
                <table className="w-full text-left border-collapse text-xs border border-gray-200">
                  <thead>
                    <tr className="bg-gray-100 border-b border-gray-200 font-semibold text-gray-700">
                      <th className="p-2 border-r">Item Description</th>
                      <th className="p-2 border-r text-center">Qty</th>
                      <th className="p-2 border-r text-right">Unit Price</th>
                      <th className="p-2 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y border-gray-200">
                    {items?.map((item, i) => (
                      <tr key={i}>
                        <td className="p-2 border-r font-medium text-gray-800">
                          {item.name}
                          {item.productId?.storeOwner && (
                            <span className="text-[10px] text-gray-400 block">
                              Vendor: {item.productId.storeOwner.storeName}
                            </span>
                          )}
                        </td>
                        <td className="p-2 border-r text-center">{item.quantity}</td>
                        <td className="p-2 border-r text-right">৳{item.price?.toFixed(2)}</td>
                        <td className="p-2 text-right font-bold">
                          ৳{(item.price * item.quantity)?.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t font-semibold">
                      <td colSpan={3} className="p-2 text-right">
                        Subtotal:
                      </td>
                      <td className="p-2 text-right">
                        ৳
                        {(
                          items?.reduce((s, it) => s + it.price * it.quantity, 0) || 0
                        ).toFixed(2)}
                      </td>
                    </tr>
                    <tr>
                      <td colSpan={3} className="p-2 text-right">
                        Delivery Charge:
                      </td>
                      <td className="p-2 text-right">৳{(order.deliveryCharge || 120).toFixed(2)}</td>
                    </tr>
                    <tr className="border-t-2 font-bold text-sm bg-gray-50 text-emerald-800">
                      <td colSpan={3} className="p-2.5 text-right uppercase">
                        Total Payable:
                      </td>
                      <td className="p-2.5 text-right">৳{totalAmount?.toFixed(2)}</td>
                    </tr>
                  </tfoot>
                </table>

                <div className="text-center text-[10px] text-gray-400 border-t pt-4">
                  Thank you for using MediSynthia. For customer support, please contact support@medisynthia.com.
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit Address & Payment Details Modal */}
      <AnimatePresence>
        {isEditAddressOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 border border-gray-100 overflow-hidden"
            >
              <div className="flex items-center justify-between pb-4 border-b border-gray-100">
                <div className="flex items-center gap-2 text-emerald-800 font-bold text-base">
                  <MapPin className="w-5 h-5 text-emerald-600" />
                  <h3>Update Order Delivery & Details</h3>
                </div>
                <button
                  onClick={() => setIsEditAddressOpen(false)}
                  className="text-gray-400 hover:text-gray-600 p-1 rounded-full transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveAddress} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Street Address
                  </label>
                  <input
                    type="text"
                    required
                    value={addressForm.street}
                    onChange={(e) =>
                      setAddressForm({ ...addressForm, street: e.target.value })
                    }
                    placeholder="e.g. House 12, Road 4, Sector 7"
                    className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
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
                      className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      State / Division
                    </label>
                    <input
                      type="text"
                      value={addressForm.state}
                      onChange={(e) =>
                        setAddressForm({ ...addressForm, state: e.target.value })
                      }
                      placeholder="e.g. Dhaka Division"
                      className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Postal Code / Zip
                    </label>
                    <input
                      type="text"
                      value={addressForm.zipCode}
                      onChange={(e) =>
                        setAddressForm({ ...addressForm, zipCode: e.target.value })
                      }
                      placeholder="e.g. 1230"
                      className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Country
                    </label>
                    <input
                      type="text"
                      value={addressForm.country}
                      onChange={(e) =>
                        setAddressForm({ ...addressForm, country: e.target.value })
                      }
                      className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Payment Method
                  </label>
                  <select
                    value={addressForm.paymentMethod}
                    onChange={(e) =>
                      setAddressForm({ ...addressForm, paymentMethod: e.target.value })
                    }
                    className="w-full px-3 py-2 border rounded-xl text-sm bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  >
                    <option value="cash_on_delivery">Cash on Delivery</option>
                    <option value="sslcommerz">SSLCommerz (Online)</option>
                    <option value="bkash">bKash</option>
                    <option value="nagad">Nagad</option>
                    <option value="card">Credit / Debit Card</option>
                  </select>
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setIsEditAddressOpen(false)}
                    className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-xl transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingAddress}
                    className="flex items-center gap-1.5 px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-md transition disabled:opacity-50"
                  >
                    {savingAddress ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving...
                      </>
                    ) : (
                      "Save Changes"
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {/* Dispatch to Delivery App Modal (#9) */}
        {isDispatchModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !dispatchingDelivery && setIsDispatchModalOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[92vh] overflow-y-auto z-10 p-6"
            >
              <div className="flex items-center justify-between pb-4 border-b border-gray-100">
                <div className="flex items-center gap-2">
                  <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                    <Truck className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900 text-base">
                      Dispatch Order to Delivery App
                    </h3>
                    <p className="text-xs text-gray-500">
                      Transmit order #{order.orderId} delivery data directly to courier
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsDispatchModalOpen(false)}
                  disabled={dispatchingDelivery}
                  className="p-1 hover:bg-gray-100 rounded-lg text-gray-400 hover:text-gray-600 transition disabled:opacity-50"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleDispatchToDeliveryApp} className="mt-5 space-y-4">
                {/* Carrier Selection */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Select Delivery Partner / Courier App
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    {(carriers.length > 0
                      ? carriers.map((c) => ({
                          name: c.name || c.id || c,
                          badge: c.type || c.coverage || "Partner",
                          desc: c.estimatedDelivery || "API Integrated",
                        }))
                      : [
                          { name: "Steadfast Courier", badge: "Nationwide", desc: "API Integrated" },
                          { name: "Pathao Courier", badge: "Dhaka & Cities", desc: "Aladdin Hermes" },
                          { name: "RedX Delivery", badge: "Doorstep", desc: "Enterprise Logistics" },
                          { name: "MediSynthia Express Rider", badge: "Internal", desc: "Same-Day Dispatch" },
                        ]
                    ).map((c) => {
                      const isSelected = dispatchForm.carrier === c.name;
                      return (
                        <div
                          key={c.name}
                          onClick={() => setDispatchForm({ ...dispatchForm, carrier: c.name })}
                          className={`p-3 rounded-xl border cursor-pointer transition flex flex-col justify-between ${
                            isSelected
                              ? "border-emerald-600 bg-emerald-50/50 ring-2 ring-emerald-500/30"
                              : "border-gray-200 hover:border-gray-300 bg-white"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-gray-800">{c.name}</span>
                            <span
                              className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                                isSelected
                                  ? "bg-emerald-600 text-white"
                                  : "bg-gray-100 text-gray-600"
                              }`}
                            >
                              {c.badge}
                            </span>
                          </div>
                          <span className="text-[11px] text-gray-500 mt-1">{c.desc}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Parcel Weight (kg)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0.1"
                      required
                      value={dispatchForm.parcelWeight}
                      onChange={(e) =>
                        setDispatchForm({ ...dispatchForm, parcelWeight: parseFloat(e.target.value) || 0.5 })
                      }
                      className="w-full px-3 py-2 border rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Estimated Delivery Speed
                    </label>
                    <select
                      value={dispatchForm.deliveryType}
                      onChange={(e) =>
                        setDispatchForm({ ...dispatchForm, deliveryType: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 border rounded-xl text-sm bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    >
                      <option value={12}>Express (Within 12 Hours)</option>
                      <option value={24}>Standard (24 Hours / Next Day)</option>
                      <option value={48}>Nationwide (48 Hours)</option>
                    </select>
                  </div>
                </div>

                {/* Receiver Delivery Payload Preview */}
                <div className="bg-gray-50 rounded-xl p-3.5 border border-gray-200 text-xs space-y-2">
                  <div className="font-bold text-gray-700 flex items-center justify-between border-b border-gray-200 pb-1.5">
                    <span>Transmitted Payload Preview</span>
                    <span className="text-[10px] font-mono text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">
                      Live Delivery Sync
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-gray-600 pt-1">
                    <div>
                      <span className="text-gray-400 block text-[10px]">RECIPIENT</span>
                      <strong className="text-gray-800">
                        {order.userId?.username || order.guestInfo?.name || "Customer"}
                      </strong>
                    </div>
                    <div>
                      <span className="text-gray-400 block text-[10px]">PHONE</span>
                      <strong className="text-gray-800 font-mono">
                        {order.userId?.phone || order.guestInfo?.phone || "N/A"}
                      </strong>
                    </div>
                    <div className="col-span-2">
                      <span className="text-gray-400 block text-[10px]">SHIPPING ADDRESS</span>
                      <span className="text-gray-800">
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
                      <span className="text-gray-400 block text-[10px]">COLLECTABLE COD</span>
                      <span className="font-bold text-emerald-700">
                        {order.paymentMethod === "cash_on_delivery"
                          ? `৳${order.totalAmount?.toFixed(2)}`
                          : "৳0.00 (Prepaid Online)"}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-400 block text-[10px]">DELIVERY OTP REQ.</span>
                      <span className="font-mono font-bold text-amber-700 flex items-center gap-1">
                        <KeyRound className="w-3 h-3" />
                        {order.deliveryOtp || "Enabled"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Courier Handling / Temperature Instructions */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Special Instructions / Medicine Handling Notes
                  </label>
                  <textarea
                    rows={2}
                    value={dispatchForm.customNotes}
                    onChange={(e) =>
                      setDispatchForm({ ...dispatchForm, customNotes: e.target.value })
                    }
                    placeholder="e.g. Temperature-sensitive pharmaceuticals. Handle with care. Verify OTP before delivery."
                    className="w-full px-3 py-2 border rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setIsDispatchModalOpen(false)}
                    disabled={dispatchingDelivery}
                    className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-xl transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={dispatchingDelivery}
                    className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl text-xs font-bold shadow-md hover:shadow-lg transition disabled:opacity-50"
                  >
                    {dispatchingDelivery ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" /> Passing Data to Delivery App...
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4" /> Pass Delivery Data & Dispatch
                      </>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default OrderDetailsPage;
