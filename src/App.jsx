import { BrowserRouter, useLocation } from "react-router-dom";
import { Toaster } from "react-hot-toast";

import AdminNavbar from "./components/Navbar.jsx";
import AdminFooter from "./components/Footer.jsx";
import AdminAppRoutes from "./routes/AdminAppRoutes.jsx";
import ErrorBoundary from "./AdminPages/ErrorBoundary.jsx";
import { useAuth } from "./hooks/useAuth.js";

function AppShell() {
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  return (
    <ErrorBoundary resetKey={location.pathname}>
      <div className="flex flex-col min-h-screen bg-[#fafafa] text-[#171717] dark:bg-[#141415] dark:text-[#ededed]">
        <Toaster position="top-right" reverseOrder={false} />
        {isAuthenticated && <AdminNavbar />}
        <main className={`flex-grow ${isAuthenticated ? "pt-16" : ""}`}>
          <AdminAppRoutes />
        </main>
        {isAuthenticated && <AdminFooter />}
      </div>
    </ErrorBoundary>
  );
}

function App() {
  return (
    <BrowserRouter
      future={{
        v7_startTransition: true,
        v7_relativeSplatPath: true,
      }}
    >
      <AppShell />
    </BrowserRouter>
  );
}

export default App;
