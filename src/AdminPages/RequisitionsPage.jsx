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
  const [isChallanModalOpen, setIsChallanModalOpen] = useState(false);
  const challanPrintRef = useRef(null);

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

  useEffect(() => {
    fetchRequisitions();
  }, [page, statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchRequisitions();
  };

  const handleOpenChallan = (req, fulfillment) => {
    setSelectedReq(req);
    setSelectedFulfillment(fulfillment);
    setIsChallanModalOpen(true);
  };

  const handlePrintChallan = () => {
    window.print();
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
              B2B Medicine Requisitions & Transfer Challans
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
            placeholder="Search by Requisition ID, Challan, or Medicine..."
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
                  <th className="py-3.5 px-4">Fulfillments & Challans</th>
                  <th className="py-3.5 px-4">Status</th>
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
                        {req.items?.map((i) => `${i.medicineName} (${i.quantityRequested})`).join(", ")}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      {req.fulfillments?.length > 0 ? (
                        <div className="space-y-1">
                          {req.fulfillments.map((f, idx) => (
                            <button
                              key={idx}
                              onClick={() => handleOpenChallan(req, f)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-teal-50 text-teal-800 hover:bg-teal-100 border border-teal-200 transition font-mono"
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
                    Inter-Pharmacy Delivery Challan Document
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handlePrintChallan}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow transition"
                  >
                    <Printer className="w-4 h-4" /> Print / Save PDF
                  </button>
                  <button
                    onClick={() => setIsChallanModalOpen(false)}
                    className="p-1.5 hover:bg-gray-200 rounded-full text-gray-500 transition"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Printable Challan Body */}
              <div ref={challanPrintRef} className="p-8 space-y-6 text-gray-900 bg-white">
                {/* Header */}
                <div className="flex justify-between items-start border-b-2 border-emerald-600 pb-4">
                  <div>
                    <h1 className="text-2xl font-black text-emerald-800 tracking-wider">
                      MEDISYNTHIA
                    </h1>
                    <p className="text-xs text-gray-500 uppercase tracking-widest font-semibold">
                      Inter-Store Medicine Transfer Challan
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-mono font-bold text-gray-800">
                      CHALLAN NO: {selectedFulfillment.challanNumber}
                    </div>
                    <div className="text-xs text-gray-500">
                      Date: {new Date(selectedFulfillment.fulfilledAt || Date.now()).toLocaleDateString()}
                    </div>
                    <div className="text-xs text-gray-500">
                      Req ID: {selectedReq.requisitionId || selectedReq._id}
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
                      {selectedFulfillment.supplyingStore?.storeName || "Supplying Pharmacy"}
                    </div>
                    <div className="text-gray-600">
                      Owner: {selectedFulfillment.supplyingStore?.ownerName || "-"}
                    </div>
                    <div className="text-gray-600">
                      Phone: {selectedFulfillment.supplyingStore?.phone || "-"}
                    </div>
                  </div>

                  <div>
                    <div className="font-bold text-teal-800 uppercase tracking-wider mb-1 flex items-center gap-1">
                      <Building2 className="w-3.5 h-3.5" /> Delivered To (Receiving Store)
                    </div>
                    <div className="font-bold text-sm text-gray-900">
                      {selectedReq.requestingStore?.storeName || "Receiving Pharmacy"}
                    </div>
                    <div className="text-gray-600">
                      Owner: {selectedReq.requestingStore?.ownerName || "-"}
                    </div>
                    <div className="text-gray-600">
                      Phone: {selectedReq.requestingStore?.phone || "-"}
                    </div>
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
                      {selectedFulfillment.items?.map((item, idx) => (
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
                          ৳{selectedFulfillment.totalAmount?.toFixed(2)}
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
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
