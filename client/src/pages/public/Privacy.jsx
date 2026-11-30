
import {
  ShieldCheck,
  LockKeyhole,
  Database,
  UserCheck,
  Eye,
  FileText,
  Mail,
  ArrowRight,
} from "lucide-react";
import { Link } from "react-router-dom";

const sections = [
  {
    icon: Database,
    title: "1. Information We Collect",
    content:
      "The application may collect information required to demonstrate banking operations, including customer details, account information, contact details, and transaction records.",
  },
  {
    icon: LockKeyhole,
    title: "2. How We Use Information",
    content:
      "Information is used to support account management, authentication, transaction processing, customer services, and the functionality of this banking application.",
  },
  {
    icon: ShieldCheck,
    title: "3. Information Security",
    content:
      "The application incorporates security-related mechanisms such as authentication, role-based access control, and protected banking operations. No online system can guarantee absolute security.",
  },
  {
    icon: UserCheck,
    title: "4. Access and User Responsibilities",
    content:
      "Users should keep their login credentials confidential, use authorized access channels, and immediately report suspected unauthorized account activity through the appropriate support channel.",
  },
  {
    icon: Eye,
    title: "5. Information Sharing",
    content:
      "Personal information should only be accessed or shared where necessary for application operations, authorized administrative purposes, or applicable legal requirements.",
  },
  {
    icon: FileText,
    title: "6. Data Retention",
    content:
      "Information may be retained for application functionality, transaction records, auditing, and other legitimate operational purposes. Actual retention periods must be defined by the application owner.",
  },
];

export default function Privacy() {
  return (
    <main className="bg-white text-slate-800">
      {/* Hero */}
      <section className="bg-[#071b33] px-6 py-20 text-white md:py-28">
        <div className="mx-auto max-w-7xl">
          <p className="mb-5 font-semibold uppercase tracking-[0.25em] text-amber-400">
            Legal Information
          </p>

          <h1 className="text-4xl font-bold md:text-6xl">
            Privacy <span className="text-amber-400">Policy</span>
          </h1>

          <p className="mt-6 max-w-2xl leading-8 text-slate-300">
            Learn how information is handled within the Paramount Bank
            demonstration application and understand your responsibilities
            when using its services.
          </p>
        </div>
      </section>

      {/* Introduction */}
      <section className="px-6 py-16">
        <div className="mx-auto max-w-4xl">
          <div className="rounded-2xl border border-amber-100 bg-amber-50/60 p-7">
            <div className="flex items-center gap-3">
              <ShieldCheck size={27} className="text-amber-700" />
              <h2 className="text-xl font-bold text-[#071b33]">
                Your Privacy Matters
              </h2>
            </div>

            <p className="mt-4 leading-8 text-slate-600">
              This Privacy Policy describes the general information-handling
              principles applicable to the Paramount Bank demonstration
              application. It is a project template and should be reviewed
              and customized before any real-world use.
            </p>
          </div>

          <div className="mt-12">
            <h2 className="text-2xl font-bold text-[#071b33]">
              Privacy Policy Overview
            </h2>

            <p className="mt-4 leading-8 text-slate-600">
              We aim to handle information responsibly and provide a
              transparent experience. The following sections explain the
              general principles used to manage information within the
              application.
            </p>
          </div>
        </div>
      </section>

      {/* Policy Sections */}
      <section className="bg-slate-50 px-6 py-16">
        <div className="mx-auto max-w-4xl space-y-6">
          {sections.map((section) => {
            const Icon = section.icon;

            return (
              <article
                key={section.title}
                className="rounded-2xl border border-slate-100 bg-white p-7 shadow-sm"
              >
                <div className="flex items-start gap-4">
                  <div className="rounded-xl bg-amber-50 p-3">
                    <Icon size={25} className="text-amber-600" />
                  </div>

                  <div>
                    <h3 className="text-xl font-bold text-[#071b33]">
                      {section.title}
                    </h3>

                    <p className="mt-3 leading-8 text-slate-600">
                      {section.content}
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* User Safety */}
      <section className="px-6 py-16">
        <div className="mx-auto max-w-4xl">
          <h2 className="text-2xl font-bold text-[#071b33]">
            7. Protecting Your Credentials
          </h2>

          <ul className="mt-6 space-y-4 text-slate-600">
            <li>Never share your password or OTP with anyone.</li>
            <li>Always use the authorized login page.</li>
            <li>Log out after completing your banking activities.</li>
            <li>Report suspicious activity through verified support channels.</li>
          </ul>

          <h2 className="mt-12 text-2xl font-bold text-[#071b33]">
            8. Policy Updates
          </h2>

          <p className="mt-4 leading-8 text-slate-600">
            This policy may be updated as the application evolves. Updated
            information should be published on this page with an appropriate
            revision date.
          </p>

          <div className="mt-12 rounded-2xl bg-[#071b33] p-8 text-white">
            <div className="flex items-center gap-3">
              <Mail className="text-amber-400" size={26} />
              <h3 className="text-xl font-bold">Privacy Questions?</h3>
            </div>

            <p className="mt-4 leading-7 text-slate-300">
              For questions about this demonstration application, use the
              contact information configured by the project owner.
            </p>

            <Link
              to="/contact"
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-amber-500 px-6 py-3 font-semibold text-white transition hover:bg-amber-600"
            >
              Contact Us <ArrowRight size={18} />
            </Link>
          </div>

          <div className="mt-10 border-t border-slate-200 pt-6 text-sm text-slate-500">
            <p>Document: Privacy Policy</p>
            <p className="mt-2">
              Application: Paramount Bank – Demonstration Project
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
