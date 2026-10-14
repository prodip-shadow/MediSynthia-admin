// src/components/AdminNavbar.jsx
import React, { useState, useEffect, useRef } from "react";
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
  Sparkles,
  ShieldCheck,
  FileCheck,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useTheme } from "../contexts/ThemeContext.jsx";
import { useAuth } from "../hooks/useAuth.js";
import Swal from "sweetalert2";

export default function AdminNavbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isDayMode } = useTheme();

  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const moreRef = useRef(null);

  const { isAuthenticated, admin, logout } = useAuth();
  const adminName =
    admin?.username || admin?.name || localStorage.getItem("adminName") || "";
  const adminRole = admin?.role || localStorage.getItem("role") || "admin";
  const isSuperAdmin = adminRole === "super_admin";

  const MotionLink = motion(Link);

  // Close dropdown when clicked outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (moreRef.current && !moreRef.current.contains(e.target)) {
        setIsMoreOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    const result = await Swal.fire({
      title: "Confirm Logout",
      text: "Are you sure you want to log out of the admin panel?",
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#10b981",
      cancelButtonColor: "#ef4444",
      confirmButtonText: "Yes, Logout",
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

  // Primary desktop links
  const primaryLinks = [
    {
      name: "Dashboard",
      to: "/dashboard",
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
    {
      name: "Products",
      to: "/products-list",
      icon: <Pill className="w-4 h-4" />,
    },
    {
      name: "Orders",
      to: "/orders-list",
      icon: <ShoppingBag className="w-4 h-4" />,
    },
    {
      name: "Retailers",
      to: "/retailers",
      icon: <Store className="w-4 h-4" />,
    },
    {
      name: "B2B Requisitions",
      to: "/requisitions",
      icon: <FileSpreadsheet className="w-4 h-4" />,
    },
    {
      name: "Coupons",
      to: "/coupons",
      icon: <Ticket className="w-4 h-4" />,
    },
  ];

  // Secondary items in "More" dropdown
  const secondaryLinks = [
    {
      name: "Medicine Applications",
      to: "/medicine-applications",
      icon: <FileCheck className="w-4 h-4 text-teal-600" />,
      desc: "Review store medicine listing requests",
    },
    {
      name: "Admins Management",
      to: "/admins-list",
      icon: <ShieldAlert className="w-4 h-4 text-emerald-600" />,
      desc: isSuperAdmin ? "2FA Super Admin Controls" : "View Admin Staff",
      badge: isSuperAdmin ? "Super Admin" : null,
    },
    {
      name: "Registered Users",
      to: "/users-list",
      icon: <Users className="w-4 h-4 text-blue-600" />,
      desc: "View and manage customer accounts",
    },
    {
      name: "Prescriptions",
      to: "/prescription-uploaded",
      icon: <FileText className="w-4 h-4 text-purple-600" />,
      desc: "Uploaded customer prescriptions",
    },
    {
      name: "Banners / Carousel",
      to: "/carousel",
      icon: <Sparkles className="w-4 h-4 text-amber-500" />,
      desc: "Promotional hero banners",
    },
    {
      name: "Messenger Chat",
      to: "/messenger",
      icon: <MessageCircle className="w-4 h-4 text-cyan-600" />,
      desc: "Live customer chat inquiries",
    },
    {
      name: "Categories",
      to: "/catagories",
      icon: <Layers className="w-4 h-4 text-emerald-600" />,
      desc: "Manage main product categories",
    },
    {
      name: "Subcategories",
      to: "/sub-category",
      icon: <Layers className="w-4 h-4 text-indigo-600" />,
      desc: "Add & manage medicine subcategories",
    },
  ];

  return (
    <nav
      className={`fixed top-0 w-full z-50 backdrop-blur-md shadow-sm transition-all duration-300 ${
        isDayMode
          ? "bg-white/95 border-b border-gray-100"
          : "bg-gray-900/95 border-b border-gray-800"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 py-2.5 flex justify-between items-center">
        {/* Logo */}
        <Link
          to="/dashboard"
          className="text-lg font-bold flex items-center gap-2"
        >
          <span className="bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 bg-clip-text text-transparent font-black tracking-tight text-xl">
            MediSynthia
          </span>

          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
              isSuperAdmin
                ? "bg-amber-100 text-amber-900 border-amber-300"
                : "bg-emerald-100 text-emerald-800 border-emerald-200"
            }`}
          >
            {isSuperAdmin ? "Super Admin" : "Admin Panel"}
          </span>
        </Link>

        {/* Desktop Navbar Links */}
        <div className="hidden lg:flex items-center gap-1">
          {primaryLinks.map((link) => {
            const isActive = location.pathname === link.to;
            return (
              <Link
                key={link.name}
                to={link.to}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200 ${
                  isActive
                    ? "bg-emerald-600 text-white shadow-sm"
                    : isDayMode
                      ? "text-gray-700 hover:text-emerald-700 hover:bg-emerald-50"
                      : "text-gray-300 hover:text-emerald-400 hover:bg-gray-800"
                }`}
              >
                {link.icon}
                {link.name}
              </Link>
            );
          })}

          {/* More Dropdown */}
          <div className="relative" ref={moreRef}>
            <button
              onClick={() => setIsMoreOpen(!isMoreOpen)}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                isMoreOpen
                  ? "bg-gray-100 text-emerald-700"
                  : "text-gray-700 hover:bg-gray-100"
              }`}
            >
              <span>More</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  isMoreOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            <AnimatePresence>
              {isMoreOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-2xl border border-gray-100 py-2 z-50 overflow-hidden"
                >
                  <div className="px-3 py-1.5 border-b border-gray-100 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                    System & Operations
                  </div>
                  <div className="py-1">
                    {secondaryLinks.map((item) => (
                      <Link
                        key={item.name}
                        to={item.to}
                        onClick={() => setIsMoreOpen(false)}
                        className={`flex items-start gap-3 px-3 py-2 hover:bg-emerald-50/80 transition ${
                          location.pathname === item.to
                            ? "bg-emerald-50 text-emerald-700"
                            : "text-gray-800"
                        }`}
                      >
                        <div className="p-1.5 bg-gray-100 rounded-lg mt-0.5">
                          {item.icon}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-semibold">
                              {item.name}
                            </span>
                            {item.badge && (
                              <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-100 text-amber-800">
                                {item.badge}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-gray-400 truncate">
                            {item.desc}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Right Logout & User Info */}
        <div className="hidden lg:flex items-center gap-3">
          {isAuthenticated && (
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50 transition border border-red-200"
            >
              <LogOut className="w-3.5 h-3.5" /> Logout
            </button>
          )}
        </div>

        {/* Mobile Hamburger Button */}
        <button
          className="lg:hidden p-2 text-gray-600 hover:text-gray-900"
          onClick={() => setIsMobileOpen(true)}
          aria-label="Open menu"
        >
          <Menu className="w-6 h-6" />
        </button>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {isMobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black z-40"
              onClick={() => setIsMobileOpen(false)}
            />

            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="fixed top-0 right-0 w-80 h-full z-50 bg-white p-5 flex flex-col justify-between shadow-2xl overflow-y-auto"
            >
              <div>
                <div className="flex justify-between items-center pb-4 border-b border-gray-100 mb-4">
                  <div>
                    <h2 className="text-base font-bold text-gray-900">
                      {isSuperAdmin ? "Super Admin Panel" : "Admin Panel"}
                    </h2>
                    {adminName && (
                      <p className="text-xs text-gray-400">
                        Logged in as {adminName}
                      </p>
                    )}
                  </div>
                  <button
                    onClick={() => setIsMobileOpen(false)}
                    className="p-1.5 hover:bg-gray-100 rounded-full text-gray-500"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-1">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-gray-400 px-2 py-1">
                    Main Navigation
                  </div>
                  {primaryLinks.map((link) => (
                    <Link
                      key={link.name}
                      to={link.to}
                      onClick={() => setIsMobileOpen(false)}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition ${
                        location.pathname === link.to
                          ? "bg-emerald-600 text-white"
                          : "text-gray-700 hover:bg-gray-100"
                      }`}
                    >
                      {link.icon}
                      {link.name}
                    </Link>
                  ))}

                  <div className="text-[11px] font-bold uppercase tracking-wider text-gray-400 px-2 pt-4 pb-1">
                    Management & Oversight
                  </div>
                  {secondaryLinks.map((link) => (
                    <Link
                      key={link.name}
                      to={link.to}
                      onClick={() => setIsMobileOpen(false)}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition ${
                        location.pathname === link.to
                          ? "bg-emerald-600 text-white"
                          : "text-gray-700 hover:bg-gray-100"
                      }`}
                    >
                      {link.icon}
                      {link.name}
                    </Link>
                  ))}
                </div>
              </div>

              {isAuthenticated && (
                <div className="pt-4 border-t border-gray-100 mt-6">
                  <button
                    onClick={() => {
                      setIsMobileOpen(false);
                      handleLogout();
                    }}
                    className="w-full flex items-center justify-center gap-2 text-red-600 bg-red-50 hover:bg-red-100 py-2.5 rounded-xl font-semibold text-sm transition"
                  >
                    <LogOut className="w-4 h-4" /> Logout
                  </button>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </nav>
  );
}
