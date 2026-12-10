// Carousel.jsx - Banner/Carousel Management Page
import React, { useEffect, useState, useCallback } from "react";
import { adminApi, API_URL } from "../api/adminApi";
import {
  Search,
  RefreshCcw,
  Trash2,
  Edit,
  Plus,
  Upload,
  Image as ImageIcon,
  CheckCircle,
  Package,
  Eye,
} from "lucide-react";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import {
  PageContainer,
  PageHeader,
  StatusDot,
  ModalShell,
  DrawerShell,
} from "../components/AdminUI.jsx";

const ImageUpload = ({ onImageSelect, currentImage, loading }) => {
  const [preview, setPreview] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (!currentImage) {
      setPreview(null);
    } else if (typeof currentImage === "string") {
      setPreview(currentImage.startsWith("http") ? currentImage : `${API_URL}${currentImage}`);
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
    <div className="space-y-1.5">
      <label className="block text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6]">
        Banner image <span className="text-[#dc2626]">*</span>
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
              className="max-h-40 mx-auto rounded-[8px] object-contain"
            />
            <div className="absolute -top-2 -right-2 bg-white dark:bg-[#19191b] rounded-full p-1 border border-neutral-900/[0.08] dark:border-white/[0.08]">
              <CheckCircle className="w-4 h-4 text-[#059669] dark:text-[#10b981]" strokeWidth={1.5} />
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center py-3">
            <Upload className="w-6 h-6 text-[#737373] dark:text-[#85858b] mb-2" strokeWidth={1.5} />
            <p className="text-[13px] font-medium text-[#171717] dark:text-[#ededed]">
              Drop image here or click to upload
            </p>
            <p className="text-[12px] text-[#737373] dark:text-[#85858b] mt-0.5">
              Supports JPG, PNG, WEBP
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

const CarouselPage = () => {
  const [banners, setBanners] = useState([]);
  const [page, setPage] = useState(1);
  const [limit] = useState(50);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");
  const [showAddDrawer, setShowAddDrawer] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedBanner, setSelectedBanner] = useState(null);
  const [togglingId, setTogglingId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [formErrors, setFormErrors] = useState({});

  const [formData, setFormData] = useState({
    addId: "",
    addDescription: "",
    addNumber: "",
    activeStatus: true,
  });
  const [bannerImage, setBannerImage] = useState(null);

  const fetchBanners = useCallback(async () => {
    setLoading(true);
    const timeoutId = setTimeout(() => setLoading(false), 5000);

    try {
      const res = await adminApi.getAllBanners(page, limit);
      const payload = res?.data || {};
      const bannersList = payload.banners || payload.data || payload.results || [];
      setBanners(Array.isArray(bannersList) ? bannersList : []);
      const tp =
        payload.totalPages ||
        Math.ceil((payload.totalBanners || payload.total || bannersList.length) / limit);
      setTotalPages(tp || 1);
    } catch (err) {
      console.error("Failed to load banners:", err);
      toast.error("Failed to load banners");
    } finally {
      clearTimeout(timeoutId);
      setLoading(false);
    }
  }, [page, limit]);

  useEffect(() => {
    fetchBanners();
  }, [fetchBanners]);

  const stats = [
    { label: "All", value: banners.length },
    { label: "Active", value: banners.filter((b) => b.activeStatus).length },
    { label: "Inactive", value: banners.filter((b) => !b.activeStatus).length },
  ];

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
          closeDrawer();
        } else {
          toast.error(res?.data?.message || "Failed to update banner");
        }
      } else {
        const res = await adminApi.createBanner(form);
        if (res?.data?.success) {
          toast.success(res.data.message || "Banner added successfully");
          fetchBanners();
          closeDrawer();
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
          res?.data?.message || (!currentStatus ? "Banner activated" : "Banner deactivated")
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

  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: "Delete Banner",
      text: "Are you sure you want to delete this promotional banner?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#525252",
      confirmButtonText: "Yes, Delete",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    try {
      setLoading(true);
      await adminApi.deleteBanner(id);
      toast.success("Banner deleted");
      fetchBanners();
    } catch (err) {
      console.error("Delete failed:", err);
      toast.error("Failed to delete banner");
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (banner) => {
    setEditingId(banner._id || banner.id);
    setFormData({
      addId: banner.addId || "",
      addDescription: banner.addDescription || "",
      addNumber: banner.addNumber || "",
      activeStatus: banner.activeStatus ?? true,
    });
    setBannerImage(banner.addImgUrl || null);
    setShowAddDrawer(true);
  };

  const handleView = (banner) => {
    setSelectedBanner(banner);
    setShowViewModal(true);
  };

  const closeDrawer = () => {
    setShowAddDrawer(false);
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

  const getImageUrl = (url) => {
    if (!url) return null;
    if (url.startsWith("http")) return url;
    return `${API_URL}${url}`;
  };

  return (
    <PageContainer>
      <PageHeader
        title="Carousel banners"
        subtitle="Manage homepage promotional banners and ordering."
        syncing={loading}
        actions={
          <>
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setFormData({
                  addId: "",
                  addDescription: "",
                  addNumber: "",
                  activeStatus: true,
                });
                setBannerImage(null);
                setShowAddDrawer(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-[8px] bg-[#171717] dark:bg-[#ededed] text-white dark:text-[#141415] text-[13px] font-medium hover:opacity-90 transition-opacity"
            >
              <Plus className="w-4 h-4" strokeWidth={1.5} />
              Add banner
            </button>
            <button
              type="button"
              onClick={fetchBanners}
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
        {stats.map(({ label, value }) => {
          const active = filterStatus === label;
          return (
            <button
              key={label}
              type="button"
              onClick={() => setFilterStatus(label)}
              className={`text-left p-4 rounded-[12px] border transition-colors ${
                active
                  ? "border-[#059669] dark:border-[#10b981] bg-[#ecfdf5]/50 dark:bg-[#059669]/10"
                  : "border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] hover:bg-[#f4f4f5] dark:hover:bg-[#232325]"
              }`}
            >
              <p className="text-[12px] text-[#737373] dark:text-[#85858b]">{label}</p>
              <p className="font-mono tabular-nums text-[22px] font-medium text-[#171717] dark:text-[#ededed] mt-1">
                {value}
              </p>
            </button>
          );
        })}
        <div className="p-4 rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b]">
          <p className="text-[12px] text-[#737373] dark:text-[#85858b]">Page</p>
          <p className="font-mono tabular-nums text-[22px] font-medium text-[#171717] dark:text-[#ededed] mt-1">
            {page}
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
            placeholder="Search banner by ID, number, or description..."
            className="w-full pl-9 pr-3 py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] text-[13px] text-[#171717] dark:text-[#ededed] placeholder-[#737373] focus:outline-none focus:ring-2 focus:ring-[#059669]/30"
          />
        </div>
      </div>

      {/* Banners Table */}
      <div className="bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[12px] overflow-hidden">
        {loading && banners.length === 0 ? (
          <div className="py-16 text-center text-[13px] text-[#737373] dark:text-[#85858b]">
            Loading banners...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-[13px] text-[#171717] dark:text-[#ededed]">
              <thead className="bg-[#f4f4f5] dark:bg-[#232325] text-[#525252] dark:text-[#a1a1a6] border-b border-neutral-900/[0.08] dark:border-white/[0.08]">
                <tr>
                  <th className="px-4 py-3 text-left font-medium">#</th>
                  <th className="px-4 py-3 text-left font-medium">Image</th>
                  <th className="px-4 py-3 text-left font-medium">Description</th>
                  <th className="px-4 py-3 text-left font-medium">Order</th>
                  <th className="px-4 py-3 text-left font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-900/[0.08] dark:divide-white/[0.08]">
                {filteredBanners.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="text-center py-12">
                      <Package
                        className="w-10 h-10 text-[#737373] dark:text-[#85858b] mx-auto mb-2"
                        strokeWidth={1.5}
                      />
                      <p className="text-[13px] text-[#737373] dark:text-[#85858b]">
                        No banners found
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredBanners.map((banner, idx) => {
                    const imageUrl = getImageUrl(banner.addImgUrl);
                    return (
                      <tr
                        key={banner._id || banner.id || idx}
                        className="hover:bg-[#fafafa] dark:hover:bg-[#232325]/60 transition-colors"
                      >
                        <td className="px-4 py-3 font-mono tabular-nums text-[#737373] dark:text-[#85858b]">
                          {(page - 1) * limit + idx + 1}
                        </td>
                        <td className="px-4 py-3">
                          {imageUrl ? (
                            <img
                              src={imageUrl}
                              alt={banner.addDescription || "Banner"}
                              className="w-40 h-14 object-cover rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] cursor-pointer"
                              onClick={() => handleView(banner)}
                              onError={(e) => {
                                e.target.onerror = null;
                                e.target.style.display = "none";
                              }}
                            />
                          ) : (
                            <div className="w-40 h-14 bg-[#f4f4f5] dark:bg-[#232325] rounded-[8px] flex items-center justify-center">
                              <ImageIcon
                                className="w-5 h-5 text-[#737373] dark:text-[#85858b]"
                                strokeWidth={1.5}
                              />
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 font-medium">
                          {banner.addDescription || "—"}
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-mono tabular-nums text-[12px] px-2.5 py-0.5 rounded-[6px] bg-[#f4f4f5] dark:bg-[#232325] border border-neutral-900/[0.08] dark:border-white/[0.08]">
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
                                handleToggleStatus(banner._id || banner.id, banner.activeStatus)
                              }
                              disabled={togglingId === (banner._id || banner.id)}
                            />
                            <div
                              className={`w-10 h-5 rounded-full relative transition-colors ${
                                banner.activeStatus
                                  ? "bg-[#059669]"
                                  : "bg-[#d4d4d8] dark:bg-[#3f3f46]"
                              } ${togglingId === (banner._id || banner.id) ? "opacity-50" : ""}`}
                            >
                              <span
                                className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform ${
                                  banner.activeStatus ? "translate-x-5" : "translate-x-0"
                                }`}
                              />
                            </div>
                          </label>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleView(banner)}
                              className="p-1.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[#525252] dark:text-[#a1a1a6] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors"
                              title="View"
                            >
                              <Eye className="w-4 h-4" strokeWidth={1.5} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleEdit(banner)}
                              className="p-1.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[#525252] dark:text-[#a1a1a6] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors"
                              title="Edit"
                            >
                              <Edit className="w-4 h-4" strokeWidth={1.5} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(banner._id || banner.id)}
                              className="p-1.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[#dc2626] dark:text-[#e5484d] hover:bg-[#fef2f2] dark:hover:bg-[#2a1719] transition-colors"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-4 flex justify-between items-center text-[13px] text-[#525252] dark:text-[#a1a1a6]">
          <p className="font-mono tabular-nums">
            Page {page} of {totalPages}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(p - 1, 1))}
              disabled={page === 1}
              className="px-3.5 py-1.5 border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[8px] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] disabled:opacity-40 transition-colors"
            >
              Previous
            </button>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
              disabled={page === totalPages}
              className="px-3.5 py-1.5 border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[8px] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] disabled:opacity-40 transition-colors"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* View Banner Modal */}
      <ModalShell
        isOpen={showViewModal}
        onClose={() => setShowViewModal(false)}
        title="Banner details"
        maxWidth="max-w-3xl"
      >
        {selectedBanner && (
          <div className="space-y-5 text-[13px]">
            <div>
              <p className="text-[12px] text-[#737373] dark:text-[#85858b] mb-2">
                Banner image
              </p>
              <div className="w-full rounded-[12px] overflow-hidden border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415]">
                <img
                  src={getImageUrl(selectedBanner.addImgUrl)}
                  alt={selectedBanner.addDescription || "Banner"}
                  className="w-full h-auto max-h-[50vh] object-contain"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] p-4">
                <p className="text-[12px] text-[#737373] dark:text-[#85858b] mb-1">
                  Banner number
                </p>
                <p className="font-mono text-[16px] font-medium text-[#171717] dark:text-[#ededed]">
                  #{selectedBanner.addNumber || "N/A"}
                </p>
              </div>

              <div className="rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] p-4">
                <p className="text-[12px] text-[#737373] dark:text-[#85858b] mb-1">
                  Status
                </p>
                <StatusDot
                  tone={selectedBanner.activeStatus ? "success" : "danger"}
                  label={selectedBanner.activeStatus ? "Active" : "Inactive"}
                />
              </div>

              <div className="rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] p-4 sm:col-span-2">
                <p className="text-[12px] text-[#737373] dark:text-[#85858b] mb-1">
                  Description
                </p>
                <p className="text-[#171717] dark:text-[#ededed]">
                  {selectedBanner.addDescription || "No description provided"}
                </p>
              </div>

              {selectedBanner.addId && (
                <div className="rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] p-4">
                  <p className="text-[12px] text-[#737373] dark:text-[#85858b] mb-1">
                    Banner ID
                  </p>
                  <p className="font-mono text-[#171717] dark:text-[#ededed]">
                    {selectedBanner.addId}
                  </p>
                </div>
              )}

              <div className="rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] p-4">
                <p className="text-[12px] text-[#737373] dark:text-[#85858b] mb-1">
                  Created at
                </p>
                <p className="font-mono tabular-nums text-[#171717] dark:text-[#ededed]">
                  {selectedBanner.createdAt
                    ? new Date(selectedBanner.createdAt).toLocaleString()
                    : "Unknown"}
                </p>
              </div>
            </div>
          </div>
        )}
      </ModalShell>

      {/* Add/Edit Banner Drawer */}
      <DrawerShell
        isOpen={showAddDrawer}
        onClose={closeDrawer}
        title={editingId ? "Update banner" : "Add banner"}
        subtitle="Upload promotional banner artwork and set display order"
        width="max-w-md"
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-[13px]">
          <ImageUpload
            onImageSelect={setBannerImage}
            currentImage={bannerImage}
            loading={loading}
          />
          {formErrors.image && (
            <p className="text-[12px] text-[#dc2626] dark:text-[#e5484d]">{formErrors.image}</p>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6] mb-1.5">
                Banner ID <span className="text-[#dc2626]">*</span>
              </label>
              <input
                type="text"
                placeholder="e.g., banner_1"
                value={formData.addId}
                onChange={(e) => setFormData({ ...formData, addId: e.target.value })}
                className="w-full px-3 py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] font-mono text-[#171717] dark:text-[#ededed] focus:outline-none focus:ring-2 focus:ring-[#059669]/30"
              />
              {formErrors.addId && (
                <p className="text-[12px] text-[#dc2626] mt-1">{formErrors.addId}</p>
              )}
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6] mb-1.5">
                Banner number <span className="text-[#dc2626]">*</span>
              </label>
              <input
                type="text"
                placeholder="e.g., 1, 2, 3"
                value={formData.addNumber}
                onChange={(e) => setFormData({ ...formData, addNumber: e.target.value })}
                className="w-full px-3 py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] font-mono text-[#171717] dark:text-[#ededed] focus:outline-none focus:ring-2 focus:ring-[#059669]/30"
              />
              {formErrors.addNumber && (
                <p className="text-[12px] text-[#dc2626] mt-1">{formErrors.addNumber}</p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6] mb-1.5">
              Description
            </label>
            <input
              type="text"
              placeholder="Banner description"
              value={formData.addDescription}
              onChange={(e) => setFormData({ ...formData, addDescription: e.target.value })}
              className="w-full px-3 py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] text-[#171717] dark:text-[#ededed] focus:outline-none focus:ring-2 focus:ring-[#059669]/30"
            />
          </div>

          <div className="flex items-center justify-between rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] px-3 py-2.5">
            <label htmlFor="activeStatus" className="text-[13px] font-medium text-[#171717] dark:text-[#ededed] cursor-pointer">
              Banner is active
            </label>
            <input
              type="checkbox"
              id="activeStatus"
              checked={!!formData.activeStatus}
              onChange={(e) => setFormData({ ...formData, activeStatus: e.target.checked })}
              className="w-4 h-4 accent-[#059669] rounded"
            />
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-neutral-900/[0.08] dark:border-white/[0.08]">
            <button
              type="button"
              onClick={closeDrawer}
              className="px-4 py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] text-[#171717] dark:text-[#ededed] text-[13px] font-medium hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 rounded-[8px] bg-[#059669] hover:bg-[#047857] text-white text-[13px] font-medium transition-colors disabled:opacity-50"
            >
              {loading ? "Saving..." : editingId ? "Update banner" : "Add banner"}
            </button>
          </div>
        </form>
      </DrawerShell>
    </PageContainer>
  );
};

export default CarouselPage;
