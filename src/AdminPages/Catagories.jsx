import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from 'framer-motion';
import { adminApi, API_URL } from "../api/adminApi";
import {
  Loader2, Search, RefreshCcw, Plus, Edit, Trash2,
  Image as ImageIcon, X, Folder, Upload, CheckCircle,
  AlertCircle, Package
} from "lucide-react";
import { toast } from "react-toastify";
import Swal from "sweetalert2";

const StatCard = ({ title, value }) => (
  <div className="bg-white p-4 rounded-xl shadow-sm flex flex-col items-center hover:shadow-lg transition-all duration-300">
    <p className="text-sm text-gray-500">{title}</p>
    <h2 className="text-2xl font-bold text-gray-800 mt-1">{value}</h2>
  </div>
);

const Modal = ({ isOpen, onClose, title, children, size = "md" }) => {
  if (!isOpen) return null;

  const sizeClasses = {
    sm: "max-w-md",
    md: "max-w-lg",
    lg: "max-w-2xl",
    xl: "max-w-4xl"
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
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-200 rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>
        <div className="overflow-y-auto p-6 flex-1">
          {children}
        </div>
      </motion.div>
    </div>
  );
};

// Form Field Component
const FormField = ({ label, children, required = false, className = "" }) => (
  <div className={className}>
    <label className="block text-sm font-medium text-gray-700 mb-1.5">
      {label} {required && <span className="text-red-500">*</span>}
    </label>
    {children}
  </div>
);

const Input = ({ error, ...props }) => (
  <input
    {...props}
    className={`w-full px-4 py-3 bg-gray-50 border-2 rounded-xl appearance-none
      focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent
      transition-all duration-200 ${error ? 'border-red-300 bg-red-50' : 'border-gray-200 hover:border-emerald-300'}
      disabled:bg-gray-100 disabled:cursor-not-allowed`}
  />
);

const Textarea = ({ error, ...props }) => (
  <textarea
    {...props}
    className={`w-full px-4 py-3 bg-gray-50 border-2 rounded-xl appearance-none resize-none
      focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent
      transition-all duration-200 ${error ? 'border-red-300 bg-red-50' : 'border-gray-200 hover:border-emerald-300'}`}
  />
);

// Image Upload Component
const ImageUpload = ({ onImageSelect, currentImage, loading }) => {
  const [preview, setPreview] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (currentImage) {
      setPreview(getImageUrl(currentImage));
    } else {
      setPreview(null);
    }
  }, [currentImage]);

  const getImageUrl = (url) => {
    if (!url) return null;
    if (url.startsWith('http') || url.startsWith('blob:')) return url;
    return `${API_URL}${url}`;
  };

  const handleFile = (file) => {
    if (file && file.type.startsWith('image/')) {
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
    <div className="space-y-2">
      <label className="block text-sm font-medium text-gray-700">Category Image</label>
      <div
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`relative border-2 border-dashed rounded-xl p-6 text-center transition-all duration-300
          ${isDragging ? 'border-emerald-500 bg-emerald-50' : 'border-gray-300 hover:border-emerald-400 hover:bg-gray-50'}
          ${preview ? 'border-solid' : ''}`}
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
              className="max-h-40 mx-auto rounded-lg object-contain shadow-md"
            />
            <div className="absolute -top-2 -right-2 bg-white rounded-full p-1 shadow-lg">
              <CheckCircle className="w-5 h-5 text-emerald-500" />
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center py-4">
            <div className={`w-14 h-14 rounded-full flex items-center justify-center mb-3 transition-colors
              ${isDragging ? 'bg-emerald-100' : 'bg-gray-100'}`}>
              <Upload className={`w-7 h-7 ${isDragging ? 'text-emerald-600' : 'text-gray-400'}`} />
            </div>
            <p className="text-gray-600 font-medium">Drop image or click to upload</p>
            <p className="text-sm text-gray-400 mt-1">PNG, JPG, WEBP</p>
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
  const [filterStatus, setFilterStatus] = useState("All");

  const [isModalOpen, setIsModalOpen] = useState(false);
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

  useEffect(() => {
    fetchCategories();
    fetchHomepageBanners();
  }, []);

  const fetchHomepageBanners = async () => {
    try {
      const res = await adminApi.getAllBanners();
      const list = res.data?.banners || res.data?.data || res.data || [];
      if (Array.isArray(list)) {
        setHomepageBanners(list);
      }
    } catch {
      // silent
    }
  };

  // Inside fetchCategories
  const fetchCategories = async () => {
    try {
      setLoading(true);
      const response = await adminApi.getCategories();
      if (!response.data.success) return toast.error("Failed to fetch categories");

      const categoriesData = response.data.categories || response.data.data || [];
      setCategories(categoriesData);
      setTotalCategory(categoriesData)

      // Fetch product counts in parallel
      const counts = await Promise.all(
        categoriesData.map(async (cat) => {
          try {
            const res = await adminApi.getProductCount(cat._id, null);
            return { id: cat._id, count: res.data.count || 0 };
          } catch {
            return { id: cat._id, count: 0 };
          }
        })
      );
      const countsObj = {};
      counts.forEach(c => countsObj[c.id] = c.count);
      setProductCounts(countsObj);

    } catch (err) {
      console.error(err);
      toast.error("Failed to load categories");
    } finally {
      setLoading(false);
    }
  };


  // Only prepend API URL for backend image paths
  const getImageUrl = (url) => {
    if (!url) return null;
    if (url.startsWith('http') || url.startsWith('blob:')) return url;
    return `${API_URL}${url}`;
  };

  // Validate form
  const validateForm = useCallback(() => {
    const errors = {};

    if (!formData.name.trim()) {
      errors.name = "Category name is required";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  }, [formData]);

  useEffect(() => {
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

          // Update product counts for searched categories
          const counts = await Promise.all(
            results.map(async (cat) => {
              try {
                const res = await adminApi.getProductCount(cat._id, null);
                return { id: cat._id, count: res.data.count || 0 };
              } catch {
                return { id: cat._id, count: 0 };
              }
            })
          );
          const countsObj = {};
          counts.forEach(c => countsObj[c.id] = c.count);
          setProductCounts(countsObj);
        }
      } catch (error) {
        toast.error("Search failed");
      } finally {
        setLoading(false);
      }
    };

    const delay = setTimeout(() => {
      searchCategories();
    }, 400);

    return () => clearTimeout(delay);
  }, [search]);


  const clearSearch = () => {
    setSearch("");
    fetchCategories();
  };

  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: "Delete Category?",
      text: "Are you sure you want to delete this category? All subcategories under it may be affected.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Yes, Delete",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    try {
      const response = await adminApi.deleteCategory(id);
      if (response.data.success || response.data.message) {
        Swal.fire({
          title: "Deleted!",
          text: "Category deleted successfully.",
          icon: "success",
          confirmButtonColor: "#10b981",
        });
        toast.success("Category deleted successfully");
        fetchCategories();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to delete category");
    }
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
      if(formData.discountPercentage || formData.discountPercentage==0){
        data.append("discountPercentage",formData.discountPercentage);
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

      let response;
      if (editingCategory) {
        response = await adminApi.updateCategory(editingCategory._id, data);
      } else {
        response = await adminApi.createCategory(data);
      }


      if (response.data && (response.data.message || response.data.category)) {
        toast.success(response.data.message || (editingCategory ? "Category updated successfully" : "Category created successfully"));
        setIsModalOpen(false);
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

  const openEditModal = (category) => {
    setEditingCategory(category);
    setFormData({
      name: category.name,
      discountPercentage: category.discountPercentage || "",
      description: category.description || ""
    });
    // Handle image URL from backend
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
    setIsModalOpen(true);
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
    // Navigate to products page filtered by this category
    const name = encodeURIComponent(category.name || "");
    navigate(`/product-filter?category=${category._id}&name=${name}`);
  };

  return (
    <section className="mx-auto mt-6 px-4">
      {/* Category / SubCategory Tabs */}
      <div className="flex items-center gap-2 mb-4 bg-gray-100 p-1.5 rounded-xl w-fit">
        <button
          className="px-4 py-2 rounded-lg text-sm font-bold bg-white text-emerald-700 shadow-sm"
        >
          Categories
        </button>
        <button
          onClick={() => navigate('/sub-category')}
          className="px-4 py-2 rounded-lg text-sm font-semibold text-gray-600 hover:text-emerald-700 hover:bg-white/50 transition flex items-center gap-1.5"
        >
          <span>Subcategories</span>
          <span className="text-xs bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">
            Add / View
          </span>
        </button>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 p-6 text-white shadow-lg"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex flex-col">
            <div className="flex items-center gap-3">
              <Folder className="h-8 w-8" />
              <h1 className="text-2xl font-semibold">Categories</h1>
            </div>
            <p className="text-white/80 text-sm mt-1">Manage your product categories</p>
          </div>

          {/* Search */}
          <form className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search category..."
              className="w-full rounded-lg bg-white/90 pl-9 pr-20 py-2 text-sm sm:text-base text-gray-800 focus:outline-none focus:ring-2 focus:ring-white"
            />
            {search && (
              <button
                type="button"
                onClick={clearSearch}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-sm"
              >
                clear
              </button>
            )}
          </form>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => { resetForm(); setIsModalOpen(true); }}
              className="flex items-center gap-1.5 bg-white hover:bg-gray-100 text-emerald-700 font-bold px-3.5 py-2 rounded-lg transition shadow-sm text-sm"
            >
              <Plus size={18} /> Add Category
            </button>
            <button
              onClick={() => navigate('/sub-category')}
              className="flex items-center gap-1.5 bg-emerald-900/60 hover:bg-emerald-900 text-white font-semibold px-3.5 py-2 rounded-lg transition shadow-sm border border-emerald-400/40 text-sm"
            >
              <span>Manage Subcategories &rarr;</span>
            </button>
            <button
              onClick={fetchCategories}
              className="flex items-center gap-1.5 bg-white/20 hover:bg-white/30 text-white px-3 py-2 rounded-lg transition text-sm"
            >
              <RefreshCcw size={16} /> <span>Refresh</span>
            </button>
          </div>
        </div>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl p-4 shadow-sm hover:shadow-md transition-all">
          <p className="text-sm text-gray-500">Total</p>
          <p className="text-2xl font-bold text-gray-800">{totalCategory.length}</p>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm hover:shadow-md transition-all">
          <p className="text-sm text-gray-500">Active</p>
          <p className="text-2xl font-bold text-gray-800">{totalCategory.length}</p>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-lg shadow border border-gray-200 bg-white">
        {loading ? (
          <div className="flex justify-center items-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
          </div>
        ) : (
          <table className="min-w-full text-sm text-gray-700">
            <thead className="bg-gray-50 text-gray-600 uppercase text-xs">
              <tr>
                <th className="px-4 py-3 text-left">#</th>
                <th className="px-4 py-3 text-left">Image</th>
                <th className="px-4 py-3 text-left">Name</th>
                <th className="px-4 py-3 text-left">Description</th>
                <th className="px-4 py-3 text-left">Products</th>
                <th className="px-4 py-3 text-left">Discount</th>
                <th className="px-4 py-3 text-left">Created</th>
                <th className="px-4 py-3 text-left">Actions</th>
              </tr>
            </thead>
            <tbody>
              {categories.length === 0 ? (
                <tr>
                  <td colSpan="8" className="text-center py-12">
                    <div className="flex flex-col items-center">
                      <Folder className="w-12 h-12 text-gray-300 mb-3" />
                      <p className="text-gray-500">No categories found</p>
                    </div>
                  </td>
                </tr>
              ) : (
                categories.map((category, index) => (
                  <tr
                    key={category._id}
                    onClick={() => handleRowClick(category)}
                    className="hover:bg-emerald-50 transition-colors border-t cursor-pointer"
                  >
                    <td className="px-4 py-3">
                      {index + 1}
                    </td>
                    <td className="px-4 py-3">
                      {category.imageUrl || category.image ? (
                        <img
                          src={getImageUrl(category.imageUrl || category.image)}
                          alt={category.name}
                          className="w-14 h-14 object-cover rounded-lg shadow-sm"
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="%23ddd" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>';
                          }}
                        />
                      ) : (
                        <div className="w-14 h-14 bg-gray-100 rounded-lg flex items-center justify-center">
                          <ImageIcon className="w-6 h-6 text-gray-400" />
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 font-medium">
                      {category.name || "—"}
                    </td>
                    <td className="px-4 py-3 max-w-xs truncate">
                      {category.description || "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span className="flex items-center gap-1.5 px-3 py-1 bg-blue-50 text-blue-700 rounded-lg font-medium">
                        <Package className="w-4 h-4" />
                        {productCounts[category._id] || 0}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-3 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-700">
                        {category.discountPercentage+"%"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {category.createdAt ? new Date(category.createdAt).toLocaleDateString() : "—"}
                    </td>
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      <div className="flex gap-2">
                        <button
                          onClick={() => openEditModal(category)}
                          className="flex items-center gap-1 text-blue-600 hover:text-blue-700 px-2 py-1 rounded hover:bg-blue-50 transition"
                        >
                          <Edit className="w-4 h-4" /> Edit
                        </button>
                        <button
                          onClick={() => handleDelete(category._id)}
                          className="flex items-center gap-1 text-red-500 hover:text-red-600 px-2 py-1 rounded hover:bg-red-50 transition"
                        >
                          <Trash2 className="w-4 h-4" /> Delete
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

      {/* Add/Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); resetForm(); }}
        title={editingCategory ? "Edit Category" : "Add New Category"}
        size="md"
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <ImageUpload
            onImageSelect={handleImageChange}
            currentImage={imagePreview}
            loading={loading}
          />

          {/* Category Banner (Optional) */}
          <FormField label="Category Banner (Optional — shows only on this Category page)">
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: "none", label: "No Banner" },
                  { id: "homepage", label: "From Homepage" },
                  { id: "upload", label: "Upload New" },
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
                    className={`py-2 px-3 rounded-xl text-xs font-semibold border transition ${
                      bannerMode === opt.id
                        ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                        : "bg-gray-50 text-gray-700 border-gray-200 hover:border-emerald-300"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {bannerMode === "homepage" && (
                <div className="space-y-2">
                  {homepageBanners.length === 0 ? (
                    <p className="text-xs text-gray-500 bg-gray-50 p-3 rounded-xl border border-gray-200">
                      No homepage banners found. Upload one in Carousel or choose &quot;Upload New&quot;.
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-40 overflow-y-auto p-1">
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
                            className={`relative rounded-xl overflow-hidden border-2 aspect-[16/7] transition ${
                              isSelected
                                ? "border-emerald-600 ring-2 ring-emerald-200"
                                : "border-gray-200 hover:border-emerald-300"
                            }`}
                          >
                            <img
                              src={getImageUrl(b.addImgUrl)}
                              alt={b.addDescription || "Homepage Banner"}
                              className="w-full h-full object-cover"
                            />
                            {isSelected && (
                              <span className="absolute top-1 right-1 bg-emerald-600 text-white rounded-full p-0.5">
                                <CheckCircle className="w-3.5 h-3.5" />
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
                <div className="space-y-2">
                  <label className="flex flex-col items-center justify-center border-2 border-dashed border-gray-300 hover:border-emerald-400 rounded-xl p-4 cursor-pointer bg-gray-50 transition">
                    <Upload className="w-5 h-5 text-emerald-600 mb-1" />
                    <span className="text-xs font-medium text-gray-700">
                      Click to upload category banner (won&apos;t show on Homepage)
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
                </div>
              )}

              {bannerMode !== "none" && bannerPreview && (
                <div className="relative rounded-xl overflow-hidden border border-gray-200 aspect-[16/5] bg-gray-100">
                  <img
                    src={getImageUrl(bannerPreview)}
                    alt="Category Banner Preview"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            </div>
          </FormField>

          <FormField label="Category Name" required error={formErrors.name}>
            <Input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Enter category name"
              error={formErrors.name}
            />
            {formErrors.name && <p className="text-red-500 text-xs mt-1">{formErrors.name}</p>}
          </FormField>

          <FormField label="Discount by category" required error={formErrors.discountPercentage}>
            <Input
              type="number"
              value={formData.discountPercentage !== undefined ? formData.discountPercentage : ""}
              min={0}
              max={100}
              onChange={(e) => {
                let value = e.target.value;

                // Allow empty string while typing
                if (value === "") {
                  setFormData({ ...formData, discountPercentage: "" });
                  return;
                }

                // Convert to number and clamp
                value = Number(value);
                if (value < 0) value = 0;
                if (value > 100) value = 100;

                setFormData({ ...formData, discountPercentage: value });
              }}
              onBlur={() => {
                // Set default 0 if empty when input loses focus
                if (formData.discountPercentage === "") {
                  setFormData({ ...formData, discountPercentage: 0 });
                }
              }}
              placeholder="Enter discount by category (0-100%)"
              error={formErrors.discountPercentage}
            />
            {formErrors.discountPercentage && (
              <p className="text-red-500 text-xs mt-1">{formErrors.discountPercentage}</p>
            )}
          </FormField>




          <FormField label="Description">
            <Textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Enter description..."
              rows={3}
            />
          </FormField>

          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-emerald-600 text-white py-2.5 rounded-xl hover:bg-emerald-700 transition font-medium flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Saving...
                </>
              ) : (
                editingCategory ? "Update" : "Create"
              )}
            </button>
            <button
              type="button"
              onClick={() => { setIsModalOpen(false); resetForm(); }}
              className="flex-1 bg-gray-200 text-gray-700 py-2.5 rounded-xl hover:bg-gray-300 transition font-medium"
            >
              Cancel
            </button>
          </div>
        </form>
      </Modal>
    </section>
  );
};

export default Catagories;
