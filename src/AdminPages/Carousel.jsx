// Carousel.jsx - Banner/Carousel Management Page
import React, { useEffect, useState } from "react";
// eslint-disable-next-line no-unused-vars
import { motion } from "framer-motion";
import { adminApi, API_URL } from "../api/adminApi";
import {
  Loader2,
  Search,
  RefreshCcw,
  Trash2,
  Edit,
  Plus,
  X,
  Upload,
  Image as ImageIcon,
  CheckCircle,
  ChevronDown,
  Package,
  Eye,
} from "lucide-react";
import { toast } from "react-toastify";
import Swal from "sweetalert2";

// Stat Card Component
const statColorMap = {
  All: "bg-white text-gray-700 hover:bg-gray-50",
  Active: "bg-white text-emerald-700 hover:bg-emerald-50",
  Inactive: "bg-white text-red-700 hover:bg-red-50",
};

const StatCard = ({ title, value, isActive, onClick }) => (
  <button
    onClick={onClick}
    className={`w-full p-4 rounded-xl shadow-sm flex flex-col items-center transition-all duration-300 transform hover:scale-[1.02] ${
      isActive ? "ring-2 ring-emerald-500" : ""
    } ${statColorMap[title] || "bg-white text-gray-700 hover:bg-gray-50"}`}
  >
    <p className="text-sm font-medium">{title}</p>
    <h2 className="text-2xl font-bold mt-1">{value}</h2>
  </button>
);

// Image Upload Component
const ImageUpload = ({ onImageSelect, currentImage, loading }) => {
  const [preview, setPreview] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (!currentImage) {
      setPreview(null);
    } else if (typeof currentImage === "string") {
      setPreview(
        currentImage.startsWith("http")
          ? currentImage
          : `${API_URL}${currentImage}`
      );
    } else if (currentImage instanceof File) {
      setPreview(URL.createObjectURL(currentImage));
    } else {
      setPreview(null);
    }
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
    <div className="space-y-2">
      <label className="block text-sm font-medium text-gray-700">
        Banner Image <span className="text-red-500">*</span>
      </label>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`relative border-2 border-dashed rounded-xl p-6 text-center transition-all duration-300 ${
          isDragging
            ? "border-emerald-500 bg-emerald-50"
            : "border-gray-300 hover:border-emerald-400 hover:bg-gray-50"
        } ${preview ? "border-solid" : ""}`}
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
              className="max-h-48 mx-auto rounded-lg object-contain shadow-md"
            />
            <div className="absolute -top-2 -right-2 bg-white rounded-full p-1 shadow-lg">
              <CheckCircle className="w-5 h-5 text-emerald-500" />
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center py-4">
            <div
              className={`w-16 h-16 rounded-full flex items-center justify-center mb-3 transition-colors ${
                isDragging ? "bg-emerald-100" : "bg-gray-100"
              }`}
            >
              <Upload
                className={`w-8 h-8 ${isDragging ? "text-emerald-600" : "text-gray-400"}`}
              />
            </div>
            <p className="text-gray-600 font-medium">
              Drop image here or click to upload
            </p>
            <p className="text-sm text-gray-400 mt-1">
              Supports JPG, PNG, WEBP
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

// Modal Component
const Modal = ({ isOpen, onClose, title, children, size = "lg" }) => {
  if (!isOpen) return null;

  const sizeClasses = {
    sm: "max-w-md",
    md: "max-w-2xl",
    lg: "max-w-4xl",
    xl: "max-w-6xl",
    full: "max-w-full mx-4",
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
        className={`relative bg-white rounded-2xl shadow-2xl w-full ${
          sizeClasses[size] || sizeClasses.lg
        } max-h-[90vh] overflow-hidden flex flex-col`}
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
        <div className="overflow-y-auto p-6 flex-1">{children}</div>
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
    className={`w-full px-4 py-3 bg-gray-50 border-2 rounded-xl appearance-none focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all duration-200 ${
      error ? "border-red-300 bg-red-50" : "border-gray-200 hover:border-emerald-300"
    } disabled:bg-gray-100 disabled:cursor-not-allowed`}
  />
);

const Select = ({ value, onChange, options, placeholder, error, disabled }) => (
  <div className="relative">
    <select
      value={value}
      onChange={onChange}
      disabled={disabled}
      className={`w-full px-4 py-3 bg-gray-50 border-2 rounded-xl appearance-none cursor-pointer ${
        disabled ? "opacity-60 cursor-not-allowed" : "cursor-pointer"
      } ${error ? "border-red-300 bg-red-50" : "border-gray-200 hover:border-emerald-300"}`}
    >
      <option value="">{placeholder}</option>
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
  </div>
);

const CarouselPage = () => {
  const [banners, setBanners] = useState([]);
  const [page, setPage] = useState(1);
  const [limit] = useState(50);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");
  const [showAddModal, setShowAddModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedBanner, setSelectedBanner] = useState(null);
  const [togglingId, setTogglingId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [formErrors, setFormErrors] = useState({});

  // Form state
  const [formData, setFormData] = useState({
    addId: "",
    addDescription: "",
    addNumber: "",
    activeStatus: true,
  });
  const [bannerImage, setBannerImage] = useState(null);

  // Fetch all banners
  const fetchBanners = async () => {
    try {
      setLoading(true);
      const res = await adminApi.getAllBanners(page, limit);
      const payload = res?.data || {};
      const bannersList = payload.banners || payload.data || payload.results || [];
      setBanners(Array.isArray(bannersList) ? bannersList : []);
      const tp = payload.totalPages || Math.ceil((payload.totalBanners || payload.total || bannersList.length) / limit);
      setTotalPages(tp || 1);
    } catch (err) {
      console.error("Failed to load banners:", err);
      toast.error("Failed to load banners");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBanners();
  }, [page, limit]);

  // Stats
  const stats = [
    { label: "All", value: banners.length },
    { label: "Active", value: banners.filter((b) => b.activeStatus).length },
    { label: "Inactive", value: banners.filter((b) => !b.activeStatus).length },
  ];

  // Filter banners
  const filteredBanners = banners.filter((banner) => {
    const matchesSearch =
      !search.trim() ||
      banner.addId?.toLowerCase().includes(search.toLowerCase()) ||
      banner.addDescription?.toLowerCase().includes(search.toLowerCase()) ||
      banner.addNumber?.toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      filterStatus === "All" ||
      (filterStatus === "Active" && banner.activeStatus) ||
      (filterStatus === "Inactive" && !banner.activeStatus);

    return matchesSearch && matchesStatus;
  });

  // Validate form
  const validateForm = () => {
    const errors = {};
    if (!bannerImage && !editingId) {
      errors.image = "Banner image is required";
    }
    if (!formData.addId.trim()) {
      errors.addId = "Banner ID is required";
    }
    if (!formData.addNumber.trim()) {
      errors.addNumber = "Banner number is required";
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Handle submit
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      toast.error("Please fill in all required fields");
      return;
    }

    try {
      setLoading(true);
      const form = new FormData();
      form.append("addId", formData.addId);
      form.append("addNumber", formData.addNumber);
      if (formData.addDescription) form.append("addDescription", formData.addDescription);
      if (bannerImage) form.append("file", bannerImage);

      if (editingId) {
        const res = await adminApi.updateBanner(editingId, form);
        if (res?.data?.success) {
          toast.success(res.data.message || "Banner updated successfully");
          fetchBanners();
          closeModal();
        } else {
          toast.error(res?.data?.message || "Failed to update banner");
        }
      } else {
        const res = await adminApi.createBanner(form);
        if (res?.data?.success) {
          toast.success(res.data.message || "Banner added successfully");
          fetchBanners();
          closeModal();
        } else {
          toast.error(res?.data?.message || "Failed to add banner");
        }
      }
    } catch (err) {
      console.error("Save failed:", err);
      toast.error(err?.response?.data?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  // Handle toggle status
  const handleToggleStatus = async (id, currentStatus) => {
    try {
      setTogglingId(id);
      const res = await adminApi.toggleBannerStatus(id);
      const updated = res?.data?.banner || res?.data;
      if (updated) {
        setBanners((prev) =>
          prev.map((b) => {
            if (b._id === id || b.id === id) {
              return {
                ...b,
                activeStatus:
                  typeof updated.activeStatus !== "undefined"
                    ? updated.activeStatus
                    : !currentStatus,
              };
            }
            return b;
          })
        );
        toast.success(
          res?.data?.message ||
            (!currentStatus ? "Banner activated" : "Banner deactivated")
        );
      } else {
        fetchBanners();
      }
    } catch (err) {
      console.error("Toggle failed:", err);
      toast.error("Failed to update banner status");
    } finally {
      setTogglingId(null);
    }
  };

  // Handle delete
  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: "Delete Banner?",
      text: "Are you sure you want to delete this promotional banner?",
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
      await adminApi.deleteBanner(id);
      Swal.fire({
        title: "Deleted!",
        text: "Banner deleted successfully.",
        icon: "success",
        confirmButtonColor: "#10b981",
      });
      toast.success("Banner deleted");
      fetchBanners();
    } catch (err) {
      console.error("Delete failed:", err);
      toast.error("Failed to delete banner");
    } finally {
      setLoading(false);
    }
  };

  // Edit banner
  const handleEdit = (banner) => {
    setEditingId(banner._id || banner.id);
    setFormData({
      addId: banner.addId || "",
      addDescription: banner.addDescription || "",
      addNumber: banner.addNumber || "",
      activeStatus: banner.activeStatus ?? true,
    });
    setBannerImage(banner.addImgUrl || null);
    setShowAddModal(true);
  };

  // View banner
  const handleView = (banner) => {
    setSelectedBanner(banner);
    setShowViewModal(true);
  };

  // Close modal
  const closeModal = () => {
    setShowAddModal(false);
    setEditingId(null);
    setFormData({
      addId: "",
      addDescription: "",
      addNumber: "",
      activeStatus: true,
    });
    setBannerImage(null);
    setFormErrors({});
  };

  // Get image URL
  const getImageUrl = (url) => {
    if (!url) return null;
    if (url.startsWith("http")) return url;
    return `${API_URL}${url}`;
  };

  return (
    <section className="mx-auto mt-6 px-4">
      {/* HEADER */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6 rounded-2xl bg-gradient-to-r from-emerald-600 to-emerald-500 p-6 text-white shadow-lg"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex flex-col">
            <div className="flex items-center gap-3">
              <ImageIcon className="h-8 w-8" />
              <h1 className="text-2xl font-semibold">Carousel Banners</h1>
            </div>
            <p className="text-white/80 text-sm mt-1">
              Manage homepage banner advertisements
            </p>
          </div>

          {/* Search */}
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search banner..."
              className="w-full rounded-lg bg-white/90 pl-9 pr-4 py-2 text-sm sm:text-base text-gray-800 focus:outline-none focus:ring-2 focus:ring-white"
            />
          </div>

          <div className="flex justify-between items-center gap-3">
            <button
              onClick={() => {
                setEditingId(null);
                setFormData({
                  addId: "",
                  addDescription: "",
                  addNumber: "",
                  activeStatus: true,
                });
                setBannerImage(null);
                setShowAddModal(true);
              }}
              className="flex items-center gap-2 bg-white hover:bg-gray-100 text-emerald-600 px-4 py-2 rounded-lg transition shadow-sm"
            >
              <Plus size={18} /> Add Banner
            </button>
            <button
              onClick={fetchBanners}
              className="flex items-center gap-2 bg-white/20 hover:bg-white/30 text-white px-3 py-2 rounded-lg transition"
            >
              <RefreshCcw size={16} />{" "}
              <span className="text-sm">Refresh</span>
            </button>
          </div>
        </div>
      </motion.div>

      {/* Stats + Filters + Page */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {stats.map(({ label, value }) => (
          <button
            key={label}
            onClick={() => setFilterStatus(label)}
            className={`rounded-xl transition transform hover:scale-[1.02] ${
              filterStatus === label ? "ring-2 ring-emerald-500" : ""
            }`}
          >
            <StatCard
              title={label}
              value={value}
              isActive={filterStatus === label}
            />
          </button>
        ))}
        <div className="bg-white rounded-xl p-4 shadow-sm flex flex-col items-center">
          <p className="text-sm text-gray-500">Page</p>
          <p className="text-2xl font-bold text-gray-800">{page}</p>
        </div>
      </div>

      {/* Banners Table */}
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
                <th className="px-4 py-3 text-left">Banner</th>
                <th className="px-4 py-3 text-left">Number</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Actions</th>
                <th className="px-4 py-3 text-left">View</th>
              </tr>
            </thead>
            <tbody>
              {filteredBanners.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center py-12">
                    <div className="flex flex-col items-center">
                      <Package className="w-12 h-12 text-gray-300 mb-3" />
                      <p className="text-gray-500">No banners found</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredBanners.map((banner, idx) => {
                  const imageUrl = getImageUrl(banner.addImgUrl);
                  return (
                    <tr
                      key={banner._id || banner.id || idx}
                      className="hover:bg-gray-50 transition-colors border-t"
                    >
                      <td className="px-4 py-3">{(page - 1) * limit + idx + 1}</td>
                      <td className="px-4 py-3">
                        {imageUrl ? (
                          <img
                            src={imageUrl}
                            alt={banner.addDescription || "Banner"}
                            className="w-48 h-16 object-cover rounded-lg shadow-sm cursor-pointer hover:scale-105 transition-transform"
                            onClick={() => handleView(banner)}
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.style.display = "none";
                            }}
                          />
                        ) : (
                          <div className="w-48 h-16 bg-gray-100 rounded-lg flex items-center justify-center">
                            <ImageIcon className="w-8 h-8 text-gray-400" />
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium">
                          {banner.addDescription || "—"}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full text-sm font-medium">
                          #{banner.addNumber || "N/A"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            className="sr-only peer"
                            checked={!!banner.activeStatus}
                            onChange={() =>
                              handleToggleStatus(
                                banner._id || banner.id,
                                banner.activeStatus
                              )
                            }
                            disabled={togglingId === (banner._id || banner.id)}
                          />
                          <div
                            className={`w-11 h-6 rounded-full relative transition-colors peer-focus:outline-none ${
                              banner.activeStatus
                                ? "bg-emerald-500"
                                : "bg-gray-300"
                            } ${
                              togglingId === (banner._id || banner.id)
                                ? "opacity-60"
                                : ""
                            }`}
                          >
                            <span
                              className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transform transition-transform ${
                                banner.activeStatus
                                  ? "translate-x-5"
                                  : "translate-x-0"
                              }`}
                            />
                          </div>
                        </label>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleEdit(banner)}
                            className="flex items-center gap-1 text-blue-600 hover:text-blue-700 px-2 py-1 rounded hover:bg-blue-50 transition"
                          >
                            <Edit className="w-4 h-4" /> Edit
                          </button>
                          <button
                            onClick={() =>
                              handleDelete(banner._id || banner.id)
                            }
                            className="flex items-center gap-1 text-red-500 hover:text-red-600 px-2 py-1 rounded hover:bg-red-50 transition"
                          >
                            <Trash2 className="w-4 h-4" /> Delete
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => handleView(banner)}
                          className="flex items-center gap-1 text-emerald-600 hover:text-emerald-700 px-2 py-1 rounded hover:bg-emerald-50 transition"
                        >
                          <Eye className="w-4 h-4" /> View
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      <div className="mt-6 flex justify-between items-center text-sm text-gray-600">
        <p>Page {page} of {totalPages}</p>
        <div className="flex gap-2">
          <button
            onClick={() => setPage((p) => Math.max(p - 1, 1))}
            disabled={page === 1}
            className="px-4 py-2 border rounded-lg hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            Previous
          </button>
          <button
            onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
            disabled={page === totalPages}
            className="px-4 py-2 border rounded-lg hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            Next
          </button>
        </div>
      </div>

      {/* View Banner Modal */}
      <Modal
        isOpen={showViewModal}
        onClose={() => setShowViewModal(false)}
        title="Banner Details"
        size="full"
      >
        {selectedBanner && (
          <div className="space-y-6">
            {/* Full Size Banner Image */}
            <div className="w-full">
              <p className="text-sm font-medium text-gray-500 mb-2">Banner Image</p>
              <div className="w-full h-auto rounded-xl overflow-hidden border border-gray-200 bg-gray-50">
                <img
                  src={getImageUrl(selectedBanner.addImgUrl)}
                  alt={selectedBanner.addDescription || "Banner"}
                  className="w-full h-auto max-h-[50vh] object-contain"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = "";
                    e.target.parentElement.innerHTML = `
                      <div class="w-full h-64 flex items-center justify-center bg-gray-100">
                        <p class="text-gray-400">Image not available</p>
                      </div>
                    `;
                  }}
                />
              </div>
            </div>

            {/* Banner Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-gray-50 rounded-xl p-4">
                <p className="text-xs font-medium text-gray-500 uppercase mb-1">Banner Number</p>
                <p className="text-lg font-semibold text-gray-800">#{selectedBanner.addNumber || "N/A"}</p>
              </div>

              <div className="bg-gray-50 rounded-xl p-4">
                <p className="text-xs font-medium text-gray-500 uppercase mb-1">Status</p>
                <span
                  className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                    selectedBanner.activeStatus
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-red-100 text-red-700"
                  }`}
                >
                  {selectedBanner.activeStatus ? "Active" : "Inactive"}
                </span>
              </div>

              <div className="bg-gray-50 rounded-xl p-4 md:col-span-2">
                <p className="text-xs font-medium text-gray-500 uppercase mb-1">Description</p>
                <p className="text-gray-800">{selectedBanner.addDescription || "No description provided"}</p>
              </div>

              {selectedBanner.addId && (
                <div className="bg-gray-50 rounded-xl p-4">
                  <p className="text-xs font-medium text-gray-500 uppercase mb-1">Banner ID</p>
                  <p className="text-gray-800 font-mono text-sm">{selectedBanner.addId}</p>
                </div>
              )}

              <div className="bg-gray-50 rounded-xl p-4">
                <p className="text-xs font-medium text-gray-500 uppercase mb-1">Created At</p>
                <p className="text-gray-800">
                  {selectedBanner.createdAt
                    ? new Date(selectedBanner.createdAt).toLocaleString()
                    : "Unknown"}
                </p>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Add/Edit Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={closeModal}
        title={editingId ? "Update Banner" : "Add New Banner"}
        size="md"
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Image Upload */}
          <ImageUpload
            onImageSelect={setBannerImage}
            currentImage={bannerImage}
            loading={loading}
          />
          {formErrors.image && (
            <p className="text-red-500 text-sm">{formErrors.image}</p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField label="Banner ID" required>
              <Input
                type="text"
                placeholder="e.g., banner_1, promo_1..."
                value={formData.addId}
                onChange={(e) =>
                  setFormData({ ...formData, addId: e.target.value })
                }
                error={formErrors.addId}
              />
            </FormField>

            <FormField label="Banner Number" required>
              <Input
                type="text"
                placeholder="e.g., 1, 2, 3..."
                value={formData.addNumber}
                onChange={(e) =>
                  setFormData({ ...formData, addNumber: e.target.value })
                }
                error={formErrors.addNumber}
              />
            </FormField>

            <FormField label="Description">
              <Input
                type="text"
                placeholder="Banner description"
                value={formData.addDescription}
                onChange={(e) =>
                  setFormData({ ...formData, addDescription: e.target.value })
                }
              />
            </FormField>
          </div>

          {/* Active Status Toggle */}
          <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
            <input
              type="checkbox"
              id="activeStatus"
              checked={!!formData.activeStatus}
              onChange={(e) =>
                setFormData({ ...formData, activeStatus: e.target.checked })
              }
              className="w-5 h-5 text-emerald-600 rounded focus:ring-emerald-500"
            />
            <label htmlFor="activeStatus" className="text-gray-700 cursor-pointer">
              Banner is active
            </label>
          </div>

          {/* Form Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={closeModal}
              className="px-6 py-2.5 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition font-medium flex items-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>{editingId ? "Update Banner" : "Add Banner"}</>
              )}
            </button>
          </div>
        </form>
      </Modal>
    </section>
  );
};

export default CarouselPage;

