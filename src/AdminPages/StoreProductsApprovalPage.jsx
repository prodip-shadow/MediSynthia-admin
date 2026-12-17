import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  CheckCircle2,
  XCircle,
  Search,
  Eye,
  Store,
  Phone,
  RefreshCw,
  Pill,
  CheckSquare,
  Square,
  ShieldCheck,
  FileBadge,
} from "lucide-react";
import { adminApi } from "../api/adminApi";
import toast from "react-hot-toast";
import Swal from "sweetalert2";
import { escapeHtml } from "../utils/html";
import {
  PageContainer,
  PageHeader,
  StatusDot,
  ModalShell,
} from "../components/AdminUI.jsx";

const BACKEND_URL = import.meta.env.VITE_API_URL || "http://localhost:8080";

const STATUS_TABS = [
  { key: "pending", label: "Pending" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
  { key: "all", label: "All" },
];

const FALLBACK_PRODUCT_IMAGE =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><rect width="80" height="80" rx="8" fill="#f4f4f5"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#737373" font-family="sans-serif" font-size="14" font-weight="600">Med</text></svg>'
  );

const resolveImageUrl = (url) => {
  if (!url) return FALLBACK_PRODUCT_IMAGE;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  return `${BACKEND_URL}${url.startsWith("/") ? "" : "/"}${url}`;
};

const getCategoryName = (cat) => {
  if (!cat) return "—";
  if (typeof cat === "string") return cat;
  return cat.name || cat.categoryName || "—";
};

export default function StoreProductsApprovalPage() {
  const [products, setProducts] = useState([]);
  const [counts, setCounts] = useState({
    pending: 0,
    approved: 0,
    rejected: 0,
    total: 0,
  });
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [limit] = useState(50);
  const [totalPages, setTotalPages] = useState(1);

  const [statusFilter, setStatusFilter] = useState("pending");
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState([]);
  const [detailProduct, setDetailProduct] = useState(null);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.getStoreProductsAdmin({
        page,
        limit,
        status: statusFilter,
        search: search.trim() || undefined,
      });

      if (res.data?.success) {
        const list = res.data.products || [];
        setProducts(list);
        setCounts(
          res.data.counts || {
            pending: 0,
            approved: 0,
            rejected: 0,
            total: list.length,
          }
        );
        setTotalPages(res.data.pagination?.totalPages || 1);
        setSelectedIds([]);
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to load retailer store products"
      );
    } finally {
      setLoading(false);
    }
  }, [page, limit, statusFilter, search]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchProducts();
  };

  // Pending / rejected products on current page that can be selected for approval
  const selectableIds = useMemo(
    () =>
      products
        .filter((p) => p.approvalStatus !== "approved")
        .map((p) => p._id),
    [products]
  );

  const allSelected =
    selectableIds.length > 0 &&
    selectableIds.every((id) => selectedIds.includes(id));

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(selectableIds);
    }
  };

  const toggleSelectOne = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleApproveSelected = async () => {
    if (selectedIds.length === 0) return;

    const result = await Swal.fire({
      title: "Approve Selected Products",
      html: `Approve <b>${selectedIds.length}</b> selected retailer product(s) so they appear in the public store?`,
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#059669",
      cancelButtonColor: "#525252",
      confirmButtonText: `Approve (${selectedIds.length})`,
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    setActionLoading(true);
    try {
      const res = await adminApi.approveStoreProductsAdmin({
        productIds: selectedIds,
      });
      if (res.data?.success) {
        toast.success(
          res.data.message || `${selectedIds.length} product(s) approved`
        );
        fetchProducts();
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to approve selected products"
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleApproveAllPending = async () => {
    if (!counts.pending) return;

    const result = await Swal.fire({
      title: "Approve All Pending Products",
      html: `Are you sure you want to approve <b>all ${counts.pending} pending</b> retailer product(s)?`,
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#059669",
      cancelButtonColor: "#525252",
      confirmButtonText: "Yes, Approve All",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    setActionLoading(true);
    try {
      const res = await adminApi.approveStoreProductsAdmin({
        approveAllPending: true,
      });
      if (res.data?.success) {
        toast.success(res.data.message || "All pending products approved");
        fetchProducts();
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to approve all pending products"
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleApproveOne = async (product) => {
    const result = await Swal.fire({
      title: "Approve Store Product",
      html: `Approve <b>${escapeHtml(product.productName || "this product")}</b> from <b>${escapeHtml(product.storeOwner?.storeName || "Retailer Store")}</b>?`,
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#059669",
      cancelButtonColor: "#525252",
      confirmButtonText: "Yes, Approve",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    setActionLoading(true);
    try {
      const res = await adminApi.approveStoreProductsAdmin({
        productIds: [product._id],
      });
      if (res.data?.success) {
        toast.success(res.data.message || "Product approved");
        if (detailProduct?._id === product._id) setDetailProduct(null);
        fetchProducts();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to approve product");
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectOne = async (product) => {
    const result = await Swal.fire({
      title: "Reject Store Product",
      html: `Reject <b>${escapeHtml(product.productName || "this product")}</b> from <b>${escapeHtml(product.storeOwner?.storeName || "Retailer Store")}</b>?`,
      input: "textarea",
      inputLabel: "Reason (optional)",
      inputPlaceholder: "Enter reason for rejection...",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#525252",
      confirmButtonText: "Reject Product",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    setActionLoading(true);
    try {
      const res = await adminApi.rejectStoreProductAdmin(
        product._id,
        result.value || ""
      );
      if (res.data?.success) {
        toast.success(res.data.message || "Product rejected");
        if (detailProduct?._id === product._id) setDetailProduct(null);
        fetchProducts();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to reject product");
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case "approved":
        return <StatusDot tone="success" label="Approved" />;
      case "rejected":
        return <StatusDot tone="danger" label="Rejected" />;
      default:
        return <StatusDot tone="warning" label="Pending" />;
    }
  };

  return (
    <PageContainer>
      <PageHeader
        title="Retailer Store Products"
        subtitle="Review and approve medicines submitted by verified retailer stores before they go live on the storefront."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {counts.pending > 0 && (
              <button
                type="button"
                disabled={actionLoading}
                onClick={handleApproveAllPending}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors cursor-pointer"
              >
                <ShieldCheck className="h-4 w-4" />
                Approve All Pending ({counts.pending})
              </button>
            )}
            <button
              type="button"
              onClick={fetchProducts}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-3 py-2 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </button>
          </div>
        }
      />

      {/* Filter Tabs + Search + Bulk Selection Bar */}
      <div className="mb-5 flex flex-col gap-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {STATUS_TABS.map((tab) => {
              const countValue =
                tab.key === "all" ? counts.total : counts[tab.key] || 0;
              const active = statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setStatusFilter(tab.key);
                    setPage(1);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                      : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                      active
                        ? "bg-white/20 text-white dark:bg-neutral-900/15 dark:text-neutral-900"
                        : "bg-white text-neutral-600 dark:bg-neutral-900 dark:text-neutral-300"
                    }`}
                  >
                    {countValue}
                  </span>
                </button>
              );
            })}
          </div>

          <form
            onSubmit={handleSearchSubmit}
            className="flex w-full items-center gap-2 lg:w-80"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search medicine or generic..."
                className="w-full rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 py-1.5 pl-8 pr-3 text-xs text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-neutral-900 dark:bg-neutral-100 px-3 py-1.5 text-xs font-semibold text-white dark:text-neutral-900 hover:opacity-90 cursor-pointer"
            >
              Search
            </button>
          </form>
        </div>

        {/* Bulk Action Toolbar */}
        {selectableIds.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 dark:border-neutral-800 pt-3">
            <button
              type="button"
              onClick={toggleSelectAll}
              className="inline-flex items-center gap-2 text-xs font-semibold text-neutral-700 dark:text-neutral-200 hover:text-emerald-600 cursor-pointer"
            >
              {allSelected ? (
                <CheckSquare className="h-4 w-4 text-emerald-600" />
              ) : (
                <Square className="h-4 w-4 text-neutral-400" />
              )}
              {allSelected
                ? `Unselect All (${selectableIds.length})`
                : `Select All (${selectableIds.length})`}
            </button>

            <div className="flex items-center gap-2">
              <span className="text-xs text-neutral-500 dark:text-neutral-400">
                {selectedIds.length} selected
              </span>
              <button
                type="button"
                disabled={selectedIds.length === 0 || actionLoading}
                onClick={handleApproveSelected}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-40 transition-colors cursor-pointer"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Approve Selected ({selectedIds.length})
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
        {loading ? (
          <div className="flex items-center justify-center py-16 text-xs text-neutral-500">
            Loading retailer store products...
          </div>
        ) : products.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center px-4">
            <Pill className="h-8 w-8 text-neutral-300 dark:text-neutral-700 mb-2" />
            <p className="text-sm font-semibold text-neutral-800 dark:text-neutral-200">
              No store products found
            </p>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
              {statusFilter === "pending"
                ? "All retailer submitted products have been reviewed."
                : "Try changing your filter or search query."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-950/60 text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                  <th className="w-10 px-4 py-3">
                    {selectableIds.length > 0 && (
                      <button
                        type="button"
                        onClick={toggleSelectAll}
                        aria-label="Select all"
                        className="flex items-center justify-center cursor-pointer"
                      >
                        {allSelected ? (
                          <CheckSquare className="h-4 w-4 text-emerald-600" />
                        ) : (
                          <Square className="h-4 w-4 text-neutral-400" />
                        )}
                      </button>
                    )}
                  </th>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Retailer Store</th>
                  <th className="px-4 py-3">Category / Generic</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800 text-xs">
                {products.map((product) => {
                  const isSelectable = product.approvalStatus !== "approved";
                  const isSelected = selectedIds.includes(product._id);
                  const store = product.storeOwner || {};

                  return (
                    <tr
                      key={product._id}
                      className={`transition-colors ${
                        isSelected
                          ? "bg-emerald-50/50 dark:bg-emerald-950/20"
                          : "hover:bg-neutral-50/60 dark:hover:bg-neutral-800/40"
                      }`}
                    >
                      <td className="px-4 py-3">
                        {isSelectable ? (
                          <button
                            type="button"
                            onClick={() => toggleSelectOne(product._id)}
                            aria-label={`Select ${product.productName}`}
                            className="flex items-center justify-center cursor-pointer"
                          >
                            {isSelected ? (
                              <CheckSquare className="h-4 w-4 text-emerald-600" />
                            ) : (
                              <Square className="h-4 w-4 text-neutral-400" />
                            )}
                          </button>
                        ) : (
                          <span className="text-neutral-300 dark:text-neutral-700">
                            —
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={resolveImageUrl(product.productImgUrl)}
                            alt={product.productName || "Product"}
                            className="h-10 w-10 rounded-lg border border-neutral-200 dark:border-neutral-800 object-cover bg-white shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-semibold text-neutral-900 dark:text-neutral-100 truncate max-w-[200px]">
                              {product.productName}
                            </p>
                            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                              {product.dosageForm || "Medicine"}{" "}
                              {product.strength ? `• ${product.strength}` : ""}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-0.5">
                          <span className="inline-flex items-center gap-1 font-semibold text-neutral-800 dark:text-neutral-200">
                            <Store className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                            {store.storeName || "Unknown Store"}
                          </span>
                          {store.ownerName && (
                            <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                              {store.ownerName}
                            </span>
                          )}
                          {store.phone && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-neutral-500 dark:text-neutral-400">
                              <Phone className="h-3 w-3" />
                              {store.phone}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <p className="font-medium text-neutral-800 dark:text-neutral-200">
                          {getCategoryName(product.category)}
                        </p>
                        <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                          {product.productGeneric || "—"}
                        </p>
                      </td>

                      <td className="px-4 py-3">
                        {product.isCallForPrice ? (
                          <span className="text-[11px] font-medium text-amber-600">
                            Call for Price
                          </span>
                        ) : (
                          <>
                            <p className="font-semibold text-neutral-900 dark:text-neutral-100 tabular-nums">
                              ৳{Number(product.productPrice || 0).toFixed(2)}
                            </p>
                            {product.discountPercentage > 0 && (
                              <p className="text-[11px] text-emerald-600 tabular-nums">
                                {product.discountPercentage}% off
                              </p>
                            )}
                          </>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-1">
                          {getStatusBadge(product.approvalStatus)}
                          {product.approvalStatus === "rejected" &&
                            product.rejectionReason && (
                              <span
                                className="text-[10px] text-red-500 max-w-[140px] truncate"
                                title={product.rejectionReason}
                              >
                                {product.rejectionReason}
                              </span>
                            )}
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDetailProduct(product)}
                            className="inline-flex items-center gap-1 rounded-md border border-neutral-200 dark:border-neutral-700 px-2 py-1 text-[11px] font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
                            title="View details"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </button>

                          {product.approvalStatus !== "approved" && (
                            <button
                              type="button"
                              disabled={actionLoading}
                              onClick={() => handleApproveOne(product)}
                              className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Approve
                            </button>
                          )}

                          {product.approvalStatus !== "rejected" && (
                            <button
                              type="button"
                              disabled={actionLoading}
                              onClick={() => handleRejectOne(product)}
                              className="inline-flex items-center gap-1 rounded-md bg-red-600/10 px-2.5 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-600/20 disabled:opacity-50 cursor-pointer"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Reject
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-neutral-200 dark:border-neutral-800 px-4 py-3 text-xs">
            <span className="text-neutral-500">
              Page {page} of {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-md border border-neutral-200 dark:border-neutral-700 px-3 py-1 disabled:opacity-40 cursor-pointer"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-md border border-neutral-200 dark:border-neutral-700 px-3 py-1 disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Product & Retailer Store Detail Modal */}
      <ModalShell
        isOpen={Boolean(detailProduct)}
        onClose={() => setDetailProduct(null)}
        title={detailProduct?.productName || "Store Product Details"}
      >
        {detailProduct && (
          <div className="space-y-4 text-xs">
            <div className="flex flex-col sm:flex-row gap-4">
              <img
                src={resolveImageUrl(detailProduct.productImgUrl)}
                alt={detailProduct.productName || "Medicine"}
                className="h-28 w-28 rounded-xl border border-neutral-200 dark:border-neutral-800 object-cover bg-white shrink-0"
              />
              <div className="space-y-1.5 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-neutral-900 dark:text-neutral-100">
                    {detailProduct.productName}
                  </h4>
                  {getStatusBadge(detailProduct.approvalStatus)}
                </div>
                <p className="text-neutral-600 dark:text-neutral-400">
                  Generic: <b>{detailProduct.productGeneric || "—"}</b>
                </p>
                <p className="text-neutral-600 dark:text-neutral-400">
                  Category: <b>{getCategoryName(detailProduct.category)}</b>
                  {detailProduct.subCategory
                    ? ` • ${getCategoryName(detailProduct.subCategory)}`
                    : ""}
                </p>
                <p className="text-neutral-600 dark:text-neutral-400">
                  Price:{" "}
                  <b>
                    {detailProduct.isCallForPrice
                      ? "Call for Price"
                      : `৳${Number(detailProduct.productPrice || 0).toFixed(2)}`}
                  </b>
                  {detailProduct.packSize
                    ? ` • Pack: ${detailProduct.packSize}`
                    : ""}
                </p>
                {detailProduct.manufacturer && (
                  <p className="text-neutral-600 dark:text-neutral-400">
                    Manufacturer: <b>{detailProduct.manufacturer}</b>
                  </p>
                )}
              </div>
            </div>

            {detailProduct.productDescription && (
              <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 p-3">
                <p className="font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  Description
                </p>
                <p className="text-neutral-600 dark:text-neutral-400 whitespace-pre-line">
                  {detailProduct.productDescription}
                </p>
              </div>
            )}

            <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 p-3 space-y-1.5">
              <p className="font-semibold text-neutral-800 dark:text-neutral-200 flex items-center gap-1.5">
                <Store className="h-4 w-4 text-emerald-600" />
                Retailer Store Information
              </p>
              <p className="text-neutral-600 dark:text-neutral-400">
                Store Name:{" "}
                <b>{detailProduct.storeOwner?.storeName || "—"}</b>
              </p>
              <p className="text-neutral-600 dark:text-neutral-400">
                Owner: <b>{detailProduct.storeOwner?.ownerName || "—"}</b>
              </p>
              <p className="text-neutral-600 dark:text-neutral-400">
                Phone: <b>{detailProduct.storeOwner?.phone || "—"}</b>
              </p>
              {detailProduct.storeOwner?.drugLicenseNo && (
                <p className="text-neutral-600 dark:text-neutral-400 flex items-center gap-1">
                  <FileBadge className="h-3.5 w-3.5 text-neutral-400" />
                  Drug License:{" "}
                  <b>{detailProduct.storeOwner.drugLicenseNo}</b>
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              {detailProduct.approvalStatus !== "rejected" && (
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleRejectOne(detailProduct)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-red-600/10 px-3.5 py-2 font-semibold text-red-600 hover:bg-red-600/20 cursor-pointer"
                >
                  <XCircle className="h-4 w-4" />
                  Reject
                </button>
              )}
              {detailProduct.approvalStatus !== "approved" && (
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleApproveOne(detailProduct)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Approve Product
                </button>
              )}
            </div>
          </div>
        )}
      </ModalShell>
    </PageContainer>
  );
}
