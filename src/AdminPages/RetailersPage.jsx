import React, { useState, useEffect, useCallback } from "react";
import {
  Store,
  CheckCircle2,
  XCircle,
  Search,
  Eye,
  Phone,
  MapPin,
  TrendingUp,
  Package,
  ShoppingBag,
  AlertCircle,
  RefreshCw,
  FileCheck,
  Loader2,
  X,
} from "lucide-react";
import { adminApi } from "../api/adminApi";
import toast from "react-hot-toast";
import Swal from "sweetalert2";
import { escapeHtml } from "../utils/html";
import {
  PageContainer,
  PageHeader,
  StatusDot,
  ModalShell,
  DrawerShell,
} from "../components/AdminUI.jsx";

export default function RetailersPage() {
  const [sellers, setSellers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [search, setSearch] = useState("");

  // Detail Drawer
  const [selectedSeller, setSelectedSeller] = useState(null);
  const [historyData, setHistoryData] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Reject Modal (1 field)
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejecting, setRejecting] = useState(false);

  const fetchSellers = useCallback(async () => {
    setLoading(true);
    const safetyTimer = setTimeout(() => setLoading(false), 5000);
    try {
      const res = await adminApi.getRetailers({
        page,
        limit,
        status: statusFilter === "all" ? undefined : statusFilter,
        sellerType: typeFilter === "all" ? undefined : typeFilter,
        search: search.trim() || undefined,
      });

      if (res.data?.success) {
        setSellers(res.data.data || []);
        setTotalPages(res.data.pagination?.totalPages || 1);
        setTotalCount(res.data.pagination?.total || 0);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load retailers");
    } finally {
      clearTimeout(safetyTimer);
      setLoading(false);
    }
  }, [page, limit, statusFilter, typeFilter, search]);

  useEffect(() => {
    fetchSellers();
  }, [page, statusFilter, typeFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchSellers();
  };

  const fetchSellerHistory = async (id) => {
    try {
      setHistoryLoading(true);
      const res = await adminApi.getRetailerHistory(id);
      if (res.data?.success) {
        setHistoryData(res.data.data);
      }
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Failed to load seller history"
      );
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleVerify = async (seller) => {
    const result = await Swal.fire({
      title: "Verify and approve seller",
      html: `Approve <b>${escapeHtml(seller.storeName)}</b> (Owner: ${escapeHtml(seller.ownerName)})? This allows them to sell products and participate in B2B medicine requisitions.`,
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#059669",
      cancelButtonColor: "#525252",
      confirmButtonText: "Approve seller",
      cancelButtonText: "Cancel",
    });

    if (result.isConfirmed) {
      try {
        const res = await adminApi.verifyRetailer(seller._id);
        if (res.data?.success) {
          Swal.fire({
            title: "Verified",
            text: `${seller.storeName} is now an authorized seller on MediSynthia.`,
            icon: "success",
            confirmButtonColor: "#059669",
          });
          toast.success(res.data.message || "Seller verified successfully");
          fetchSellers();
          if (selectedSeller?._id === seller._id) {
            setSelectedSeller((prev) =>
              prev ? { ...prev, verificationStatus: "approved" } : prev
            );
            fetchSellerHistory(seller._id);
          }
        }
      } catch (err) {
        toast.error(err.response?.data?.message || "Verification failed");
      }
    }
  };

  const openRejectModal = (seller) => {
    setRejectTarget(seller);
    setRejectReason("");
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    if (!rejectTarget) return;
    if (!rejectReason.trim()) {
      toast.error("Please provide a rejection reason");
      return;
    }

    try {
      setRejecting(true);
      const res = await adminApi.rejectRetailer(
        rejectTarget._id,
        rejectReason.trim()
      );
      if (res.data?.success) {
        toast("Seller application rejected");
        if (selectedSeller?._id === rejectTarget._id) {
          setSelectedSeller((prev) =>
            prev
              ? {
                  ...prev,
                  verificationStatus: "rejected",
                  rejectionReason: rejectReason.trim(),
                }
              : prev
          );
          fetchSellerHistory(rejectTarget._id);
        }
        setRejectTarget(null);
        setRejectReason("");
        fetchSellers();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Rejection failed");
    } finally {
      setRejecting(false);
    }
  };

  const handleOpenDetails = (seller) => {
    setSelectedSeller(seller);
    setHistoryData(null);
    setIsDrawerOpen(true);
    fetchSellerHistory(seller._id);
  };

  const renderStatus = (status) => {
    switch (status) {
      case "approved":
        return <StatusDot tone="success" label="Verified" />;
      case "rejected":
        return <StatusDot tone="danger" label="Rejected" />;
      default:
        return <StatusDot tone="warning" label="Pending review" />;
    }
  };

  return (
    <PageContainer>
      <PageHeader
        title="Retailers and store owners"
        subtitle="Verification, license review, and sales history for external store owners and retail sellers"
        syncing={loading}
        actions={
          <div className="flex items-center gap-2">
            <span className="h-9 px-3 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] font-mono text-[12px] tabular-nums text-[#525252] dark:text-[#a1a1a6] inline-flex items-center">
              Total sellers: {totalCount}
            </span>
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setStatusFilter("all");
                setTypeFilter("all");
                setPage(1);
                fetchSellers();
              }}
              title="Refresh"
              aria-label="Refresh retailers"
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
            placeholder="Search by store name, owner, or license..."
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

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 px-3 rounded-[8px] bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[13px] text-[#171717] dark:text-[#ededed] focus:outline-none focus:ring-2 focus:ring-[#059669]"
          >
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Verified / approved</option>
            <option value="rejected">Rejected</option>
          </select>

          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 px-3 rounded-[8px] bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[13px] text-[#171717] dark:text-[#ededed] focus:outline-none focus:ring-2 focus:ring-[#059669]"
          >
            <option value="all">All seller types</option>
            <option value="store_owner">Store owner</option>
            <option value="retailer">Retail seller</option>
          </select>
        </div>
      </div>

      {/* Sellers Table */}
      <div className="overflow-x-auto rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b]">
        {loading && sellers.length === 0 ? (
          <div className="py-20 flex justify-center items-center">
            <Loader2
              className="w-6 h-6 animate-spin text-[#059669] dark:text-[#10b981]"
              strokeWidth={1.5}
            />
          </div>
        ) : sellers.length === 0 ? (
          <div className="py-16 text-center text-[#737373] dark:text-[#85858b]">
            <Store
              className="w-8 h-8 mx-auto mb-2 opacity-40"
              strokeWidth={1.5}
            />
            <p className="text-[14px] font-medium text-[#171717] dark:text-[#ededed]">
              No sellers found
            </p>
            <p className="text-[12px] mt-1">
              Try adjusting your filters or search query.
            </p>
          </div>
        ) : (
          <table className="min-w-full text-left text-[13px]">
            <thead className="bg-[#fafafa] dark:bg-[#141415] border-b border-neutral-900/[0.08] dark:border-white/[0.08]">
              <tr>
                <th className="px-4 py-3 font-medium text-[#525252] dark:text-[#a1a1a6]">
                  Store and owner
                </th>
                <th className="px-4 py-3 font-medium text-[#525252] dark:text-[#a1a1a6]">
                  Seller type
                </th>
                <th className="px-4 py-3 font-medium text-[#525252] dark:text-[#a1a1a6]">
                  Contact and location
                </th>
                <th className="px-4 py-3 font-medium text-[#525252] dark:text-[#a1a1a6]">
                  Licenses
                </th>
                <th className="px-4 py-3 font-medium text-[#525252] dark:text-[#a1a1a6]">
                  Verification
                </th>
                <th className="px-4 py-3 font-medium text-[#525252] dark:text-[#a1a1a6] text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-900/[0.06] dark:divide-white/[0.06]">
              {sellers.map((seller) => (
                <tr
                  key={seller._id}
                  className="hover:bg-[#f4f4f5]/60 dark:hover:bg-[#232325] transition-colors duration-150"
                >
                  <td className="px-4 py-3">
                    <div className="font-medium text-[#171717] dark:text-[#ededed]">
                      {seller.storeName}
                    </div>
                    <div className="text-[12px] text-[#737373] dark:text-[#85858b]">
                      Owner: {seller.ownerName}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex px-2 py-0.5 rounded-[6px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] text-[12px] text-[#525252] dark:text-[#a1a1a6]">
                      {seller.sellerType === "store_owner"
                        ? "Store owner"
                        : "Retail seller"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-[12px] text-[#525252] dark:text-[#a1a1a6]">
                    <div className="flex items-center gap-1.5 font-mono text-[#171717] dark:text-[#ededed]">
                      <Phone
                        className="w-3.5 h-3.5 text-[#737373] dark:text-[#85858b]"
                        strokeWidth={1.5}
                      />
                      <span>{seller.phone}</span>
                    </div>
                    {seller.storeAddress?.city && (
                      <div className="flex items-center gap-1.5 text-[#737373] dark:text-[#85858b] mt-0.5">
                        <MapPin className="w-3.5 h-3.5" strokeWidth={1.5} />
                        <span>
                          {seller.storeAddress.city}
                          {seller.storeAddress.district
                            ? `, ${seller.storeAddress.district}`
                            : ""}
                        </span>
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono text-[12px] text-[#525252] dark:text-[#a1a1a6]">
                    <div>
                      Trade:{" "}
                      <span className="text-[#171717] dark:text-[#ededed]">
                        {seller.tradeLicenseNo}
                      </span>
                    </div>
                    {seller.drugLicenseNo && (
                      <div>
                        Drug:{" "}
                        <span className="text-[#171717] dark:text-[#ededed]">
                          {seller.drugLicenseNo}
                        </span>
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {renderStatus(seller.verificationStatus)}
                    {seller.rejectionReason && (
                      <p
                        className="text-[11px] text-[#dc2626] dark:text-[#e5484d] mt-1 max-w-[200px] truncate"
                        title={seller.rejectionReason}
                      >
                        Reason: {seller.rejectionReason}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => handleOpenDetails(seller)}
                        className="w-8 h-8 rounded-[6px] flex items-center justify-center text-[#525252] dark:text-[#a1a1a6] hover:text-[#171717] dark:hover:text-[#ededed] hover:bg-neutral-900/[0.04] dark:hover:bg-white/[0.06] transition-colors duration-150"
                        title="View history and details"
                        aria-label="View seller details"
                      >
                        <Eye className="w-4 h-4" strokeWidth={1.5} />
                      </button>

                      {seller.verificationStatus !== "approved" && (
                        <button
                          type="button"
                          onClick={() => handleVerify(seller)}
                          className="w-8 h-8 rounded-[6px] flex items-center justify-center text-[#059669] dark:text-[#10b981] hover:bg-[#059669]/10 transition-colors duration-150"
                          title="Verify and approve seller"
                          aria-label="Verify seller"
                        >
                          <CheckCircle2 className="w-4 h-4" strokeWidth={1.5} />
                        </button>
                      )}

                      {seller.verificationStatus !== "rejected" && (
                        <button
                          type="button"
                          onClick={() => openRejectModal(seller)}
                          className="w-8 h-8 rounded-[6px] flex items-center justify-center text-[#dc2626] dark:text-[#e5484d] hover:bg-[#dc2626]/10 transition-colors duration-150"
                          title="Reject application"
                          aria-label="Reject seller"
                        >
                          <XCircle className="w-4 h-4" strokeWidth={1.5} />
                        </button>
                      )}
                    </div>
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

      {/* Reject Reason Modal (1 field -> ModalShell) */}
      <ModalShell
        isOpen={Boolean(rejectTarget)}
        onClose={() => !rejecting && setRejectTarget(null)}
        title="Reject seller application"
        maxWidth="max-w-md"
      >
        {rejectTarget && (
          <form onSubmit={handleRejectSubmit} className="space-y-4">
            <p className="text-[13px] text-[#525252] dark:text-[#a1a1a6]">
              Provide a rejection reason for{" "}
              <span className="font-medium text-[#171717] dark:text-[#ededed]">
                {rejectTarget.storeName}
              </span>
              .
            </p>
            <div>
              <label className="block text-[12px] font-medium text-[#525252] dark:text-[#a1a1a6] mb-1.5">
                Rejection reason
              </label>
              <textarea
                rows={4}
                required
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Specify missing documents, invalid drug license, or verification issue..."
                className="w-full px-3 py-2.5 rounded-[8px] bg-[#fafafa] dark:bg-[#141415] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[13px] text-[#171717] dark:text-[#ededed] placeholder-[#737373] dark:placeholder-[#85858b] focus:outline-none focus:ring-2 focus:ring-[#059669]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-neutral-900/[0.08] dark:border-white/[0.08]">
              <button
                type="button"
                disabled={rejecting}
                onClick={() => setRejectTarget(null)}
                className="h-9 px-4 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[13px] font-medium text-[#525252] dark:text-[#a1a1a6] hover:bg-[#f4f4f5] dark:hover:bg-[#232325]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={rejecting}
                className="h-9 px-4 rounded-[8px] bg-[#dc2626] hover:opacity-90 text-white text-[13px] font-medium disabled:opacity-50"
              >
                {rejecting ? "Rejecting..." : "Reject application"}
              </button>
            </div>
          </form>
        )}
      </ModalShell>

      {/* Seller Detail & Audit Drawer */}
      <DrawerShell
        isOpen={isDrawerOpen && Boolean(selectedSeller)}
        onClose={() => setIsDrawerOpen(false)}
        title={selectedSeller?.storeName || "Seller details"}
        subtitle={
          selectedSeller
            ? `Owner: ${selectedSeller.ownerName} • ${
                selectedSeller.sellerType === "store_owner"
                  ? "Store owner"
                  : "Retail seller"
              }`
            : ""
        }
        width="max-w-3xl"
      >
        {selectedSeller && (
          <div className="space-y-6 text-[13px]">
            <div className="flex items-center justify-between">
              {renderStatus(selectedSeller.verificationStatus)}
              {selectedSeller.verificationStatus === "pending" && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleVerify(selectedSeller)}
                    className="h-8 px-3 rounded-[8px] bg-[#059669] hover:opacity-90 text-white text-[12px] font-medium"
                  >
                    Approve and verify
                  </button>
                  <button
                    type="button"
                    onClick={() => openRejectModal(selectedSeller)}
                    className="h-8 px-3 rounded-[8px] border border-[#dc2626]/20 text-[#dc2626] dark:text-[#e5484d] hover:bg-[#dc2626]/10 text-[12px] font-medium"
                  >
                    Reject
                  </button>
                </div>
              )}
            </div>

            {selectedSeller.verificationStatus === "pending" && (
              <div className="p-3.5 rounded-[10px] border border-[#d97706]/25 bg-[#d97706]/[0.06] flex items-center gap-2.5 text-[12px] text-[#171717] dark:text-[#ededed]">
                <AlertCircle
                  className="w-4 h-4 text-[#d97706] shrink-0"
                  strokeWidth={1.5}
                />
                <span>
                  Application pending verification. Review legal documents below
                  before approving or rejecting.
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-[10px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] space-y-2.5">
                <h3 className="text-[13px] font-medium text-[#171717] dark:text-[#ededed] flex items-center gap-2">
                  <FileCheck
                    className="w-4 h-4 text-[#059669] dark:text-[#10b981]"
                    strokeWidth={1.5}
                  />
                  <span>Legal and registration</span>
                </h3>
                <div className="grid grid-cols-2 gap-2.5 text-[12px]">
                  <div>
                    <span className="text-[#737373] dark:text-[#85858b] block">
                      Trade license
                    </span>
                    <span className="font-mono text-[#171717] dark:text-[#ededed]">
                      {selectedSeller.tradeLicenseNo}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#737373] dark:text-[#85858b] block">
                      Drug license
                    </span>
                    <span className="font-mono text-[#171717] dark:text-[#ededed]">
                      {selectedSeller.drugLicenseNo || "N/A"}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#737373] dark:text-[#85858b] block">
                      NID number
                    </span>
                    <span className="font-mono text-[#171717] dark:text-[#ededed]">
                      {selectedSeller.nidNo}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#737373] dark:text-[#85858b] block">
                      Applied on
                    </span>
                    <span className="font-mono text-[#171717] dark:text-[#ededed]">
                      {new Date(selectedSeller.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-[10px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] space-y-2.5">
                <h3 className="text-[13px] font-medium text-[#171717] dark:text-[#ededed] flex items-center gap-2">
                  <MapPin
                    className="w-4 h-4 text-[#059669] dark:text-[#10b981]"
                    strokeWidth={1.5}
                  />
                  <span>Store location and contact</span>
                </h3>
                <div className="text-[12px] space-y-1.5 text-[#525252] dark:text-[#a1a1a6]">
                  <p>
                    <span className="text-[#737373] dark:text-[#85858b]">
                      Phone:{" "}
                    </span>
                    <span className="font-mono text-[#171717] dark:text-[#ededed]">
                      {selectedSeller.phone}
                    </span>
                  </p>
                  <p>
                    <span className="text-[#737373] dark:text-[#85858b]">
                      Address:{" "}
                    </span>
                    <span>
                      {[
                        selectedSeller.storeAddress?.street,
                        selectedSeller.storeAddress?.city,
                        selectedSeller.storeAddress?.district,
                      ]
                        .filter(Boolean)
                        .join(", ") || "—"}
                    </span>
                  </p>
                </div>
              </div>
            </div>

            {historyLoading ? (
              <div className="py-12 flex justify-center">
                <Loader2
                  className="w-5 h-5 animate-spin text-[#059669] dark:text-[#10b981]"
                  strokeWidth={1.5}
                />
              </div>
            ) : historyData ? (
              <div className="space-y-6">
                <div>
                  <h3 className="text-[13px] font-medium text-[#171717] dark:text-[#ededed] mb-3 flex items-center gap-2">
                    <TrendingUp
                      className="w-4 h-4 text-[#059669] dark:text-[#10b981]"
                      strokeWidth={1.5}
                    />
                    <span>Performance and sales history</span>
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3 rounded-[10px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415]">
                      <p className="text-[11px] text-[#737373] dark:text-[#85858b]">
                        Listed products
                      </p>
                      <p className="font-mono text-[18px] tabular-nums font-medium text-[#171717] dark:text-[#ededed] mt-1">
                        {historyData.summary?.totalProductsListed || 0}
                      </p>
                    </div>
                    <div className="p-3 rounded-[10px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415]">
                      <p className="text-[11px] text-[#737373] dark:text-[#85858b]">
                        Orders handled
                      </p>
                      <p className="font-mono text-[18px] tabular-nums font-medium text-[#171717] dark:text-[#ededed] mt-1">
                        {historyData.summary?.totalOrdersCount || 0}
                      </p>
                    </div>
                    <div className="p-3 rounded-[10px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415]">
                      <p className="text-[11px] text-[#737373] dark:text-[#85858b]">
                        Total sales
                      </p>
                      <p className="font-mono text-[18px] tabular-nums font-medium text-[#059669] dark:text-[#10b981] mt-1">
                        ৳
                        {historyData.summary?.totalSalesRevenue?.toFixed(2) ||
                          "0.00"}
                      </p>
                    </div>
                    <div className="p-3 rounded-[10px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415]">
                      <p className="text-[11px] text-[#737373] dark:text-[#85858b]">
                        Items sold
                      </p>
                      <p className="font-mono text-[18px] tabular-nums font-medium text-[#171717] dark:text-[#ededed] mt-1">
                        {historyData.summary?.totalItemsSold || 0}
                      </p>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="text-[13px] font-medium text-[#171717] dark:text-[#ededed] mb-2 flex items-center gap-1.5">
                    <Package
                      className="w-4 h-4 text-[#737373] dark:text-[#85858b]"
                      strokeWidth={1.5}
                    />
                    <span>
                      Products in store ({historyData.products?.length || 0})
                    </span>
                  </h4>
                  {historyData.products?.length === 0 ? (
                    <p className="text-[12px] text-[#737373] dark:text-[#85858b] bg-[#fafafa] dark:bg-[#141415] p-3 rounded-[8px]">
                      No products listed yet by this seller.
                    </p>
                  ) : (
                    <div className="max-h-48 overflow-y-auto border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[10px]">
                      <table className="w-full text-left text-[12px]">
                        <thead className="bg-[#fafafa] dark:bg-[#141415] text-[#525252] dark:text-[#a1a1a6] border-b border-neutral-900/[0.08] dark:border-white/[0.08]">
                          <tr>
                            <th className="p-2.5 font-medium">Product</th>
                            <th className="p-2.5 font-medium">Category</th>
                            <th className="p-2.5 font-medium text-right">
                              Price
                            </th>
                            <th className="p-2.5 font-medium">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-900/[0.06] dark:divide-white/[0.06]">
                          {historyData.products?.map((p) => (
                            <tr key={p._id}>
                              <td className="p-2.5 font-medium text-[#171717] dark:text-[#ededed]">
                                {p.productName}
                              </td>
                              <td className="p-2.5 text-[#737373] dark:text-[#85858b]">
                                {p.category?.categoryName || "—"}
                              </td>
                              <td className="p-2.5 text-right font-mono tabular-nums text-[#171717] dark:text-[#ededed]">
                                ৳{p.productPrice}
                              </td>
                              <td className="p-2.5">
                                <StatusDot
                                  tone={p.isAvailable ? "success" : "danger"}
                                  label={
                                    p.isAvailable ? "In stock" : "Unavailable"
                                  }
                                />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div>
                  <h4 className="text-[13px] font-medium text-[#171717] dark:text-[#ededed] mb-2 flex items-center gap-1.5">
                    <ShoppingBag
                      className="w-4 h-4 text-[#737373] dark:text-[#85858b]"
                      strokeWidth={1.5}
                    />
                    <span>
                      Customer orders sourced from store (
                      {historyData.orders?.length || 0})
                    </span>
                  </h4>
                  {historyData.orders?.length === 0 ? (
                    <p className="text-[12px] text-[#737373] dark:text-[#85858b] bg-[#fafafa] dark:bg-[#141415] p-3 rounded-[8px]">
                      No customer orders recorded for this store yet.
                    </p>
                  ) : (
                    <div className="max-h-48 overflow-y-auto border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[10px]">
                      <table className="w-full text-left text-[12px]">
                        <thead className="bg-[#fafafa] dark:bg-[#141415] text-[#525252] dark:text-[#a1a1a6] border-b border-neutral-900/[0.08] dark:border-white/[0.08]">
                          <tr>
                            <th className="p-2.5 font-medium">Order ID</th>
                            <th className="p-2.5 font-medium">Customer</th>
                            <th className="p-2.5 font-medium">Items</th>
                            <th className="p-2.5 font-medium text-right">
                              Subtotal
                            </th>
                            <th className="p-2.5 font-medium">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-900/[0.06] dark:divide-white/[0.06]">
                          {historyData.orders?.map((ord) => (
                            <tr key={ord._id}>
                              <td className="p-2.5 font-mono text-[#171717] dark:text-[#ededed]">
                                {ord.orderId}
                              </td>
                              <td className="p-2.5 text-[#525252] dark:text-[#a1a1a6]">
                                {ord.customer?.username ||
                                  ord.customer?.name ||
                                  "Guest"}
                              </td>
                              <td className="p-2.5 font-mono text-[#737373] dark:text-[#85858b]">
                                {ord.retailerItems?.length || 0}
                              </td>
                              <td className="p-2.5 text-right font-mono tabular-nums text-[#059669] dark:text-[#10b981]">
                                ৳{ord.retailerOrderTotal?.toFixed(2)}
                              </td>
                              <td className="p-2.5 text-[#525252] dark:text-[#a1a1a6]">
                                {ord.orderStatus}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            ) : null}
          </div>
        )}
      </DrawerShell>
    </PageContainer>
  );
}
