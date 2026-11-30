
import DemoNotice from "../components/common/DemoNotice";
import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";

import {
  Landmark,
  Menu,
  X,
  ChevronDown,
  ArrowRight,
  Facebook,
  Instagram,
  Linkedin,
  Mail,
  Phone,
  MapPin,
} from "lucide-react";

const PublicLayout = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);

  const closeMenus = () => {
    setMobileMenuOpen(false);
    setLoginOpen(false);
  };

  const navLinks = [
    { name: "Home", path: "/" },
    { name: "About Us", path: "/about" },
    { name: "Services", path: "/services" },
    { name: "Loans", path: "/loans" },
    { name: "Contact", path: "/contact" },
  ];

  return (
    <div className="min-h-screen bg-white">
      <DemoNotice variant="banner" />

      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-slate-100 bg-white/95 shadow-sm backdrop-blur-lg">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6">
          {/* Logo */}
          <Link
            to="/"
            onClick={closeMenus}
            className="flex items-center gap-3"
          >
            <img
              src="/logo.svg"
              alt="Paramount Digital Bank"
              className="h-14 w-auto max-w-[280px] object-contain"
            />
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-8 lg:flex">
            {navLinks.map((link) => (
              <NavLink
                key={link.name}
                to={link.path}
                end={link.path === "/"}
                className={({ isActive }) =>
                  `text-sm font-semibold transition ${
                    isActive
                      ? "text-amber-700"
                      : "text-slate-600 hover:text-amber-700"
                  }`
                }
              >
                {link.name}
              </NavLink>
            ))}
          </nav>

          {/* Desktop Actions */}
          <div className="hidden items-center gap-3 lg:flex">
            {/* Login Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setLoginOpen(!loginOpen)}
                className="flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-100"
              >
                Login

                <ChevronDown
                  size={16}
                  className={`transition ${
                    loginOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {loginOpen && (
                <div className="absolute right-0 top-14 w-52 overflow-hidden rounded-xl border border-slate-100 bg-white py-2 shadow-xl">
                  <Link
                    to="/login/customer"
                    onClick={closeMenus}
                    className="block px-5 py-3 text-sm font-medium text-slate-700 hover:bg-amber-50 hover:text-amber-700"
                  >
                    Customer Login
                  </Link>

                  <Link
                    to="/login/employee"
                    onClick={closeMenus}
                    className="block px-5 py-3 text-sm font-medium text-slate-700 hover:bg-amber-50 hover:text-amber-700"
                  >
                    Employee Login
                  </Link>

                  <Link
                    to="/login/admin"
                    onClick={closeMenus}
                    className="block px-5 py-3 text-sm font-medium text-slate-700 hover:bg-amber-50 hover:text-amber-700"
                  >
                    Admin Login
                  </Link>
                </div>
              )}
            </div>

            {/* Open Account Button */}
            <Link
              to="/open-account"
              className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-amber-600/20 transition hover:bg-amber-700"
            >
              Open an Account
              <ArrowRight size={16} />
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
          >
            {mobileMenuOpen ? <X size={25} /> : <Menu size={25} />}
          </button>
        </div>

        {/* Mobile Navigation */}
        {mobileMenuOpen && (
          <div className="border-t border-slate-100 bg-white px-6 py-5 shadow-lg lg:hidden">
            <nav className="space-y-1">
              {navLinks.map((link) => (
                <NavLink
                  key={link.name}
                  to={link.path}
                  end={link.path === "/"}
                  onClick={closeMenus}
                  className={({ isActive }) =>
                    `block rounded-lg px-4 py-3 text-sm font-semibold ${
                      isActive
                        ? "bg-amber-50 text-amber-700"
                        : "text-slate-600 hover:bg-slate-50"
                    }`
                  }
                >
                  {link.name}
                </NavLink>
              ))}
            </nav>

            {/* Mobile Actions */}
            <div className="mt-5 grid grid-cols-2 gap-3">
              <Link
                to="/login/customer"
                onClick={closeMenus}
                className="rounded-lg border border-amber-600 px-4 py-3 text-center text-sm font-bold text-amber-700"
              >
                Login
              </Link>

              <Link
                to="/open-account"
                onClick={closeMenus}
                className="rounded-lg bg-amber-600 px-4 py-3 text-center text-sm font-bold text-white"
              >
                Open an Account
              </Link>
            </div>

            {/* Other Login Options */}
            <div className="mt-5 border-t border-slate-100 pt-4">
              <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
                Portal Login
              </p>

              <div className="flex flex-wrap gap-4 text-xs font-medium text-slate-500">
                <Link
                  to="/login/customer"
                  onClick={closeMenus}
                  className="hover:text-amber-700"
                >
                  Customer Login
                </Link>

                <Link
                  to="/login/employee"
                  onClick={closeMenus}
                  className="hover:text-amber-700"
                >
                  Employee Login
                </Link>

                <Link
                  to="/login/admin"
                  onClick={closeMenus}
                  className="hover:text-amber-700"
                >
                  Admin Login
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Page Content */}
      <main>
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-slate-950 text-white">
        <div className="mx-auto grid max-w-7xl gap-12 px-6 py-16 sm:grid-cols-2 lg:grid-cols-4">
          {/* Bank Information */}
          <div>
            <Link to="/" className="flex items-center gap-3">
              <img
                src="/logo-light.svg"
                alt="Paramount Digital Bank"
                className="h-16 w-auto max-w-[290px] object-contain"
              />
            </Link>

            <p className="mt-6 text-sm leading-7 text-slate-400">
              Experience convenient digital banking with Paramount Digital Bank.
              Manage your banking activities through a simple and secure
              digital experience.
            </p>

            <div className="mt-6 flex gap-3">
              {[Facebook, Instagram, Linkedin].map((Icon, index) => (
                <a
                  key={index}
                  href="#social"
                  aria-label={`Social media link ${index + 1}`}
                  className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/5 text-slate-300 transition hover:bg-amber-600 hover:text-white"
                >
                  <Icon size={19} />
                </a>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-lg font-bold">
              Quick Links
            </h3>

            <ul className="mt-6 space-y-4 text-sm text-slate-400">
              <li>
                <Link className="hover:text-amber-400" to="/">
                  Home
                </Link>
              </li>

              <li>
                <Link className="hover:text-amber-400" to="/about">
                  About Us
                </Link>
              </li>

              <li>
                <Link className="hover:text-amber-400" to="/services">
                  Our Services
                </Link>
              </li>

              <li>
                <Link className="hover:text-amber-400" to="/loans">
                  Loans
                </Link>
              </li>

              <li>
                <Link className="hover:text-amber-400" to="/contact">
                  Contact Us
                </Link>
              </li>

              <li>
                <Link className="hover:text-amber-400" to="/open-account">
                  Open an Account
                </Link>
              </li>
            </ul>
          </div>

          {/* Banking Services */}
          <div>
            <h3 className="text-lg font-bold">
              Banking Services
            </h3>

            <ul className="mt-6 space-y-4 text-sm text-slate-400">
              <li>
                <Link className="hover:text-amber-400" to="/services">
                  Savings Accounts
                </Link>
              </li>

              <li>
                <Link className="hover:text-amber-400" to="/services">
                  Fund Transfers
                </Link>
              </li>

              <li>
                <Link className="hover:text-amber-400" to="/services">
                  Digital Banking
                </Link>
              </li>

              <li>
                <Link className="hover:text-amber-400" to="/loans">
                  Loan Services
                </Link>
              </li>

              <li>
                <Link className="hover:text-amber-400" to="/login/customer">
                  Customer Portal
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Information */}
          <div>
            <h3 className="text-lg font-bold">
              Contact Information
            </h3>

            <div className="mt-6 space-y-5 text-sm text-slate-400">
              <div className="flex items-start gap-3">
                <Mail size={19} className="mt-1 shrink-0 text-amber-400" />
                <span>support@paramountbank.example</span>
              </div>

              <div className="flex items-start gap-3">
                <Phone size={19} className="mt-1 shrink-0 text-amber-400" />
                <span>Contact details coming soon</span>
              </div>

              <div className="flex items-start gap-3">
                <MapPin size={19} className="mt-1 shrink-0 text-amber-400" />
                <span>India</span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Bottom */}
        <div className="border-t border-white/10">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 py-6 text-center text-xs text-slate-500 sm:flex-row sm:text-left">
            <p>
              © {new Date().getFullYear()} Paramount Digital Bank. All rights reserved.
            </p>

            <div className="flex gap-6">
              <Link to="/privacy" className="hover:text-amber-400">
                Privacy Policy
              </Link>

              <Link to="/terms" className="hover:text-amber-400">
                Terms & Conditions
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default PublicLayout;

