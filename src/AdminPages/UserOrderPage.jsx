import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { adminApi, API_URL } from '../api/adminApi';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import { 
  ArrowLeft, Package, ShoppingCart, Calendar, MapPin,
  CheckCircle, Clock, XCircle, Truck, Eye, DollarSign
} from 'lucide-react';

const UserOrderPage = () => {
  const { userId } = useParams();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        
        // Load user info
        try {
          const userRes = await adminApi.getUsers(1, 100);
          const users = userRes?.data?.data || [];
          const foundUser = users.find(u => u._id === userId);
          if (foundUser) {
            setUser(foundUser);
          }
        } catch (userErr) {
          console.error('Error loading user:', userErr);
        }

        // Load orders
        const ordersRes = await adminApi.getOrdersByUserId(userId);
        setOrders(ordersRes?.data?.orders || []);
      } catch (err) {
        console.error('Error loading orders:', err?.response || err);
        toast.error('Failed to load orders');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [userId]);

  const getStatusIcon = (status) => {
    switch (status) {
      case 'delivered':
        return <CheckCircle className="w-5 h-5 text-emerald-500" />;
      case 'shipped':
        return <Truck className="w-5 h-5 text-blue-500" />;
      case 'confirmed':
      case 'processing':
        return <Clock className="w-5 h-5 text-amber-500" />;
      case 'cancelled':
        return <XCircle className="w-5 h-5 text-red-500" />;
      default:
        return <Package className="w-5 h-5 text-gray-500" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'delivered':
        return 'bg-emerald-100 text-emerald-700';
      case 'shipped':
        return 'bg-blue-100 text-blue-700';
      case 'confirmed':
      case 'processing':
        return 'bg-amber-100 text-amber-700';
      case 'cancelled':
        return 'bg-red-100 text-red-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-gray-600 font-medium">Loading orders...</p>
        </div>
      </div>
    );
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="max-w-6xl mx-auto mt-8 mb-12 px-4"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={() => navigate(`/user/${userId}`)}
          className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition font-medium"
        >
          <ArrowLeft className="w-4 h-4" /> Back to User Details
        </button>
      </div>

      {/* User Info */}
      {user && (
        <div className="bg-emerald-50 rounded-xl p-4 mb-6 border border-emerald-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-600 rounded-full flex items-center justify-center text-white font-bold">
              {user.username?.charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 className="font-semibold text-gray-800">{user.username}</h2>
              <p className="text-sm text-gray-600">{user.email}</p>
            </div>
          </div>
        </div>
      )}

      {/* Page Title */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">User Orders</h1>
        <p className="text-gray-600">
          {orders.length} order{orders.length !== 1 ? 's' : ''} found
        </p>
      </div>

      {/* Orders List */}
      {orders.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-12 text-center">
          <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-700 mb-2">No Orders Found</h3>
          <p className="text-gray-500">This user hasn't placed any orders yet.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <motion.div
              key={order._id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden hover:shadow-xl hover:border-emerald-200 transition-all cursor-pointer"
              onClick={() => navigate(`/order/${order.orderId}`)}
            >
              {/* Order Header */}
              <div className="bg-gradient-to-r from-gray-50 to-gray-100 px-6 py-4 border-b border-gray-100">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      <ShoppingCart className="w-5 h-5 text-emerald-600" />
                      <span className="font-semibold text-gray-800">{order.orderId}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                      <Calendar className="w-4 h-4" />
                      {new Date(order.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(order.orderStatus)}`}>
                      {getStatusIcon(order.orderStatus)}
                      {order.orderStatus}
                    </span>
                    <span className="font-bold text-emerald-600 flex items-center gap-1">
                      <DollarSign className="w-4 h-4" />
                      {order.totalAmount?.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Order Items */}
              <div className="p-6">
                <div className="grid gap-3">
                  {order.items?.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-4 p-3 bg-gray-50 rounded-xl">
                      {item.productId?.productImgUrl && (
                        <img
                          src={item.productId.productImgUrl.startsWith('http') 
                            ? item.productId.productImgUrl 
                            : `${API_URL}${item.productId.productImgUrl}`}
                          alt={item.name}
                          className="w-16 h-16 object-cover rounded-lg"
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="%23ccc" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>';
                          }}
                        />
                      )}
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-800">{item.name}</h4>
                        <p className="text-sm text-gray-500">
                          Qty: {item.quantity} × ${item.price?.toFixed(2)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-gray-800">
                          ${(item.quantity * item.price)?.toFixed(2)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Shipping Address */}
                {order.shippingAddress && (
                  <div className="mt-4 p-4 bg-blue-50 rounded-xl border border-blue-100">
                    <h4 className="flex items-center gap-2 font-medium text-blue-800 mb-2">
                      <MapPin className="w-4 h-4" /> Shipping Address
                    </h4>
                    <p className="text-sm text-gray-700">
                      {order.shippingAddress.street}, {order.shippingAddress.city}, 
                      {order.shippingAddress.state} {order.shippingAddress.zipCode}
                    </p>
                  </div>
                )}

                {/* Tracking Info */}
                {order.trackingNumber && (
                  <div className="mt-4 flex items-center gap-2 text-sm">
                    <span className="text-gray-500">Tracking:</span>
                    <span className="font-mono bg-gray-100 px-2 py-1 rounded">
                      {order.trackingNumber}
                    </span>
                    {order.carrier && (
                      <span className="text-gray-500">via {order.carrier}</span>
                    )}
                  </div>
                )}

                {/* Delivery Date */}
                {order.deliveryDate && (
                  <div className="mt-4 flex items-center gap-2 text-sm">
                    <span className="text-gray-500">Expected Delivery:</span>
                    <span className="font-medium text-emerald-600">
                      {new Date(order.deliveryDate).toLocaleDateString()}
                    </span>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="bg-gray-50 px-6 py-3 border-t border-gray-100 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-500">
                    Payment: <span className="font-medium text-gray-700">{order.paymentMethod?.replace(/_/g, ' ')}</span>
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-sm ${
                    order.paymentStatus === 'completed' ? 'text-emerald-600' : 
                    order.paymentStatus === 'failed' ? 'text-red-600' : 'text-amber-600'
                  }`}>
                    {order.paymentStatus}
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/order/${order.orderId}`);
                    }}
                    className="flex items-center gap-2 ml-4 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition text-sm font-medium"
                  >
                    <Eye className="w-4 h-4" /> View Details
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </motion.section>
  );
};

export default UserOrderPage;

