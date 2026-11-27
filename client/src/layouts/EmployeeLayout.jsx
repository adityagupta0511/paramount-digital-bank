
import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Menu,
  X,
  LogOut,
  UserCircle,
  Building2,
  ChevronDown,
  Users,
  Wallet,
  ReceiptText,
  Banknote,
  ShieldCheck,
  MessageSquare,
  KeyRound,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const EmployeeLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/login/employee", { replace: true });
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const navigationItems = [
    {
      name: "Dashboard",
      path: "/employee",
      icon: LayoutDashboard,
    },
    {
      name: "Customers",
      path: "/employee/customers",
      icon: Users,
    },
    {
      name: "Accounts",
      path: "/employee/accounts",
      icon: Wallet,
    },
    {
      name: "Transactions",
      path: "/employee/transactions",
      icon: ReceiptText,
    },
    {
      name: "Cash Desk",
      path: "/employee/cash-desk",
      icon: Banknote,
      anyOf: ["process_deposits", "process_withdrawals"],
    },
    {
      name: "My Approval Requests",
      path: "/employee/approvals",
      icon: ShieldCheck,
    },
    {
      name: "Contact Enquiries",
      path: "/employee/enquiries",
      icon: MessageSquare,
      anyOf: ["manage_assigned_contact_enquiries"],
    },
    {
      name: "Security",
      path: "/employee/security",
      icon: KeyRound,
    },
  ].filter(
    (item) =>
      !item.anyOf ||
      item.anyOf.some((p) => (user?.permissions || []).includes(p)),
  );

  const employeeName = user?.fullName || user?.name || "Employee";

  const getInitials = (name) => {
    return name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase();
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col bg-slate-900 text-white transition-transform duration-300 lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Logo */}
        <div className="flex h-20 items-center justify-between border-b border-slate-700 px-6">
          <div className="flex items-center gap-3">
            <img src="/favicon.svg" alt="" className="h-11 w-11 shrink-0" />
            <div>
              <h1 className="text-base font-bold tracking-wide">Paramount</h1>
              <p className="text-xs font-semibold text-amber-400">Digital Bank</p>
              <p className="mt-0.5 text-[10px] text-slate-400">Employee Portal</p>
            </div>
          </div>

          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 lg:hidden"
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-2 px-4 py-6">
          <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Main Menu
          </p>

          {navigationItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition ${
                    isActive
                      ? "bg-amber-500 text-white shadow-lg shadow-amber-500/20"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`
                }
              >
                <Icon size={19} />
                {item.name}
              </NavLink>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className="border-t border-slate-700 p-4">
          <div className="flex items-center gap-3 rounded-lg bg-slate-800 p-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-500 text-sm font-bold text-white">
              {getInitials(employeeName)}
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{employeeName}</p>
              <p className="text-xs text-slate-400">Employee</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="min-h-screen lg:pl-[260px]">
        {/* Header */}
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-200 bg-white px-4 shadow-sm sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open sidebar"
            >
              <Menu size={22} />
            </button>

            <div>
              <h2 className="text-lg font-bold text-slate-800">
                Employee Portal
              </h2>
              <p className="hidden text-xs text-slate-500 sm:block">
                Manage your banking operations
              </p>
            </div>
          </div>

          {/* Profile Menu */}
          <div className="relative">
            <button
              onClick={() => setProfileMenuOpen((prev) => !prev)}
              className="flex items-center gap-3 rounded-lg p-2 transition hover:bg-slate-50"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 font-semibold text-amber-700">
                {getInitials(employeeName)}
              </div>

              <div className="hidden text-left sm:block">
                <p className="text-sm font-semibold text-slate-800">
                  {employeeName}
                </p>
                <p className="text-xs text-slate-500">
                  {user?.employeeCode || "Employee"}
                </p>
              </div>

              <ChevronDown size={16} className="text-slate-500" />
            </button>

            {profileMenuOpen && (
              <div className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white py-2 shadow-lg">
                <div className="border-b border-slate-100 px-4 py-3">
                  <p className="truncate text-sm font-semibold text-slate-800">
                    {employeeName}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {user?.email || ""}
                  </p>
                </div>

                <div className="px-2 py-2">
                  <div className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-600">
                    <UserCircle size={17} />
                    Employee Account
                  </div>

                  <div className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-600">
                    <Building2 size={17} />
                    {typeof user?.branch === "object"
                      ? user.branch?.name || "Branch"
                      : user?.branch || "Branch"}
                  </div>
                </div>

                <div className="border-t border-slate-100 px-2 pt-2">
                  <button
                    onClick={handleLogout}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50"
                  >
                    <LogOut size={17} />
                    Logout
                  </button>
                </div>
              </div>
            )}
          </div>
        </header>

        {/* Page Content */}
        <main className="p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default EmployeeLayout;

