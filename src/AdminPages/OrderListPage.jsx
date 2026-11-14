import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  Package,
  Search,
  CheckCircle,
  Clock,
  XCircle,
  Truck,
  ChevronDown,
  RefreshCcw,
  Plus,
  Loader2
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../api/adminApi';
import CreateOrder from '../components/CreateOrder';

const statusConfig = {
  Pending: { className: 'bg-yellow-100 text-yellow-700', icon: Clock },
  Shipped: { className: 'bg-blue-100 text-blue-700', icon: Truck },
  Confirmed: { className: 'bg-cyan-100 text-cyan-700', icon: CheckCircle },
  Processing: { className: 'bg-purple-100 text-purple-700', icon: Loader2 },
  Delivered: { className: 'bg-green-100 text-green-700', icon: CheckCircle },
  Cancelled: { className: 'bg-red-100 text-red-700', icon: XCircle },
};

// StatCard Component
const StatCard = ({ title, value, isActive }) => (
  <div
    className={`w-full p-4 rounded-xl shadow-sm flex flex-col items-center transition-all duration-300 transform
      ${isActive ? 'ring-2 ring-emerald-500' : ''}
      ${statColorMap[title] || 'bg-white text-gray-700'}`}
  >
    <p className='text-sm font-medium'>{title}</p>
    <h2 className='text-2xl font-bold mt-1'>{value}</h2>
  </div>
);

const statColorMap = {
  All: 'bg-white text-gray-700 hover:bg-gray-50',
  Pending: 'bg-white text-yellow-700 hover:bg-yellow-50',
  Confirmed: 'bg-white text-cyan-700 hover:bg-cyan-50',
  Processing: 'bg-white text-purple-700 hover:bg-purple-50',
  Shipped: 'bg-white text-blue-700 hover:bg-blue-50',
  Delivered: 'bg-white text-green-700 hover:bg-green-50',
  Cancelled: 'bg-white text-red-700 hover:bg-red-50',
};

function OrderListPage() {
  const [orders, setOrders] = useState([]);
  const [statusOptions, setStatusOptions] = useState(['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled']);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [showCreateOrder, setShowCreateOrder] = useState(false);
  const [userMap, setUserMap] = useState({});
  const navigate = useNavigate();

  const total = orders.length;
  const pendingCount = orders.filter(o => o.orderStatus === 'Pending').length;
  const confirmedCount = orders.filter(o => o.orderStatus === 'Confirmed').length;
  const processingCount = orders.filter(o => o.orderStatus === 'Processing').length;
  const shippedCount = orders.filter(o => o.orderStatus === 'Shipped').length;
  const deliveredCount = orders.filter(o => o.orderStatus === 'Delivered').length;
  const cancelledCount = orders.filter(o => o.orderStatus === 'Cancelled').length;

  const stats = [
    { label: 'All', value: total },
    { label: 'Pending', value: pendingCount },
    { label: 'Confirmed', value: confirmedCount },
    { label: 'Processing', value: processingCount },
    { label: 'Shipped', value: shippedCount },
    { label: 'Delivered', value: deliveredCount },
    { label: 'Cancelled', value: cancelledCount }
  ];

  // Fetch order statuses from backend
  const fetchStatuses = async () => {
    try {
      const response = await adminApi.getOrderStatuses();
      if (response.data.success && response.data.statuses) {
        setStatusOptions(response.data.statuses);
      }
    } catch (error) {
      console.error('Error fetching statuses:', error);
    }
  };

  // Fetch orders from API
  const fetchOrders = async () => {
    try {
      setLoading(true);
      const response = await adminApi.getOrders(page, 50);
      if (response.data.success) {
        const fetchedOrders = response.data.orders || [];
        setOrders(fetchedOrders);
        setTotalPages(response.data.totalPages || 1);
      }
    } catch (error) {
      console.error('Error fetching orders:', error);
      toast.error('Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatuses();
    fetchOrders();
  }, [page]);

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

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      const normalizedStatus = newStatus || '';
      
      if (!normalizedStatus) {
        toast.error('Invalid status');
        return;
      }

      if (normalizedStatus === 'Delivered') {
        navigate(`/order/${orderId}`);
        return;
      }

      setUpdatingOrderId(orderId);

      const response = await adminApi.updateOrderStatus(orderId, { orderStatus: normalizedStatus });
      
      if (response.data.success) {
        const updatedOrders = orders.map(order => 
          order.orderId === orderId 
            ? { ...order, orderStatus: normalizedStatus }
            : order
        );
        setOrders(updatedOrders);
        toast.success('Order status updated successfully');
      } else {
        toast.error(response.data.message || 'Failed to update status');
      }
    } catch (error) {
      console.error('Error updating status:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to update status';
      toast.error(errorMessage);
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleRefresh = () => {
    fetchOrders();
    setSearch('');
    setFilterStatus('All');
  };

  const handleOrderCreated = (newOrder) => {
    fetchOrders();
    setShowCreateOrder(false);
  };

  const getCustomerName = (order) => {
    const userIdValue = typeof order?.userId === 'string' ? order.userId : order?.userId?._id;
    const userFromMap = userIdValue ? userMap[userIdValue] : null;
    const user = userFromMap || order?.userId || order?.user || {};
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

  // Combined filtering
  const filteredOrders = orders.filter(order => {
    const orderData = {
      id: order.orderId,
      customer: getCustomerName(order),
      email: order.userId?.email || order.email || '',
      status: order.orderStatus,
    };

    const matchesSearch =
      orderData.id?.toLowerCase().includes(search.toLowerCase()) ||
      orderData.customer?.toLowerCase().includes(search.toLowerCase()) ||
      orderData.email?.toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      filterStatus === 'All' || orderData.status?.toUpperCase() === filterStatus?.toUpperCase();

    return matchesSearch && matchesStatus;
  });

  return (
    <section className='mx-auto mt-6 px-4'>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className='mb-6 rounded-2xl bg-gradient-to-r from-emerald-600 to-emerald-500 p-6 text-white shadow-lg'
      >
        <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4'>
          <div className='flex flex-col'>
            <div className='flex items-center gap-3'>
              <Package className='h-8 w-8' />
              <h1 className='text-2xl font-semibold'>Orders</h1>
            </div>
            <p className='text-white/80 text-sm mt-1'>Manage and track all customer orders</p>
          </div>

          {/* Search */}
          <form onSubmit={(e) => e.preventDefault()} className='relative w-full sm:w-72'>
            <Search className='absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400' />
            <input
              type='text'
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder='Search order...'
              className='w-full rounded-lg bg-white/90 pl-9 pr-20 py-2 text-sm sm:text-base text-gray-800 focus:outline-none focus:ring-2 focus:ring-white'
            />
            {search && (
              <button
                type='button'
                onClick={() => setSearch('')}
                className='absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-sm'
              >
                clear
              </button>
            )}
          </form>

          <div className='flex justify-between items-center gap-3'>
            <button
              onClick={() => setShowCreateOrder(true)}
              className='flex items-center gap-2 bg-white hover:bg-gray-100 text-emerald-600 px-4 py-2 rounded-lg transition shadow-sm'
            >
              <Plus size={18} /> New Order
            </button>
            <button
              onClick={handleRefresh}
              className='flex items-center gap-2 bg-white/20 hover:bg-white/30 text-white px-3 py-2 rounded-lg transition'
            >
              <RefreshCcw size={16} /> <span className='text-sm'>Refresh</span>
            </button>
          </div>
        </div>
      </motion.div>

      {/* Stats + Filters */}
      <div className='grid grid-cols-2 md:grid-cols-8 gap-4 mb-6'>
        {stats.map(({ label, value }) => (
          <button
            key={label}
            onClick={() => setFilterStatus(label)}
            className={`rounded-xl transition transform hover:scale-[1.02] ${filterStatus === label ? 'ring-2 ring-emerald-500' : ''}`}
          >
            <StatCard
              title={label}
              value={value}
              isActive={filterStatus === label}
            />
          </button>
        ))}
        <div className='bg-white rounded-xl p-4 shadow-sm flex flex-col items-center'>
          <p className='text-sm text-gray-500'>Page</p>
          <p className='text-2xl font-bold text-gray-800'>{page}</p>
        </div>
      </div>

      {/* Desktop Table */}
      <div className='bg-white rounded-2xl shadow-lg overflow-hidden overflow-x-auto'>
        <table className='w-full text-sm'>
          <thead className='bg-gray-50 text-gray-600 border-b sticky top-0'>
            <tr>
              <th className='px-2 sm:px-3 md:px-4 lg:px-6 py-3 md:py-4 text-left font-semibold text-xs sm:text-sm'>Order ID</th>
              <th className='px-2 sm:px-3 md:px-4 lg:px-6 py-3 md:py-4 text-left font-semibold text-xs sm:text-sm'>Customer</th>
              <th className='px-2 sm:px-3 md:px-4 lg:px-6 py-3 md:py-4 text-left font-semibold text-xs sm:text-sm hidden lg:table-cell'>Email</th>
              <th className='px-2 sm:px-3 md:px-4 lg:px-6 py-3 md:py-4 text-left font-semibold text-xs sm:text-sm'>Date</th>
              <th className='px-2 sm:px-3 md:px-4 lg:px-6 py-3 md:py-4 text-left font-semibold text-xs sm:text-sm'>Amount</th>
              <th className='px-2 sm:px-3 md:px-4 lg:px-6 py-3 md:py-4 text-left font-semibold text-xs sm:text-sm'>Status</th>
            </tr>
          </thead>

          <tbody>
            {filteredOrders.map((order) => {
              const normalizedStatus = order.orderStatus || 'Pending';
              const StatusIcon = statusConfig[normalizedStatus]?.icon || Clock;
              const statusClass = statusConfig[normalizedStatus]?.className || 'bg-gray-100 text-gray-700';
              
              return (
                <tr
                  key={order._id}
                  onClick={() => navigate(`/order/${order.orderId}`)}
                  className='border-t hover:bg-emerald-50 active:bg-emerald-100 transition cursor-pointer'
                >
                  <td className='px-2 sm:px-3 md:px-4 lg:px-6 py-3 md:py-4 font-medium text-xs sm:text-sm truncate'>{order.orderId}</td>
                  <td className='px-2 sm:px-3 md:px-4 lg:px-6 py-3 md:py-4 text-xs sm:text-sm truncate'>{getCustomerName(order)}</td>
                  <td className='px-2 sm:px-3 md:px-4 lg:px-6 py-3 md:py-4 text-xs sm:text-sm hidden lg:table-cell truncate'>{order.userId?.email || '-'}</td>
                  <td className='px-2 sm:px-3 md:px-4 lg:px-6 py-3 md:py-4 text-xs sm:text-sm'>{new Date(order.createdAt).toLocaleDateString('en-US', {month: 'short', day: 'numeric'})}</td>
                  <td className='px-2 sm:px-3 md:px-4 lg:px-6 py-3 md:py-4 font-medium text-emerald-600 text-xs sm:text-sm'>৳{order.totalAmount?.toFixed(2) || '0.00'}</td>

                  {/* Status dropdown */}
                  <td className='px-2 sm:px-3 md:px-4 lg:px-6 py-3 md:py-4' onClick={(e) => e.stopPropagation()}>
                    <div className='relative inline-block w-full'>
                      {updatingOrderId === order.orderId && (
                        <Loader2 className='absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-emerald-600 z-10 pointer-events-none' />
                      )}
                      <select
                        value={normalizedStatus}
                        onChange={(e) =>
                          handleStatusChange(order.orderId, e.target.value)
                        }
                        disabled={updatingOrderId === order.orderId}
                        className={`appearance-none cursor-pointer px-2 sm:px-3 py-1.5 sm:py-2 pr-6 rounded-full text-xs sm:text-sm font-medium outline-none transition w-full disabled:opacity-60 ${statusClass}`}
                      >
                        {statusOptions.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className='absolute right-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 sm:h-4 sm:w-4 pointer-events-none text-gray-600' />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {filteredOrders.length === 0 && (
          <div className='text-center py-12'>
            <Package className='w-16 h-16 text-gray-300 mx-auto mb-4' />
            <p className='text-gray-500 text-lg'>No orders found</p>
          </div>
        )}
      </div>

      {/* Mobile & Tablet Cards */}
      <div className='hidden sm:block md:hidden space-y-4'>
        {filteredOrders.map((order) => {
          const normalizedStatus = order.orderStatus || 'Pending';
          const StatusIcon = statusConfig[normalizedStatus]?.icon || Clock;
          const statusClass = statusConfig[normalizedStatus]?.className || 'bg-gray-100 text-gray-700';
          return (
            <motion.div
              key={order._id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              onClick={() => navigate(`/order/${order.orderId}`)}
              className='bg-white rounded-lg sm:rounded-xl shadow p-3 sm:p-4 cursor-pointer hover:shadow-lg transition-all'
            >
              <div className='flex justify-between items-start gap-2 mb-3'>
                <div className='flex-1 min-w-0'>
                  <h3 className='text-sm sm:text-base font-semibold truncate'>{order.orderId}</h3>
                  <p className='text-xs sm:text-sm text-gray-500'>{getCustomerName(order)}</p>
                </div>
                <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap flex-shrink-0 ${statusClass}`}>
                  <StatusIcon className='h-3 w-3' />
                  {normalizedStatus}
                </span>
              </div>

              <div className='grid grid-cols-2 gap-2 mb-3 text-xs sm:text-sm'>
                <div>
                  <p className='text-gray-500'>Date</p>
                  <p className='font-medium text-gray-700'>{new Date(order.createdAt).toLocaleDateString()}</p>
                </div>
                <div className='text-right'>
                  <p className='text-gray-500'>Total</p>
                  <p className='font-semibold text-emerald-600'>৳{order.totalAmount?.toFixed(2) || '0.00'}</p>
                </div>
              </div>

              <div className='text-xs sm:text-sm text-gray-600 truncate mb-3'>
                📧 {order.userId?.email || '-'}
              </div>

              <motion.div onClick={(e) => e.stopPropagation()}>
                <div className='relative'>
                  {updatingOrderId === order.orderId && (
                    <Loader2 className='absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-emerald-600 z-10 pointer-events-none' />
                  )}
                  <select
                    value={normalizedStatus}
                    onChange={(e) =>
                      handleStatusChange(order.orderId, e.target.value)
                    }
                    disabled={updatingOrderId === order.orderId}
                    className={`w-full px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-medium outline-none cursor-pointer transition disabled:opacity-60 ${statusClass}`}
                  >
                    {statusOptions.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>
              </motion.div>
            </motion.div>
          );
        })}
      </div>

      {/* Create Order Modal */}
      <CreateOrder
        isOpen={showCreateOrder}
        onClose={() => setShowCreateOrder(false)}
        onOrderCreated={handleOrderCreated}
      />
    </section>
  );
}

export default OrderListPage;

