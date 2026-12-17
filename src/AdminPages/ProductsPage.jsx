// ProductsPage.jsx
import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { adminApi, API_URL } from "../api/adminApi";
import {
  Loader2,
  Search,
  RefreshCcw,
  Trash2,
  Edit,
  Plus,
  X,
  Image as ImageIcon,
  Package,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import toast from "react-hot-toast";
import Swal from "sweetalert2";
import { DrawerShell } from "../components/AdminUI.jsx";
import CreateProductForm from "../components/CreateProductForm.jsx";

const ProductsPage = () => {
  const [products, setProducts] = useState([]);
  const [page, setPage] = useState(1);
  const [limit] = useState(100);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [totalPages, setTotalPages] = useState(1);
  const [totalProducts, setTotalProducts] = useState(0);
  const [togglingId, setTogglingId] = useState(null);
  const [filterAvailability, setFilterAvailability] = useState("All");
  const [showAddDrawer, setShowAddDrawer] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const navigate = useNavigate();

  const fetchProduct = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.getProducts({ page, limit });
      const fetched = res.data.products || [];
      setProducts(fetched);
      setTotalPages(res.data.totalPages || 1);
      setTotalProducts(res.data.totalProducts ?? fetched.length);
    } catch (err) {
      if (import.meta.env.DEV) {
        console.error("Fetch product failed", err?.response || err);
      }
      toast.error("Failed to fetch products");
    } finally {
      setLoading(false);
    }
  }, [page, limit]);

  const getPageNumbers = () => {
    const pages = [];
    const maxVisiblePages = 5;

    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (page > 3) pages.push("...");

      const start = Math.max(2, page - 1);
      const end = Math.min(totalPages - 1, page + 1);

      for (let i = start; i <= end; i++) {
        if (!pages.includes(i)) pages.push(i);
      }

      if (page < totalPages - 2) pages.push("...");
      if (!pages.includes(totalPages)) pages.push(totalPages);
    }
    return pages;
  };

  const searchProduct = useCallback(async (query) => {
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
        setTotalProducts(res.data.totalProducts ?? res.data.products.length);
      } else {
        setProducts([]);
        setTotalProducts(0);
      }
    } catch (err) {
      if (import.meta.env.DEV) {
        console.error("Search failed", err?.response || err);
      }
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [fetchProduct]);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      if (search.trim()) {
        searchProduct(search);
      } else {
        fetchProduct();
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [search, fetchProduct, searchProduct]);

  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: "Delete product",
      text: "Are you sure you want to permanently delete this product? This action cannot be undone.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#525252",
      confirmButtonText: "Delete",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    try {
      setLoading(true);
      await adminApi.deleteProduct(id);
      Swal.fire({
        title: "Deleted",
        text: "Product deleted successfully.",
        icon: "success",
        confirmButtonColor: "#059669",
      });
      toast.success("Product deleted successfully");
      fetchProduct();
    } catch (err) {
      if (import.meta.env.DEV) {
        console.error("Delete failed", err?.response || err);
      }
      toast.error("Failed to delete product");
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
          prev.map((p) =>
            p._id === id || p.id === id ? { ...p, isAvailable: !current } : p
          )
        );
        toast.success(!current ? "Marked available" : "Marked unavailable");
      }
    } catch {
      toast.error("Failed to update availability");
    } finally {
      setTogglingId(null);
    }
  };

  const handleEdit = (p) => {
    setEditingId(p._id || p.id);
    setShowAddDrawer(true);
  };

  const filteredProducts = products.filter((p) => {
    if (filterAvailability === "Available") return p.isAvailable;
    if (filterAvailability === "Unavailable") return !p.isAvailable;
    return true;
  });

  const filterTabs = [
    { label: "All", value: totalProducts },
    {
      label: "Available",
      value: products.filter((p) => p.isAvailable).length,
    },
    {
      label: "Unavailable",
      value: products.filter((p) => !p.isAvailable).length,
    },
  ];

  return (
    <section className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 py-6 sm:py-8">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-[24px] sm:text-[32px] font-medium leading-[1.15] tracking-[-0.02em] text-[#171717] dark:text-[#ededed]">
            Products
          </h1>
          <p className="text-[14px] text-[#525252] dark:text-[#a1a1a6] mt-1.5">
            Manage pharmacy catalog, pricing, and stock availability
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search
              className="w-4 h-4 text-[#737373] dark:text-[#85858b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={1.5}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search"
              className="w-full h-9 pl-9 pr-8 rounded-[8px] bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[13px] text-[#171717] dark:text-[#ededed] placeholder-[#737373] dark:placeholder-[#85858b] focus:outline-none focus:ring-2 focus:ring-[#059669]"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#737373] hover:text-[#171717] dark:text-[#85858b] dark:hover:text-[#ededed]"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              setShowAddDrawer(true);
            }}
            className="h-9 px-3.5 rounded-[8px] bg-[#171717] dark:bg-[#ededed] text-white dark:text-[#141415] text-[13px] font-medium flex items-center gap-1.5 hover:opacity-90 transition-opacity duration-150 ease-unslop"
          >
            <Plus className="w-4 h-4" strokeWidth={1.5} />
            <span>Add product</span>
          </button>

          <button
            type="button"
            onClick={fetchProduct}
            className="w-9 h-9 rounded-[8px] bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] flex items-center justify-center text-[#525252] dark:text-[#a1a1a6] hover:text-[#171717] dark:hover:text-[#ededed] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors duration-150"
            title="Refresh"
            aria-label="Refresh products"
          >
            <RefreshCcw className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* Filter Tabs & Page Meta */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div className="inline-flex items-center p-1 rounded-[10px] bg-neutral-900/[0.04] dark:bg-white/[0.04] border border-neutral-900/[0.06] dark:border-white/[0.06] self-start">
          {filterTabs.map((tab) => {
            const active = filterAvailability === tab.label;
            return (
              <button
                key={tab.label}
                type="button"
                onClick={() => setFilterAvailability(tab.label)}
                className={`h-8 px-3 rounded-[6px] text-[13px] font-medium flex items-center gap-2 transition-colors duration-150 ease-unslop ${
                  active
                    ? "bg-white dark:bg-[#232325] text-[#171717] dark:text-[#ededed] shadow-[0_1px_2px_rgba(0,0,0,0.05)] dark:shadow-none"
                    : "text-[#525252] dark:text-[#a1a1a6] hover:text-[#171717] dark:hover:text-[#ededed]"
                }`}
              >
                <span>{tab.label}</span>
                <span className="font-mono text-[11px] tabular-nums text-[#737373] dark:text-[#85858b]">
                  {tab.value}
                </span>
              </button>
            );
          })}
        </div>

        <div className="font-mono text-[12px] tabular-nums text-[#737373] dark:text-[#85858b]">
          Page {page} of {totalPages}
          {totalPages > 1 && " · Availability counts reflect current page"}
        </div>
      </div>

      {/* Inventory Table */}
      <div className="overflow-x-auto rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b]">
        {loading ? (
          <div className="flex justify-center items-center py-20">
            <Loader2
              className="w-6 h-6 animate-spin text-[#059669] dark:text-[#10b981]"
              strokeWidth={1.5}
            />
          </div>
        ) : (
          <table className="min-w-full text-[13px] text-left">
            <thead className="bg-[#fafafa] dark:bg-[#141415] border-b border-neutral-900/[0.08] dark:border-white/[0.08]">
              <tr>
                <th className="px-4 py-3 font-medium text-[#525252] dark:text-[#a1a1a6] w-14">
                  #
                </th>
                <th className="px-4 py-3 font-medium text-[#525252] dark:text-[#a1a1a6]">
                  Product
                </th>
                <th className="px-4 py-3 font-medium text-[#525252] dark:text-[#a1a1a6] text-right">
                  Price
                </th>
                <th className="px-4 py-3 font-medium text-[#525252] dark:text-[#a1a1a6]">
                  Audit
                </th>
                <th className="px-4 py-3 font-medium text-[#525252] dark:text-[#a1a1a6]">
                  Availability
                </th>
                <th className="px-4 py-3 font-medium text-[#525252] dark:text-[#a1a1a6] text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-900/[0.06] dark:divide-white/[0.06]">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td
                    colSpan="6"
                    className="text-center py-16 text-[#737373] dark:text-[#85858b]"
                  >
                    <Package
                      className="mx-auto w-8 h-8 mb-2 opacity-40"
                      strokeWidth={1.5}
                    />
                    <p className="text-[13px]">No products found</p>
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p, idx) => (
                  <tr
                    key={p._id || p.id}
                    className="hover:bg-[#f4f4f5]/60 dark:hover:bg-[#232325] transition-colors duration-150"
                  >
                    <td className="px-4 py-3 font-mono text-[12px] tabular-nums text-[#737373] dark:text-[#85858b]">
                      {(page - 1) * limit + idx + 1}
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-[#f4f4f5] dark:bg-[#232325] rounded-[8px] border border-neutral-900/[0.06] dark:border-white/[0.06] overflow-hidden flex items-center justify-center shrink-0">
                          {p.productImgUrl ? (
                            <img
                              src={
                                p.productImgUrl.startsWith("http")
                                  ? p.productImgUrl
                                  : `${API_URL}${p.productImgUrl}`
                              }
                              alt={p.productName || "Product"}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <ImageIcon
                              className="text-[#737373] dark:text-[#85858b] w-4 h-4"
                              strokeWidth={1.5}
                            />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="font-medium text-[#171717] dark:text-[#ededed] truncate max-w-[260px]">
                            {p.productName}
                          </div>
                          <div className="text-[12px] text-[#737373] dark:text-[#85858b] truncate max-w-[260px]">
                            {p.productGeneric || "—"}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      {p.priceInfo ? (
                        <div>
                          <div className="font-medium text-[#171717] dark:text-[#ededed]">
                            ৳{p.priceInfo.effectivePrice}
                          </div>
                          {p.priceInfo.discountPercentage > 0 && (
                            <div className="text-[11px] text-[#059669] dark:text-[#10b981]">
                              -{p.priceInfo.discountPercentage}%
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="font-medium text-[#171717] dark:text-[#ededed]">
                          ৳{p.productPrice || 0}
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3">
                      <div className="text-[12px] text-[#525252] dark:text-[#a1a1a6]">
                        <span className="text-[#737373] dark:text-[#85858b]">
                          Created:{" "}
                        </span>
                        <span className="font-medium text-[#171717] dark:text-[#ededed]">
                          {p.storeOwner?.shopName
                            ? `${p.storeOwner.shopName} (Retailer)`
                            : p.createdBy?.username ||
                              p.createdBy?.name ||
                              "Central admin"}
                        </span>
                      </div>
                      {(p.updatedBy || p.storeOwner) && (
                        <div className="text-[12px] text-[#737373] dark:text-[#85858b] mt-0.5">
                          <span>Updated: </span>
                          <span>
                            {p.updatedBy?.username ||
                              p.updatedBy?.name ||
                              (p.storeOwner
                                ? `${p.storeOwner.shopName} (Retailer)`
                                : "Central admin")}
                          </span>
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          disabled={togglingId === (p._id || p.id)}
                          onClick={() =>
                            handleToggleAvailability(
                              p._id || p.id,
                              p.isAvailable
                            )
                          }
                          aria-label={`Toggle availability for ${p.productName}`}
                          className={`relative w-9 h-5 rounded-full transition-colors duration-150 ${
                            p.isAvailable
                              ? "bg-[#059669] dark:bg-[#10b981]"
                              : "bg-neutral-300 dark:bg-neutral-700"
                          }`}
                        >
                          <span
                            className={`absolute top-0.5 left-0.5 bg-white w-4 h-4 rounded-full transition-transform duration-150 ease-unslop ${
                              p.isAvailable ? "translate-x-4" : "translate-x-0"
                            }`}
                          />
                        </button>
                        <span className="font-mono text-[12px] text-[#525252] dark:text-[#a1a1a6]">
                          {p.isAvailable ? "Available" : "Unavailable"}
                        </span>
                      </div>
                    </td>

                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            navigate(`/product/${p._id || p.id}`)
                          }
                          className="h-8 px-2.5 rounded-[6px] text-[12px] font-medium text-[#059669] dark:text-[#10b981] hover:bg-neutral-900/[0.04] dark:hover:bg-white/[0.06] transition-colors duration-150"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEdit(p)}
                          className="w-8 h-8 rounded-[6px] flex items-center justify-center text-[#525252] dark:text-[#a1a1a6] hover:text-[#171717] dark:hover:text-[#ededed] hover:bg-neutral-900/[0.04] dark:hover:bg-white/[0.06] transition-colors duration-150"
                          title="Edit"
                          aria-label="Edit product"
                        >
                          <Edit className="w-4 h-4" strokeWidth={1.5} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(p._id || p.id)}
                          className="w-8 h-8 rounded-[6px] flex items-center justify-center text-[#737373] dark:text-[#85858b] hover:text-[#dc2626] dark:hover:text-[#e5484d] hover:bg-neutral-900/[0.04] dark:hover:bg-white/[0.06] transition-colors duration-150"
                          title="Delete"
                          aria-label="Delete product"
                        >
                          <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {!search.trim() && (
        <div className="mt-6 flex flex-col sm:flex-row justify-between items-center gap-4 bg-white dark:bg-[#19191b] px-4 py-3 rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08]">
          <p className="font-mono text-[12px] tabular-nums text-[#737373] dark:text-[#85858b]">
            Showing{" "}
            <span className="text-[#171717] dark:text-[#ededed]">
              {(page - 1) * limit + 1}
            </span>{" "}
            to{" "}
            <span className="text-[#171717] dark:text-[#ededed]">
              {Math.min(page * limit, products.length + (page - 1) * limit)}
            </span>{" "}
            of{" "}
            <span className="text-[#171717] dark:text-[#ededed]">
              {totalProducts}
            </span>
          </p>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(p - 1, 1))}
              disabled={page === 1}
              className="h-8 px-2.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[13px] text-[#525252] dark:text-[#a1a1a6] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 transition-colors duration-150"
            >
              <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
              <span>Prev</span>
            </button>

            <div className="flex items-center gap-1">
              {getPageNumbers().map((n, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => typeof n === "number" && setPage(n)}
                  disabled={n === "..."}
                  className={`min-w-[32px] h-8 px-2 rounded-[8px] font-mono text-[12px] tabular-nums transition-colors duration-150 ${
                    n === page
                      ? "bg-[#171717] dark:bg-[#ededed] text-white dark:text-[#141415]"
                      : n === "..."
                      ? "text-[#737373] dark:text-[#85858b] cursor-default"
                      : "text-[#525252] dark:text-[#a1a1a6] hover:bg-[#f4f4f5] dark:hover:bg-[#232325]"
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
              disabled={page === totalPages}
              className="h-8 px-2.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[13px] text-[#525252] dark:text-[#a1a1a6] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 transition-colors duration-150"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>
        </div>
      )}

      <DrawerShell
        isOpen={showAddDrawer}
        onClose={() => {
          setShowAddDrawer(false);
          setEditingId(null);
        }}
        title={editingId ? "Update product" : "Add product"}
        subtitle="Configure catalog details, pricing, and availability"
        width="max-w-2xl"
      >
        <CreateProductForm
          initialData={
            editingId
              ? products.find((p) => (p._id || p.id) === editingId)
              : null
          }
          isEditing={!!editingId}
          onSuccess={() => {
            setShowAddDrawer(false);
            setEditingId(null);
            fetchProduct();
          }}
          onCancel={() => {
            setShowAddDrawer(false);
            setEditingId(null);
          }}
        />
      </DrawerShell>
    </section>
  );
};

export default ProductsPage;
