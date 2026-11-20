import React, { useEffect, useState, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { adminApi, API_URL } from "../api/adminApi";
import {
  Search,
  RefreshCcw,
  Plus,
  Edit,
  Trash2,
  Building,
  Upload,
  CheckCircle,
  Package,
} from "lucide-react";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import {
  PageContainer,
  PageHeader,
  DrawerShell,
} from "../components/AdminUI.jsx";

const getImageUrl = (url) => {
  if (!url) return null;
  if (url.startsWith("http") || url.startsWith("blob:")) return url;
  return `${API_URL}${url}`;
};

const ImageUpload = ({ onImageSelect, currentImage, loading }) => {
  const [preview, setPreview] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    setPreview(currentImage ? getImageUrl(currentImage) : null);
  }, [currentImage]);

  const handleFile = (file) => {
    if (file && file.type.startsWith("image/")) {
      onImageSelect(file);
      setPreview(URL.createObjectURL(file));
    } else {
      toast.error("Please select a valid image file");
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    handleFile(file);
  };

  return (
    <div className="space-y-1.5">
      <label className="block text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6]">
        Supplier logo / image
      </label>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`relative border border-dashed rounded-[12px] p-5 text-center transition-colors ${
          isDragging
            ? "border-[#059669] bg-[#ecfdf5]/50 dark:bg-[#059669]/10"
            : "border-neutral-900/[0.15] dark:border-white/[0.15] bg-[#fafafa] dark:bg-[#141415] hover:border-[#059669]"
        }`}
      >
        <input
          type="file"
          accept="image/*"
          onChange={(e) => handleFile(e.target.files[0])}
          disabled={loading}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />

        {preview ? (
          <div className="relative">
            <img
              src={preview}
              alt="Preview"
              className="max-h-36 mx-auto rounded-[8px] object-contain"
            />
            <div className="absolute -top-2 -right-2 bg-white dark:bg-[#19191b] rounded-full p-1 border border-neutral-900/[0.08] dark:border-white/[0.08]">
              <CheckCircle className="w-4 h-4 text-[#059669] dark:text-[#10b981]" strokeWidth={1.5} />
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center py-3">
            <Upload className="w-6 h-6 text-[#737373] dark:text-[#85858b] mb-2" strokeWidth={1.5} />
            <p className="text-[13px] font-medium text-[#171717] dark:text-[#ededed]">
              Drop image or click to upload
            </p>
            <p className="text-[12px] text-[#737373] dark:text-[#85858b] mt-0.5">
              PNG, JPG, WEBP
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

const SupplierPage = () => {
  const navigate = useNavigate();
  const [suppliers, setSuppliers] = useState([]);
  const [totalSuppliers, setTotalSuppliers] = useState([]);
  const [productCounts, setProductCounts] = useState({});
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
  });
  const [imagePreview, setImagePreview] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [formErrors, setFormErrors] = useState({});
  const isInitialMount = useRef(true);

  const loadProductCounts = async (list) => {
    const results = await Promise.allSettled(
      list.map(async (supplier) => {
        const countRes = await adminApi.getProductCount(null, null, null, supplier.name);
        return { id: supplier._id, count: countRes.data.count || 0 };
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

  const fetchSuppliers = useCallback(async () => {
    setLoading(true);
    const timeoutId = setTimeout(() => setLoading(false), 5000);

    try {
      const response = await adminApi.getSuppliers();
      if (response.data.success !== false) {
        const suppliersData = response.data.suppliers || response.data.data || [];
        setSuppliers(suppliersData);
        setTotalSuppliers(suppliersData);
        await loadProductCounts(suppliersData);
      }
    } catch (error) {
      console.error("Error fetching suppliers:", error);
      toast.error("Failed to load suppliers");
    } finally {
      clearTimeout(timeoutId);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSuppliers();
  }, [fetchSuppliers]);

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }

    const searchSuppliers = async () => {
      if (!search.trim()) {
        fetchSuppliers();
        return;
      }

      try {
        setLoading(true);
        const response = await adminApi.searchSuppliers(search);
        if (response.data.success) {
          setSuppliers(response.data.suppliers || []);
        }
      } catch {
        setSuppliers([]);
      } finally {
        setLoading(false);
      }
    };

    const delay = setTimeout(searchSuppliers, 400);
    return () => clearTimeout(delay);
  }, [search, fetchSuppliers]);

  const validateForm = useCallback(() => {
    const errors = {};
    if (!formData.name.trim()) {
      errors.name = "Supplier name is required";
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  }, [formData]);

  const clearSearch = () => {
    setSearch("");
  };

  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: "Delete Supplier / Manufacturer",
      text: "Are you sure you want to delete this pharmaceutical supplier company?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#525252",
      confirmButtonText: "Yes, Delete",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    try {
      const response = await adminApi.deleteSupplier(id);
      if (response.data.success || response.data.message) {
        toast.success("Supplier deleted successfully");
        fetchSuppliers();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to delete supplier");
    }
  };

  const resetForm = () => {
    setFormData({ name: "", description: "" });
    setImagePreview(null);
    setImageFile(null);
    setEditingSupplier(null);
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
      const data = new FormData();
      data.append("name", formData.name);
      if (formData.description) {
        data.append("description", formData.description);
      }
      if (imageFile) {
        data.append("image", imageFile);
      }

      const response = editingSupplier
        ? await adminApi.updateSupplier(editingSupplier._id, data)
        : await adminApi.createSupplier(data);

      if (response.data && (response.data.message || response.data.supplier)) {
        toast.success(
          response.data.message ||
            (editingSupplier ? "Supplier updated successfully" : "Supplier created successfully")
        );
        setIsDrawerOpen(false);
        resetForm();
        fetchSuppliers();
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

  const openEditDrawer = (supplier) => {
    setEditingSupplier(supplier);
    setFormData({
      name: supplier.name,
      description: supplier.description || "",
    });
    setImagePreview(supplier.imageUrl || supplier.image || null);
    setImageFile(null);
    setIsDrawerOpen(true);
  };

  const handleRowClick = (supplier) => {
    const name = encodeURIComponent(supplier.name || "");
    const id = supplier._id;
    navigate(`/product-filter?supplier=${name}&supplierId=${id}&name=${name}`);
  };

  const handleImageChange = (file) => {
    setImageFile(file);
    if (file) {
      setImagePreview(URL.createObjectURL(file));
    } else {
      setImagePreview(null);
    }
  };

  return (
    <PageContainer>
      <PageHeader
        title="Suppliers"
        subtitle="Manage pharmaceutical manufacturers and product suppliers."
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
              Add supplier
            </button>
            <button
              type="button"
              onClick={fetchSuppliers}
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
          <p className="text-[12px] text-[#737373] dark:text-[#85858b]">Total suppliers</p>
          <p className="font-mono tabular-nums text-[22px] font-medium text-[#171717] dark:text-[#ededed] mt-1">
            {totalSuppliers.length}
          </p>
        </div>
        <div className="bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[12px] p-4">
          <p className="text-[12px] text-[#737373] dark:text-[#85858b]">Showing</p>
          <p className="font-mono tabular-nums text-[22px] font-medium text-[#171717] dark:text-[#ededed] mt-1">
            {suppliers.length}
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
            placeholder="Search supplier..."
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
        {loading && suppliers.length === 0 ? (
          <div className="py-16 text-center text-[13px] text-[#737373] dark:text-[#85858b]">
            Loading suppliers...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-[13px] text-[#171717] dark:text-[#ededed]">
              <thead className="bg-[#f4f4f5] dark:bg-[#232325] text-[#525252] dark:text-[#a1a1a6] border-b border-neutral-900/[0.08] dark:border-white/[0.08]">
                <tr>
                  <th className="px-4 py-3 text-left font-medium">#</th>
                  <th className="px-4 py-3 text-left font-medium">Logo</th>
                  <th className="px-4 py-3 text-left font-medium">Name</th>
                  <th className="px-4 py-3 text-left font-medium">Description</th>
                  <th className="px-4 py-3 text-left font-medium">Products</th>
                  <th className="px-4 py-3 text-left font-medium">Created</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-900/[0.08] dark:divide-white/[0.08]">
                {suppliers.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="text-center py-12">
                      <Building
                        className="w-10 h-10 text-[#737373] dark:text-[#85858b] mx-auto mb-2"
                        strokeWidth={1.5}
                      />
                      <p className="text-[13px] text-[#737373] dark:text-[#85858b]">
                        No suppliers found
                      </p>
                    </td>
                  </tr>
                ) : (
                  suppliers.map((supplier, index) => (
                    <tr
                      key={supplier._id}
                      onClick={() => handleRowClick(supplier)}
                      className="hover:bg-[#fafafa] dark:hover:bg-[#232325]/60 transition-colors cursor-pointer"
                    >
                      <td className="px-4 py-3 font-mono tabular-nums text-[#737373] dark:text-[#85858b]">
                        {index + 1}
                      </td>
                      <td className="px-4 py-3">
                        {supplier.imageUrl || supplier.image ? (
                          <img
                            src={getImageUrl(supplier.imageUrl || supplier.image)}
                            alt={supplier.name}
                            className="w-11 h-11 object-cover rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08]"
                          />
                        ) : (
                          <div className="w-11 h-11 bg-[#f4f4f5] dark:bg-[#232325] rounded-[8px] flex items-center justify-center">
                            <Building
                              className="w-5 h-5 text-[#737373] dark:text-[#85858b]"
                              strokeWidth={1.5}
                            />
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 font-medium">{supplier.name || "—"}</td>
                      <td className="px-4 py-3 max-w-xs truncate text-[#525252] dark:text-[#a1a1a6]">
                        {supplier.description || "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-[12px] px-2.5 py-0.5 rounded-[6px] bg-[#f4f4f5] dark:bg-[#232325] border border-neutral-900/[0.08] dark:border-white/[0.08]">
                          <Package className="w-3.5 h-3.5 text-[#737373] dark:text-[#85858b]" strokeWidth={1.5} />
                          {productCounts[supplier._id] || 0}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums text-[12px] text-[#737373] dark:text-[#85858b]">
                        {supplier.createdAt ? new Date(supplier.createdAt).toLocaleDateString() : "—"}
                      </td>
                      <td
                        className="px-4 py-3 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditDrawer(supplier)}
                            className="p-1.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[#525252] dark:text-[#a1a1a6] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors"
                            title="Edit"
                          >
                            <Edit className="w-4 h-4" strokeWidth={1.5} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(supplier._id)}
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

      {/* Add/Edit Supplier Drawer */}
      <DrawerShell
        isOpen={isDrawerOpen}
        onClose={() => {
          setIsDrawerOpen(false);
          resetForm();
        }}
        title={editingSupplier ? "Edit supplier" : "Add supplier"}
        subtitle="Manage supplier company details and logo"
        width="max-w-md"
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-[13px]">
          <ImageUpload
            onImageSelect={handleImageChange}
            currentImage={imagePreview}
            loading={loading}
          />

          <div>
            <label className="block text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6] mb-1.5">
              Supplier name <span className="text-[#dc2626]">*</span>
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Enter supplier name"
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
              rows={3}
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
              {loading ? "Saving..." : editingSupplier ? "Update supplier" : "Create supplier"}
            </button>
          </div>
        </form>
      </DrawerShell>
    </PageContainer>
  );
};

export default SupplierPage;
