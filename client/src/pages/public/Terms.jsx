
import React from "react";
import { Link } from "react-router-dom";
import {
  FileText,
  ShieldCheck,
  UserCheck,
  LockKeyhole,
  AlertCircle,
  Scale,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";

const sections = [
  {
    icon: UserCheck,
    title: "1. Acceptance of Terms",
    content:
      "By accessing or using the Paramount Digital Banking Demo portfolio website, you acknowledge that you have read and understood these terms. If you do not agree with these terms, please discontinue using the website.",
  },
  {
    icon: ShieldCheck,
    title: "2. Nature of This Project",
    content:
      "Paramount Bank is a demonstration banking application developed for educational and portfolio purposes. It is not an actual bank, financial institution, or licensed banking service. No real banking services are provided through this application.",
  },
  {
    icon: LockKeyhole,
    title: "3. Account Security",
    content:
      "The public portfolio deployment does not provide a visitor sign-in page. Do not enter real passwords, OTPs, PINs, account numbers, identity documents, or other sensitive information.",
  },
  {
    icon: FileText,
    title: "4. User Responsibilities",
    content:
      "Visitors may browse the public project pages and use the local-only sample interactions. Do not submit real personal or financial information or attempt to access private application endpoints.",
  },
  {
    icon: Scale,
    title: "5. Transactions and Financial Information",
    content:
      "Any account balances, deposits, withdrawals, transfers, statements, or transaction records displayed in this project are simulated application data. They do not represent actual money or real financial transactions.",
  },
  {
    icon: ShieldCheck,
    title: "6. Availability and Changes",
    content:
      "The application may be modified, updated, interrupted, or discontinued at any time for development, maintenance, or educational purposes. Continuous availability is not guaranteed.",
  },
  {
    icon: AlertCircle,
    title: "7. Limitation of Liability",
    content:
      "This project is provided for demonstration purposes without any guarantee of uninterrupted operation or suitability for real financial activities. Do not use it to store actual banking information or conduct real financial transactions.",
  },
  {
    icon: LockKeyhole,
    title: "8. Privacy",
    content:
      "The public showcase does not send sample enquiry or account-category form contents to the backend. Hosting providers may process standard technical request logs. Please do not submit sensitive personal, financial, or banking information.",
  },
];

const Terms = () => {
  return (
    <div className="min-h-screen bg-slate-50">
      {/* Hero */}
      <section className="relative overflow-hidden bg-[#071b33] px-4 py-20 text-white sm:py-24">
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-amber-500/10 blur-3xl" />
        <div className="absolute -bottom-28 -left-20 h-80 w-80 rounded-full bg-amber-500/10 blur-3xl" />

        <div className="relative mx-auto max-w-7xl">
          <div role="note" className="mb-8 max-w-3xl rounded-xl border border-amber-300 bg-amber-50 p-5 text-sm leading-6 text-amber-950">
            <strong className="block">Important: this is a fictional educational portfolio project.</strong>
            Paramount Digital Banking Demo is not a bank, lender, payment provider, or licensed financial institution.
            It is not affiliated with any real financial institution. All accounts, balances, customers,
            transfers, and transactions are simulated. Never enter real credentials or personal/financial information.
          </div>
          <div className="mb-6 flex items-center gap-2 text-sm text-amber-300">
            <FileText size={18} />
            <span>Legal Information</span>
          </div>

          <h1 className="max-w-3xl text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl">
            Terms & Conditions
          </h1>

          <p className="mt-6 max-w-2xl text-base leading-8 text-slate-300 sm:text-lg">
            Please read these terms carefully before using the Paramount Bank
            demonstration application.
          </p>

          <p className="mt-5 text-sm text-slate-400">
            Last updated: November 2026
          </p>
        </div>
      </section>

      {/* Notice */}
      <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
        <div className="flex gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-5 sm:p-6">
          <AlertCircle
            className="mt-1 shrink-0 text-amber-600"
            size={24}
          />
          <div>
            <h2 className="font-bold text-amber-900">
              Demonstration Project Notice
            </h2>
            <p className="mt-2 text-sm leading-7 text-amber-800">
              Paramount Bank is an educational demonstration project, not a
              real financial institution. These terms are illustrative and
              are not a substitute for legally reviewed terms for an actual
              banking service.
            </p>
          </div>
        </div>
      </section>

      {/* Terms Content */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[280px_1fr]">
          {/* Sidebar */}
          <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-6 lg:sticky lg:top-28">
            <h2 className="font-bold text-[#071b33]">
              On This Page
            </h2>

            <nav className="mt-5 space-y-3">
              {sections.map((section, index) => (
                <a
                  key={section.title}
                  href={`#term-${index + 1}`}
                  className="block text-sm text-slate-600 transition hover:text-amber-700"
                >
                  {section.title}
                </a>
              ))}
            </nav>

            <div className="mt-7 border-t border-slate-100 pt-5">
              <p className="text-sm text-slate-500">
                Have questions about these terms?
              </p>
              <Link
                to="/contact"
                className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-amber-700 hover:text-amber-800"
              >
                Contact Us <ArrowRight size={15} />
              </Link>
            </div>
          </aside>

          {/* Main Content */}
          <div className="space-y-5">
            {sections.map((section, index) => {
              const Icon = section.icon;

              return (
                <article
                  id={`term-${index + 1}`}
                  key={section.title}
                  className="scroll-mt-28 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md sm:p-8"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                      <Icon size={21} />
                    </div>

                    <div>
                      <h2 className="text-lg font-bold text-[#071b33] sm:text-xl">
                        {section.title}
                      </h2>
                      <p className="mt-3 text-sm leading-7 text-slate-600 sm:text-base">
                        {section.content}
                      </p>
                    </div>
                  </div>
                </article>
              );
            })}

            {/* Agreement */}
            <div className="rounded-2xl bg-[#071b33] p-6 text-white sm:p-8">
              <div className="flex items-start gap-3">
                <CheckCircle2
                  className="mt-1 shrink-0 text-amber-400"
                  size={24}
                />
                <div>
                  <h2 className="text-xl font-bold">
                    Questions About Our Terms?
                  </h2>
                  <p className="mt-3 text-sm leading-7 text-slate-300">
                    If you have questions about this demonstration project,
                    please visit our contact page.
                  </p>

                  <Link
                    to="/contact"
                    className="mt-6 inline-flex items-center gap-2 rounded-lg bg-amber-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-amber-700"
                  >
                    Contact Us <ArrowRight size={17} />
                  </Link>
                </div>
              </div>
            </div>

            <p className="text-center text-xs leading-6 text-slate-500">
              This page contains illustrative terms for an educational
              software project. It should be reviewed and customized before
              any real-world commercial use.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Terms;
