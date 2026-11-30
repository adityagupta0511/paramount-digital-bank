import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import DemoNotice from "./DemoNotice";
import LoginForm from "../forms/LoginForm";
import { vi } from "vitest";

vi.mock("../../context/AuthContext", () => ({ useAuth: () => ({ login: vi.fn() }) }));

describe("demo notice", () => {
  it("says the site is a demo and not a real bank", () => {
    render(<DemoNotice />);
    expect(screen.getByRole("note")).toHaveTextContent(/not a real bank/i);
    expect(screen.getByRole("note")).toHaveTextContent(/do not enter real/i);
  });
  it("is shown on the login form, right where a password is typed", () => {
    render(<MemoryRouter><LoginForm role="customer" title="Customer login" subtitle="x" /></MemoryRouter>);
    expect(screen.getByRole("note")).toHaveTextContent(/not a real bank/i);
  });
});
