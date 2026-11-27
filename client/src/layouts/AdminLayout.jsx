
import { useCallback, useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";

import {
  LayoutDashboard,
  Users,
  UserCog,
  Wallet,
  ArrowLeftRight,
  ChartNoAxesCombined,
  Settings,
  Bell,
  Search,
  Menu,
  X,
  LogOut,
  Landmark,
  ChevronDown,
  Building2,
  ClipboardList,
  Coins,
  Banknote,
  ShieldCheck,
  MessageSquare,
  Palette,
  KeyRound,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import api from "../services/api";

const navigation = [
  {
    title: "MAIN MENU",
    items: [
      { name: "Dashboard", path: "/admin", icon: LayoutDashboard },
      { name: "Customers", path: "/admin/customers", icon: Users },
      { name: "Branches", path: "/admin/branches", icon: Building2 },
      { name: "Employees", path: "/admin/employees", icon: UserCog },
      { name: "Accounts", path: "/admin/accounts", icon: Wallet },
      { name: "Account Applications", path: "/admin/account-applications", icon: ClipboardList },
    ],
  },
  {
    title: "BANKING",
    items: [
      { name: "Currencies", path: "/admin/currencies", icon: Coins },
      {
        name: "Transactions",
        path: "/admin/transactions",
        icon: ArrowLeftRight,
      },
      { name: "Cash Desk", path: "/admin/cash-desk", icon: Banknote },
      { name: "Approvals", path: "/admin/approvals", icon: ShieldCheck },
      { name: "Contact Enquiries", path: "/admin/enquiries", icon: MessageSquare },
      {
        name: "Reports",
        path: "/admin/reports",
        icon: ChartNoAxesCombined,
      },
      {
        name: "Audit Logs",
        path: "/admin/audit-logs",
        icon: ClipboardList,
      },
      {
        name: "Notifications",
        path: "/admin/notifications",
        icon: Bell,
      },
    ],
  },
  {
    title: "PREFERENCES",
    items: [
      { name: "Settings", path: "/admin/settings", icon: Settings },
      { name: "Branding", path: "/admin/branding", icon: Palette },
      { name: "Security", path: "/admin/security", icon: KeyRound },
    ],
  },
];

const AdminLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // Fetch unread notification count
  const fetchUnreadCount = useCallback(async () => {
    try {
      const response = await api.get("/notifications", {
        params: {
          page: 1,
          limit: 1,
          unread: true,
        },
      });

      const payload = response.data?.data;
      const meta = response.data?.meta || payload?.meta || {};

      setUnreadCount(Number(meta.unreadCount) || 0);
    } catch (error) {
      console.error(
        "Failed to load unread notification count:",
        error
      );
    }
  }, []);

  useEffect(() => {
    fetchUnreadCount();
  }, [fetchUnreadCount]);

  // Logout
  const handleLogout = async () => {
    try {
      await logout();
      navigate("/", { replace: true });
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const closeSidebar = () => setSidebarOpen(false);

  // User information
  const displayName =
    user?.fullName ||
    user?.name ||
    user?.email ||
    "Administrator";

  const avatarLetter = displayName.charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-slate-50">

      {/* Mobile Overlay */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={closeSidebar}
          className="fixed inset-0 z-40 cursor-default bg-slate-950/50 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-slate-950 text-white transition-transform duration-300 lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >

        {/* Logo */}
        <div className="flex h-20 shrink-0 items-center justify-between border-b border-white/10 px-6">
          <div className="flex items-center gap-3">
            <img src="/favicon.svg" alt="" className="h-11 w-11 shrink-0" />
            <div>
              <h1 className="text-base font-bold">Paramount</h1>
              <p className="text-xs font-semibold text-amber-400">Digital Bank</p>
              <p className="text-[10px] text-slate-400">Bank Administration</p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeSidebar}
            aria-label="Close sidebar"
            className="text-slate-400 hover:text-white lg:hidden"
          >
            <X size={22} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-7 overflow-y-auto px-4 py-7">
          {navigation.map((section) => (
            <div key={section.title}>

              <p className="mb-3 px-3 text-xs font-semibold tracking-widest text-slate-500">
                {section.title}
              </p>

              <div className="space-y-1">
                {section.items.map((item) => {
                  const Icon = item.icon;

                  return (
                    <NavLink
                      key={item.name}
                      to={item.path}
                      end={item.path === "/admin"}
                      onClick={closeSidebar}
                      className={({ isActive }) =>
                        `flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition ${
                          isActive
                            ? "bg-amber-500 text-white shadow-lg shadow-amber-950/30"
                            : "text-slate-400 hover:bg-white/5 hover:text-white"
                        }`
                      }
                    >
                      <Icon size={19} />
                      <span>{item.name}</span>
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Sidebar Footer */}
        <div className="shrink-0 border-t border-white/10 p-4">
          <div className="flex items-center gap-3 rounded-xl bg-white/5 p-3">

            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-500 font-bold">
              {avatarLetter}
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">
                {displayName}
              </p>

              <p className="text-xs text-slate-400">
                Admin Account
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Section */}
      <div className="min-h-screen lg:pl-64">

        {/* Top Navbar */}
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-7">

          {/* Left Section */}
          <div className="flex items-center gap-3">

            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu size={23} />
            </button>

            <div>
              <h2 className="text-lg font-bold text-slate-800">
                Admin Panel
              </h2>

              <p className="hidden text-xs text-slate-500 sm:block">
                Manage your banking operations
              </p>
            </div>
          </div>

          {/* Right Section */}
          <div className="flex items-center gap-3 sm:gap-5">

            {/* Search */}
            <div className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 md:flex">
              <Search size={17} className="text-slate-400" />

              <input
                type="search"
                placeholder="Search..."
                aria-label="Search"
                className="w-36 bg-transparent text-sm outline-none"
              />
            </div>

            {/* Notifications */}
            <button
              type="button"
              onClick={() => navigate("/admin/notifications")}
              aria-label={
                unreadCount > 0
                  ? `${unreadCount} unread notifications`
                  : "Notifications"
              }
              title="Open Notifications"
              className="relative rounded-lg p-2 text-slate-600 transition hover:bg-slate-100"
            >
              <Bell size={21} />

              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </button>

            {/* Profile */}
            <div className="hidden items-center gap-2 border-l border-slate-200 pl-4 sm:flex">

              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-100 font-bold text-amber-700">
                {avatarLetter}
              </div>

              <div className="hidden xl:block">
                <p className="text-sm font-semibold text-slate-800">
                  {displayName}
                </p>

                <p className="text-xs text-slate-500">
                  Administrator
                </p>
              </div>

              <ChevronDown size={16} className="text-slate-400" />
            </div>

            {/* Logout */}
            <button
              type="button"
              onClick={handleLogout}
              title="Logout"
              aria-label="Logout"
              className="rounded-lg p-2 text-slate-500 transition hover:bg-red-50 hover:text-red-600"
            >
              <LogOut size={20} />
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-4 sm:p-7">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;


