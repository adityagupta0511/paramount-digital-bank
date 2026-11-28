import { useState } from "react";
import toast from "react-hot-toast";

import {
  Wallet,
  Landmark,
  FileText,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  ClipboardList,
  BadgeCheck,
  Headphones,
} from "lucide-react";
import { Link } from "react-router-dom";

const accountTypes = [
  {
    icon: Wallet,
    title: "Savings Account",
    description:
      "Explore a simulated savings account designed to demonstrate everyday banking workflows.",
    features: [
      "Sample account management",
      "Simulated balance tracking",
      "Transaction history demonstration",
    ],
  },
  {
    icon: Landmark,
    title: "Current Account",
    description:
      "Explore a simulated current account interface for demonstrating regular transaction workflows.",
    features: [
      "Sample business account interface",
      "Transaction management demonstration",
      "Account activity tracking",
    ],
  },
];

const documents = [
  "Sample identity verification interface",
  "Illustrative address verification workflow",
  "Simulated document review status",
  "Sample application approval process",
];

const steps = [
  {
    number: "01",
    title: "Choose a Sample Account",
    description:
      "Select a sample account category to explore the application interface.",
  },
  {
    number: "02",
    title: "Review Demo Information",
    description:
      "Explore the simulated application workflow without providing personal information.",
  },
  {
    number: "03",
    title: "Submit Demo Application",
    description:
      "Submit a sample application using the demo interface. No personal details are collected.",
  },
  {
    number: "04",
    title: "Simulated Review",
    description:
      "View a sample confirmation and reference number generated locally in your browser.",
  },
];

export default function OpenAccount() {
  const [accountType, setAccountType] = useState("savings");
  const [submitting, setSubmitting] = useState(false);
  const [applicationNumber, setApplicationNumber] = useState("");

  const submitApplication = (event) => {
    event.preventDefault();

    setSubmitting(true);

    const demoReference = `DEMO-${Date.now()}`;

    setApplicationNumber(demoReference);
    toast.success("Demo application completed successfully.");

    setSubmitting(false);
  };

  const inputClass =
    "w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-800 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-100";

  return (
    <main className="bg-white text-slate-800">
      {/* Hero */}
      <section className="relative overflow-hidden bg-[#071b33] px-6 py-24 text-white md:py-32">
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-amber-500/10 blur-3xl" />
        <div className="absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-amber-500/10 blur-3xl" />

        <div className="relative mx-auto max-w-7xl">
          <div
            role="note"
            className="mb-8 max-w-3xl rounded-xl border border-amber-300 bg-amber-50 p-5 text-sm leading-6 text-amber-950"
          >
            <strong className="block">
              Educational simulation only — not a real account-opening service.
            </strong>
            This is a fictional portfolio project. No real bank accounts are
            offered. No personal, financial, or identity information is
            collected. All application activity is simulated.
          </div>

          <p className="mb-5 font-semibold uppercase tracking-[0.25em] text-amber-400">
            Explore the Demo Workflow
          </p>

          <h1 className="max-w-3xl text-4xl font-bold leading-tight md:text-6xl">
            Create a Sample Application.
            <br />
            <span className="text-amber-400">Explore the Workflow.</span>
          </h1>

          <p className="mt-7 max-w-2xl text-base leading-8 text-slate-300 md:text-lg">
            Explore sample account categories and understand how a digital
            banking application workflow can be designed and implemented.
            This is not a real banking service.
          </p>

          <div className="mt-9 flex flex-wrap gap-4">
            <a
              href="#account-types"
              className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-7 py-3.5 font-semibold text-white transition hover:bg-amber-600"
            >
              Explore Accounts <ArrowRight size={18} />
            </a>

            <Link
              to="/contact"
              className="rounded-lg border border-white/30 px-7 py-3.5 font-semibold text-white transition hover:bg-white/10"
            >
              Project Information
            </Link>
          </div>
        </div>
      </section>

      {/* Demo Application */}
      <section
        id="apply-online"
        className="scroll-mt-24 px-6 py-20 md:py-24"
      >
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="mb-4 font-semibold uppercase tracking-widest text-amber-600">
              Simulated Application
            </p>

            <h2 className="text-3xl font-bold leading-tight text-[#071b33] md:text-4xl">
              Explore a Sample Application
            </h2>

            <p className="mt-5 leading-8 text-slate-600">
              Select an account category and submit a simulated application
              to explore the confirmation workflow.
            </p>

            <div className="mt-7 rounded-2xl border border-amber-100 bg-amber-50 p-6 text-sm leading-7 text-slate-700">
              <ShieldCheck className="mb-3 text-amber-700" size={28} />

              No personal information is required. This form does not collect
              names, email addresses, phone numbers, dates of birth, addresses,
              identity documents, or banking credentials.
            </div>

            {applicationNumber && (
              <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-800">
                <p className="font-semibold">
                  Demo application completed successfully.
                </p>

                <p className="mt-1 text-sm">
                  Demo reference: <strong>{applicationNumber}</strong>
                </p>

                <p className="mt-1 text-sm">
                  This reference is generated locally for demonstration only.
                  No real application has been submitted.
                </p>
              </div>
            )}
          </div>

          <form
            onSubmit={submitApplication}
            className="grid gap-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-lg md:p-8"
          >
            <div>
              <h3 className="text-xl font-bold text-[#071b33]">
                Sample Account Selection
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Select an account type to continue with the demonstration.
              </p>
            </div>

            <label className="text-sm font-medium text-slate-700">
              Account type

              <select
                className={inputClass + " mt-2"}
                value={accountType}
                onChange={(event) => {
                  setAccountType(event.target.value);
                  setApplicationNumber("");
                }}
              >
                <option value="savings">Savings Account</option>
                <option value="current">Current Account</option>
              </select>
            </label>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
              <p className="font-semibold text-[#071b33]">
                Selected demo account
              </p>

              <p className="mt-2 text-sm text-slate-600">
                {accountType === "savings"
                  ? "Savings Account — simulated personal account workflow."
                  : "Current Account — simulated business account workflow."}
              </p>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
              By continuing, you acknowledge that this is an educational
              portfolio demonstration and does not create a real bank account.
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-amber-600 px-7 py-3.5 font-semibold text-white transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Processing..." : "Submit Demo Application"}
              <ArrowRight size={18} />
            </button>
          </form>
        </div>
      </section>

      {/* Account Types */}
      <section
        id="account-types"
        className="scroll-mt-24 px-6 py-20 md:py-24"
      >
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto mb-14 max-w-2xl text-center">
            <p className="mb-4 font-semibold uppercase tracking-widest text-amber-600">
              Demo Account Categories
            </p>

            <h2 className="text-3xl font-bold text-[#071b33] md:text-4xl">
              Explore Sample Account Types
            </h2>

            <p className="mt-4 leading-7 text-slate-600">
              Explore illustrative account categories included in this
              educational banking application.
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-2">
            {accountTypes.map((account) => {
              const Icon = account.icon;

              return (
                <div
                  key={account.title}
                  className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm transition hover:-translate-y-1 hover:border-amber-200 hover:shadow-xl md:p-10"
                >
                  <div className="mb-6 inline-flex rounded-xl bg-amber-50 p-4">
                    <Icon size={34} className="text-amber-600" />
                  </div>

                  <h3 className="text-2xl font-bold text-[#071b33]">
                    {account.title}
                  </h3>

                  <p className="mt-4 leading-7 text-slate-600">
                    {account.description}
                  </p>

                  <div className="mt-7 space-y-4 border-t border-slate-100 pt-6">
                    {account.features.map((feature) => (
                      <div key={feature} className="flex items-center gap-3">
                        <CheckCircle2
                          size={19}
                          className="shrink-0 text-amber-600"
                        />

                        <span className="text-sm text-slate-600">
                          {feature}
                        </span>
                      </div>
                    ))}
                  </div>

                  <Link
                    to="/contact"
                    className="mt-8 inline-flex items-center gap-2 font-semibold text-amber-700 hover:text-amber-800"
                  >
                    Explore Demo Workflow <ArrowRight size={18} />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Demo Process */}
      <section className="bg-slate-50 px-6 py-20 md:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto mb-14 max-w-2xl text-center">
            <p className="mb-4 font-semibold uppercase tracking-widest text-amber-600">
              Simulated Process
            </p>

            <h2 className="text-3xl font-bold text-[#071b33] md:text-4xl">
              How the Demo Workflow Works
            </h2>

            <p className="mt-4 leading-7 text-slate-600">
              Follow these steps to explore the sample application experience.
            </p>
          </div>

          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step) => (
              <div
                key={step.number}
                className="rounded-2xl border border-slate-100 bg-white p-7 shadow-sm"
              >
                <span className="text-4xl font-bold text-amber-500/40">
                  {step.number}
                </span>

                <h3 className="mt-5 text-xl font-bold text-[#071b33]">
                  {step.title}
                </h3>

                <p className="mt-3 text-sm leading-7 text-slate-600">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Illustrative Modules */}
      <section className="px-6 py-20 md:py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-12 md:grid-cols-2">
          <div>
            <p className="mb-4 font-semibold uppercase tracking-widest text-amber-600">
              Illustrative Modules
            </p>

            <h2 className="text-3xl font-bold leading-tight text-[#071b33] md:text-4xl">
              Sample Verification Workflow
            </h2>

            <p className="mt-5 leading-8 text-slate-600">
              These examples illustrate common concepts that can be represented
              in a banking application interface. They are not actual
              verification requirements or services.
            </p>

            <div className="mt-8 space-y-4">
              {documents.map((document) => (
                <div key={document} className="flex items-start gap-3">
                  <CheckCircle2
                    size={20}
                    className="mt-0.5 shrink-0 text-amber-600"
                  />

                  <span className="text-slate-700">{document}</span>
                </div>
              ))}
            </div>

            <p className="mt-7 text-sm leading-6 text-slate-500">
              No real identity documents are requested, uploaded, or verified.
            </p>
          </div>

          <div className="rounded-3xl bg-gradient-to-br from-[#0b2947] to-[#071b33] p-9 text-white shadow-xl md:p-12">
            <div className="inline-flex rounded-2xl bg-amber-500/15 p-5">
              <FileText size={42} className="text-amber-400" />
            </div>

            <h3 className="mt-8 text-3xl font-bold">
              Explore the Sample Workflow
            </h3>

            <p className="mt-5 leading-8 text-slate-300">
              Discover how application forms, review states, and confirmation
              screens can be implemented in a full-stack portfolio project.
            </p>

            <div className="mt-8 flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-5">
              <ShieldCheck size={28} className="shrink-0 text-amber-400" />

              <p className="text-sm leading-6 text-slate-300">
                No personal information or identity documents are collected.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Demo Confirmation Information */}
      <section className="bg-slate-50 px-6 py-20 md:py-24">
        <div className="mx-auto max-w-5xl text-center">
          <div className="mx-auto inline-flex rounded-2xl bg-amber-50 p-5">
            <ClipboardList size={38} className="text-amber-600" />
          </div>

          <h2 className="mt-7 text-3xl font-bold text-[#071b33] md:text-4xl">
            What Happens After Demo Submission?
          </h2>

          <p className="mx-auto mt-5 max-w-2xl leading-8 text-slate-600">
            A sample confirmation reference is generated locally in your
            browser. No real account is opened, no bank staff are contacted,
            and no application data is sent to the server.
          </p>

          <div className="mt-9 flex flex-wrap justify-center gap-4">
            <div className="flex items-center gap-2 rounded-xl bg-white px-5 py-4 shadow-sm">
              <BadgeCheck className="text-amber-600" size={22} />

              <span className="font-medium text-slate-700">
                Demo Confirmation
              </span>
            </div>

            <div className="flex items-center gap-2 rounded-xl bg-white px-5 py-4 shadow-sm">
              <ShieldCheck className="text-amber-600" size={22} />

              <span className="font-medium text-slate-700">
                Local Simulation
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-[#071b33] px-6 py-20 text-center text-white md:py-24">
        <div className="mx-auto max-w-3xl">
          <div className="mx-auto inline-flex rounded-2xl bg-amber-500/15 p-5">
            <Headphones size={38} className="text-amber-400" />
          </div>

          <h2 className="mt-7 text-3xl font-bold md:text-4xl">
            Ready to Explore the Demo Workflow?
          </h2>

          <p className="mt-5 leading-7 text-slate-300">
            Explore the other modules of this educational software engineering
            portfolio project.
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link
              to="/contact"
              className="rounded-lg bg-amber-500 px-7 py-3.5 font-semibold text-white transition hover:bg-amber-600"
            >
              Project Information
            </Link>

            <Link
              to="/services"
              className="rounded-lg border border-white/30 px-7 py-3.5 font-semibold text-white transition hover:bg-white/10"
            >
              Explore Project Modules
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}