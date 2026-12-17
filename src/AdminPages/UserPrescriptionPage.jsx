import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { adminApi } from "../api/adminApi";
import { openAuthenticatedFile } from "../utils/authenticatedFile";
import toast from "react-hot-toast";
import Swal from "sweetalert2";
import {
  ArrowLeft,
  FileText,
  Calendar,
  Eye,
  Trash2,
  Loader2,
} from "lucide-react";
import { PageContainer, PageHeader, StatusDot } from "../components/AdminUI";

const statusToneMap = {
  Approved: "success",
  Rejected: "danger",
  Pending: "warning",
};

const UserPrescriptionPage = () => {
  const { userId } = useParams();
  const navigate = useNavigate();
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      const safetyTimer = setTimeout(() => setLoading(false), 5000);
      try {
        const [usersRes, prescriptionsRes] = await Promise.allSettled([
          adminApi.getUsers(1, 100),
          adminApi.getPrescriptionsByUserId(userId),
        ]);

        if (usersRes.status === "fulfilled") {
          const users = usersRes.value?.data?.data || [];
          const foundUser = users.find((u) => u._id === userId);
          if (foundUser) {
            setUser(foundUser);
          }
        }

        if (prescriptionsRes.status === "fulfilled") {
          setPrescriptions(prescriptionsRes.value?.data?.prescriptions || []);
        } else {
          console.error(
            "Error loading prescriptions:",
            prescriptionsRes.reason
          );
          toast.error("Failed to load prescriptions");
        }
      } finally {
        clearTimeout(safetyTimer);
        setLoading(false);
      }
    };
    loadData();
  }, [userId]);

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const handleViewPrescription = async (prescription) => {
    if (!prescription.prescriptionUrl) return;
    try {
      await openAuthenticatedFile(prescription.prescriptionUrl);
    } catch {
      toast.error("Failed to open prescription file");
    }
  };

  const handleDeletePrescription = async (id) => {
    const result = await Swal.fire({
      title: "Delete prescription?",
      text: "Are you sure you want to delete this prescription?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#525252",
      confirmButtonText: "Yes, delete",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    try {
      await adminApi.deletePrescription(id);
      setPrescriptions((prev) => prev.filter((p) => p._id !== id));
      toast.success("Prescription deleted successfully");
    } catch (err) {
      console.error("Error deleting prescription:", err);
      toast.error("Failed to delete prescription");
    }
  };

  return (
    <PageContainer>
      <div className="mb-4">
        <button
          type="button"
          onClick={() => navigate(`/user/${userId}`)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] text-[13px] font-medium text-[#525252] dark:text-[#a1a1a6] hover:text-[#171717] dark:hover:text-[#ededed] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors duration-150"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
          <span>Back to user details</span>
        </button>
      </div>

      <PageHeader
        title="User prescriptions"
        subtitle={
          user
            ? `${user.username} (${user.email}) — ${
                prescriptions.length
              } prescription${prescriptions.length !== 1 ? "s" : ""}`
            : `${prescriptions.length} prescription${
                prescriptions.length !== 1 ? "s" : ""
              } found`
        }
        syncing={loading}
      />

      {user && (
        <div className="rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-4 mb-6 flex items-center gap-3">
          <div className="w-10 h-10 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] flex items-center justify-center text-[#059669] dark:text-[#10b981] font-medium text-[15px]">
            {user.username?.charAt(0).toUpperCase()}
          </div>
          <div>
            <h2 className="text-[14px] font-medium text-[#171717] dark:text-[#ededed]">
              {user.username}
            </h2>
            <p className="text-[12px] text-[#737373] dark:text-[#85858b]">
              {user.email}
            </p>
          </div>
        </div>
      )}

      {loading && prescriptions.length === 0 ? (
        <div className="rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-12 flex flex-col items-center justify-center gap-3 text-[#737373] dark:text-[#85858b]">
          <Loader2
            className="w-5 h-5 animate-spin text-[#059669] dark:text-[#10b981]"
            strokeWidth={1.5}
          />
          <p className="text-[13px]">Loading prescriptions...</p>
        </div>
      ) : prescriptions.length === 0 ? (
        <div className="rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-12 text-center">
          <FileText
            className="w-10 h-10 text-[#737373] dark:text-[#85858b] mx-auto mb-3"
            strokeWidth={1.5}
          />
          <h3 className="text-[15px] font-medium text-[#171717] dark:text-[#ededed] mb-1">
            No prescriptions found
          </h3>
          <p className="text-[13px] text-[#737373] dark:text-[#85858b]">
            This user has not uploaded any prescriptions yet.
          </p>
        </div>
      ) : (
        <div className="grid gap-3">
          {prescriptions.map((prescription, index) => (
            <div
              key={prescription._id}
              onClick={() => navigate(`/prescription/${prescription._id}`)}
              className="rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-5 hover:border-[#059669]/40 dark:hover:border-[#10b981]/40 transition-colors duration-150 cursor-pointer"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-9 h-9 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] flex items-center justify-center shrink-0">
                      <FileText
                        className="w-4 h-4 text-[#059669] dark:text-[#10b981]"
                        strokeWidth={1.5}
                      />
                    </div>
                    <div>
                      <h3 className="text-[14px] font-medium text-[#171717] dark:text-[#ededed]">
                        Prescription{" "}
                        <span className="font-mono tabular-nums text-[#737373] dark:text-[#85858b]">
                          #{index + 1}
                        </span>
                      </h3>
                      <div className="flex items-center gap-1.5 font-mono tabular-nums text-[12px] text-[#737373] dark:text-[#85858b] mt-0.5">
                        <Calendar className="w-3.5 h-3.5" strokeWidth={1.5} />
                        <span>
                          {formatDate(
                            prescription.dateIssued || prescription.createdAt
                          )}
                        </span>
                      </div>
                    </div>
                  </div>

                  {prescription.notes && (
                    <div className="mt-3 p-3 rounded-[8px] border border-neutral-900/[0.06] dark:border-white/[0.06] bg-[#fafafa] dark:bg-[#141415]">
                      <p className="text-[13px] text-[#525252] dark:text-[#a1a1a6]">
                        <span className="font-medium text-[#171717] dark:text-[#ededed]">
                          Notes:
                        </span>{" "}
                        {prescription.notes}
                      </p>
                    </div>
                  )}
                </div>

                <StatusDot
                  tone={statusToneMap[prescription.status] || "warning"}
                  label={prescription.status || "Pending"}
                />
              </div>

              <div className="mt-4 pt-3.5 border-t border-neutral-900/[0.08] dark:border-white/[0.08] flex flex-wrap gap-2 justify-between items-center">
                <div className="flex flex-wrap gap-2">
                  {prescription.prescriptionUrl && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleViewPrescription(prescription);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] text-[#171717] dark:text-[#ededed] text-[12px] font-medium transition-colors duration-150"
                    >
                      <Eye className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>View file</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeletePrescription(prescription._id);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-[#dc2626]/30 text-[#dc2626] dark:text-[#e5484d] hover:bg-[#dc2626]/10 text-[12px] font-medium transition-colors duration-150"
                  >
                    <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                    <span>Delete</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`/prescription/${prescription._id}`);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-[#171717] dark:bg-[#ededed] text-white dark:text-[#141415] hover:opacity-90 text-[12px] font-medium transition-opacity duration-150"
                >
                  <Eye className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>Details</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </PageContainer>
  );
};

export default UserPrescriptionPage;
