// src/AdminPages/RequisitionsPage.jsx
import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FileSpreadsheet,
  CheckCircle2,
  Clock,
  Printer,
  Search,
  Filter,
  Eye,
  Store,
  ArrowRight,
  Package,
  RefreshCw,
  X,
  FileCheck,
  Building2,
  Phone,
  MapPin,
  Calendar,
  PackagePlus,
  Check,
  Send,
  Trash2,
  Pencil,
  Plus,
} from "lucide-react";
import { adminApi } from "../api/adminApi";
import { toast } from "react-toastify";
import Swal from "sweetalert2";

export default function RequisitionsPage() {
  const [requisitions, setRequisitions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [limit] = useState(15);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");

  // Selected Requisition & Challan Printable View
  const [selectedReq, setSelectedReq] = useState(null);
  const [selectedFulfillment, setSelectedFulfillment] = useState(null);
  const [challanDetailsData, setChallanDetailsData] = useState(null);
  const [isChallanModalOpen, setIsChallanModalOpen] = useState(false);
  const challanPrintRef = useRef(null);

  // Admin Fulfillment Modal States
  const [fulfillingReq, setFulfillingReq] = useState(null);
  const [approvedRetailers, setApprovedRetailers] = useState([]);
  const [supplyingMode, setSupplyingMode] = useState("central"); // "central" or "retailer"
  const [selectedRetailerStoreId, setSelectedRetailerStoreId] = useState("");
  const [fulfillmentItems, setFulfillmentItems] = useState([]);
  const [adminNotes, setAdminNotes] = useState("");
  const [submittingFulfill, setSubmittingFulfill] = useState(false);

  // Admin Edit Requisition Modal States
  const [editingReq, setEditingReq] = useState(null);
  const [editItems, setEditItems] = useState([]);
  const [editNotes, setEditNotes] = useState("");
  const [submittingEdit, setSubmittingEdit] = useState(false);

  // Challan Delivery Status Update
  const [updatingChallanStatus, setUpdatingChallanStatus] = useState(false);

  const fetchRequisitions = async () => {
    try {
      setLoading(true);
      const res = await adminApi.getRequisitions({
        page,
        limit,
        status: statusFilter === "all" ? undefined : statusFilter,
        search: search.trim() || undefined,
      });

      if (res.data?.success) {
        setRequisitions(res.data.data || []);
        setTotalPages(res.data.pagination?.totalPages || 1);
        setTotalCount(res.data.pagination?.total || 0);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load requisitions");
    } finally {
      setLoading(false);
    }
  };

  const fetchApprovedRetailers = async () => {
    try {
      const res = await adminApi.getRetailers({ limit: 100, status: "approved" });
      if (res.data?.success) {
        setApprovedRetailers(res.data.data || []);
      }
    } catch (e) {
      console.warn("Could not load retailers list", e);
    }
  };

  useEffect(() => {
    fetchRequisitions();
  }, [page, statusFilter]);

  useEffect(() => {
    fetchApprovedRetailers();
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchRequisitions();
  };

  const handleOpenChallan = async (req, fulfillment) => {
    setSelectedReq(req);
    setSelectedFulfillment(fulfillment);
    setChallanDetailsData(null);
    setIsChallanModalOpen(true);

    if (fulfillment?.challanNumber) {
      try {
        const res = await adminApi.getChallanDetails(fulfillment.challanNumber);
        if (res.data?.success && res.data.challan) {
          setChallanDetailsData(res.data.challan);
        }
      } catch (err) {
        console.warn("Failed to fetch full challan details, using list data fallback", err);
      }
    }
  };

  const handleOpenFulfillModal = (req) => {
    setFulfillingReq(req);
    setSupplyingMode("central");
    setSelectedRetailerStoreId("");
    setAdminNotes("Dispatched via Central Medical Supply Depot");

    // Initialize items with remaining required count
    const items = (req.items || []).map((it) => {
      const suppliedTotal = (req.fulfillments || []).reduce((acc, f) => {
        const matching = f.items?.find((fi) => fi.medicineName === it.medicineName);
        return acc + (matching?.quantitySupplied || 0);
      }, 0);
      const remaining = Math.max(0, it.quantityRequired - suppliedTotal);

      return {
        medicineName: it.medicineName,
        genericName: it.genericName || "",
        quantityRequired: it.quantityRequired,
        alreadySupplied: suppliedTotal,
        quantitySupplied: remaining > 0 ? remaining : 1,
        unitPrice: 0,
        unit: it.unit || "box",
        isConfirmed: remaining > 0,
      };
    });

    setFulfillmentItems(items);
  };

  const handleAdminFulfillSubmit = async (e) => {
    e.preventDefault();
    if (!fulfillingReq) return;

    const confirmed = fulfillmentItems.filter((it) => it.isConfirmed && Number(it.quantitySupplied) > 0);
    if (confirmed.length === 0) {
      toast.error("Please checkmark and provide quantity for at least one medicine item");
      return;
    }

    if (supplyingMode === "retailer" && !selectedRetailerStoreId) {
      toast.error("Please select the supplying retailer store from the dropdown");
      return;
    }

    setSubmittingFulfill(true);
    try {
      const payload = {
        items: confirmed,
        supplyingStoreId: supplyingMode === "retailer" ? selectedRetailerStoreId : null,
        notes: adminNotes,
      };

      const res = await adminApi.fulfillRequisitionByAdmin(fulfillingReq._id, payload);
      if (res.data?.success) {
        toast.success(res.data.message || "Medicines supplied and Invoice issued successfully!");
        const newReq = res.data.requisition;
        const newFul = res.data.fulfillment;
        setFulfillingReq(null);
        fetchRequisitions();

        // Immediately preview the generated Challan
        if (newFul) {
          handleOpenChallan(newReq || fulfillingReq, newFul);
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to supply medicines");
    } finally {
      setSubmittingFulfill(false);
    }
  };

  const formatAddress = (addr) => {
    if (!addr) return null;
    if (typeof addr === "string") return addr;
    return [addr.street, addr.city, addr.state, addr.country].filter(Boolean).join(", ");
  };

  const handlePrintChallan = () => {
    window.print();
  };

  const handleOpenEditModal = (req) => {
    setEditingReq(req);
    setEditItems(
      (req.items || []).map((it) => ({
        medicineName: it.medicineName || "",
        genericName: it.genericName || "",
        quantityRequired: it.quantityRequired || 1,
        unit: it.unit || "box",
      }))
    );
    setEditNotes(req.notes || "");
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editingReq) return;
    const validItems = editItems.filter(
      (it) => it.medicineName.trim() && Number(it.quantityRequired) > 0
    );
    if (validItems.length === 0) {
      toast.error("Please provide at least one medicine with valid quantity");
      return;
    }

    setSubmittingEdit(true);
    try {
      const res = await adminApi.updateRequisition(editingReq._id, {
        items: validItems.map((it) => ({
          ...it,
          quantityRequired: Number(it.quantityRequired),
        })),
        notes: editNotes,
      });
      if (res.data?.success) {
        toast.success(res.data.message || "Requisition updated successfully");
        setEditingReq(null);
        fetchRequisitions();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update requisition");
    } finally {
      setSubmittingEdit(false);
    }
  };

  const handleUpdateChallanStatus = async (challanNumber, newStatus) => {
    if (!challanNumber || !newStatus) return;
    setUpdatingChallanStatus(true);
    try {
      const res = await adminApi.updateChallanDeliveryStatus(challanNumber, newStatus);
      if (res.data?.success) {
        toast.success(res.data.message || `Challan status updated to ${newStatus}`);
        setChallanDetailsData((prev) =>
          prev ? { ...prev, deliveryStatus: newStatus } : prev
        );
        setSelectedFulfillment((prev) =>
          prev ? { ...prev, deliveryStatus: newStatus } : prev
        );
        fetchRequisitions();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update challan status");
    } finally {
      setUpdatingChallanStatus(false);
    }
  };

  const handleDeleteRequisition = async (reqItem) => {
    const hasFulfillments = reqItem.fulfillments && reqItem.fulfillments.length > 0;
    const result = await Swal.fire({
      title: hasFulfillments ? "Cancel Requisition?" : "Delete Requisition?",
      text: hasFulfillments
        ? `This requisition has ${reqItem.fulfillments.length} fulfilled challan(s). Cancelling it will close the requisition while preserving existing challans.`
        : `Are you sure you want to delete requisition ${reqItem.requisitionId || reqItem._id}? This action cannot be undone.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: hasFulfillments ? "Yes, cancel requisition" : "Yes, delete it",
    });

    if (result.isConfirmed) {
      try {
        const res = await adminApi.deleteRequisition(reqItem._id);
        if (res.data?.success) {
          toast.success(res.data.message || "Requisition removed successfully");
          fetchRequisitions();
        }
      } catch (err) {
        toast.error(err.response?.data?.message || "Failed to delete requisition");
      }
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case "fulfilled":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Fulfilled
          </span>
        );
      case "partially_fulfilled":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 border border-blue-200">
            <Clock className="w-3.5 h-3.5 text-blue-600" /> Partially Fulfilled
          </span>
        );
      case "cancelled":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-800 border border-red-200">
            Cancelled
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200">
            <Clock className="w-3.5 h-3.5 text-amber-600" /> Open Demand
          </span>
        );
    }
  };

  return (
    <div className="max-w-7xl mx-auto py-6 space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-teal-800 via-emerald-800 to-cyan-900 rounded-2xl p-6 text-white shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 bg-white/10 rounded-xl backdrop-blur-md">
              <FileSpreadsheet className="w-6 h-6 text-emerald-200" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight">
              B2B Medicine Requisitions &amp; Transfer Invoices
            </h1>
          </div>
          <p className="text-sm text-emerald-100 mt-1 max-w-2xl">
            Admin monitoring of inter-pharmacy medicine transfers, fulfillment lists, and generated delivery challan documents.
          </p>
        </div>

        <div className="flex items-center gap-3 bg-white/10 px-4 py-2 rounded-xl backdrop-blur-md">
          <Package className="w-5 h-5 text-emerald-300" />
          <span className="text-sm font-medium">
            Total Requisitions: <strong className="text-white text-base">{totalCount}</strong>
          </span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 flex flex-col md:flex-row gap-4 items-center justify-between">
        <form onSubmit={handleSearchSubmit} className="flex-1 w-full md:max-w-md relative">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Requisition ID, Invoice, or Medicine..."
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
          />
        </form>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-gray-400" />
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="all">All Statuses</option>
              <option value="open">Open Demand</option>
              <option value="partially_fulfilled">Partially Fulfilled</option>
              <option value="fulfilled">Fulfilled</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <button
            onClick={() => {
              setSearch("");
              setStatusFilter("all");
              setPage(1);
              fetchRequisitions();
            }}
            title="Refresh"
            className="p-2 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 transition"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Requisitions List */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center text-gray-400">
            <RefreshCw className="w-8 h-8 animate-spin text-emerald-500 mb-2" />
            <p className="text-sm">Loading requisitions & challans...</p>
          </div>
        ) : requisitions.length === 0 ? (
          <div className="py-20 flex flex-col items-center justify-center text-gray-400">
            <FileSpreadsheet className="w-12 h-12 text-gray-300 mb-3" />
            <p className="text-base font-medium text-gray-600">No requisitions found</p>
            <p className="text-sm text-gray-400">No stores have initiated an inter-pharmacy medicine requisition yet.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-semibold text-xs uppercase tracking-wider">
                  <th className="py-3.5 px-4">Requisition ID</th>
                  <th className="py-3.5 px-4">Requesting Store</th>
                  <th className="py-3.5 px-4">Requested Medicines</th>
                  <th className="py-3.5 px-4">Fulfillments &amp; Invoices</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-center">Action</th>
                  <th className="py-3.5 px-4 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {requisitions.map((req) => (
                  <tr key={req._id} className="hover:bg-gray-50/70 transition">
                    <td className="py-3.5 px-4 font-mono font-bold text-emerald-700">
                      {req.requisitionId || req._id.slice(-8).toUpperCase()}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-gray-900">
                        {req.requestingStore?.storeName || "Pharmacy Store"}
                      </div>
                      <div className="text-xs text-gray-500">
                        {req.requestingStore?.phone || req.requestedBy?.email}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      <div className="font-medium text-gray-800">
                        {req.items?.length || 0} medicine items
                      </div>
                      <div className="text-gray-500 truncate max-w-xs">
                        {req.items?.map((i) => `${i.medicineName} (${i.quantityRequired})`).join(", ")}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      {req.fulfillments?.length > 0 ? (
                        <div className="space-y-1">
                          {req.fulfillments.map((f, idx) => (
                            <button
                              key={idx}
                              onClick={() => handleOpenChallan(req, f)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-teal-50 text-teal-800 hover:bg-teal-100 border border-teal-200 transition font-mono cursor-pointer"
                              title="Click to view & print transfer challan"
                            >
                              <FileCheck className="w-3.5 h-3.5 text-teal-600" />
                              {f.challanNumber} (৳{f.totalAmount})
                            </button>
                          ))}
                        </div>
                      ) : (
                        <span className="text-gray-400 italic">Waiting for supply</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">{getStatusBadge(req.status)}</td>
                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5 flex-wrap">
                        {req.status !== "fulfilled" && req.status !== "cancelled" ? (
                          <button
                            onClick={() => handleOpenFulfillModal(req)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-sm transition hover:shadow cursor-pointer"
                            title="Supply medicines to this store from admin dashboard"
                          >
                            <PackagePlus className="w-3.5 h-3.5" /> Supply Medicine
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs text-emerald-700 font-semibold bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Completed
                          </span>
                        )}

                        {req.status !== "fulfilled" && req.status !== "cancelled" && (
                          <>
                            <button
                              onClick={() => handleOpenEditModal(req)}
                              className="p-1.5 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg border border-blue-100 transition cursor-pointer"
                              title="Edit Requisition"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteRequisition(req)}
                              className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg border border-red-100 transition cursor-pointer"
                              title={req.fulfillments?.length > 0 ? "Cancel Requisition" : "Delete Requisition"}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right text-xs text-gray-500">
                      {new Date(req.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="py-3 px-4 border-t border-gray-100 flex items-center justify-between text-sm text-gray-500">
            <div>
              Showing page {page} of {totalPages}
            </div>
            <div className="flex gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 border border-gray-200 rounded-lg disabled:opacity-40 hover:bg-gray-50 transition"
              >
                Previous
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 border border-gray-200 rounded-lg disabled:opacity-40 hover:bg-gray-50 transition"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Admin Supply / Fulfill Requisition Modal */}
      <AnimatePresence>
        {fulfillingReq && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !submittingFulfill && setFulfillingReq(null)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto z-10 border border-gray-100 flex flex-col"
            >
              {/* Header */}
              <div className="flex items-center justify-between p-5 border-b border-gray-100 bg-gradient-to-r from-emerald-600 to-teal-700 text-white rounded-t-2xl">
                <div>
                  <div className="flex items-center gap-2">
                    <PackagePlus className="w-5 h-5 text-emerald-200" />
                    <h3 className="font-bold text-base">
                      Fulfill Requisition &amp; Issue Invoice (Admin Supply)
                    </h3>
                  </div>
                  <p className="text-xs text-emerald-100 mt-0.5">
                    Target Store: <strong>{fulfillingReq.requestingStore?.storeName || "Pharmacy"}</strong> • Req #{fulfillingReq.requisitionId || fulfillingReq._id}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => !submittingFulfill && setFulfillingReq(null)}
                  className="p-1.5 hover:bg-white/20 rounded-full text-white transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Form Body */}
              <form onSubmit={handleAdminFulfillSubmit} className="p-6 space-y-5 text-gray-800">
                {/* Supply Source Selection */}
                <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 space-y-3">
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600">
                    Fulfillment Origin / Supplying Source:
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label
                      className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition text-xs font-semibold ${
                        supplyingMode === "central"
                          ? "bg-emerald-50 border-emerald-500 text-emerald-900 shadow-sm"
                          : "bg-white border-gray-200 text-gray-700 hover:bg-gray-100/60"
                      }`}
                    >
                      <input
                        type="radio"
                        name="supplyingMode"
                        value="central"
                        checked={supplyingMode === "central"}
                        onChange={() => setSupplyingMode("central")}
                        className="text-emerald-600 focus:ring-emerald-500"
                      />
                      <div>
                        <div className="font-bold">MediSynthia Central Depot</div>
                        <div className="text-[11px] text-gray-500 font-normal">Platform Central Warehouse</div>
                      </div>
                    </label>

                    <label
                      className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition text-xs font-semibold ${
                        supplyingMode === "retailer"
                          ? "bg-emerald-50 border-emerald-500 text-emerald-900 shadow-sm"
                          : "bg-white border-gray-200 text-gray-700 hover:bg-gray-100/60"
                      }`}
                    >
                      <input
                        type="radio"
                        name="supplyingMode"
                        value="retailer"
                        checked={supplyingMode === "retailer"}
                        onChange={() => setSupplyingMode("retailer")}
                        className="text-emerald-600 focus:ring-emerald-500"
                      />
                      <div>
                        <div className="font-bold">On Behalf of a Retailer</div>
                        <div className="text-[11px] text-gray-500 font-normal">Select partner pharmacy</div>
                      </div>
                    </label>
                  </div>

                  {supplyingMode === "retailer" && (
                    <div className="pt-2">
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Select Supplying Partner Pharmacy:
                      </label>
                      <select
                        value={selectedRetailerStoreId}
                        onChange={(e) => setSelectedRetailerStoreId(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        required={supplyingMode === "retailer"}
                      >
                        <option value="">-- Choose Supplying Store --</option>
                        {approvedRetailers
                          .filter((r) => r._id !== fulfillingReq.requestingStore?._id)
                          .map((r) => (
                            <option key={r._id} value={r._id}>
                              {r.storeName} ({r.ownerName} - {r.phone})
                            </option>
                          ))}
                      </select>
                    </div>
                  )}
                </div>

                {/* Items Checklist Table */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-gray-700">
                      Medicine Items to Supply & Price
                    </label>
                    <span className="text-[11px] text-gray-500">
                      Check items to include on Invoice
                    </span>
                  </div>

                  <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                    {fulfillmentItems.map((item, idx) => (
                      <div
                        key={idx}
                        className={`p-3.5 rounded-xl border transition ${
                          item.isConfirmed
                            ? "border-emerald-300 bg-emerald-50/40"
                            : "border-gray-200 bg-gray-50/60 opacity-60"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2.5">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={item.isConfirmed}
                              onChange={(e) => {
                                const updated = [...fulfillmentItems];
                                updated[idx].isConfirmed = e.target.checked;
                                setFulfillmentItems(updated);
                              }}
                              className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
                            />
                            <div>
                              <span className="font-bold text-xs text-gray-900 block">
                                {item.medicineName}
                              </span>
                              {item.genericName && (
                                <span className="text-[10px] text-gray-500">
                                  Generic: {item.genericName}
                                </span>
                              )}
                            </div>
                          </label>
                          <div className="text-right text-[11px] text-gray-600">
                            <div>Total Req: <strong>{item.quantityRequired} {item.unit}</strong></div>
                            {item.alreadySupplied > 0 && (
                              <div className="text-emerald-700">Supplied: {item.alreadySupplied}</div>
                            )}
                          </div>
                        </div>

                        {item.isConfirmed && (
                          <div className="grid grid-cols-2 gap-3 pt-2.5 border-t border-emerald-100">
                            <div>
                              <label className="block text-[10px] font-bold text-gray-600 mb-1">
                                Qty to Supply ({item.unit})
                              </label>
                              <input
                                type="number"
                                min="1"
                                value={item.quantitySupplied}
                                onChange={(e) => {
                                  const updated = [...fulfillmentItems];
                                  updated[idx].quantitySupplied = Math.max(1, Number(e.target.value));
                                  setFulfillmentItems(updated);
                                }}
                                className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-gray-600 mb-1">
                                Unit Rate / Price (৳)
                              </label>
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                placeholder="0.00"
                                value={item.unitPrice}
                                onChange={(e) => {
                                  const updated = [...fulfillmentItems];
                                  updated[idx].unitPrice = Number(e.target.value);
                                  setFulfillmentItems(updated);
                                }}
                                className="w-full px-3 py-1.5 rounded-lg border border-gray-300 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Remarks / Notes */}
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Delivery Notes / Remarks:
                  </label>
                  <input
                    type="text"
                    value={adminNotes}
                    onChange={(e) => setAdminNotes(e.target.value)}
                    placeholder="e.g. Dispatched via Central Express / Courier"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                {/* Footer and Submit */}
                <div className="pt-4 border-t border-gray-200 flex items-center justify-between">
                  <div>
                    <span className="text-xs text-gray-500 block">Total Transfer Value:</span>
                    <strong className="text-emerald-700 text-base font-mono">
                      ৳
                      {fulfillmentItems
                        .filter((it) => it.isConfirmed)
                        .reduce((sum, it) => sum + (Number(it.quantitySupplied) || 0) * (Number(it.unitPrice) || 0), 0)
                        .toFixed(2)}
                    </strong>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={submittingFulfill}
                      onClick={() => setFulfillingReq(null)}
                      className="px-4 py-2 border border-gray-300 text-gray-700 rounded-xl text-xs font-bold hover:bg-gray-50 transition cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submittingFulfill}
                      className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition shadow flex items-center gap-1.5 cursor-pointer"
                    >
                      {submittingFulfill ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Issuing Invoice...
                        </>
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5" /> Confirm &amp; Issue Invoice
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Printable Challan Modal */}
      <AnimatePresence>
        {isChallanModalOpen && selectedReq && selectedFulfillment && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsChallanModalOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm print:hidden"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[92vh] overflow-y-auto z-10 print:shadow-none print:max-w-full print:m-0 print:p-0 print:border-none"
            >
              {/* Modal Top Action Bar (hidden on print) */}
              <div className="flex items-center justify-between p-4 border-b border-gray-100 bg-gray-50 print:hidden">
                <div className="flex items-center gap-2">
                  <FileCheck className="w-5 h-5 text-emerald-600" />
                  <span className="font-bold text-gray-800 text-sm">
                    Inter-Pharmacy Delivery Invoice Document
                  </span>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <select
                    value={
                      challanDetailsData?.deliveryStatus ||
                      selectedFulfillment?.deliveryStatus ||
                      "ready_for_pickup"
                    }
                    disabled={updatingChallanStatus}
                    onChange={(e) =>
                      handleUpdateChallanStatus(
                        selectedFulfillment.challanNumber,
                        e.target.value
                      )
                    }
                    className="px-2.5 py-1.5 bg-white border border-gray-300 rounded-lg text-xs font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                    title="Update Challan Delivery Status"
                  >
                    <option value="ready_for_pickup">Ready for Pickup</option>
                    <option value="dispatched">Dispatched</option>
                    <option value="received">Received</option>
                  </select>
                  <button
                    onClick={handlePrintChallan}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow transition cursor-pointer"
                  >
                    <Printer className="w-4 h-4" /> Print / Save PDF
                  </button>
                  <button
                    onClick={() => setIsChallanModalOpen(false)}
                    className="p-1.5 hover:bg-gray-200 rounded-full text-gray-500 transition cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Printable Challan Body */}
              {(() => {
                const activeChallan = challanDetailsData || selectedFulfillment;
                const supplying = challanDetailsData?.supplyingStore || selectedFulfillment?.supplyingStore;
                const requesting = challanDetailsData?.requestingStore || selectedReq?.requestingStore;
                const itemsList = challanDetailsData?.items || selectedFulfillment?.items || [];
                const totalVal = challanDetailsData?.totalAmount ?? selectedFulfillment?.totalAmount ?? 0;

                return (
                  <div ref={challanPrintRef} className="p-8 space-y-6 text-gray-900 bg-white">
                    {/* Header */}
                    <div className="flex justify-between items-start border-b-2 border-emerald-600 pb-4">
                      <div>
                        <h1 className="text-2xl font-black text-emerald-800 tracking-wider">
                          MEDISYNTHIA
                        </h1>
                        <p className="text-xs text-gray-500 uppercase tracking-widest font-semibold">
                          Inter-Store Medicine Transfer Invoice
                        </p>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-mono font-bold text-gray-800">
                          INVOICE NO: {String(activeChallan.challanNumber || selectedFulfillment.challanNumber || "").replace(/^CHAL-/i, "INV-")}
                        </div>
                        <div className="text-xs text-gray-500">
                          Date: {new Date(activeChallan.date || activeChallan.createdAt || selectedFulfillment.fulfilledAt || Date.now()).toLocaleDateString()}
                        </div>
                        <div className="text-xs text-gray-500">
                          Req ID: {challanDetailsData?.requisitionId || selectedReq.requisitionId || selectedReq._id}
                        </div>
                      </div>
                    </div>

                    {/* Transfer Parties: From & To */}
                    <div className="grid grid-cols-2 gap-6 bg-gray-50 p-4 rounded-xl border border-gray-200 text-xs">
                      <div>
                        <div className="font-bold text-emerald-800 uppercase tracking-wider mb-1 flex items-center gap-1">
                          <Store className="w-3.5 h-3.5" /> Supplied By (Issuing Store)
                        </div>
                        <div className="font-bold text-sm text-gray-900">
                          {supplying?.storeName || selectedFulfillment.supplyingStoreName || "MediSynthia Central Supply (Admin)"}
                        </div>
                        <div className="text-gray-600">
                          Owner: {supplying?.ownerName || "Platform Administration"}
                        </div>
                        <div className="text-gray-600">
                          Phone: {supplying?.phone || "-"}
                        </div>
                        {supplying?.tradeLicenseNo && (
                          <div className="text-gray-600">
                            Trade Lic: {supplying.tradeLicenseNo}
                          </div>
                        )}
                        {supplying?.drugLicenseNo && (
                          <div className="text-gray-600">
                            Drug Lic: {supplying.drugLicenseNo}
                          </div>
                        )}
                        {formatAddress(supplying?.storeAddress) && (
                          <div className="text-gray-500 mt-1 flex items-start gap-1">
                            <MapPin className="w-3 h-3 text-emerald-600 shrink-0 mt-0.5" />
                            <span>{formatAddress(supplying.storeAddress)}</span>
                          </div>
                        )}
                      </div>

                      <div>
                        <div className="font-bold text-teal-800 uppercase tracking-wider mb-1 flex items-center gap-1">
                          <Building2 className="w-3.5 h-3.5" /> Delivered To (Receiving Store)
                        </div>
                        <div className="font-bold text-sm text-gray-900">
                          {requesting?.storeName || "Receiving Pharmacy"}
                        </div>
                        <div className="text-gray-600">
                          Owner: {requesting?.ownerName || "-"}
                        </div>
                        <div className="text-gray-600">
                          Phone: {requesting?.phone || "-"}
                        </div>
                        {requesting?.tradeLicenseNo && (
                          <div className="text-gray-600">
                            Trade Lic: {requesting.tradeLicenseNo}
                          </div>
                        )}
                        {requesting?.drugLicenseNo && (
                          <div className="text-gray-600">
                            Drug Lic: {requesting.drugLicenseNo}
                          </div>
                        )}
                        {formatAddress(requesting?.storeAddress) && (
                          <div className="text-gray-500 mt-1 flex items-start gap-1">
                            <MapPin className="w-3 h-3 text-teal-600 shrink-0 mt-0.5" />
                            <span>{formatAddress(requesting.storeAddress)}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Supplied Medicines Table */}
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-gray-700 mb-2">
                        Checkmarked & Dispatched Medicine Items
                      </h3>
                      <table className="w-full text-left border-collapse text-xs border border-gray-200">
                        <thead>
                          <tr className="bg-gray-100 border-b border-gray-200 font-semibold text-gray-700">
                            <th className="p-2 border-r border-gray-200">SL</th>
                            <th className="p-2 border-r border-gray-200">Medicine Name</th>
                            <th className="p-2 border-r border-gray-200 text-center">Quantity Supplied</th>
                            <th className="p-2 border-r border-gray-200 text-right">Unit Price (৳)</th>
                            <th className="p-2 text-right">Total (৳)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                          {itemsList.map((item, idx) => (
                            <tr key={idx}>
                              <td className="p-2 border-r border-gray-200 font-mono">{idx + 1}</td>
                              <td className="p-2 border-r border-gray-200 font-semibold text-gray-800">
                                {item.medicineName}
                              </td>
                              <td className="p-2 border-r border-gray-200 text-center font-bold">
                                {item.quantitySupplied}
                              </td>
                              <td className="p-2 border-r border-gray-200 text-right">
                                ৳{item.unitPrice?.toFixed(2)}
                              </td>
                              <td className="p-2 text-right font-bold text-gray-900">
                                ৳{item.totalPrice?.toFixed(2)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot>
                          <tr className="bg-gray-50 border-t-2 border-gray-300 font-bold text-xs">
                            <td colSpan={4} className="p-2.5 text-right uppercase tracking-wider">
                              Total Transfer Value:
                            </td>
                            <td className="p-2.5 text-right text-emerald-800 text-sm">
                              ৳{Number(totalVal).toFixed(2)}
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>

                    {/* Signatures & Verification Block */}
                    <div className="pt-12 grid grid-cols-2 gap-8 text-xs text-center">
                      <div>
                        <div className="border-t border-gray-400 pt-2 font-semibold text-gray-800">
                          Dispatched By (Supplying Store Signature)
                        </div>
                        <div className="text-[11px] text-gray-400">Date & Seal</div>
                      </div>
                      <div>
                        <div className="border-t border-gray-400 pt-2 font-semibold text-gray-800">
                          Received By (Receiving Store Signature)
                        </div>
                        <div className="text-[11px] text-gray-400">Date & Verification</div>
                      </div>
                    </div>

                    <div className="text-center text-[10px] text-gray-400 border-t pt-4">
                      Generated via MediSynthia Central Healthcare Network &bull; B2B Pharmacy Requisition Gateway
                    </div>
                  </div>
                );
              })()}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Admin Edit Requisition Modal */}
      <AnimatePresence>
        {editingReq && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !submittingEdit && setEditingReq(null)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto z-10 border border-gray-100"
            >
              <div className="flex items-center justify-between p-5 border-b border-gray-100 bg-gradient-to-r from-blue-600 to-indigo-700 text-white rounded-t-2xl">
                <div>
                  <h3 className="font-bold text-base flex items-center gap-2">
                    <Pencil className="w-4 h-4" /> Edit Requisition #{editingReq.requisitionId || editingReq._id}
                  </h3>
                  <p className="text-xs text-blue-100 mt-0.5">
                    {editingReq.requestingStore?.storeName || "Pharmacy"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => !submittingEdit && setEditingReq(null)}
                  className="p-1.5 hover:bg-white/20 rounded-full text-white transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleEditSubmit} className="p-6 space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold uppercase tracking-wider text-gray-600">
                      Medicine Items
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setEditItems((prev) => [
                          ...prev,
                          { medicineName: "", genericName: "", quantityRequired: 1, unit: "box" },
                        ])
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Item
                    </button>
                  </div>

                  {editItems.map((item, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-gray-50 p-3 rounded-xl border border-gray-200"
                    >
                      <input
                        type="text"
                        required
                        placeholder="Medicine Name"
                        value={item.medicineName}
                        onChange={(e) => {
                          const val = e.target.value;
                          setEditItems((prev) =>
                            prev.map((it, i) => (i === idx ? { ...it, medicineName: val } : it))
                          );
                        }}
                        className="sm:col-span-4 px-3 py-2 text-xs border border-gray-300 rounded-lg bg-white"
                      />
                      <input
                        type="text"
                        placeholder="Generic Name"
                        value={item.genericName}
                        onChange={(e) => {
                          const val = e.target.value;
                          setEditItems((prev) =>
                            prev.map((it, i) => (i === idx ? { ...it, genericName: val } : it))
                          );
                        }}
                        className="sm:col-span-3 px-3 py-2 text-xs border border-gray-300 rounded-lg bg-white"
                      />
                      <input
                        type="number"
                        min={1}
                        required
                        placeholder="Qty"
                        value={item.quantityRequired}
                        onChange={(e) => {
                          const val = e.target.value;
                          setEditItems((prev) =>
                            prev.map((it, i) => (i === idx ? { ...it, quantityRequired: val } : it))
                          );
                        }}
                        className="sm:col-span-2 px-3 py-2 text-xs border border-gray-300 rounded-lg bg-white"
                      />
                      <input
                        type="text"
                        placeholder="Unit"
                        value={item.unit}
                        onChange={(e) => {
                          const val = e.target.value;
                          setEditItems((prev) =>
                            prev.map((it, i) => (i === idx ? { ...it, unit: val } : it))
                          );
                        }}
                        className="sm:col-span-2 px-3 py-2 text-xs border border-gray-300 rounded-lg bg-white"
                      />
                      <button
                        type="button"
                        disabled={editItems.length <= 1}
                        onClick={() =>
                          setEditItems((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="sm:col-span-1 p-2 text-red-500 hover:bg-red-50 rounded-lg disabled:opacity-30 flex justify-center"
                        title="Remove Item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-1">
                    Notes
                  </label>
                  <textarea
                    rows={3}
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    placeholder="Optional notes..."
                    className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                  <button
                    type="button"
                    disabled={submittingEdit}
                    onClick={() => setEditingReq(null)}
                    className="px-4 py-2 border border-gray-300 text-gray-700 rounded-xl text-xs font-bold hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingEdit}
                    className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold disabled:opacity-50"
                  >
                    {submittingEdit ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
