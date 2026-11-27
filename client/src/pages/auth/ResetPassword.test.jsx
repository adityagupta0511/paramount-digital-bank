import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

const post = vi.fn();
vi.mock("../../services/api", () => ({ default: { post: (...a) => post(...a) } }));
import ResetPassword from "./ResetPassword";

const open = (search) => render(<MemoryRouter initialEntries={[`/reset-password${search}`]}><ResetPassword /></MemoryRouter>);
const type = async (user, a, b) => {
  await user.type(screen.getByLabelText("New password"), a);
  await user.type(screen.getByLabelText("Confirm new password"), b);
  await user.click(screen.getByRole("button", { name: "Change password" }));
};

beforeEach(() => { post.mockReset(); });

describe("ResetPassword page", () => {
  it("explains a link without a token and offers a new one", () => {
    open("");
    expect(screen.getByText(/missing its token/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Request a new link/ })).toHaveAttribute("href", "/forgot-password");
  });
  it("refuses a weak password without calling the server", async () => {
    open("?token=abc");
    await type(userEvent.setup(), "weak", "weak");
    expect(screen.getByRole("alert")).toHaveTextContent(/must be/);
    expect(post).not.toHaveBeenCalled();
  });
  it("refuses mismatching passwords without calling the server", async () => {
    open("?token=abc");
    await type(userEvent.setup(), "Passw0rd!x", "Passw0rd!y");
    expect(screen.getByRole("alert")).toHaveTextContent(/do not match/);
    expect(post).not.toHaveBeenCalled();
  });
  it("sends the token and the new password, then shows success", async () => {
    post.mockResolvedValue({ data: { success: true } });
    open("?token=abc123");
    await type(userEvent.setup(), "Passw0rd!x", "Passw0rd!x");
    await waitFor(() => expect(screen.getByText(/password has been changed/i)).toBeInTheDocument());
    expect(post).toHaveBeenCalledWith("/auth/reset-password", { token: "abc123", newPassword: "Passw0rd!x" });
  });
  it("shows the server's message when the link is expired", async () => {
    const axiosLike = Object.assign(new Error("Request failed with status code 400"), { response: { data: { message: "This reset link is invalid or has expired." } } });
    post.mockRejectedValue(axiosLike);
    open("?token=old");
    await type(userEvent.setup(), "Passw0rd!x", "Passw0rd!x");
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(/invalid or has expired/));
  });
});
