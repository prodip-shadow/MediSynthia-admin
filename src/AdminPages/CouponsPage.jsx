// src/AdminPages/CouponsPage.jsx
import React, { useState, useEffect, useCallback } from "react";
import {
  Tag,
  Plus,
  Trash2,
  Edit2,
  Calendar,
  Search,
  RefreshCw,
} from "lucide-react";
import { adminApi } from "../api/adminApi";
import toast from "react-hot-toast";
import Swal from "sweetalert2";
import {
  PageContainer,
  PageHeader,
  StatusDot,
  DrawerShell,
} from "../components/AdminUI.jsx";

export default function CouponsPage() {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Create / Edit Drawer
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState(null);
  const [formData, setFormData] = useState({
    code: "",
    description: "",
    discountType: "percentage",
    discountAmount: "",
    minOrderAmount: "",
    maxDiscountAmount: "",
    expiryDate: "",
    usageLimit: "",
    isActive: true,
  });
  const [submitting, setSubmitting] = useState(false);

  const fetchCoupons = useCallback(async () => {
    setLoading(true);
    const timeoutId = setTimeout(() => setLoading(false), 5000);

    try {
      const res = await adminApi.getCoupons({
        page,
        limit,
        status: statusFilter === "all" ? undefined : statusFilter,
        search: search.trim() || undefined,
      });

      if (res.data?.success) {
        setCoupons(res.data.coupons || res.data.data || []);
        setTotalPages(res.data.pagination?.totalPages || 1);
        setTotalCount(res.data.pagination?.total || 0);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load coupons");
    } finally {
      clearTimeout(timeoutId);
      setLoading(false);
    }
  }, [page, limit, statusFilter, search]);

  useEffect(() => {
    fetchCoupons();
  }, [page, statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchCoupons();
  };

  const openCreateDrawer = () => {
    setEditingCoupon(null);
    setFormData({
      code: "",
      description: "",
      discountType: "percentage",
      discountAmount: "",
      minOrderAmount: "0",
      maxDiscountAmount: "",
      expiryDate: "",
      usageLimit: "",
      isActive: true,
    });
    setIsDrawerOpen(true);
  };

  const openEditDrawer = (coupon) => {
    setEditingCoupon(coupon);
    setFormData({
      code: coupon.code,
      description: coupon.description || "",
      discountType: coupon.discountType || "percentage",
      discountAmount: coupon.discountAmount ?? coupon.discountValue ?? "",
      minOrderAmount: coupon.minOrderAmount || "0",
      maxDiscountAmount: coupon.maxDiscountAmount || "",
      expiryDate: coupon.expiryDate ? coupon.expiryDate.split("T")[0] : "",
      usageLimit: coupon.usageLimit || "",
      isActive: coupon.isActive ?? true,
    });
    setIsDrawerOpen(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!formData.code.trim() || !formData.discountAmount || !formData.expiryDate) {
      return toast.error("Please fill in coupon code, discount amount, and expiry date");
    }

    try {
      setSubmitting(true);
      const payload = {
        code: formData.code.toUpperCase().trim(),
        description: formData.description?.trim() || "",
        discountType: formData.discountType,
        discountValue: Number(formData.discountAmount),
        discountAmount: Number(formData.discountAmount),
        minOrderAmount: Number(formData.minOrderAmount) || 0,
        maxDiscountAmount: formData.maxDiscountAmount ? Number(formData.maxDiscountAmount) : null,
        expiryDate: formData.expiryDate ? new Date(formData.expiryDate).toISOString() : null,
        usageLimit: formData.usageLimit ? Number(formData.usageLimit) : null,
        isActive: formData.isActive,
      };

      if (editingCoupon) {
        await adminApi.updateCoupon(editingCoupon._id, payload);
        toast.success("Coupon code updated successfully");
      } else {
        await adminApi.createCoupon(payload);
        toast.success("New coupon created successfully");
      }

      setIsDrawerOpen(false);
      fetchCoupons();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to save coupon");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (coupon) => {
    const action = coupon.isActive ? "deactivate" : "activate";
    const result = await Swal.fire({
      title: `${coupon.isActive ? "Deactivate" : "Activate"} Coupon`,
      text: `Do you want to ${action} coupon code "${coupon.code}"?`,
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: coupon.isActive ? "#dc2626" : "#059669",
      cancelButtonColor: "#525252",
      confirmButtonText: `Yes, ${action}`,
      cancelButtonText: "Cancel",
    });

    if (result.isConfirmed) {
      try {
        await adminApi.toggleCouponStatus(coupon._id);
        toast.success(`Coupon ${action}d successfully`);
        fetchCoupons();
      } catch (error) {
        toast.error(error.response?.data?.message || "Failed to update status");
      }
    }
  };

  const handleDeleteCoupon = async (coupon) => {
    const result = await Swal.fire({
      title: "Delete Coupon",
      text: `Are you sure you want to delete coupon code "${coupon.code}"? This cannot be undone.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#525252",
      confirmButtonText: "Yes, Delete",
      cancelButtonText: "Cancel",
    });

    if (result.isConfirmed) {
      try {
        await adminApi.deleteCoupon(coupon._id);
        toast.success("Coupon deleted successfully");
        fetchCoupons();
      } catch (error) {
        toast.error(error.response?.data?.message || "Failed to delete coupon");
      }
    }
  };

  return (
    <PageContainer>
      <PageHeader
        title="Coupons"
        subtitle="Create and manage promotional coupon codes, minimum orders, and validity periods."
        syncing={loading}
        actions={
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-2 px-3 py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] text-[13px] text-[#525252] dark:text-[#a1a1a6]">
              <span>Total</span>
              <span className="font-mono tabular-nums font-medium text-[#171717] dark:text-[#ededed]">
                {totalCount}
              </span>
            </span>
            <button
              type="button"
              onClick={openCreateDrawer}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-[8px] bg-[#171717] dark:bg-[#ededed] text-white dark:text-[#141415] text-[13px] font-medium hover:opacity-90 transition-opacity"
            >
              <Plus className="w-4 h-4" strokeWidth={1.5} />
              Create coupon
            </button>
          </div>
        }
      />

      {/* Filter and Search Bar */}
      <div className="mb-4 bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[12px] p-3 flex flex-col md:flex-row gap-3 items-center justify-between">
        <form onSubmit={handleSearchSubmit} className="flex-1 w-full md:max-w-md relative">
          <Search
            className="w-4 h-4 text-[#737373] dark:text-[#85858b] absolute left-3 top-1/2 -translate-y-1/2"
            strokeWidth={1.5}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search coupon code..."
            className="w-full pl-9 pr-3 py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] text-[13px] font-mono text-[#171717] dark:text-[#ededed] placeholder-[#737373] focus:outline-none focus:ring-2 focus:ring-[#059669]/30"
          />
        </form>

        <div className="flex items-center gap-2 w-full md:w-auto justify-end">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[8px] px-3 py-2 text-[13px] bg-white dark:bg-[#19191b] text-[#171717] dark:text-[#ededed] focus:outline-none focus:ring-2 focus:ring-[#059669]/30"
          >
            <option value="all">All statuses</option>
            <option value="active">Active only</option>
            <option value="inactive">Inactive only</option>
          </select>

          <button
            type="button"
            onClick={() => {
              setSearch("");
              setStatusFilter("all");
              setPage(1);
              fetchCoupons();
            }}
            title="Refresh"
            className="p-2 border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[8px] bg-white dark:bg-[#19191b] text-[#525252] dark:text-[#a1a1a6] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors"
          >
            <RefreshCw className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* Coupons Table */}
      <div className="bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[12px] overflow-hidden">
        {loading && coupons.length === 0 ? (
          <div className="py-16 text-center text-[13px] text-[#737373] dark:text-[#85858b]">
            Loading coupons...
          </div>
        ) : coupons.length === 0 ? (
          <div className="py-16 flex flex-col items-center justify-center text-center">
            <Tag className="w-10 h-10 text-[#737373] dark:text-[#85858b] mb-3" strokeWidth={1.5} />
            <p className="text-[14px] font-medium text-[#171717] dark:text-[#ededed]">
              No coupon codes found
            </p>
            <p className="text-[13px] text-[#737373] dark:text-[#85858b] mt-1">
              Click "Create coupon" above to add your first promotion.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead className="bg-[#f4f4f5] dark:bg-[#232325] border-b border-neutral-900/[0.08] dark:border-white/[0.08] text-[#525252] dark:text-[#a1a1a6]">
                <tr>
                  <th className="py-3 px-4 font-medium">Coupon code</th>
                  <th className="py-3 px-4 font-medium">Discount</th>
                  <th className="py-3 px-4 font-medium">Min order / cap</th>
                  <th className="py-3 px-4 font-medium">Validity</th>
                  <th className="py-3 px-4 font-medium">Usage</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-900/[0.08] dark:divide-white/[0.08]">
                {coupons.map((c) => (
                  <tr
                    key={c._id}
                    className="hover:bg-[#fafafa] dark:hover:bg-[#232325]/60 transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <span className="font-mono font-medium text-[#171717] dark:text-[#ededed] bg-[#f4f4f5] dark:bg-[#232325] px-2.5 py-1 rounded-[6px] border border-neutral-900/[0.08] dark:border-white/[0.08]">
                        {c.code}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums font-medium text-[#059669] dark:text-[#10b981]">
                      {c.discountType === "percentage" ? (
                        <span>{c.discountValue ?? c.discountAmount}% off</span>
                      ) : (
                        <span>৳{c.discountValue ?? c.discountAmount} flat</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-[12px] text-[#525252] dark:text-[#a1a1a6]">
                      <div>Min: ৳{c.minOrderAmount || 0}</div>
                      {c.maxDiscountAmount && (
                        <div className="text-[#737373] dark:text-[#85858b]">
                          Cap: ৳{c.maxDiscountAmount}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-[12px] text-[#525252] dark:text-[#a1a1a6]">
                      {c.expiryDate ? (
                        <div className="flex items-center gap-1.5">
                          <Calendar
                            className="w-3.5 h-3.5 text-[#737373] dark:text-[#85858b]"
                            strokeWidth={1.5}
                          />
                          <span>{new Date(c.expiryDate).toLocaleDateString()}</span>
                        </div>
                      ) : (
                        <span className="text-[#737373] dark:text-[#85858b]">No expiry</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-[12px]">
                      <span className="font-medium text-[#171717] dark:text-[#ededed]">
                        {c.usedCount || 0}
                      </span>
                      {c.usageLimit && (
                        <span className="text-[#737373] dark:text-[#85858b]">
                          {" "}
                          / {c.usageLimit}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(c)}
                        title="Click to toggle status"
                        className="hover:opacity-80 transition-opacity"
                      >
                        <StatusDot
                          tone={c.isActive ? "success" : "neutral"}
                          label={c.isActive ? "Active" : "Inactive"}
                        />
                      </button>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditDrawer(c)}
                          className="p-1.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[#525252] dark:text-[#a1a1a6] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors"
                          title="Edit coupon"
                        >
                          <Edit2 className="w-4 h-4" strokeWidth={1.5} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCoupon(c)}
                          className="p-1.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[#dc2626] dark:text-[#e5484d] hover:bg-[#fef2f2] dark:hover:bg-[#2a1719] transition-colors"
                          title="Delete coupon"
                        >
                          <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="py-3 px-4 border-t border-neutral-900/[0.08] dark:border-white/[0.08] flex items-center justify-between text-[13px] text-[#525252] dark:text-[#a1a1a6]">
            <div className="font-mono tabular-nums">
              Page {page} of {totalPages}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[8px] disabled:opacity-40 hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[8px] disabled:opacity-40 hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Create / Edit Coupon Drawer */}
      <DrawerShell
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        title={editingCoupon ? "Edit coupon" : "Create coupon"}
        subtitle="Configure discount codes and rules for customers"
        width="max-w-md"
      >
        <form onSubmit={handleFormSubmit} className="space-y-4 text-[13px]">
          <div>
            <label className="block text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6] mb-1.5">
              Coupon code <span className="text-[#dc2626]">*</span>
            </label>
            <input
              type="text"
              required
              value={formData.code}
              onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
              placeholder="e.g. EID50, HEALTH20"
              className="w-full px-3 py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] font-mono font-medium text-[#171717] dark:text-[#ededed] uppercase focus:outline-none focus:ring-2 focus:ring-[#059669]/30"
            />
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6] mb-1.5">
              Description (optional)
            </label>
            <input
              type="text"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="e.g. Eid festival 50% discount"
              className="w-full px-3 py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] text-[#171717] dark:text-[#ededed] focus:outline-none focus:ring-2 focus:ring-[#059669]/30"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6] mb-1.5">
                Discount type
              </label>
              <select
                value={formData.discountType}
                onChange={(e) => setFormData({ ...formData, discountType: e.target.value })}
                className="w-full px-3 py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] text-[#171717] dark:text-[#ededed] focus:outline-none focus:ring-2 focus:ring-[#059669]/30"
              >
                <option value="percentage">Percentage (% off)</option>
                <option value="fixed">Fixed amount (৳ off)</option>
              </select>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6] mb-1.5">
                Discount value <span className="text-[#dc2626]">*</span>
              </label>
              <input
                type="number"
                required
                min="1"
                value={formData.discountAmount}
                onChange={(e) => setFormData({ ...formData, discountAmount: e.target.value })}
                placeholder={formData.discountType === "percentage" ? "10 (%)" : "100 (৳)"}
                className="w-full px-3 py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] font-mono text-[#171717] dark:text-[#ededed] focus:outline-none focus:ring-2 focus:ring-[#059669]/30"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6] mb-1.5">
                Min order (৳)
              </label>
              <input
                type="number"
                min="0"
                value={formData.minOrderAmount}
                onChange={(e) => setFormData({ ...formData, minOrderAmount: e.target.value })}
                placeholder="0"
                className="w-full px-3 py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] font-mono text-[#171717] dark:text-[#ededed] focus:outline-none focus:ring-2 focus:ring-[#059669]/30"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6] mb-1.5">
                Max discount cap (৳)
              </label>
              <input
                type="number"
                min="0"
                value={formData.maxDiscountAmount}
                onChange={(e) => setFormData({ ...formData, maxDiscountAmount: e.target.value })}
                placeholder="Optional"
                className="w-full px-3 py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] font-mono text-[#171717] dark:text-[#ededed] focus:outline-none focus:ring-2 focus:ring-[#059669]/30"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6] mb-1.5">
                Expiry date <span className="text-[#dc2626]">*</span>
              </label>
              <input
                type="date"
                required
                min={new Date().toISOString().split("T")[0]}
                value={formData.expiryDate}
                onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                className="w-full px-3 py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] font-mono text-[#171717] dark:text-[#ededed] focus:outline-none focus:ring-2 focus:ring-[#059669]/30"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6] mb-1.5">
                Usage limit
              </label>
              <input
                type="number"
                min="1"
                value={formData.usageLimit}
                onChange={(e) => setFormData({ ...formData, usageLimit: e.target.value })}
                placeholder="Unlimited"
                className="w-full px-3 py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] font-mono text-[#171717] dark:text-[#ededed] focus:outline-none focus:ring-2 focus:ring-[#059669]/30"
              />
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] px-3 py-2.5">
            <span className="text-[13px] font-medium text-[#171717] dark:text-[#ededed]">
              Coupon active
            </span>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={formData.isActive}
                onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-10 h-5 bg-[#d4d4d8] dark:bg-[#3f3f46] rounded-full peer peer-checked:bg-[#059669] after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-transform peer-checked:after:translate-x-5" />
            </label>
          </div>

          <div className="pt-4 border-t border-neutral-900/[0.08] dark:border-white/[0.08] flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsDrawerOpen(false)}
              className="px-4 py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] text-[#171717] dark:text-[#ededed] text-[13px] font-medium hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-[8px] bg-[#059669] hover:bg-[#047857] text-white text-[13px] font-medium transition-colors disabled:opacity-50"
            >
              {submitting ? "Saving..." : editingCoupon ? "Update coupon" : "Create coupon"}
            </button>
          </div>
        </form>
      </DrawerShell>
    </PageContainer>
  );
}
