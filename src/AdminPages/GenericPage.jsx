import React, { useEffect, useState, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { adminApi } from "../api/adminApi";
import {
  Search,
  RefreshCcw,
  Plus,
  Edit,
  Trash2,
  Pill,
  Package,
} from "lucide-react";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import {
  PageContainer,
  PageHeader,
  DrawerShell,
} from "../components/AdminUI.jsx";

const GenericPage = () => {
  const navigate = useNavigate();
  const [generics, setGenerics] = useState([]);
  const [totalGeneric, setTotalGeneric] = useState([]);
  const [productCounts, setProductCounts] = useState({});
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingGeneric, setEditingGeneric] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
  });
  const [formErrors, setFormErrors] = useState({});
  const isInitialMount = useRef(true);

  const loadProductCounts = async (list) => {
    const results = await Promise.allSettled(
      list.map(async (generic) => {
        const countRes = await adminApi.getProductCount(null, null, generic._id);
        return { id: generic._id, count: countRes.data.count || 0 };
      })
    );
    const countsObj = {};
    results.forEach((r) => {
      if (r.status === "fulfilled") {
        countsObj[r.value.id] = r.value.count;
      }
    });
    setProductCounts(countsObj);
  };

  const fetchGenerics = useCallback(async () => {
    setLoading(true);
    const timeoutId = setTimeout(() => setLoading(false), 5000);

    try {
      const response = await adminApi.getGenerics();
      if (response.data.success !== false) {
        const genericsData = response.data.generics || response.data.data || [];
        setGenerics(genericsData);
        setTotalGeneric(genericsData);
        await loadProductCounts(genericsData);
      }
    } catch (error) {
      console.error("Error fetching generics:", error);
      toast.error("Failed to load generics");
    } finally {
      clearTimeout(timeoutId);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGenerics();
  }, [fetchGenerics]);

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }

    const searchGenerics = async () => {
      if (!search.trim()) {
        fetchGenerics();
        return;
      }

      try {
        setLoading(true);
        const response = await adminApi.searchGenerics(search);
        if (response.data.success) {
          setGenerics(response.data.generics || []);
        }
      } catch {
        setGenerics([]);
      } finally {
        setLoading(false);
      }
    };

    const delay = setTimeout(searchGenerics, 400);
    return () => clearTimeout(delay);
  }, [search, fetchGenerics]);

  const validateForm = useCallback(() => {
    const errors = {};
    if (!formData.name.trim()) {
      errors.name = "Generic name is required";
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  }, [formData]);

  const clearSearch = () => {
    setSearch("");
  };

  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: "Delete Generic",
      text: "Are you sure you want to delete this generic medicine composition?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#525252",
      confirmButtonText: "Yes, Delete",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    try {
      const response = await adminApi.deleteGeneric(id);
      if (response.data.success || response.data.message) {
        toast.success("Generic deleted successfully");
        fetchGenerics();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to delete generic");
    }
  };

  const resetForm = () => {
    setFormData({ name: "", description: "" });
    setEditingGeneric(null);
    setFormErrors({});
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      toast.error("Please fill in all required fields");
      return;
    }

    try {
      setLoading(true);
      const response = editingGeneric
        ? await adminApi.updateGeneric(editingGeneric._id, formData)
        : await adminApi.createGeneric(formData);

      if (response.data && (response.data.message || response.data.generic)) {
        toast.success(
          response.data.message ||
            (editingGeneric ? "Generic updated successfully" : "Generic created successfully")
        );
        setIsDrawerOpen(false);
        resetForm();
        fetchGenerics();
      } else {
        toast.error(response.data?.message || "Operation failed");
      }
    } catch (error) {
      console.error("Submit error:", error.response?.data);
      toast.error(error.response?.data?.message || "Operation failed");
    } finally {
      setLoading(false);
    }
  };

  const openEditDrawer = (generic) => {
    setEditingGeneric(generic);
    setFormData({
      name: generic.name,
      description: generic.description || "",
    });
    setIsDrawerOpen(true);
  };

  const handleRowClick = (generic) => {
    const name = encodeURIComponent(generic.name || "");
    navigate(`/product-filter?generic=${generic._id}&genericName=${name}`);
  };

  return (
    <PageContainer>
      <PageHeader
        title="Generics"
        subtitle="Manage active pharmaceutical generic compositions."
        syncing={loading}
        actions={
          <>
            <button
              type="button"
              onClick={() => {
                resetForm();
                setIsDrawerOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-[8px] bg-[#171717] dark:bg-[#ededed] text-white dark:text-[#141415] text-[13px] font-medium hover:opacity-90 transition-opacity"
            >
              <Plus className="w-4 h-4" strokeWidth={1.5} />
              Add generic
            </button>
            <button
              type="button"
              onClick={fetchGenerics}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] text-[13px] font-medium text-[#171717] dark:text-[#ededed] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors"
            >
              <RefreshCcw className="w-4 h-4 text-[#737373] dark:text-[#85858b]" strokeWidth={1.5} />
              Refresh
            </button>
          </>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <div className="bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[12px] p-4">
          <p className="text-[12px] text-[#737373] dark:text-[#85858b]">Total generics</p>
          <p className="font-mono tabular-nums text-[22px] font-medium text-[#171717] dark:text-[#ededed] mt-1">
            {totalGeneric.length}
          </p>
        </div>
        <div className="bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[12px] p-4">
          <p className="text-[12px] text-[#737373] dark:text-[#85858b]">Showing</p>
          <p className="font-mono tabular-nums text-[22px] font-medium text-[#171717] dark:text-[#ededed] mt-1">
            {generics.length}
          </p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="mb-4 bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[12px] p-3">
        <div className="relative w-full sm:max-w-sm">
          <Search
            className="w-4 h-4 text-[#737373] dark:text-[#85858b] absolute left-3 top-1/2 -translate-y-1/2"
            strokeWidth={1.5}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search generic..."
            className="w-full pl-9 pr-14 py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] text-[13px] text-[#171717] dark:text-[#ededed] placeholder-[#737373] focus:outline-none focus:ring-2 focus:ring-[#059669]/30"
          />
          {search && (
            <button
              type="button"
              onClick={clearSearch}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[12px] text-[#737373] hover:text-[#171717] dark:hover:text-[#ededed]"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[12px] overflow-hidden">
        {loading && generics.length === 0 ? (
          <div className="py-16 text-center text-[13px] text-[#737373] dark:text-[#85858b]">
            Loading generics...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-[13px] text-[#171717] dark:text-[#ededed]">
              <thead className="bg-[#f4f4f5] dark:bg-[#232325] text-[#525252] dark:text-[#a1a1a6] border-b border-neutral-900/[0.08] dark:border-white/[0.08]">
                <tr>
                  <th className="px-4 py-3 text-left font-medium">#</th>
                  <th className="px-4 py-3 text-left font-medium">Name</th>
                  <th className="px-4 py-3 text-left font-medium">Description</th>
                  <th className="px-4 py-3 text-left font-medium">Products</th>
                  <th className="px-4 py-3 text-left font-medium">Created</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-900/[0.08] dark:divide-white/[0.08]">
                {generics.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="text-center py-12">
                      <Pill
                        className="w-10 h-10 text-[#737373] dark:text-[#85858b] mx-auto mb-2"
                        strokeWidth={1.5}
                      />
                      <p className="text-[13px] text-[#737373] dark:text-[#85858b]">
                        No generics found
                      </p>
                    </td>
                  </tr>
                ) : (
                  generics.map((generic, index) => (
                    <tr
                      key={generic._id}
                      onClick={() => handleRowClick(generic)}
                      className="hover:bg-[#fafafa] dark:hover:bg-[#232325]/60 transition-colors cursor-pointer"
                    >
                      <td className="px-4 py-3 font-mono tabular-nums text-[#737373] dark:text-[#85858b]">
                        {index + 1}
                      </td>
                      <td className="px-4 py-3 font-medium">{generic.name || "—"}</td>
                      <td className="px-4 py-3 max-w-xs truncate text-[#525252] dark:text-[#a1a1a6]">
                        {generic.description || "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-[12px] px-2.5 py-0.5 rounded-[6px] bg-[#f4f4f5] dark:bg-[#232325] border border-neutral-900/[0.08] dark:border-white/[0.08]">
                          <Package className="w-3.5 h-3.5 text-[#737373] dark:text-[#85858b]" strokeWidth={1.5} />
                          {productCounts[generic._id] || 0}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums text-[12px] text-[#737373] dark:text-[#85858b]">
                        {generic.createdAt
                          ? new Date(generic.createdAt).toLocaleDateString("en-GB", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })
                          : "—"}
                      </td>
                      <td
                        className="px-4 py-3 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditDrawer(generic)}
                            className="p-1.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[#525252] dark:text-[#a1a1a6] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors"
                            title="Edit"
                          >
                            <Edit className="w-4 h-4" strokeWidth={1.5} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(generic._id)}
                            className="p-1.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[#dc2626] dark:text-[#e5484d] hover:bg-[#fef2f2] dark:hover:bg-[#2a1719] transition-colors"
                            title="Delete"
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
          </div>
        )}
      </div>

      {/* Add/Edit Generic Drawer */}
      <DrawerShell
        isOpen={isDrawerOpen}
        onClose={() => {
          setIsDrawerOpen(false);
          resetForm();
        }}
        title={editingGeneric ? "Edit generic" : "Add generic"}
        subtitle="Define generic name and clinical description"
        width="max-w-md"
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-[13px]">
          <div>
            <label className="block text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6] mb-1.5">
              Generic name <span className="text-[#dc2626]">*</span>
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Enter generic name"
              className="w-full px-3 py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] text-[#171717] dark:text-[#ededed] focus:outline-none focus:ring-2 focus:ring-[#059669]/30"
            />
            {formErrors.name && (
              <p className="text-[12px] text-[#dc2626] mt-1">{formErrors.name}</p>
            )}
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6] mb-1.5">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Enter description..."
              rows={4}
              className="w-full px-3 py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] text-[#171717] dark:text-[#ededed] focus:outline-none focus:ring-2 focus:ring-[#059669]/30 resize-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-neutral-900/[0.08] dark:border-white/[0.08]">
            <button
              type="button"
              onClick={() => {
                setIsDrawerOpen(false);
                resetForm();
              }}
              className="px-4 py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] text-[#171717] dark:text-[#ededed] text-[13px] font-medium hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 rounded-[8px] bg-[#059669] hover:bg-[#047857] text-white text-[13px] font-medium transition-colors disabled:opacity-50"
            >
              {loading ? "Saving..." : editingGeneric ? "Update generic" : "Create generic"}
            </button>
          </div>
        </form>
      </DrawerShell>
    </PageContainer>
  );
};

export default GenericPage;
