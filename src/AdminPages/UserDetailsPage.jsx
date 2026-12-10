import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { adminApi } from "../api/adminApi";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import {
  ArrowLeft,
  User,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Shield,
  ShieldOff,
  Package,
  RefreshCcw,
  ShoppingCart,
  FileText,
  Home,
  Loader2,
} from "lucide-react";
import CreateOrder from "../components/CreateOrder";
import { PageContainer, PageHeader, StatusDot } from "../components/AdminUI";

const UserDetailsPage = () => {
  const { userId } = useParams();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showCreateOrder, setShowCreateOrder] = useState(false);

  useEffect(() => {
    const loadUser = async () => {
      setLoading(true);
      const safetyTimer = setTimeout(() => setLoading(false), 5000);
      try {
        const res = await adminApi.getUserById(userId);
        if (res?.data?.success && res?.data?.data) {
          setUser(res.data.data);
        } else {
          toast.error("User not found");
        }
      } catch (err) {
        console.error("Failed to load user", err?.response || err);
        toast.error("Failed to load user details");
      } finally {
        clearTimeout(safetyTimer);
        setLoading(false);
      }
    };
    loadUser();
  }, [userId]);

  const handleOrderCreated = () => {
    toast.success("Order created successfully");
    setShowCreateOrder(false);
  };

  const handleCloseCreateOrder = () => {
    setShowCreateOrder(false);
  };

  const handleToggleBlock = async () => {
    if (!user) return;
    const action = user.isBlocked ? "unblock" : "block";
    const result = await Swal.fire({
      title: `${user.isBlocked ? "Unblock" : "Block"} user?`,
      text: `Are you sure you want to ${action} ${
        user.username || user.email || "this user"
      }?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: user.isBlocked ? "#059669" : "#dc2626",
      cancelButtonColor: "#525252",
      confirmButtonText: `Yes, ${action}`,
      cancelButtonText: "Cancel",
    });

    if (result.isConfirmed) {
      const apiCall = user.isBlocked
        ? adminApi.unblockUser(userId)
        : adminApi.blockUser(userId);
      apiCall
        .then(() => {
          toast.success(`User ${action}ed successfully`);
          setUser((prev) => ({ ...prev, isBlocked: !prev.isBlocked }));
        })
        .catch((err) => {
          toast.error(
            err?.response?.data?.message || `Failed to ${action} user`
          );
        });
    }
  };

  const address = user?.address;
  const deliveryAddress = user?.deliveryAddress;

  return (
    <PageContainer>
      <div className="mb-4">
        <button
          type="button"
          onClick={() => navigate("/users-list")}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] text-[13px] font-medium text-[#525252] dark:text-[#a1a1a6] hover:text-[#171717] dark:hover:text-[#ededed] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors duration-150"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
          <span>Back to users</span>
        </button>
      </div>

      <PageHeader
        title={user?.username || "User details"}
        subtitle={user?.email || "Customer profile, addresses, and account controls"}
        syncing={loading}
        actions={
          user && (
            <button
              type="button"
              onClick={handleToggleBlock}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] text-[13px] font-medium transition-colors duration-150 ${
                user.isBlocked
                  ? "bg-[#059669] hover:bg-[#047857] text-white"
                  : "border border-[#dc2626]/30 text-[#dc2626] dark:text-[#e5484d] hover:bg-[#dc2626]/10 bg-white dark:bg-[#19191b]"
              }`}
            >
              {user.isBlocked ? (
                <>
                  <Shield className="w-4 h-4" strokeWidth={1.5} />
                  <span>Unblock user</span>
                </>
              ) : (
                <>
                  <ShieldOff className="w-4 h-4" strokeWidth={1.5} />
                  <span>Block user</span>
                </>
              )}
            </button>
          )
        }
      />

      {loading && !user ? (
        <div className="rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-12 flex flex-col items-center justify-center gap-3 text-[#737373] dark:text-[#85858b]">
          <Loader2
            className="w-5 h-5 animate-spin text-[#059669] dark:text-[#10b981]"
            strokeWidth={1.5}
          />
          <p className="text-[13px]">Loading user details...</p>
        </div>
      ) : !user ? (
        <div className="rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-12 flex flex-col items-center justify-center gap-4">
          <User
            className="w-10 h-10 text-[#737373] dark:text-[#85858b]"
            strokeWidth={1.5}
          />
          <p className="text-[15px] font-medium text-[#171717] dark:text-[#ededed]">
            User not found
          </p>
          <button
            type="button"
            onClick={() => navigate("/users-list")}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#171717] dark:bg-[#ededed] text-white dark:text-[#141415] rounded-[8px] text-[13px] font-medium"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
            <span>Back to users</span>
          </button>
        </div>
      ) : (
        <div className="rounded-[12px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] overflow-hidden">
          {/* Top summary bar */}
          <div className="p-6 border-b border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-[10px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] flex items-center justify-center">
                <User
                  className="w-5 h-5 text-[#059669] dark:text-[#10b981]"
                  strokeWidth={1.5}
                />
              </div>
              <div>
                <h2 className="text-[18px] font-medium text-[#171717] dark:text-[#ededed]">
                  {user.username}
                </h2>
                <p className="text-[13px] text-[#525252] dark:text-[#a1a1a6] flex items-center gap-1.5 mt-0.5">
                  <Mail className="w-3.5 h-3.5 text-[#737373]" strokeWidth={1.5} />
                  <span>{user.email}</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <StatusDot
                tone={user.isVerified ? "success" : "warning"}
                label={user.isVerified ? "Verified" : "Unverified"}
              />
              <StatusDot
                tone={user.isBlocked ? "danger" : "success"}
                label={user.isBlocked ? "Blocked" : "Active"}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2">
            {/* Contact Information */}
            <div className="p-6 border-b lg:border-b-0 lg:border-r border-neutral-900/[0.08] dark:border-white/[0.08]">
              <h3 className="flex items-center gap-2 text-[14px] font-medium text-[#171717] dark:text-[#ededed] mb-4">
                <Phone
                  className="w-4 h-4 text-[#059669] dark:text-[#10b981]"
                  strokeWidth={1.5}
                />
                <span>Contact information</span>
              </h3>

              <div className="space-y-3">
                <div className="flex items-start gap-3 p-3.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415]">
                  <Mail
                    className="w-4 h-4 text-[#737373] dark:text-[#85858b] mt-0.5 shrink-0"
                    strokeWidth={1.5}
                  />
                  <div>
                    <p className="text-[12px] text-[#737373] dark:text-[#85858b]">
                      Email
                    </p>
                    <p className="text-[13px] font-medium text-[#171717] dark:text-[#ededed] mt-0.5">
                      {user.email}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415]">
                  <Phone
                    className="w-4 h-4 text-[#737373] dark:text-[#85858b] mt-0.5 shrink-0"
                    strokeWidth={1.5}
                  />
                  <div>
                    <p className="text-[12px] text-[#737373] dark:text-[#85858b]">
                      Phone
                    </p>
                    <p className="font-mono tabular-nums text-[13px] font-medium text-[#171717] dark:text-[#ededed] mt-0.5">
                      {user.phone || "—"}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415]">
                  <Calendar
                    className="w-4 h-4 text-[#737373] dark:text-[#85858b] mt-0.5 shrink-0"
                    strokeWidth={1.5}
                  />
                  <div>
                    <p className="text-[12px] text-[#737373] dark:text-[#85858b]">
                      Registered on
                    </p>
                    <p className="font-mono tabular-nums text-[13px] font-medium text-[#171717] dark:text-[#ededed] mt-0.5">
                      {new Date(user.createdAt).toLocaleDateString("en-GB", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-3.5 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415]">
                  <RefreshCcw
                    className="w-4 h-4 text-[#737373] dark:text-[#85858b] mt-0.5 shrink-0"
                    strokeWidth={1.5}
                  />
                  <div>
                    <p className="text-[12px] text-[#737373] dark:text-[#85858b]">
                      Last updated
                    </p>
                    <p className="font-mono tabular-nums text-[13px] font-medium text-[#171717] dark:text-[#ededed] mt-0.5">
                      {new Date(user.updatedAt || user.createdAt).toLocaleDateString(
                        "en-GB",
                        {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        }
                      )}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Address Information */}
            <div className="p-6">
              <h3 className="flex items-center gap-2 text-[14px] font-medium text-[#171717] dark:text-[#ededed] mb-4">
                <Home
                  className="w-4 h-4 text-[#059669] dark:text-[#10b981]"
                  strokeWidth={1.5}
                />
                <span>Address information</span>
              </h3>

              <div className="space-y-4">
                <div className="p-4 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415]">
                  <h4 className="flex items-center gap-2 text-[13px] font-medium text-[#171717] dark:text-[#ededed] mb-2">
                    <MapPin
                      className="w-4 h-4 text-[#059669] dark:text-[#10b981]"
                      strokeWidth={1.5}
                    />
                    <span>Home address</span>
                  </h4>
                  {address?.city || address?.street ? (
                    <div className="text-[13px] text-[#525252] dark:text-[#a1a1a6] space-y-1">
                      {address.street && <p>{address.street}</p>}
                      <p>
                        {address.city ? `${address.city}, ` : ""}
                        {address.state} {address.postalCode}
                      </p>
                      <p>{address.country}</p>
                    </div>
                  ) : (
                    <p className="text-[13px] text-[#737373] dark:text-[#85858b]">
                      No home address provided
                    </p>
                  )}
                </div>

                <div className="p-4 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-[#fafafa] dark:bg-[#141415]">
                  <h4 className="flex items-center gap-2 text-[13px] font-medium text-[#171717] dark:text-[#ededed] mb-2">
                    <ShoppingCart
                      className="w-4 h-4 text-[#059669] dark:text-[#10b981]"
                      strokeWidth={1.5}
                    />
                    <span>Delivery address</span>
                  </h4>
                  {deliveryAddress?.city || deliveryAddress?.street ? (
                    <div className="text-[13px] text-[#525252] dark:text-[#a1a1a6] space-y-1">
                      {deliveryAddress.street && <p>{deliveryAddress.street}</p>}
                      <p>
                        {deliveryAddress.city ? `${deliveryAddress.city}, ` : ""}
                        {deliveryAddress.state} {deliveryAddress.postalCode}
                      </p>
                      <p>{deliveryAddress.country}</p>
                    </div>
                  ) : (
                    <p className="text-[13px] text-[#737373] dark:text-[#85858b]">
                      Using primary address for delivery
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Quick Actions Footer */}
          <div className="bg-[#fafafa] dark:bg-[#141415] px-6 py-4 border-t border-neutral-900/[0.08] dark:border-white/[0.08]">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => navigate(`/user/${userId}/orders`)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#171717] dark:bg-[#ededed] text-white dark:text-[#141415] hover:opacity-90 rounded-[8px] transition-opacity duration-150 text-[13px] font-medium"
              >
                <Package className="w-4 h-4" strokeWidth={1.5} />
                <span>View orders</span>
              </button>
              <button
                type="button"
                onClick={() => navigate(`/user/${userId}/prescriptions`)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-[8px] border border-neutral-900/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] hover:bg-[#f4f4f5] dark:hover:bg-[#232325] text-[#171717] dark:text-[#ededed] transition-colors duration-150 text-[13px] font-medium"
              >
                <FileText className="w-4 h-4" strokeWidth={1.5} />
                <span>View prescriptions</span>
              </button>
              <button
                type="button"
                onClick={() => setShowCreateOrder(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#059669] hover:bg-[#047857] text-white rounded-[8px] transition-colors duration-150 text-[13px] font-medium"
              >
                <ShoppingCart className="w-4 h-4" strokeWidth={1.5} />
                <span>Create order</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <CreateOrder
        isOpen={showCreateOrder}
        onClose={handleCloseCreateOrder}
        user={user}
        onOrderCreated={handleOrderCreated}
      />
    </PageContainer>
  );
};

export default UserDetailsPage;
