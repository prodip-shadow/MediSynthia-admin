import React, { useCallback, useEffect, useState } from "react";
import { adminApi } from "../api/adminApi";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import {
  Layers,
  Tag,
  FileText,
  Image as ImageIcon,
  MessageCircle,
  Shield,
  Building2,
  Ticket,
  FileSpreadsheet,
  FileCheck,
  ChevronRight,
  ArrowUpRight,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import {
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="rounded-[8px] bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] px-3 py-2 shadow-[0_8px_24px_rgba(0,0,0,0.06)] dark:shadow-none">
      <p className="font-mono text-[11px] text-[#737373] dark:text-[#85858b] mb-1">
        {label}
      </p>
      {payload.map((entry) => (
        <div
          key={entry.dataKey}
          className="flex items-center justify-between gap-4 text-[12px]"
        >
          <span className="text-[#525252] dark:text-[#a1a1a6] capitalize">
            {entry.dataKey}
          </span>
          <span className="font-mono tabular-nums font-medium text-[#171717] dark:text-[#ededed]">
            {entry.dataKey === "sales" ? `৳${entry.value}` : entry.value}
          </span>
        </div>
      ))}
    </div>
  );
};

const statusConfig = {
  approved: {
    label: "Approved",
    dot: "bg-[#16a34a] dark:bg-[#4cc38a]",
    text: "text-[#16a34a] dark:text-[#4cc38a]",
  },
  rejected: {
    label: "Rejected",
    dot: "bg-[#dc2626] dark:bg-[#e5484d]",
    text: "text-[#dc2626] dark:text-[#e5484d]",
  },
  pending: {
    label: "Pending",
    dot: "bg-[#d97706] dark:bg-[#f59e0b]",
    text: "text-[#d97706] dark:text-[#f59e0b]",
  },
};

const Dashboard = () => {
  const { admin } = useAuth();
  const isSuperAdmin = admin?.role === "super_admin";
  const [userCount, setUserCount] = useState(0);
  const [productCount, setProductCount] = useState(0);
  const [orderCount, setOrderCount] = useState(0);
  const [categoryCount, setCategoryCount] = useState(0);
  const [subCategoryCount, setSubCategoryCount] = useState(0);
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
  const [failedMetrics, setFailedMetrics] = useState([]);
  const [salesData, setSalesData] = useState([]);
  const [weeklySalesTotalOverride, setWeeklySalesTotalOverride] = useState(null);
  const [weeklyOrdersTotalOverride, setWeeklyOrdersTotalOverride] = useState(null);
  const [recentUsers, setRecentUsers] = useState([]);
  const [recentRetailers, setRecentRetailers] = useState([]);
  const navigate = useNavigate();

  const loadDashboardData = useCallback(() => {
    setLoading(true);
    setFailedMetrics([]);
    const failures = [];

    const recordFailure = (label, error) => {
      if (error?.response?.status === 401) return;
      failures.push(label);
      if (import.meta.env.DEV) console.error(`Failed to fetch ${label}`, error);
    };

    const fetchUsers = async () => {
      try {
        const res = await adminApi.getUsers(1, 5);
        const payload = res?.data || {};
        const usersFromPayload =
          payload.users ||
          payload.data?.users ||
          payload.data ||
          payload.results ||
          [];
        const totalFromPayload =
          payload.pagination?.total ??
          payload.data?.pagination?.total ??
          (Array.isArray(usersFromPayload) ? usersFromPayload.length : 0);

        setUserCount(totalFromPayload);
        setRecentUsers(Array.isArray(usersFromPayload) ? usersFromPayload : []);
      } catch (error) {
        recordFailure("users", error);
      }
    };

    const fetchProducts = async () => {
      try {
        const res = await adminApi.getProducts({ page: 1, limit: 5 });
        setProductCount(res.data?.totalProducts || 0);
      } catch (error) {
        recordFailure("products", error);
      }
    };

    const fetchOrders = async () => {
      try {
        const [statsResult, ordersResult] = await Promise.allSettled([
          adminApi.getOrderStats(),
          adminApi.getOrders(1, 10),
        ]);

        const dhakaDateFormatter = new Intl.DateTimeFormat("en-CA", {
          timeZone: "Asia/Dhaka",
        });
        const dhakaDayFormatter = new Intl.DateTimeFormat("en-US", {
          timeZone: "Asia/Dhaka",
          weekday: "short",
        });
        const days = [];
        const bucketMap = new Map();
        const now = Date.now();
        for (let i = 6; i >= 0; i--) {
          const d = new Date(now - i * 86_400_000);
          const key = dhakaDateFormatter.format(d);
          const entry = { day: dhakaDayFormatter.format(d), sales: 0, orders: 0 };
          days.push(entry);
          bucketMap.set(key, entry);
        }

        if (statsResult.status === "fulfilled") {
          const payload =
            statsResult.value?.data?.stats ||
            statsResult.value?.data?.data ||
            statsResult.value?.data ||
            {};

          if (typeof payload.totalOrders === "number") {
            setOrderCount(payload.totalOrders);
          } else if (ordersResult.status === "fulfilled") {
            setOrderCount(ordersResult.value?.data?.totalOrders || 0);
          }

          const rawDaily =
            payload.dailySales ||
            payload.salesData ||
            payload.dailyStats ||
            payload.weeklyStats ||
            payload.last7Days ||
            [];

          if (Array.isArray(rawDaily) && rawDaily.length > 0) {
            for (const item of rawDaily) {
              const dateKey = item.date || item._id;
              if (dateKey && bucketMap.has(String(dateKey).slice(0, 10))) {
                const bucket = bucketMap.get(String(dateKey).slice(0, 10));
                bucket.orders = Number(
                  item.orders ?? item.orderCount ?? item.count ?? 0
                );
                bucket.sales = Number(
                  item.sales ?? item.totalSales ?? item.revenue ?? 0
                );
              } else if (item.day) {
                const match = days.find((d) => d.day === item.day);
                if (match) {
                  match.orders = Number(
                    item.orders ?? item.orderCount ?? item.count ?? 0
                  );
                  match.sales = Number(
                    item.sales ?? item.totalSales ?? item.revenue ?? 0
                  );
                }
              }
            }
          }
          setSalesData(days);

          setWeeklySalesTotalOverride(
            typeof payload.weeklySalesTotal === "number"
              ? payload.weeklySalesTotal
              : null
          );
          setWeeklyOrdersTotalOverride(
            typeof payload.weeklyOrdersTotal === "number"
              ? payload.weeklyOrdersTotal
              : null
          );
        } else {
          if (ordersResult.status === "fulfilled") {
            setOrderCount(ordersResult.value?.data?.totalOrders || 0);
          }
          setSalesData(days);
          setWeeklySalesTotalOverride(null);
          setWeeklyOrdersTotalOverride(null);
          throw statsResult.reason;
        }
      } catch (error) {
        recordFailure("orders", error);
      }
    };

    const fetchCategories = async () => {
      try {
        const res = await adminApi.getCategories();
        setCategoryCount(res.data?.categories?.length || 0);
      } catch (error) {
        recordFailure("categories", error);
      }
    };

    const fetchSubCategories = async () => {
      try {
        const res = await adminApi.getSubCategories();
        setSubCategoryCount(res.data?.subCategories?.length || 0);
      } catch (error) {
        recordFailure("subcategories", error);
      }
    };

    const fetchPrescriptions = async () => {
      try {
        const res = await adminApi.getAllPrescriptions();
        setPrescriptionCount(
          res.data?.totalPrescriptions ?? res.data?.prescriptions?.length ?? 0
        );
      } catch (error) {
        recordFailure("prescriptions", error);
      }
    };

    const fetchCarousel = async () => {
      try {
        const res = await adminApi.getAllBanners();
        setCarouselCount(res.data?.banners?.length || 0);
      } catch (error) {
        recordFailure("banners", error);
      }
    };

    const fetchContacts = async () => {
      try {
        const res = await adminApi.getContactStats();
        if (res.data?.data) {
          setContactCount(res.data.data.total || 0);
        } else {
          const contactsRes = await adminApi.getContacts(1, 1, "all");
          const payload = contactsRes?.data?.data || contactsRes?.data;
          setContactCount(
            payload?.pagination?.total || payload?.contacts?.length || 0
          );
        }
      } catch (error) {
        recordFailure("contacts", error);
      }
    };

    const fetchAdminStats = async () => {
      try {
        const res = await adminApi.getAdminStats();
        if (res.data?.success) {
          setAdminCount(res.data.data?.total || 0);
        }
      } catch (error) {
        recordFailure("admin stats", error);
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
        recordFailure("suppliers", error);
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
        recordFailure("generics", error);
      }
    };

    const fetchRetailers = async () => {
      try {
        const res = await adminApi.getRetailers({ page: 1, limit: 5 });
        setRetailerCount(res.data?.pagination?.total || 0);
        setRecentRetailers(res.data?.data || []);
      } catch (error) {
        recordFailure("retailers", error);
      }
    };

    const fetchCoupons = async () => {
      try {
        const res = await adminApi.getCoupons({ page: 1, limit: 1 });
        setCouponCount(
          res.data?.pagination?.total || res.data?.coupons?.length || 0
        );
      } catch (error) {
        recordFailure("coupons", error);
      }
    };

    const fetchRequisitions = async () => {
      try {
        const res = await adminApi.getRequisitions({ page: 1, limit: 1 });
        setRequisitionCount(res.data?.pagination?.total || 0);
      } catch (error) {
        recordFailure("requisitions", error);
      }
    };

    const fetchStoreProductsPending = async () => {
      try {
        const res = await adminApi.getStoreProductsAdmin({
          page: 1,
          limit: 1,
          status: "pending",
        });
        setMedAppCount(res.data?.counts?.pending || 0);
      } catch (error) {
        recordFailure("pending store products", error);
      }
    };

    // Safety timeout so loading indicator never hangs if an endpoint stalls
    const safetyTimer = setTimeout(() => {
      setLoading(false);
    }, 5000);

    Promise.allSettled([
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
      fetchStoreProductsPending(),
    ]).finally(() => {
      clearTimeout(safetyTimer);
      setFailedMetrics(failures);
      setLoading(false);
    });

    return () => clearTimeout(safetyTimer);
  }, []);

  useEffect(() => {
    const cleanup = loadDashboardData();
    return cleanup;
  }, [loadDashboardData]);

  const primaryKpis = [
    {
      label: "Registered users",
      value: userCount,
      meta: "Customer accounts",
      to: "/users-list",
    },
    {
      label: "Total orders",
      value: orderCount,
      meta: "Order fulfillment",
      to: "/orders-list",
    },
    {
      label: "Total products",
      value: productCount,
      meta: "Active catalog",
      to: "/products-list",
    },
    {
      label: "Retailer stores",
      value: retailerCount,
      meta: "Pharmacy partners",
      to: "/retailers",
    },
  ];

  const operationsDirectory = [
    {
      label: "B2B requisitions",
      value: requisitionCount,
      icon: FileSpreadsheet,
      to: "/requisitions",
    },
    {
      label: "Pending store products",
      value: medAppCount,
      icon: FileCheck,
      to: "/store-products",
    },
    {
      label: "Uploaded prescriptions",
      value: prescriptionCount,
      icon: FileText,
      to: "/prescription-uploaded",
    },
    {
      label: "Categories",
      value: categoryCount,
      icon: Tag,
      to: "/catagories",
    },
    {
      label: "Subcategories",
      value: subCategoryCount,
      icon: Layers,
      to: "/sub-category",
    },
    {
      label: "Generic medicines",
      value: genericCount,
      icon: FileText,
      to: "/generic",
    },
    {
      label: "Suppliers",
      value: supplierCount,
      icon: Building2,
      to: "/suppliers",
    },
    {
      label: "Active coupons",
      value: couponCount,
      icon: Ticket,
      to: "/coupons",
    },
    {
      label: "Carousel banners",
      value: carouselCount,
      icon: ImageIcon,
      to: "/carousel",
    },
    {
      label: "Contact messages",
      value: contactCount,
      icon: MessageCircle,
      to: "/contact",
    },
    ...(isSuperAdmin
      ? [
          {
            label: "Admin staff",
            value: adminCount,
            icon: Shield,
            to: "/admins-list",
          },
        ]
      : []),
  ];

  const weeklySalesTotal =
    weeklySalesTotalOverride ?? salesData.reduce((sum, d) => sum + d.sales, 0);
  const weeklyOrdersTotal =
    weeklyOrdersTotalOverride ?? salesData.reduce((sum, d) => sum + d.orders, 0);

  return (
    <div className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 py-6 sm:py-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 sm:mb-8">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-[24px] sm:text-[32px] font-medium leading-[1.15] tracking-[-0.02em] text-[#171717] dark:text-[#ededed]">
              Operations overview
            </h1>
            {loading && (
              <span className="font-mono text-[11px] px-2 py-0.5 rounded-[6px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] text-[#737373] dark:text-[#85858b]">
                Syncing
              </span>
            )}
          </div>
          <p className="text-[14px] text-[#525252] dark:text-[#a1a1a6] mt-1.5">
            Pharmacy catalog, order volume, and retailer verification
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate("/orders-list")}
            className="h-9 px-3.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] text-[13px] font-medium text-[#171717] dark:text-[#ededed] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors duration-150 ease-unslop"
          >
            View orders
          </button>
          <button
            type="button"
            onClick={() => navigate("/retailers")}
            className="h-9 px-3.5 rounded-[8px] bg-[#171717] dark:bg-[#ededed] text-white dark:text-[#141415] text-[13px] font-medium hover:opacity-90 transition-opacity duration-150 ease-unslop"
          >
            Review retailers
          </button>
        </div>
      </div>

      {failedMetrics.length > 0 && (
        <div
          role="alert"
          className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[10px] border border-[#dc2626]/25 dark:border-[#e5484d]/30 bg-[#dc2626]/[0.06] dark:bg-[#e5484d]/[0.08] px-4 py-3 text-[13px] text-[#991b1b] dark:text-[#fca5a5]"
        >
          <div className="flex items-start sm:items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0 text-[#dc2626] dark:text-[#e5484d]" />
            <span>
              Failed to load {failedMetrics.length} metric
              {failedMetrics.length === 1 ? "" : "s"} ({failedMetrics.join(", ")}).
              Displayed counts may be incomplete.
            </span>
          </div>
          <button
            type="button"
            onClick={loadDashboardData}
            disabled={loading}
            className="inline-flex items-center gap-1.5 self-start sm:self-auto shrink-0 h-8 px-3 rounded-[7px] border border-[#dc2626]/30 dark:border-[#e5484d]/35 bg-white dark:bg-[#19191b] text-[12px] font-medium text-[#171717] dark:text-[#ededed] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] disabled:opacity-50 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Retry
          </button>
        </div>
      )}

      {/* Primary KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6 sm:mb-8">
        {primaryKpis.map((kpi) => (
          <button
            key={kpi.label}
            type="button"
            onClick={() => navigate(kpi.to)}
            className="group text-left bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[12px] p-4 sm:p-5 transition-colors duration-150 ease-unslop hover:bg-[#f4f4f5]/60 dark:hover:bg-[#232325] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
          >
            <div className="flex items-center justify-between">
              <span className="text-[12px] sm:text-[13px] text-[#525252] dark:text-[#a1a1a6]">
                {kpi.label}
              </span>
              <ArrowUpRight
                className="w-4 h-4 text-[#737373] dark:text-[#85858b] opacity-0 group-hover:opacity-100 transition-opacity duration-150"
                strokeWidth={1.5}
              />
            </div>
            <div className="mt-2.5 sm:mt-3 text-[24px] sm:text-[32px] font-medium leading-none tabular-nums text-[#171717] dark:text-[#ededed]">
              {kpi.value.toLocaleString()}
            </div>
            <div className="mt-3 font-mono text-[12px] text-[#737373] dark:text-[#85858b]">
              {kpi.meta}
            </div>
          </button>
        ))}
      </div>

      {/* Main Chart + Operations Directory */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Weekly Activity Chart */}
        <div className="lg:col-span-2 bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[12px] p-4 sm:p-6 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div>
              <h2 className="text-[16px] font-medium text-[#171717] dark:text-[#ededed]">
                Weekly sales and order activity
              </h2>
              <p className="text-[13px] text-[#737373] dark:text-[#85858b] mt-0.5">
                7-day reference volume across storefront and B2B orders
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 sm:gap-5 font-mono text-[12px] tabular-nums">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#059669] dark:bg-[#10b981]" />
                <span className="text-[#525252] dark:text-[#a1a1a6]">
                  Sales ৳{weeklySalesTotal.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#a1a1a6] dark:bg-[#52525b]" />
                <span className="text-[#525252] dark:text-[#a1a1a6]">
                  Orders {weeklyOrdersTotal.toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          <div className="h-[240px] sm:h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={salesData}
                margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                barGap={6}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="currentColor"
                  className="text-neutral-900/[0.08] dark:text-white/[0.08]"
                />
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{
                    fill: "#737373",
                    fontSize: 12,
                    fontFamily: '"IBM Plex Mono", monospace',
                  }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{
                    fill: "#737373",
                    fontSize: 12,
                    fontFamily: '"IBM Plex Mono", monospace',
                  }}
                />
                <Tooltip
                  content={<ChartTooltip />}
                  cursor={{ fill: "rgba(115, 115, 115, 0.08)" }}
                />
                <Bar
                  dataKey="sales"
                  fill="#059669"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={28}
                />
                <Bar
                  dataKey="orders"
                  fill="#a1a1aa"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={28}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Operations Directory */}
        <div className="bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[12px] p-5">
          <div className="flex items-center justify-between pb-3 mb-2 border-b border-neutral-900/[0.08] dark:border-white/[0.08]">
            <h2 className="text-[15px] font-medium text-[#171717] dark:text-[#ededed]">
              Catalog and operations
            </h2>
            <span className="font-mono text-[12px] text-[#737373] dark:text-[#85858b]">
              11 modules
            </span>
          </div>

          <div className="space-y-0.5">
            {operationsDirectory.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => navigate(item.to)}
                  className="w-full h-9 px-2.5 rounded-[8px] flex items-center justify-between gap-3 text-left hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors duration-150 ease-unslop focus:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className="w-4 h-4 text-[#737373] dark:text-[#85858b] shrink-0"
                      strokeWidth={1.5}
                    />
                    <span className="text-[13px] text-[#171717] dark:text-[#ededed] truncate">
                      {item.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono text-[13px] tabular-nums text-[#525252] dark:text-[#a1a1a6]">
                      {item.value.toLocaleString()}
                    </span>
                    <ChevronRight
                      className="w-3.5 h-3.5 text-[#737373] dark:text-[#85858b]"
                      strokeWidth={1.5}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Pharmacy & Retailer Applications */}
      <div className="bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[12px] overflow-hidden mb-8">
        <div className="px-4 sm:px-6 py-4 border-b border-neutral-900/[0.08] dark:border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-[16px] font-medium text-[#171717] dark:text-[#ededed]">
              Pharmacy and retailer applications
            </h2>
            <p className="text-[13px] text-[#737373] dark:text-[#85858b] mt-0.5">
              Trade licenses, drug licenses, and verification status
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate("/retailers")}
            className="text-[13px] font-medium text-[#059669] dark:text-[#10b981] hover:underline self-start sm:self-auto"
          >
            Manage all retailers
          </button>
        </div>

        {recentRetailers.length === 0 ? (
          <p className="text-[13px] text-[#737373] dark:text-[#85858b] py-10 text-center">
            No retailer applications found
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-[13px]">
              <thead className="border-b border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415]">
                <tr>
                  <th className="px-6 py-3 font-medium text-[#525252] dark:text-[#a1a1a6]">
                    Pharmacy and owner
                  </th>
                  <th className="px-6 py-3 font-medium text-[#525252] dark:text-[#a1a1a6]">
                    Contact and city
                  </th>
                  <th className="px-6 py-3 font-medium text-[#525252] dark:text-[#a1a1a6]">
                    Trade license
                  </th>
                  <th className="px-6 py-3 font-medium text-[#525252] dark:text-[#a1a1a6]">
                    Drug license
                  </th>
                  <th className="px-6 py-3 font-medium text-[#525252] dark:text-[#a1a1a6]">
                    Status
                  </th>
                  <th className="px-6 py-3 text-right font-medium text-[#525252] dark:text-[#a1a1a6]">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-900/[0.06] dark:divide-white/[0.06]">
                {recentRetailers.map((ret) => {
                  const status =
                    statusConfig[ret.verificationStatus] ||
                    statusConfig.pending;
                  return (
                    <tr
                      key={ret._id}
                      onClick={() => navigate("/retailers")}
                      className="hover:bg-[#f4f4f5]/60 dark:hover:bg-[#232325] transition-colors duration-150 cursor-pointer"
                    >
                      <td className="px-6 py-3.5">
                        <div className="font-medium text-[#171717] dark:text-[#ededed]">
                          {ret.storeName}
                        </div>
                        <div className="text-[12px] text-[#737373] dark:text-[#85858b]">
                          {ret.ownerName}
                        </div>
                      </td>
                      <td className="px-6 py-3.5">
                        <div className="font-mono tabular-nums text-[#171717] dark:text-[#ededed]">
                          {ret.phone}
                        </div>
                        <div className="text-[12px] text-[#737373] dark:text-[#85858b]">
                          {ret.storeAddress?.city || "Dhaka"}
                        </div>
                      </td>
                      <td className="px-6 py-3.5 font-mono tabular-nums text-[#525252] dark:text-[#a1a1a6]">
                        {ret.tradeLicenseNo}
                      </td>
                      <td className="px-6 py-3.5 font-mono tabular-nums text-[#525252] dark:text-[#a1a1a6]">
                        {ret.drugLicenseNo || "—"}
                      </td>
                      <td className="px-6 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 font-mono text-[12px] ${status.text}`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${status.dot}`}
                          />
                          {status.label}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <span className="text-[13px] font-medium text-[#059669] dark:text-[#10b981] hover:underline">
                          Review
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Recent Users */}
      <div className="bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[12px] overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-neutral-900/[0.08] dark:border-white/[0.08] flex items-center justify-between">
          <h2 className="text-[16px] font-medium text-[#171717] dark:text-[#ededed]">
            Recent users
          </h2>
          <button
            type="button"
            onClick={() => navigate("/users-list")}
            className="text-[13px] font-medium text-[#059669] dark:text-[#10b981] hover:underline"
          >
            View all users
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-[13px]">
            <thead className="border-b border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415]">
              <tr>
                <th className="px-6 py-3 font-medium text-[#525252] dark:text-[#a1a1a6]">
                  Name
                </th>
                <th className="px-6 py-3 font-medium text-[#525252] dark:text-[#a1a1a6]">
                  Email
                </th>
                <th className="px-6 py-3 text-right font-medium text-[#525252] dark:text-[#a1a1a6]">
                  Joined
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-900/[0.06] dark:divide-white/[0.06]">
              {recentUsers.map((user, i) => (
                <tr
                  key={user._id || i}
                  className="hover:bg-[#f4f4f5]/60 dark:hover:bg-[#232325] transition-colors duration-150"
                >
                  <td className="px-6 py-3 font-medium text-[#171717] dark:text-[#ededed]">
                    {user.username}
                  </td>
                  <td className="px-6 py-3 text-[#525252] dark:text-[#a1a1a6]">
                    {user.email}
                  </td>
                  <td className="px-6 py-3 text-right font-mono tabular-nums text-[#737373] dark:text-[#85858b]">
                    {new Date(user.createdAt).toLocaleDateString()}
                  </td>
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
