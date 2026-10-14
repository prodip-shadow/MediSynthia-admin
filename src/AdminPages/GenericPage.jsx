import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from 'framer-motion';
import { adminApi, API_URL } from "../api/adminApi";
import {
  Loader2, Search, RefreshCcw, Plus, Edit, Trash2,
  X, Pill, CheckCircle, Package
} from "lucide-react";
import { toast } from "react-toastify";
import Swal from "sweetalert2";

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
      focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent
      transition-all duration-200 ${error ? 'border-red-300 bg-red-50' : 'border-gray-200 hover:border-teal-300'}
      disabled:bg-gray-100 disabled:cursor-not-allowed`}
  />
);

const Textarea = ({ error, ...props }) => (
  <textarea
    {...props}
    className={`w-full px-4 py-3 bg-gray-50 border-2 rounded-xl appearance-none resize-none
      focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent
      transition-all duration-200 ${error ? 'border-red-300 bg-red-50' : 'border-gray-200 hover:border-teal-300'}`}
  />
);

const GenericPage = () => {
  const navigate = useNavigate();
  const [generics, setGenerics] = useState([]);
  const[totalGeneric,setTotalGeneric]=useState([]);
  const [productCounts, setProductCounts] = useState({});
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGeneric, setEditingGeneric] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    description: ""
  });
  const [formErrors, setFormErrors] = useState({});

  useEffect(() => {
    fetchGenerics();
  }, []);

  const fetchGenerics = async () => {
    try {
      setLoading(true);
      const response = await adminApi.getGenerics();

      if (response.data.success !== false) {
        const genericsData = response.data.generics || response.data.data || [];
        setGenerics(genericsData);
        setTotalGeneric(genericsData);

        // Fetch product count for each generic
        genericsData.forEach(async (generic) => {
          try {
            const countRes = await adminApi.getProductCount(null, null, generic._id);
            setProductCounts(prev => ({
              ...prev,
              [generic._id]: countRes.data.count || 0
            }));
          } catch (err) {
            console.error("Error fetching product count for", generic.name, ":", err);
          }
        });
      }
    } catch (error) {
      console.error("Error fetching generics:", error);
      toast.error("Failed to load generics");
    } finally {
      setLoading(false);
    }
  };

  // Validate form
  const validateForm = useCallback(() => {
    const errors = {};

    if (!formData.name.trim()) {
      errors.name = "Generic name is required";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  }, [formData]);

  useEffect(() => {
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
      } catch (error) {
       setGenerics([]);
      } finally {
        setLoading(false);
      }
    };

    const delay = setTimeout(() => {
      searchGenerics();
    }, 400); // debounce

    return () => clearTimeout(delay);
  }, [search]);


  const clearSearch = () => {
    setSearch("");
    fetchGenerics();
  };

  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: "Delete Generic?",
      text: "Are you sure you want to delete this generic medicine composition?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Yes, Delete",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    try {
      const response = await adminApi.deleteGeneric(id);
      if (response.data.success || response.data.message) {
        Swal.fire({
          title: "Deleted!",
          text: "Generic deleted successfully.",
          icon: "success",
          confirmButtonColor: "#10b981",
        });
        toast.success("Generic deleted successfully");
        fetchGenerics();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to delete generic");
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
      let response;

      if (editingGeneric) {
        response = await adminApi.updateGeneric(editingGeneric._id, formData);
      } else {
        response = await adminApi.createGeneric(formData);
      }

      if (response.data && (response.data.message || response.data.generic)) {
        toast.success(response.data.message || (editingGeneric ? "Generic updated successfully" : "Generic created successfully"));
        setIsModalOpen(false);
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

  const resetForm = () => {
    setFormData({ name: "", description: "" });
    setEditingGeneric(null);
    setFormErrors({});
  };

  const openEditModal = (generic) => {
    setEditingGeneric(generic);
    setFormData({
      name: generic.name,
      description: generic.description || ""
    });
    setIsModalOpen(true);
  };

  const handleRowClick = (generic) => {
    const name = encodeURIComponent(generic.name || "");
    navigate(`/product-filter?generic=${generic._id}&genericName=${name}`);
  };

  return (
    <section className="mx-auto mt-6 px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6 rounded-2xl bg-gradient-to-r from-teal-500 to-cyan-500 p-6 text-white shadow-lg"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex flex-col">
            <div className="flex items-center gap-3">
              <Pill className="h-8 w-8" />
              <h1 className="text-2xl font-semibold">Generics</h1>
            </div>
            <p className="text-white/80 text-sm mt-1">Manage medicine generic names</p>
          </div>

          {/* Search */}
          <form className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search generic..."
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
              className="flex items-center gap-2 bg-white hover:bg-gray-100 text-teal-600 px-4 py-2 rounded-lg transition shadow-sm"
            >
              <Plus size={18} /> Add Generic
            </button>
            <button
              onClick={fetchGenerics}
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
          <p className="text-2xl font-bold text-gray-800">{totalGeneric.length}</p>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm hover:shadow-md transition-all">
          <p className="text-sm text-gray-500">Active</p>
          <p className="text-2xl font-bold text-gray-800">{totalGeneric.length}</p>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-lg shadow border border-gray-200 bg-white">
        {loading ? (
          <div className="flex justify-center items-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
          </div>
        ) : (
          <table className="min-w-full text-sm text-gray-700">
            <thead className="bg-gray-50 text-gray-600 uppercase text-xs">
              <tr>
                <th className="px-4 py-3 text-left">#</th>
                <th className="px-4 py-3 text-left">Name</th>
                <th className="px-4 py-3 text-left">Description</th>
                <th className="px-4 py-3 text-left">Products</th>
                <th className="px-4 py-3 text-left">Created</th>
                <th className="px-4 py-3 text-left">Actions</th>
              </tr>
            </thead>
            <tbody>
              {generics.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center py-12">
                    <div className="flex flex-col items-center">
                      <Pill className="w-12 h-12 text-gray-300 mb-3" />
                      <p className="text-gray-500">No generics found</p>
                    </div>
                  </td>
                </tr>
              ) : (
                generics.map((generic, index) => (
                  <tr
                    key={generic._id}
                    onClick={() => handleRowClick(generic)}
                    className="hover:bg-teal-50 transition-colors border-t cursor-pointer"
                  >
                    <td className="px-4 py-3">
                      {index + 1}
                    </td>
                    <td className="px-4 py-3 font-medium">
                      {generic.name || "—"}
                    </td>
                    <td className="px-4 py-3 max-w-xs truncate">
                      {generic.description || "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span className="flex items-center gap-1.5 px-3 py-1 bg-blue-50 text-blue-700 rounded-lg font-medium">
                        <Package className="w-4 h-4" />
                        {productCounts[generic._id] || 0}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {generic.createdAt ? new Date(generic.createdAt).toLocaleDateString("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
}): "—"}
                    </td>
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      <div className="flex gap-2">
                        <button
                          onClick={() => openEditModal(generic)}
                          className="flex items-center gap-1 text-blue-600 hover:text-blue-700 px-2 py-1 rounded hover:bg-blue-50 transition"
                        >
                          <Edit className="w-4 h-4" /> Edit
                        </button>
                        <button
                          onClick={() => handleDelete(generic._id)}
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
        title={editingGeneric ? "Edit Generic" : "Add New Generic"}
        size="md"
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          <FormField label="Generic Name" required error={formErrors.name}>
            <Input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Enter generic name"
              error={formErrors.name}
            />
            {formErrors.name && <p className="text-red-500 text-xs mt-1">{formErrors.name}</p>}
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
              className="flex-1 bg-teal-600 text-white py-2.5 rounded-xl hover:bg-teal-700 transition font-medium flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Saving...
                </>
              ) : (
                editingGeneric ? "Update" : "Create"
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

export default GenericPage;
