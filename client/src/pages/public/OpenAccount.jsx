import DemoNotice from "../../components/common/DemoNotice";
import { useState } from "react";
import toast from "react-hot-toast";
import api from "../../services/api";

import {
  Wallet,
  Landmark,
  UserRound,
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
      "A suitable account option for individuals who want to save money and manage everyday banking activities.",
    features: [
      "Personal account management",
      "Balance and transaction tracking",
      "Convenient banking access",
    ],
  },
  {
    icon: Landmark,
    title: "Current Account",
    description:
      "An account option designed for customers who need to manage regular business and financial transactions.",
    features: [
      "Business banking needs",
      "Transaction management",
      "Account activity tracking",
    ],
  },
];

const documents = [
  "Proof of identity",
  "Proof of residential address",
  "Recent photograph",
  "PAN card or applicable Form 60",
  "Other documents requested during verification",
];

const steps = [
  {
    number: "01",
    title: "Choose Account Type",
    description:
      "Understand the available account categories and select the one suitable for your needs.",
  },
  {
    number: "02",
    title: "Visit the Bank",
    description:
      "Contact the bank or visit an authorized branch to understand the account-opening process.",
  },
  {
    number: "03",
    title: "Submit Documents",
    description:
      "Provide the required identity, address, and other supporting documents for verification.",
  },
  {
    number: "04",
    title: "Verification & Activation",
    description:
      "The bank verifies the submitted details and processes account creation according to its policies.",
  },
];

export default function OpenAccount() {
  const [form, setForm] = useState({
    fullName: "", email: "", phone: "", dateOfBirth: "", accountType: "savings",
    preferredBranch: "", address: { line1: "", line2: "", city: "", state: "", postalCode: "", country: "India" },
  });
  const [submitting, setSubmitting] = useState(false);
  const [applicationNumber, setApplicationNumber] = useState("");

  const update = (event) => {
    const { name, value } = event.target;
    if (name.startsWith("address.")) {
      const field = name.split(".")[1];
      setForm((current) => ({ ...current, address: { ...current.address, [field]: value } }));
    } else {
      setForm((current) => ({ ...current, [name]: value }));
    }
  };

  const submitApplication = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      const response = await api.post("/account-applications", form);
      setApplicationNumber(response.data?.data?.applicationNumber || "");
      toast.success("Your account application has been submitted.");
      setForm({ fullName: "", email: "", phone: "", dateOfBirth: "", accountType: "savings", preferredBranch: "", address: { line1: "", line2: "", city: "", state: "", postalCode: "", country: "India" } });
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to submit your application. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = "w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-800 outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-100";

  return (
    <main className="bg-white text-slate-800">
      {/* Hero */}
      <section className="relative overflow-hidden bg-[#071b33] px-6 py-24 text-white md:py-32">
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-amber-500/10 blur-3xl" />
        <div className="absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-amber-500/10 blur-3xl" />

        <div className="relative mx-auto max-w-7xl">
          <p className="mb-5 font-semibold uppercase tracking-[0.25em] text-amber-400">
            Start Your Banking Journey
          </p>

          <h1 className="max-w-3xl text-4xl font-bold leading-tight md:text-6xl">
            Open Your Account.
            <br />
            <span className="text-amber-400">Move Forward with Confidence.</span>
          </h1>

          <p className="mt-7 max-w-2xl text-base leading-8 text-slate-300 md:text-lg">
            Explore our account options and understand the documents and
            steps involved in opening a Paramount Bank account.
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
              Contact Us
            </Link>
          </div>
        </div>
      </section>

      {/* Online Account Application */}
      <section id="apply-online" className="scroll-mt-24 px-6 py-20 md:py-24">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="mb-4 font-semibold uppercase tracking-widest text-amber-600">Online Application</p>
            <h2 className="text-3xl font-bold leading-tight text-[#071b33] md:text-4xl">Start Your Account Application</h2>
            <p className="mt-5 leading-8 text-slate-600">Submit your basic details securely. Our bank team will review your request and contact you for identity verification and the next steps.</p>
            <div className="mt-7 rounded-2xl border border-amber-100 bg-amber-50 p-6 text-sm leading-7 text-slate-700">
              <ShieldCheck className="mb-3 text-amber-700" size={28} />
              Do not enter your password, card details, PIN, Aadhaar number or upload identity documents in this initial request. Submit KYC documents only through an authorized bank channel after verification.
            </div>
            {applicationNumber && <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-800"><p className="font-semibold">Application received successfully.</p><p className="mt-1 text-sm">Reference number: <strong>{applicationNumber}</strong></p><p className="mt-1 text-sm">Please keep this reference number for follow-up.</p></div>}
          </div>
          <DemoNotice />
          <form onSubmit={submitApplication} className="grid gap-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-lg md:grid-cols-2 md:p-8">
            <div className="md:col-span-2"><h3 className="text-xl font-bold text-[#071b33]">Applicant Details</h3><p className="mt-1 text-sm text-slate-500">All fields marked * are required.</p></div>
            <label className="text-sm font-medium text-slate-700">Full name *<input className={inputClass + " mt-2"} name="fullName" value={form.fullName} onChange={update} minLength={2} maxLength={120} autoComplete="name" required /></label>
            <label className="text-sm font-medium text-slate-700">Email address *<input className={inputClass + " mt-2"} name="email" type="email" value={form.email} onChange={update} maxLength={254} autoComplete="email" required /></label>
            <label className="text-sm font-medium text-slate-700">Mobile number *<input className={inputClass + " mt-2"} name="phone" type="tel" value={form.phone} onChange={update} minLength={7} maxLength={20} autoComplete="tel" required /></label>
            <label className="text-sm font-medium text-slate-700">Date of birth *<input className={inputClass + " mt-2"} name="dateOfBirth" type="date" value={form.dateOfBirth} onChange={update} max={new Date(new Date().setFullYear(new Date().getFullYear() - 18)).toISOString().slice(0,10)} required /></label>
            <label className="text-sm font-medium text-slate-700">Account type *<select className={inputClass + " mt-2"} name="accountType" value={form.accountType} onChange={update}><option value="savings">Savings Account</option><option value="current">Current Account</option><option value="fixed_deposit">Fixed Deposit</option></select></label>
            <label className="text-sm font-medium text-slate-700">Preferred branch<input className={inputClass + " mt-2"} name="preferredBranch" value={form.preferredBranch} onChange={update} maxLength={120} placeholder="City or branch name" /></label>
            <div className="md:col-span-2"><h4 className="font-semibold text-[#071b33]">Residential Address</h4></div>
            <label className="text-sm font-medium text-slate-700 md:col-span-2">Address line 1 *<input className={inputClass + " mt-2"} name="address.line1" value={form.address.line1} onChange={update} maxLength={120} required /></label>
            <label className="text-sm font-medium text-slate-700 md:col-span-2">Address line 2<input className={inputClass + " mt-2"} name="address.line2" value={form.address.line2} onChange={update} maxLength={120} /></label>
            <label className="text-sm font-medium text-slate-700">City *<input className={inputClass + " mt-2"} name="address.city" value={form.address.city} onChange={update} maxLength={80} required /></label>
            <label className="text-sm font-medium text-slate-700">State *<input className={inputClass + " mt-2"} name="address.state" value={form.address.state} onChange={update} maxLength={80} required /></label>
            <label className="text-sm font-medium text-slate-700">PIN / Postal code *<input className={inputClass + " mt-2"} name="address.postalCode" value={form.address.postalCode} onChange={update} maxLength={12} required /></label>
            <label className="text-sm font-medium text-slate-700">Country *<input className={inputClass + " mt-2"} name="address.country" value={form.address.country} onChange={update} maxLength={60} required /></label>
            <div className="md:col-span-2"><label className="flex items-start gap-3 text-sm leading-6 text-slate-600"><input type="checkbox" required className="mt-1 accent-amber-600" /><span>I confirm that the information provided is accurate and agree to be contacted by Paramount Bank regarding this application.</span></label></div>
            <div className="md:col-span-2"><button type="submit" disabled={submitting} className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-amber-600 px-7 py-3.5 font-semibold text-white transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-60">{submitting ? "Submitting..." : "Submit Application"}<ArrowRight size={18} /></button></div>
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
              Choose Your Account
            </p>

            <h2 className="text-3xl font-bold text-[#071b33] md:text-4xl">
              Banking Options for Your Needs
            </h2>

            <p className="mt-4 leading-7 text-slate-600">
              Explore the available account categories and understand their
              general purpose.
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
                    Enquire About Account <ArrowRight size={18} />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Account Opening Process */}
      <section className="bg-slate-50 px-6 py-20 md:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto mb-14 max-w-2xl text-center">
            <p className="mb-4 font-semibold uppercase tracking-widest text-amber-600">
              Simple Process
            </p>

            <h2 className="text-3xl font-bold text-[#071b33] md:text-4xl">
              How to Open an Account
            </h2>

            <p className="mt-4 leading-7 text-slate-600">
              Follow these general steps to understand the account-opening
              process.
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

      {/* Documents */}
      <section className="px-6 py-20 md:py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-12 md:grid-cols-2">
          <div>
            <p className="mb-4 font-semibold uppercase tracking-widest text-amber-600">
              Be Prepared
            </p>

            <h2 className="text-3xl font-bold leading-tight text-[#071b33] md:text-4xl">
              Documents You May Need
            </h2>

            <p className="mt-5 leading-8 text-slate-600">
              The exact documentation depends on the account type and
              applicable banking requirements. The following are general
              examples.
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
              This is an indicative list, not a final document checklist.
              Confirm the exact requirements with the bank.
            </p>
          </div>

          <div className="rounded-3xl bg-gradient-to-br from-[#0b2947] to-[#071b33] p-9 text-white shadow-xl md:p-12">
            <div className="inline-flex rounded-2xl bg-amber-500/15 p-5">
              <FileText size={42} className="text-amber-400" />
            </div>

            <h3 className="mt-8 text-3xl font-bold">
              Keep Your Documents Ready
            </h3>

            <p className="mt-5 leading-8 text-slate-300">
              Make sure your information and supporting documents are
              accurate and up to date before starting the verification
              process.
            </p>

            <div className="mt-8 flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-5">
              <ShieldCheck size={28} className="shrink-0 text-amber-400" />
              <p className="text-sm leading-6 text-slate-300">
                Always submit documents through authorized bank channels.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* What Happens Next */}
      <section className="bg-slate-50 px-6 py-20 md:py-24">
        <div className="mx-auto max-w-5xl text-center">
          <div className="mx-auto inline-flex rounded-2xl bg-amber-50 p-5">
            <ClipboardList size={38} className="text-amber-600" />
          </div>

          <h2 className="mt-7 text-3xl font-bold text-[#071b33] md:text-4xl">
            What Happens After You Apply?
          </h2>

          <p className="mx-auto mt-5 max-w-2xl leading-8 text-slate-600">
            The bank reviews your application and documents, completes
            applicable verification checks, and processes account creation
            according to its policies.
          </p>

          <div className="mt-9 flex flex-wrap justify-center gap-4">
            <div className="flex items-center gap-2 rounded-xl bg-white px-5 py-4 shadow-sm">
              <BadgeCheck className="text-amber-600" size={22} />
              <span className="font-medium text-slate-700">
                Document Verification
              </span>
            </div>

            <div className="flex items-center gap-2 rounded-xl bg-white px-5 py-4 shadow-sm">
              <UserRound className="text-amber-600" size={22} />
              <span className="font-medium text-slate-700">
                Customer Verification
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
            Ready to Start Your Banking Journey?
          </h2>

          <p className="mt-5 leading-7 text-slate-300">
            Contact Paramount Bank to learn about the account-opening process
            and the next steps.
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link
              to="/contact"
              className="rounded-lg bg-amber-500 px-7 py-3.5 font-semibold text-white transition hover:bg-amber-600"
            >
              Contact Us
            </Link>

            <Link
              to="/login/customer"
              className="rounded-lg border border-white/30 px-7 py-3.5 font-semibold text-white transition hover:bg-white/10"
            >
              Customer Login
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
