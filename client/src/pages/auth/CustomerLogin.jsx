
import LoginForm from "../../components/forms/LoginForm";

const CustomerLogin = () => {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <LoginForm
        role="customer"
        title="Customer Login"
        subtitle="Sign in to access your personal banking"
      />
    </div>
  );
};

export default CustomerLogin;
