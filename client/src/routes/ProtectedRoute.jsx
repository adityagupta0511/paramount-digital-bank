
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const ProtectedRoute = ({ allowedRoles }) => {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-amber-600 border-t-transparent" />
          <p className="mt-4 text-sm text-slate-600">
            Checking authentication...
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (!allowedRoles.includes(user?.role)) {
    const roleRoutes = {
      admin: "/admin",
      employee: "/employee",
      customer: "/customer",
    };

    return (
      <Navigate
        to={roleRoutes[user?.role] || "/login"}
        replace
      />
    );
  }

  // First login with a password set by the bank: the person must choose their own password first.
  const securityPath = `/${user.role}/security`;
  if (user?.mustChangePassword && location.pathname !== securityPath) {
    return <Navigate to={securityPath} replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
