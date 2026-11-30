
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
    title: "Savings Account",
    description:
      "Manage your everyday savings with convenient account access and a clear view of your available balance.",
    features: ["Account balance overview", "Transaction tracking", "Easy account access"],
  },
  {
    icon: Landmark,
    title: "Current Account",
    description:
      "A banking account option designed for customers who need to manage regular financial transactions.",
    features: ["Account management", "Transaction records", "Convenient banking"],
  },
  {
    icon: ArrowLeftRight,
    title: "Money Transfers",
    description:
      "Transfer funds between eligible bank accounts through a simple and convenient digital experience.",
    features: ["Account-to-account transfers", "Beneficiary management", "Transfer history"],
  },
  {
    icon: CreditCard,
    title: "Debit Card Services",
    description:
      "Explore debit card-related banking services and manage your card requirements through the bank.",
    features: ["Card service information", "Convenient payments", "Card assistance"],
  },
  {
    icon: Smartphone,
    title: "Online Banking",
    description:
      "Access important banking features through a convenient online banking experience.",
    features: ["Online account access", "Digital transactions", "Customer dashboard"],
  },
  {
    icon: History,
    title: "Transaction History",
    description:
      "Review your account activity and keep track of your financial transactions.",
    features: ["Transaction records", "Credit and debit details", "Transaction filters"],
  },
  {
    icon: ShieldCheck,
    title: "Secure Banking",
    description:
      "Banking processes designed with account security and responsible access management in mind.",
    features: ["Protected account access", "Role-based access", "Secure authentication"],
  },
  {
    icon: Users,
    title: "Account Management",
    description:
      "View your banking information and manage supported account-related activities.",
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
            Our Banking Services
          </p>

          <h1 className="max-w-3xl text-4xl font-bold leading-tight md:text-6xl">
            Banking Services for Your{" "}
            <span className="text-amber-400">Everyday Needs.</span>
          </h1>

          <p className="mt-7 max-w-2xl text-base leading-8 text-slate-300 md:text-lg">
            Discover convenient banking features designed to help you manage
            accounts, transfer funds, and stay informed about your finances.
          </p>

          <div className="mt-9 flex flex-wrap gap-4">
            <Link
              to="/login/customer"
              className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-7 py-3.5 font-semibold text-white transition hover:bg-amber-600"
            >
              Customer Login <ArrowRight size={18} />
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
              What We Offer
            </p>

            <h2 className="text-3xl font-bold text-[#071b33] md:text-4xl">
              Explore Our Banking Services
            </h2>

            <p className="mt-4 leading-7 text-slate-600">
              Find banking features that help make your everyday financial
              activities more convenient.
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
              Why Paramount Bank
            </p>

            <h2 className="text-3xl font-bold leading-tight text-[#071b33] md:text-4xl">
              A Convenient Way to Manage Your Banking
            </h2>

            <p className="mt-5 leading-8 text-slate-600">
              Our digital banking platform brings essential account
              management and transaction features together in one place.
            </p>

            <div className="mt-8 space-y-5">
              {[
                ["Convenience", "Access supported banking features online."],
                ["Transparency", "Review account activity and transaction records."],
                ["Account Control", "Manage your profile and eligible banking activities."],
                ["Customer Focus", "A banking experience designed around customer needs."],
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
              Your Banking, Your Way
            </h3>

            <p className="mt-5 leading-8 text-slate-300">
              Sign in to your customer portal to explore available account
              features, check transactions, manage beneficiaries, and access
              supported banking services.
            </p>

            <Link
              to="/login/customer"
              className="mt-8 inline-flex items-center gap-2 rounded-lg bg-amber-500 px-7 py-3.5 font-semibold text-white transition hover:bg-amber-600"
            >
              Access Customer Portal <ArrowRight size={18} />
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
            Need Help Choosing a Service?
          </h2>

          <p className="mt-5 leading-7 text-slate-600">
            Get in touch with Paramount Bank to learn more about the banking
            services available to you.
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
