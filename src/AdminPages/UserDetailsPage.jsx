
import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { adminApi } from '../api/adminApi';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import { motion } from 'framer-motion';
import {
  ArrowLeft, User, Mail, Phone, MapPin, Calendar,
  CheckCircle, XCircle, Shield, ShieldOff, Package,
  RefreshCcw, ShoppingCart, FileText, Home
} from 'lucide-react';
import CreateOrder from '../components/CreateOrder';

const UserDetailsPage = () => {
  const { userId } = useParams();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showCreateOrder, setShowCreateOrder] = useState(false);

  useEffect(() => {
    const loadUser = async () => {
      try {
        setLoading(true);
        // For now, we'll fetch all users and find the specific one
        // In production, you should add a getUserById endpoint to adminApi
        const res = await adminApi.getUsers(1, 100);
        const users = res?.data?.data || [];
        const foundUser = users.find(u => u._id === userId);

        if (foundUser) {
          setUser(foundUser);
        } else {
          toast.error('User not found');
        }
      } catch (err) {
        console.error('Failed to load user', err?.response || err);
        toast.error('Failed to load user details');
      } finally {
        setLoading(false);
      }
    };
    loadUser();
  }, [userId]);

  const handleOrderCreated = (newOrder) => {
    toast.success('Order created successfully!');
    setShowCreateOrder(false);
  };

  const handleCloseCreateOrder = () => {
    setShowCreateOrder(false);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-gray-600 font-medium">Loading user details...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex flex-col justify-center items-center min-h-[400px] gap-4">
        <User className="w-16 h-16 text-gray-300" />
        <p className="text-xl text-gray-500">User not found</p>
        <button
          onClick={() => navigate('/users-list')}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Users
        </button>
      </div>
    );
  }

  const { address, deliveryAddress } = user;

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="max-w-5xl mx-auto mt-8 mb-12 px-4"
    >
      {/* Header with Back Button */}
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={() => navigate('/users-list')}
          className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition font-medium"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Users
        </button>

        <div className="flex gap-2">
          <button
            onClick={async () => {
              // Toggle block/unblock
              const action = user.isBlocked ? 'unblock' : 'block';
              const result = await Swal.fire({
                title: `${user.isBlocked ? 'Unblock' : 'Block'} User?`,
                text: `Are you sure you want to ${action} ${user.username || user.email || 'this user'}?`,
                icon: 'warning',
                showCancelButton: true,
                confirmButtonColor: user.isBlocked ? '#10b981' : '#ef4444',
                cancelButtonColor: '#6b7280',
                confirmButtonText: `Yes, ${action}`,
                cancelButtonText: 'Cancel',
              });

              if (result.isConfirmed) {
                const apiCall = user.isBlocked ? adminApi.unblockUser(userId) : adminApi.blockUser(userId);
                apiCall.then(() => {
                  toast.success(`User ${action}ed successfully`);
                  setUser(prev => ({ ...prev, isBlocked: !prev.isBlocked }));
                }).catch(err => {
                  toast.error(err?.response?.data?.message || `Failed to ${action} user`);
                });
              }
            }}
            className={`flex items-center gap-2 px-4 py-2 text-white rounded-lg transition font-medium ${user.isBlocked
              ? 'bg-emerald-600 hover:bg-emerald-700'
              : 'bg-red-600 hover:bg-red-700'
              }`}
          >
            {user.isBlocked ? (
              <>
                <Shield className="w-4 h-4" /> Unblock User
              </>
            ) : (
              <>
                <ShieldOff className="w-4 h-4" /> Block User
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Content Card */}
      <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
        {/* User Header */}
        <div className="bg-gradient-to-r from-emerald-600 to-teal-600 p-6 text-white">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center">
              <User className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold">{user.username}</h1>
              <p className="text-white/80 mt-1 flex items-center gap-2">
                <Mail className="w-4 h-4" /> {user.email}
              </p>
            </div>
          </div>
          <div className="flex gap-3 mt-4">
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${user.isVerified
              ? 'bg-emerald-500 text-white'
              : 'bg-amber-500 text-white'
              }`}>
              {user.isVerified ? 'Verified' : 'Unverified'}
            </span>
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${user.isBlocked
              ? 'bg-red-500 text-white'
              : 'bg-emerald-500 text-white'
              }`}>
              {user.isBlocked ? 'Blocked' : 'Active'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-0">
          {/* Contact Information */}
          <div className="p-6 border-b lg:border-b-0 lg:border-r border-gray-100">
            <h3 className="flex items-center gap-2 font-semibold text-gray-800 mb-4">
              <Phone className="w-5 h-5 text-emerald-600" /> Contact Information
            </h3>

            <div className="space-y-4">
              <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-xl">
                <Mail className="w-5 h-5 text-gray-400 mt-0.5" />
                <div>
                  <p className="text-sm text-gray-500">Email</p>
                  <p className="font-medium text-gray-800">{user.email}</p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-xl">
                <Phone className="w-5 h-5 text-gray-400 mt-0.5" />
                <div>
                  <p className="text-sm text-gray-500">Phone</p>
                  <p className="font-medium text-gray-800">{user.phone || '—'}</p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-xl">
                <Calendar className="w-5 h-5 text-gray-400 mt-0.5" />
                <div>
                  <p className="text-sm text-gray-500">Registered On</p>
                  <p className="font-medium text-gray-800">
                    {new Date(user.createdAt).toLocaleDateString("en-GB", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}

                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-xl">
                <RefreshCcw className="w-5 h-5 text-gray-400 mt-0.5" />
                <div>
                  <p className="text-sm text-gray-500">Last Updated</p>
                  <p className="font-medium text-gray-800">
                    {new Date(user.createdAt).toLocaleDateString("en-GB", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}

                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Address Information */}
          <div className="p-6">
            <h3 className="flex items-center gap-2 font-semibold text-gray-800 mb-4">
              <Home className="w-5 h-5 text-emerald-600" /> Address Information
            </h3>

            <div className="space-y-6">
              {/* Home Address */}
              <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-100">
                <h4 className="flex items-center gap-2 font-medium text-emerald-800 mb-3">
                  <MapPin className="w-4 h-4" /> Home Address
                </h4>
                {address?.city || address?.street ? (
                  <div className="text-sm text-gray-700 space-y-1">
                    {address.street && <p>{address.street}</p>}
                    <p>
                      {address.city ? `${address.city}, ` : ''}
                      {address.state} {address.postalCode}
                    </p>
                    <p>{address.country}</p>
                  </div>
                ) : (
                  <p className="text-gray-500 text-sm">No home address provided</p>
                )}
              </div>

              {/* Delivery Address */}
              <div className="p-4 bg-blue-50 rounded-xl border border-blue-100">
                <h4 className="flex items-center gap-2 font-medium text-blue-800 mb-3">
                  <ShoppingCart className="w-4 h-4" /> Delivery Address
                </h4>
                {deliveryAddress?.city || deliveryAddress?.street ? (
                  <div className="text-sm text-gray-700 space-y-1">
                    {deliveryAddress.street && <p>{deliveryAddress.street}</p>}
                    <p>
                      {deliveryAddress.city ? `${deliveryAddress.city}, ` : ''}
                      {deliveryAddress.state} {deliveryAddress.postalCode}
                    </p>
                    <p>{deliveryAddress.country}</p>
                  </div>
                ) : (
                  <p className="text-gray-500 text-sm">Using primary address for delivery</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions Footer */}
        <div className="bg-gray-50 px-6 py-4 border-t border-gray-100">
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => navigate(`/user/${userId}/orders`)}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition font-medium"
            >
              <Package className="w-4 h-4" /> View Orders
            </button>
            <button
              onClick={() => navigate(`/user/${userId}/prescriptions`)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition font-medium"
            >
              <FileText className="w-4 h-4" /> View Prescriptions
            </button>
            <button
              onClick={() => setShowCreateOrder(true)}
              className="flex items-center gap-2 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg transition font-medium"
            >
              <ShoppingCart className="w-4 h-4" /> Create Order
            </button>
          </div>
        </div>
      </div>

      {/* Create Order Modal - passes user data directly from state */}
      <CreateOrder
        isOpen={showCreateOrder}
        onClose={handleCloseCreateOrder}
        user={user}
        onOrderCreated={handleOrderCreated}
      />
    </motion.section>
  );
};

export default UserDetailsPage;

