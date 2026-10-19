// ProductsPage.jsx
import React, { useEffect, useState, useCallback } from "react";
import { motion } from 'framer-motion';
import { useNavigate } from "react-router-dom";
import { adminApi, API_URL } from "../api/adminApi";
import {
  Loader2, Search, RefreshCcw, Trash2, Edit, Pill,
  Plus, X, Image as ImageIcon, Package
} from "lucide-react";
import toast from "react-hot-toast";
import { toast as toastify } from "react-toastify";
import Swal from "sweetalert2";
import CreateProductForm from "../components/CreateProductForm";

const statColorMap = {
  All: "bg-white text-gray-700 hover:bg-gray-50",
  Available: "bg-white text-emerald-700 hover:bg-emerald-50",
  Unavailable: "bg-white text-red-700 hover:bg-red-50",
};

const StatCard = ({ title, value, isActive, onClick }) => (
  <button
    onClick={onClick}
    className={`w-full p-4 rounded-xl shadow-sm flex flex-col items-center transition-all duration-300 transform hover:scale-[1.02]
      ${isActive ? "ring-2 ring-emerald-500" : ""}
      ${statColorMap[title] || "bg-white text-gray-700 hover:bg-gray-50"}`}
  >
    <p className="text-sm font-medium">{title}</p>
    <h2 className="text-2xl font-bold mt-1">{value}</h2>
  </button>
);

const Modal = ({ isOpen, onClose, title, children, size = "lg" }) => {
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
          <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-full transition-colors">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>
        <div className="overflow-y-auto p-6 flex-1">{children}</div>
      </motion.div>
    </div>
  );
};

const ProductsPage = () => {
  const [products, setProducts] = useState([]);
  const [page, setPage] = useState(1);
  const [limit] = useState(100);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [totalPages, setTotalPages] = useState(1);
  const [showAddModal, setShowAddModal] = useState(false);
  const [togglingId, setTogglingId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [filterAvailability, setFilterAvailability] = useState("All");
 
  const navigate = useNavigate();

  // Wrapped in useCallback to prevent infinite loops in useEffect
  const fetchProduct = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.getProducts({ page, limit });
      setProducts(res.data.products || []);
      setTotalPages(res.data.totalPages || 1);
    } catch (err) {
      console.error("Fetch product failed", err?.response || err);
      toast.error("Failed to fetch products");
    } finally {
      setLoading(false);
    }
  }, [page, limit]);
  const getPageNumbers = () => {
  const pages = [];
  const maxVisiblePages = 5; // How many buttons to show at once

  if (totalPages <= maxVisiblePages) {
    for (let i = 1; i <= totalPages; i++) pages.push(i);
  } else {
    // Always show page 1
    pages.push(1);

    if (page > 3) pages.push("...");

    // Show pages around the current page
    const start = Math.max(2, page - 1);
    const end = Math.min(totalPages - 1, page + 1);

    for (let i = start; i <= end; i++) {
      if (!pages.includes(i)) pages.push(i);
    }

    if (page < totalPages - 2) pages.push("...");

    // Always show last page
    if (!pages.includes(totalPages)) pages.push(totalPages);
  }
  return pages;
};

  const searchProduct = async (query) => {
    if (!query.trim()) {
      fetchProduct();
      return;
    }
    setLoading(true);
    try {
      const res = await adminApi.searchProducts(query);
      if (res.data.products) {
        setProducts(res.data.products);
        setTotalPages(res.data.totalPages || 1);
      } else {
        setProducts([]);
      }
    } catch (err) {
      console.error("Search failed", err?.response || err);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      if (search.trim()) {
        searchProduct(search);
      } else {
        fetchProduct();
      }
    }, 300); // Small debounce for typing

    return () => clearTimeout(delayDebounceFn);
  }, [search, fetchProduct]);

  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: "Delete Product?",
      text: "Are you sure you want to permanently delete this product? This action cannot be undone.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Yes, Delete",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    try {
      setLoading(true);
      await adminApi.deleteProduct(id);
      Swal.fire({
        title: "Deleted!",
        text: "Product deleted successfully.",
        icon: "success",
        confirmButtonColor: "#10b981",
      });
      toastify.success("Product deleted successfully");
      fetchProduct();
    } catch (err) {
      console.error("Delete failed", err?.response || err);
      toastify.error("Failed to delete product");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleAvailability = async (id, current) => {
    try {
      setTogglingId(id);
      const res = await adminApi.toggleAvailability(id);
      const updated = res?.data?.product || res?.data;
      
      if (updated) {
        setProducts((prev) =>
          prev.map((p) => (p._id === id || p.id === id ? { ...p, isAvailable: !current } : p))
        );
        toast.success(!current ? "Marked Available" : "Marked Unavailable");
      }
    } catch (err) {
      toast.error("Failed to update availability");
    } finally {
      setTogglingId(null);
    }
  };

  const handleEdit = (p) => {
    setEditingId(p._id || p.id);
    setShowAddModal(true);
  };

  const filteredProducts = products.filter(p => {
    if (filterAvailability === "Available") return p.isAvailable;
    if (filterAvailability === "Unavailable") return !p.isAvailable;
    return true;
  });

  const stats = [
    { label: "All", value: products.length },
    { label: "Available", value: products.filter(p => p.isAvailable).length },
    { label: "Unavailable", value: products.filter(p => !p.isAvailable).length },
  ];

  return (
    <section className="mx-auto mt-6 px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6 rounded-2xl bg-gradient-to-r from-emerald-600 to-emerald-500 p-6 text-white shadow-lg"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex flex-col">
            <div className="flex items-center gap-3">
              <Pill className="h-8 w-8" />
              <h1 className="text-2xl font-semibold"> Products</h1>
            </div>
            <p className="text-white/80 text-sm mt-1">Manage your pharmacy inventory</p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search product..."
              className="w-full rounded-lg bg-white/90 pl-9 pr-12 py-2 text-gray-800 focus:outline-none focus:ring-2 focus:ring-white"
            />
            {search && (
              <button 
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => { setEditingId(null); setShowAddModal(true); }}
              className="flex items-center gap-2 bg-white text-emerald-600 px-4 py-2 rounded-lg font-medium shadow-sm"
            >
              <Plus size={18} /> Add
            </button>
            <button onClick={fetchProduct} className="p-2 bg-white/20 rounded-lg hover:bg-white/30 transition">
              <RefreshCcw size={18} />
            </button>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {stats.map(({ label, value }) => (
          <StatCard
            key={label}
            title={label}
            value={value}
            isActive={filterAvailability === label}
            onClick={() => setFilterAvailability(label)}
          />
        ))}
        <div className="bg-white rounded-xl p-4 shadow-sm flex flex-col items-center justify-center border border-gray-100">
          <p className="text-sm text-gray-500">Page</p>
          <p className="text-2xl font-bold text-gray-800">{page} / {totalPages}</p>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">
        {loading ? (
          <div className="flex justify-center items-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
          </div>
        ) : (
          <table className="min-w-full text-sm text-gray-700">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="px-6 py-4 text-left font-semibold">#</th>
                <th className="px-6 py-4 text-left font-semibold">Image</th>
                <th className="px-6 py-4 text-left font-semibold">Product</th>
                <th className="px-6 py-4 text-left font-semibold">Price</th>
                <th className="px-6 py-4 text-left font-semibold">Audit / Editor</th>
                <th className="px-6 py-4 text-left font-semibold">Actions</th>
                <th className="px-6 py-4 text-left font-semibold">Status</th>
                <th className="px-6 py-4 text-left font-semibold">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan="8" className="text-center py-20 text-gray-400">
                    <Package className="mx-auto w-12 h-12 mb-2 opacity-20" />
                    No products found.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p, idx) => (
                  <tr key={p._id || p.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-6 py-4 text-gray-400">{(page - 1) * limit + idx + 1}</td>
                    <td className="px-6 py-4">
                      <div className="w-12 h-12 bg-gray-100 rounded-lg overflow-hidden flex items-center justify-center">
                        {p.productImgUrl ? (
                          <img 
                            src={p.productImgUrl.startsWith('http') ? p.productImgUrl : `${API_URL}${p.productImgUrl}`} 
                            alt="" 
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <ImageIcon className="text-gray-300 w-5 h-5" />
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-semibold text-gray-900">{p.productName}</div>
                      <div className="text-xs text-gray-500 uppercase">{p.productGeneric}</div>
                    </td>
                    <td className="px-6 py-4">
                      {p.priceInfo ? (
                        <div>
                          <div className="font-bold">৳{p.priceInfo.effectivePrice}</div>
                          {p.priceInfo.discountPercentage > 0 && (
                            <div className="text-[10px] text-emerald-600">-{p.priceInfo.discountPercentage}%</div>
                          )}
                        </div>
                      ) : `৳${p.productPrice || 0}`}
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-xs text-gray-700">
                        <span className="text-gray-400">Created: </span>
                        <span className="font-semibold text-gray-800">
                          {p.storeOwner?.shopName ? `${p.storeOwner.shopName} (Retailer)` : (p.createdBy?.username || p.createdBy?.name || "Central Admin")}
                        </span>
                      </div>
                      {(p.updatedBy || p.storeOwner) && (
                        <div className="text-[11px] text-gray-500">
                          <span className="text-gray-400">Updated: </span>
                          <span>{p.updatedBy?.username || p.updatedBy?.name || (p.storeOwner ? `${p.storeOwner.shopName} (Retailer)` : "Central Admin")}</span>
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-3">
                        <button onClick={() => handleEdit(p)} className="text-blue-500 hover:text-blue-700">
                          <Edit size={18} />
                        </button>
                        <button onClick={() => handleDelete(p._id || p.id)} className="text-red-400 hover:text-red-600">
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <button
                        disabled={togglingId === (p._id || p.id)}
                        onClick={() => handleToggleAvailability(p._id || p.id, p.isAvailable)}
                        className={`relative w-10 h-5 rounded-full transition-colors ${p.isAvailable ? 'bg-emerald-500' : 'bg-gray-300'}`}
                      >
                        <div className={`absolute top-1 left-1 bg-white w-3 h-3 rounded-full transition-transform ${p.isAvailable ? 'translate-x-5' : 'translate-x-0'}`} />
                      </button>
                    </td>
                    <td className="px-6 py-4">
                      <button onClick={() => navigate(`/product/${p._id || p.id}`)} className="text-emerald-600 font-medium">
                        View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination - Hide when searching */}
{!search.trim() && (
  <div className="mt-8 flex flex-col sm:flex-row justify-between items-center gap-4 bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
    <p className="text-sm text-gray-500">
      Showing <span className="font-semibold text-gray-800">{(page - 1) * limit + 1}</span> to{" "}
      <span className="font-semibold text-gray-800">
        {Math.min(page * limit, products.length + (page - 1) * limit)}
      </span>{" "}
      of <span className="font-semibold text-gray-800">{totalPages * limit}</span> products
    </p>

    <div className="flex items-center gap-2">
      <button
        onClick={() => setPage((p) => Math.max(p - 1, 1))}
        disabled={page === 1}
        className="p-2 border rounded-lg hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
      >
        Previous {/* Or use a ChevronLeft icon */}
      </button>

      <div className="flex items-center gap-1">
        {getPageNumbers().map((n, idx) => (
          <button
            key={idx}
            onClick={() => typeof n === "number" && setPage(n)}
            disabled={n === "..."}
            className={`min-w-[40px] h-10 rounded-lg text-sm font-medium transition-all
              ${n === page 
                ? "bg-emerald-600 text-white shadow-md shadow-emerald-200" 
                : n === "..." 
                ? "text-gray-400 cursor-default" 
                : "text-gray-600 hover:bg-emerald-50 hover:text-emerald-600 border border-transparent"
              }`}
          >
            {n}
          </button>
        ))}
      </div>

      <button
        onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
        disabled={page === totalPages}
        className="p-2 border rounded-lg hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
      >
        Next {/* Or use a ChevronRight icon */}
      </button>
    </div>
  </div>
)}

      <Modal
        isOpen={showAddModal}
        onClose={() => { setShowAddModal(false); setEditingId(null); }}
        title={editingId ? "Update Product" : "Add New Product"}
      >
        <CreateProductForm
          initialData={editingId ? products.find(p => (p._id || p.id) === editingId) : null}
          isEditing={!!editingId}
          onSuccess={() => {
            setShowAddModal(false);
            setEditingId(null);
            fetchProduct(); // Fixed
          }}
          onCancel={() => { setShowAddModal(false); setEditingId(null); }}
        />
      </Modal>
    </section>
  );
};

export default ProductsPage;