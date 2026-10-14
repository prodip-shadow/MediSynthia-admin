
import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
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
  Trash2
} from 'lucide-react';
import { adminApi, API_URL } from '../api/adminApi';
import toast from 'react-hot-toast';

const statusConfig = {
  Pending: { className: 'bg-yellow-100 text-yellow-700', icon: Clock },
  Shipped: { className: 'bg-blue-100 text-blue-700', icon: Package },
  Confirmed: { className: 'bg-cyan-100 text-cyan-700', icon: CheckCircle },
  Processing: { className: 'bg-purple-100 text-purple-700', icon: Loader2 },
  Delivered: { className: 'bg-green-100 text-green-700', icon: CheckCircle },
  Cancelled: { className: 'bg-red-100 text-red-700', icon: XCircle },
};

const statusOptions = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

function OrderDetailsPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [userMap, setUserMap] = useState({});

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        setLoading(true);
        const response = await adminApi.getOrderById(orderId);
        if (response.data.success) {
          setOrder(response.data.order);
        } else {
          toast.error('Order not found');
        }
      } catch (error) {
        console.error('Error fetching order:', error);
        toast.error('Failed to load order details');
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

          totalPages = res?.data?.totalPages || res?.data?.pagination?.totalPages || 1;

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
        console.error('Error loading users:', error);
      }
    };

    fetchUsersMap();
  }, []);

  const handleDeleteOrder = async () => {
    if (!window.confirm('Are you sure you want to delete this order? This action cannot be undone.')) {
      return;
    }

    try {
      setDeleting(true);
      const response = await adminApi.deleteOrder(order.orderId);

      if (response.data.success) {
        toast.success('Order deleted successfully');
        setTimeout(() => {
          navigate('/orders-list');
        }, 1000);
      } else {
        toast.error(response.data.message || 'Failed to delete order');
      }
    } catch (error) {
      console.error('Error deleting order:', error);
      toast.error(error.response?.data?.message || 'Failed to delete order');
    } finally {
      setDeleting(false);
    }
  };

  const handleStatusChange = async (newStatus) => {
    try {
      setUpdating(true);
      const response = await adminApi.updateOrderStatus(order.orderId, { orderStatus: newStatus });

      if (response.data.success) {
        setOrder({ ...order, orderStatus: newStatus });
        toast.success('Order status updated successfully');
      } else {
        toast.error(response.data.message || 'Failed to update status');
      }
    } catch (error) {
      console.error('Error updating status:', error);
      toast.error(error.response?.data?.message || 'Failed to update status');
    } finally {
      setUpdating(false);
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
          onClick={() => navigate('/orders-list')}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Orders
        </button>
      </div>
    );
  }

  const { userId, shippingAddress, items, totalAmount, orderStatus, paymentMethod, createdAt } = order;
  const statusInfo = statusConfig[orderStatus] || statusConfig.Pending;
  const StatusIcon = statusInfo.icon;
  const getCustomerName = () => {
    const userIdValue = typeof userId === 'string' ? userId : userId?._id;
    const userFromMap = userIdValue ? userMap[userIdValue] : null;
    const user = userFromMap || userId || order?.user || {};
    return (
      user.username ||
      user.name ||
      order?.customerName ||
      order?.userName ||
      order?.username ||
      order?.name ||
      'Customer'
    );
  };

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto">
      {/* Back Button */}
      <button
        onClick={() => navigate('/orders-list')}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4 md:mb-6 px-3 md:px-4 py-2 bg-gray-100 rounded-lg hover:bg-gray-200 transition text-sm md:text-base"
      >
        <ArrowLeft className="h-4 w-4 md:h-5 md:w-5" />
        <span className="hidden sm:inline">Back to Orders</span>
        <span className="sm:hidden">Back</span>
      </button>

      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-4 md:mb-6 rounded-xl md:rounded-2xl bg-gradient-to-r from-emerald-600 to-emerald-500 p-4 md:p-6 text-white shadow-lg"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-xl md:text-2xl sm:text-3xl font-semibold">Order Details</h1>
            <p className="mt-1 text-emerald-100 text-sm">{order.orderId}</p>
          </div>
          <div className="flex items-center gap-2 relative">
            <div className="relative inline-block w-full sm:w-auto">
              <select
                value={order.orderStatus}
                onChange={(e) => handleStatusChange(e.target.value)}
                disabled={updating}
                className={`appearance-none cursor-pointer px-3 py-2 pr-8 rounded-full text-sm font-medium outline-none transition
                  ${statusConfig[order.orderStatus]?.className || 'bg-gray-100 text-gray-700'}
                  ${updating ? 'opacity-50 cursor-not-allowed' : 'hover:shadow-lg'}`}
              >
                {statusOptions.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
              {updating && (
                <div className="absolute inset-0 flex items-center justify-center rounded-full">
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                </div>
              )}
            </div>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
        {/* Product Details */}
        <div className="lg:col-span-2 space-y-4 md:space-y-6">
          {/* Products Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white rounded-xl md:rounded-2xl shadow-md p-4 md:p-6"
          >
            <h2 className="text-lg md:text-xl font-semibold mb-3 md:mb-4 flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-emerald-600" />
              Products ({items?.length || 0})
            </h2>

            <div className="space-y-3 md:space-y-4">
              {items?.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-3 md:gap-4 p-3 md:p-4 bg-gray-50 rounded-lg md:rounded-xl hover:bg-gray-100 transition"
                >
                  <div className="w-14 h-14 md:w-16 md:h-20 bg-white rounded-lg overflow-hidden border border-gray-200 flex-shrink-0">
                    {item.image ? (
                      <img
                        src={item.image.startsWith('http') ? item.image : `${API_URL}${item.image}`}
                        alt={item.name}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.target.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" fill="%23f3f4f6"/><text x="50%" y="50%" text-anchor="middle" fill="%239ca3af" font-size="10" dy=".3em">Product</text></svg>';
                        }}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gray-100">
                        <Package className="w-6 h-6 md:w-8 md:h-8 text-gray-400" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-gray-800 text-sm md:text-base truncate">{item.name}</h3>
                    <p className="text-xs md:text-sm text-gray-500 mt-0.5 md:mt-1">Qty: {item.quantity} × ৳{item.price?.toFixed(2)}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-emerald-600 text-sm md:text-base">
                      ৳{(item.price * item.quantity)?.toFixed(2)}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Order Summary */}
            <div className="mt-4 md:mt-6 pt-4 md:pt-6 border-t border-gray-200">
              <div className="flex justify-end">
                <div className="w-full sm:w-56 md:w-64 space-y-2">
                  <div className="flex justify-between text-sm md:text-base text-gray-600">
                    <span>Subtotal</span>
                    <span>৳{(items?.reduce((sum, item) => sum + (item.price * item.quantity), 0) || 0).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm md:text-base text-gray-600">
                    <span>Delivery charge</span>
                    <span>৳{(order.deliveryCharge || 120).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-base md:text-xl text-gray-800 pt-2 border-t">
                    <span>Total</span>
                    <span className="text-emerald-600">৳{totalAmount?.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Shipping Address */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white rounded-xl md:rounded-2xl shadow-md p-4 md:p-6"
          >
            <h2 className="text-lg md:text-xl font-semibold mb-3 md:mb-4 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-emerald-600" />
              Shipping Address
            </h2>
            <div className="p-3 md:p-4 bg-emerald-50 rounded-lg md:rounded-xl border border-emerald-200">
              <p className="text-gray-800 font-medium text-sm md:text-base">{shippingAddress?.street}</p>
              <p className="text-gray-600 mt-1 text-sm md:text-base">
                {shippingAddress?.city}, {shippingAddress?.state} {shippingAddress?.zipCode}
              </p>
              <p className="text-gray-600 text-sm md:text-base">{shippingAddress?.country}</p>
            </div>
          </motion.div>
        </div>

        {/* User Details Sidebar */}
        <div className="space-y-4 md:space-y-6">
          {/* Customer Information */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white rounded-xl md:rounded-2xl shadow-md p-4 md:p-6"
          >
            <h2 className="text-lg md:text-xl font-semibold mb-3 md:mb-4 flex items-center gap-2">
              <User className="w-5 h-5 text-emerald-600" />
              Customer
            </h2>

            <div className="space-y-3">
              {/* User Link */}
              <div
                onClick={() => navigate(`/user/${userId?._id}`)}
                className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg cursor-pointer hover:bg-emerald-50 transition group"
              >
                <div className="w-8 h-8 md:w-10 md:h-10 bg-emerald-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <User className="w-4 h-4 md:w-5 md:h-5 text-emerald-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-800 text-sm md:text-base truncate">
                    {getCustomerName()}
                  </p>
                  <p className="text-xs md:text-sm text-gray-500 hidden sm:block">Click to view details</p>
                </div>
                <ChevronRight className="w-4 h-4 md:w-5 md:h-5 text-gray-400 group-hover:text-emerald-600 transition flex-shrink-0" />
              </div>

              <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                <Mail className="w-4 h-4 md:w-5 md:h-5 text-gray-400 mt-0.5 flex-shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs md:text-sm text-gray-500">Email</p>
                  <p className="font-medium text-gray-800 text-sm md:text-base truncate">{userId?.email || '-'}</p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                <Phone className="w-4 h-4 md:w-5 md:h-5 text-gray-400 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs md:text-sm text-gray-500">Phone</p>
                  <p className="font-medium text-gray-800 text-sm md:text-base">{userId?.phone || '-'}</p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                <Calendar className="w-4 h-4 md:w-5 md:h-5 text-gray-400 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs md:text-sm text-gray-500">Order Date</p>
                  <p className="font-medium text-gray-800 text-sm md:text-base">
                    {new Date(order.createdAt).toLocaleDateString("en-GB", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}

                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                <DollarSign className="w-4 h-4 md:w-5 md:h-5 text-gray-400 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs md:text-sm text-gray-500">Payment</p>
                  <p className="font-medium text-gray-800 text-sm md:text-base capitalize">
                    {paymentMethod?.replace(/_/g, ' ') || 'Cash on Delivery'}
                  </p>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-4 space-y-2 md:space-y-3">
              {/* View User Details Button */}
              <button
                onClick={() => navigate(`/user/${userId?._id}`)}
                className="w-full flex items-center justify-center gap-1.5 md:gap-2 px-3 md:px-4 py-2.5 md:py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg md:rounded-xl transition font-medium text-sm md:text-base"
              >
                <ExternalLink className="w-3.5 h-3.5 md:w-4 md:h-4" />
                User Details
              </button>

              {/* View User Orders Button */}
              <button
                onClick={() => navigate(`/user/${userId?._id}/orders`)}
                className="w-full flex items-center justify-center gap-1.5 md:gap-2 px-3 md:px-4 py-2.5 md:py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg md:rounded-xl transition font-medium text-sm md:text-base"
              >
                <ShoppingCart className="w-3.5 h-3.5 md:w-4 md:h-4" />
                User Orders
              </button>

              {/* Delete Order Button */}
              <button
                onClick={handleDeleteOrder}
                disabled={deleting}
                className="w-full flex items-center justify-center gap-1.5 md:gap-2 px-3 md:px-4 py-2.5 md:py-3 bg-red-600 hover:bg-red-700 text-white rounded-lg md:rounded-xl transition font-medium text-sm md:text-base disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {deleting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 md:w-4 md:h-4 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5 md:w-4 md:h-4" />
                    Delete Order
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

export default OrderDetailsPage;

