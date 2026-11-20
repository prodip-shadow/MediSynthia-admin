import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  FileSpreadsheet,
  CheckCircle2,
  Printer,
  Search,
  Store,
  RefreshCw,
  FileCheck,
  Building2,
  MapPin,
  PackagePlus,
  Send,
  Trash2,
  Pencil,
  Plus,
  Loader2,
  X,
} from "lucide-react";
import { adminApi } from "../api/adminApi";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import {
  PageContainer,
  PageHeader,
  StatusDot,
  ModalShell,
  DrawerShell,
} from "../components/AdminUI.jsx";

export default function RequisitionsPage() {
  const [requisitions, setRequisitions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [limit] = useState(15);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");

  // Challan Printable Modal
  const [selectedReq, setSelectedReq] = useState(null);
  const [selectedFulfillment, setSelectedFulfillment] = useState(null);
  const [challanDetailsData, setChallanDetailsData] = useState(null);
  const [isChallanModalOpen, setIsChallanModalOpen] = useState(false);
  const challanPrintRef = useRef(null);

  // Fulfill Drawer
  const [fulfillingReq, setFulfillingReq] = useState(null);
  const [approvedRetailers, setApprovedRetailers] = useState([]);
  const [supplyingMode, setSupplyingMode] = useState("central");
  const [selectedRetailerStoreId, setSelectedRetailerStoreId] = useState("");
  const [fulfillmentItems, setFulfillmentItems] = useState([]);
  const [adminNotes, setAdminNotes] = useState("");
  const [submittingFulfill, setSubmittingFulfill] = useState(false);

  // Edit Requisition Modal
  const [editingReq, setEditingReq] = useState(null);
  const [editItems, setEditItems] = useState([]);
  const [editNotes, setEditNotes] = useState("");
  const [submittingEdit, setSubmittingEdit] = useState(false);

  const [updatingChallanStatus, setUpdatingChallanStatus] = useState(false);

  const fetchRequisitions = useCallback(async () => {
    setLoading(true);
    const safetyTimer = setTimeout(() => setLoading(false), 5000);
    try {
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
      toast.error(
        error.response?.data?.message || "Failed to load requisitions"
      );
    } finally {
      clearTimeout(safetyTimer);
      setLoading(false);
    }
  }, [page, limit, statusFilter, search]);

  useEffect(() => {
    fetchRequisitions();
  }, [page, statusFilter]);

  useEffect(() => {
    let cancelled = false;
    const fetchRetailers = async () => {
      try {
        const res = await adminApi.getRetailers({
          limit: 100,
          status: "approved",
        });
        if (!cancelled && res.data?.success) {
          setApprovedRetailers(res.data.data || []);
        }
      } catch (e) {
        console.warn("Could not load retailers list", e);
      }
    };
    fetchRetailers();
    return () => {
      cancelled = true;
    };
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
        console.warn(
          "Failed to fetch full challan details, using list data fallback",
          err
        );
      }
    }
  };

  const handleOpenFulfillModal = (req) => {
    setFulfillingReq(req);
    setSupplyingMode("central");
    setSelectedRetailerStoreId("");
    setAdminNotes("Dispatched via Central Medical Supply Depot");

    const items = (req.items || []).map((it) => {
      const suppliedTotal = (req.fulfillments || []).reduce((acc, f) => {
        const matching = f.items?.find(
          (fi) => fi.medicineName === it.medicineName
        );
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

    const confirmed = fulfillmentItems.filter(
      (it) => it.isConfirmed && Number(it.quantitySupplied) > 0
    );
    if (confirmed.length === 0) {
      toast.error(
        "Please checkmark and provide quantity for at least one medicine item"
      );
      return;
    }

    if (supplyingMode === "retailer" && !selectedRetailerStoreId) {
      toast.error(
        "Please select the supplying retailer store from the dropdown"
      );
      return;
    }

    setSubmittingFulfill(true);
    try {
      const payload = {
        items: confirmed,
        supplyingStoreId:
          supplyingMode === "retailer" ? selectedRetailerStoreId : null,
        notes: adminNotes,
      };

      const res = await adminApi.fulfillRequisitionByAdmin(
        fulfillingReq._id,
        payload
      );
      if (res.data?.success) {
        toast.success(
          res.data.message ||
            "Medicines supplied and invoice issued successfully"
        );
        const newReq = res.data.requisition;
        const newFul = res.data.fulfillment;
        setFulfillingReq(null);
        fetchRequisitions();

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
    return [addr.street, addr.city, addr.state, addr.country]
      .filter(Boolean)
      .join(", ");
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
      toast.error(
        err.response?.data?.message || "Failed to update requisition"
      );
    } finally {
      setSubmittingEdit(false);
    }
  };

  const handleUpdateChallanStatus = async (challanNumber, newStatus) => {
    if (!challanNumber || !newStatus) return;
    setUpdatingChallanStatus(true);
    try {
      const res = await adminApi.updateChallanDeliveryStatus(
        challanNumber,
        newStatus
      );
      if (res.data?.success) {
        toast.success(
          res.data.message || `Challan status updated to ${newStatus}`
        );
        setChallanDetailsData((prev) =>
          prev ? { ...prev, deliveryStatus: newStatus } : prev
        );
        setSelectedFulfillment((prev) =>
          prev ? { ...prev, deliveryStatus: newStatus } : prev
        );
        fetchRequisitions();
      }
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Failed to update challan status"
      );
    } finally {
      setUpdatingChallanStatus(false);
    }
  };

  const handleDeleteRequisition = async (reqItem) => {
    const hasFulfillments =
      reqItem.fulfillments && reqItem.fulfillments.length > 0;
    const result = await Swal.fire({
      title: hasFulfillments ? "Cancel requisition" : "Delete requisition",
      text: hasFulfillments
        ? `This requisition has ${reqItem.fulfillments.length} fulfilled challan(s). Cancelling will close the requisition while preserving existing challans.`
        : `Are you sure you want to delete requisition ${
            reqItem.requisitionId || reqItem._id
          }? This action cannot be undone.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#525252",
      confirmButtonText: hasFulfillments
        ? "Cancel requisition"
        : "Delete requisition",
      cancelButtonText: "Keep",
    });

    if (result.isConfirmed) {
      try {
        const res = await adminApi.deleteRequisition(reqItem._id);
        if (res.data?.success) {
          toast.success(res.data.message || "Requisition removed successfully");
          fetchRequisitions();
        }
      } catch (err) {
        toast.error(
          err.response?.data?.message || "Failed to delete requisition"
        );
      }
    }
  };

  const renderStatus = (status) => {
    switch (status) {
      case "fulfilled":
        return <StatusDot tone="success" label="Fulfilled" />;
      case "partially_fulfilled":
        return <StatusDot tone="info" label="Partially fulfilled" />;
      case "cancelled":
        return <StatusDot tone="danger" label="Cancelled" />;
      default:
        return <StatusDot tone="warning" label="Open demand" />;
    }
  };

  return (
    <PageContainer>
      <PageHeader
        title="B2B medicine requisitions"
        subtitle="Inter-pharmacy medicine transfers, fulfillment lists, and delivery challan documents"
        syncing={loading}
        actions={
          <div className="flex items-center gap-2">
            <span className="h-9 px-3 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] font-mono text-[12px] tabular-nums text-[#525252] dark:text-[#a1a1a6] inline-flex items-center">
              Total: {totalCount}
            </span>
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setStatusFilter("all");
                setPage(1);
                fetchRequisitions();
              }}
              title="Refresh"
              aria-label="Refresh requisitions"
              className="w-9 h-9 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] flex items-center justify-center text-[#525252] dark:text-[#a1a1a6] hover:text-[#171717] dark:hover:text-[#ededed] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors duration-150"
            >
              <RefreshCw className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>
        }
      />

      {/* Filter & Search Bar */}
      <div className="mb-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <form
          onSubmit={handleSearchSubmit}
          className="relative flex-1 md:max-w-md"
        >
          <Search
            className="w-4 h-4 text-[#737373] dark:text-[#85858b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            strokeWidth={1.5}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by requisition ID, invoice, or medicine..."
            className="w-full h-9 pl-9 pr-8 rounded-[8px] bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[13px] text-[#171717] dark:text-[#ededed] placeholder-[#737373] dark:placeholder-[#85858b] focus:outline-none focus:ring-2 focus:ring-[#059669]"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#737373] hover:text-[#171717] dark:text-[#85858b] dark:hover:text-[#ededed]"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
          )}
        </form>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="h-9 px-3 rounded-[8px] bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[13px] text-[#171717] dark:text-[#ededed] focus:outline-none focus:ring-2 focus:ring-[#059669]"
        >
          <option value="all">All statuses</option>
          <option value="open">Open demand</option>
          <option value="partially_fulfilled">Partially fulfilled</option>
          <option value="fulfilled">Fulfilled</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {/* Requisitions Table */}
      <div className="overflow-x-auto rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b]">
        {loading && requisitions.length === 0 ? (
          <div className="py-20 flex justify-center items-center">
            <Loader2
              className="w-6 h-6 animate-spin text-[#059669] dark:text-[#10b981]"
              strokeWidth={1.5}
            />
          </div>
        ) : requisitions.length === 0 ? (
          <div className="py-16 text-center text-[#737373] dark:text-[#85858b]">
            <FileSpreadsheet
              className="w-8 h-8 mx-auto mb-2 opacity-40"
              strokeWidth={1.5}
            />
            <p className="text-[14px] font-medium text-[#171717] dark:text-[#ededed]">
              No requisitions found
            </p>
            <p className="text-[12px] mt-1">
              No stores have initiated an inter-pharmacy medicine requisition
              yet.
            </p>
          </div>
        ) : (
          <table className="min-w-full text-left text-[13px]">
            <thead className="bg-[#fafafa] dark:bg-[#141415] border-b border-neutral-900/[0.08] dark:border-white/[0.08]">
              <tr>
                <th className="px-4 py-3 font-medium text-[#525252] dark:text-[#a1a1a6]">
                  Requisition ID
                </th>
                <th className="px-4 py-3 font-medium text-[#525252] dark:text-[#a1a1a6]">
                  Requesting store
                </th>
                <th className="px-4 py-3 font-medium text-[#525252] dark:text-[#a1a1a6]">
                  Requested medicines
                </th>
                <th className="px-4 py-3 font-medium text-[#525252] dark:text-[#a1a1a6]">
                  Fulfillments and invoices
                </th>
                <th className="px-4 py-3 font-medium text-[#525252] dark:text-[#a1a1a6]">
                  Status
                </th>
                <th className="px-4 py-3 font-medium text-[#525252] dark:text-[#a1a1a6] text-right">
                  Actions
                </th>
                <th className="px-4 py-3 font-medium text-[#525252] dark:text-[#a1a1a6] text-right">
                  Date
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-900/[0.06] dark:divide-white/[0.06]">
              {requisitions.map((req) => (
                <tr
                  key={req._id}
                  className="hover:bg-[#f4f4f5]/60 dark:hover:bg-[#232325] transition-colors duration-150"
                >
                  <td className="px-4 py-3 font-mono text-[12px] font-medium text-[#059669] dark:text-[#10b981]">
                    {req.requisitionId || req._id.slice(-8).toUpperCase()}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-[#171717] dark:text-[#ededed]">
                      {req.requestingStore?.storeName || "Pharmacy Store"}
                    </div>
                    <div className="text-[12px] text-[#737373] dark:text-[#85858b]">
                      {req.requestingStore?.phone || req.requestedBy?.email}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-[12px]">
                    <div className="font-medium text-[#171717] dark:text-[#ededed]">
                      {req.items?.length || 0} medicine items
                    </div>
                    <div className="text-[#737373] dark:text-[#85858b] truncate max-w-xs">
                      {req.items
                        ?.map((i) => `${i.medicineName} (${i.quantityRequired})`)
                        .join(", ")}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-[12px]">
                    {req.fulfillments?.length > 0 ? (
                      <div className="space-y-1">
                        {req.fulfillments.map((f, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => handleOpenChallan(req, f)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] text-[#171717] dark:text-[#ededed] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] font-mono text-[11px] tabular-nums transition-colors duration-150"
                            title="Click to view and print transfer challan"
                          >
                            <FileCheck
                              className="w-3.5 h-3.5 text-[#059669] dark:text-[#10b981]"
                              strokeWidth={1.5}
                            />
                            <span>
                              {f.challanNumber} (৳{f.totalAmount})
                            </span>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <span className="text-[#737373] dark:text-[#85858b]">
                        Waiting for supply
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">{renderStatus(req.status)}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      {req.status !== "fulfilled" &&
                      req.status !== "cancelled" ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleOpenFulfillModal(req)}
                            className="h-8 px-2.5 rounded-[6px] bg-[#059669] hover:opacity-90 text-white text-[12px] font-medium inline-flex items-center gap-1.5 transition-opacity duration-150"
                            title="Supply medicines to this store"
                          >
                            <PackagePlus className="w-3.5 h-3.5" strokeWidth={1.5} />
                            <span>Supply</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(req)}
                            className="w-8 h-8 rounded-[6px] flex items-center justify-center text-[#525252] dark:text-[#a1a1a6] hover:text-[#171717] dark:hover:text-[#ededed] hover:bg-neutral-900/[0.04] dark:hover:bg-white/[0.06] transition-colors duration-150"
                            title="Edit requisition"
                            aria-label="Edit requisition"
                          >
                            <Pencil className="w-3.5 h-3.5" strokeWidth={1.5} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteRequisition(req)}
                            className="w-8 h-8 rounded-[6px] flex items-center justify-center text-[#737373] dark:text-[#85858b] hover:text-[#dc2626] dark:hover:text-[#e5484d] hover:bg-neutral-900/[0.04] dark:hover:bg-white/[0.06] transition-colors duration-150"
                            title={
                              req.fulfillments?.length > 0
                                ? "Cancel requisition"
                                : "Delete requisition"
                            }
                            aria-label="Delete requisition"
                          >
                            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                          </button>
                        </>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[12px] text-[#059669] dark:text-[#10b981]">
                          <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                          <span>Completed</span>
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-[12px] tabular-nums text-[#737373] dark:text-[#85858b]">
                    {new Date(req.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-neutral-900/[0.08] dark:border-white/[0.08] flex items-center justify-between text-[12px]">
            <span className="font-mono tabular-nums text-[#737373] dark:text-[#85858b]">
              Page {page} of {totalPages}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="h-8 px-3 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[#525252] dark:text-[#a1a1a6] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="h-8 px-3 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[#525252] dark:text-[#a1a1a6] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Fulfill Requisition Drawer */}
      <DrawerShell
        isOpen={Boolean(fulfillingReq)}
        onClose={() => !submittingFulfill && setFulfillingReq(null)}
        title="Fulfill requisition and issue invoice"
        subtitle={
          fulfillingReq
            ? `${fulfillingReq.requestingStore?.storeName || "Pharmacy"} • Req #${
                fulfillingReq.requisitionId || fulfillingReq._id
              }`
            : ""
        }
        width="max-w-2xl"
      >
        {fulfillingReq && (
          <form onSubmit={handleAdminFulfillSubmit} className="space-y-5">
            <div className="p-4 rounded-[10px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] space-y-3">
              <label className="block text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6]">
                Fulfillment origin
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label
                  className={`flex items-center gap-3 p-3 rounded-[8px] border cursor-pointer text-[13px] transition-colors duration-150 ${
                    supplyingMode === "central"
                      ? "bg-[#059669]/[0.06] border-[#059669] text-[#171717] dark:text-[#ededed]"
                      : "bg-white dark:bg-[#19191b] border-neutral-900/[0.08] dark:border-white/[0.08] text-[#525252] dark:text-[#a1a1a6]"
                  }`}
                >
                  <input
                    type="radio"
                    name="supplyingMode"
                    value="central"
                    checked={supplyingMode === "central"}
                    onChange={() => setSupplyingMode("central")}
                    className="accent-[#059669]"
                  />
                  <div>
                    <div className="font-medium">MediSynthia Central Depot</div>
                    <div className="text-[11px] text-[#737373] dark:text-[#85858b]">
                      Platform central warehouse
                    </div>
                  </div>
                </label>

                <label
                  className={`flex items-center gap-3 p-3 rounded-[8px] border cursor-pointer text-[13px] transition-colors duration-150 ${
                    supplyingMode === "retailer"
                      ? "bg-[#059669]/[0.06] border-[#059669] text-[#171717] dark:text-[#ededed]"
                      : "bg-white dark:bg-[#19191b] border-neutral-900/[0.08] dark:border-white/[0.08] text-[#525252] dark:text-[#a1a1a6]"
                  }`}
                >
                  <input
                    type="radio"
                    name="supplyingMode"
                    value="retailer"
                    checked={supplyingMode === "retailer"}
                    onChange={() => setSupplyingMode("retailer")}
                    className="accent-[#059669]"
                  />
                  <div>
                    <div className="font-medium">On behalf of a retailer</div>
                    <div className="text-[11px] text-[#737373] dark:text-[#85858b]">
                      Select partner pharmacy
                    </div>
                  </div>
                </label>
              </div>

              {supplyingMode === "retailer" && (
                <div className="pt-2">
                  <label className="block text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6] mb-1.5">
                    Supplying partner pharmacy
                  </label>
                  <select
                    value={selectedRetailerStoreId}
                    onChange={(e) => setSelectedRetailerStoreId(e.target.value)}
                    required={supplyingMode === "retailer"}
                    className="w-full h-10 px-3 rounded-[8px] bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[13px] text-[#171717] dark:text-[#ededed] focus:outline-none focus:ring-2 focus:ring-[#059669]"
                  >
                    <option value="">Choose supplying store</option>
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

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6]">
                  Medicine items to supply and price
                </label>
                <span className="text-[11px] text-[#737373] dark:text-[#85858b]">
                  Check items to include on invoice
                </span>
              </div>

              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {fulfillmentItems.map((item, idx) => (
                  <div
                    key={idx}
                    className={`p-3.5 rounded-[10px] border transition-colors duration-150 ${
                      item.isConfirmed
                        ? "border-[#059669]/40 bg-[#059669]/[0.04]"
                        : "border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] opacity-60"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <label className="flex items-center gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={item.isConfirmed}
                          onChange={(e) => {
                            const updated = [...fulfillmentItems];
                            updated[idx].isConfirmed = e.target.checked;
                            setFulfillmentItems(updated);
                          }}
                          className="w-4 h-4 accent-[#059669] rounded"
                        />
                        <div>
                          <span className="font-medium text-[13px] text-[#171717] dark:text-[#ededed] block">
                            {item.medicineName}
                          </span>
                          {item.genericName && (
                            <span className="text-[11px] text-[#737373] dark:text-[#85858b]">
                              Generic: {item.genericName}
                            </span>
                          )}
                        </div>
                      </label>
                      <div className="text-right font-mono text-[11px] tabular-nums text-[#525252] dark:text-[#a1a1a6]">
                        <div>
                          Req: {item.quantityRequired} {item.unit}
                        </div>
                        {item.alreadySupplied > 0 && (
                          <div className="text-[#059669] dark:text-[#10b981]">
                            Supplied: {item.alreadySupplied}
                          </div>
                        )}
                      </div>
                    </div>

                    {item.isConfirmed && (
                      <div className="grid grid-cols-2 gap-3 pt-2.5 border-t border-neutral-900/[0.06] dark:border-white/[0.06]">
                        <div>
                          <label className="block text-[11px] text-[#525252] dark:text-[#a1a1a6] mb-1">
                            Qty to supply ({item.unit})
                          </label>
                          <input
                            type="number"
                            min="1"
                            value={item.quantitySupplied}
                            onChange={(e) => {
                              const updated = [...fulfillmentItems];
                              updated[idx].quantitySupplied = Math.max(
                                1,
                                Number(e.target.value)
                              );
                              setFulfillmentItems(updated);
                            }}
                            className="w-full h-9 px-2.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] text-[12px] font-mono tabular-nums text-[#171717] dark:text-[#ededed] focus:outline-none focus:ring-2 focus:ring-[#059669]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-[#525252] dark:text-[#a1a1a6] mb-1">
                            Unit price (৳)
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
                            className="w-full h-9 px-2.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] text-[12px] font-mono tabular-nums text-[#171717] dark:text-[#ededed] focus:outline-none focus:ring-2 focus:ring-[#059669]"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6] mb-1.5">
                Delivery notes / remarks
              </label>
              <input
                type="text"
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder="e.g. Dispatched via Central Express"
                className="w-full h-10 px-3 rounded-[8px] bg-[#fafafa] dark:bg-[#141415] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[13px] text-[#171717] dark:text-[#ededed] focus:outline-none focus:ring-2 focus:ring-[#059669]"
              />
            </div>

            <div className="pt-4 border-t border-neutral-900/[0.08] dark:border-white/[0.08] flex items-center justify-between">
              <div>
                <span className="text-[11px] text-[#737373] dark:text-[#85858b] block">
                  Total transfer value
                </span>
                <span className="font-mono text-[16px] tabular-nums font-medium text-[#059669] dark:text-[#10b981]">
                  ৳
                  {fulfillmentItems
                    .filter((it) => it.isConfirmed)
                    .reduce(
                      (sum, it) =>
                        sum +
                        (Number(it.quantitySupplied) || 0) *
                          (Number(it.unitPrice) || 0),
                      0
                    )
                    .toFixed(2)}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={submittingFulfill}
                  onClick={() => setFulfillingReq(null)}
                  className="h-9 px-4 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[13px] font-medium text-[#525252] dark:text-[#a1a1a6] hover:bg-[#f4f4f5] dark:hover:bg-[#232325]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingFulfill}
                  className="h-9 px-4 rounded-[8px] bg-[#059669] hover:opacity-90 disabled:opacity-50 text-white text-[13px] font-medium flex items-center gap-1.5"
                >
                  {submittingFulfill ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.5} />
                      <span>Issuing invoice...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>Confirm and issue invoice</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        )}
      </DrawerShell>

      {/* Printable Challan Modal */}
      <ModalShell
        isOpen={Boolean(
          isChallanModalOpen && selectedReq && selectedFulfillment
        )}
        onClose={() => setIsChallanModalOpen(false)}
        title="Inter-pharmacy delivery invoice"
        maxWidth="max-w-3xl"
      >
        {selectedReq && selectedFulfillment && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-end gap-2 pb-4 border-b border-neutral-900/[0.08] dark:border-white/[0.08] print:hidden">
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
                className="h-8 px-2.5 rounded-[8px] bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[12px] text-[#171717] dark:text-[#ededed] focus:outline-none focus:ring-2 focus:ring-[#059669]"
              >
                <option value="ready_for_pickup">Ready for pickup</option>
                <option value="dispatched">Dispatched</option>
                <option value="received">Received</option>
              </select>
              <button
                type="button"
                onClick={handlePrintChallan}
                className="h-8 px-3 rounded-[8px] bg-[#059669] hover:opacity-90 text-white text-[12px] font-medium flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Print / save PDF</span>
              </button>
            </div>

            {(() => {
              const activeChallan = challanDetailsData || selectedFulfillment;
              const supplying =
                challanDetailsData?.supplyingStore ||
                selectedFulfillment?.supplyingStore;
              const requesting =
                challanDetailsData?.requestingStore ||
                selectedReq?.requestingStore;
              const itemsList =
                challanDetailsData?.items || selectedFulfillment?.items || [];
              const totalVal =
                challanDetailsData?.totalAmount ??
                selectedFulfillment?.totalAmount ??
                0;

              return (
                <div
                  ref={challanPrintRef}
                  className="p-6 rounded-[10px] bg-white text-[#171717] border border-neutral-900/[0.08] space-y-6"
                >
                  <div className="flex justify-between items-start border-b border-neutral-900/[0.12] pb-4">
                    <div>
                      <h1 className="text-[20px] font-semibold text-[#171717]">
                        MediSynthia
                      </h1>
                      <p className="text-[12px] text-[#737373]">
                        Inter-store medicine transfer invoice
                      </p>
                    </div>
                    <div className="text-right">
                      <div className="font-mono text-[13px] font-medium text-[#171717]">
                        {String(
                          activeChallan.challanNumber ||
                            selectedFulfillment.challanNumber ||
                            ""
                        ).replace(/^CHAL-/i, "INV-")}
                      </div>
                      <div className="font-mono text-[11px] text-[#737373]">
                        Date:{" "}
                        {new Date(
                          activeChallan.date ||
                            activeChallan.createdAt ||
                            selectedFulfillment.fulfilledAt ||
                            Date.now()
                        ).toLocaleDateString()}
                      </div>
                      <div className="font-mono text-[11px] text-[#737373]">
                        Req ID:{" "}
                        {challanDetailsData?.requisitionId ||
                          selectedReq.requisitionId ||
                          selectedReq._id}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-6 bg-[#fafafa] p-4 rounded-[8px] border border-neutral-900/[0.06] text-[12px]">
                    <div>
                      <div className="font-medium text-[#059669] mb-1 flex items-center gap-1">
                        <Store className="w-3.5 h-3.5" strokeWidth={1.5} />
                        <span>Supplied by</span>
                      </div>
                      <div className="font-medium text-[13px] text-[#171717]">
                        {supplying?.storeName ||
                          selectedFulfillment.supplyingStoreName ||
                          "MediSynthia Central Supply"}
                      </div>
                      <div className="text-[#525252]">
                        Owner:{" "}
                        {supplying?.ownerName || "Platform Administration"}
                      </div>
                      <div className="text-[#525252]">
                        Phone: {supplying?.phone || "—"}
                      </div>
                      {supplying?.tradeLicenseNo && (
                        <div className="font-mono text-[#525252]">
                          Trade Lic: {supplying.tradeLicenseNo}
                        </div>
                      )}
                      {supplying?.drugLicenseNo && (
                        <div className="font-mono text-[#525252]">
                          Drug Lic: {supplying.drugLicenseNo}
                        </div>
                      )}
                      {formatAddress(supplying?.storeAddress) && (
                        <div className="text-[#737373] mt-1 flex items-start gap-1">
                          <MapPin
                            className="w-3 h-3 text-[#059669] shrink-0 mt-0.5"
                            strokeWidth={1.5}
                          />
                          <span>{formatAddress(supplying.storeAddress)}</span>
                        </div>
                      )}
                    </div>

                    <div>
                      <div className="font-medium text-[#059669] mb-1 flex items-center gap-1">
                        <Building2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                        <span>Delivered to</span>
                      </div>
                      <div className="font-medium text-[13px] text-[#171717]">
                        {requesting?.storeName || "Receiving Pharmacy"}
                      </div>
                      <div className="text-[#525252]">
                        Owner: {requesting?.ownerName || "—"}
                      </div>
                      <div className="text-[#525252]">
                        Phone: {requesting?.phone || "—"}
                      </div>
                      {requesting?.tradeLicenseNo && (
                        <div className="font-mono text-[#525252]">
                          Trade Lic: {requesting.tradeLicenseNo}
                        </div>
                      )}
                      {requesting?.drugLicenseNo && (
                        <div className="font-mono text-[#525252]">
                          Drug Lic: {requesting.drugLicenseNo}
                        </div>
                      )}
                      {formatAddress(requesting?.storeAddress) && (
                        <div className="text-[#737373] mt-1 flex items-start gap-1">
                          <MapPin
                            className="w-3 h-3 text-[#059669] shrink-0 mt-0.5"
                            strokeWidth={1.5}
                          />
                          <span>{formatAddress(requesting.storeAddress)}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-[12px] font-medium text-[#525252] mb-2">
                      Dispatched medicine items
                    </h3>
                    <table className="w-full text-left border-collapse text-[12px] border border-neutral-900/[0.1]">
                      <thead>
                        <tr className="bg-[#fafafa] border-b border-neutral-900/[0.1] font-medium text-[#525252]">
                          <th className="p-2 border-r border-neutral-900/[0.08]">
                            #
                          </th>
                          <th className="p-2 border-r border-neutral-900/[0.08]">
                            Medicine name
                          </th>
                          <th className="p-2 border-r border-neutral-900/[0.08] text-center">
                            Qty supplied
                          </th>
                          <th className="p-2 border-r border-neutral-900/[0.08] text-right">
                            Unit price
                          </th>
                          <th className="p-2 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-900/[0.08]">
                        {itemsList.map((item, idx) => (
                          <tr key={idx}>
                            <td className="p-2 border-r border-neutral-900/[0.08] font-mono tabular-nums">
                              {idx + 1}
                            </td>
                            <td className="p-2 border-r border-neutral-900/[0.08] font-medium text-[#171717]">
                              {item.medicineName}
                            </td>
                            <td className="p-2 border-r border-neutral-900/[0.08] text-center font-mono tabular-nums">
                              {item.quantitySupplied}
                            </td>
                            <td className="p-2 border-r border-neutral-900/[0.08] text-right font-mono tabular-nums">
                              ৳{item.unitPrice?.toFixed(2)}
                            </td>
                            <td className="p-2 text-right font-mono tabular-nums font-medium">
                              ৳{item.totalPrice?.toFixed(2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className="bg-[#fafafa] border-t border-neutral-900/[0.15] font-medium text-[13px]">
                          <td colSpan={4} className="p-2.5 text-right">
                            Total transfer value
                          </td>
                          <td className="p-2.5 text-right font-mono tabular-nums text-[#059669]">
                            ৳{Number(totalVal).toFixed(2)}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>

                  <div className="pt-10 grid grid-cols-2 gap-8 text-[12px] text-center">
                    <div>
                      <div className="border-t border-neutral-900/[0.2] pt-2 font-medium text-[#171717]">
                        Dispatched by (Supplying store)
                      </div>
                      <div className="text-[11px] text-[#737373]">
                        Date and seal
                      </div>
                    </div>
                    <div>
                      <div className="border-t border-neutral-900/[0.2] pt-2 font-medium text-[#171717]">
                        Received by (Receiving store)
                      </div>
                      <div className="text-[11px] text-[#737373]">
                        Date and verification
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        )}
      </ModalShell>

      {/* Edit Requisition Modal */}
      <ModalShell
        isOpen={Boolean(editingReq)}
        onClose={() => !submittingEdit && setEditingReq(null)}
        title={
          editingReq
            ? `Edit requisition #${
                editingReq.requisitionId || editingReq._id
              }`
            : "Edit requisition"
        }
        maxWidth="max-w-2xl"
      >
        {editingReq && (
          <form onSubmit={handleEditSubmit} className="space-y-4">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6]">
                  Medicine items
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setEditItems((prev) => [
                      ...prev,
                      {
                        medicineName: "",
                        genericName: "",
                        quantityRequired: 1,
                        unit: "box",
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1 text-[12px] font-medium text-[#059669] dark:text-[#10b981] hover:opacity-80"
                >
                  <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>Add item</span>
                </button>
              </div>

              {editItems.map((item, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-[#fafafa] dark:bg-[#141415] p-2.5 rounded-[10px] border border-neutral-900/[0.08] dark:border-white/[0.08]"
                >
                  <input
                    type="text"
                    required
                    placeholder="Medicine name"
                    value={item.medicineName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEditItems((prev) =>
                        prev.map((it, i) =>
                          i === idx ? { ...it, medicineName: val } : it
                        )
                      );
                    }}
                    className="sm:col-span-4 h-9 px-2.5 text-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[8px] bg-white dark:bg-[#19191b] text-[#171717] dark:text-[#ededed]"
                  />
                  <input
                    type="text"
                    placeholder="Generic name"
                    value={item.genericName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEditItems((prev) =>
                        prev.map((it, i) =>
                          i === idx ? { ...it, genericName: val } : it
                        )
                      );
                    }}
                    className="sm:col-span-3 h-9 px-2.5 text-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[8px] bg-white dark:bg-[#19191b] text-[#171717] dark:text-[#ededed]"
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
                        prev.map((it, i) =>
                          i === idx ? { ...it, quantityRequired: val } : it
                        )
                      );
                    }}
                    className="sm:col-span-2 h-9 px-2.5 text-[12px] font-mono tabular-nums border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[8px] bg-white dark:bg-[#19191b] text-[#171717] dark:text-[#ededed]"
                  />
                  <input
                    type="text"
                    placeholder="Unit"
                    value={item.unit}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEditItems((prev) =>
                        prev.map((it, i) =>
                          i === idx ? { ...it, unit: val } : it
                        )
                      );
                    }}
                    className="sm:col-span-2 h-9 px-2.5 text-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[8px] bg-white dark:bg-[#19191b] text-[#171717] dark:text-[#ededed]"
                  />
                  <button
                    type="button"
                    disabled={editItems.length <= 1}
                    onClick={() =>
                      setEditItems((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="sm:col-span-1 h-9 rounded-[8px] text-[#dc2626] dark:text-[#e5484d] hover:bg-[#dc2626]/10 disabled:opacity-30 flex items-center justify-center"
                    title="Remove item"
                  >
                    <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </button>
                </div>
              ))}
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6] mb-1.5">
                Notes
              </label>
              <textarea
                rows={3}
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                placeholder="Optional notes..."
                className="w-full px-3 py-2 text-[13px] border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[8px] bg-[#fafafa] dark:bg-[#141415] text-[#171717] dark:text-[#ededed] focus:outline-none focus:ring-2 focus:ring-[#059669]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-neutral-900/[0.08] dark:border-white/[0.08]">
              <button
                type="button"
                disabled={submittingEdit}
                onClick={() => setEditingReq(null)}
                className="h-9 px-4 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[13px] font-medium text-[#525252] dark:text-[#a1a1a6] hover:bg-[#f4f4f5] dark:hover:bg-[#232325]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingEdit}
                className="h-9 px-4 rounded-[8px] bg-[#059669] hover:opacity-90 text-white text-[13px] font-medium disabled:opacity-50"
              >
                {submittingEdit ? "Saving..." : "Save changes"}
              </button>
            </div>
          </form>
        )}
      </ModalShell>
    </PageContainer>
  );
}
