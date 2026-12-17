// src/api/adminApi.js
import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8080";

// Export API URL for image URL construction
export const API_URL = API_BASE_URL;

// Create an axios instance
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 12000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach access token automatically from localStorage
apiClient.interceptors.request.use((config) => {
  if (!config.headers.Authorization) {
    const token = localStorage.getItem("accessToken");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// Clear all admin auth keys from localStorage
export const clearAuthStorage = () => {
  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
  localStorage.removeItem("email");
  localStorage.removeItem("adminName");
  localStorage.removeItem("role");
  localStorage.removeItem("isVerified");
};

let refreshPromise = null;

const redirectToLogin = () => {
  if (window.location.pathname !== "/login") {
    window.location.href = "/login";
  }
};

// Handle token refresh on 401 response
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const requestUrl = originalRequest?.url || "";
    const isAuthEndpoint =
      requestUrl.includes("/admin/login") ||
      requestUrl.includes("/admin/refresh-token") ||
      requestUrl.includes("/admin/verify");

    // If response is 401, not an auth endpoint, and we haven't already tried to refresh
    if (
      error.response?.status === 401 &&
      !originalRequest?._retry &&
      !isAuthEndpoint
    ) {
      originalRequest._retry = true;

      try {
        if (!refreshPromise) {
          const refreshToken = localStorage.getItem("refreshToken");
          if (!refreshToken) {
            clearAuthStorage();
            redirectToLogin();
            return Promise.reject(error);
          }

          refreshPromise = axios
            .post(
              `${API_BASE_URL}/admin/refresh-token`,
              { refreshToken },
              { timeout: 12000 },
            )
            .then((response) => {
              if (response.data?.success && response.data?.accessToken) {
                const newAccessToken = response.data.accessToken;
                localStorage.setItem("accessToken", newAccessToken);
                if (response.data.refreshToken) {
                  localStorage.setItem(
                    "refreshToken",
                    response.data.refreshToken,
                  );
                }
                return newAccessToken;
              }
              throw new Error("Refresh token rejected");
            })
            .finally(() => {
              refreshPromise = null;
            });
        }

        const newAccessToken = await refreshPromise;
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return apiClient(originalRequest);
      } catch (refreshError) {
        clearAuthStorage();
        redirectToLogin();
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  },
);

// Admin API calls
export const adminApi = {
  // Admin Auth
  register: (data) => apiClient.post("/admin/register", data),
  verifyEmail: () => apiClient.post("/admin/verify"),
  login: (data) => apiClient.post("/admin/login", data),
  verifyOtp: (email, data) => apiClient.post(`/admin/verify/${email}`, data),
  logout: () =>
    apiClient.post("/admin/logout", {
      refreshToken: localStorage.getItem("refreshToken") || undefined,
    }),
  resendEmail: (email) =>
    apiClient.post(`/admin/resend-email/${encodeURIComponent(email)}`),
  refreshAdminToken: () =>
    axios.post(
      `${API_BASE_URL}/admin/refresh-token`,
      {
        refreshToken: localStorage.getItem("refreshToken"),
      },
      { timeout: 12000 },
    ),

  // Password Reset
  forgetPassword: (data) => apiClient.post("/admin/forget", data),
  verifyForgetOtp: (email, data) =>
    apiClient.post(`/admin/verifyotp/${email}`, data),
  changePassword: (email, data) =>
    apiClient.post(`/admin/changepass/${email}`, data),

  // Users
  getUsers: (page = 1, limit = 10, sortOrder) => {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });
    if (sortOrder) params.append("sortOrder", sortOrder);
    return apiClient.get(`/admin/alluser?${params.toString()}`);
  },
  searchUsers: (search) =>
    apiClient.get(`/admin/search-user?search=${encodeURIComponent(search)}`),
  blockUser: (userId) => apiClient.patch(`/admin/block-user/${userId}`),
  unblockUser: (userId) => apiClient.patch(`/admin/unblock-user/${userId}`),
  getUserById: (userId) => apiClient.get(`/admin/user/${userId}`),

  // Orders
  getOrders: (page = 1, limit = 10) =>
    apiClient.get(`/order/admin/orders?page=${page}&limit=${limit}`),
  getOrderById: (id) => apiClient.get(`/order/admin/orders/${id}`),
  getOrdersByUserId: (userId) =>
    apiClient.get(`/order/admin/user-orders/${userId}`),
  updateOrderStatus: (orderId, data) =>
    apiClient.put(`/order/admin/orders/${orderId}`, data),
  deleteOrder: (orderId) => apiClient.delete(`/order/admin/orders/${orderId}`),
  getOrderStatuses: () => apiClient.get("/order/statuses"),
  createOrderForCustomer: (data) =>
    apiClient.post("/order/admin/orders/create", data),
  confirmOrderDelivery: (orderId, otp) =>
    apiClient.post(`/order/admin/orders/${orderId}/confirm-delivery`, { otp }),
  getOrderInvoice: (orderId) =>
    apiClient.get(`/order/admin/orders/${orderId}/invoice`),

  // Delivery App & Courier Partner Integration (#9)
  getDeliveryCarriers: () => apiClient.get("/order/delivery/carriers"),
  dispatchOrderToDeliveryApp: (orderId, data) =>
    apiClient.post(`/order/admin/orders/${orderId}/dispatch-delivery`, data),
  getParcelTracking: (trackingCode) =>
    apiClient.get(`/order/delivery/track/${trackingCode}`),

  // Prescriptions
  getAllPrescriptions: (page = 1, limit = 10) =>
    apiClient.get(`/prescription/admin/all?page=${page}&limit=${limit}`),
  getPrescriptionById: (id) => apiClient.get(`/admin/prescription/${id}`),
  getPrescriptionsByUserId: (userId) =>
    apiClient.get(`/prescription/user/${userId}`),
  updatePrescriptionStatus: (id, data) =>
    apiClient.put(`/admin/prescription/${id}/status`, data),
  deletePrescription: (id) =>
    apiClient.delete(`/admin/delete-prescription?id=${id}`),
  deleteOldPrescriptions: (date) =>
    apiClient.delete("/admin/delete-prescriptions-before-date", {
      data: { date },
    }),
  resendOtp: (email) => apiClient.post(`/admin/resend-otp/${email}`),
  verifyWithToken: (token) =>
    apiClient.post(
      "/admin/verify",
      {},
      { headers: { Authorization: `Bearer ${token}` } },
    ),

  // Products
  getProducts: ({ page = 1, limit = 100 } = {}) =>
    apiClient.get(`/product/getproduct-admin?page=${page}&limit=${limit}`),
  getProductsFiltered: ({
    page = 1,
    limit = 200,
    category,
    subCategory,
    search,
    isAvailable,
  } = {}) => {
    const params = new URLSearchParams();
    params.set("page", page);
    params.set("limit", limit);
    if (category) params.set("category", category);
    if (subCategory) params.set("subCategory", subCategory);
    if (search) params.set("search", search);
    if (isAvailable !== undefined && isAvailable !== null)
      params.set("isAvailable", isAvailable);
    return apiClient.get(`/product/getproduct-admin?${params.toString()}`);
  },
  searchProducts: (search) =>
    apiClient.get(`/product/search?search=${encodeURIComponent(search)}`),
  getProductById: (id) => apiClient.get(`/product/getproduct/${id}`),
  createProduct: (data) => {
    if (data instanceof FormData) {
      return apiClient.post("/product/addproduct", data, {
        headers: { "Content-Type": "multipart/form-data" },
      });
    }
    return apiClient.post("/product/addproduct", data);
  },
  updateProduct: (id, data) => {
    if (data instanceof FormData) {
      return apiClient.put(`/product/updateproduct/${id}`, data, {
        headers: { "Content-Type": "multipart/form-data" },
      });
    }
    return apiClient.put(`/product/updateproduct/${id}`, data);
  },
  toggleAvailability: (id) => apiClient.put(`/product/isavailable/${id}`),
  deleteProduct: (id) => apiClient.delete(`/product/deleteproduct/${id}`),
  updateProductDiscount: (id, discountPercentage) =>
    apiClient.put(`/product/discount/${id}`, { discountPercentage }),
  removeProductDiscount: (id) =>
    apiClient.delete(`/product/discount/${id}`),
  getProductDiscount: (id) =>
    apiClient.get(`/product/discount/${id}`),
  // Comments (Admin Moderation & Replies)
  getCommentsByProduct: (productId) =>
    apiClient.get(`/admin/comment/${productId}`),
  replyToComment: (commentId, data) =>
    apiClient.post(`/admin/comment/reply/${commentId}`, data),
  toggleApproveComment: (commentId) =>
    apiClient.patch(`/admin/comment/approve/${commentId}`),
  updateComment: (commentId, data) =>
    apiClient.put(`/admin/comment/${commentId}`, data),
  deleteComment: (commentId) => apiClient.delete(`/admin/comment/${commentId}`),
  getProductCount: (categoryId, subCategoryId, genericId, supplierName) => {
    const params = new URLSearchParams();
    if (categoryId && categoryId !== "null" && categoryId !== "undefined") {
      params.append("categoryId", categoryId);
    }
    if (
      subCategoryId &&
      subCategoryId !== "null" &&
      subCategoryId !== "undefined"
    ) {
      params.append("subCategoryId", subCategoryId);
    }
    if (genericId && genericId !== "null" && genericId !== "undefined") {
      params.append("genericId", genericId);
    }
    if (
      supplierName &&
      supplierName !== "null" &&
      supplierName !== "undefined"
    ) {
      params.append("supplier", supplierName);
    }
    const queryString = params.toString();
    const url = `/product/count${queryString ? "?" + queryString : ""}`;
    return apiClient.get(url);
  },

  // Categories
  getCategories: () => apiClient.get("/category/admin"),
  searchCategories: async (search) => {
    const response = await apiClient.get("/category");
    const filtered = response.data.categories?.filter((cat) =>
      cat.name.toLowerCase().includes(search.toLowerCase()),
    );
    return {
      data: { success: true, results: filtered, categories: filtered },
    };
  },
  createCategory: (data) => {
    if (data instanceof FormData) {
      return apiClient.post("/category", data, {
        headers: { "Content-Type": "multipart/form-data" },
      });
    }
    return apiClient.post("/category", data);
  },
  updateCategory: (id, data) => {
    if (data instanceof FormData) {
      return apiClient.put(`/category/${id}`, data, {
        headers: { "Content-Type": "multipart/form-data" },
      });
    }
    return apiClient.put(`/category/${id}`, data);
  },
  deleteCategory: (id) => apiClient.delete(`/category/${id}`),

  // Subcategories
  getSubCategories: () => apiClient.get("/subcategory/admin/"),
  getSubCategoriesByCategory: (categoryId) =>
    apiClient.get(`/subcategory/by-category/${categoryId}`),
  getSubCategoryById: (id) => apiClient.get(`/subcategory/${id}`),
  createSubCategory: (data) => {
    if (data instanceof FormData) {
      return apiClient.post("/subcategory", data, {
        headers: { "Content-Type": "multipart/form-data" },
      });
    }
    return apiClient.post("/subcategory", data);
  },
  updateSubCategory: (id, data) => {
    if (data instanceof FormData) {
      return apiClient.put(`/subcategory/${id}`, data, {
        headers: { "Content-Type": "multipart/form-data" },
      });
    }
    return apiClient.put(`/subcategory/${id}`, data);
  },
  deleteSubCategory: (id) => apiClient.delete(`/subcategory/${id}`),

  // Generics
  getGenerics: () => apiClient.get("/generic/get-generics"),
  getGenericById: (id) => apiClient.get(`/generic/${id}`),
  searchGenerics: (search) =>
    apiClient.get(`/generic/search/${encodeURIComponent(search)}`),
  createGeneric: (data) => apiClient.post("/generic", data),
  updateGeneric: (id, data) => apiClient.put(`/generic/${id}`, data),
  deleteGeneric: (id) => apiClient.delete(`/generic/${id}`),

  // Banner/Carousel
  getAllBanners: (page, limit) => {
    const params = new URLSearchParams();
    if (page !== undefined && page !== null) params.append("page", String(page));
    if (limit !== undefined && limit !== null) params.append("limit", String(limit));
    const qs = params.toString();
    return apiClient.get(`/banneradd/getall-carosal${qs ? `?${qs}` : ""}`);
  },
  getBanner: (bannerNumber) =>
    apiClient.get(`/banneradd/get?bannerNumber=${bannerNumber}`),
  createBanner: (data) => {
    if (data instanceof FormData) {
      return apiClient.post("/banneradd/setadd", data, {
        headers: { "Content-Type": "multipart/form-data" },
      });
    }
    return apiClient.post("/banneradd/setadd", data);
  },
  updateBanner: (id, data) => {
    if (data instanceof FormData) {
      return apiClient.put(`/banneradd/update/${id}`, data, {
        headers: { "Content-Type": "multipart/form-data" },
      });
    }
    return apiClient.put(`/banneradd/update/${id}`, data);
  },
  deleteBanner: (id) => apiClient.delete(`/banneradd/delete/${id}`),
  toggleBannerStatus: (id) => apiClient.patch(`/banneradd/status/${id}`),

  // Chat/Messenger
  getChatUsers: () => apiClient.get("/api/chat/users"),
  getChatMessages: (userId) => apiClient.get(`/api/chat/messages/${userId}`),
  sendChatMessage: (data) => apiClient.post("/api/chat/send", data),
  uploadChatFile: (formData) =>
    apiClient.post("/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  getUnreadCount: () => apiClient.get("/api/chat/unread-count"),

  // Contacts
  getContacts: (page = 1, limit = 10, status = "all") =>
    apiClient.get(`/contact?page=${page}&limit=${limit}&status=${status}`),
  getContactById: (id) => apiClient.get(`/contact/${id}`),
  updateContactStatus: (id, status) =>
    apiClient.patch(`/contact/${id}/status`, { status }),
  deleteContact: (id) => apiClient.delete(`/contact/${id}`),
  getContactStats: () => apiClient.get(`/contact/stats`),

  // Admins Management
  getAdmins: (page = 1, limit = 10) =>
    apiClient.get(`/admin/all-admin?page=${page}&limit=${limit}`),
  searchAdmins: (search) =>
    apiClient.get(`/admin/search-admin?search=${encodeURIComponent(search)}`),
  getAdminById: (id) => apiClient.get(`/admin/admin/${id}`),
  blockAdmin: (adminId) => apiClient.patch(`/admin/block-admin/${adminId}`),
  unblockAdmin: (adminId) => apiClient.patch(`/admin/unblock-admin/${adminId}`),
  getAdminStats: () => apiClient.get(`/admin/admin-stats`),
  requestDeleteAdminOtp: (data) =>
    apiClient.post("/admin/delete-request-otp", data),
  confirmDeleteAdmin2FA: (data) =>
    apiClient.post("/admin/delete-confirm-2fa", data),

  // Suppliers
  getSuppliers: () => apiClient.get("/supplier"),
  searchSuppliers: (search) =>
    apiClient.get(`/supplier/search/${encodeURIComponent(search)}`),
  getSupplierById: (id) => apiClient.get(`/supplier/${id}`),
  createSupplier: (data) => {
    if (data instanceof FormData) {
      return apiClient.post("/supplier", data, {
        headers: { "Content-Type": "multipart/form-data" },
      });
    }
    return apiClient.post("/supplier", data);
  },
  updateSupplier: (id, data) => {
    if (data instanceof FormData) {
      return apiClient.put(`/supplier/${id}`, data, {
        headers: { "Content-Type": "multipart/form-data" },
      });
    }
    return apiClient.put(`/supplier/${id}`, data);
  },
  deleteSupplier: (id) => apiClient.delete(`/supplier/${id}`),

  // Retailers & Store Owners Management
  getRetailers: ({ page = 1, limit = 10, status, sellerType, search } = {}) => {
    const params = new URLSearchParams();
    params.set("page", page);
    params.set("limit", limit);
    if (status) params.set("status", status);
    if (sellerType) params.set("sellerType", sellerType);
    if (search) params.set("search", search);
    return apiClient.get(`/retailer/admin/all?${params.toString()}`);
  },
  verifyRetailer: (id) => apiClient.patch(`/retailer/admin/verify/${id}`),
  rejectRetailer: (id, reason) =>
    apiClient.patch(`/retailer/admin/reject/${id}`, { reason }),
  getRetailerHistory: (id) => apiClient.get(`/retailer/admin/history/${id}`),

  // Store Products (Retailer Approval)
  getStoreProductsAdmin: ({ page = 1, limit = 50, status, search } = {}) => {
    const params = new URLSearchParams();
    params.set("page", page);
    params.set("limit", limit);
    if (status) params.set("status", status);
    if (search) params.set("search", search);
    return apiClient.get(`/store-owner-product/admin/all?${params.toString()}`);
  },
  approveStoreProductsAdmin: ({ productIds, approveAllPending = false } = {}) =>
    apiClient.patch(`/store-owner-product/admin/approve`, {
      productIds,
      approveAllPending,
    }),
  rejectStoreProductAdmin: (id, reason) =>
    apiClient.patch(`/store-owner-product/admin/reject/${id}`, { reason }),

  // Coupons
  getCoupons: ({ page = 1, limit = 10, status, search } = {}) => {
    const params = new URLSearchParams();
    params.set("page", page);
    params.set("limit", limit);
    if (status) params.set("status", status);
    if (search) params.set("search", search);
    return apiClient.get(`/coupon/admin/all?${params.toString()}`);
  },
  getCouponById: (id) => apiClient.get(`/coupon/admin/${id}`),
  createCoupon: (data) => apiClient.post("/coupon/admin/create", data),
  updateCoupon: (id, data) => apiClient.put(`/coupon/admin/${id}`, data),
  deleteCoupon: (id) => apiClient.delete(`/coupon/admin/${id}`),
  toggleCouponStatus: (id) => apiClient.patch(`/coupon/admin/${id}/status`),

  // B2B Requisitions & Challans (Platform oversight)
  getRequisitions: ({ page = 1, limit = 20, tab, status, search } = {}) => {
    const params = new URLSearchParams();
    params.set("page", page);
    params.set("limit", limit);
    if (tab && tab !== "all") params.set("tab", tab);
    if (status) params.set("status", status);
    if (search) params.set("search", search);
    return apiClient.get(`/api/requisition/admin/all?${params.toString()}`);
  },
  getChallanDetails: (challanNumber) =>
    apiClient.get(`/api/requisition/challan/${challanNumber}`),
  fulfillRequisitionByAdmin: (id, data) =>
    apiClient.post(`/api/requisition/admin/fulfill/${id}`, data),
  deleteRequisition: (id) =>
    apiClient.delete(`/api/requisition/${id}`),
  updateRequisition: (id, data) =>
    apiClient.put(`/api/requisition/${id}`, data),
  updateChallanDeliveryStatus: (challanNumber, deliveryStatus, password) =>
    apiClient.patch(`/api/requisition/challan/${challanNumber}/status`, {
      deliveryStatus,
      ...(password ? { password } : {}),
    }),

  // Update order items & shipping address (Admin)
  updateOrderByAdmin: (data) => apiClient.put("/order/admin/update-order", data),

  // Notifications
  getNotifications: (page = 1, limit = 20) =>
    apiClient.get(`/notification?page=${page}&limit=${limit}`),
  getNotificationUnreadCount: () => apiClient.get("/notification/unread-count"),
  markNotificationAsRead: (id) => apiClient.patch(`/notification/${id}/read`),
  markAllNotificationsAsRead: () => apiClient.patch("/notification/read-all"),
  markNotificationsReadByType: (types) =>
    apiClient.patch("/notification/read-by-type", { types }),
  deleteNotification: (id) => apiClient.delete(`/notification/${id}`),
};
