import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  ChevronDown,
  ChevronRight,
  RefreshCcw,
  Loader2,
  User,
  Mail,
  MessageCircle,
  Eye,
  Trash2,
} from "lucide-react";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import { adminApi } from "../api/adminApi";
import {
  PageContainer,
  PageHeader,
  StatusDot,
  ModalShell,
} from "../components/AdminUI";

const statusToneMap = {
  pending: "warning",
  read: "info",
  replied: "success",
  closed: "neutral",
};

const statusOptions = ["pending", "read", "replied", "closed"];

const StatCard = ({ title, value, isActive, onClick, infoOnly }) => {
  const Tag = infoOnly ? "div" : "button";
  return (
    <Tag
      type={infoOnly ? undefined : "button"}
      onClick={infoOnly ? undefined : onClick}
      className={`w-full text-left bg-white dark:bg-[#19191b] border p-4 rounded-[12px] flex flex-col justify-between transition-colors duration-150 ${
        isActive
          ? "border-[#059669] dark:border-[#10b981]"
          : "border-neutral-900/[0.08] dark:border-white/[0.08]"
      } ${!infoOnly ? "hover:bg-[#fafafa] dark:hover:bg-[#232325] cursor-pointer" : ""}`}
    >
      <p className="text-[12px] text-[#737373] dark:text-[#85858b]">{title}</p>
      <h2 className="text-[22px] font-mono tabular-nums font-medium text-[#171717] dark:text-[#ededed] mt-1">
        {value}
      </h2>
    </Tag>
  );
};

function ContactPage() {
  const navigate = useNavigate();
  const [contacts, setContacts] = useState([]);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedContact, setSelectedContact] = useState(null);
  const [updatingStatusId, setUpdatingStatusId] = useState(null);

  const total = contacts.length;
  const pendingCount = contacts.filter((c) => c.status === "pending").length;
  const readCount = contacts.filter((c) => c.status === "read").length;
  const repliedCount = contacts.filter((c) => c.status === "replied").length;
  const closedCount = contacts.filter((c) => c.status === "closed").length;

  const stats = [
    { label: "All", value: total },
    { label: "Pending", value: pendingCount },
    { label: "Read", value: readCount },
    { label: "Replied", value: repliedCount },
    { label: "Closed", value: closedCount },
  ];

  const fetchContacts = useCallback(async () => {
    setLoading(true);
    const safetyTimer = setTimeout(() => setLoading(false), 5000);
    try {
      const response = await adminApi.getContacts(
        page,
        50,
        filterStatus === "All" ? "all" : filterStatus
      );

      if (response.data.success) {
        const payload = response.data.data || response.data;
        setContacts(payload.contacts || payload.results || []);
        setTotalPages(payload.pagination?.totalPages || 1);
      }
    } catch (error) {
      console.error("Error fetching contacts:", error);
      toast.error("Failed to load contacts");
    } finally {
      clearTimeout(safetyTimer);
      setLoading(false);
    }
  }, [page, filterStatus]);

  useEffect(() => {
    fetchContacts();
  }, [fetchContacts]);

  const handleRefresh = () => {
    fetchContacts();
    setSearch("");
    setFilterStatus("All");
  };

  const handleStatusChange = async (contactId, newStatus) => {
    try {
      setUpdatingStatusId(contactId);

      const response = await adminApi.updateContactStatus(contactId, newStatus);

      if (response.data.success) {
        const updatedContacts = contacts.map((contact) =>
          contact._id === contactId
            ? { ...contact, status: newStatus }
            : contact
        );
        setContacts(updatedContacts);

        if (selectedContact && selectedContact._id === contactId) {
          setSelectedContact({ ...selectedContact, status: newStatus });
        }

        toast.success("Status updated successfully");
      } else {
        toast.error(response.data.message || "Failed to update status");
      }
    } catch (error) {
      console.error("Error updating status:", error);
      const errorMessage =
        error.response?.data?.message ||
        error.message ||
        "Failed to update status";
      toast.error(errorMessage);
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const handleDelete = async (contactId) => {
    const result = await Swal.fire({
      title: "Delete message?",
      text: "Are you sure you want to delete this contact message?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#525252",
      confirmButtonText: "Yes, delete",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    try {
      setLoading(true);
      const response = await adminApi.deleteContact(contactId);

      if (response.data.success) {
        toast.success("Contact deleted successfully");
        fetchContacts();
      } else {
        toast.error(response.data.message || "Failed to delete contact");
      }
    } catch (error) {
      console.error("Error deleting contact:", error);
      toast.error("Failed to delete contact");
    } finally {
      setLoading(false);
    }
  };

  const filteredContacts = contacts.filter((contact) => {
    const matchesSearch =
      !search.trim() ||
      contact.name?.toLowerCase().includes(search.toLowerCase()) ||
      contact.email?.toLowerCase().includes(search.toLowerCase()) ||
      contact.subject?.toLowerCase().includes(search.toLowerCase()) ||
      contact.message?.toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      filterStatus === "All" ||
      contact.status?.toLowerCase() === filterStatus?.toLowerCase();

    return matchesSearch && matchesStatus;
  });

  return (
    <PageContainer>
      <PageHeader
        title="Contact messages"
        subtitle="Review and respond to customer inquiries and support requests"
        syncing={loading}
        actions={
          <button
            type="button"
            onClick={handleRefresh}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] text-[13px] font-medium text-[#171717] dark:text-[#ededed] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors duration-150"
          >
            <RefreshCcw
              className="w-4 h-4 text-[#525252] dark:text-[#a1a1a6]"
              strokeWidth={1.5}
            />
            <span>Refresh</span>
          </button>
        }
      />

      {/* Search */}
      <div className="mb-6">
        <form
          onSubmit={(e) => e.preventDefault()}
          className="relative w-full sm:max-w-sm"
        >
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#737373] dark:text-[#85858b]"
            strokeWidth={1.5}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, subject, or message..."
            className="w-full rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] pl-9 pr-14 py-2 text-[13px] text-[#171717] dark:text-[#ededed] placeholder:text-[#737373] dark:placeholder:text-[#85858b] focus:outline-none focus:border-[#059669] dark:focus:border-[#10b981]"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[12px] text-[#737373] dark:text-[#85858b] hover:text-[#171717] dark:hover:text-[#ededed]"
            >
              Clear
            </button>
          )}
        </form>
      </div>

      {/* Stats + Filters */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-3 mb-6">
        {stats.map(({ label, value }) => (
          <StatCard
            key={label}
            title={label}
            value={value}
            isActive={filterStatus === label}
            onClick={() => setFilterStatus(label)}
          />
        ))}
        <StatCard title="Page" value={page} infoOnly />
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block bg-white dark:bg-[#19191b] rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] overflow-hidden overflow-x-auto">
        <table className="w-full text-[13px] text-[#171717] dark:text-[#ededed]">
          <thead className="bg-[#f4f4f5] dark:bg-[#232325] text-[#525252] dark:text-[#a1a1a6] border-b border-neutral-900/[0.08] dark:border-white/[0.08]">
            <tr>
              <th className="px-4 py-3 text-left font-medium">#</th>
              <th className="px-4 py-3 text-left font-medium">Name</th>
              <th className="px-4 py-3 text-left font-medium hidden lg:table-cell">
                Email
              </th>
              <th className="px-4 py-3 text-left font-medium">Subject</th>
              <th className="px-4 py-3 text-left font-medium">Status</th>
              <th className="px-4 py-3 text-left font-medium">Date</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-neutral-900/[0.06] dark:divide-white/[0.06]">
            {loading && contacts.length === 0 ? (
              <tr>
                <td
                  colSpan="7"
                  className="px-4 py-12 text-center text-[#737373] dark:text-[#85858b]"
                >
                  <Loader2
                    className="w-5 h-5 animate-spin mx-auto mb-2 text-[#059669] dark:text-[#10b981]"
                    strokeWidth={1.5}
                  />
                  <span>Loading contact messages...</span>
                </td>
              </tr>
            ) : filteredContacts.length === 0 ? (
              <tr>
                <td colSpan="7" className="py-12 text-center">
                  <MessageCircle
                    className="w-10 h-10 text-[#737373] dark:text-[#85858b] mx-auto mb-3 opacity-60"
                    strokeWidth={1.5}
                  />
                  <p className="text-[14px] text-[#525252] dark:text-[#a1a1a6]">
                    No contact messages found
                  </p>
                </td>
              </tr>
            ) : (
              filteredContacts.map((contact, idx) => {
                const normalizedStatus = contact.status || "pending";

                return (
                  <tr
                    key={contact._id}
                    className="hover:bg-[#f4f4f5]/60 dark:hover:bg-[#232325]/60 transition-colors duration-150"
                  >
                    <td className="px-4 py-3 font-mono tabular-nums text-[#737373] dark:text-[#85858b]">
                      {(page - 1) * 50 + idx + 1}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-[6px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] flex items-center justify-center shrink-0">
                          <span className="text-[#059669] dark:text-[#10b981] font-medium text-[12px]">
                            {contact.name?.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <span className="font-medium truncate max-w-[140px]">
                          {contact.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 hidden lg:table-cell text-[#525252] dark:text-[#a1a1a6] truncate max-w-[200px]">
                      {contact.email}
                    </td>
                    <td className="px-4 py-3 text-[#525252] dark:text-[#a1a1a6] truncate max-w-[180px]">
                      {contact.subject || "No subject"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="relative inline-block">
                          {updatingStatusId === contact._id && (
                            <Loader2
                              className="absolute right-6 top-1/2 -translate-y-1/2 h-3.5 w-3.5 animate-spin text-[#059669] z-10 pointer-events-none"
                              strokeWidth={1.5}
                            />
                          )}
                          <select
                            value={normalizedStatus}
                            onChange={(e) =>
                              handleStatusChange(contact._id, e.target.value)
                            }
                            disabled={updatingStatusId === contact._id}
                            className="appearance-none cursor-pointer pl-2.5 pr-7 py-1 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] text-[12px] font-medium text-[#171717] dark:text-[#ededed] focus:outline-none focus:border-[#059669] disabled:opacity-60"
                          >
                            {statusOptions.map((status) => (
                              <option key={status} value={status}>
                                {status.charAt(0).toUpperCase() +
                                  status.slice(1)}
                              </option>
                            ))}
                          </select>
                          <ChevronDown
                            className="absolute right-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 pointer-events-none text-[#737373]"
                            strokeWidth={1.5}
                          />
                        </div>
                        <StatusDot
                          tone={statusToneMap[normalizedStatus] || "neutral"}
                          label={
                            normalizedStatus.charAt(0).toUpperCase() +
                            normalizedStatus.slice(1)
                          }
                        />
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-[12px] text-[#737373] dark:text-[#85858b]">
                      {new Date(contact.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                    </td>
                    <td
                      className="px-4 py-3 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedContact(contact)}
                          className="p-1.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[#525252] dark:text-[#a1a1a6] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors duration-150"
                          title="View details"
                        >
                          <Eye className="w-4 h-4" strokeWidth={1.5} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(contact._id)}
                          className="p-1.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[#dc2626] dark:text-[#e5484d] hover:bg-[#dc2626]/10 transition-colors duration-150"
                          title="Delete message"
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

      {/* Mobile Cards */}
      <div className="md:hidden space-y-3">
        {loading && contacts.length === 0 ? (
          <div className="rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-10 text-center text-[#737373]">
            <Loader2
              className="w-5 h-5 animate-spin mx-auto mb-2 text-[#059669]"
              strokeWidth={1.5}
            />
            <span className="text-[13px]">Loading messages...</span>
          </div>
        ) : filteredContacts.length === 0 ? (
          <div className="rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-10 text-center text-[#737373]">
            <MessageCircle
              className="w-8 h-8 mx-auto mb-2 opacity-60"
              strokeWidth={1.5}
            />
            <p className="text-[13px]">No contact messages found</p>
          </div>
        ) : (
          filteredContacts.map((contact) => {
            const normalizedStatus = contact.status || "pending";

            return (
              <div
                key={contact._id}
                className="bg-white dark:bg-[#19191b] rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] p-4"
              >
                <div className="flex justify-between items-start gap-2 mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] flex items-center justify-center">
                      <span className="text-[#059669] dark:text-[#10b981] font-medium text-[13px]">
                        {contact.name?.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <h3 className="text-[14px] font-medium text-[#171717] dark:text-[#ededed]">
                        {contact.name}
                      </h3>
                      <p className="text-[12px] text-[#737373] dark:text-[#85858b]">
                        {contact.email}
                      </p>
                    </div>
                  </div>
                  <StatusDot
                    tone={statusToneMap[normalizedStatus] || "neutral"}
                    label={
                      normalizedStatus.charAt(0).toUpperCase() +
                      normalizedStatus.slice(1)
                    }
                  />
                </div>

                <p className="text-[13px] text-[#525252] dark:text-[#a1a1a6] mb-3 line-clamp-2">
                  {contact.message}
                </p>

                <div className="flex items-center justify-between mb-3">
                  <p className="font-mono tabular-nums text-[12px] text-[#737373] dark:text-[#85858b]">
                    {new Date(contact.createdAt).toLocaleDateString()}
                  </p>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSelectedContact(contact)}
                      className="p-1.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[#525252] dark:text-[#a1a1a6]"
                    >
                      <Eye className="w-4 h-4" strokeWidth={1.5} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(contact._id)}
                      className="p-1.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] text-[#dc2626] dark:text-[#e5484d]"
                    >
                      <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                    </button>
                  </div>
                </div>

                <div className="relative">
                  {updatingStatusId === contact._id && (
                    <Loader2
                      className="absolute right-8 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-[#059669] z-10 pointer-events-none"
                      strokeWidth={1.5}
                    />
                  )}
                  <select
                    value={normalizedStatus}
                    onChange={(e) =>
                      handleStatusChange(contact._id, e.target.value)
                    }
                    disabled={updatingStatusId === contact._id}
                    className="w-full px-3 py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] text-[13px] font-medium text-[#171717] dark:text-[#ededed] focus:outline-none"
                  >
                    {statusOptions.map((status) => (
                      <option key={status} value={status}>
                        {status.charAt(0).toUpperCase() + status.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-6 flex justify-between items-center text-[13px] text-[#525252] dark:text-[#a1a1a6]">
          <p className="font-mono tabular-nums">
            Page {page} of {totalPages}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(p - 1, 1))}
              disabled={page === 1}
              className="px-3.5 py-1.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] text-[#171717] dark:text-[#ededed] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] disabled:opacity-40 transition-colors duration-150 font-medium"
            >
              Previous
            </button>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
              disabled={page === totalPages}
              className="px-3.5 py-1.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] text-[#171717] dark:text-[#ededed] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] disabled:opacity-40 transition-colors duration-150 font-medium"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Contact Detail Modal */}
      <ModalShell
        isOpen={!!selectedContact}
        onClose={() => setSelectedContact(null)}
        title="Contact details"
        maxWidth="max-w-xl"
      >
        {selectedContact && (
          <div className="space-y-4">
            <div
              onClick={() => {
                const userId =
                  selectedContact.userId?._id || selectedContact.userId;
                if (userId) {
                  navigate(`/user/${userId}`);
                }
              }}
              className="cursor-pointer group flex items-center gap-3 p-3.5 rounded-[10px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] hover:border-[#059669]/40 transition-colors duration-150"
            >
              <div className="w-10 h-10 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] flex items-center justify-center shrink-0">
                <User
                  className="w-4 h-4 text-[#059669] dark:text-[#10b981]"
                  strokeWidth={1.5}
                />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-[14px] font-medium text-[#171717] dark:text-[#ededed]">
                  {selectedContact.name}
                </h3>
                <div className="flex items-center gap-1.5 text-[12px] text-[#737373] dark:text-[#85858b]">
                  <Mail className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>{selectedContact.email}</span>
                </div>
                <p className="text-[12px] text-[#059669] dark:text-[#10b981] mt-1 font-medium inline-flex items-center gap-1">
                  <span>View user details</span>
                  <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415]">
                <p className="text-[12px] text-[#737373] dark:text-[#85858b] mb-1">
                  Subject
                </p>
                <p className="text-[13px] font-medium text-[#171717] dark:text-[#ededed]">
                  {selectedContact.subject || "No subject"}
                </p>
              </div>
              <div className="p-3.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415]">
                <p className="text-[12px] text-[#737373] dark:text-[#85858b] mb-1">
                  Status
                </p>
                <div className="relative inline-block">
                  <select
                    value={selectedContact.status || "pending"}
                    onChange={(e) =>
                      handleStatusChange(selectedContact._id, e.target.value)
                    }
                    disabled={updatingStatusId === selectedContact._id}
                    className="appearance-none cursor-pointer pl-3 pr-7 py-1 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] text-[12px] font-medium text-[#171717] dark:text-[#ededed] focus:outline-none disabled:opacity-60"
                  >
                    {statusOptions.map((status) => (
                      <option key={status} value={status}>
                        {status.charAt(0).toUpperCase() + status.slice(1)}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="absolute right-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 pointer-events-none text-[#737373]"
                    strokeWidth={1.5}
                  />
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415]">
              <p className="text-[12px] text-[#737373] dark:text-[#85858b] mb-1.5">
                Message
              </p>
              <p className="text-[13px] text-[#171717] dark:text-[#ededed] whitespace-pre-wrap leading-relaxed">
                {selectedContact.message}
              </p>
            </div>

            <div className="p-3.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415]">
              <p className="text-[12px] text-[#737373] dark:text-[#85858b] mb-1">
                Submitted on
              </p>
              <p className="font-mono tabular-nums text-[13px] font-medium text-[#171717] dark:text-[#ededed]">
                {new Date(selectedContact.createdAt).toLocaleString()}
              </p>
            </div>

            <div className="flex gap-2 pt-3 border-t border-neutral-900/[0.08] dark:border-white/[0.08]">
              <button
                type="button"
                onClick={() => {
                  handleDelete(selectedContact._id);
                  setSelectedContact(null);
                }}
                className="flex-1 py-2 rounded-[8px] border border-[#dc2626]/30 text-[#dc2626] dark:text-[#e5484d] hover:bg-[#dc2626]/10 transition-colors duration-150 font-medium text-[13px] inline-flex items-center justify-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                <span>Delete</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedContact(null)}
                className="flex-1 py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] text-[#171717] dark:text-[#ededed] transition-colors duration-150 font-medium text-[13px]"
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

export default ContactPage;
