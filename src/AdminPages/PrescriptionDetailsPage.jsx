import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  FileText,
  User,
  Mail,
  Phone,
  Calendar,
  Download,
  Eye,
  Loader2,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  AlertCircle,
  MessageCircle,
} from "lucide-react";
import { adminApi, API_URL } from "../api/adminApi";
import toast from "react-hot-toast";
import { PageContainer, PageHeader, StatusDot } from "../components/AdminUI";

const statusToneMap = {
  Pending: "warning",
  Approved: "success",
  Rejected: "danger",
};

const statusOptions = ["Pending", "Approved", "Rejected"];

function PrescriptionDetailsPage() {
  const { prescriptionId } = useParams();
  const navigate = useNavigate();
  const [prescription, setPrescription] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    const fetchPrescription = async () => {
      setLoading(true);
      const safetyTimer = setTimeout(() => setLoading(false), 5000);
      try {
        const response = await adminApi.getPrescriptionById(prescriptionId);
        if (response.data.success) {
          setPrescription(response.data.prescription);
        } else {
          toast.error("Prescription not found");
        }
      } catch (error) {
        console.error("Error fetching prescription:", error);
        toast.error("Failed to load prescription details");
      } finally {
        clearTimeout(safetyTimer);
        setLoading(false);
      }
    };
    fetchPrescription();
  }, [prescriptionId]);

  const handleStatusChange = async (newStatus) => {
    try {
      setUpdating(true);
      const response = await adminApi.updatePrescriptionStatus(prescriptionId, {
        status: newStatus,
      });

      if (response.data.success) {
        setPrescription((prev) =>
          prev ? { ...prev, status: newStatus } : prev
        );
        toast.success("Prescription status updated successfully");
      } else {
        toast.error(response.data.message || "Failed to update status");
      }
    } catch (error) {
      console.error("Error updating status:", error);
      toast.error(error.response?.data?.message || "Failed to update status");
    } finally {
      setUpdating(false);
    }
  };

  const handleViewPrescription = () => {
    if (prescription?.prescriptionUrl) {
      const url = prescription.prescriptionUrl.startsWith("http")
        ? prescription.prescriptionUrl
        : `${API_URL}${prescription.prescriptionUrl}`;
      window.open(url, "_blank", "noopener,noreferrer");
    }
  };

  const handleDownloadPrescription = () => {
    if (prescription?.prescriptionUrl) {
      const url = prescription.prescriptionUrl.startsWith("http")
        ? prescription.prescriptionUrl
        : `${API_URL}${prescription.prescriptionUrl}`;
      const link = document.createElement("a");
      link.href = url;
      link.download = `prescription-${prescription._id}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const userId = prescription?.userId;
  const notes = prescription?.notes;
  const status = prescription?.status || "Pending";
  const prescriptionUrl = prescription?.prescriptionUrl;
  const dateIssued = prescription?.dateIssued;

  return (
    <PageContainer>
      <div className="mb-4">
        <button
          type="button"
          onClick={() => navigate("/prescription-uploaded")}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] text-[13px] font-medium text-[#525252] dark:text-[#a1a1a6] hover:text-[#171717] dark:hover:text-[#ededed] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors duration-150"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
          <span>Back to prescriptions</span>
        </button>
      </div>

      <PageHeader
        title="Prescription details"
        subtitle={
          dateIssued
            ? `Uploaded ${new Date(dateIssued).toLocaleDateString("en-US", {
                year: "numeric",
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}`
            : "Review prescription document and patient details"
        }
        syncing={loading}
        actions={
          prescription && (
            <div className="flex items-center gap-3">
              <StatusDot
                tone={statusToneMap[status] || "warning"}
                label={status}
              />
              <div className="relative">
                <select
                  value={status}
                  onChange={(e) => handleStatusChange(e.target.value)}
                  disabled={updating}
                  className="appearance-none cursor-pointer pl-3 pr-8 py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] text-[13px] font-medium text-[#171717] dark:text-[#ededed] focus:outline-none focus:border-[#059669] disabled:opacity-50"
                >
                  {statusOptions.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                {updating ? (
                  <Loader2
                    className="w-3.5 h-3.5 animate-spin absolute right-2.5 top-1/2 -translate-y-1/2 text-[#059669]"
                    strokeWidth={1.5}
                  />
                ) : (
                  <ChevronDown
                    className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-[#737373]"
                    strokeWidth={1.5}
                  />
                )}
              </div>
            </div>
          )
        }
      />

      {loading && !prescription ? (
        <div className="rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-12 flex flex-col items-center justify-center gap-3 text-[#737373] dark:text-[#85858b]">
          <Loader2
            className="w-5 h-5 animate-spin text-[#059669] dark:text-[#10b981]"
            strokeWidth={1.5}
          />
          <p className="text-[13px]">Loading prescription details...</p>
        </div>
      ) : !prescription ? (
        <div className="rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-12 flex flex-col items-center justify-center gap-4">
          <FileText
            className="w-10 h-10 text-[#737373] dark:text-[#85858b]"
            strokeWidth={1.5}
          />
          <p className="text-[15px] font-medium text-[#171717] dark:text-[#ededed]">
            Prescription not found
          </p>
          <button
            type="button"
            onClick={() => navigate("/prescription-uploaded")}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#171717] dark:bg-[#ededed] text-white dark:text-[#141415] rounded-[8px] text-[13px] font-medium"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
            <span>Back to prescriptions</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Prescription File & Notes */}
          <div className="lg:col-span-2 space-y-6">
            <div className="rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-6">
              <h2 className="text-[15px] font-medium text-[#171717] dark:text-[#ededed] mb-4 flex items-center gap-2">
                <FileText
                  className="w-4 h-4 text-[#059669] dark:text-[#10b981]"
                  strokeWidth={1.5}
                />
                <span>Prescription file</span>
              </h2>
              {prescriptionUrl ? (
                <div className="rounded-[10px] p-8 text-center border border-dashed border-neutral-900/[0.15] dark:border-white/[0.15] bg-[#fafafa] dark:bg-[#141415]">
                  <FileText
                    className="w-10 h-10 text-[#059669] dark:text-[#10b981] mx-auto mb-3"
                    strokeWidth={1.5}
                  />
                  <p className="text-[13px] text-[#525252] dark:text-[#a1a1a6] mb-4">
                    Prescription document attached
                  </p>
                  <div className="flex gap-2 justify-center flex-wrap">
                    <button
                      type="button"
                      onClick={handleViewPrescription}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#059669] hover:bg-[#047857] text-white rounded-[8px] transition-colors duration-150 text-[13px] font-medium"
                    >
                      <Eye className="w-4 h-4" strokeWidth={1.5} />
                      <span>View</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadPrescription}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] text-[#171717] dark:text-[#ededed] transition-colors duration-150 text-[13px] font-medium"
                    >
                      <Download className="w-4 h-4" strokeWidth={1.5} />
                      <span>Download</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="rounded-[10px] p-6 text-center border border-[#dc2626]/30 bg-[#dc2626]/[0.05]">
                  <AlertCircle
                    className="w-8 h-8 text-[#dc2626] dark:text-[#e5484d] mx-auto mb-2"
                    strokeWidth={1.5}
                  />
                  <p className="text-[13px] text-[#dc2626] dark:text-[#e5484d] font-medium">
                    No prescription file attached
                  </p>
                </div>
              )}
            </div>

            {notes && (
              <div className="rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-6">
                <h2 className="text-[15px] font-medium text-[#171717] dark:text-[#ededed] mb-3 flex items-center gap-2">
                  <FileText
                    className="w-4 h-4 text-[#059669] dark:text-[#10b981]"
                    strokeWidth={1.5}
                  />
                  <span>Notes</span>
                </h2>
                <div className="p-4 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415]">
                  <p className="text-[13px] text-[#171717] dark:text-[#ededed] whitespace-pre-wrap leading-relaxed">
                    {notes}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Right: Patient Info Sidebar */}
          <div>
            <div className="rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-6">
              <h2 className="text-[15px] font-medium text-[#171717] dark:text-[#ededed] mb-4 flex items-center gap-2">
                <User
                  className="w-4 h-4 text-[#059669] dark:text-[#10b981]"
                  strokeWidth={1.5}
                />
                <span>Patient</span>
              </h2>

              <div className="space-y-3">
                <div
                  onClick={() => navigate(`/user/${userId?._id}`)}
                  className="flex items-center gap-3 p-3 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] cursor-pointer hover:border-[#059669]/40 transition-colors duration-150 group"
                >
                  <div className="w-9 h-9 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] flex items-center justify-center shrink-0">
                    <User
                      className="w-4 h-4 text-[#059669] dark:text-[#10b981]"
                      strokeWidth={1.5}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-medium text-[#171717] dark:text-[#ededed] truncate">
                      {userId?.name || userId?.username || "Unknown"}
                    </p>
                    <p className="text-[12px] text-[#737373] dark:text-[#85858b]">
                      View patient profile
                    </p>
                  </div>
                  <ChevronRight
                    className="w-4 h-4 text-[#737373] group-hover:text-[#059669] shrink-0"
                    strokeWidth={1.5}
                  />
                </div>

                <div className="flex items-start gap-3 p-3 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415]">
                  <Mail
                    className="w-4 h-4 text-[#737373] mt-0.5 shrink-0"
                    strokeWidth={1.5}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] text-[#737373] dark:text-[#85858b]">
                      Email
                    </p>
                    <p className="text-[13px] font-medium text-[#171717] dark:text-[#ededed] truncate mt-0.5">
                      {userId?.email || "—"}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415]">
                  <Phone
                    className="w-4 h-4 text-[#737373] mt-0.5 shrink-0"
                    strokeWidth={1.5}
                  />
                  <div>
                    <p className="text-[12px] text-[#737373] dark:text-[#85858b]">
                      Phone
                    </p>
                    <p className="font-mono tabular-nums text-[13px] font-medium text-[#171717] dark:text-[#ededed] mt-0.5">
                      {userId?.phone || "—"}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415]">
                  <Calendar
                    className="w-4 h-4 text-[#737373] mt-0.5 shrink-0"
                    strokeWidth={1.5}
                  />
                  <div>
                    <p className="text-[12px] text-[#737373] dark:text-[#85858b]">
                      Upload date
                    </p>
                    <p className="font-mono tabular-nums text-[13px] font-medium text-[#171717] dark:text-[#ededed] mt-0.5">
                      {dateIssued
                        ? new Date(dateIssued).toLocaleDateString("en-US", {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          })
                        : "—"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-5 space-y-2 pt-4 border-t border-neutral-900/[0.08] dark:border-white/[0.08]">
                {status === "Approved" && userId?._id && (
                  <button
                    type="button"
                    onClick={() =>
                      navigate("/messenger", {
                        state: {
                          chatUser: {
                            _id: userId._id,
                            username:
                              userId.username || userId.name || "Patient",
                            name: userId.name || userId.username || "Patient",
                            email: userId.email,
                            phone: userId.phone,
                          },
                        },
                      })
                    }
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#059669] hover:bg-[#047857] text-white rounded-[8px] transition-colors duration-150 font-medium text-[13px]"
                  >
                    <MessageCircle className="w-4 h-4" strokeWidth={1.5} />
                    <span>Live chat with patient</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => navigate(`/user/${userId?._id}`)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#171717] dark:bg-[#ededed] text-white dark:text-[#141415] hover:opacity-90 rounded-[8px] transition-opacity duration-150 font-medium text-[13px]"
                >
                  <ExternalLink className="w-4 h-4" strokeWidth={1.5} />
                  <span>User details</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    navigate(`/user/${userId?._id}/prescriptions`)
                  }
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] text-[#171717] dark:text-[#ededed] transition-colors duration-150 font-medium text-[13px]"
                >
                  <FileText className="w-4 h-4" strokeWidth={1.5} />
                  <span>User prescriptions</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </PageContainer>
  );
}

export default PrescriptionDetailsPage;
