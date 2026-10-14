import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from 'framer-motion';
import { adminApi, API_URL } from "../api/adminApi";
import {
  Loader2, Search, RefreshCcw, Plus, Edit, Trash2,
  Image as ImageIcon, X, Folder, Upload, CheckCircle,
  AlertCircle, ChevronDown, Package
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
      focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent
      transition-all duration-200 ${error ? 'border-red-300 bg-red-50' : 'border-gray-200 hover:border-indigo-300'}
      disabled:bg-gray-100 disabled:cursor-not-allowed`}
  />
);

const Textarea = ({ error, ...props }) => (
  <textarea
    {...props}
    className={`w-full px-4 py-3 bg-gray-50 border-2 rounded-xl appearance-none resize-none
      focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent
      transition-all duration-200 ${error ? 'border-red-300 bg-red-50' : 'border-gray-200 hover:border-indigo-300'}`}
  />
);

const Select = ({ value, onChange, options, placeholder, className = "", error }) => (
  <div className={`relative ${className}`}>
    <select
      value={value}
      onChange={onChange}
      className={`w-full px-4 py-3 bg-gray-50 border-2 rounded-xl appearance-none cursor-pointer 
        focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent
        transition-all duration-200 ${error ? 'border-red-300 bg-red-50' : 'border-gray-200 hover:border-indigo-300'}`}
    >
      <option value="">{placeholder}</option>
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
    <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
      <ChevronDown className="w-5 h-5 text-gray-400" />
    </div>
  </div>
);

// Image Upload Component for SubCategory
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

  // Only prepend API URL for backend image paths (not blob URLs)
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
      <label className="block text-sm font-medium text-gray-700">SubCategory Image</label>
      <div
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`relative border-2 border-dashed rounded-xl p-6 text-center transition-all duration-300
          ${isDragging ? 'border-indigo-500 bg-indigo-50' : 'border-gray-300 hover:border-indigo-400 hover:bg-gray-50'}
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
              <CheckCircle className="w-5 h-5 text-indigo-500" />
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center py-4">
            <div className={`w-14 h-14 rounded-full flex items-center justify-center mb-3 transition-colors
              ${isDragging ? 'bg-indigo-100' : 'bg-gray-100'}`}>
              <Upload className={`w-7 h-7 ${isDragging ? 'text-indigo-600' : 'text-gray-400'}`} />
            </div>
            <p className="text-gray-600 font-medium">Drop image or click</p>
            <p className="text-sm text-gray-400 mt-1">PNG, JPG, WEBP</p>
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


  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSubCategory, setEditingSubCategory] = useState(null);
 const [formData, setFormData] = useState({
  name: "",
  category: "",
  description: "",
  discountPercentage: 0
});

  const [imagePreview, setImagePreview] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [formErrors, setFormErrors] = useState({});

  // Load categories for dropdown
  useEffect(() => {
    const fetchSubCategories = async () => {
      try {
        setLoading(true);
        const response = await adminApi.getSubCategories();
        const data = response.data.subCategories || response.data.data || [];
        setSubCategories(data);
        setOriginalSubCategories(data); // store original for search reset
      } catch (error) {
        toast.error("Failed to fetch subcategories");
      } finally {
        setLoading(false);
      }
    };

    fetchSubCategories();
  }, []);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setLoading(true);
        const response = await adminApi.getCategories();
        const data = response.data.categories || response.data.data || [];
        setCategories(data);
      } catch (error) {
        toast.error("Failed to fetch subcategories");
      } finally {
        setLoading(false);
      }
    };

    fetchCategories();
  }, []);

  useEffect(() => {
    fetchSubCategories();
  }, []);

  const fetchSubCategories = async () => {
    try {
      setLoading(true);
      const response = await adminApi.getSubCategories();

      // Backend returns { success: true, subCategories: [...] }
      if (response.data.success !== false) {
        const subCategoriesData = response.data.subCategories || response.data.data || [];
        setSubCategories(subCategoriesData);

        // Fetch product count for each subcategory
        subCategoriesData.forEach(async (subCategory) => {
          try {
            const categoryId = typeof subCategory.category === 'object' ? subCategory.category._id : subCategory.category;
            const countRes = await adminApi.getProductCount(categoryId, subCategory._id);
            setProductCounts(prev => ({
              ...prev,
              [subCategory._id]: countRes.data.count || 0
            }));
          } catch (err) {
            console.error("Error fetching product count:", err);
          }
        });
      }
    } catch (error) {
      console.error("Error fetching subcategories:", error);
      toast.error("Failed to load subcategories");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const delay = setTimeout(() => {
      if (!search.trim()) {
        // Reset to full list if search is empty
        setSubCategories(originalSubCategories);
        return;
      }

      setLoading(true);
      try {
        const filtered = originalSubCategories.filter(subCat =>
          subCat.name.toLowerCase().includes(search.toLowerCase())
        );
        setSubCategories(filtered);
      } catch (error) {
        toast.error("Search failed");
      } finally {
        setLoading(false);
      }
    }, 200); // debounce 300ms

    return () => clearTimeout(delay);
  }, [search, originalSubCategories]);



  const handleRowClick = (subCategory) => {
    const name = encodeURIComponent(subCategory.name || "");
    navigate(`/product-filter?subCategory=${subCategory._id}&name=${name}`);
  };

  const clearSearch = () => {
    setSearch("");
    fetchSubCategories();
  };

  // Only prepend API URL for backend image paths (not blob URLs)
  const getImageUrl = (url) => {
    if (!url) return null;
    if (url.startsWith('http') || url.startsWith('blob:')) return url;
    return `${API_URL}${url}`;
  };

  // Get category name from ID
  const getCategoryName = (category) => {
    if (!category) return "—";
    if (typeof category === 'object') {
      return category.name || "—";
    }
    const cat = categories.find(c => c._id === category);
    return cat ? cat.name : "—";
  };

  // Validate form
  const validateForm = useCallback(() => {
    const errors = {};

    if (!formData.name.trim()) {
      errors.name = "SubCategory name is required";
    }
    if (!formData.category) {
      errors.category = "Please select a category";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  }, [formData]);

  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: "Delete Subcategory?",
      text: "Are you sure you want to delete this subcategory?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Yes, Delete",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    try {
      const response = await adminApi.deleteSubCategory(id);
      if (response.data.success || response.data.message) {
        Swal.fire({
          title: "Deleted!",
          text: "Subcategory deleted successfully.",
          icon: "success",
          confirmButtonColor: "#10b981",
        });
        toast.success("Subcategory deleted successfully");
        fetchSubCategories();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to delete subcategory");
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
      data.append("category", formData.category);
      if (formData.description) {
        data.append("description", formData.description);
      }
      if(formData.discountPercentage>=0){
        data.append("discountPercentage", Number(formData.discountPercentage || 0));
      }
      if (imageFile) {
        data.append("image", imageFile);
      }

      let response;
      if (editingSubCategory) {
        response = await adminApi.updateSubCategory(editingSubCategory._id, data);
        toast.success(response.data.message || "Subcategory updated successfully");
      } else {
        response = await adminApi.createSubCategory(data);
      }


      // Backend returns { success: true, message, subCategory }
      if (response.data && (response.data.success || response.data.message)) {
        toast.success(response.data.message || (editingSubCategory ? "Subcategory updated successfully" : "Subcategory created successfully"));
        setIsModalOpen(false);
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

  const resetForm = () => {
  setFormData({
    name: "",
    category: "",
    description: "",
    discountPercentage: 0
  });
  setImagePreview(null);
  setImageFile(null);
  setEditingSubCategory(null);
  setFormErrors({});
};


  const openEditModal = (subCategory) => {
  const categoryId =
    typeof subCategory.category === "object"
      ? subCategory.category._id
      : subCategory.category;

  setEditingSubCategory(subCategory);

  setFormData({
    name: subCategory.name || "",
    category: categoryId || "",
    description: subCategory.description || "",
    discountPercentage: subCategory.discountPercentage ?? 0
  });

  const imageUrl = subCategory.imageUrl || subCategory.image;
  setImagePreview(imageUrl);
  setImageFile(null);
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

  return (
    <section className="mx-auto mt-6 px-4">
      {/* Category / SubCategory Tabs */}
      <div className="flex items-center gap-2 mb-4 bg-gray-100 p-1.5 rounded-xl w-fit">
        <button
          onClick={() => navigate('/catagories')}
          className="px-4 py-2 rounded-lg text-sm font-semibold text-gray-600 hover:text-indigo-700 hover:bg-white/50 transition"
        >
          Categories
        </button>
        <button
          className="px-4 py-2 rounded-lg text-sm font-bold bg-white text-indigo-700 shadow-sm flex items-center gap-1.5"
        >
          <span>Subcategories</span>
          <span className="text-xs bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded-full font-bold">
            Active
          </span>
        </button>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6 rounded-2xl bg-gradient-to-r from-indigo-500 to-purple-500 p-6 text-white shadow-lg"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex flex-col">
            <div className="flex items-center gap-3">
              <Folder className="h-8 w-8" />
              <h1 className="text-2xl font-semibold">SubCategories</h1>
            </div>
            <p className="text-white/80 text-sm mt-1">Manage your product subcategories</p>
          </div>

          {/* Search */}
          <form className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search subcategory..."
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

          <div className="flex justify-between items-center gap-3">
            <button
              onClick={() => { resetForm(); setIsModalOpen(true); }}
              className="flex items-center gap-2 bg-white hover:bg-gray-100 text-indigo-600 px-4 py-2 rounded-lg transition shadow-sm"
            >
              <Plus size={18} /> Add SubCategory
            </button>
            <button
              onClick={fetchSubCategories}
              className="flex items-center gap-2 bg-white/20 hover:bg-white/30 text-white px-3 py-2 rounded-lg transition"
            >
              <RefreshCcw size={16} /> <span className="text-sm">Refresh</span>
            </button>
          </div>
        </div>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl p-4 shadow-sm hover:shadow-md transition-all">
          <p className="text-sm text-gray-500">Total</p>
          <p className="text-2xl font-bold text-gray-800">{originalSubCategories.length}</p>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm hover:shadow-md transition-all">
          <p className="text-sm text-gray-500">Active</p>
          <p className="text-2xl font-bold text-gray-800">{originalSubCategories.length}</p>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-lg shadow border border-gray-200 bg-white">
        {loading ? (
          <div className="flex justify-center items-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
          </div>
        ) : (
          <table className="min-w-full text-sm text-gray-700">
            <thead className="bg-gray-50 text-gray-600 uppercase text-xs">
              <tr>
                <th className="px-4 py-3 text-left">#</th>
                <th className="px-4 py-3 text-left">Image</th>
                <th className="px-4 py-3 text-left">Name</th>
                <th className="px-4 py-3 text-left">Parent Category</th>
                <th className="px-4 py-3 text-left">Description</th>
                <th className="px-4 py-3 text-left">Products</th>
                <th className="px-4 py-3 text-left">Discount</th>
                <th className="px-4 py-3 text-left">Actions</th>
              </tr>
            </thead>
            <tbody>
              {subCategories.length === 0 ? (
                <tr>
                  <td colSpan="8" className="text-center py-12">
                    <div className="flex flex-col items-center">
                      <Folder className="w-12 h-12 text-gray-300 mb-3" />
                      <p className="text-gray-500">No subcategories found</p>
                    </div>
                  </td>
                </tr>
              ) : (
                subCategories.map((subCategory, index) => (
                  <tr
                    key={subCategory._id}
                    onClick={() => handleRowClick(subCategory)}
                    className="hover:bg-indigo-50 transition-colors border-t cursor-pointer"
                  >
                    <td className="px-4 py-3">
                      {index + 1}
                    </td>
                    <td className="px-4 py-3">
                      {subCategory.imageUrl || subCategory.image ? (
                        <img
                          src={getImageUrl(subCategory.imageUrl || subCategory.image)}
                          alt={subCategory.name}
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
                      {subCategory.name || "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-3 py-1 text-xs bg-indigo-100 text-indigo-700 rounded-full font-medium">
                        {getCategoryName(subCategory.category)}
                      </span>
                    </td>
                    <td className="px-4 py-3 max-w-xs truncate">
                      {subCategory.description || "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span className="flex items-center gap-1.5 px-3 py-1 bg-blue-50 text-blue-700 rounded-lg font-medium">
                        <Package className="w-4 h-4" />
                        {productCounts[subCategory._id] || 0}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-3 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-700">
                        {subCategory.discountPercentage+"%"}
                      </span>
                    </td>
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      <div className="flex gap-2">
                        <button
                          onClick={() => openEditModal(subCategory)}
                          className="flex items-center gap-1 text-blue-600 hover:text-blue-700 px-2 py-1 rounded hover:bg-blue-50 transition"
                        >
                          <Edit className="w-4 h-4" /> Edit
                        </button>
                        <button
                          onClick={() => handleDelete(subCategory._id)}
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
        title={editingSubCategory ? "Edit SubCategory" : "Add New SubCategory"}
        size="md"
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          <ImageUpload
            onImageSelect={handleImageChange}
            currentImage={imagePreview}
            loading={loading}
          />

          <FormField label="Parent Category" required error={formErrors.category}>
            <Select
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              options={categories.map((cat) => ({ value: cat._id, label: cat.name }))}
              placeholder="Select a category"
              error={formErrors.category}
            />
            {formErrors.category && <p className="text-red-500 text-xs mt-1">{formErrors.category}</p>}
          </FormField>

          <FormField label="SubCategory Name" required error={formErrors.name}>
            <Input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Enter subcategory name"
              error={formErrors.name}
            />
            {formErrors.name && <p className="text-red-500 text-xs mt-1">{formErrors.name}</p>}
          </FormField>

          <FormField label="Discount by Sub Category" required error={formErrors.discountPercentage}>
  <Input
    type="number"
    value={formData.discountPercentage !== undefined ? formData.discountPercentage : ""}
    min={0}
    max={100}
    placeholder="Enter subcategory discount (0-100%)"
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
      // If input is empty on blur, set to default 0
      if (formData.discountPercentage === "") {
        setFormData({ ...formData, discountPercentage: 0 });
      }
    }}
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
              className="flex-1 bg-indigo-600 text-white py-2.5 rounded-xl hover:bg-indigo-700 transition font-medium flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Saving...
                </>
              ) : (
                editingSubCategory ? "Update" : "Create"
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

export default SubCategory;

