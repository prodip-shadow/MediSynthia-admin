import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  CheckCircle,
  Clock,
  XCircle,
  ChevronDown,
  RefreshCcw,
  X,
  Loader2,
  User,
  Mail,
  MessageCircle,
  Eye,
  Trash2,
} from 'lucide-react';
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import { adminApi } from "../api/adminApi";

const statusConfig = {
  pending: { className: 'bg-yellow-100 text-yellow-700', icon: Clock },
  read: { className: 'bg-blue-100 text-blue-700', icon: Eye },
  replied: { className: 'bg-green-100 text-green-700', icon: CheckCircle },
  closed: { className: 'bg-gray-100 text-gray-700', icon: XCircle },
};

const statusOptions = ['pending', 'read', 'replied', 'closed'];

// StatCard Component
const StatCard = ({ title, value, isActive, onClick, colorClass }) => (
  <div
    onClick={onClick}
    className={`w-full p-4 rounded-xl shadow-sm flex flex-col items-center cursor-pointer transition-all duration-300 transform hover:scale-[1.02]
      ${isActive ? "ring-2 ring-emerald-500" : ""} ${colorClass}`}
  >
    <p className="text-sm font-medium opacity-80">{title}</p>
    <h2 className="text-2xl font-bold mt-1">{value}</h2>
  </div>
);

// Modal Component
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

function ContactPage() {
  const navigate = useNavigate();
  const [contacts, setContacts] = useState([]);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState("All");
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedContact, setSelectedContact] = useState(null);
  const [updatingStatusId, setUpdatingStatusId] = useState(null);

  const total = contacts.length;
  const pendingCount = contacts.filter(c => c.status === "pending").length;
  const readCount = contacts.filter(c => c.status === "read").length;
  const repliedCount = contacts.filter(c => c.status === "replied").length;
  const closedCount = contacts.filter(c => c.status === "closed").length;

  const stats = [
    { label: "All", value: total, colorClass: "bg-white text-gray-700 hover:bg-gray-50" },
    { label: "Pending", value: pendingCount, colorClass: "bg-yellow-50 text-yellow-700 hover:bg-yellow-100" },
    { label: "Read", value: readCount, colorClass: "bg-blue-50 text-blue-700 hover:bg-blue-100" },
    { label: "Replied", value: repliedCount, colorClass: "bg-green-50 text-green-700 hover:bg-green-100" },
    { label: "Closed", value: closedCount, colorClass: "bg-gray-50 text-gray-700 hover:bg-gray-100" }
  ];

  // Fetch contacts from API
  const fetchContacts = async () => {
    try {
      setLoading(true);
      const response = await adminApi.getContacts(page, 50, filterStatus === "All" ? "all" : filterStatus);

      if (response.data.success) {
        const payload = response.data.data || response.data;
        setContacts(payload.contacts || payload.results || []);
        setTotalPages(payload.pagination?.totalPages || 1);
      }
    } catch (error) {
      console.error("Error fetching contacts:", error);
      toast.error("Failed to load contacts");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContacts();
  }, [page, filterStatus]);

  const handleRefresh = () => {
    fetchContacts();
    setSearch('');
    setFilterStatus('All');
  };

  const handleStatusChange = async (contactId, newStatus) => {
    try {
      setUpdatingStatusId(contactId);

      // Pass status directly as a string (API wraps it in { status })
      const response = await adminApi.updateContactStatus(contactId, newStatus);

      if (response.data.success) {
        // Update local state for faster UI update
        const updatedContacts = contacts.map(contact =>
          contact._id === contactId
            ? { ...contact, status: newStatus }
            : contact
        );
        setContacts(updatedContacts);

        // Update selected contact if modal is open
        if (selectedContact && selectedContact._id === contactId) {
          setSelectedContact({ ...selectedContact, status: newStatus });
        }

        toast.success("Status updated successfully");
      } else {
        toast.error(response.data.message || "Failed to update status");
      }
    } catch (error) {
      console.error("Error updating status:", error);
      const errorMessage = error.response?.data?.message || error.message || "Failed to update status";
      toast.error(errorMessage);
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const handleDelete = async (contactId) => {
    const result = await Swal.fire({
      title: "Delete Message?",
      text: "Are you sure you want to delete this contact message?",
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

  // Combined filtering
  const filteredContacts = contacts.filter(contact => {
    const matchesSearch =
      !search.trim() ||
      contact.name?.toLowerCase().includes(search.toLowerCase()) ||
      contact.email?.toLowerCase().includes(search.toLowerCase()) ||
      contact.subject?.toLowerCase().includes(search.toLowerCase()) ||
      contact.message?.toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      filterStatus === "All" || contact.status?.toLowerCase() === filterStatus?.toLowerCase();

    return matchesSearch && matchesStatus;
  });

  return (
    <section className="mx-auto mt-6 px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6 rounded-2xl bg-gradient-to-r from-emerald-600 to-emerald-500 p-6 text-white shadow-lg"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex flex-col">
            <div className="flex items-center gap-3">
              <MessageCircle className="h-8 w-8" />
              <h1 className="text-2xl font-semibold">Contact Messages</h1>
            </div>
            <p className="text-white/80 text-sm mt-1">Manage customer contact messages</p>
          </div>

          {/* Search */}
          <form onSubmit={(e) => e.preventDefault()} className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search messages..."
              className="w-full rounded-lg bg-white/90 pl-9 pr-20 py-2 text-sm sm:text-base text-gray-800 focus:outline-none focus:ring-2 focus:ring-white"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-sm"
              >
                clear
              </button>
            )}
          </form>

          <button
            onClick={handleRefresh}
            className="flex items-center gap-2 bg-white/20 hover:bg-white/30 text-white px-3 py-2 rounded-lg transition"
          >
            <RefreshCcw size={16} /> <span className="text-sm">Refresh</span>
          </button>
        </div>
      </motion.div>

      {/* Stats + Filters */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-4 mb-6">
        {stats.map(({ label, value, colorClass }) => (
          <button
            key={label}
            onClick={() => setFilterStatus(label)}
            className={`rounded-xl transition transform hover:scale-[1.02] ${filterStatus === label ? "ring-2 ring-emerald-500" : ""}`}
          >
            <StatCard
              title={label}
              value={value}
              isActive={filterStatus === label}
              colorClass={colorClass}
            />
          </button>
        ))}
        <div className="bg-white rounded-xl p-4 shadow-sm flex flex-col items-center justify-center">
          <p className="text-sm text-gray-500">Page</p>
          <p className="text-2xl font-bold text-gray-800">{page}</p>
        </div>
      </div>

      {/* Desktop Table */}
      <div className="bg-white rounded-2xl shadow-lg overflow-hidden overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-600 border-b sticky top-0">
            <tr>
              <th className="px-2 sm:px-3 md:px-4 lg:px-6 py-3 md:py-4 text-left font-semibold text-xs sm:text-sm">#</th>
              <th className="px-2 sm:px-3 md:px-4 lg:px-6 py-3 md:py-4 text-left font-semibold text-xs sm:text-sm">Name</th>
              <th className="px-2 sm:px-3 md:px-4 lg:px-6 py-3 md:py-4 text-left font-semibold text-xs sm:text-sm hidden lg:table-cell">Email</th>
              <th className="px-2 sm:px-3 md:px-4 lg:px-6 py-3 md:py-4 text-left font-semibold text-xs sm:text-sm hidden md:table-cell">Subject</th>
              <th className="px-2 sm:px-3 md:px-4 lg:px-6 py-3 md:py-4 text-left font-semibold text-xs sm:text-sm">Status</th>
              <th className="px-2 sm:px-3 md:px-4 lg:px-6 py-3 md:py-4 text-left font-semibold text-xs sm:text-sm">Date</th>
              <th className="px-2 sm:px-3 md:px-4 lg:px-6 py-3 md:py-4 text-left font-semibold text-xs sm:text-sm">Actions</th>
            </tr>
          </thead>

          <tbody>
            {filteredContacts.map((contact, idx) => {
              const normalizedStatus = contact.status || 'pending';
              const statusClass = statusConfig[normalizedStatus]?.className || 'bg-gray-100 text-gray-700';

              return (
                <tr
                  key={contact._id}
                  className="border-t hover:bg-emerald-50 active:bg-emerald-100 transition"
                >
                  <td className="px-2 sm:px-3 md:px-4 lg:px-6 py-3 md:py-4 font-medium text-xs sm:text-sm">
                    {(page - 1) * 50 + idx + 1}
                  </td>
                  <td className="px-2 sm:px-3 md:px-4 lg:px-6 py-3 md:py-4">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center">
                        <span className="text-emerald-600 font-medium text-sm">
                          {contact.name?.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <span className="text-xs sm:text-sm font-medium truncate max-w-[100px]">{contact.name}</span>
                    </div>
                  </td>
                  <td className="px-2 sm:px-3 md:px-4 lg:px-6 py-3 md:py-4 text-xs sm:text-sm hidden lg:table-cell truncate">
                    <div className="flex items-center gap-1">
                      <Mail className="w-3 h-3 text-gray-400" />
                      {contact.email}
                    </div>
                  </td>
                  <td className="px-2 sm:px-3 md:px-4 lg:px-6 py-3 md:py-4 text-xs sm:text-sm hidden md:table-cell truncate max-w-[150px]">
                    {contact.subject || "No subject"}
                  </td>

                  {/* Status dropdown */}
                  <td className="px-2 sm:px-3 md:px-4 lg:px-6 py-3 md:py-4">
                    <div className="relative inline-block w-full max-w-[120px]">
                      {updatingStatusId === contact._id && (
                        <Loader2 className="absolute right-8 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-emerald-600 z-10 pointer-events-none" />
                      )}
                      <select
                        value={normalizedStatus}
                        onChange={(e) => handleStatusChange(contact._id, e.target.value)}
                        disabled={updatingStatusId === contact._id}
                        className={`appearance-none cursor-pointer px-2 sm:px-3 py-1.5 sm:py-2 pr-8 rounded-full text-xs sm:text-sm font-medium outline-none transition w-full disabled:opacity-60 ${statusClass}`}
                      >
                        {statusOptions.map((status) => (
                          <option key={status} value={status}>
                            {status.charAt(0).toUpperCase() + status.slice(1)}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 pointer-events-none text-gray-600" />
                    </div>
                  </td>

                  <td className="px-2 sm:px-3 md:px-4 lg:px-6 py-3 md:py-4 text-xs sm:text-sm">
                    {new Date(contact.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </td>

                  <td className="px-2 sm:px-3 md:px-4 lg:px-6 py-3 md:py-4" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setSelectedContact(contact)}
                        className="p-1.5 sm:p-2 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(contact._id)}
                        className="p-1.5 sm:p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {filteredContacts.length === 0 && !loading && (
          <div className="text-center py-12">
            <MessageCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 text-lg">No contact messages found</p>
          </div>
        )}
      </div>

      {/* Loading State */}
      {loading && (
        <div className="flex justify-center items-center py-16">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
        </div>
      )}

      {/* Mobile Cards */}
      {filteredContacts.length > 0 && !loading && (
        <div className="md:hidden space-y-4 mt-4">
          {filteredContacts.map((contact) => {
            const normalizedStatus = contact.status || 'pending';
            const statusClass = statusConfig[normalizedStatus]?.className || 'bg-gray-100 text-gray-700';

            return (
              <motion.div
                key={contact._id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-xl shadow p-4"
              >
                <div className="flex justify-between items-start gap-2 mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
                      <span className="text-emerald-600 font-semibold">
                        {contact.name?.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <h3 className="font-semibold">{contact.name}</h3>
                      <p className="text-sm text-gray-500">{contact.email}</p>
                    </div>
                  </div>
                  <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${statusClass}`}>
                    {normalizedStatus.charAt(0).toUpperCase() + normalizedStatus.slice(1)}
                  </span>
                </div>

                <p className="text-sm text-gray-600 mb-3 line-clamp-2">{contact.message}</p>

                <div className="flex items-center justify-between">
                  <p className="text-xs text-gray-500">
                    {new Date(contact.createdAt).toLocaleDateString()}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setSelectedContact(contact)}
                      className="p-2 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(contact._id)}
                      className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Status dropdown for mobile */}
                <div className="relative mt-3">
                  {updatingStatusId === contact._id && (
                    <Loader2 className="absolute right-8 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-emerald-600 z-10 pointer-events-none" />
                  )}
                  <select
                    value={normalizedStatus}
                    onChange={(e) => handleStatusChange(contact._id, e.target.value)}
                    disabled={updatingStatusId === contact._id}
                    className={`w-full px-3 py-2 rounded-lg text-sm font-medium outline-none cursor-pointer transition disabled:opacity-60 ${statusClass}`}
                  >
                    {statusOptions.map((status) => (
                      <option key={status} value={status}>
                        {status.charAt(0).toUpperCase() + status.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Contact Detail Modal */}
      <AnimatePresence>
        {selectedContact && (
          <Modal
            isOpen={!!selectedContact}
            onClose={() => setSelectedContact(null)}
            title="Contact Details"
            size="lg"
          >
            <div className="space-y-6">
            {/* User Info - Clickable to navigate to user details */}
              <div 
                onClick={() => {
                  // Get userId - handle both object and string formats
                  const userId = selectedContact.userId?._id || selectedContact.userId;
                  if (userId) {
                    navigate(`/user/${userId}`);
                  }
                }}
                className="cursor-pointer group"
              >
                <div className="flex items-center gap-4 bg-gray-50 group-hover:bg-emerald-50 p-3 rounded-xl transition-all duration-300 border border-transparent group-hover:border-emerald-200 group-hover:shadow-md transform group-hover:-translate-y-0.5">
                  <div className="w-14 h-14 rounded-full bg-emerald-100 flex items-center justify-center group-hover:bg-emerald-200 transition-colors duration-300">
                    <User className="w-7 h-7 text-emerald-600 group-hover:scale-110 transition-transform duration-300" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-800 group-hover:text-emerald-700 transition-colors duration-300">{selectedContact.name}</h3>
                    <div className="flex items-center gap-1 text-sm text-gray-500 group-hover:text-gray-600 transition-colors duration-300">
                      <Mail className="w-4 h-4" />
                      {selectedContact.email}
                    </div>
                    <p className="text-xs text-emerald-600 mt-1 group-hover:underline font-medium flex items-center gap-1">
                      Click to see user details
                      <svg className="w-3 h-3 group-hover:translate-x-1 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </p>
                  </div>
                </div>
              </div>
              {/* Subject & Status */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-gray-50 rounded-xl">
                  <p className="text-sm text-gray-500 mb-1">Subject</p>
                  <p className="font-medium">{selectedContact.subject || "No subject"}</p>
                </div>
                <div className="p-4 bg-gray-50 rounded-xl">
                  <p className="text-sm text-gray-500 mb-1">Status</p>
                  <div className="relative inline-block w-full max-w-[120px]">
                    <select
                      value={selectedContact.status || 'pending'}
                      onChange={(e) => handleStatusChange(selectedContact._id, e.target.value)}
                      disabled={updatingStatusId === selectedContact._id}
                      className={`appearance-none cursor-pointer px-3 py-1.5 pr-8 rounded-full text-sm font-medium outline-none transition disabled:opacity-60 ${statusConfig[selectedContact.status]?.className || 'bg-gray-100 text-gray-700'}`}
                    >
                      {statusOptions.map((status) => (
                        <option key={status} value={status}>
                          {status.charAt(0).toUpperCase() + status.slice(1)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Message */}
              <div className="p-4 bg-gray-50 rounded-xl">
                <p className="text-sm text-gray-500 mb-2">Message</p>
                <p className="text-gray-800 whitespace-pre-wrap">{selectedContact.message}</p>
              </div>

              {/* Date */}
              <div className="p-4 bg-gray-50 rounded-xl">
                <p className="text-sm text-gray-500 mb-1">Submitted On</p>
                <p className="font-medium">{new Date(selectedContact.createdAt).toLocaleString()}</p>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-4 border-t">
                <button
                  onClick={() => {
                    handleDelete(selectedContact._id);
                    setSelectedContact(null);
                  }}
                  className="flex-1 bg-red-100 text-red-700 py-2.5 rounded-xl hover:bg-red-200 transition font-medium flex items-center justify-center gap-2"
                >
                  <Trash2 className="w-5 h-5" />
                  Delete
                </button>
                <button
                  onClick={() => setSelectedContact(null)}
                  className="flex-1 bg-gray-200 text-gray-700 py-2.5 rounded-xl hover:bg-gray-300 transition font-medium"
                >
                  Close
                </button>
              </div>
            </div>
          </Modal>
        )}
      </AnimatePresence>

      {/* Pagination */}
      {totalPages > 1 && (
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
      )}
    </section>
  );
}

export default ContactPage;

