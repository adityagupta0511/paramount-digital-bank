
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

// Protected Route
import ProtectedRoute from "./ProtectedRoute";

// Public Layout and Pages
import PublicLayout from "../layouts/PublicLayout";
import Home from "../pages/public/Home";
import About from "../pages/public/About";
import Services from "../pages/public/Services";
import Loans from "../pages/public/Loans";
import Contact from "../pages/public/Contact";
import OpenAccount from "../pages/public/OpenAccount";
import Privacy from "../pages/public/Privacy";
import Terms from "../pages/public/Terms";

// Authentication Pages
import AdminLogin from "../pages/auth/AdminLogin";
import EmployeeLogin from "../pages/auth/EmployeeLogin";
import CustomerLogin from "../pages/auth/CustomerLogin";
import ForgotPassword from "../pages/auth/ForgotPassword";
import ResetPassword from "../pages/auth/ResetPassword";

// Shared pages (admin / employee / customer)
import Security from "../pages/shared/Security";
import Approvals from "../pages/shared/Approvals";
import CashDesk from "../pages/shared/CashDesk";
import Enquiries from "../pages/shared/Enquiries";
import AdminBranding from "../pages/admin/AdminBranding";

// Admin Layout and Pages
import AdminLayout from "../layouts/AdminLayout";
import AdminDashboard from "../pages/admin/AdminDashboard";
import Customers from "../pages/admin/Customers";
import Branches from "../pages/admin/Branches";
import Employees from "../pages/admin/Employees";
import AdminAccounts from "../pages/admin/AdminAccounts";
import AdminAccountApplications from "../pages/admin/AdminAccountApplications";
import AdminTransactions from "../pages/admin/AdminTransactions";
import AdminReports from "../pages/admin/AdminReports";
import AdminSettings from "../pages/admin/AdminSettings";
import AdminAuditLogs from "../pages/admin/AdminAuditLogs";
import AdminNotifications from "../pages/admin/AdminNotifications";
import Currency from "../pages/admin/Currency";

// Employee Layout and Pages
import EmployeeLayout from "../layouts/EmployeeLayout";
import EmployeeDashboard from "../pages/employee/EmployeeDashboard";
import EmployeeCustomers from "../pages/employee/EmployeeCustomers";
import EmployeeAccounts from "../pages/employee/EmployeeAccounts";
import EmployeeTransactions from "../pages/employee/EmployeeTransactions";

// Customer Layout and Pages
import CustomerLayout from "../layouts/CustomerLayout";
import CustomerDashboard from "../pages/customer/CustomerDashboard";
import MyAccounts from "../pages/customer/MyAccounts";
import AccountDetails from "../pages/customer/AccountDetails";
import CustomerTransactions from "../pages/customer/CustomerTransactions";
import CustomerTransfers from "../pages/customer/CustomerTransfers";
import CustomerBeneficiaries from "../pages/customer/CustomerBeneficiaries";
import CustomerProfile from "../pages/customer/CustomerProfile";
import CustomerNotifications from "../pages/customer/CustomerNotifications";

const AppRoutes = () => {
  return (
    <BrowserRouter>
      <Routes>

        {/* =========================================
            PUBLIC WEBSITE ROUTES
        ========================================= */}

        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/services" element={<Services />} />
          <Route path="/loans" element={<Loans />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/open-account" element={<OpenAccount />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />
        </Route>

        {/* =========================================
            AUTHENTICATION ROUTES
        ========================================= */}

        <Route
          path="/login"
          element={<Navigate to="/" replace />}
        />

        <Route
          path="/login/admin"
          element={<AdminLogin />}
        />

        <Route
          path="/login/employee"
          element={<EmployeeLogin />}
        />

        <Route
          path="/login/customer"
          element={<CustomerLogin />}
        />

        <Route
          path="/forgot-password"
          element={<ForgotPassword />}
        />

        <Route
          path="/reset-password"
          element={<ResetPassword />}
        />

        {/* =========================================
            PROTECTED ADMIN ROUTES
        ========================================= */}

        <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
          <Route path="/admin" element={<AdminLayout />}>

            <Route index element={<AdminDashboard />} />

            <Route path="customers" element={<Customers />} />

            <Route path="branches" element={<Branches />} />

            <Route path="employees" element={<Employees />} />

            <Route path="accounts" element={<AdminAccounts />} />

            <Route path="account-applications" element={<AdminAccountApplications />} />

            <Route path="transactions" element={<AdminTransactions />} />
            <Route path="currencies" element={<Currency />} />

            <Route path="reports" element={<AdminReports />} />

            <Route path="audit-logs" element={<AdminAuditLogs />} />

            <Route path="notifications" element={<AdminNotifications />} />

            <Route path="settings" element={<AdminSettings />} />

            <Route path="cash-desk" element={<CashDesk />} />

            <Route path="approvals" element={<Approvals />} />

            <Route path="enquiries" element={<Enquiries />} />

            <Route path="branding" element={<AdminBranding />} />

            <Route path="security" element={<Security />} />

          </Route>
        </Route>

        {/* =========================================
            PROTECTED EMPLOYEE ROUTES
        ========================================= */}

        <Route element={<ProtectedRoute allowedRoles={["employee"]} />}>
          <Route path="/employee" element={<EmployeeLayout />}>

            <Route index element={<EmployeeDashboard />} />

            <Route path="customers" element={<EmployeeCustomers />} />

            <Route path="accounts" element={<EmployeeAccounts />} />

            <Route path="transactions" element={<EmployeeTransactions />} />

            <Route path="cash-desk" element={<CashDesk />} />

            <Route path="approvals" element={<Approvals />} />

            <Route path="enquiries" element={<Enquiries />} />

            <Route path="security" element={<Security />} />

          </Route>
        </Route>

        {/* =========================================
            PROTECTED CUSTOMER ROUTES
        ========================================= */}

        <Route element={<ProtectedRoute allowedRoles={["customer"]} />}>
          <Route path="/customer" element={<CustomerLayout />}>

            <Route index element={<CustomerDashboard />} />

            <Route path="accounts" element={<MyAccounts />} />

            <Route path="accounts/:id" element={<AccountDetails />} />

            <Route path="transactions" element={<CustomerTransactions />} />

            <Route path="transfers" element={<CustomerTransfers />} />

            <Route path="beneficiaries" element={<CustomerBeneficiaries />} />

            <Route path="notifications" element={<CustomerNotifications />} />

            <Route path="profile" element={<CustomerProfile />} />

            <Route path="security" element={<Security />} />

          </Route>
        </Route>

        {/* =========================================
            FALLBACK ROUTE
        ========================================= */}

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />

      </Routes>
    </BrowserRouter>
  );
};

export default AppRoutes;

