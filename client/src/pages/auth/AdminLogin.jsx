
import LoginForm from "../../components/forms/LoginForm";

const AdminLogin = () => {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <LoginForm
        role="admin"
        title="Admin Login"
        subtitle="Sign in to the simulated admin dashboard"
      />
    </div>
  );
};

export default AdminLogin;
