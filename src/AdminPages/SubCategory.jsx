import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { adminApi, API_URL } from "../api/adminApi";
import {
  Search,
  RefreshCcw,
  Plus,
  Edit,
  Trash2,
  Image as ImageIcon,
  Folder,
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
        Subcategory image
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

const SubCategory = () => {
  const navigate = useNavigate();
  const [subCategories, setSubCategories] = useState([]);
  const [categories, setCategories] = useState([]);
  const [productCounts, setProductCounts] = useState({});
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [originalSubCategories, setOriginalSubCategories] = useState([]);

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingSubCategory, setEditingSubCategory] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    category: "",
    description: "",
    discountPercentage: 0,
  });

  const [imagePreview, setImagePreview] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [formErrors, setFormErrors] = useState({});

  const loadProductCounts = async (list) => {
    const results = await Promise.allSettled(
      list.map(async (subCategory) => {
        const categoryId =
          typeof subCategory.category === "object"
            ? subCategory.category._id
            : subCategory.category;
        const countRes = await adminApi.getProductCount(categoryId, subCategory._id);
        return { id: subCategory._id, count: countRes.data.count || 0 };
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

  const fetchSubCategories = useCallback(async () => {
    setLoading(true);
    const timeoutId = setTimeout(() => setLoading(false), 5000);

    try {
      const [subRes, catRes] = await Promise.allSettled([
        adminApi.getSubCategories(),
        adminApi.getCategories(),
      ]);

      if (subRes.status === "fulfilled" && subRes.value.data.success !== false) {
        const subCategoriesData =
          subRes.value.data.subCategories || subRes.value.data.data || [];
        setSubCategories(subCategoriesData);
        setOriginalSubCategories(subCategoriesData);
        await loadProductCounts(subCategoriesData);
      } else if (subRes.status === "rejected") {
        toast.error("Failed to load subcategories");
      }

      if (catRes.status === "fulfilled") {
        const catData = catRes.value.data.categories || catRes.value.data.data || [];
        setCategories(catData);
      }
    } catch (error) {
      console.error("Error fetching subcategories:", error);
      toast.error("Failed to load subcategories");
    } finally {
      clearTimeout(timeoutId);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSubCategories();
  }, [fetchSubCategories]);

  useEffect(() => {
    const delay = setTimeout(() => {
      if (!search.trim()) {
        setSubCategories(originalSubCategories);
        return;
      }
      const filtered = originalSubCategories.filter((subCat) =>
        subCat.name?.toLowerCase().includes(search.toLowerCase())
      );
      setSubCategories(filtered);
    }, 200);

    return () => clearTimeout(delay);
  }, [search, originalSubCategories]);

  const handleRowClick = (subCategory) => {
    const name = encodeURIComponent(subCategory.name || "");
    navigate(`/product-filter?subCategory=${subCategory._id}&name=${name}`);
  };

  const clearSearch = () => {
    setSearch("");
  };

  const getCategoryName = (category) => {
    if (!category) return "—";
    if (typeof category === "object") {
      return category.name || "—";
    }
    const cat = categories.find((c) => c._id === category);
    return cat ? cat.name : "—";
  };

  const validateForm = useCallback(() => {
    const errors = {};
    if (!formData.name.trim()) {
      errors.name = "Subcategory name is required";
    }
    if (!formData.category) {
      errors.category = "Please select a category";
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  }, [formData]);

  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: "Delete Subcategory",
      text: "Are you sure you want to delete this subcategory?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#525252",
      confirmButtonText: "Yes, Delete",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    try {
      const response = await adminApi.deleteSubCategory(id);
      if (response.data.success || response.data.message) {
        toast.success("Subcategory deleted successfully");
        fetchSubCategories();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to delete subcategory");
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      category: "",
      description: "",
      discountPercentage: 0,
    });
    setImagePreview(null);
    setImageFile(null);
    setEditingSubCategory(null);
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
      data.append("category", formData.category);
      if (formData.description) {
        data.append("description", formData.description);
      }
      if (formData.discountPercentage >= 0) {
        data.append("discountPercentage", Number(formData.discountPercentage || 0));
      }
      if (imageFile) {
        data.append("image", imageFile);
      }

      const response = editingSubCategory
        ? await adminApi.updateSubCategory(editingSubCategory._id, data)
        : await adminApi.createSubCategory(data);

      if (response.data && (response.data.success || response.data.message)) {
        toast.success(
          response.data.message ||
            (editingSubCategory
              ? "Subcategory updated successfully"
              : "Subcategory created successfully")
        );
        setIsDrawerOpen(false);
        resetForm();
        fetchSubCategories();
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

  const openEditDrawer = (subCategory) => {
    const categoryId =
      typeof subCategory.category === "object"
        ? subCategory.category._id
        : subCategory.category;

    setEditingSubCategory(subCategory);
    setFormData({
      name: subCategory.name || "",
      category: categoryId || "",
      description: subCategory.description || "",
      discountPercentage: subCategory.discountPercentage ?? 0,
    });

    const imageUrl = subCategory.imageUrl || subCategory.image;
    setImagePreview(imageUrl);
    setImageFile(null);
    setIsDrawerOpen(true);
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
      {/* Category / SubCategory Tabs */}
      <div className="flex items-center gap-1 mb-5 bg-[#f4f4f5] dark:bg-[#232325] p-1 rounded-[10px] w-fit border border-neutral-900/[0.08] dark:border-white/[0.08]">
        <button
          type="button"
          onClick={() => navigate("/catagories")}
          className="px-3.5 py-1.5 rounded-[8px] text-[13px] font-medium text-[#525252] dark:text-[#a1a1a6] hover:text-[#171717] dark:hover:text-[#ededed] transition-colors"
        >
          Categories
        </button>
        <button
          type="button"
          className="px-3.5 py-1.5 rounded-[8px] text-[13px] font-medium bg-white dark:bg-[#19191b] text-[#171717] dark:text-[#ededed] border border-neutral-900/[0.08] dark:border-white/[0.08]"
        >
          Subcategories
        </button>
      </div>

      <PageHeader
        title="Subcategories"
        subtitle="Manage product subcategories under parent categories."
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
              Add subcategory
            </button>
            <button
              type="button"
              onClick={fetchSubCategories}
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
          <p className="text-[12px] text-[#737373] dark:text-[#85858b]">Total subcategories</p>
          <p className="font-mono tabular-nums text-[22px] font-medium text-[#171717] dark:text-[#ededed] mt-1">
            {originalSubCategories.length}
          </p>
        </div>
        <div className="bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[12px] p-4">
          <p className="text-[12px] text-[#737373] dark:text-[#85858b]">Showing</p>
          <p className="font-mono tabular-nums text-[22px] font-medium text-[#171717] dark:text-[#ededed] mt-1">
            {subCategories.length}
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
            placeholder="Search subcategory..."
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
        {loading && subCategories.length === 0 ? (
          <div className="py-16 text-center text-[13px] text-[#737373] dark:text-[#85858b]">
            Loading subcategories...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-[13px] text-[#171717] dark:text-[#ededed]">
              <thead className="bg-[#f4f4f5] dark:bg-[#232325] text-[#525252] dark:text-[#a1a1a6] border-b border-neutral-900/[0.08] dark:border-white/[0.08]">
                <tr>
                  <th className="px-4 py-3 text-left font-medium">#</th>
                  <th className="px-4 py-3 text-left font-medium">Image</th>
                  <th className="px-4 py-3 text-left font-medium">Name</th>
                  <th className="px-4 py-3 text-left font-medium">Parent category</th>
                  <th className="px-4 py-3 text-left font-medium">Description</th>
                  <th className="px-4 py-3 text-left font-medium">Products</th>
                  <th className="px-4 py-3 text-left font-medium">Discount</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-900/[0.08] dark:divide-white/[0.08]">
                {subCategories.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="text-center py-12">
                      <Folder
                        className="w-10 h-10 text-[#737373] dark:text-[#85858b] mx-auto mb-2"
                        strokeWidth={1.5}
                      />
                      <p className="text-[13px] text-[#737373] dark:text-[#85858b]">
                        No subcategories found
                      </p>
                    </td>
                  </tr>
                ) : (
                  subCategories.map((subCategory, index) => (
                    <tr
                      key={subCategory._id}
                      onClick={() => handleRowClick(subCategory)}
                      className="hover:bg-[#fafafa] dark:hover:bg-[#232325]/60 transition-colors cursor-pointer"
                    >
                      <td className="px-4 py-3 font-mono tabular-nums text-[#737373] dark:text-[#85858b]">
                        {index + 1}
                      </td>
                      <td className="px-4 py-3">
                        {subCategory.imageUrl || subCategory.image ? (
                          <img
                            src={getImageUrl(subCategory.imageUrl || subCategory.image)}
                            alt={subCategory.name}
                            className="w-11 h-11 object-cover rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08]"
                          />
                        ) : (
                          <div className="w-11 h-11 bg-[#f4f4f5] dark:bg-[#232325] rounded-[8px] flex items-center justify-center">
                            <ImageIcon
                              className="w-5 h-5 text-[#737373] dark:text-[#85858b]"
                              strokeWidth={1.5}
                            />
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 font-medium">{subCategory.name || "—"}</td>
                      <td className="px-4 py-3">
                        <span className="text-[12px] px-2.5 py-0.5 rounded-[6px] bg-[#f4f4f5] dark:bg-[#232325] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[#525252] dark:text-[#a1a1a6]">
                          {getCategoryName(subCategory.category)}
                        </span>
                      </td>
                      <td className="px-4 py-3 max-w-xs truncate text-[#525252] dark:text-[#a1a1a6]">
                        {subCategory.description || "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-[12px] px-2.5 py-0.5 rounded-[6px] bg-[#f4f4f5] dark:bg-[#232325] border border-neutral-900/[0.08] dark:border-white/[0.08]">
                          <Package className="w-3.5 h-3.5 text-[#737373] dark:text-[#85858b]" strokeWidth={1.5} />
                          {productCounts[subCategory._id] || 0}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-mono tabular-nums text-[12px] font-medium text-[#059669] dark:text-[#10b981]">
                          {subCategory.discountPercentage || 0}%
                        </span>
                      </td>
                      <td
                        className="px-4 py-3 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditDrawer(subCategory)}
                            className="p-1.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[#525252] dark:text-[#a1a1a6] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors"
                            title="Edit"
                          >
                            <Edit className="w-4 h-4" strokeWidth={1.5} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(subCategory._id)}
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

      {/* Add/Edit SubCategory Drawer */}
      <DrawerShell
        isOpen={isDrawerOpen}
        onClose={() => {
          setIsDrawerOpen(false);
          resetForm();
        }}
        title={editingSubCategory ? "Edit subcategory" : "Add subcategory"}
        subtitle="Assign to a parent category and configure discount"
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
              Parent category <span className="text-[#dc2626]">*</span>
            </label>
            <select
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              className="w-full px-3 py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] text-[#171717] dark:text-[#ededed] focus:outline-none focus:ring-2 focus:ring-[#059669]/30"
            >
              <option value="">Select a category</option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name}
                </option>
              ))}
            </select>
            {formErrors.category && (
              <p className="text-[12px] text-[#dc2626] mt-1">{formErrors.category}</p>
            )}
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6] mb-1.5">
              Subcategory name <span className="text-[#dc2626]">*</span>
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Enter subcategory name"
              className="w-full px-3 py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] text-[#171717] dark:text-[#ededed] focus:outline-none focus:ring-2 focus:ring-[#059669]/30"
            />
            {formErrors.name && (
              <p className="text-[12px] text-[#dc2626] mt-1">{formErrors.name}</p>
            )}
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6] mb-1.5">
              Discount (%)
            </label>
            <input
              type="number"
              value={formData.discountPercentage !== undefined ? formData.discountPercentage : ""}
              min={0}
              max={100}
              placeholder="0-100%"
              onChange={(e) => {
                let value = e.target.value;
                if (value === "") {
                  setFormData({ ...formData, discountPercentage: "" });
                  return;
                }
                value = Number(value);
                if (value < 0) value = 0;
                if (value > 100) value = 100;
                setFormData({ ...formData, discountPercentage: value });
              }}
              onBlur={() => {
                if (formData.discountPercentage === "") {
                  setFormData({ ...formData, discountPercentage: 0 });
                }
              }}
              className="w-full px-3 py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] font-mono text-[#171717] dark:text-[#ededed] focus:outline-none focus:ring-2 focus:ring-[#059669]/30"
            />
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
              {loading ? "Saving..." : editingSubCategory ? "Update subcategory" : "Create subcategory"}
            </button>
          </div>
        </form>
      </DrawerShell>
    </PageContainer>
  );
};

export default SubCategory;
