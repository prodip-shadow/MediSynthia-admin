// src/components/Navbar.jsx
import React, { useState, useEffect, useRef, useCallback } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  Menu,
  X,
  LogOut,
  LayoutDashboard,
  Users,
  Pill,
  ShoppingBag,
  FileText,
  MessageCircle,
  Store,
  Ticket,
  FileSpreadsheet,
  ShieldAlert,
  ChevronDown,
  Layers,
  Image as ImageIcon,
  FileCheck,
  Bell,
  Mail,
  Building2,
  CheckCheck,
  Sun,
  Moon,
} from "lucide-react";
import { AnimatePresence } from "framer-motion";
import { useTheme } from "../hooks/useTheme.js";
import { useAuth } from "../hooks/useAuth.js";
import { adminApi } from "../api/adminApi.js";
import {
  acquireAdminSocket,
  releaseAdminSocket,
} from "../utils/socketManager.js";
import Swal from "sweetalert2";

const EASE = [0.22, 1, 0.36, 1];

const ROUTE_NOTIFICATION_TYPES = {
  "/orders-list": ["new_order", "payment_received"],
  "/retailers": ["new_retailer"],
  "/requisitions": ["new_requisition"],
  "/prescription-uploaded": ["new_prescription"],
  "/store-products": ["new_store_product"],
};

export default function AdminNavbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isDayMode, toggleTheme } = useTheme();

  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const moreRef = useRef(null);

  // Notification & Chat unread states
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadByType, setUnreadByType] = useState({});
  const [chatUnreadCount, setChatUnreadCount] = useState(0);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [notifLoading, setNotifLoading] = useState(false);
  const notifRef = useRef(null);

  const { isAuthenticated, admin, logout } = useAuth();
  const adminName =
    admin?.username || admin?.name || localStorage.getItem("adminName") || "";
  const adminRole = admin?.role || "admin";
  const isSuperAdmin = adminRole === "super_admin";

  const fetchUnreadCounts = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const [notifRes, chatRes] = await Promise.allSettled([
        adminApi.getNotificationUnreadCount(),
        adminApi.getUnreadCount(),
      ]);
      if (notifRes.status === "fulfilled" && notifRes.value.data?.success) {
        setUnreadCount(notifRes.value.data.unreadCount || 0);
        setUnreadByType(notifRes.value.data.unreadByType || {});
      }
      if (chatRes.status === "fulfilled" && chatRes.value.data?.success) {
        setChatUnreadCount(chatRes.value.data.unreadCount || 0);
      }
    } catch {
      // fail silently
    }
  }, [isAuthenticated]);

  // Clear route-specific unread badge when admin enters that page
  useEffect(() => {
    if (!isAuthenticated) return;
    const types = ROUTE_NOTIFICATION_TYPES[location.pathname];
    if (!types || types.length === 0) return;

    const currentRouteUnread = types.reduce(
      (sum, t) => sum + (unreadByType[t] || 0),
      0
    );
    if (currentRouteUnread <= 0) return;

    setUnreadByType((prev) => {
      const next = { ...prev };
      for (const t of types) next[t] = 0;
      return next;
    });
    setUnreadCount((prev) => Math.max(0, prev - currentRouteUnread));

    adminApi.markNotificationsReadByType(types).catch(() => {});
  }, [isAuthenticated, location.pathname, unreadByType]);

  // Fetch unread counts periodically & on route change / chat read event
  useEffect(() => {
    if (!isAuthenticated) return;

    fetchUnreadCounts();
    const interval = setInterval(fetchUnreadCounts, 30000);
    window.addEventListener("adminChatRead", fetchUnreadCounts);

    return () => {
      clearInterval(interval);
      window.removeEventListener("adminChatRead", fetchUnreadCounts);
    };
  }, [isAuthenticated, location.pathname, fetchUnreadCounts]);

  // Real-time Socket.IO listener for new orders, retailer requisitions, and customer messages
  useEffect(() => {
    if (!isAuthenticated) return;

    const token = localStorage.getItem("accessToken");
    let parsedAdminId = admin?._id || admin?.id || "";
    if (!parsedAdminId && token) {
      try {
        const parts = token.split(".");
        if (parts.length === 3) {
          const payload = JSON.parse(atob(parts[1]));
          parsedAdminId = payload.id || payload._id || payload.userId || "";
        }
      } catch {
        // ignore malformed token
      }
    }

    const socket = acquireAdminSocket(token);

    const handleConnect = () => {
      if (parsedAdminId) {
        socket.emit("joinUser", parsedAdminId);
      }
      socket.emit("joinUser", "admin");
    };

    const handleReceiveLiveNotification = (payload) => {
      const notifType = payload?.type || payload?.notification?.type || "system";
      const activeTypes = ROUTE_NOTIFICATION_TYPES[window.location.pathname] || [];
      if (activeTypes.includes(notifType)) {
        adminApi.markNotificationsReadByType([notifType]).catch(() => {});
      } else {
        setUnreadCount((prev) => prev + 1);
        setUnreadByType((prev) => ({
          ...prev,
          [notifType]: (prev[notifType] || 0) + 1,
        }));
      }
      const newNotif = payload?.notification || {
        _id: `live-${Date.now()}`,
        title: payload?.title || "New Notification",
        message: payload?.message || "",
        type: payload?.type || "system",
        link: payload?.link || "",
        isRead: false,
        createdAt: payload?.createdAt || new Date().toISOString(),
      };
      setNotifications((prev) => [newNotif, ...prev].slice(0, 20));
      window.dispatchEvent(
        new CustomEvent("adminLiveNotification", { detail: payload })
      );
    };

    const handleReceiveDirectMessage = (message) => {
      if (message?.senderType !== "admin") {
        setChatUnreadCount((prev) => prev + 1);
      }
    };

    socket.on("connect", handleConnect);
    socket.on("receiveLiveNotification", handleReceiveLiveNotification);
    socket.on("receiveDirectMessage", handleReceiveDirectMessage);

    if (socket.connected) {
      handleConnect();
    }

    return () => {
      socket.off("connect", handleConnect);
      socket.off("receiveLiveNotification", handleReceiveLiveNotification);
      socket.off("receiveDirectMessage", handleReceiveDirectMessage);
      releaseAdminSocket();
    };
  }, [isAuthenticated, admin?._id, admin?.id]);

  const fetchNotificationList = async () => {
    try {
      setNotifLoading(true);
      const res = await adminApi.getNotifications(1, 15);
      if (res.data?.success) {
        setNotifications(res.data.notifications || []);
        setUnreadCount(res.data.unreadCount || 0);
      }
    } catch (e) {
      if (import.meta.env.DEV) console.error("Failed to load notifications", e);
    } finally {
      setNotifLoading(false);
    }
  };

  const handleToggleNotif = () => {
    if (!isNotifOpen) {
      fetchNotificationList();
    }
    setIsNotifOpen(!isNotifOpen);
    setIsMoreOpen(false);
  };

  const handleMarkAllRead = async () => {
    try {
      await adminApi.markAllNotificationsAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (e) {
      if (import.meta.env.DEV) console.error(e);
    }
  };

  const handleNotificationClick = async (notif) => {
    if (!notif.isRead) {
      try {
        await adminApi.markNotificationAsRead(notif._id);
        setNotifications((prev) =>
          prev.map((n) => (n._id === notif._id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      } catch (e) {
        if (import.meta.env.DEV) console.error(e);
      }
    }
    setIsNotifOpen(false);
    if (notif.link) {
      const normalizedLink =
        notif.link.startsWith("/admin/order/") && notif.metadata?.orderId
          ? `/order/${notif.metadata.orderId}`
          : notif.link;
      navigate(normalizedLink);
    }
  };

  const handleDeleteNotif = async (e, id) => {
    e.stopPropagation();
    try {
      const targetNotif = notifications.find((n) => n._id === id);
      await adminApi.deleteNotification(id);
      setNotifications((prev) => prev.filter((n) => n._id !== id));
      if (targetNotif && !targetNotif.isRead) {
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
    } catch (e) {
      if (import.meta.env.DEV) console.error(e);
    }
  };

  // Close dropdowns when clicked outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (moreRef.current && !moreRef.current.contains(e.target)) {
        setIsMoreOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setIsNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    const result = await Swal.fire({
      title: "Confirm logout",
      text: "Are you sure you want to log out of the admin console?",
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#059669",
      cancelButtonColor: "#525252",
      confirmButtonText: "Log out",
      cancelButtonText: "Cancel",
    });

    if (result.isConfirmed) {
      await logout();
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");
      localStorage.removeItem("role");
      navigate("/login");
    }
  };

  const primaryLinks = [
    { name: "Dashboard", to: "/dashboard", icon: LayoutDashboard },
    { name: "Products", to: "/products-list", icon: Pill },
    { name: "Orders", to: "/orders-list", icon: ShoppingBag },
    { name: "Retailers", to: "/retailers", icon: Store },
    { name: "Store products", to: "/store-products", icon: FileCheck },
    { name: "Requisitions", to: "/requisitions", icon: FileSpreadsheet },
    { name: "Coupons", to: "/coupons", icon: Ticket },
    { name: "Chat", to: "/messenger", icon: MessageCircle },
  ];

  const secondaryLinks = [
    ...(isSuperAdmin
      ? [
          {
            name: "Admin staff",
            to: "/admins-list",
            icon: ShieldAlert,
            desc: "2FA super admin controls",
            badge: "Super admin",
          },
        ]
      : []),
    {
      name: "Registered users",
      to: "/users-list",
      icon: Users,
      desc: "Customer accounts and activity",
    },
    {
      name: "Prescriptions",
      to: "/prescription-uploaded",
      icon: FileText,
      desc: "Uploaded customer prescriptions",
    },
    {
      name: "Banners & carousel",
      to: "/carousel",
      icon: ImageIcon,
      desc: "Storefront hero banners",
    },
    {
      name: "Categories",
      to: "/catagories",
      icon: Layers,
      desc: "Primary product categories",
    },
    {
      name: "Subcategories",
      to: "/sub-category",
      icon: Layers,
      desc: "Medicine subcategories",
    },
    {
      name: "Suppliers",
      to: "/suppliers",
      icon: Building2,
      desc: "Pharmaceutical suppliers and partners",
    },
    {
      name: "Generic medicines",
      to: "/generic",
      icon: Pill,
      desc: "Active chemical ingredients",
    },
    {
      name: "Contact messages",
      to: "/contact",
      icon: Mail,
      desc: "Customer inquiries and support",
    },
  ];

  const isSecondaryActive = secondaryLinks.some(
    (item) => location.pathname === item.to
  );

  const getRouteUnreadCount = (path) => {
    if (path === "/messenger") return chatUnreadCount;
    const types = ROUTE_NOTIFICATION_TYPES[path];
    if (!types) return 0;
    return types.reduce((sum, t) => sum + (unreadByType[t] || 0), 0);
  };

  const secondaryUnreadTotal = secondaryLinks.reduce(
    (sum, item) => sum + getRouteUnreadCount(item.to),
    0
  );

  return (
    <header className="fixed top-0 inset-x-0 z-50 h-16 bg-white/95 dark:bg-[#19191b]/95 backdrop-blur-sm border-b border-neutral-900/[0.1] dark:border-white/[0.1]">
      <div className="w-full h-full px-4 sm:px-8 lg:px-12 xl:px-16 flex items-center justify-between gap-2 sm:gap-4">
        {/* Brand mark, wordmark & always-visible role */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <Link
            to="/dashboard"
            className="flex items-center gap-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] rounded-[8px]"
          >
            <span
              className="w-7 h-7 rounded-[6px] bg-[#059669] dark:bg-[#10b981] flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 14 14"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M5.75 1.5H8.25V5.75H12.5V8.25H8.25V12.5H5.75V8.25H1.5V5.75H5.75V1.5Z"
                  className="fill-white dark:fill-[#141415]"
                />
              </svg>
            </span>
            <span className="text-[15px] sm:text-[16px] font-semibold tracking-[-0.01em] text-[#171717] dark:text-[#ededed]">
              MediSynthia
            </span>
          </Link>

          <span
            className={`inline-flex items-center gap-1.5 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-[6px] font-mono text-[10px] sm:text-[11px] font-medium border shrink-0 ${
              isSuperAdmin
                ? "bg-emerald-600/10 dark:bg-emerald-500/15 text-[#047857] dark:text-[#34d399] border-emerald-600/25 dark:border-emerald-400/30"
                : "bg-[#f4f4f5] dark:bg-[#232325] text-[#171717] dark:text-[#ededed] border-neutral-900/[0.1] dark:border-white/[0.12]"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isSuperAdmin
                  ? "bg-[#059669] dark:bg-[#34d399]"
                  : "bg-[#525252] dark:bg-[#a1a1a6]"
              }`}
            />
            {isSuperAdmin ? "Super admin" : "Admin"}
          </span>
        </div>

        {/* Desktop navigation */}
        <nav
          aria-label="Primary"
          className="hidden xl:flex items-center gap-1"
        >
          {primaryLinks.map((link) => {
            const Icon = link.icon;
            const isActive = location.pathname === link.to;
            const routeUnread = getRouteUnreadCount(link.to);
            const showAlert = routeUnread > 0;
            return (
              <Link
                key={link.name}
                to={link.to}
                className={`relative h-9 px-3 rounded-[8px] flex items-center gap-2 text-[13.5px] font-medium whitespace-nowrap transition-colors duration-150 ease-unslop focus:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] ${
                  isActive
                    ? "bg-[#059669] text-white dark:bg-[#10b981] dark:text-[#0b0d0c]"
                    : showAlert
                    ? "bg-red-500/[0.08] text-[#dc2626] dark:bg-red-500/[0.15] dark:text-[#f87171] hover:bg-red-500/[0.14]"
                    : "text-[#262626] dark:text-[#d4d4d8] hover:text-[#171717] dark:hover:text-white hover:bg-[#f4f4f5] dark:hover:bg-[#232325]"
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive
                      ? "text-white dark:text-[#0b0d0c]"
                      : showAlert
                      ? "text-[#dc2626] dark:text-[#f87171] animate-pulse"
                      : "text-[#525252] dark:text-[#a1a1a6]"
                  }`}
                  strokeWidth={1.5}
                />
                <span>{link.name}</span>
                {showAlert && (
                  <span className="relative flex items-center justify-center ml-0.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#dc2626] opacity-75" />
                    <span className="relative min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full bg-[#dc2626] dark:bg-[#e5484d] font-mono text-[10px] font-semibold tabular-nums text-white animate-pulse">
                      {routeUnread > 9 ? "9+" : routeUnread}
                    </span>
                  </span>
                )}
              </Link>
            );
          })}

          {/* More dropdown */}
          <div className="relative" ref={moreRef}>
            <button
              type="button"
              onClick={() => {
                setIsMoreOpen((prev) => !prev);
                setIsNotifOpen(false);
              }}
              aria-expanded={isMoreOpen}
              className={`relative h-9 px-3 rounded-[8px] flex items-center gap-1.5 text-[13.5px] font-medium whitespace-nowrap transition-colors duration-150 ease-unslop focus:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] ${
                isSecondaryActive
                  ? "bg-[#059669] text-white dark:bg-[#10b981] dark:text-[#0b0d0c]"
                  : secondaryUnreadTotal > 0
                  ? "bg-red-500/[0.08] text-[#dc2626] dark:bg-red-500/[0.15] dark:text-[#f87171] hover:bg-red-500/[0.14]"
                  : isMoreOpen
                  ? "bg-[#f4f4f5] dark:bg-[#232325] text-[#171717] dark:text-[#ededed]"
                  : "text-[#262626] dark:text-[#d4d4d8] hover:text-[#171717] dark:hover:text-white hover:bg-[#f4f4f5] dark:hover:bg-[#232325]"
              }`}
            >
              <span>More</span>
              {secondaryUnreadTotal > 0 && (
                <span className="relative flex h-2.5 w-2.5 ml-0.5" title={`${secondaryUnreadTotal} new updates`}>
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#dc2626] opacity-85" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#dc2626] dark:bg-[#ef4444]" />
                </span>
              )}
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-150 ease-unslop ${
                  isMoreOpen ? "rotate-180" : ""
                }`}
                strokeWidth={1.5}
              />
            </button>

            <AnimatePresence>
              {isMoreOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  transition={{ duration: 0.16, ease: EASE }}
                  className="absolute right-0 mt-2 w-80 bg-white dark:bg-[#19191b] rounded-[12px] border border-neutral-900/[0.1] dark:border-white/[0.1] shadow-[0_8px_24px_rgba(0,0,0,0.08)] dark:shadow-none py-2 z-50 overflow-hidden"
                >
                  <div className="px-3.5 py-2 border-b border-neutral-900/[0.08] dark:border-white/[0.08] text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6]">
                    System and operations
                  </div>
                  <div className="p-1.5 max-h-[70vh] overflow-y-auto space-y-0.5">
                    {secondaryLinks.map((item) => {
                      const Icon = item.icon;
                      const active = location.pathname === item.to;
                      const itemUnread = getRouteUnreadCount(item.to);
                      return (
                        <Link
                          key={item.name}
                          to={item.to}
                          onClick={() => setIsMoreOpen(false)}
                          className={`flex items-start gap-2.5 px-2.5 py-2 rounded-[8px] transition-colors duration-150 ease-unslop ${
                            active
                              ? "bg-emerald-600/10 dark:bg-emerald-500/15 text-[#047857] dark:text-[#34d399]"
                              : itemUnread > 0
                              ? "bg-red-500/[0.06] text-[#171717] dark:text-[#ededed] hover:bg-red-500/[0.1]"
                              : "text-[#171717] dark:text-[#ededed] hover:bg-[#f4f4f5] dark:hover:bg-[#232325]"
                          }`}
                        >
                          <div className="w-7 h-7 rounded-[6px] bg-[#f4f4f5] dark:bg-[#232325] flex items-center justify-center shrink-0 mt-0.5">
                            <Icon
                              className={`w-4 h-4 ${
                                active
                                  ? "text-[#059669] dark:text-[#10b981]"
                                  : itemUnread > 0
                                  ? "text-[#dc2626] dark:text-[#f87171] animate-pulse"
                                  : "text-[#525252] dark:text-[#a1a1a6]"
                              }`}
                              strokeWidth={1.5}
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="text-[13px] font-medium truncate">
                                  {item.name}
                                </span>
                                {item.badge && (
                                  <span className="px-1.5 py-0.5 rounded-[4px] border border-emerald-600/25 dark:border-emerald-400/25 font-mono text-[10px] text-[#047857] dark:text-[#34d399]">
                                    {item.badge}
                                  </span>
                                )}
                              </div>
                              {itemUnread > 0 && (
                                <span className="relative flex items-center justify-center shrink-0">
                                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#dc2626] opacity-75" />
                                  <span className="relative min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full bg-[#dc2626] dark:bg-[#e5484d] font-mono text-[10px] font-semibold tabular-nums text-white animate-pulse">
                                    {itemUnread > 9 ? "9+" : itemUnread}
                                  </span>
                                </span>
                              )}
                            </div>
                            <p className="text-[12px] text-[#737373] dark:text-[#85858b] truncate">
                              {item.desc}
                            </p>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </nav>

        {/* Right utility controls */}
        <div className="flex items-center gap-2 shrink-0">
          {isAuthenticated && adminName && (
            <span className="hidden 2xl:inline-block font-mono text-[12px] text-[#525252] dark:text-[#a1a1a6] px-2">
              {adminName}
            </span>
          )}

          {/* Theme toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            className="w-9 h-9 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] flex items-center justify-center text-[#262626] dark:text-[#d4d4d8] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors duration-150 ease-unslop focus:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
            title={isDayMode ? "Switch to dark mode" : "Switch to light mode"}
            aria-label={isDayMode ? "Switch to dark mode" : "Switch to light mode"}
          >
            {isDayMode ? (
              <Moon className="w-4 h-4" strokeWidth={1.5} />
            ) : (
              <Sun className="w-4 h-4" strokeWidth={1.5} />
            )}
          </button>

          {/* Notifications */}
          {isAuthenticated && (
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={handleToggleNotif}
                className={`relative w-9 h-9 rounded-[8px] border flex items-center justify-center transition-colors duration-150 ease-unslop focus:outline-none focus-visible:ring-2 focus-visible:ring-[#059669] ${
                  unreadCount > 0
                    ? "border-red-500/40 bg-red-500/[0.08] text-[#dc2626] dark:border-red-400/40 dark:bg-red-500/[0.15] dark:text-[#f87171]"
                    : isNotifOpen
                    ? "border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#232325] text-[#171717] dark:text-[#ededed]"
                    : "border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] text-[#262626] dark:text-[#d4d4d8] hover:bg-[#f4f4f5] dark:hover:bg-[#232325]"
                }`}
                title="Notifications"
                aria-label="Notifications"
              >
                <Bell className={`w-4 h-4 ${unreadCount > 0 ? "animate-pulse" : ""}`} strokeWidth={1.5} />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex items-center justify-center">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#dc2626] opacity-75" />
                    <span className="relative min-w-[16px] h-4 px-1 flex items-center justify-center rounded-full bg-[#dc2626] dark:bg-[#e5484d] font-mono text-[10px] font-medium tabular-nums text-white ring-2 ring-white dark:ring-[#19191b] animate-pulse">
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  </span>
                )}
              </button>

              <AnimatePresence>
                {isNotifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    transition={{ duration: 0.16, ease: EASE }}
                    className="fixed inset-x-4 top-[68px] sm:inset-x-auto sm:top-auto sm:absolute sm:right-0 sm:mt-2 sm:w-96 rounded-[12px] bg-white dark:bg-[#19191b] border border-neutral-900/[0.1] dark:border-white/[0.1] shadow-[0_8px_24px_rgba(0,0,0,0.08)] dark:shadow-none overflow-hidden z-50"
                  >
                    <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-900/[0.08] dark:border-white/[0.08]">
                      <div className="flex items-center gap-2">
                        <h3 className="text-[13px] font-medium text-[#171717] dark:text-[#ededed]">
                          Notifications
                        </h3>
                        {unreadCount > 0 && (
                          <span className="font-mono text-[11px] tabular-nums text-[#737373] dark:text-[#85858b]">
                            {unreadCount} unread
                          </span>
                        )}
                      </div>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={handleMarkAllRead}
                          className="text-[12px] font-medium text-[#059669] dark:text-[#10b981] hover:underline flex items-center gap-1"
                        >
                          <CheckCheck className="w-3.5 h-3.5" strokeWidth={1.5} />
                          Mark all read
                        </button>
                      )}
                    </div>

                    <div className="max-h-80 overflow-y-auto divide-y divide-neutral-900/[0.06] dark:divide-white/[0.06]">
                      {notifLoading ? (
                        <div className="py-8 text-center text-[#737373] dark:text-[#85858b] text-[13px]">
                          Loading notifications
                        </div>
                      ) : notifications.length === 0 ? (
                        <div className="py-8 text-center text-[#737373] dark:text-[#85858b] text-[13px]">
                          No notifications yet
                        </div>
                      ) : (
                        notifications.map((notif) => (
                          <div
                            key={notif._id}
                            onClick={() => handleNotificationClick(notif)}
                            className={`px-4 py-3 cursor-pointer hover:bg-[#f4f4f5]/60 dark:hover:bg-[#232325] transition-colors duration-150 flex items-start justify-between gap-3 ${
                              !notif.isRead
                                ? "bg-emerald-500/[0.04] dark:bg-emerald-500/[0.06]"
                                : ""
                            }`}
                          >
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                {!notif.isRead && (
                                  <span className="w-1.5 h-1.5 rounded-full bg-[#059669] dark:bg-[#10b981] shrink-0" />
                                )}
                                <h4 className="text-[13px] font-medium text-[#171717] dark:text-[#ededed] truncate">
                                  {notif.title || "System notice"}
                                </h4>
                              </div>
                              <p className="text-[12px] text-[#525252] dark:text-[#a1a1a6] mt-1 line-clamp-2">
                                {notif.message}
                              </p>
                              <span className="font-mono text-[11px] tabular-nums text-[#737373] dark:text-[#85858b] mt-1.5 block">
                                {new Date(notif.createdAt).toLocaleTimeString([], {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                  month: "short",
                                  day: "numeric",
                                })}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => handleDeleteNotif(e, notif._id)}
                              className="text-[#737373] hover:text-[#dc2626] dark:text-[#85858b] dark:hover:text-[#e5484d] p-1 rounded-[6px] transition-colors duration-150"
                              title="Delete"
                              aria-label="Delete notification"
                            >
                              <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* Desktop Logout */}
          {isAuthenticated && (
            <button
              type="button"
              onClick={handleLogout}
              className="hidden xl:flex items-center gap-1.5 h-9 px-3 rounded-[8px] text-[13px] font-medium text-[#262626] dark:text-[#d4d4d8] hover:text-[#dc2626] dark:hover:text-[#e5484d] bg-[#fafafa] dark:bg-[#141415] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] border border-neutral-900/[0.08] dark:border-white/[0.08] transition-colors duration-150 ease-unslop focus:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]"
            >
              <LogOut className="w-4 h-4" strokeWidth={1.5} />
              <span>Log out</span>
            </button>
          )}

          {/* Mobile / Tablet menu button */}
          <button
            type="button"
            className="relative xl:hidden w-9 h-9 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] flex items-center justify-center text-[#262626] dark:text-[#d4d4d8] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors duration-150"
            onClick={() => setIsMobileOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" strokeWidth={1.5} />
            {(unreadCount > 0 || chatUnreadCount > 0) && (
              <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#dc2626] opacity-85" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#dc2626]" />
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Drawer */}
      <AnimatePresence>
        {isMobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.4 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16, ease: EASE }}
              className="fixed inset-0 bg-black z-40"
              onClick={() => setIsMobileOpen(false)}
            />

            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.18, ease: EASE }}
              style={{ willChange: "transform" }}
              className="fixed top-0 right-0 w-[85vw] max-w-80 h-full z-50 bg-[#fafafa] dark:bg-[#141415] border-l border-neutral-900/[0.08] dark:border-white/[0.08] p-4 flex flex-col justify-between overflow-y-auto"
            >
              <div>
                <div className="flex justify-between items-center pb-4 border-b border-neutral-900/[0.08] dark:border-white/[0.08]">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-[14px] font-medium text-[#171717] dark:text-[#ededed]">
                        {isSuperAdmin ? "Super admin" : "Admin console"}
                      </h2>
                    </div>
                    {adminName && (
                      <p className="font-mono text-[12px] text-[#737373] dark:text-[#85858b] mt-0.5">
                        {adminName}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsMobileOpen(false)}
                    className="w-8 h-8 rounded-[8px] flex items-center justify-center text-[#525252] dark:text-[#a1a1a6] hover:bg-neutral-900/[0.05] dark:hover:bg-white/[0.06]"
                    aria-label="Close menu"
                  >
                    <X className="w-4 h-4" strokeWidth={1.5} />
                  </button>
                </div>

                <div className="mt-6">
                  <div className="text-[12px] text-[#737373] dark:text-[#85858b] px-2.5 mb-2">
                    Main navigation
                  </div>
                  <div className="space-y-0.5">
                    {primaryLinks.map((link) => {
                      const Icon = link.icon;
                      const active = location.pathname === link.to;
                      const routeUnread = getRouteUnreadCount(link.to);
                      const showAlert = routeUnread > 0;
                      return (
                        <Link
                          key={link.name}
                          to={link.to}
                          onClick={() => setIsMobileOpen(false)}
                          className={`h-9 px-2.5 rounded-[8px] flex items-center justify-between gap-2.5 text-[14px] font-medium transition-colors duration-150 ${
                            active
                              ? "bg-[#059669] text-white dark:bg-[#10b981] dark:text-[#0b0d0c]"
                              : showAlert
                              ? "bg-red-500/[0.08] text-[#dc2626] dark:bg-red-500/[0.15] dark:text-[#f87171]"
                              : "text-[#262626] dark:text-[#d4d4d8] hover:bg-neutral-900/[0.04] dark:hover:bg-white/[0.04]"
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <Icon
                              className={`w-4 h-4 shrink-0 ${
                                active
                                  ? "text-white dark:text-[#0b0d0c]"
                                  : showAlert
                                  ? "text-[#dc2626] dark:text-[#f87171] animate-pulse"
                                  : "text-[#525252] dark:text-[#a1a1a6]"
                              }`}
                              strokeWidth={1.5}
                            />
                            <span>{link.name}</span>
                          </span>
                          {showAlert && (
                            <span className="relative flex items-center justify-center">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#dc2626] opacity-75" />
                              <span className="relative min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full bg-[#dc2626] dark:bg-[#e5484d] font-mono text-[10px] font-semibold tabular-nums text-white animate-pulse">
                                {routeUnread > 9 ? "9+" : routeUnread}
                              </span>
                            </span>
                          )}
                        </Link>
                      );
                    })}
                  </div>

                  <div className="text-[12px] text-[#737373] dark:text-[#85858b] px-2.5 mt-6 mb-2">
                    Management and oversight
                  </div>
                  <div className="space-y-0.5">
                    {secondaryLinks.map((link) => {
                      const Icon = link.icon;
                      const active = location.pathname === link.to;
                      const routeUnread = getRouteUnreadCount(link.to);
                      const showAlert = routeUnread > 0;
                      return (
                        <Link
                          key={link.name}
                          to={link.to}
                          onClick={() => setIsMobileOpen(false)}
                          className={`h-9 px-2.5 rounded-[8px] flex items-center justify-between gap-2.5 text-[14px] font-medium transition-colors duration-150 ${
                            active
                              ? "bg-[#059669] text-white dark:bg-[#10b981] dark:text-[#0b0d0c]"
                              : showAlert
                              ? "bg-red-500/[0.08] text-[#dc2626] dark:bg-red-500/[0.15] dark:text-[#f87171]"
                              : "text-[#262626] dark:text-[#d4d4d8] hover:bg-neutral-900/[0.04] dark:hover:bg-white/[0.04]"
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <Icon
                              className={`w-4 h-4 shrink-0 ${
                                active
                                  ? "text-white dark:text-[#0b0d0c]"
                                  : showAlert
                                  ? "text-[#dc2626] dark:text-[#f87171] animate-pulse"
                                  : "text-[#525252] dark:text-[#a1a1a6]"
                              }`}
                              strokeWidth={1.5}
                            />
                            <span className="truncate">{link.name}</span>
                          </span>
                          {showAlert && (
                            <span className="relative flex items-center justify-center shrink-0">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#dc2626] opacity-75" />
                              <span className="relative min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full bg-[#dc2626] dark:bg-[#e5484d] font-mono text-[10px] font-semibold tabular-nums text-white animate-pulse">
                                {routeUnread > 9 ? "9+" : routeUnread}
                              </span>
                            </span>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>

              {isAuthenticated && (
                <div className="pt-4 border-t border-neutral-900/[0.08] dark:border-white/[0.08] mt-6">
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileOpen(false);
                      handleLogout();
                    }}
                    className="w-full h-10 flex items-center justify-center gap-2 text-[#dc2626] dark:text-[#e5484d] bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] rounded-[8px] font-medium text-[13px] transition-colors duration-150"
                  >
                    <LogOut className="w-4 h-4" strokeWidth={1.5} />
                    <span>Log out</span>
                  </button>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}
