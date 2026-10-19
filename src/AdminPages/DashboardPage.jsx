import React, { useEffect, useState } from "react";
import { adminApi } from "../api/adminApi";
import { useNavigate } from "react-router-dom";
import {
  LayersIcon,
  TagIcon,
  User,
  FileText,
  Image as ImageIcon,
  Activity,
  Clock,
  Package,
  MessageCircle,
  Shield,
  Building,
  Store,
  Ticket,
  FileSpreadsheet,
  FileCheck,
} from "lucide-react";

import { motion } from "framer-motion";
import {
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";

const Dashboard = () => {
  const [userCount, setUserCount] = useState(0);
  const [productCount, setProductCount] = useState(0);
  const [orderCount, setOrderCount] = useState(0);
  const [categoryCount, setCategoryCount] = useState(0);
  const [SubCategoryCount, setSubCategoryCount] = useState(0);
  const [prescriptionCount, setPrescriptionCount] = useState(0);
  const [carouselCount, setCarouselCount] = useState(0);
  const [contactCount, setContactCount] = useState(0);
  const [adminCount, setAdminCount] = useState(0);
  const [supplierCount, setSupplierCount] = useState(0);
  const [genericCount, setGenericCount] = useState(0);
  const [retailerCount, setRetailerCount] = useState(0);
  const [couponCount, setCouponCount] = useState(0);
  const [requisitionCount, setRequisitionCount] = useState(0);
  const [medAppCount, setMedAppCount] = useState(0);

  const [loading, setLoading] = useState(true);

  const [salesData, setSalesData] = useState([]);
  const [ordersData, setOrdersData] = useState([]);
  const [recentUsers, setRecentUsers] = useState([]);
  const [recentRetailers, setRecentRetailers] = useState([]);
  const navigate = useNavigate();
  useEffect(() => {
    // Check if user is authenticated before making API calls
    const token = localStorage.getItem("accessToken");
    if (!token) {
      // User not authenticated, show empty dashboard with loading false
      setLoading(false);
      return;
    }

    const fetchUsers = async () => {
      try {
        const res = await adminApi.getUsers(1, 5);
        const payload = res?.data || {};
        // support multiple backend shapes
        const usersFromPayload = payload.users || payload.data?.users || payload.data || payload.results || [];
        const totalFromPayload =
          payload.pagination?.total || payload.data?.pagination?.total || payload.pagination?.totalPages || payload.data?.pagination?.totalPages || usersFromPayload.length || 0;

        setUserCount(totalFromPayload);
        setRecentUsers(Array.isArray(usersFromPayload) ? usersFromPayload : []);
      } catch (error) {
        // Handle 401 Unauthorized gracefully - user not logged in
        if (error.response?.status === 401) {
          console.warn("User not authenticated, skipping user fetch");
          return;
        }
        console.error("Failed to fetch users", error);
      }
    };
    const fetchProducts = async () => {
      try {
        const res = await adminApi.getProducts(1, 5);
        setProductCount(res.data?.totalProducts || 0);
        // handle products if needed
      } catch (error) {
        // Handle 401 Unauthorized gracefully
        if (error.response?.status === 401) {
          console.warn("User not authenticated, skipping product fetch");
          return;
        }
        console.error("Failed to fetch products", error);
      }
    };

    const fetchOrders = async () => {
      try {
        const res = await adminApi.getOrders(1, 5);
        setOrderCount(res.data?.totalOrders || 0);
      } catch (error) {
        // Handle 401 Unauthorized gracefully
        if (error.response?.status === 401) {
          console.warn("User not authenticated, skipping order fetch");
          return;
        }
        if (error.response) {
          console.error("Failed to fetch orders: Server responded with error", error.response.status, error.response.data);
        } else if (error.request) {
          console.error("Failed to fetch orders: No response received from server", error.request);
        } else {
          console.error("Failed to fetch orders: Error in request setup", error.message);
        }
      }
    };
    const fetchCategories = async () => {
      try {
        const res = await adminApi.getCategories();
        setCategoryCount(res.data?.categories?.length || 0);
      } catch (error) {
        // Handle 401 Unauthorized gracefully
        if (error.response?.status === 401) {
          console.warn("User not authenticated, skipping category fetch");
          return;
        }
        console.error("Failed to fetch categories", error);
      }
    };

    const fetchSubCategories = async () => {
      try {
        const res = await adminApi.getSubCategories();
        setSubCategoryCount(res.data?.subCategories?.length || 0);
      } catch (error) {
        // Handle 401 Unauthorized gracefully
        if (error.response?.status === 401) {
          console.warn("User not authenticated, skipping subcategory fetch");
          return;
        }
        console.error("Failed to fetch sub-categories", error);
      }
    };
    const fetchPrescriptions = async () => {
      try {
        const res = await adminApi.getAllPrescriptions();
        setPrescriptionCount(res.data?.prescriptions?.length || 0);
      } catch (error) {
        // Handle 401 Unauthorized gracefully
        if (error.response?.status === 401) {
          console.warn("User not authenticated, skipping prescription fetch");
          return;
        }
        console.error("Failed to fetch prescription", error);
      }
    };
    const fetchCarousel = async () => {
      try {
        const res = await adminApi.getAllBanners();
        setCarouselCount(res.data?.banners?.length || 0);
      } catch (error) {
        // Handle 401 Unauthorized gracefully
        if (error.response?.status === 401) {
          console.warn("User not authenticated, skipping banner fetch");
          return;
        }
        console.error("Failed to fetch banner", error);
      }
    };

    const fetchContacts = async () => {
      try {
        const res = await adminApi.getContactStats();
        if (res.data?.data) {
          setContactCount(res.data.data.total || 0);
        } else {
          // Fallback: try to get contacts directly
          const contactsRes = await adminApi.getContacts(1, 1, "all");
          const payload = contactsRes?.data?.data || contactsRes?.data;
          setContactCount(payload?.pagination?.total || payload?.contacts?.length || 0);
        }
      } catch (error) {
        // Handle 401 Unauthorized gracefully
        if (error.response?.status === 401) {
          console.warn("User not authenticated, skipping contact fetch");
          return;
        }
        console.error("Failed to fetch contacts", error);
      }
    };

    const fetchAdminStats = async () => {
      try {
        const res = await adminApi.getAdminStats();
        if (res.data?.success) {
          setAdminCount(res.data.data?.total || 0);
        }
      } catch (error) {
        // Handle 401 Unauthorized gracefully
        if (error.response?.status === 401) {
          console.warn("User not authenticated, skipping admin stats fetch");
          return;
        }
        console.error("Failed to fetch admin stats", error);
      }
    };

    const fetchSuppliers = async () => {
      try {
        const res = await adminApi.getSuppliers();
        if (res.data?.success !== false) {
          const suppliers = res.data.suppliers || res.data.data || [];
          setSupplierCount(Array.isArray(suppliers) ? suppliers.length : 0);
        }
      } catch (error) {
        if (error.response?.status === 401) {
          console.warn("User not authenticated, skipping supplier fetch");
          return;
        }
        console.error("Failed to fetch suppliers", error);
      }
    };

    const fetchGenerics = async () => {
      try {
        const res = await adminApi.getGenerics();
        if (res.data) {
          const generics = res.data.generics || res.data.data || [];
          setGenericCount(Array.isArray(generics) ? generics.length : 0);
        }
      } catch (error) {
        if (error.response?.status === 401) {
          console.warn("User not authenticated, skipping generic fetch");
          return;
        }
        console.error("Failed to fetch generics", error);
      }
    };


    const mockSales = [
      { day: "Mon", sales: 250, orders: 12 },
      { day: "Tue", sales: 400, orders: 18 },
      { day: "Wed", sales: 300, orders: 15 },
      { day: "Thu", sales: 500, orders: 22 },
      { day: "Fri", sales: 700, orders: 28 },
      { day: "Sat", sales: 650, orders: 24 },
      { day: "Sun", sales: 550, orders: 20 },
    ];

    setSalesData(mockSales);
    setOrdersData(mockSales);

    const fetchRetailers = async () => {
      try {
        const res = await adminApi.getRetailers({ page: 1, limit: 5 });
        setRetailerCount(res.data?.pagination?.total || 0);
        setRecentRetailers(res.data?.data || []);
      } catch (error) {}
    };

    const fetchCoupons = async () => {
      try {
        const res = await adminApi.getCoupons({ page: 1, limit: 1 });
        setCouponCount(res.data?.pagination?.total || res.data?.coupons?.length || 0);
      } catch (error) {}
    };

    const fetchRequisitions = async () => {
      try {
        const res = await adminApi.getRequisitions({ page: 1, limit: 1 });
        setRequisitionCount(res.data?.pagination?.total || 0);
      } catch (error) {}
    };

    const fetchMedApps = async () => {
      try {
        const res = await adminApi.getMedicineApplications({ page: 1, limit: 1 });
        setMedAppCount(res.data?.pagination?.total || 0);
      } catch (error) {}
    };

    // Fetch all data and set loading to false when done
    Promise.all([
      fetchUsers(),
      fetchProducts(),
      fetchOrders(),
      fetchCategories(),
      fetchSubCategories(),
      fetchPrescriptions(),
      fetchCarousel(),
      fetchContacts(),
      fetchAdminStats(),
      fetchSuppliers(),
      fetchGenerics(),
      fetchRetailers(),
      fetchCoupons(),
      fetchRequisitions(),
      fetchMedApps(),
    ]).finally(() => {
      setLoading(false);
    });
  }, []);


  if (loading)
    return (
      <div className="flex justify-center items-center h-[80vh]">
        <div className="text-blue-600 font-semibold text-lg animate-pulse">
          Loading Dashboard...
        </div>
      </div>
    );

  const stats = [
    {
      title: "Total Users",
      value: userCount,
      icon: <User className="w-6 h-6 sm:w-7 sm:h-7" />,
      color: "bg-gradient-to-tr from-blue-500 to-blue-400",

      navigate: () => navigate("/users-list"),
    },
    {
      title: "Admin Count",
      value: adminCount,
      icon: <Shield className="w-6 h-6 sm:w-7 sm:h-7" />,
      color: "bg-gradient-to-tr from-emerald-500 to-emerald-400",
      navigate: () => navigate("/admins-list"),
    },
    {
      title: "Total Products",
      value: productCount,
      icon: <Package className="w-6 h-6 sm:w-7 sm:h-7" />,
      color: "bg-gradient-to-tr from-green-500 to-green-400",

      navigate: () => navigate("/products-list"),
    },
    {
      title: "Active Sessions",
      value: "34",
      icon: <Activity className="w-6 h-6 sm:w-7 sm:h-7" />,
      color: "bg-gradient-to-tr from-pink-500 to-pink-400",

    },
    {
      title: "Pending Orders",
      value: orderCount,
      icon: <Clock className="w-6 h-6 sm:w-7 sm:h-7" />,
      color: "bg-gradient-to-tr from-yellow-400 to-yellow-300",
      navigate: () => navigate("/orders-list"),
    },
    {
      title: "Catagories Count",
      value: categoryCount,
      icon: <TagIcon className="w-6 h-6 sm:w-7 sm:h-7" />,
      color: "bg-gradient-to-tr from-red-700 to-red-300",
      navigate: () => navigate("/catagories"),
    },
    {
      title: "Sub-Catagories Count",
      value: SubCategoryCount,
      icon: <LayersIcon className="w-6 h-6 sm:w-7 sm:h-7" />,
      color: "bg-gradient-to-tr from-red-400 to-red-300",
      navigate: () => navigate("/sub-category"),
    },
    {
      title: "Supplier Count",
      value: supplierCount,
      icon: <Building className="w-6 h-6 sm:w-7 sm:h-7" />,
      color: "bg-gradient-to-tr from-amber-500 to-orange-400",
      navigate: () => navigate("/suppliers"),
    },

    {
      title: "Pending Prsecriptions",
      value: prescriptionCount,
      icon: <FileText className="w-6 h-6 sm:w-7 sm:h-7" />,
      color: "bg-gradient-to-tr from-yellow-700 to-yellow-500",
      navigate: () => navigate("/prescription-uploaded"),
    },
    {
      title: "Carousel Count",
      value: carouselCount,
      icon: <ImageIcon className="w-6 h-6 sm:w-7 sm:h-7" />,
      color: "bg-gradient-to-tr from-red-700 to-red-300",
      navigate: () => navigate("/carousel"),
    },
    {
      title: "Contact Count",
      value: contactCount,
      icon: <MessageCircle className="w-6 h-6 sm:w-7 sm:h-7" />,
      color: "bg-gradient-to-tr from-cyan-500 to-cyan-400",
      navigate: () => navigate("/contact"),
    },
    {
      title: "Retailers & Stores",
      value: retailerCount,
      icon: <Store className="w-6 h-6 sm:w-7 sm:h-7" />,
      color: "bg-gradient-to-tr from-teal-600 to-emerald-500",
      navigate: () => navigate("/retailers"),
    },
    {
      title: "B2B Requisitions",
      value: requisitionCount,
      icon: <FileSpreadsheet className="w-6 h-6 sm:w-7 sm:h-7" />,
      color: "bg-gradient-to-tr from-cyan-600 to-teal-500",
      navigate: () => navigate("/requisitions"),
    },
    {
      title: "Active Coupons",
      value: couponCount,
      icon: <Ticket className="w-6 h-6 sm:w-7 sm:h-7" />,
      color: "bg-gradient-to-tr from-emerald-600 to-green-500",
      navigate: () => navigate("/coupons"),
    },
    {
      title: "Medicine Applications",
      value: medAppCount,
      icon: <FileCheck className="w-6 h-6 sm:w-7 sm:h-7" />,
      color: "bg-gradient-to-tr from-purple-600 to-indigo-500",
      navigate: () => navigate("/medicine-applications"),
    },
    {
      title: "Generic Count",
      value: genericCount,
      icon: <FileText className="w-6 h-6 sm:w-7 sm:h-7" />,
      color: "bg-gradient-to-tr from-violet-500 to-purple-400",
      navigate: () => navigate("/generic"),
    },
  ];

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto">
      <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-6 text-gray-800 dark:text-gray-100">
        Dashboard Overview
      </h1>



      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6 lg:gap-x-6 lg:gap-y-8 mb-10">
        {stats.map((stat, index) => (
          <motion.div
            key={index}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={stat.navigate}
            className="flex justify-between cursor-pointer items-center p-4 sm:p-5 bg-white dark:bg-gray-800 rounded-xl shadow-md hover:shadow-xl transition-all duration-300"
          >
            <div className="flex flex-col ">
              <p className="text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400">
                {stat.title}
              </p>
              <h2 className="mt-1 text-lg sm:text-2xl font-bold text-gray-900 dark:text-white">
                {stat.value}
              </h2>

            </div>
            <div className={`p-3 rounded-full text-white shadow-lg ${stat.color}`}>
              {stat.icon}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Recent Pharmacy & Retailer Applications */}
      <div className="bg-white dark:bg-gray-800 p-4 sm:p-6 rounded-xl shadow-md hover:shadow-xl transition-all mb-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg sm:text-xl font-semibold text-gray-800 dark:text-gray-100 flex items-center gap-2">
              <Store className="w-5 h-5 text-emerald-600" />
              Pharmacy & Retailer Applications
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              Review submitted pharmacy details, trade licenses, drug licenses & verification status.
            </p>
          </div>
          <button
            onClick={() => navigate("/retailers")}
            className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 hover:underline flex items-center gap-1"
          >
            Manage All Retailers →
          </button>
        </div>

        {recentRetailers.length === 0 ? (
          <p className="text-xs text-gray-500 py-4 text-center">No retailer applications found yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-xs">
              <thead className="border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50">
                <tr>
                  <th className="px-4 py-3 text-gray-600 dark:text-gray-300 font-semibold uppercase">Pharmacy & Owner</th>
                  <th className="px-4 py-3 text-gray-600 dark:text-gray-300 font-semibold uppercase">Phone & City</th>
                  <th className="px-4 py-3 text-gray-600 dark:text-gray-300 font-semibold uppercase">Trade License</th>
                  <th className="px-4 py-3 text-gray-600 dark:text-gray-300 font-semibold uppercase">Drug License</th>
                  <th className="px-4 py-3 text-gray-600 dark:text-gray-300 font-semibold uppercase">Status</th>
                  <th className="px-4 py-3 text-right text-gray-600 dark:text-gray-300 font-semibold uppercase">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {recentRetailers.map((ret) => (
                  <tr
                    key={ret._id}
                    className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition cursor-pointer"
                    onClick={() => navigate("/retailers")}
                  >
                    <td className="px-4 py-3">
                      <span className="font-bold text-gray-900 dark:text-white block">{ret.storeName}</span>
                      <span className="text-[11px] text-gray-500">Owner: {ret.ownerName}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-300">
                      <div>{ret.phone}</div>
                      <span className="text-[11px] text-gray-400">{ret.storeAddress?.city || "Dhaka"}</span>
                    </td>
                    <td className="px-4 py-3 font-mono text-gray-700 dark:text-gray-300">{ret.tradeLicenseNo}</td>
                    <td className="px-4 py-3 font-mono text-gray-700 dark:text-gray-300">{ret.drugLicenseNo || "N/A"}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          ret.verificationStatus === "approved"
                            ? "bg-emerald-100 text-emerald-800"
                            : ret.verificationStatus === "rejected"
                            ? "bg-red-100 text-red-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {ret.verificationStatus?.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="text-xs font-semibold text-emerald-600 hover:underline">
                        Review →
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Recent Users */}
      <div className="bg-white dark:bg-gray-800 p-4 sm:p-6 rounded-xl shadow-md hover:shadow-xl transition-all">
        <h2 className="text-lg sm:text-xl font-semibold mb-4 text-gray-800 dark:text-gray-100">
          Recent Users
        </h2>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left">
            <thead className="border-b border-gray-200 dark:border-gray-700">
              <tr>
                <th className="px-4 py-2 text-gray-500 dark:text-gray-400">Name</th>
                <th className="px-4 py-2 text-gray-500 dark:text-gray-400">Email</th>
                <th className="px-4 py-2 text-gray-500 dark:text-gray-400">Joined</th>
              </tr>
            </thead>
            <tbody>
              {recentUsers.map((user, i) => (
                <tr
                  key={i}
                  className="border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 transition"
                >
                  <td className="px-4 py-2">{user.username}</td>
                  <td className="px-4 py-2">{user.email}</td>
                  <td className="px-4 py-2">{new Date(user.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
