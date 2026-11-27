
import LoginForm from "../../components/forms/LoginForm";

const EmployeeLogin = () => {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <LoginForm
        role="employee"
        title="Employee Login"
        subtitle="Sign in to the simulated employee dashboard"
      />
    </div>
  );
};

export default EmployeeLogin;
