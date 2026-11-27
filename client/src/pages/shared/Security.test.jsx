import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const get = vi.fn(), post = vi.fn(), updateUser = vi.fn();
const auth = { value: { user: { role: "customer", mustChangePassword: true }, updateUser } };
vi.mock("../../services/api", () => ({ default: { get: (...a) => get(...a), post: (...a) => post(...a) } }));
vi.mock("../../context/AuthContext", () => ({ useAuth: () => auth.value }));
import Security from "./Security";

const fillAndSubmit = async (user, cur, next, confirm) => {
  await user.type(screen.getByLabelText("Current password"), cur);
  await user.type(screen.getByLabelText("New password"), next);
  await user.type(screen.getByLabelText("Confirm new password"), confirm);
  await user.click(screen.getByRole("button", { name: "Change password" }));
};

beforeEach(() => {
  get.mockReset().mockResolvedValue({ data: { data: [{ _id: "1", success: true, ip: "10.0.0.1", userAgent: "Firefox", createdAt: new Date().toISOString() }] } });
  post.mockReset(); updateUser.mockReset();
});

describe("Security page", () => {
  it("tells a user with a bank-set password to choose their own", async () => {
    render(<Security />);
    expect(screen.getByText(/password was set by the bank/i)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("10.0.0.1")).toBeInTheDocument());
  });
  it("validates before calling the server", async () => {
    render(<Security />);
    await fillAndSubmit(userEvent.setup(), "Old!Pass123x", "weak", "weak");
    expect(screen.getByText(/must be/)).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });
  it("sends the right payload, clears the 'must change' flag and reloads the history", async () => {
    post.mockResolvedValue({ data: { data: { user: { role: "customer", mustChangePassword: false } } } });
    render(<Security />);
    await fillAndSubmit(userEvent.setup(), "Old!Pass123x", "New!Pass456y", "New!Pass456y");
    await waitFor(() => expect(screen.getByText(/Password changed/)).toBeInTheDocument());
    expect(post).toHaveBeenCalledWith("/auth/change-password", { currentPassword: "Old!Pass123x", newPassword: "New!Pass456y" });
    expect(updateUser).toHaveBeenCalledWith({ role: "customer", mustChangePassword: false });
    expect(get).toHaveBeenCalledTimes(2);
  });
  it("shows a wrong current password from the server", async () => {
    post.mockRejectedValue(Object.assign(new Error("Request failed"), { response: { data: { message: "Current password is incorrect" } } }));
    render(<Security />);
    await fillAndSubmit(userEvent.setup(), "Wrong!Pass123", "New!Pass456y", "New!Pass456y");
    await waitFor(() => expect(screen.getByText(/Current password is incorrect/)).toBeInTheDocument());
    expect(updateUser).not.toHaveBeenCalled();
  });
});
