import { BrowserRouter } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import AdminNavbar from "./components/Navbar.jsx";
import AdminFooter from "./components/Footer.jsx";
import AdminAppRoutes from "./routes/AdminAppRoutes.jsx";

function App() {
  return (
    <BrowserRouter future={{
        v7_startTransition: true,
        v7_relativeSplatPath: true
      }}>
      <div className="flex flex-col min-h-screen bg-[#fafafa] text-[#171717] dark:bg-[#141415] dark:text-[#ededed]">
        <Toaster position="top-right" reverseOrder={false} />
        <ToastContainer position="top-right" autoClose={3000} theme="colored" />
        <AdminNavbar />
        <main className="flex-grow pt-16">
          <AdminAppRoutes />
        </main>
        <AdminFooter />
      </div>
    </BrowserRouter>
  );
}

export default App;
