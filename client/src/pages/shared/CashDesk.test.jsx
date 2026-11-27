import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const get = vi.fn(), post = vi.fn();
vi.mock("../../services/api", () => ({ default: { get: (...a) => get(...a), post: (...a) => post(...a) } }));
vi.mock("../../context/AuthContext", () => ({ useAuth: () => ({ user: { role: "employee", permissions: ["process_deposits", "process_withdrawals"] } }) }));
import CashDesk from "./CashDesk";

const ACCOUNT = { _id: "acc1", accountNumber: "111122223333", type: "savings", balance: 100000, currency: { code: "INR", symbol: "₹", decimals: 2 }, customer: { fullName: "Chandra" } };
const keyOf = (call) => call[2].headers["Idempotency-Key"];

async function chooseAccount(user) {
  await user.type(screen.getByLabelText("Search accounts"), "1111");
  await user.click(screen.getByRole("button", { name: "Search" }));
  await user.click(await screen.findByRole("button", { name: /111122223333/ }));
}

beforeEach(() => {
  post.mockReset();
  get.mockReset().mockImplementation((url) =>
    Promise.resolve({ data: { data: url === "/accounts" ? [ACCOUNT] : url === "/accounts/acc1" ? ACCOUNT : [] } }));
});

describe("CashDesk", () => {
  it("rejects a bad amount without calling the server", async () => {
    const user = userEvent.setup(); render(<CashDesk />); await chooseAccount(user);
    for (const bad of ["abc", "-5", "0", "1.23456"]) {
      const box = screen.getByLabelText(/Amount/); await user.clear(box); await user.type(box, bad);
      await user.click(screen.getByRole("button", { name: "Confirm deposit" }));
      expect(screen.getByRole("alert")).toHaveTextContent(/valid amount/);
    }
    expect(post).not.toHaveBeenCalled();
  });
  it("re-uses the SAME idempotency key when a failed request is retried (so money can never move twice)", async () => {
    const user = userEvent.setup(); render(<CashDesk />); await chooseAccount(user);
    post.mockRejectedValueOnce(Object.assign(new Error("Request failed"), { response: { data: { message: "Server busy" } } })).mockResolvedValueOnce({ status: 201, data: { data: { _id: "t1" } } });
    await user.type(screen.getByLabelText(/Amount/), "500.00");
    await user.click(screen.getByRole("button", { name: "Confirm deposit" }));
    await screen.findByText("Server busy");
    await user.click(screen.getByRole("button", { name: "Confirm deposit" }));
    await screen.findByText(/Deposit completed/);
    expect(post).toHaveBeenCalledTimes(2);
    expect(keyOf(post.mock.calls[0])).toBe(keyOf(post.mock.calls[1]));
    expect(post.mock.calls[0][1]).toEqual({ account: "acc1", amount: "500.00" });
  });
  it("uses a NEW key for the next deposit after one has finished", async () => {
    const user = userEvent.setup(); render(<CashDesk />); await chooseAccount(user);
    post.mockResolvedValue({ status: 201, data: { data: { _id: "t1" } } });
    await user.type(screen.getByLabelText(/Amount/), "10");
    await user.click(screen.getByRole("button", { name: "Confirm deposit" }));
    await screen.findByText(/Deposit completed/);
    await user.type(screen.getByLabelText(/Amount/), "10");
    await user.click(screen.getByRole("button", { name: "Confirm deposit" }));
    await waitFor(() => expect(post).toHaveBeenCalledTimes(2));
    expect(keyOf(post.mock.calls[0])).not.toBe(keyOf(post.mock.calls[1]));
  });
  it("says a large amount was queued for approval (HTTP 202) and offers no receipt", async () => {
    const user = userEvent.setup(); render(<CashDesk />); await chooseAccount(user);
    post.mockResolvedValue({ status: 202, data: { data: { _id: "r1", status: "pending" } } });
    await user.type(screen.getByLabelText(/Amount/), "15000");
    await user.click(screen.getByRole("button", { name: "Confirm deposit" }));
    await screen.findByText(/needs approval/);
    expect(screen.queryByRole("button", { name: /Download receipt/ })).not.toBeInTheDocument();
  });
  it("sends withdrawals to /withdrawals", async () => {
    const user = userEvent.setup(); render(<CashDesk />); await chooseAccount(user);
    post.mockResolvedValue({ status: 201, data: { data: { _id: "t2" } } });
    await user.click(screen.getByRole("radio", { name: "Withdrawal" }));
    await user.type(screen.getByLabelText(/Amount/), "20");
    await user.click(screen.getByRole("button", { name: "Confirm withdrawal" }));
    await waitFor(() => expect(post).toHaveBeenCalled());
    expect(post.mock.calls[0][0]).toBe("/withdrawals");
  });
});
