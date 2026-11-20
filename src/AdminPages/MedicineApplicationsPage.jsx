// src/AdminPages/MedicineApplicationsPage.jsx
import React, { useState, useEffect, useCallback } from "react";
import {
  CheckCircle2,
  XCircle,
  Search,
  Eye,
  Store,
  Phone,
  RefreshCw,
  Pill,
} from "lucide-react";
import { adminApi } from "../api/adminApi";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import {
  PageContainer,
  PageHeader,
  StatusDot,
  ModalShell,
} from "../components/AdminUI.jsx";

export default function MedicineApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedApp, setSelectedApp] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fetchApplications = useCallback(async () => {
    setLoading(true);
    const timeoutId = setTimeout(() => setLoading(false), 5000);

    try {
      const res = await adminApi.getMedicineApplications({
        page,
        limit,
        status: statusFilter === "all" ? undefined : statusFilter,
        search: search.trim() || undefined,
      });

      if (res.data?.success) {
        setApplications(res.data.data || []);
        setTotalPages(res.data.pagination?.totalPages || 1);
        setTotalCount(res.data.pagination?.total || 0);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load medicine applications");
    } finally {
      clearTimeout(timeoutId);
      setLoading(false);
    }
  }, [page, limit, statusFilter, search]);

  useEffect(() => {
    fetchApplications();
  }, [page, statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchApplications();
  };

  const handleApprove = async (app) => {
    const result = await Swal.fire({
      title: "Approve Medicine Application",
      html: `Are you sure you want to approve medicine sales permission for <b>${app.storeName || "this store"}</b>?`,
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#059669",
      cancelButtonColor: "#525252",
      confirmButtonText: "Yes, Approve",
      cancelButtonText: "Cancel",
    });

    if (result.isConfirmed) {
      try {
        const res = await adminApi.approveMedicineApplication(app._id);
        if (res.data?.success) {
          toast.success(res.data.message || "Medicine application approved");
          fetchApplications();
          if (selectedApp?._id === app._id) setIsModalOpen(false);
        }
      } catch (err) {
        toast.error(err.response?.data?.message || "Failed to approve application");
      }
    }
  };

  const handleReject = async (app) => {
    const { value: reason } = await Swal.fire({
      title: "Reject Medicine Application",
      input: "textarea",
      inputLabel: "Rejection Reason",
      inputPlaceholder: "Specify missing drug license, unverified medicine items, etc...",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#525252",
      confirmButtonText: "Reject Application",
      cancelButtonText: "Cancel",
      inputValidator: (value) => {
        if (!value || !value.trim()) {
          return "Please enter a reason for rejecting this application";
        }
      },
    });

    if (reason) {
      try {
        const res = await adminApi.rejectMedicineApplication(app._id, reason.trim());
        if (res.data?.success) {
          toast.info("Medicine application rejected");
          fetchApplications();
          if (selectedApp?._id === app._id) setIsModalOpen(false);
        }
      } catch (err) {
        toast.error(err.response?.data?.message || "Failed to reject application");
      }
    }
  };

  const renderStatus = (status) => {
    switch (status) {
      case "approved":
        return <StatusDot tone="success" label="Approved" />;
      case "rejected":
        return <StatusDot tone="danger" label="Rejected" />;
      default:
        return <StatusDot tone="warning" label="Pending review" />;
    }
  };

  return (
    <PageContainer>
      <PageHeader
        title="Medicine applications"
        subtitle="Review and approve third-party store owners applying to supply and sell medicines."
        syncing={loading}
        actions={
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] text-[13px] text-[#525252] dark:text-[#a1a1a6]">
            <span>Total</span>
            <span className="font-mono tabular-nums font-medium text-[#171717] dark:text-[#ededed]">
              {totalCount}
            </span>
          </div>
        }
      />

      {/* Filter and Search Bar */}
      <div className="mb-4 bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[12px] p-3 flex flex-col md:flex-row gap-3 items-center justify-between">
        <form onSubmit={handleSearchSubmit} className="flex-1 w-full md:max-w-md relative">
          <Search
            className="w-4 h-4 text-[#737373] dark:text-[#85858b] absolute left-3 top-1/2 -translate-y-1/2"
            strokeWidth={1.5}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by store name or applicant phone..."
            className="w-full pl-9 pr-3 py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] text-[13px] text-[#171717] dark:text-[#ededed] placeholder-[#737373] focus:outline-none focus:ring-2 focus:ring-[#059669]/30"
          />
        </form>

        <div className="flex items-center gap-2 w-full md:w-auto justify-end">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[8px] px-3 py-2 text-[13px] bg-white dark:bg-[#19191b] text-[#171717] dark:text-[#ededed] focus:outline-none focus:ring-2 focus:ring-[#059669]/30"
          >
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>

          <button
            type="button"
            onClick={() => {
              setSearch("");
              setStatusFilter("all");
              setPage(1);
              fetchApplications();
            }}
            title="Refresh"
            className="p-2 border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[8px] bg-white dark:bg-[#19191b] text-[#525252] dark:text-[#a1a1a6] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors"
          >
            <RefreshCw className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* Applications Table */}
      <div className="bg-white dark:bg-[#19191b] border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[12px] overflow-hidden">
        {loading && applications.length === 0 ? (
          <div className="py-16 text-center text-[13px] text-[#737373] dark:text-[#85858b]">
            Loading applications...
          </div>
        ) : applications.length === 0 ? (
          <div className="py-16 flex flex-col items-center justify-center text-center">
            <Pill className="w-10 h-10 text-[#737373] dark:text-[#85858b] mb-3" strokeWidth={1.5} />
            <p className="text-[14px] font-medium text-[#171717] dark:text-[#ededed]">
              No medicine applications found
            </p>
            <p className="text-[13px] text-[#737373] dark:text-[#85858b] mt-1">
              Try adjusting your search or status filter.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead className="bg-[#f4f4f5] dark:bg-[#232325] border-b border-neutral-900/[0.08] dark:border-white/[0.08] text-[#525252] dark:text-[#a1a1a6]">
                <tr>
                  <th className="py-3 px-4 font-medium">Store name</th>
                  <th className="py-3 px-4 font-medium">Applicant and contact</th>
                  <th className="py-3 px-4 font-medium">Proposed medicines</th>
                  <th className="py-3 px-4 font-medium">Submitted</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-900/[0.08] dark:divide-white/[0.08]">
                {applications.map((app) => (
                  <tr
                    key={app._id}
                    className="hover:bg-[#fafafa] dark:hover:bg-[#232325]/60 transition-colors"
                  >
                    <td className="py-3.5 px-4 font-medium text-[#171717] dark:text-[#ededed]">
                      <div className="flex items-center gap-2">
                        <Store
                          className="w-4 h-4 text-[#737373] dark:text-[#85858b]"
                          strokeWidth={1.5}
                        />
                        <span>{app.storeName || "External Store"}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[#171717] dark:text-[#ededed]">
                        {app.applicantName || app.storeOwnerId?.username || "Store Owner"}
                      </div>
                      <div className="flex items-center gap-1 font-mono text-[12px] text-[#737373] dark:text-[#85858b] mt-0.5">
                        <Phone className="w-3.5 h-3.5" strokeWidth={1.5} />
                        <span>{app.contactPhone || app.storeOwnerId?.phone || "—"}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-[12px] text-[#525252] dark:text-[#a1a1a6]">
                      {app.proposedMedicines?.length ? (
                        <span className="font-mono tabular-nums">
                          {app.proposedMedicines.length} medicine items
                        </span>
                      ) : (
                        <span className="text-[#737373] dark:text-[#85858b]">
                          Catalog permission
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-[12px] text-[#737373] dark:text-[#85858b]">
                      {new Date(app.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-4">
                      {renderStatus(app.status)}
                      {app.rejectionReason && (
                        <p
                          className="text-[11px] text-[#dc2626] dark:text-[#e5484d] mt-1 max-w-[200px] truncate"
                          title={app.rejectionReason}
                        >
                          {app.rejectionReason}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedApp(app);
                            setIsModalOpen(true);
                          }}
                          className="p-1.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[#525252] dark:text-[#a1a1a6] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors"
                          title="View details"
                        >
                          <Eye className="w-4 h-4" strokeWidth={1.5} />
                        </button>

                        {app.status === "pending" && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleApprove(app)}
                              className="p-1.5 rounded-[8px] text-[#059669] dark:text-[#10b981] hover:bg-[#ecfdf5] dark:hover:bg-[#059669]/15 transition-colors"
                              title="Approve"
                            >
                              <CheckCircle2 className="w-4 h-4" strokeWidth={1.5} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleReject(app)}
                              className="p-1.5 rounded-[8px] text-[#dc2626] dark:text-[#e5484d] hover:bg-[#fef2f2] dark:hover:bg-[#2a1719] transition-colors"
                              title="Reject"
                            >
                              <XCircle className="w-4 h-4" strokeWidth={1.5} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="py-3 px-4 border-t border-neutral-900/[0.08] dark:border-white/[0.08] flex items-center justify-between text-[13px] text-[#525252] dark:text-[#a1a1a6]">
            <div className="font-mono tabular-nums">
              Page {page} of {totalPages}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[8px] disabled:opacity-40 hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[8px] disabled:opacity-40 hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Application Details Modal */}
      <ModalShell
        isOpen={isModalOpen && !!selectedApp}
        onClose={() => setIsModalOpen(false)}
        title={selectedApp?.storeName || "Medicine application"}
        maxWidth="max-w-2xl"
      >
        {selectedApp && (
          <div className="space-y-4 text-[13px]">
            <div className="flex items-center justify-between">
              <p className="text-[#525252] dark:text-[#a1a1a6]">
                Applicant:{" "}
                <span className="font-medium text-[#171717] dark:text-[#ededed]">
                  {selectedApp.applicantName || selectedApp.storeOwnerId?.username || "Store Owner"}
                </span>
              </p>
              {renderStatus(selectedApp.status)}
            </div>

            <div className="rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] p-4 space-y-2 text-[12px]">
              <p>
                <span className="text-[#737373] dark:text-[#85858b]">Phone: </span>
                <span className="font-mono text-[#171717] dark:text-[#ededed]">
                  {selectedApp.contactPhone || selectedApp.storeOwnerId?.phone || "—"}
                </span>
              </p>
              <p>
                <span className="text-[#737373] dark:text-[#85858b]">Drug license / cert: </span>
                <span className="font-mono text-[#171717] dark:text-[#ededed]">
                  {selectedApp.drugLicenseNo || "Submitted with Retailer profile"}
                </span>
              </p>
              {selectedApp.message && (
                <div className="pt-2 border-t border-neutral-900/[0.08] dark:border-white/[0.08]">
                  <span className="text-[#737373] dark:text-[#85858b] block mb-1">
                    Applicant note
                  </span>
                  <p className="text-[#171717] dark:text-[#ededed] bg-white dark:bg-[#19191b] p-2.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08]">
                    {selectedApp.message}
                  </p>
                </div>
              )}
            </div>

            {selectedApp.proposedMedicines?.length > 0 && (
              <div>
                <h3 className="text-[13px] font-medium text-[#171717] dark:text-[#ededed] mb-2">
                  Proposed medicine items
                </h3>
                <div className="border border-neutral-900/[0.08] dark:border-white/[0.08] rounded-[12px] overflow-hidden">
                  <table className="w-full text-left text-[12px]">
                    <thead className="bg-[#f4f4f5] dark:bg-[#232325] text-[#525252] dark:text-[#a1a1a6] border-b border-neutral-900/[0.08] dark:border-white/[0.08]">
                      <tr>
                        <th className="p-2.5 font-medium">Medicine name</th>
                        <th className="p-2.5 font-medium">Generic</th>
                        <th className="p-2.5 font-medium">Price</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-900/[0.08] dark:divide-white/[0.08]">
                      {selectedApp.proposedMedicines.map((m, idx) => (
                        <tr key={idx}>
                          <td className="p-2.5 font-medium text-[#171717] dark:text-[#ededed]">
                            {m.name}
                          </td>
                          <td className="p-2.5 text-[#525252] dark:text-[#a1a1a6]">
                            {m.generic || "—"}
                          </td>
                          <td className="p-2.5 font-mono tabular-nums font-medium text-[#059669] dark:text-[#10b981]">
                            ৳{m.price || "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-neutral-900/[0.08] dark:border-white/[0.08] flex items-center justify-between gap-3">
              {selectedApp.status === "pending" ? (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleApprove(selectedApp)}
                    className="px-4 py-2 rounded-[8px] bg-[#059669] hover:bg-[#047857] text-white text-[13px] font-medium transition-colors"
                  >
                    Approve application
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReject(selectedApp)}
                    className="px-4 py-2 rounded-[8px] bg-[#dc2626] hover:bg-[#b91c1c] text-white text-[13px] font-medium transition-colors"
                  >
                    Reject application
                  </button>
                </div>
              ) : (
                <div />
              )}

              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] text-[#171717] dark:text-[#ededed] text-[13px] font-medium hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </ModalShell>
    </PageContainer>
  );
}
