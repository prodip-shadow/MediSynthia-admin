import React, { useState, useEffect, useRef, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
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
  Lock,
} from "lucide-react";
import { adminApi } from "../api/adminApi";
import { useAuth } from "../hooks/useAuth";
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
  const { admin } = useAuth();
  const isSuperAdmin = admin?.role === "super_admin";

  const [requisitions, setRequisitions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [limit] = useState(15);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get("tab") || "all";
  const activeTab = ["all", "not_supplied", "supplied", "delivered"].includes(rawTab)
    ? rawTab
    : "all";

  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [tabCounts, setTabCounts] = useState({
    all: 0,
    not_supplied: 0,
    supplied: 0,
    delivered: 0,
  });
  const [blinkingTabs, setBlinkingTabs] = useState({
    not_supplied: false,
    supplied: false,
    delivered: false,
  });

  // Challan Printable Modal
  const [selectedReq, setSelectedReq] = useState(null);
  const [selectedFulfillment, setSelectedFulfillment] = useState(null);
  const [challanDetailsData, setChallanDetailsData] = useState(null);
  const [isChallanModalOpen, setIsChallanModalOpen] = useState(false);
  const challanPrintRef = useRef(null);

  // Fulfill Drawer
  const [fulfillingReq, setFulfillingReq] = useState(null);
  const [approvedRetailers, setApprovedRetailers] = useState([]);
  const [catalogProducts, setCatalogProducts] = useState([]);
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
        tab: activeTab,
        status: statusFilter === "all" ? undefined : statusFilter,
        search: search.trim() || undefined,
      });

      if (res.data?.success) {
        setRequisitions(res.data.data || []);
        setTotalPages(res.data.pagination?.totalPages || 1);
        setTotalCount(res.data.pagination?.total || 0);
        if (res.data.tabCounts) {
          setTabCounts(res.data.tabCounts);
        }
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to load requisitions"
      );
    } finally {
      clearTimeout(safetyTimer);
      setLoading(false);
    }
  }, [page, limit, activeTab, statusFilter, search]);

  useEffect(() => {
    fetchRequisitions();
  }, [page, activeTab, statusFilter]);

  useEffect(() => {
    const handleLiveNotif = (e) => {
      const payload = e?.detail || {};
      const notifType = payload?.type || payload?.notification?.type;
      if (notifType !== "new_requisition") return;

      fetchRequisitions();

      const metaTab = payload?.metadata?.tab || payload?.notification?.metadata?.tab;
      const linkStr = payload?.link || payload?.notification?.link || "";
      let targetTab = metaTab;
      if (!targetTab && linkStr.includes("tab=")) {
        const match = linkStr.match(/tab=([a-z_]+)/i);
        if (match) targetTab = match[1];
      }
      if (["not_supplied", "supplied", "delivered"].includes(targetTab) && activeTab !== targetTab) {
        setBlinkingTabs((prev) => ({ ...prev, [targetTab]: true }));
      }
    };

    window.addEventListener("adminLiveNotification", handleLiveNotif);
    return () => window.removeEventListener("adminLiveNotification", handleLiveNotif);
  }, [activeTab, fetchRequisitions]);

  const handleTabChange = (tabKey) => {
    setPage(1);
    setBlinkingTabs((prev) => ({ ...prev, [tabKey]: false }));
    const nextParams = new URLSearchParams(searchParams);
    if (tabKey === "all") {
      nextParams.delete("tab");
    } else {
      nextParams.set("tab", tabKey);
    }
    setSearchParams(nextParams);
  };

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
    const fetchCatalogProducts = async () => {
      try {
        const res = await adminApi.getProducts({ page: 1, limit: 500 });
        if (!cancelled && res.data?.success) {
          setCatalogProducts(res.data.products || res.data.data || []);
        }
      } catch (e) {
        // silent fallback
      }
    };
    fetchRetailers();
    fetchCatalogProducts();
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

  const findMatchedProductPrice = useCallback(
    (medicineName, genericName, list = catalogProducts) => {
      if (!medicineName || !Array.isArray(list) || list.length === 0) return null;
      const targetName = medicineName.trim().toLowerCase();
      const targetGeneric = (genericName || "").trim().toLowerCase();

      const exact = list.find(
        (p) => (p.productName || "").trim().toLowerCase() === targetName
      );
      if (exact) return Number(exact.productPrice || 0);

      const partial = list.find((p) => {
        const pName = (p.productName || "").trim().toLowerCase();
        return pName.includes(targetName) || targetName.includes(pName);
      });
      if (partial) return Number(partial.productPrice || 0);

      if (targetGeneric) {
        const byGen = list.find(
          (p) => (p.productGeneric || "").trim().toLowerCase() === targetGeneric
        );
        if (byGen) return Number(byGen.productPrice || 0);
      }
      return null;
    },
    [catalogProducts]
  );

  const handleOpenFulfillModal = async (req) => {
    setFulfillingReq(req);
    setSupplyingMode("central");
    setSelectedRetailerStoreId("");
    setAdminNotes("");

    const items = (req.items || []).map((it) => {
      const suppliedTotal = (req.fulfillments || []).reduce((acc, f) => {
        if (f.deliveryStatus === "rejected") return acc;
        const matching = f.items?.find(
          (fi) => fi.medicineName === it.medicineName
        );
        return acc + (matching?.quantitySupplied || 0);
      }, 0);
      const remaining = Math.max(0, it.quantityRequired - suppliedTotal);
      const matchedPrice = findMatchedProductPrice(it.medicineName, it.genericName);

      return {
        medicineName: it.medicineName,
        genericName: it.genericName || "",
        quantityRequired: it.quantityRequired,
        alreadySupplied: suppliedTotal,
        quantitySupplied: remaining > 0 ? remaining : it.quantityRequired,
        unitPrice: matchedPrice !== null ? matchedPrice : 0,
        unit: it.unit || "box",
        isConfirmed: remaining > 0,
      };
    });

    setFulfillmentItems(items);

    // For any item not found in preloaded catalog, query backend search
    const missingIndices = items
      .map((it, idx) => (it.unitPrice === 0 ? idx : -1))
      .filter((idx) => idx !== -1);

    if (missingIndices.length > 0) {
      Promise.all(
        missingIndices.map(async (idx) => {
          try {
            const res = await adminApi.getProductsFiltered({
              search: items[idx].medicineName,
              limit: 5,
            });
            const found = res.data?.products || res.data?.data || [];
            const price = findMatchedProductPrice(
              items[idx].medicineName,
              items[idx].genericName,
              found
            );
            return { idx, price };
          } catch {
            return { idx, price: null };
          }
        })
      ).then((results) => {
        setFulfillmentItems((prev) => {
          const next = [...prev];
          let changed = false;
          for (const { idx, price } of results) {
            if (price !== null && next[idx] && next[idx].unitPrice === 0) {
              next[idx] = { ...next[idx], unitPrice: price };
              changed = true;
            }
          }
          return changed ? next : prev;
        });
      });
    }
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
    const iframe = document.getElementById("requisition-a4-invoice-iframe");
    if (iframe?.contentWindow) {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    } else {
      window.print();
    }
  };

  const buildRequisitionInvoiceHtml = (activeChallan, reqObj, fulfillmentObj) => {
    const supplying = activeChallan?.supplyingStore || fulfillmentObj?.supplyingStore || {};
    const requesting = activeChallan?.requestingStore || reqObj?.requestingStore || {};
    const itemsList = activeChallan?.items || fulfillmentObj?.items || [];
    const totalVal = activeChallan?.totalAmount ?? fulfillmentObj?.totalAmount ?? 0;
    const invoiceNum = String(
      activeChallan?.challanNumber || fulfillmentObj?.challanNumber || ""
    ).replace(/^CHAL-/i, "INV-");
    const reqNum = activeChallan?.requisitionId || reqObj?.requisitionId || reqObj?._id || "";
    const invDate = new Date(
      activeChallan?.date || activeChallan?.createdAt || fulfillmentObj?.fulfilledAt || Date.now()
    ).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

    const supAddr = formatAddress(supplying?.storeAddress) || "—";
    const reqAddr = formatAddress(requesting?.storeAddress) || "—";
    const deliveryStatus = String(
      activeChallan?.deliveryStatus || fulfillmentObj?.deliveryStatus || "ready_for_pickup"
    ).replace(/_/g, " ");

    const itemsRows = itemsList
      .map(
        (item, idx) => `
      <tr>
        <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: center;">${idx + 1}</td>
        <td style="padding: 10px; border-bottom: 1px solid #eee;"><strong>${item.medicineName || "Medicine"}</strong></td>
        <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: center;">BDT ${Number(item.unitPrice || 0).toFixed(2)}</td>
        <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: center;">${item.quantitySupplied || 0}</td>
        <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right;">BDT ${Number(item.totalPrice || 0).toFixed(2)}</td>
      </tr>`
      )
      .join("");

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Invoice ${invoiceNum}</title>
  <style>
    @page { size: A4 portrait; margin: 12mm; }
    * { box-sizing: border-box; }
    body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; color: #333; margin: 0; padding: 20px; background-color: #f3f4f6; }
    .invoice-card { width: 210mm; min-height: 297mm; margin: 0 auto; background: #fff; padding: 18mm 16mm; border-radius: 6px; box-shadow: 0 4px 16px rgba(0,0,0,0.08); display: flex; flex-direction: column; }
    .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #00a859; padding-bottom: 16px; margin-bottom: 22px; }
    .brand-name { font-size: 28px; font-weight: bold; color: #00a859; }
    .invoice-title { font-size: 20px; color: #555; text-transform: uppercase; letter-spacing: 1px; }
    .info-grid { display: flex; justify-content: space-between; gap: 24px; margin-bottom: 22px; font-size: 13px; line-height: 1.6; }
    .table { width: 100%; border-collapse: collapse; margin-bottom: 22px; font-size: 13px; }
    .table th { background-color: #f2f8f5; color: #00a859; padding: 10px; text-align: left; border-bottom: 2px solid #00a859; }
    .totals { width: 280px; margin-left: auto; font-size: 13px; line-height: 1.8; }
    .totals div { display: flex; justify-content: space-between; padding: 4px 0; }
    .grand-total { font-weight: bold; font-size: 17px; color: #00a859; border-top: 2px solid #00a859; padding-top: 8px; margin-top: 8px; }
    .badge { display: inline-block; padding: 3px 10px; border-radius: 12px; font-size: 11px; font-weight: bold; background: #e6f7ef; color: #00a859; text-transform: uppercase; }
    .signatures { display: flex; justify-content: space-between; gap: 40px; margin-top: 40px; text-align: center; font-size: 12px; }
    .sig-box { flex: 1; border-top: 1px solid #ccc; padding-top: 8px; }
    .footer { text-align: center; margin-top: auto; padding-top: 20px; border-top: 1px solid #eee; font-size: 12px; color: #777; }
    @media print {
      body { background: #fff; padding: 0; }
      .invoice-card { width: 100%; min-height: auto; box-shadow: none; border-radius: 0; padding: 0; margin: 0; }
    }
  </style>
</head>
<body>
  <div class="invoice-card">
    <div class="header">
      <div>
        <div class="brand-name">MediSynthia</div>
        <div style="font-size: 13px; color: #666;">Inter-Store Medicine Transfer Invoice</div>
      </div>
      <div style="text-align: right;">
        <div class="invoice-title">CASH MEMO / INVOICE</div>
        <div style="font-size: 13px; color: #888;">Invoice: <strong>#${invoiceNum}</strong></div>
        <div style="font-size: 13px; color: #888;">Req ID: <strong>#${reqNum}</strong></div>
        <div style="font-size: 13px; color: #888;">Date: ${invDate}</div>
      </div>
    </div>

    <div class="info-grid">
      <div style="max-width: 48%;">
        <strong style="color: #00a859;">SUPPLIED BY:</strong><br>
        <strong>${supplying?.storeName || fulfillmentObj?.supplyingStoreName || "MediSynthia Central Supply"}</strong><br>
        <strong>Owner:</strong> ${supplying?.ownerName || "Platform Administration"}<br>
        <strong>Phone:</strong> ${supplying?.phone || "—"}<br>
        ${supplying?.tradeLicenseNo ? `<strong>Trade Lic:</strong> ${supplying.tradeLicenseNo}<br>` : ""}
        ${supplying?.drugLicenseNo ? `<strong>Drug Lic:</strong> ${supplying.drugLicenseNo}<br>` : ""}
        <strong>Address:</strong> ${supAddr}
      </div>
      <div style="text-align: right; max-width: 48%;">
        <strong style="color: #00a859;">DELIVERED TO:</strong><br>
        <strong>${requesting?.storeName || "Receiving Pharmacy"}</strong><br>
        <strong>Owner:</strong> ${requesting?.ownerName || "—"}<br>
        <strong>Phone:</strong> ${requesting?.phone || "—"}<br>
        ${requesting?.tradeLicenseNo ? `<strong>Trade Lic:</strong> ${requesting.tradeLicenseNo}<br>` : ""}
        ${requesting?.drugLicenseNo ? `<strong>Drug Lic:</strong> ${requesting.drugLicenseNo}<br>` : ""}
        <strong>Address:</strong> ${reqAddr}<br>
        <strong>Status:</strong> <span class="badge">${deliveryStatus}</span>
      </div>
    </div>

    <table class="table">
      <thead>
        <tr>
          <th style="text-align: center; width: 40px;">#</th>
          <th>Medicine / Item Description</th>
          <th style="text-align: center;">Unit Price</th>
          <th style="text-align: center;">Qty</th>
          <th style="text-align: right;">Total</th>
        </tr>
      </thead>
      <tbody>${itemsRows}</tbody>
    </table>

    <div class="totals">
      <div class="grand-total"><span>Total Amount:</span> <span>BDT ${Number(totalVal).toFixed(2)}</span></div>
    </div>

    <div class="signatures">
      <div class="sig-box">Dispatched by (Supplying Store)<br><span style="color:#888;font-size:11px;">Date &amp; Seal</span></div>
      <div class="sig-box">Received by (Receiving Store)<br><span style="color:#888;font-size:11px;">Date &amp; Verification</span></div>
    </div>

    <div class="footer">
      <p>Thank you for shopping with MediSynthia!</p>
      <p style="font-size: 11px;">This is a computer-generated invoice and does not require a physical signature.</p>
    </div>
  </div>
</body>
</html>`;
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

  const isDeliveredLocked = (fulfillment) => {
    if (!fulfillment || fulfillment.deliveryStatus !== "received") return false;
    if (!fulfillment.receivedAt) return true;
    return Date.now() - new Date(fulfillment.receivedAt).getTime() > 5 * 60 * 1000;
  };

  const promptSuperAdminPassword = async () => {
    const result = await Swal.fire({
      title: "Super Admin Confirmation",
      text: "This delivery was completed more than 5 minutes ago. Enter your Super Admin account password to change its status.",
      input: "password",
      inputPlaceholder: "Enter your account password",
      inputAttributes: {
        autocapitalize: "off",
        autocorrect: "off",
      },
      showCancelButton: true,
      confirmButtonColor: "#059669",
      cancelButtonColor: "#525252",
      confirmButtonText: "Confirm & Update",
      inputValidator: (value) => {
        if (!value || !value.trim()) {
          return "Account password is required";
        }
        return null;
      },
    });
    return result.isConfirmed ? result.value : null;
  };

  const handleUpdateChallanStatus = async (
    challanNumber,
    newStatus,
    fulfillmentObj = null
  ) => {
    if (!challanNumber || !newStatus) return;

    let password = undefined;
    if (
      fulfillmentObj &&
      isDeliveredLocked(fulfillmentObj) &&
      newStatus !== "received"
    ) {
      if (!isSuperAdmin) {
        toast.error(
          "Delivery status is locked after 5 minutes. Only Super Admin can modify it."
        );
        return;
      }
      password = await promptSuperAdminPassword();
      if (!password) return;
    }

    setUpdatingChallanStatus(true);
    try {
      const res = await adminApi.updateChallanDeliveryStatus(
        challanNumber,
        newStatus,
        password
      );
      if (res.data?.success) {
        toast.success(
          res.data.message || `Challan status updated to ${newStatus}`
        );
        const updatedFulfillment = res.data.fulfillment || {};
        setChallanDetailsData((prev) =>
          prev ? { ...prev, ...updatedFulfillment, deliveryStatus: newStatus } : prev
        );
        setSelectedFulfillment((prev) =>
          prev ? { ...prev, ...updatedFulfillment, deliveryStatus: newStatus } : prev
        );
        fetchRequisitions();
      }
    } catch (err) {
      if (err.response?.data?.requirePassword && isSuperAdmin && !password) {
        setUpdatingChallanStatus(false);
        const retryPassword = await promptSuperAdminPassword();
        if (retryPassword) {
          setUpdatingChallanStatus(true);
          try {
            const retryRes = await adminApi.updateChallanDeliveryStatus(
              challanNumber,
              newStatus,
              retryPassword
            );
            if (retryRes.data?.success) {
              toast.success(
                retryRes.data.message || `Challan status updated to ${newStatus}`
              );
              const updatedFulfillment = retryRes.data.fulfillment || {};
              setChallanDetailsData((prev) =>
                prev ? { ...prev, ...updatedFulfillment, deliveryStatus: newStatus } : prev
              );
              setSelectedFulfillment((prev) =>
                prev ? { ...prev, ...updatedFulfillment, deliveryStatus: newStatus } : prev
              );
              fetchRequisitions();
            }
          } catch (retryErr) {
            toast.error(
              retryErr.response?.data?.message || "Failed to update challan status"
            );
          } finally {
            setUpdatingChallanStatus(false);
          }
        }
        return;
      }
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

      {/* Requisition Status Tabs (URL-synced + Live Blinking Indicator) */}
      <div className="mb-4 flex flex-wrap items-center gap-2 border-b border-neutral-900/[0.08] dark:border-white/[0.08] pb-3">
        {[
          { key: "all", label: "All" },
          { key: "not_supplied", label: "Not Supplied" },
          { key: "supplied", label: "Supplied" },
          { key: "delivered", label: "Delivered" },
        ].map((tabItem) => {
          const isActive = activeTab === tabItem.key;
          const isBlinking = Boolean(blinkingTabs[tabItem.key]);
          const countVal = tabCounts[tabItem.key] ?? 0;

          return (
            <button
              key={tabItem.key}
              type="button"
              onClick={() => handleTabChange(tabItem.key)}
              className={`relative h-9 px-3.5 rounded-[8px] text-[13px] font-medium inline-flex items-center gap-2 transition-colors duration-150 cursor-pointer ${
                isActive
                  ? "bg-[#059669] text-white shadow-sm"
                  : "bg-white dark:bg-[#19191b] text-[#525252] dark:text-[#a1a1a6] border border-neutral-900/[0.08] dark:border-white/[0.08] hover:text-[#171717] dark:hover:text-[#ededed] hover:bg-[#f4f4f5] dark:hover:bg-[#232325]"
              }`}
            >
              <span>{tabItem.label}</span>
              <span
                className={`px-1.5 py-0.5 rounded-full font-mono text-[11px] tabular-nums ${
                  isActive
                    ? "bg-white/20 text-white"
                    : "bg-[#f4f4f5] dark:bg-[#232325] text-[#525252] dark:text-[#a1a1a6]"
                }`}
              >
                {countVal}
              </span>
              {isBlinking && (
                <span className="relative flex h-2.5 w-2.5" title="New update">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-85" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500" />
                </span>
              )}
            </button>
          );
        })}
      </div>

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
                      <div className="space-y-1.5">
                        {req.fulfillments.map((f, idx) => {
                          const st = f.deliveryStatus || "pending_confirmation";
                          const badgeMap = {
                            pending_confirmation: {
                              label: "Awaiting Confirm",
                              cls: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
                            },
                            confirmed: {
                              label: "Delivery Pending",
                              cls: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
                            },
                            rejected: {
                              label: "Declined",
                              cls: "bg-red-500/10 text-red-600 dark:text-red-400",
                            },
                            dispatched: {
                              label: "Dispatched",
                              cls: "bg-sky-500/10 text-sky-700 dark:text-sky-300",
                            },
                            received: {
                              label: "Delivered / Success",
                              cls: "bg-emerald-600/15 text-emerald-700 dark:text-emerald-300",
                            },
                            ready_for_pickup: {
                              label: "Ready",
                              cls: "bg-neutral-500/10 text-neutral-600 dark:text-neutral-300",
                            },
                          };
                          const badge = badgeMap[st] || badgeMap.pending_confirmation;

                          return (
                            <div key={idx} className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleOpenChallan(req, f)}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] text-[#171717] dark:text-[#ededed] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] font-mono text-[11px] tabular-nums transition-colors duration-150"
                                title="Click to view offer / invoice"
                              >
                                <FileCheck
                                  className="w-3.5 h-3.5 text-[#059669] dark:text-[#10b981]"
                                  strokeWidth={1.5}
                                />
                                <span>
                                  {f.challanNumber} (৳{f.totalAmount})
                                </span>
                                <span className={`px-1.5 py-0.5 rounded font-sans text-[10px] font-medium ${badge.cls}`}>
                                  {badge.label}
                                </span>
                              </button>
                              {["confirmed", "ready_for_pickup", "dispatched", "received"].includes(st) && (() => {
                                const locked = isDeliveredLocked(f);
                                const cannotEdit = locked && !isSuperAdmin;
                                return (
                                  <div className="inline-flex items-center gap-1.5">
                                    <select
                                      value={st === "ready_for_pickup" ? "confirmed" : st}
                                      disabled={updatingChallanStatus || cannotEdit}
                                      onChange={(e) =>
                                        handleUpdateChallanStatus(
                                          f.challanNumber,
                                          e.target.value,
                                          f
                                        )
                                      }
                                      aria-label="Update delivery status"
                                      title={
                                        cannotEdit
                                          ? "Locked 5 minutes after delivery (Super Admin only)"
                                          : locked
                                          ? "Super Admin password required to modify"
                                          : "Change delivery status"
                                      }
                                      className={`h-8 min-w-[155px] px-2.5 py-1 leading-normal rounded-[6px] border border-neutral-900/[0.1] dark:border-white/[0.1] bg-white dark:bg-[#19191b] text-[12px] font-medium text-[#171717] dark:text-[#ededed] focus:outline-none focus:ring-2 focus:ring-[#059669] ${
                                        cannotEdit
                                          ? "opacity-60 cursor-not-allowed"
                                          : "cursor-pointer"
                                      }`}
                                    >
                                      <option value="confirmed">Delivery Pending</option>
                                      <option value="dispatched">Dispatched</option>
                                      <option value="received">Delivered / Success</option>
                                    </select>
                                    {locked && (
                                      <span
                                        className={`inline-flex items-center gap-1 text-[10.5px] font-medium ${
                                          isSuperAdmin
                                            ? "text-amber-600 dark:text-amber-400"
                                            : "text-[#737373] dark:text-[#85858b]"
                                        }`}
                                        title={
                                          isSuperAdmin
                                            ? "Password required to change after 5 min"
                                            : "Locked after 5 min (Super Admin only)"
                                        }
                                      >
                                        <Lock className="w-3 h-3" strokeWidth={1.75} />
                                      </span>
                                    )}
                                  </div>
                                );
                              })()}
                            </div>
                          );
                        })}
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
                            Qty requested ({item.unit}) — Locked
                          </label>
                          <input
                            type="number"
                            readOnly
                            value={item.quantitySupplied}
                            title="Retailer requested quantity cannot be modified"
                            className="w-full h-9 px-2.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-neutral-100 dark:bg-neutral-800/70 text-[12px] font-mono tabular-nums text-[#525252] dark:text-[#a1a1a6] cursor-not-allowed focus:outline-none"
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
                placeholder="Optional notes or remarks..."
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

      {/* Printable Challan Modal (Standard A4 Invoice Format) */}
      <ModalShell
        isOpen={Boolean(
          isChallanModalOpen && selectedReq && selectedFulfillment
        )}
        onClose={() => setIsChallanModalOpen(false)}
        title={`Invoice Preview (A4) — ${String(
          (challanDetailsData || selectedFulfillment)?.challanNumber || ""
        ).replace(/^CHAL-/i, "INV-")}`}
        maxWidth="max-w-5xl"
      >
        {selectedReq && selectedFulfillment && (
          <div className="space-y-4">
            {(() => {
              const currentStatus =
                challanDetailsData?.deliveryStatus ||
                selectedFulfillment?.deliveryStatus ||
                "pending_confirmation";
              return (
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-neutral-900/[0.08] dark:border-white/[0.08]">
                  <div className="text-[12px]">
                    {currentStatus === "pending_confirmation" && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-amber-500/10 text-amber-700 dark:text-amber-300 font-medium">
                        Waiting for requesting retailer to confirm before dispatch
                      </span>
                    )}
                    {currentStatus === "confirmed" && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-medium">
                        Confirmed by retailer — Ready to dispatch
                      </span>
                    )}
                    {currentStatus === "rejected" && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-red-500/10 text-red-600 dark:text-red-400 font-medium">
                        Declined by retailer
                        {selectedFulfillment?.rejectionReason
                          ? `: ${selectedFulfillment.rejectionReason}`
                          : ""}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {(currentStatus === "confirmed" ||
                      currentStatus === "ready_for_pickup") && (
                      <button
                        type="button"
                        disabled={updatingChallanStatus}
                        onClick={() =>
                          handleUpdateChallanStatus(
                            selectedFulfillment.challanNumber,
                            "dispatched"
                          )
                        }
                        className="h-8 px-3 rounded-[8px] bg-sky-600 hover:bg-sky-700 text-white text-[12px] font-semibold"
                      >
                        Dispatch / Send Medicine
                      </button>
                    )}

                    <select
                      value={currentStatus}
                      disabled={
                        updatingChallanStatus ||
                        (isDeliveredLocked(challanDetailsData || selectedFulfillment) &&
                          !isSuperAdmin)
                      }
                      onChange={(e) =>
                        handleUpdateChallanStatus(
                          selectedFulfillment.challanNumber,
                          e.target.value,
                          challanDetailsData || selectedFulfillment
                        )
                      }
                      className="h-9 min-w-[180px] px-3 py-1 leading-normal rounded-[8px] bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[12px] text-[#171717] dark:text-[#ededed] focus:outline-none focus:ring-2 focus:ring-[#059669]"
                    >
                      <option value="pending_confirmation">
                        Awaiting Retailer Confirmation
                      </option>
                      <option value="confirmed">Delivery Pending (Confirmed)</option>
                      <option value="ready_for_pickup">Ready for pickup</option>
                      <option
                        value="dispatched"
                        disabled={
                          currentStatus === "pending_confirmation" ||
                          currentStatus === "rejected"
                        }
                      >
                        Dispatched
                      </option>
                      <option
                        value="received"
                        disabled={
                          currentStatus === "pending_confirmation" ||
                          currentStatus === "rejected"
                        }
                      >
                        Delivered / Success
                      </option>
                      <option value="rejected">Declined</option>
                    </select>

                    <button
                      type="button"
                      onClick={handlePrintChallan}
                      className="h-8 px-3 rounded-[8px] bg-[#059669] hover:opacity-90 text-white text-[12px] font-medium flex items-center gap-1.5"
                    >
                      <Printer className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>Print A4</span>
                    </button>
                  </div>
                </div>
              );
            })()}

            <div className="max-h-[75vh] overflow-auto bg-[#f4f4f5] dark:bg-[#141415] p-3 sm:p-4 rounded-[10px] flex justify-center">
              <iframe
                id="requisition-a4-invoice-iframe"
                title="Requisition Invoice A4"
                srcDoc={buildRequisitionInvoiceHtml(
                  challanDetailsData || selectedFulfillment,
                  selectedReq,
                  selectedFulfillment
                )}
                className="w-[210mm] min-h-[297mm] bg-white shadow-lg border border-neutral-900/[0.1] rounded"
              />
            </div>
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
