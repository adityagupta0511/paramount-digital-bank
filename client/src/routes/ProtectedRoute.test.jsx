import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

const auth = { value: {} };
vi.mock("../context/AuthContext", () => ({ useAuth: () => auth.value }));
import ProtectedRoute from "./ProtectedRoute";

// Same shape as the real app: one guard per role area.
const renderAt = (path) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<ProtectedRoute allowedRoles={["customer"]} />}>
          <Route path="/customer" element={<div>CUSTOMER HOME</div>} />
          <Route path="/customer/transfers" element={<div>TRANSFERS</div>} />
          <Route path="/customer/security" element={<div>SECURITY PAGE</div>} />
        </Route>
        <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
          <Route path="/admin" element={<div>ADMIN HOME</div>} />
        </Route>
        <Route path="/login" element={<div>LOGIN PAGE</div>} />
      </Routes>
    </MemoryRouter>,
  );

describe("ProtectedRoute", () => {
  it("sends visitors who are not logged in to login", () => {
    auth.value = { loading: false, isAuthenticated: false, user: null };
    renderAt("/customer");
    expect(screen.getByText("LOGIN PAGE")).toBeInTheDocument();
  });
  it("sends a customer who types an admin-only route to their own home", () => {
    auth.value = { loading: false, isAuthenticated: true, user: { role: "customer" } };
    renderAt("/admin");
    expect(screen.getByText("CUSTOMER HOME")).toBeInTheDocument();
  });
  it("lets a normal user through", () => {
    auth.value = { loading: false, isAuthenticated: true, user: { role: "customer", mustChangePassword: false } };
    renderAt("/customer/transfers");
    expect(screen.getByText("TRANSFERS")).toBeInTheDocument();
  });
  it("forces a user with a bank-set password to the Security page from every other page", () => {
    auth.value = { loading: false, isAuthenticated: true, user: { role: "customer", mustChangePassword: true } };
    renderAt("/customer/transfers");
    expect(screen.getByText("SECURITY PAGE")).toBeInTheDocument();
  });
  it("does not loop when the user is already on the Security page", () => {
    auth.value = { loading: false, isAuthenticated: true, user: { role: "customer", mustChangePassword: true } };
    renderAt("/customer/security");
    expect(screen.getByText("SECURITY PAGE")).toBeInTheDocument();
  });
  it("waits while the session is being checked", () => {
    auth.value = { loading: true, isAuthenticated: false, user: null };
    renderAt("/customer");
    expect(screen.getByText(/Checking authentication/)).toBeInTheDocument();
  });
});
