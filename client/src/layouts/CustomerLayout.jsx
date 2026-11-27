
import { useEffect, useState } from "react";
import {
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";

import {
  LayoutDashboard,
  Wallet,
  ArrowLeftRight,
  Users,
  UserRound,
  Bell,
  Menu,
  X,
  LogOut,
  Landmark,
  ChevronDown,
  KeyRound,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import api from "../services/api";

const navigation = [
  {
    title: "MAIN MENU",
    items: [
      {
        name: "Dashboard",
        path: "/customer",
        icon: LayoutDashboard,
      },
      {
        name: "My Accounts",
        path: "/customer/accounts",
        icon: Wallet,
      },
      {
        name: "Transactions",
        path: "/customer/transactions",
        icon: ArrowLeftRight,
      },
      {
        name: "Transfers",
        path: "/customer/transfers",
        icon: ArrowLeftRight,
      },
      {
        name: "Beneficiaries",
        path: "/customer/beneficiaries",
        icon: Users,
      },
    ],
  },
  {
    title: "ACCOUNT",
    items: [
      {
        name: "My Profile",
        path: "/customer/profile",
        icon: UserRound,
      },
      {
        name: "Notifications",
        path: "/customer/notifications",
        icon: Bell,
      },
      {
        name: "Security",
        path: "/customer/security",
        icon: KeyRound,
      },
    ],
  },
];

const CustomerLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const { user, logout } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  // Load unread notification count
  useEffect(() => {
    let isMounted = true;

    const loadUnreadCount = async () => {
      try {
        const response = await api.get(
          "/notifications?limit=1&page=1"
        );

        if (isMounted) {
          setUnreadCount(
            response.data?.meta?.unreadCount ?? 0
          );
        }
      } catch (error) {
        if (isMounted) {
          console.error(
            "Failed to load notification count:",
            error
          );
        }
      }
    };

    loadUnreadCount();

    return () => {
      isMounted = false;
    };
  }, [location.pathname]);

  // Logout
  const handleLogout = async () => {
    try {
      await logout();
      navigate("/", { replace: true });
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  // Customer display information
  const displayName =
    user?.fullName ||
    user?.name ||
    user?.email ||
    "Customer";

  const avatarLetter = displayName.charAt(0).toUpperCase();

  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Mobile Overlay */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={closeSidebar}
          className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-slate-950 text-white transition-transform duration-300 lg:translate-x-0 ${
          sidebarOpen
            ? "translate-x-0"
            : "-translate-x-full"
        }`}
      >
        {/* Logo */}
        <div className="flex h-20 shrink-0 items-center gap-3 border-b border-white/10 px-6">
          <img src="/favicon.svg" alt="" className="h-11 w-11 shrink-0" />

          <div>
            <h1 className="text-base font-bold">Paramount</h1>
            <p className="text-xs font-semibold text-amber-400">Digital Bank</p>
            <p className="text-[10px] text-slate-400">Customer Portal</p>
          </div>

          <button
            type="button"
            onClick={closeSidebar}
            aria-label="Close sidebar"
            className="ml-auto text-slate-400 hover:text-white lg:hidden"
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
                      end={item.path === "/customer"}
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

                      <span className="flex-1">
                        {item.name}
                      </span>

                      {item.name === "Notifications" &&
                        unreadCount > 0 && (
                          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                            {unreadCount > 99
                              ? "99+"
                              : unreadCount}
                          </span>
                        )}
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
                Customer Account
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Section */}
      <div className="min-h-screen lg:pl-64">
        {/* Header */}
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-7">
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
                Customer Portal
              </h2>

              <p className="hidden text-xs text-slate-500 sm:block">
                Welcome to Paramount Digital Banking
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-5">
            {/* Notifications */}
            <button
              type="button"
              onClick={() =>
                navigate("/customer/notifications")
              }
              aria-label={`Notifications, ${unreadCount} unread`}
              className="relative rounded-lg p-2 text-slate-600 transition hover:bg-slate-100"
            >
              <Bell size={21} />

              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white ring-2 ring-white">
                  {unreadCount > 99
                    ? "99+"
                    : unreadCount}
                </span>
              )}
            </button>

            {/* Profile */}
            <div className="flex items-center gap-2 border-l border-slate-200 pl-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-100 font-bold text-amber-700">
                {avatarLetter}
              </div>

              <div className="hidden sm:block">
                <p className="max-w-36 truncate text-sm font-semibold text-slate-800">
                  {displayName}
                </p>

                <p className="text-xs text-slate-500">
                  Customer
                </p>
              </div>

              <ChevronDown
                size={16}
                className="text-slate-400"
              />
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

export default CustomerLayout;

