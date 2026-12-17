// src/routes/AppRoutes.jsx

import { Routes, Route, Navigate } from "react-router-dom";

// Pages
import LoginPage from "../AdminPages/LoginPage.jsx";
import ForgetPasswordPage from "../AdminPages/ForgetPasswordPage.jsx";
import ChangePasswordPage from "../AdminPages/ChangePasswordPage.jsx";
import DashboardPage from "../AdminPages/DashboardPage.jsx";
import UserListPage from "../AdminPages/UserListPage.jsx";
import AdminListPage from "../AdminPages/AdminListPage.jsx";
import UserDetailsPage from "../AdminPages/UserDetailsPage.jsx";
import UserOrderPage from "../AdminPages/UserOrderPage.jsx";
import UserPrescriptionPage from "../AdminPages/UserPrescriptionPage.jsx";
import ProductsListPage from "../AdminPages/ProductsPage.jsx";
import ProductDetails from "../AdminPages/ProductDetails.jsx";
import OrderListPage from "../AdminPages/OrderListPage.jsx";
import RegisterAdminInfo from "../AdminPages/RegisterAdminInfo.jsx";
import OrderDetailsPage from "../AdminPages/OrderDetailsPage.jsx";
import NotFoundPage from "../AdminPages/NotFoundPage.jsx";
import PrescriptionUploaded from "../AdminPages/PrescriptionUploaded.jsx";
import PrescriptionDetailsPage from "../AdminPages/PrescriptionDetailsPage.jsx";
import Catagories from "../AdminPages/Catagories.jsx";
import SubCategory from "../AdminPages/SubCategory.jsx";
import Messenger from "../AdminPages/Messenger.jsx";
import Carousel from "../AdminPages/Carousel.jsx";
import ContactPage from "../AdminPages/ContactPage";
import SupplierPage from "../AdminPages/SupplierPage.jsx";
import GenericPage from "../AdminPages/GenericPage.jsx";
import ProductFilter from "../AdminPages/ProductFilter.jsx";
import RetailersPage from "../AdminPages/RetailersPage.jsx";
import StoreProductsApprovalPage from "../AdminPages/StoreProductsApprovalPage.jsx";
import CouponsPage from "../AdminPages/CouponsPage.jsx";
import RequisitionsPage from "../AdminPages/RequisitionsPage.jsx";
// Context

import { useAuth } from "../hooks/useAuth.js";
import VerifyAdmin from "../AdminPages/VerifyAdmin.jsx";
import VerifyLoginOTP from "../AdminPages/VerifyLoginOTP.jsx";
import PassResetOTP from "./../AdminPages/PassResetOTP";
import OTPRouteGuard from "../components/OTPRouteGuard.jsx";

const PrivateRoute = ({ children, allowedRoles }) => {
  const { isAuthenticated, isVerified, admin } = useAuth();
  const token = localStorage.getItem("accessToken");
  if (!isAuthenticated || !token || !isVerified)
    return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(admin?.role))
    return <Navigate to="/dashboard" replace />;
  return children;
};

const AppRoutes = () => {
  const { isAuthenticated, isInitialized } = useAuth();
  const token = localStorage.getItem("accessToken");
  const isAuth = isAuthenticated && token;

  if (!isInitialized) {
    return null; // or a loading spinner if preferred
  }

  return (
    <Routes>
        <Route
          path="/"
          element={
            isAuth ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        {/* Public Routes */}

        <Route
          path="/login"
          element={
            isAuth ? <Navigate to="/dashboard" replace /> : <LoginPage />
          }
        />
        <Route path="/forget-password" element={<ForgetPasswordPage />} />
        <Route
          path="/change-password"
          element={
            <OTPRouteGuard type="reset">
              <ChangePasswordPage />
            </OTPRouteGuard>
          }
        />
        <Route path="/verify/:token" element={<VerifyAdmin />} />
        <Route
          path="/verifyotp"
          element={
            <OTPRouteGuard type="login">
              <VerifyLoginOTP />
            </OTPRouteGuard>
          }
        />
        <Route
          path="/registeradmininfo"
          element={
            isAuth ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <RegisterAdminInfo />
            )
          }
        />
        <Route
          path="/pass-reset"
          element={
            <OTPRouteGuard type="reset">
              <PassResetOTP />
            </OTPRouteGuard>
          }
        />

        {/* Protected Routes */}
        <Route
          path="/dashboard"
          element={
            <PrivateRoute>
              <DashboardPage />
            </PrivateRoute>
          }
        />
        <Route
          path="/users-list"
          element={
            <PrivateRoute>
              <UserListPage />
            </PrivateRoute>
          }
        />
        <Route
          path="/admins-list"
          element={
            <PrivateRoute allowedRoles={["super_admin"]}>
              <AdminListPage />
            </PrivateRoute>
          }
        />
        <Route
          path="/user/:userId"
          element={
            <PrivateRoute>
              <UserDetailsPage />
            </PrivateRoute>
          }
        />
        <Route
          path="/user/:userId/orders"
          element={
            <PrivateRoute>
              <UserOrderPage />
            </PrivateRoute>
          }
        />
        <Route
          path="/user/:userId/prescriptions"
          element={
            <PrivateRoute>
              <UserPrescriptionPage />
            </PrivateRoute>
          }
        />
        <Route
          path="/products-list"
          element={
            <PrivateRoute>
              <ProductsListPage />
            </PrivateRoute>
          }
        />
        <Route
          path="/product/:id"
          element={
            <PrivateRoute>
              <ProductDetails />
            </PrivateRoute>
          }
        />
        <Route
          path="/orders-list"
          element={
            <PrivateRoute>
              <OrderListPage />
            </PrivateRoute>
          }
        />
        <Route
          path="/order/:orderId"
          element={
            <PrivateRoute>
              <OrderDetailsPage />
            </PrivateRoute>
          }
        />
        <Route
          path="/prescription/:prescriptionId"
          element={
            <PrivateRoute>
              <PrescriptionDetailsPage />
            </PrivateRoute>
          }
        />
        <Route
          path="/carousel"
          element={
            <PrivateRoute>
              <Carousel />
            </PrivateRoute>
          }
        />
        <Route
          path="/prescription-uploaded"
          element={
            <PrivateRoute>
              <PrescriptionUploaded />
            </PrivateRoute>
          }
        />
        <Route
          path="/catagories"
          element={
            <PrivateRoute>
              <Catagories />
            </PrivateRoute>
          }
        />
        <Route
          path="/sub-category"
          element={
            <PrivateRoute>
              <SubCategory />
            </PrivateRoute>
          }
        />
        <Route
          path="/suppliers"
          element={
            <PrivateRoute>
              <SupplierPage />
            </PrivateRoute>
          }
        />
        <Route
          path="/generic"
          element={
            <PrivateRoute>
              <GenericPage />
            </PrivateRoute>
          }
        />
        <Route
          path="/product-filter"
          element={
            <PrivateRoute>
              <ProductFilter />
            </PrivateRoute>
          }
        />
        <Route
          path="/contact"
          element={
            <PrivateRoute>
              <ContactPage />
            </PrivateRoute>
          }
        />
        <Route
          path="/retailers"
          element={
            <PrivateRoute>
              <RetailersPage />
            </PrivateRoute>
          }
        />
        <Route
          path="/store-products"
          element={
            <PrivateRoute>
              <StoreProductsApprovalPage />
            </PrivateRoute>
          }
        />
        <Route
          path="/coupons"
          element={
            <PrivateRoute>
              <CouponsPage />
            </PrivateRoute>
          }
        />
        <Route
          path="/requisitions"
          element={
            <PrivateRoute>
              <RequisitionsPage />
            </PrivateRoute>
          }
        />
        <Route
          path="/messenger"
          element={
            <PrivateRoute>
              <Messenger />
            </PrivateRoute>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
  );
};

export default AppRoutes;
