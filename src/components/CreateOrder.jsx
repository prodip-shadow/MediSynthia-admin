import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X, Plus, Trash2, Search, User,
  MapPin, Calendar,
  Package, ShoppingCart, Loader2, ChevronDown
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi, API_URL } from '../api/adminApi';

const paymentMethods = [
  { value: 'credit_card', label: 'Credit Card' },
  { value: 'debit_card', label: 'Debit Card' },
  { value: 'paypal', label: 'PayPal' },
  { value: 'cash_on_delivery', label: 'Cash on Delivery' },
];

const statusOptions = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

const Modal = ({ isOpen, onClose, title, children, size = "md" }) => {
  if (!isOpen) return null;

  const sizeClasses = {
    sm: "max-w-md",
    md: "max-w-2xl",
    lg: "max-w-4xl",
    xl: "max-w-6xl"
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
    {Icon && <Icon className="absolute left-3 top-3.5 w-5 h-5 text-gray-400 pointer-events-none" />}
    <input
      {...props}
      className={`w-full px-4 py-3 bg-gray-50 border-2 rounded-xl appearance-none
        focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent
        transition-all duration-200 ${Icon ? 'pl-10' : ''} ${error ? 'border-red-300 bg-red-50' : 'border-gray-200 hover:border-emerald-300'}
        disabled:bg-gray-100 disabled:cursor-not-allowed`}
    />
  </div>
);

const Select = ({ value, onChange, options, placeholder, className = "", error, disabled }) => (
  <div className={`relative ${className}`}>
    <select
      value={value}
      onChange={onChange}
      disabled={disabled}
      className={`w-full px-4 py-3 bg-gray-50 border-2 rounded-xl appearance-none
        ${disabled ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}
        ${error ? "border-red-300 bg-red-50" : "border-gray-200 hover:border-emerald-300"}
        focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent
        transition-all duration-200`}
    >
      <option value="">{placeholder}</option>
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
  </div>
);

const ProductSearchResult = ({ product, onAdd }) => {
  const discountedPrice = product.productPrice * (1 - (product.discountPercentage || 0) / 100);

  return (
    <div className="flex items-center gap-3 p-3 bg-white border border-gray-100 rounded-lg hover:bg-gray-50 transition">
      {product.productImgUrl ? (
        <img
          src={`${API_URL}${product.productImgUrl}`}
          alt={product.productName}
          className="w-12 h-12 object-cover rounded-lg"
        />
      ) : (
        <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center">
          <Package className="w-6 h-6 text-gray-400" />
        </div>
      )}
      <div className="flex-1 min-w-0">
        <p className="font-medium text-gray-800 truncate">{product.productName}</p>
        <p className="text-sm text-gray-500">{product.productGeneric}</p>
        <p className="text-sm font-medium text-emerald-600">
          ৳{discountedPrice.toFixed(2)}
          {product.discountPercentage > 0 && (
            <span className="text-gray-400 line-through ml-2 text-xs">
              ৳{product.productPrice.toFixed(2)}
            </span>
          )}
        </p>
      </div>
      <button
        type="button"
        onClick={() => onAdd(product)}
        className="px-3 py-1.5 bg-emerald-600 text-white text-sm rounded-lg hover:bg-emerald-700 transition flex items-center gap-1"
      >
        <Plus className="w-4 h-4" />
        Add
      </button>
    </div>
  );
};

const CartItem = ({ item, onRemove, onUpdateQuantity }) => {
  const discountedPrice = item.price * (1 - (item.discountPercentage || 0) / 100);

  const handleQuantityChange = (e) => {
    const value = parseInt(e.target.value) || 1;
    if (value >= 1) {
      onUpdateQuantity(item.productId, value);
    }
  };

  return (
    <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
      {item.image ? (
        <img
          src={`${API_URL}${item.image}`}
          alt={item.name}
          className="w-14 h-14 object-cover rounded-lg"
        />
      ) : (
        <div className="w-14 h-14 bg-gray-200 rounded-lg flex items-center justify-center">
          <Package className="w-7 h-7 text-gray-400" />
        </div>
      )}
      <div className="flex-1 min-w-0">
        <p className="font-medium text-gray-800 truncate">{item.name}</p>
        <p className="text-sm text-gray-500">
          ৳{discountedPrice.toFixed(2)} x {item.quantity}
        </p>
        {item.discountPercentage > 0 && (
          <span className="text-xs text-emerald-600">
            {item.discountPercentage}% off
          </span>
        )}
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onUpdateQuantity(item.productId, Math.max(1, item.quantity - 1))}
          className="w-8 h-8 flex items-center justify-center bg-white border border-gray-200 rounded-lg hover:bg-gray-100 transition"
        >
          -
        </button>
        <input
          type="number"
          min="1"
          value={item.quantity}
          onChange={handleQuantityChange}
          style={{ width: `${String(item.quantity).length + 2}ch` }}
          className="text-center min-w-12 font-medium px-2 py-1 border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />

        <button
          type="button"
          onClick={() => onUpdateQuantity(item.productId, item.quantity + 1)}
          className="w-8 h-8 flex items-center justify-center bg-white border border-gray-200 rounded-lg hover:bg-gray-100 transition"
        >
          +
        </button>
      </div>
      <div className="text-right">
        <p className="font-semibold text-emerald-600">
          ৳{(discountedPrice * item.quantity).toFixed(2)}
        </p>
        <button
          type="button"
          onClick={() => onRemove(item.productId)}
          className="text-red-500 hover:text-red-700 p-1"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

const UserSearchResult = ({ user, onSelect, isSelected }) => (
  <div
    onClick={() => onSelect(user)}
    className={`p-3 border rounded-lg cursor-pointer transition ${isSelected
      ? 'border-emerald-500 bg-emerald-50'
      : 'border-gray-200 hover:border-emerald-300 hover:bg-gray-50'
      }`}
  >
    <div className="flex items-center gap-3">
      <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center">
        <User className="w-5 h-5 text-emerald-600" />
      </div>
      <div>
        <p className="font-medium text-gray-800">{user.username}</p>
        <p className="text-sm text-gray-500">{user.email}</p>
      </div>
    </div>
  </div>
);

const CreateOrder = ({ isOpen, onClose, user = null, onOrderCreated }) => {
  const [loading, setLoading] = useState(false);
  const [products, setProducts] = useState([]);
  const [users, setUsers] = useState([]);
  const [statuses, setStatuses] = useState(statusOptions);
  const [selectedUser, setSelectedUser] = useState(null);
  const [cartItems, setCartItems] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [showProductDropdown, setShowProductDropdown] = useState(false);
  const [errors, setErrors] = useState({});
  const [isUserPreFilled, setIsUserPreFilled] = useState(false);

  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    paymentMethod: 'cash_on_delivery',
    orderStatus: 'Pending',
    street: '',
    city: '',
    state: '',
    zipCode: '',
    country: '',
  });

  useEffect(() => {
    if (isOpen) {
      if (user) {
        setSelectedUser(user);
        setUserSearchQuery(user.username);
        setShowUserDropdown(false);
        setIsUserPreFilled(true);
        const addr = user.address || {};
        const deliveryAddr = user.deliveryAddress || {};
        setFormData(prev => ({
          ...prev,
          street: deliveryAddr.street || addr.street || '',
          city: deliveryAddr.city || addr.city || '',
          state: deliveryAddr.state || addr.state || '',
          zipCode: deliveryAddr.postalCode || addr.postalCode || '',
          country: deliveryAddr.country || addr.country || '',
        }));
      } else {
        setSelectedUser(null);
        setUserSearchQuery('');
        setIsUserPreFilled(false);
        setFormData(prev => ({
          ...prev,
          street: '',
          city: '',
          state: '',
          zipCode: '',
          country: '',
        }));
      }
    }
  }, [isOpen, user]);

  useEffect(() => {
    const fetchStatuses = async () => {
      try {
        const statusRes = await adminApi.getOrderStatuses();
        if (statusRes.data.success && statusRes.data.statuses) {
          setStatuses(statusRes.data.statuses);
        }
      } catch (e) {
        // Using default statuses
      }
    };
    if (isOpen) {
      fetchStatuses();
    }
  }, [isOpen]);

  useEffect(() => {
    const searchProducts = async () => {
      if (searchQuery.length < 2) {
        setProducts([]);
        setShowProductDropdown(false);
        return;
      }
      try {
        const res = await adminApi.searchProducts(searchQuery);
        if (res.data.success) {
          const productList = res.data.products || [];
          setProducts(productList);
          if (productList.length > 0) {
            setShowProductDropdown(true);
          } else {
            setShowProductDropdown(false);
          }
        } else {
          setProducts([]);
          setShowProductDropdown(false);
        }
      } catch (error) {
        // Suppress 404 errors as they're expected when no products match
        setProducts([]);
        setShowProductDropdown(false);
      }
    };
    const debounce = setTimeout(searchProducts, 300);
    return () => clearTimeout(debounce);
  }, [searchQuery]);

  useEffect(() => {
    const searchUsers = async () => {
      if (userSearchQuery.length < 2) {
        setUsers([]);
        setShowUserDropdown(false);
        return;
      }
      try {
        const res = await adminApi.searchUsers(userSearchQuery);
        if (res.data.success) {
          const userList = res.data.results || res.data.users || res.data.data || [];
          setUsers(userList);
          if (userList.length > 0) {
            setShowUserDropdown(true);
          }
        } else {
          setUsers([]);
        }
      } catch (error) {
        setUsers([]);
      }
    };
    const debounce = setTimeout(searchUsers, 100);
    return () => clearTimeout(debounce);
  }, [userSearchQuery]);

  const handleAddProduct = (product) => {
    const existingIndex = cartItems.findIndex(item => item.productId === product._id);
    if (existingIndex >= 0) {
      const updated = [...cartItems];
      updated[existingIndex].quantity += 1;
      setCartItems(updated);
      toast.success(`${product.productName} quantity increased`);
    } else {
      const discountedPrice = product.productPrice * (1 - (product.discountPercentage || 0) / 100);
      setCartItems([...cartItems, {
        productId: product._id,
        name: product.productName,
        image: product.productImgUrl,
        price: product.productPrice,
        discountPercentage: product.discountPercentage || 0,
        effectivePrice: discountedPrice,
        quantity: 1,
      }]);
      toast.success(`${product.productName} added to order`);
      setSearchQuery('');
      setShowProductDropdown(false);
    }
  };

  const handleRemoveProduct = (productId) => {
    setCartItems(cartItems.filter(item => item.productId !== productId));
  };

  const handleUpdateQuantity = (productId, quantity) => {
    setCartItems(cartItems.map(item =>
      item.productId === productId ? { ...item, quantity } : item
    ));
  };

  const handleUserSelect = (user) => {
    setSelectedUser(user);
    setUserSearchQuery(user.username);
    setShowUserDropdown(false);
    setIsUserPreFilled(false);
    const addr = user.address || {};
    const deliveryAddr = user.deliveryAddress || {};
    setFormData(prev => ({
      ...prev,
      street: deliveryAddr.street || addr.street || '',
      city: deliveryAddr.city || addr.city || '',
      state: deliveryAddr.state || addr.state || '',
      zipCode: deliveryAddr.postalCode || addr.postalCode || '',
      country: deliveryAddr.country || addr.country || '',
    }));
  };

  const calculateTotal = () => {
    return cartItems.reduce((sum, item) => {
      const discountedPrice = item.price * (1 - (item.discountPercentage || 0) / 100);
      return sum + (discountedPrice * item.quantity);
    }, 0);
  };

  const calculateTotalDiscount = () => {
    return cartItems.reduce((sum, item) => {
      return sum + ((item.price - item.effectivePrice) * item.quantity);
    }, 0);
  };

  const validateForm = () => {
    const newErrors = {};
    if (!selectedUser) {
      newErrors.user = 'Please select a customer';
    }
    if (cartItems.length === 0) {
      newErrors.cart = 'Please add at least one product';
    }
    if (!formData.street.trim()) {
      newErrors.street = 'Street address is required';
    }
    if (!formData.city.trim()) {
      newErrors.city = 'City is required';
    }
    if (!formData.state.trim()) {
      newErrors.state = 'State is required';
    }
    if (!formData.zipCode.trim()) {
      newErrors.zipCode = 'ZIP code is required';
    }
    if (!formData.country.trim()) {
      newErrors.country = 'Country is required';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) {
      toast.error('Please fill in all required fields');
      return;
    }
    setLoading(true);
    try {
      const orderData = {
        userId: selectedUser._id,
        customerName: selectedUser.name || selectedUser.username || selectedUser.email || '',
        customerEmail: selectedUser.email || '',
        items: cartItems.map(item => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
        shippingAddress: {
          street: formData.street,
          city: formData.city,
          state: formData.state,
          zipCode: formData.zipCode,
          country: formData.country,
        },
        paymentMethod: formData.paymentMethod,
      };
      const response = await adminApi.createOrderForCustomer(orderData);
      if (response.data.success) {
        toast.success('Order created successfully!');
        if (onOrderCreated) {
          onOrderCreated(response.data.order);
        }
        handleClose();
      } else {
        toast.error(response.data.message || 'Failed to create order');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.response?.data?.error || 'Failed to create order');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setSelectedUser(null);
    setCartItems([]);
    setSearchQuery('');
    setUserSearchQuery('');
    setIsUserPreFilled(false);
    setFormData({
      date: new Date().toISOString().split('T')[0],
      paymentMethod: 'cash_on_delivery',
      orderStatus: 'Pending',
      street: '',
      city: '',
      state: '',
      zipCode: '',
      country: '',
    });
    setErrors({});
    setShowUserDropdown(false);
    setShowProductDropdown(false);
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Create New Order" size="xl">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="relative">
          <FormField label="Customer" required error={errors.user}>
            <div className="relative">
              <User className="absolute left-3 top-3.5 w-5 h-5 text-gray-400 pointer-events-none" />
              <input
                type="text"
                value={userSearchQuery}
                onChange={(e) => {
                  setUserSearchQuery(e.target.value);
                  setSelectedUser(null);
                }}
                onKeyUp={(e) => {
                  const value = e.target.value;
                  if (value.length >= 2) {
                    setShowUserDropdown(true);
                  } else {
                    setShowUserDropdown(false);
                  }
                }}
                onFocus={() => {
                  if (userSearchQuery.length >= 2 && users.length > 0) {
                    setShowUserDropdown(true);
                  }
                }}
                onBlur={() => {
                  setTimeout(() => setShowUserDropdown(false), 200);
                }}
                onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
                placeholder={isUserPreFilled ? "Customer from user details" : "Search customer by name or email"}
                disabled={isUserPreFilled}
                className={`w-full pl-10 pr-4 py-3 bg-gray-50 border-2 rounded-xl appearance-none
                  focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent
                  transition-all duration-200 ${isUserPreFilled ? 'opacity-60 cursor-not-allowed bg-gray-100' : ''}
                  ${errors.user ? 'border-red-300 bg-red-50' : 'border-gray-200 hover:border-emerald-300'}`}
              />
            </div>
            {selectedUser && (
              <div className="mt-2 p-3 bg-emerald-50 rounded-lg border border-emerald-200">
                <p className="text-sm text-emerald-800">
                  <span className="font-medium">Selected:</span> {selectedUser.username} ({selectedUser.email})
                </p>
                {isUserPreFilled && (
                  <p className="text-xs text-emerald-600 mt-1">
                    Customer from user details page
                  </p>
                )}
              </div>
            )}
          </FormField>
          <AnimatePresence>
            {showUserDropdown && users.length > 0 && !isUserPreFilled && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="absolute z-10 w-full mt-2 bg-white border border-gray-200 rounded-xl shadow-lg max-h-60 overflow-y-auto"
              >
                {users.map(userItem => (
                  <UserSearchResult
                    key={userItem._id}
                    user={userItem}
                    onSelect={handleUserSelect}
                    isSelected={selectedUser?._id === userItem._id}
                  />
                ))}
              </motion.div>
            )}
            {showUserDropdown && userSearchQuery.length >= 2 && users.length === 0 && !isUserPreFilled && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="absolute z-10 w-full mt-2 bg-white border border-gray-200 rounded-xl shadow-lg p-4"
              >
                <p className="text-center text-gray-500">No customers found matching "{userSearchQuery}"</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="relative">
          <FormField label="Add Products">
            <div className="relative">
              <Search className="absolute left-3 top-3.5 w-5 h-5 text-gray-400 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => products.length > 0 && setShowProductDropdown(true)}
                onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
                placeholder="Search products by name or generic..."
                className="w-full pl-10 pr-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              />
            </div>
          </FormField>
          <AnimatePresence>
            {showProductDropdown && products.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="absolute z-10 w-full mt-2 bg-white border border-gray-200 rounded-xl shadow-lg max-h-72 overflow-y-auto"
              >
                {products.map(product => (
                  <div key={product._id} className="p-2">
                    <ProductSearchResult product={product} onAdd={handleAddProduct} />
                  </div>
                ))}
              </motion.div>
            )}
            {showProductDropdown && searchQuery.length >= 2 && products.length === 0 && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="absolute z-10 w-full mt-2 bg-white border border-gray-200 rounded-xl shadow-lg p-4"
              >
                <p className="text-center text-gray-500">No products found matching "{searchQuery}"</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {cartItems.length > 0 && (
          <div className="bg-gray-50 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-medium text-gray-800 flex items-center gap-2">
                <ShoppingCart className="w-5 h-5" /> Order Items ({cartItems.length})
              </h4>
              {errors.cart && <p className="text-sm text-red-500">{errors.cart}</p>}
            </div>
            <div className="space-y-3 max-h-64 overflow-y-auto">
              {cartItems.map(item => (
                <CartItem
                  key={item.productId}
                  item={item}
                  onRemove={handleRemoveProduct}
                  onUpdateQuantity={handleUpdateQuantity}
                />
              ))}
            </div>
            <div className="mt-4 pt-4 border-t border-gray-200">
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Subtotal</span>
                <span className="font-medium">৳{calculateTotal().toFixed(2)}</span>
              </div>
              {calculateTotalDiscount() > 0 && (
                <div className="flex justify-between items-center mt-2 text-emerald-600">
                  <span>Total Savings</span>
                  <span>-৳{calculateTotalDiscount().toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between items-center mt-3 pt-3 border-t border-gray-200">
                <span className="text-lg font-semibold">Total</span>
                <span className="text-lg font-bold text-emerald-600">
                  ${calculateTotal().toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField label="Order Date" required>
            <Input
              type="date"
              icon={Calendar}
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
            />
          </FormField>
          <FormField label="Payment Method" required>
            <Select
              value={formData.paymentMethod}
              onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
              options={paymentMethods}
              placeholder="Select payment method"
            />
          </FormField>
          <FormField label="Order Status">
            <Select
              value={formData.orderStatus}
              onChange={(e) => setFormData({ ...formData, orderStatus: e.target.value })}
              options={statuses.map(s => ({ value: s, label: s.charAt(0).toUpperCase() + s.slice(1) }))}
              placeholder="Select status"
            />
          </FormField>
        </div>

        <div>
          <h4 className="font-medium text-gray-800 mb-3 flex items-center gap-2">
            <MapPin className="w-5 h-5" /> Shipping Address
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <FormField label="Street Address" required error={errors.street}>
                <Input
                  type="text"
                  icon={MapPin}
                  value={formData.street}
                  onChange={(e) => setFormData({ ...formData, street: e.target.value })}
                  placeholder="Enter street address"
                  error={errors.street}
                />
              </FormField>
            </div>
            <FormField label="City" required error={errors.city}>
              <Input
                type="text"
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                placeholder="City"
                error={errors.city}
              />
            </FormField>
            <FormField label="State" required error={errors.state}>
              <Input
                type="text"
                value={formData.state}
                onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                placeholder="State"
                error={errors.state}
              />
            </FormField>
            <FormField label="ZIP Code" required error={errors.zipCode}>
              <Input
                type="text"
                value={formData.zipCode}
                onChange={(e) => setFormData({ ...formData, zipCode: e.target.value })}
                placeholder="ZIP Code"
                error={errors.zipCode}
              />
            </FormField>
            <FormField label="Country" required error={errors.country}>
              <Input
                type="text"
                value={formData.country}
                onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                placeholder="Country"
                error={errors.country}
              />
            </FormField>
          </div>
        </div>

        <div className="flex gap-3 pt-4 border-t">

          <button
            type="button"
            onClick={handleClose}
            className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-xl hover:bg-gray-300 transition font-medium"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading || cartItems.length === 0}
            className="flex-1 bg-emerald-600 text-white py-3 rounded-xl hover:bg-emerald-700 transition font-medium flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Creating Order...
              </>
            ) : (
              <>
                <Package className="w-5 h-5" />
                Create Order (৳{calculateTotal().toFixed(2)})
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default CreateOrder;
