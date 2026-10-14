import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { adminApi, API_URL } from '../api/adminApi';
import { toast } from 'react-toastify';
import Swal from 'sweetalert2';
import { motion } from 'framer-motion';
import { 
  ArrowLeft, FileText, Calendar, CheckCircle, XCircle, Clock,
  Eye, Download, Trash2
} from 'lucide-react';

const UserPrescriptionPage = () => {
  const { userId } = useParams();
  const navigate = useNavigate();
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        
        // Load user info
        try {
          const userRes = await adminApi.getUsers(1, 100);
          const users = userRes?.data?.data || [];
          const foundUser = users.find(u => u._id === userId);
          if (foundUser) {
            setUser(foundUser);
          }
        } catch (userErr) {
          console.error('Error loading user:', userErr);
        }

        // Load prescriptions
        const prescriptionsRes = await adminApi.getPrescriptionsByUserId(userId);
        setPrescriptions(prescriptionsRes?.data?.prescriptions || []);
      } catch (err) {
        console.error('Error loading prescriptions:', err?.response || err);
        toast.error('Failed to load prescriptions');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [userId]);

  const getStatusColor = (status) => {
    switch (status) {
      case 'Approved':
        return 'bg-emerald-100 text-emerald-700';
      case 'Rejected':
        return 'bg-red-100 text-red-700';
      default:
        return 'bg-amber-100 text-amber-700';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'Approved':
        return <CheckCircle className="w-4 h-4" />;
      case 'Rejected':
        return <XCircle className="w-4 h-4" />;
      default:
        return <Clock className="w-4 h-4" />;
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const handleViewPrescription = (prescription) => {
    if (prescription.prescriptionUrl) {
      const url = prescription.prescriptionUrl.startsWith('http') 
        ? prescription.prescriptionUrl 
        : `${API_URL}${prescription.prescriptionUrl}`;
      window.open(url, '_blank');
    }
  };

  const handleDeletePrescription = async (id) => {
    const result = await Swal.fire({
      title: 'Delete Prescription?',
      text: 'Are you sure you want to delete this prescription?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Yes, Delete',
      cancelButtonText: 'Cancel',
    });

    if (!result.isConfirmed) return;
    
    try {
      await adminApi.deletePrescription(id);
      setPrescriptions(prev => prev.filter(p => p._id !== id));
      toast.success('Prescription deleted successfully');
    } catch (err) {
      console.error('Error deleting prescription:', err);
      toast.error('Failed to delete prescription');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-gray-600 font-medium">Loading prescriptions...</p>
        </div>
      </div>
    );
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="max-w-5xl mx-auto mt-8 mb-12 px-4"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={() => navigate(`/user/${userId}`)}
          className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition font-medium"
        >
          <ArrowLeft className="w-4 h-4" /> Back to User Details
        </button>
      </div>

      {/* User Info */}
      {user && (
        <div className="bg-emerald-50 rounded-xl p-4 mb-6 border border-emerald-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-600 rounded-full flex items-center justify-center text-white font-bold">
              {user.username?.charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 className="font-semibold text-gray-800">{user.username}</h2>
              <p className="text-sm text-gray-600">{user.email}</p>
            </div>
          </div>
        </div>
      )}

      {/* Page Title */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">User Prescriptions</h1>
        <p className="text-gray-600">
          {prescriptions.length} prescription{prescriptions.length !== 1 ? 's' : ''} found
        </p>
      </div>

      {/* Prescriptions List */}
      {prescriptions.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-12 text-center">
          <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-700 mb-2">No Prescriptions Found</h3>
          <p className="text-gray-500">This user hasn't uploaded any prescriptions yet.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {prescriptions.map((prescription, index) => (
            <motion.div
              key={prescription._id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="bg-white rounded-xl shadow-md border border-gray-100 overflow-hidden hover:shadow-lg hover:border-emerald-200 transition-all cursor-pointer"
              onClick={() => navigate(`/prescription/${prescription._id}`)}
            >
              <div className="p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
                        <FileText className="w-5 h-5 text-emerald-600" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-800">
                          Prescription #{index + 1}
                        </h3>
                        <div className="flex items-center gap-2 text-sm text-gray-500">
                          <Calendar className="w-3 h-3" />
                          {formatDate(prescription.dateIssued || prescription.createdAt)}
                        </div>
                      </div>
                    </div>

                    {/* Notes */}
                    {prescription.notes && (
                      <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                        <p className="text-sm text-gray-600">
                          <span className="font-medium text-gray-700">Notes:</span> {prescription.notes}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Status */}
                  <div className="flex flex-col items-end gap-2">
                    <span className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(prescription.status)}`}>
                      {getStatusIcon(prescription.status)}
                      {prescription.status || 'Pending'}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="mt-4 pt-4 border-t border-gray-100 flex flex-wrap gap-2 justify-between items-center">
                  <div className="flex flex-wrap gap-2">
                    {prescription.prescriptionUrl && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleViewPrescription(prescription);
                        }}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-100 hover:bg-emerald-200 text-emerald-700 rounded-lg text-sm font-medium transition"
                      >
                        <Eye className="w-4 h-4" /> View
                      </button>
                    )}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeletePrescription(prescription._id);
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-red-100 hover:bg-red-200 text-red-700 rounded-lg text-sm font-medium transition"
                    >
                      <Trash2 className="w-4 h-4" /> Delete
                    </button>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/prescription/${prescription._id}`);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-medium transition"
                  >
                    <Eye className="w-4 h-4" /> Details
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </motion.section>
  );
};

export default UserPrescriptionPage;

