
import LoginForm from "../../components/forms/LoginForm";

const CustomerLogin = () => {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <LoginForm
        role="customer"
        title="Customer Login"
        subtitle="Sign in to the simulated customer dashboard"
      />
    </div>
  );
};

export default CustomerLogin;
