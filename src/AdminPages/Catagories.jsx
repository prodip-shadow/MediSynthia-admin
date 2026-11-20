import React, { useEffect, useState, useCallback, useRef } from "react";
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
        Category image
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

const Catagories = () => {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [productCounts, setProductCounts] = useState({});
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    discountPercentage: "",
  });
  const [imagePreview, setImagePreview] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [homepageBanners, setHomepageBanners] = useState([]);
  const [bannerMode, setBannerMode] = useState("none"); // 'none' | 'homepage' | 'upload'
  const [selectedBannerUrl, setSelectedBannerUrl] = useState("");
  const [bannerFile, setBannerFile] = useState(null);
  const [bannerPreview, setBannerPreview] = useState(null);
  const [formErrors, setFormErrors] = useState({});
  const [totalCategory, setTotalCategory] = useState([]);
  const isInitialMount = useRef(true);

  const loadProductCounts = async (list) => {
    const results = await Promise.allSettled(
      list.map(async (cat) => {
        const res = await adminApi.getProductCount(cat._id, null);
        return { id: cat._id, count: res.data.count || 0 };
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

  const fetchCategories = useCallback(async () => {
    setLoading(true);
    const timeoutId = setTimeout(() => setLoading(false), 5000);

    try {
      const response = await adminApi.getCategories();
      if (!response.data.success) {
        toast.error("Failed to fetch categories");
        return;
      }

      const categoriesData = response.data.categories || response.data.data || [];
      setCategories(categoriesData);
      setTotalCategory(categoriesData);
      await loadProductCounts(categoriesData);
    } catch (err) {
      console.error(err);
      toast.error("Failed to load categories");
    } finally {
      clearTimeout(timeoutId);
      setLoading(false);
    }
  }, []);

  const fetchHomepageBanners = useCallback(async () => {
    try {
      const res = await adminApi.getAllBanners();
      const list = res.data?.banners || res.data?.data || res.data || [];
      if (Array.isArray(list)) {
        setHomepageBanners(list);
      }
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    Promise.allSettled([fetchCategories(), fetchHomepageBanners()]);
  }, [fetchCategories, fetchHomepageBanners]);

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }

    const searchCategories = async () => {
      if (!search.trim()) {
        fetchCategories();
        return;
      }

      try {
        setLoading(true);
        const response = await adminApi.searchCategories(search);
        if (response.data.success) {
          const results = response.data.categories || response.data.data || [];
          setCategories(results);
          await loadProductCounts(results);
        }
      } catch {
        toast.error("Search failed");
      } finally {
        setLoading(false);
      }
    };

    const delay = setTimeout(searchCategories, 400);
    return () => clearTimeout(delay);
  }, [search, fetchCategories]);

  const validateForm = useCallback(() => {
    const errors = {};
    if (!formData.name.trim()) {
      errors.name = "Category name is required";
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  }, [formData]);

  const clearSearch = () => {
    setSearch("");
  };

  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: "Delete Category",
      text: "Are you sure you want to delete this category? All subcategories under it may be affected.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#525252",
      confirmButtonText: "Yes, Delete",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    try {
      const response = await adminApi.deleteCategory(id);
      if (response.data.success || response.data.message) {
        toast.success("Category deleted successfully");
        fetchCategories();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to delete category");
    }
  };

  const resetForm = () => {
    setFormData({ name: "", discountPercentage: "", description: "" });
    setImagePreview(null);
    setImageFile(null);
    setBannerMode("none");
    setSelectedBannerUrl("");
    setBannerFile(null);
    setBannerPreview(null);
    setEditingCategory(null);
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
      if (formData.discountPercentage || formData.discountPercentage === 0) {
        data.append("discountPercentage", formData.discountPercentage);
      }
      if (imageFile) {
        data.append("image", imageFile);
      }
      if (bannerMode === "upload" && bannerFile) {
        data.append("banner", bannerFile);
      } else if (bannerMode === "homepage" && selectedBannerUrl) {
        data.append("bannerUrl", selectedBannerUrl);
      } else if (bannerMode === "none") {
        data.append("bannerUrl", "");
      }

      const response = editingCategory
        ? await adminApi.updateCategory(editingCategory._id, data)
        : await adminApi.createCategory(data);

      if (response.data && (response.data.message || response.data.category)) {
        toast.success(
          response.data.message ||
            (editingCategory ? "Category updated successfully" : "Category created successfully")
        );
        setIsDrawerOpen(false);
        resetForm();
        fetchCategories();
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

  const openEditDrawer = (category) => {
    setEditingCategory(category);
    setFormData({
      name: category.name,
      discountPercentage: category.discountPercentage || "",
      description: category.description || "",
    });
    setImagePreview(category.imageUrl || category.image || null);
    setImageFile(null);

    if (category.bannerUrl) {
      const isFromHomepage = homepageBanners.some((b) => b.addImgUrl === category.bannerUrl);
      if (isFromHomepage) {
        setBannerMode("homepage");
        setSelectedBannerUrl(category.bannerUrl);
        setBannerPreview(category.bannerUrl);
      } else {
        setBannerMode("upload");
        setSelectedBannerUrl("");
        setBannerPreview(category.bannerUrl);
      }
    } else {
      setBannerMode("none");
      setSelectedBannerUrl("");
      setBannerPreview(null);
    }
    setBannerFile(null);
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

  const handleRowClick = (category) => {
    const name = encodeURIComponent(category.name || "");
    navigate(`/product-filter?category=${category._id}&name=${name}`);
  };

  return (
    <PageContainer>
      {/* Category / SubCategory Tabs */}
      <div className="flex items-center gap-1 mb-5 bg-[#f4f4f5] dark:bg-[#232325] p-1 rounded-[10px] w-fit border border-neutral-900/[0.08] dark:border-white/[0.08]">
        <button
          type="button"
          className="px-3.5 py-1.5 rounded-[8px] text-[13px] font-medium bg-white dark:bg-[#19191b] text-[#171717] dark:text-[#ededed] border border-neutral-900/[0.08] dark:border-white/[0.08]"
        >
          Categories
        </button>
        <button
          type="button"
          onClick={() => navigate("/sub-category")}
          className="px-3.5 py-1.5 rounded-[8px] text-[13px] font-medium text-[#525252] dark:text-[#a1a1a6] hover:text-[#171717] dark:hover:text-[#ededed] transition-colors"
        >
          Subcategories
        </button>
      </div>

      <PageHeader
        title="Categories"
        subtitle="Manage top-level product categories and category-level discounts."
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
              Add category
            </button>
            <button
              type="button"
              onClick={() => navigate("/sub-category")}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] text-[13px] font-medium text-[#171717] dark:text-[#ededed] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors"
            >
              Manage subcategories
            </button>
            <button
              type="button"
              onClick={fetchCategories}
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
          <p className="text-[12px] text-[#737373] dark:text-[#85858b]">Total categories</p>
          <p className="font-mono tabular-nums text-[22px] font-medium text-[#171717] dark:text-[#ededed] mt-1">
            {totalCategory.length}
          </p>
        </div>
        <div className="bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[12px] p-4">
          <p className="text-[12px] text-[#737373] dark:text-[#85858b]">Showing</p>
          <p className="font-mono tabular-nums text-[22px] font-medium text-[#171717] dark:text-[#ededed] mt-1">
            {categories.length}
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
            placeholder="Search category..."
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
        {loading && categories.length === 0 ? (
          <div className="py-16 text-center text-[13px] text-[#737373] dark:text-[#85858b]">
            Loading categories...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-[13px] text-[#171717] dark:text-[#ededed]">
              <thead className="bg-[#f4f4f5] dark:bg-[#232325] text-[#525252] dark:text-[#a1a1a6] border-b border-neutral-900/[0.08] dark:border-white/[0.08]">
                <tr>
                  <th className="px-4 py-3 text-left font-medium">#</th>
                  <th className="px-4 py-3 text-left font-medium">Image</th>
                  <th className="px-4 py-3 text-left font-medium">Name</th>
                  <th className="px-4 py-3 text-left font-medium">Description</th>
                  <th className="px-4 py-3 text-left font-medium">Products</th>
                  <th className="px-4 py-3 text-left font-medium">Discount</th>
                  <th className="px-4 py-3 text-left font-medium">Created</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-900/[0.08] dark:divide-white/[0.08]">
                {categories.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="text-center py-12">
                      <Folder
                        className="w-10 h-10 text-[#737373] dark:text-[#85858b] mx-auto mb-2"
                        strokeWidth={1.5}
                      />
                      <p className="text-[13px] text-[#737373] dark:text-[#85858b]">
                        No categories found
                      </p>
                    </td>
                  </tr>
                ) : (
                  categories.map((category, index) => (
                    <tr
                      key={category._id}
                      onClick={() => handleRowClick(category)}
                      className="hover:bg-[#fafafa] dark:hover:bg-[#232325]/60 transition-colors cursor-pointer"
                    >
                      <td className="px-4 py-3 font-mono tabular-nums text-[#737373] dark:text-[#85858b]">
                        {index + 1}
                      </td>
                      <td className="px-4 py-3">
                        {category.imageUrl || category.image ? (
                          <img
                            src={getImageUrl(category.imageUrl || category.image)}
                            alt={category.name}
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
                      <td className="px-4 py-3 font-medium">{category.name || "—"}</td>
                      <td className="px-4 py-3 max-w-xs truncate text-[#525252] dark:text-[#a1a1a6]">
                        {category.description || "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-[12px] px-2.5 py-0.5 rounded-[6px] bg-[#f4f4f5] dark:bg-[#232325] border border-neutral-900/[0.08] dark:border-white/[0.08]">
                          <Package className="w-3.5 h-3.5 text-[#737373] dark:text-[#85858b]" strokeWidth={1.5} />
                          {productCounts[category._id] || 0}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-mono tabular-nums text-[12px] font-medium text-[#059669] dark:text-[#10b981]">
                          {category.discountPercentage || 0}%
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums text-[12px] text-[#737373] dark:text-[#85858b]">
                        {category.createdAt ? new Date(category.createdAt).toLocaleDateString() : "—"}
                      </td>
                      <td
                        className="px-4 py-3 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditDrawer(category)}
                            className="p-1.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[#525252] dark:text-[#a1a1a6] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors"
                            title="Edit"
                          >
                            <Edit className="w-4 h-4" strokeWidth={1.5} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(category._id)}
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

      {/* Add/Edit Category Drawer */}
      <DrawerShell
        isOpen={isDrawerOpen}
        onClose={() => {
          setIsDrawerOpen(false);
          resetForm();
        }}
        title={editingCategory ? "Edit category" : "Add category"}
        subtitle="Configure category details, image, and discount"
        width="max-w-md"
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-[13px]">
          <ImageUpload
            onImageSelect={handleImageChange}
            currentImage={imagePreview}
            loading={loading}
          />

          {/* Category Banner (Optional) */}
          <div className="space-y-2">
            <label className="block text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6]">
              Category banner (optional)
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: "none", label: "No banner" },
                { id: "homepage", label: "From homepage" },
                { id: "upload", label: "Upload new" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setBannerMode(opt.id);
                    if (opt.id === "none") {
                      setSelectedBannerUrl("");
                      setBannerFile(null);
                      setBannerPreview(null);
                    }
                  }}
                  className={`py-2 px-2.5 rounded-[8px] text-[12px] font-medium border transition-colors ${
                    bannerMode === opt.id
                      ? "bg-[#171717] dark:bg-[#ededed] text-white dark:text-[#141415] border-transparent"
                      : "bg-[#fafafa] dark:bg-[#141415] text-[#525252] dark:text-[#a1a1a6] border-neutral-900/[0.08] dark:border-white/[0.08] hover:bg-[#f4f4f5] dark:hover:bg-[#232325]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {bannerMode === "homepage" && (
              <div>
                {homepageBanners.length === 0 ? (
                  <p className="text-[12px] text-[#737373] dark:text-[#85858b] bg-[#fafafa] dark:bg-[#141415] p-3 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08]">
                    No homepage banners found. Upload one in Carousel or choose "Upload new".
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto p-1">
                    {homepageBanners.map((b) => {
                      const isSelected = selectedBannerUrl === b.addImgUrl;
                      return (
                        <button
                          key={b._id}
                          type="button"
                          onClick={() => {
                            setSelectedBannerUrl(b.addImgUrl);
                            setBannerPreview(b.addImgUrl);
                            setBannerFile(null);
                          }}
                          className={`relative rounded-[8px] overflow-hidden border-2 aspect-[16/7] transition-colors ${
                            isSelected
                              ? "border-[#059669]"
                              : "border-neutral-900/[0.08] dark:border-white/[0.08]"
                          }`}
                        >
                          <img
                            src={getImageUrl(b.addImgUrl)}
                            alt={b.addDescription || "Homepage Banner"}
                            className="w-full h-full object-cover"
                          />
                          {isSelected && (
                            <span className="absolute top-1 right-1 bg-[#059669] text-white rounded-full p-0.5">
                              <CheckCircle className="w-3 h-3" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {bannerMode === "upload" && (
              <label className="flex flex-col items-center justify-center border border-dashed border-neutral-900/[0.15] dark:border-white/[0.15] hover:border-[#059669] rounded-[8px] p-4 cursor-pointer bg-[#fafafa] dark:bg-[#141415] transition-colors">
                <Upload className="w-4 h-4 text-[#737373] dark:text-[#85858b] mb-1" strokeWidth={1.5} />
                <span className="text-[12px] text-[#525252] dark:text-[#a1a1a6]">
                  Click to upload category banner
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      setBannerFile(f);
                      setBannerPreview(URL.createObjectURL(f));
                      setSelectedBannerUrl("");
                    }
                  }}
                />
              </label>
            )}

            {bannerMode !== "none" && bannerPreview && (
              <div className="relative rounded-[8px] overflow-hidden border border-neutral-900/[0.08] dark:border-white/[0.08] aspect-[16/5] bg-[#f4f4f5] dark:bg-[#232325]">
                <img
                  src={getImageUrl(bannerPreview)}
                  alt="Category Banner Preview"
                  className="w-full h-full object-cover"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6] mb-1.5">
              Category name <span className="text-[#dc2626]">*</span>
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Enter category name"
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
              placeholder="0-100%"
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
              {loading ? "Saving..." : editingCategory ? "Update category" : "Create category"}
            </button>
          </div>
        </form>
      </DrawerShell>
    </PageContainer>
  );
};

export default Catagories;
