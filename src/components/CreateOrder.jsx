import React, { useState, useEffect } from "react";
import {
  Plus,
  Trash2,
  Search,
  User,
  MapPin,
  Calendar,
  Package,
  ShoppingCart,
  Loader2,
  ChevronDown,
} from "lucide-react";
import toast from "react-hot-toast";
import { adminApi, API_URL } from "../api/adminApi";
import { ModalShell } from "./AdminUI.jsx";

const paymentMethods = [
  { value: "credit_card", label: "Credit card" },
  { value: "debit_card", label: "Debit card" },
  { value: "paypal", label: "PayPal" },
  { value: "cash_on_delivery", label: "Cash on delivery" },
];

const statusOptions = [
  "Pending",
  "Confirmed",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
];

const FormField = ({ label, children, required = false, className = "", error }) => (
  <div className={className}>
    <label className="block text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6] mb-1.5">
      {label} {required && <span className="text-[#dc2626] dark:text-[#e5484d]">*</span>}
    </label>
    {children}
    {error && (
      <p className="text-[12px] text-[#dc2626] dark:text-[#e5484d] mt-1">{error}</p>
    )}
  </div>
);

const Input = ({ error, icon: Icon, className = "", ...props }) => (
  <div className="relative">
    {Icon && (
      <Icon
        className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#737373] dark:text-[#85858b] pointer-events-none"
        strokeWidth={1.5}
      />
    )}
    <input
      {...props}
      className={`w-full h-10 px-3 rounded-[8px] bg-[#fafafa] dark:bg-[#141415] border text-[13px] text-[#171717] dark:text-[#ededed] placeholder-[#737373] dark:placeholder-[#85858b] focus:outline-none focus:ring-2 focus:ring-[#059669] disabled:opacity-60 disabled:cursor-not-allowed ${
        Icon ? "pl-9" : ""
      } ${
        error
          ? "border-[#dc2626] dark:border-[#e5484d]"
          : "border-neutral-900/[0.08] dark:border-white/[0.08]"
      } ${className}`}
    />
  </div>
);

const Select = ({
  value,
  onChange,
  options,
  placeholder,
  className = "",
  error,
  disabled,
}) => (
  <div className={`relative ${className}`}>
    <select
      value={value}
      onChange={onChange}
      disabled={disabled}
      className={`w-full h-10 pl-3 pr-8 rounded-[8px] bg-[#fafafa] dark:bg-[#141415] border text-[13px] text-[#171717] dark:text-[#ededed] appearance-none focus:outline-none focus:ring-2 focus:ring-[#059669] ${
        disabled ? "opacity-60 cursor-not-allowed" : "cursor-pointer"
      } ${
        error
          ? "border-[#dc2626] dark:border-[#e5484d]"
          : "border-neutral-900/[0.08] dark:border-white/[0.08]"
      }`}
    >
      <option value="">{placeholder}</option>
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
    <ChevronDown
      className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#737373] dark:text-[#85858b] pointer-events-none"
      strokeWidth={1.5}
    />
  </div>
);

const ProductSearchResult = ({ product, onAdd }) => {
  const discountedPrice =
    product.productPrice * (1 - (product.discountPercentage || 0) / 100);

  return (
    <div className="flex items-center gap-3 p-2.5 rounded-[8px] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors duration-150">
      {product.productImgUrl ? (
        <img
          src={
            product.productImgUrl.startsWith("http")
              ? product.productImgUrl
              : `${API_URL}${product.productImgUrl}`
          }
          alt={product.productName}
          className="w-10 h-10 object-cover rounded-[8px] border border-neutral-900/[0.06] dark:border-white/[0.06]"
        />
      ) : (
        <div className="w-10 h-10 bg-[#f4f4f5] dark:bg-[#232325] rounded-[8px] flex items-center justify-center">
          <Package
            className="w-4 h-4 text-[#737373] dark:text-[#85858b]"
            strokeWidth={1.5}
          />
        </div>
      )}
      <div className="flex-1 min-w-0">
        <p className="text-[13px] font-medium text-[#171717] dark:text-[#ededed] truncate">
          {product.productName}
        </p>
        <p className="text-[12px] text-[#737373] dark:text-[#85858b] truncate">
          {product.productGeneric || "—"}
        </p>
      </div>
      <div className="text-right font-mono tabular-nums mr-2">
        <p className="text-[13px] font-medium text-[#059669] dark:text-[#10b981]">
          ৳{discountedPrice.toFixed(2)}
        </p>
        {product.discountPercentage > 0 && (
          <p className="text-[11px] text-[#737373] dark:text-[#85858b] line-through">
            ৳{product.productPrice.toFixed(2)}
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={() => onAdd(product)}
        className="h-8 px-3 rounded-[8px] bg-[#171717] dark:bg-[#ededed] text-white dark:text-[#141415] text-[12px] font-medium hover:opacity-90 flex items-center gap-1 transition-opacity duration-150"
      >
        <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
        <span>Add</span>
      </button>
    </div>
  );
};

const CartItem = ({ item, onRemove, onUpdateQuantity }) => {
  const discountedPrice =
    item.price * (1 - (item.discountPercentage || 0) / 100);

  const handleQuantityChange = (e) => {
    const value = parseInt(e.target.value, 10) || 1;
    if (value >= 1) {
      onUpdateQuantity(item.productId, value);
    }
  };

  return (
    <div className="flex items-center gap-3 p-3 rounded-[8px] bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08]">
      {item.image ? (
        <img
          src={
            item.image.startsWith("http") ? item.image : `${API_URL}${item.image}`
          }
          alt={item.name}
          className="w-11 h-11 object-cover rounded-[8px] border border-neutral-900/[0.06] dark:border-white/[0.06]"
        />
      ) : (
        <div className="w-11 h-11 bg-[#f4f4f5] dark:bg-[#232325] rounded-[8px] flex items-center justify-center">
          <Package
            className="w-4 h-4 text-[#737373] dark:text-[#85858b]"
            strokeWidth={1.5}
          />
        </div>
      )}
      <div className="flex-1 min-w-0">
        <p className="text-[13px] font-medium text-[#171717] dark:text-[#ededed] truncate">
          {item.name}
        </p>
        <p className="font-mono text-[12px] tabular-nums text-[#737373] dark:text-[#85858b]">
          ৳{discountedPrice.toFixed(2)} × {item.quantity}
          {item.discountPercentage > 0 && (
            <span className="ml-2 text-[#059669] dark:text-[#10b981]">
              -{item.discountPercentage}%
            </span>
          )}
        </p>
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() =>
            onUpdateQuantity(item.productId, Math.max(1, item.quantity - 1))
          }
          className="w-7 h-7 flex items-center justify-center rounded-[6px] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[#525252] dark:text-[#a1a1a6] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors duration-150"
        >
          -
        </button>
        <input
          type="number"
          min="1"
          value={item.quantity}
          onChange={handleQuantityChange}
          style={{ width: `${String(item.quantity).length + 2}ch` }}
          className="h-7 min-w-[44px] text-center font-mono text-[12px] tabular-nums px-1.5 border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[6px] bg-[#fafafa] dark:bg-[#141415] text-[#171717] dark:text-[#ededed] focus:outline-none focus:ring-2 focus:ring-[#059669]"
        />
        <button
          type="button"
          onClick={() => onUpdateQuantity(item.productId, item.quantity + 1)}
          className="w-7 h-7 flex items-center justify-center rounded-[6px] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[#525252] dark:text-[#a1a1a6] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors duration-150"
        >
          +
        </button>
      </div>
      <div className="text-right flex items-center gap-2">
        <p className="font-mono text-[13px] tabular-nums font-medium text-[#171717] dark:text-[#ededed]">
          ৳{(discountedPrice * item.quantity).toFixed(2)}
        </p>
        <button
          type="button"
          onClick={() => onRemove(item.productId)}
          className="w-7 h-7 rounded-[6px] flex items-center justify-center text-[#737373] dark:text-[#85858b] hover:text-[#dc2626] dark:hover:text-[#e5484d] hover:bg-neutral-900/[0.04] dark:hover:bg-white/[0.06] transition-colors duration-150"
          aria-label="Remove item"
        >
          <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
        </button>
      </div>
    </div>
  );
};

const UserSearchResult = ({ user, onSelect, isSelected }) => (
  <button
    type="button"
    onClick={() => onSelect(user)}
    className={`w-full text-left p-2.5 rounded-[8px] flex items-center gap-3 transition-colors duration-150 ${
      isSelected
        ? "bg-[#059669]/10 text-[#059669] dark:text-[#10b981]"
        : "hover:bg-[#f4f4f5] dark:hover:bg-[#232325]"
    }`}
  >
    <div className="w-8 h-8 rounded-full bg-neutral-900/[0.06] dark:bg-white/[0.06] flex items-center justify-center shrink-0">
      <User
        className="w-4 h-4 text-[#525252] dark:text-[#a1a1a6]"
        strokeWidth={1.5}
      />
    </div>
    <div className="min-w-0">
      <p className="text-[13px] font-medium text-[#171717] dark:text-[#ededed] truncate">
        {user.username}
      </p>
      <p className="text-[12px] text-[#737373] dark:text-[#85858b] truncate">
        {user.email}
      </p>
    </div>
  </button>
);

const CreateOrder = ({
  isOpen,
  onClose,
  user = null,
  onOrderCreated,
  onSuccess,
  onCancel,
}) => {
  const isModalMode = isOpen !== undefined;
  const active = isModalMode ? isOpen : true;

  const [loading, setLoading] = useState(false);
  const [products, setProducts] = useState([]);
  const [users, setUsers] = useState([]);
  const [statuses, setStatuses] = useState(statusOptions);
  const [selectedUser, setSelectedUser] = useState(null);
  const [cartItems, setCartItems] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [userSearchQuery, setUserSearchQuery] = useState("");
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [showProductDropdown, setShowProductDropdown] = useState(false);
  const [errors, setErrors] = useState({});
  const [isUserPreFilled, setIsUserPreFilled] = useState(false);

  const [formData, setFormData] = useState({
    date: new Date().toISOString().split("T")[0],
    paymentMethod: "cash_on_delivery",
    orderStatus: "Pending",
    street: "",
    city: "",
    state: "",
    zipCode: "",
    country: "",
  });

  useEffect(() => {
    if (!active) return;
    if (user) {
      setSelectedUser(user);
      setUserSearchQuery(user.username);
      setShowUserDropdown(false);
      setIsUserPreFilled(true);
      const addr = user.address || {};
      const deliveryAddr = user.deliveryAddress || {};
      setFormData((prev) => ({
        ...prev,
        street: deliveryAddr.street || addr.street || "",
        city: deliveryAddr.city || addr.city || "",
        state: deliveryAddr.state || addr.state || "",
        zipCode: deliveryAddr.postalCode || addr.postalCode || "",
        country: deliveryAddr.country || addr.country || "",
      }));
    } else {
      setSelectedUser(null);
      setUserSearchQuery("");
      setIsUserPreFilled(false);
      setFormData((prev) => ({
        ...prev,
        street: "",
        city: "",
        state: "",
        zipCode: "",
        country: "",
      }));
    }
  }, [active, user]);

  useEffect(() => {
    if (!active) return;
    const fetchStatuses = async () => {
      try {
        const statusRes = await adminApi.getOrderStatuses();
        if (statusRes.data.success && statusRes.data.statuses) {
          setStatuses(statusRes.data.statuses);
        }
      } catch (e) {
        // Use default statuses
      }
    };
    fetchStatuses();
  }, [active]);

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
          setShowProductDropdown(productList.length > 0);
        } else {
          setProducts([]);
          setShowProductDropdown(false);
        }
      } catch (error) {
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
          const userList =
            res.data.results || res.data.users || res.data.data || [];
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
    const debounce = setTimeout(searchUsers, 150);
    return () => clearTimeout(debounce);
  }, [userSearchQuery]);

  const handleAddProduct = (product) => {
    const existingIndex = cartItems.findIndex(
      (item) => item.productId === product._id
    );
    if (existingIndex >= 0) {
      const updated = [...cartItems];
      updated[existingIndex].quantity += 1;
      setCartItems(updated);
      toast.success(`${product.productName} quantity increased`);
    } else {
      const discountedPrice =
        product.productPrice * (1 - (product.discountPercentage || 0) / 100);
      setCartItems([
        ...cartItems,
        {
          productId: product._id,
          name: product.productName,
          image: product.productImgUrl,
          price: product.productPrice,
          discountPercentage: product.discountPercentage || 0,
          effectivePrice: discountedPrice,
          quantity: 1,
        },
      ]);
      toast.success(`${product.productName} added to order`);
      setSearchQuery("");
      setShowProductDropdown(false);
    }
  };

  const handleRemoveProduct = (productId) => {
    setCartItems(cartItems.filter((item) => item.productId !== productId));
  };

  const handleUpdateQuantity = (productId, quantity) => {
    setCartItems(
      cartItems.map((item) =>
        item.productId === productId ? { ...item, quantity } : item
      )
    );
  };

  const handleUserSelect = (selected) => {
    setSelectedUser(selected);
    setUserSearchQuery(selected.username);
    setShowUserDropdown(false);
    setIsUserPreFilled(false);
    const addr = selected.address || {};
    const deliveryAddr = selected.deliveryAddress || {};
    setFormData((prev) => ({
      ...prev,
      street: deliveryAddr.street || addr.street || "",
      city: deliveryAddr.city || addr.city || "",
      state: deliveryAddr.state || addr.state || "",
      zipCode: deliveryAddr.postalCode || addr.postalCode || "",
      country: deliveryAddr.country || addr.country || "",
    }));
  };

  const calculateTotal = () =>
    cartItems.reduce((sum, item) => {
      const discountedPrice =
        item.price * (1 - (item.discountPercentage || 0) / 100);
      return sum + discountedPrice * item.quantity;
    }, 0);

  const calculateTotalDiscount = () =>
    cartItems.reduce(
      (sum, item) => sum + (item.price - item.effectivePrice) * item.quantity,
      0
    );

  const validateForm = () => {
    const newErrors = {};
    if (!selectedUser) newErrors.user = "Please select a customer";
    if (cartItems.length === 0) newErrors.cart = "Please add at least one product";
    if (!formData.street.trim()) newErrors.street = "Street address is required";
    if (!formData.city.trim()) newErrors.city = "City is required";
    if (!formData.state.trim()) newErrors.state = "State is required";
    if (!formData.zipCode.trim()) newErrors.zipCode = "ZIP code is required";
    if (!formData.country.trim()) newErrors.country = "Country is required";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const resetState = () => {
    setSelectedUser(null);
    setCartItems([]);
    setSearchQuery("");
    setUserSearchQuery("");
    setIsUserPreFilled(false);
    setFormData({
      date: new Date().toISOString().split("T")[0],
      paymentMethod: "cash_on_delivery",
      orderStatus: "Pending",
      street: "",
      city: "",
      state: "",
      zipCode: "",
      country: "",
    });
    setErrors({});
    setShowUserDropdown(false);
    setShowProductDropdown(false);
  };

  const handleClose = () => {
    resetState();
    if (onCancel) onCancel();
    if (onClose) onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) {
      toast.error("Please fill in all required fields");
      return;
    }
    setLoading(true);
    try {
      const orderData = {
        userId: selectedUser._id,
        customerName:
          selectedUser.name ||
          selectedUser.username ||
          selectedUser.email ||
          "",
        customerEmail: selectedUser.email || "",
        items: cartItems.map((item) => ({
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
        toast.success("Order created successfully");
        resetState();
        if (onSuccess) onSuccess(response.data.order);
        if (onOrderCreated) onOrderCreated(response.data.order);
        if (onClose) onClose();
      } else {
        toast.error(response.data.message || "Failed to create order");
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          error.response?.data?.error ||
          "Failed to create order"
      );
    } finally {
      setLoading(false);
    }
  };

  const formContent = (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Customer Search */}
      <div className="relative">
        <FormField label="Customer" required error={errors.user}>
          <div className="relative">
            <User
              className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#737373] dark:text-[#85858b] pointer-events-none"
              strokeWidth={1.5}
            />
            <input
              type="text"
              value={userSearchQuery}
              onChange={(e) => {
                setUserSearchQuery(e.target.value);
                setSelectedUser(null);
              }}
              onKeyUp={(e) => {
                const value = e.target.value;
                setShowUserDropdown(value.length >= 2);
              }}
              onFocus={() => {
                if (userSearchQuery.length >= 2 && users.length > 0) {
                  setShowUserDropdown(true);
                }
              }}
              onBlur={() => {
                setTimeout(() => setShowUserDropdown(false), 200);
              }}
              onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
              placeholder={
                isUserPreFilled
                  ? "Customer from user details"
                  : "Search customer by name or email..."
              }
              disabled={isUserPreFilled}
              className={`w-full h-10 pl-9 pr-3 rounded-[8px] bg-[#fafafa] dark:bg-[#141415] border text-[13px] text-[#171717] dark:text-[#ededed] placeholder-[#737373] dark:placeholder-[#85858b] focus:outline-none focus:ring-2 focus:ring-[#059669] ${
                isUserPreFilled ? "opacity-60 cursor-not-allowed" : ""
              } ${
                errors.user
                  ? "border-[#dc2626] dark:border-[#e5484d]"
                  : "border-neutral-900/[0.08] dark:border-white/[0.08]"
              }`}
            />
          </div>
          {selectedUser && (
            <div className="mt-2 px-3 py-2 rounded-[8px] bg-[#059669]/[0.08] border border-[#059669]/20 text-[13px] text-[#171717] dark:text-[#ededed]">
              <span className="font-medium">Selected:</span>{" "}
              {selectedUser.username} ({selectedUser.email})
              {isUserPreFilled && (
                <span className="ml-2 text-[12px] text-[#059669] dark:text-[#10b981]">
                  From user profile
                </span>
              )}
            </div>
          )}
        </FormField>

        {showUserDropdown && users.length > 0 && !isUserPreFilled && (
          <div className="absolute z-20 w-full mt-1.5 p-1.5 bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[12px] shadow-[0_8px_24px_rgba(0,0,0,0.12)] dark:shadow-none max-h-60 overflow-y-auto">
            {users.map((userItem) => (
              <UserSearchResult
                key={userItem._id}
                user={userItem}
                onSelect={handleUserSelect}
                isSelected={selectedUser?._id === userItem._id}
              />
            ))}
          </div>
        )}
        {showUserDropdown &&
          userSearchQuery.length >= 2 &&
          users.length === 0 &&
          !isUserPreFilled && (
            <div className="absolute z-20 w-full mt-1.5 p-4 bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[12px] shadow-[0_8px_24px_rgba(0,0,0,0.12)] dark:shadow-none text-center text-[13px] text-[#737373] dark:text-[#85858b]">
              No customers found matching "{userSearchQuery}"
            </div>
          )}
      </div>

      {/* Product Search */}
      <div className="relative">
        <FormField label="Add products" error={errors.cart}>
          <div className="relative">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#737373] dark:text-[#85858b] pointer-events-none"
              strokeWidth={1.5}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => products.length > 0 && setShowProductDropdown(true)}
              onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
              placeholder="Search products by name or generic..."
              className="w-full h-10 pl-9 pr-3 rounded-[8px] bg-[#fafafa] dark:bg-[#141415] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[13px] text-[#171717] dark:text-[#ededed] placeholder-[#737373] dark:placeholder-[#85858b] focus:outline-none focus:ring-2 focus:ring-[#059669]"
            />
          </div>
        </FormField>

        {showProductDropdown && products.length > 0 && (
          <div className="absolute z-20 w-full mt-1.5 p-1.5 bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[12px] shadow-[0_8px_24px_rgba(0,0,0,0.12)] dark:shadow-none max-h-72 overflow-y-auto">
            {products.map((product) => (
              <ProductSearchResult
                key={product._id}
                product={product}
                onAdd={handleAddProduct}
              />
            ))}
          </div>
        )}
        {showProductDropdown &&
          searchQuery.length >= 2 &&
          products.length === 0 && (
            <div className="absolute z-20 w-full mt-1.5 p-4 bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[12px] shadow-[0_8px_24px_rgba(0,0,0,0.12)] dark:shadow-none text-center text-[13px] text-[#737373] dark:text-[#85858b]">
              No products found matching "{searchQuery}"
            </div>
          )}
      </div>

      {/* Cart Items */}
      {cartItems.length > 0 && (
        <div className="rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] p-4">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-[13px] font-medium text-[#171717] dark:text-[#ededed] flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-[#737373] dark:text-[#85858b]" strokeWidth={1.5} />
              <span>Order items ({cartItems.length})</span>
            </h4>
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {cartItems.map((item) => (
              <CartItem
                key={item.productId}
                item={item}
                onRemove={handleRemoveProduct}
                onUpdateQuantity={handleUpdateQuantity}
              />
            ))}
          </div>
          <div className="mt-4 pt-3 border-t border-neutral-900/[0.08] dark:border-white/[0.08] space-y-1.5 text-[13px]">
            <div className="flex justify-between items-center text-[#525252] dark:text-[#a1a1a6]">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums">
                ৳{calculateTotal().toFixed(2)}
              </span>
            </div>
            {calculateTotalDiscount() > 0 && (
              <div className="flex justify-between items-center text-[#059669] dark:text-[#10b981]">
                <span>Total savings</span>
                <span className="font-mono tabular-nums">
                  -৳{calculateTotalDiscount().toFixed(2)}
                </span>
              </div>
            )}
            <div className="flex justify-between items-center pt-2 border-t border-neutral-900/[0.08] dark:border-white/[0.08] text-[15px] font-medium text-[#171717] dark:text-[#ededed]">
              <span>Total</span>
              <span className="font-mono tabular-nums text-[#059669] dark:text-[#10b981]">
                ৳{calculateTotal().toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Order Metadata */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <FormField label="Order date" required>
          <Input
            type="date"
            icon={Calendar}
            value={formData.date}
            onChange={(e) => setFormData({ ...formData, date: e.target.value })}
          />
        </FormField>
        <FormField label="Payment method" required>
          <Select
            value={formData.paymentMethod}
            onChange={(e) =>
              setFormData({ ...formData, paymentMethod: e.target.value })
            }
            options={paymentMethods}
            placeholder="Select payment method"
          />
        </FormField>
        <FormField label="Order status">
          <Select
            value={formData.orderStatus}
            onChange={(e) =>
              setFormData({ ...formData, orderStatus: e.target.value })
            }
            options={statuses.map((s) => ({
              value: s,
              label: s.charAt(0).toUpperCase() + s.slice(1),
            }))}
            placeholder="Select status"
          />
        </FormField>
      </div>

      {/* Shipping Address */}
      <div className="pt-2 border-t border-neutral-900/[0.08] dark:border-white/[0.08]">
        <h4 className="text-[13px] font-medium text-[#171717] dark:text-[#ededed] mb-3 flex items-center gap-2">
          <MapPin className="w-4 h-4 text-[#737373] dark:text-[#85858b]" strokeWidth={1.5} />
          <span>Shipping address</span>
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <FormField label="Street address" required error={errors.street}>
              <Input
                type="text"
                icon={MapPin}
                value={formData.street}
                onChange={(e) =>
                  setFormData({ ...formData, street: e.target.value })
                }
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
              onChange={(e) =>
                setFormData({ ...formData, state: e.target.value })
              }
              placeholder="State"
              error={errors.state}
            />
          </FormField>
          <FormField label="ZIP code" required error={errors.zipCode}>
            <Input
              type="text"
              value={formData.zipCode}
              onChange={(e) =>
                setFormData({ ...formData, zipCode: e.target.value })
              }
              placeholder="ZIP code"
              error={errors.zipCode}
            />
          </FormField>
          <FormField label="Country" required error={errors.country}>
            <Input
              type="text"
              value={formData.country}
              onChange={(e) =>
                setFormData({ ...formData, country: e.target.value })
              }
              placeholder="Country"
              error={errors.country}
            />
          </FormField>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-end gap-3 pt-4 border-t border-neutral-900/[0.08] dark:border-white/[0.08]">
        <button
          type="button"
          onClick={handleClose}
          className="h-9 px-4 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[13px] font-medium text-[#525252] dark:text-[#a1a1a6] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors duration-150"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={loading || cartItems.length === 0}
          className="h-9 px-4 rounded-[8px] bg-[#059669] hover:opacity-90 text-white text-[13px] font-medium flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity duration-150"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
              <span>Creating order...</span>
            </>
          ) : (
            <>
              <Package className="w-4 h-4" strokeWidth={1.5} />
              <span className="font-mono tabular-nums">
                Create order (৳{calculateTotal().toFixed(2)})
              </span>
            </>
          )}
        </button>
      </div>
    </form>
  );

  if (isModalMode) {
    return (
      <ModalShell
        isOpen={isOpen}
        onClose={handleClose}
        title="Create new order"
        maxWidth="max-w-4xl"
      >
        {formContent}
      </ModalShell>
    );
  }

  return formContent;
};

export default CreateOrder;
