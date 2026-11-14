import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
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
  CheckCircle,
  XCircle,
  Clock,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  AlertCircle,
  MessageCircle
} from 'lucide-react';
import { adminApi, API_URL } from '../api/adminApi';
import toast from 'react-hot-toast';

const statusConfig = {
  Pending: { className: 'bg-yellow-100 text-yellow-700', icon: Clock },
  Approved: { className: 'bg-green-100 text-green-700', icon: CheckCircle },
  Rejected: { className: 'bg-red-100 text-red-700', icon: XCircle },
};

const statusOptions = ['Pending', 'Approved', 'Rejected'];

function PrescriptionDetailsPage() {
  const { prescriptionId } = useParams();
  const navigate = useNavigate();
  const [prescription, setPrescription] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    const fetchPrescription = async () => {
      try {
        setLoading(true);
        const response = await adminApi.getPrescriptionById(prescriptionId);
        if (response.data.success) {
          setPrescription(response.data.prescription);
        } else {
          toast.error('Prescription not found');
        }
      } catch (error) {
        console.error('Error fetching prescription:', error);
        toast.error('Failed to load prescription details');
      } finally {
        setLoading(false);
      }
    };
    fetchPrescription();
  }, [prescriptionId]);

  const handleStatusChange = async (newStatus) => {
    try {
      setUpdating(true);
      const response = await adminApi.updatePrescriptionStatus(prescriptionId, { status: newStatus });

      if (response.data.success) {
        setPrescription({ ...prescription, status: newStatus });
        toast.success('Prescription status updated successfully');
      } else {
        toast.error(response.data.message || 'Failed to update status');
      }
    } catch (error) {
      console.error('Error updating status:', error);
      toast.error(error.response?.data?.message || 'Failed to update status');
    } finally {
      setUpdating(false);
    }
  };

  const handleViewPrescription = () => {
    if (prescription?.prescriptionUrl) {
      const url = prescription.prescriptionUrl.startsWith('http')
        ? prescription.prescriptionUrl
        : `${API_URL}${prescription.prescriptionUrl}`;
      window.open(url, '_blank');
    }
  };

  const handleDownloadPrescription = () => {
    if (prescription?.prescriptionUrl) {
      const url = prescription.prescriptionUrl.startsWith('http')
        ? prescription.prescriptionUrl
        : `${API_URL}${prescription.prescriptionUrl}`;
      const link = document.createElement('a');
      link.href = url;
      link.download = `prescription-${prescription._id}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-gray-600 font-medium">Loading prescription details...</p>
        </div>
      </div>
    );
  }

  if (!prescription) {
    return (
      <div className="flex flex-col justify-center items-center min-h-[400px] gap-4">
        <FileText className="w-16 h-16 text-gray-300" />
        <p className="text-xl text-gray-500">Prescription not found</p>
        <button
          onClick={() => navigate('/prescription-uploaded')}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Prescriptions
        </button>
      </div>
    );
  }

  const { userId, notes, status, prescriptionUrl, dateIssued } = prescription;
  const statusInfo = statusConfig[status] || statusConfig.Pending;
  const StatusIcon = statusInfo.icon;

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto">
      {/* Back Button */}
      <button
        onClick={() => navigate('/prescription-uploaded')}
        className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4 md:mb-6 px-3 md:px-4 py-2 bg-gray-100 rounded-lg hover:bg-gray-200 transition text-sm md:text-base"
      >
        <ArrowLeft className="h-4 w-4 md:h-5 md:w-5" />
        <span className="hidden sm:inline">Back to Prescriptions</span>
        <span className="sm:hidden">Back</span>
      </button>

      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-4 md:mb-6 rounded-xl md:rounded-2xl bg-gradient-to-r from-emerald-600 to-emerald-500 p-4 md:p-6 text-white shadow-lg"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-xl md:text-2xl sm:text-3xl font-semibold">Prescription Details</h1>
            <p className="mt-1 text-emerald-100 text-sm">
              {new Date(dateIssued).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}
            </p>
          </div>
          <div className="flex items-center gap-2 relative">
            <div className="relative inline-block w-full sm:w-auto">
              <select
                value={status}
                onChange={(e) => handleStatusChange(e.target.value)}
                disabled={updating}
                className={`appearance-none cursor-pointer px-3 py-2 pr-8 rounded-full text-sm font-medium outline-none transition
                  ${statusConfig[status]?.className || 'bg-gray-100 text-gray-700'}
                  ${updating ? 'opacity-50 cursor-not-allowed' : 'hover:shadow-lg'}`}
              >
                {statusOptions.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              {updating && (
                <div className="absolute inset-0 flex items-center justify-center rounded-full">
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                </div>
              )}
            </div>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
        {/* Prescription Details */}
        <div className="lg:col-span-2 space-y-4 md:space-y-6">
          {/* Prescription File */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white rounded-xl md:rounded-2xl shadow-md p-4 md:p-6"
          >
            <h2 className="text-lg md:text-xl font-semibold mb-3 md:mb-4 flex items-center gap-2">
              <FileText className="w-5 h-5 text-emerald-600" />
              Prescription File
            </h2>
            {prescriptionUrl ? (
              <div className="bg-gradient-to-br from-emerald-50 to-green-50 rounded-lg p-6 text-center border-2 border-dashed border-emerald-200">
                <FileText className="w-16 h-16 text-emerald-600 mx-auto mb-4" />
                <p className="text-sm text-gray-600 mb-4">Prescription document</p>
                <div className="flex gap-2 justify-center flex-wrap">
                  <button
                    onClick={handleViewPrescription}
                    className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition text-sm md:text-base"
                  >
                    <Eye className="w-4 h-4" /> View
                  </button>
                  <button
                    onClick={handleDownloadPrescription}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition text-sm md:text-base"
                  >
                    <Download className="w-4 h-4" /> Download
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-red-50 rounded-lg p-6 text-center border border-red-200">
                <AlertCircle className="w-10 h-10 text-red-400 mx-auto mb-2" />
                <p className="text-red-600 font-medium">No prescription file attached</p>
              </div>
            )}
          </motion.div>

          {/* Notes */}
          {notes && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-white rounded-xl md:rounded-2xl shadow-md p-4 md:p-6"
            >
              <h2 className="text-lg md:text-xl font-semibold mb-3 md:mb-4 flex items-center gap-2">
                <FileText className="w-5 h-5 text-emerald-600" />
                Notes
              </h2>
              <div className="p-3 md:p-4 bg-emerald-50 rounded-lg md:rounded-xl border border-emerald-200">
                <p className="text-gray-800 text-sm md:text-base whitespace-pre-wrap">{notes}</p>
              </div>
            </motion.div>
          )}
        </div>

        {/* User Details Sidebar */}
        <div className="space-y-4 md:space-y-6">
          {/* Customer Information */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white rounded-xl md:rounded-2xl shadow-md p-4 md:p-6"
          >
            <h2 className="text-lg md:text-xl font-semibold mb-3 md:mb-4 flex items-center gap-2">
              <User className="w-5 h-5 text-emerald-600" />
              Patient
            </h2>

            <div className="space-y-3">
              {/* User Link */}
              <div
                onClick={() => navigate(`/user/${userId?._id}`)}
                className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg cursor-pointer hover:bg-emerald-50 transition group"
              >
                <div className="w-8 h-8 md:w-10 md:h-10 bg-emerald-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <User className="w-4 h-4 md:w-5 md:h-5 text-emerald-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-800 text-sm md:text-base truncate">
                    {userId?.name || userId?.username || 'Unknown'}
                  </p>
                  <p className="text-xs md:text-sm text-gray-500 hidden sm:block">Click to view details</p>
                </div>
                <ChevronRight className="w-4 h-4 md:w-5 md:h-5 text-gray-400 group-hover:text-emerald-600 transition flex-shrink-0" />
              </div>

              <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                <Mail className="w-4 h-4 md:w-5 md:h-5 text-gray-400 mt-0.5 flex-shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs md:text-sm text-gray-500">Email</p>
                  <p className="font-medium text-gray-800 text-sm md:text-base truncate">{userId?.email || '-'}</p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                <Phone className="w-4 h-4 md:w-5 md:h-5 text-gray-400 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs md:text-sm text-gray-500">Phone</p>
                  <p className="font-medium text-gray-800 text-sm md:text-base">{userId?.phone || '-'}</p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                <Calendar className="w-4 h-4 md:w-5 md:h-5 text-gray-400 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs md:text-sm text-gray-500">Upload Date</p>
                  <p className="font-medium text-gray-800 text-sm md:text-base">
                    {new Date(dateIssued).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                <Clock className="w-4 h-4 md:w-5 md:h-5 text-gray-400 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs md:text-sm text-gray-500">Status</p>
                  <p className={`font-medium text-sm md:text-base inline-flex items-center gap-1 mt-1 px-2 py-1 rounded-full ${statusConfig[status]?.className || 'bg-gray-100 text-gray-700'}`}>
                    <StatusIcon className="w-3 h-3 md:w-4 md:h-4" />
                    {status}
                  </p>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-4 space-y-2 md:space-y-3">
              {status === 'Approved' && userId?._id && (
                <button
                  onClick={() =>
                    navigate('/messenger', {
                      state: {
                        chatUser: {
                          _id: userId._id,
                          username: userId.username || userId.name || 'Patient',
                          name: userId.name || userId.username || 'Patient',
                          email: userId.email,
                          phone: userId.phone,
                        },
                      },
                    })
                  }
                  className="w-full flex items-center justify-center gap-1.5 md:gap-2 px-3 md:px-4 py-2.5 md:py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-lg md:rounded-xl transition font-medium text-sm md:text-base shadow-sm"
                >
                  <MessageCircle className="w-4 h-4" />
                  Live Chat with Patient
                </button>
              )}

              {/* View User Details Button */}
              <button
                onClick={() => navigate(`/user/${userId?._id}`)}
                className="w-full flex items-center justify-center gap-1.5 md:gap-2 px-3 md:px-4 py-2.5 md:py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg md:rounded-xl transition font-medium text-sm md:text-base"
              >
                <ExternalLink className="w-3.5 h-3.5 md:w-4 md:h-4" />
                User Details
              </button>

              {/* View User Prescriptions Button */}
              <button
                onClick={() => navigate(`/user/${userId?._id}/prescriptions`)}
                className="w-full flex items-center justify-center gap-1.5 md:gap-2 px-3 md:px-4 py-2.5 md:py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg md:rounded-xl transition font-medium text-sm md:text-base"
              >
                <FileText className="w-3.5 h-3.5 md:w-4 md:h-4" />
                User Prescriptions
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

export default PrescriptionDetailsPage;
