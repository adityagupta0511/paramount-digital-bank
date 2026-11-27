import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const get = vi.fn(), post = vi.fn();
const auth = { value: {} };
vi.mock("../../services/api", () => ({ default: { get: (...a) => get(...a), post: (...a) => post(...a) } }));
vi.mock("../../context/AuthContext", () => ({ useAuth: () => auth.value }));
import Approvals from "./Approvals";

const cur = { code: "INR", symbol: "₹", decimals: 2 };
const req = (id, requesterId, name) => ({ _id: id, type: "deposit", status: "pending", amount: 1500000, currency: cur, summary: "Deposit request", account: { accountNumber: "1111" }, requester: { _id: requesterId, fullName: name, role: "employee" }, createdAt: new Date().toISOString() });

beforeEach(() => {
  post.mockReset().mockResolvedValue({ data: {} });
  get.mockReset().mockResolvedValue({ data: { data: [req("a", "emp1", "Esha"), req("b", "admin1", "Admin Self")], meta: { pages: 1, total: 2 } } });
});

describe("Approvals (maker-checker)", () => {
  it("admin can approve someone else's request but NOT their own", async () => {
    auth.value = { user: { _id: "admin1", role: "admin" } };
    render(<Approvals />);
    const rows = await screen.findAllByRole("row");
    const esha = rows.find((r) => r.textContent.includes("Esha")), mine = rows.find((r) => r.textContent.includes("Admin Self"));
    expect(within(esha).getByRole("button", { name: "Approve" })).toBeInTheDocument();
    expect(within(mine).queryByRole("button", { name: "Approve" })).not.toBeInTheDocument();
    expect(within(mine).getByText(/cannot approve your own/i)).toBeInTheDocument();
  });
  it("approving calls the approve endpoint", async () => {
    auth.value = { user: { _id: "admin1", role: "admin" } };
    render(<Approvals />);
    const row = (await screen.findAllByRole("row")).find((r) => r.textContent.includes("Esha"));
    await userEvent.setup().click(within(row).getByRole("button", { name: "Approve" }));
    expect(post).toHaveBeenCalledWith("/approvals/a/approve", {});
  });
  it("rejecting needs a reason first", async () => {
    auth.value = { user: { _id: "admin1", role: "admin" } };
    const user = userEvent.setup(); render(<Approvals />);
    const row = (await screen.findAllByRole("row")).find((r) => r.textContent.includes("Esha"));
    await user.click(within(row).getByRole("button", { name: "Reject" }));
    const confirm = screen.getByRole("button", { name: "Confirm reject" });
    expect(confirm).toBeDisabled();
    await user.type(screen.getByLabelText("Rejection reason"), "Cash not received");
    await user.click(confirm);
    expect(post).toHaveBeenCalledWith("/approvals/a/reject", { reason: "Cash not received" });
  });
  it("an employee never sees Approve or Reject, only Cancel on their own request", async () => {
    auth.value = { user: { _id: "emp1", role: "employee" } };
    render(<Approvals />);
    await screen.findAllByRole("row");
    expect(screen.queryByRole("button", { name: "Approve" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Reject" })).not.toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Cancel" })).toHaveLength(1);
  });
});
