
import {
  Wallet,
  CreditCard,
  ArrowLeftRight,
  Smartphone,
  History,
  ShieldCheck,
  Landmark,
  Users,
  Headphones,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import { Link } from "react-router-dom";

const services = [
  {
    icon: Wallet,
    title: "Sample Account Management",
    description:
      "The source project includes fictional account records and simulated balances for local testing.",
    features: ["Account balance overview", "Transaction tracking", "Easy account access"],
  },
  {
    icon: Landmark,
    title: "Sample Account Records",
    description:
      "Explore account categories and sample account-management workflows.",
    features: ["Account management", "Transaction records", "Illustrative interface"],
  },
  {
    icon: ArrowLeftRight,
    title: "Simulated Transfers",
    description:
      "The source project demonstrates transfer logic using fictional accounts and sample balances.",
    features: ["Account-to-account transfers", "Beneficiary management", "Transfer history"],
  },
  {
    icon: CreditCard,
    title: "Illustrative Card UI",
    description:
      "View a sample card-related interface. No real cards or payment services are provided.",
    features: ["Card service information", "Sample payment UI", "Card assistance"],
  },
  {
    icon: Smartphone,
    title: "Role-Based Dashboards",
    description:
      "The source code contains separate administrator, employee, and customer dashboards. Public sign-in is disabled.",
    features: ["Role-based route design", "Simulated transaction logic", "Customer portal source"],
  },
  {
    icon: History,
    title: "Transaction History",
    description:
      "Review sample transaction records, filters, and transaction details.",
    features: ["Transaction records", "Credit and debit details", "Transaction filters"],
  },
  {
    icon: ShieldCheck,
    title: "Authentication & Access Control",
    description:
      "The private/local application source demonstrates authentication, role-based authorization, CSRF protection, and protected routes.",
    features: ["Protected application routes", "Role-based access", "Authentication controls in source"],
  },
  {
    icon: Users,
    title: "Account Management",
    description:
      "Explore sample account information, profile settings, and supported workflows.",
    features: ["Account information", "Profile management", "Account activity"],
  },
];

export default function Services() {
  return (
    <main className="bg-white text-slate-800">
      {/* Hero */}
      <section className="relative overflow-hidden bg-[#071b33] px-6 py-24 text-white md:py-28">
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-amber-500/10 blur-3xl" />
        <div className="absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-amber-500/10 blur-3xl" />

        <div className="relative mx-auto max-w-7xl">
          <p className="mb-5 font-semibold uppercase tracking-[0.25em] text-amber-400">
            Simulated Application Modules
          </p>

          <h1 className="max-w-3xl text-4xl font-bold leading-tight md:text-6xl">
            Software Modules for{" "}
            <span className="text-amber-400">Portfolio Demonstration.</span>
          </h1>

          <p className="mt-7 max-w-2xl text-base leading-8 text-slate-300 md:text-lg">
            Explore a full-stack educational application demonstrating account management, simulated transfers, and transaction history.
          </p>

          <div className="mt-9 flex flex-wrap gap-4">
            <Link
              to="/about"
              className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-7 py-3.5 font-semibold text-white transition hover:bg-amber-600"
            >
              View Project Overview <ArrowRight size={18} />
            </Link>

            <Link
              to="/about"
              className="rounded-lg border border-white/30 px-7 py-3.5 font-semibold text-white transition hover:bg-white/10"
            >
              About Us
            </Link>
          </div>
        </div>
      </section>

      {/* Services */}
      <section className="px-6 py-20 md:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto mb-14 max-w-2xl text-center">
            <p className="mb-4 font-semibold uppercase tracking-widest text-amber-600">
              Project Modules
            </p>

            <h2 className="text-3xl font-bold text-[#071b33] md:text-4xl">
              Explore Simulated Application Modules
            </h2>

            <p className="mt-4 leading-7 text-slate-600">
              Review the sample features included in this educational
              portfolio application.
            </p>
          </div>

          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-4">
            {services.map((service) => {
              const Icon = service.icon;

              return (
                <div
                  key={service.title}
                  className="group rounded-2xl border border-slate-100 bg-white p-7 shadow-sm transition duration-300 hover:-translate-y-2 hover:border-amber-200 hover:shadow-xl"
                >
                  <div className="mb-6 inline-flex rounded-xl bg-amber-50 p-4 transition group-hover:bg-amber-500">
                    <Icon
                      size={29}
                      className="text-amber-600 transition group-hover:text-white"
                    />
                  </div>

                  <h3 className="text-xl font-bold text-[#071b33]">
                    {service.title}
                  </h3>

                  <p className="mt-3 min-h-[100px] text-sm leading-7 text-slate-600">
                    {service.description}
                  </p>

                  <div className="mt-5 space-y-3 border-t border-slate-100 pt-5">
                    {service.features.map((feature) => (
                      <div
                        key={feature}
                        className="flex items-start gap-2 text-sm text-slate-600"
                      >
                        <CheckCircle2
                          size={17}
                          className="mt-0.5 shrink-0 text-amber-600"
                        />
                        <span>{feature}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="bg-slate-50 px-6 py-20 md:py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-12 md:grid-cols-2">
          <div>
            <p className="mb-4 font-semibold uppercase tracking-widest text-amber-600">
              Why This Project
            </p>

            <h2 className="text-3xl font-bold leading-tight text-[#071b33] md:text-4xl">
              Explore the Application Architecture
            </h2>

            <p className="mt-5 leading-8 text-slate-600">
              This portfolio project demonstrates how account-management
              and transaction workflows can be implemented in a full-stack application.
            </p>

            <div className="mt-8 space-y-5">
              {[
                ["Convenience", "Review the public project overview and module descriptions."],
                ["Transparency", "Understand how sample records and transaction views are structured."],
                ["Account Control", "Explore the role-based profile and account-management code."],
                ["Customer Focus", "A software interface designed to demonstrate common application patterns."],
              ].map(([title, description]) => (
                <div key={title} className="flex gap-4">
                  <div className="mt-1 rounded-full bg-amber-100 p-2">
                    <CheckCircle2 size={20} className="text-amber-700" />
                  </div>

                  <div>
                    <h3 className="font-bold text-[#071b33]">{title}</h3>
                    <p className="mt-1 text-sm leading-6 text-slate-600">
                      {description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl bg-gradient-to-br from-[#0b2947] to-[#071b33] p-9 text-white shadow-xl md:p-12">
            <div className="inline-flex rounded-2xl bg-amber-500/15 p-5">
              <Landmark size={45} className="text-amber-400" />
            </div>

            <h3 className="mt-8 text-3xl font-bold">
              Role-Based Application Modules
            </h3>

            <p className="mt-5 leading-8 text-slate-300">
              The source code includes separate administrator, employee, and
              customer portals. Sign-in is intentionally disabled on this public
              portfolio deployment; use the project documentation to run the
              complete application locally with synthetic data.
            </p>

            <Link
              to="/about"
              className="mt-8 inline-flex items-center gap-2 rounded-lg bg-amber-500 px-7 py-3.5 font-semibold text-white transition hover:bg-amber-600"
            >
              View Project Overview <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-6 py-20 text-center md:py-24">
        <div className="mx-auto max-w-3xl">
          <div className="mx-auto mb-6 inline-flex rounded-2xl bg-amber-50 p-5">
            <Headphones size={38} className="text-amber-600" />
          </div>

          <h2 className="text-3xl font-bold text-[#071b33] md:text-4xl">
            Want to Explore the Project?
          </h2>

          <p className="mt-5 leading-7 text-slate-600">
            Review the architecture, technology stack, and simulated modules
            included in this educational software project.
          </p>

          <Link
            to="/contact"
            className="mt-8 inline-flex items-center gap-2 rounded-lg bg-amber-600 px-7 py-3.5 font-semibold text-white transition hover:bg-amber-700"
          >
            Contact Us <ArrowRight size={18} />
          </Link>
        </div>
      </section>
    </main>
  );
}
