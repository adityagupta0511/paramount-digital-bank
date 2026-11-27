
import {
  Home,
  GraduationCap,
  BriefcaseBusiness,
  UserRound,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Clock,
  BadgeIndianRupee,
  HelpCircle,
} from "lucide-react";
import { Link } from "react-router-dom";

const loanTypes = [
  {
    icon: UserRound,
    title: "Personal Loan",
    description:
      "Explore financing options for personal expenses, unexpected needs, and important life events.",
    features: [
      "Flexible usage",
      "Simple enquiry process",
      "Customer-focused assistance",
    ],
  },
  {
    icon: Home,
    title: "Home Loan",
    description:
      "Learn about financing options that can help you plan your journey towards owning a home.",
    features: [
      "Home purchase financing",
      "Property-related guidance",
      "Loan information and assistance",
    ],
  },
  {
    icon: GraduationCap,
    title: "Education Loan",
    description:
      "Explore education financing options designed to support academic and professional aspirations.",
    features: [
      "Higher education financing",
      "Course-related expenses",
      "Education funding guidance",
    ],
  },
  {
    icon: BriefcaseBusiness,
    title: "Business Loan",
    description:
      "Discover financing options for business requirements, expansion plans, and working capital needs.",
    features: [
      "Business funding information",
      "Growth-related financing",
      "Business enquiry assistance",
    ],
  },
];

const benefits = [
  {
    icon: BadgeIndianRupee,
    title: "Financing Options",
    description:
      "Explore different loan categories based on your financial requirements.",
  },
  {
    icon: ShieldCheck,
    title: "Guidance & Support",
    description:
      "Get assistance in understanding loan-related information and requirements.",
  },
  {
    icon: Clock,
    title: "Convenient Enquiry",
    description:
      "Connect with the bank to discuss available financing options.",
  },
];

const faqs = [
  {
    question: "What types of loans are available?",
    answer:
      "You can explore information about personal, home, education, and business loans on this page. Actual availability and terms must be confirmed with the bank.",
  },
  {
    question: "What documents are generally required for a loan?",
    answer:
      "Requirements depend on the loan category and applicant profile. Identity, address, income, and supporting documents may be requested by the bank.",
  },
  {
    question: "How is loan eligibility determined?",
    answer:
      "Eligibility may depend on income, repayment capacity, credit history, existing obligations, and the bank's applicable lending policies.",
  },
  {
    question: "Can I apply for a loan online?",
    answer:
      "This page currently provides loan information only. Online loan application functionality is not available unless supported by a dedicated application process.",
  },
];

export default function Loans() {
  return (
    <main className="bg-white text-slate-800">
      {/* Hero */}
      <section className="relative overflow-hidden bg-[#071b33] px-6 py-24 text-white md:py-32">
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-amber-500/10 blur-3xl" />
        <div className="absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-amber-500/10 blur-3xl" />

        <div className="relative mx-auto max-w-7xl">
          <p className="mb-5 font-semibold uppercase tracking-[0.25em] text-amber-400">
            Loans & Financing
          </p>

          <h1 className="max-w-3xl text-4xl font-bold leading-tight md:text-6xl">
            Take the Next Step Towards Your{" "}
            <span className="text-amber-400">Financial Goals.</span>
          </h1>

          <p className="mt-7 max-w-2xl text-base leading-8 text-slate-300 md:text-lg">
            Explore different financing options for your personal needs,
            education, home ownership, and business plans.
          </p>

          <div className="mt-9 flex flex-wrap gap-4">
            <a
              href="#loan-options"
              className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-7 py-3.5 font-semibold text-white transition hover:bg-amber-600"
            >
              Explore Loan Options <ArrowRight size={18} />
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

      {/* Loan Options */}
      <section id="loan-options" className="scroll-mt-24 px-6 py-20 md:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto mb-14 max-w-2xl text-center">
            <p className="mb-4 font-semibold uppercase tracking-widest text-amber-600">
              Explore Your Options
            </p>

            <h2 className="text-3xl font-bold text-[#071b33] md:text-4xl">
              Find a Loan That Fits Your Needs
            </h2>

            <p className="mt-4 leading-7 text-slate-600">
              Learn about different financing categories and find the
              information relevant to your financial goals.
            </p>
          </div>

          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-4">
            {loanTypes.map((loan) => {
              const Icon = loan.icon;

              return (
                <div
                  key={loan.title}
                  className="group rounded-2xl border border-slate-100 bg-white p-7 shadow-sm transition duration-300 hover:-translate-y-2 hover:border-amber-200 hover:shadow-xl"
                >
                  <div className="mb-6 inline-flex rounded-xl bg-amber-50 p-4 transition group-hover:bg-amber-500">
                    <Icon
                      size={30}
                      className="text-amber-600 transition group-hover:text-white"
                    />
                  </div>

                  <h3 className="text-xl font-bold text-[#071b33]">
                    {loan.title}
                  </h3>

                  <p className="mt-3 min-h-[112px] text-sm leading-7 text-slate-600">
                    {loan.description}
                  </p>

                  <div className="mt-5 space-y-3 border-t border-slate-100 pt-5">
                    {loan.features.map((feature) => (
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

                  <Link
                    to="/contact"
                    className="mt-7 inline-flex items-center gap-2 font-semibold text-amber-700 transition hover:text-amber-800"
                  >
                    Make an Enquiry <ArrowRight size={17} />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="bg-slate-50 px-6 py-20 md:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto mb-14 max-w-2xl text-center">
            <p className="mb-4 font-semibold uppercase tracking-widest text-amber-600">
              Why Explore With Us
            </p>

            <h2 className="text-3xl font-bold text-[#071b33] md:text-4xl">
              Support Throughout Your Journey
            </h2>

            <p className="mt-4 leading-7 text-slate-600">
              Understand your options and get the information you need before
              making a financial decision.
            </p>
          </div>

          <div className="grid gap-7 md:grid-cols-3">
            {benefits.map((benefit) => {
              const Icon = benefit.icon;

              return (
                <div
                  key={benefit.title}
                  className="rounded-2xl border border-slate-100 bg-white p-8 text-center shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className="mx-auto inline-flex rounded-xl bg-amber-50 p-4">
                    <Icon size={32} className="text-amber-600" />
                  </div>

                  <h3 className="mt-6 text-xl font-bold text-[#071b33]">
                    {benefit.title}
                  </h3>

                  <p className="mt-3 text-sm leading-7 text-slate-600">
                    {benefit.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Eligibility Information */}
      <section className="px-6 py-20 md:py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-12 md:grid-cols-2">
          <div>
            <p className="mb-4 font-semibold uppercase tracking-widest text-amber-600">
              Before You Apply
            </p>

            <h2 className="text-3xl font-bold leading-tight text-[#071b33] md:text-4xl">
              Understand Loan Eligibility & Documentation
            </h2>

            <p className="mt-5 leading-8 text-slate-600">
              Loan eligibility and documentation requirements vary according
              to the loan type and the applicant's financial profile.
            </p>

            <div className="mt-8 space-y-4">
              {[
                "Identity and address verification",
                "Income and employment information",
                "Relevant financial documents",
                "Credit history and repayment capacity",
              ].map((item) => (
                <div key={item} className="flex items-start gap-3">
                  <CheckCircle2
                    size={20}
                    className="mt-0.5 shrink-0 text-amber-600"
                  />
                  <span className="text-slate-700">{item}</span>
                </div>
              ))}
            </div>

            <p className="mt-7 text-sm leading-6 text-slate-500">
              These are general examples, not a confirmed document checklist.
              Contact the bank for the exact requirements.
            </p>
          </div>

          <div className="rounded-3xl bg-gradient-to-br from-[#0b2947] to-[#071b33] p-9 text-white shadow-xl md:p-12">
            <div className="inline-flex rounded-2xl bg-amber-500/15 p-5">
              <ShieldCheck size={45} className="text-amber-400" />
            </div>

            <h3 className="mt-8 text-3xl font-bold">
              Make Informed Financial Decisions
            </h3>

            <p className="mt-5 leading-8 text-slate-300">
              Compare your requirements, understand applicable terms, and
              review your repayment capacity before choosing a loan.
            </p>

            <Link
              to="/contact"
              className="mt-8 inline-flex items-center gap-2 rounded-lg bg-amber-500 px-7 py-3.5 font-semibold text-white transition hover:bg-amber-600"
            >
              Contact the Bank <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section className="bg-slate-50 px-6 py-20 md:py-24">
        <div className="mx-auto max-w-4xl">
          <div className="mb-12 text-center">
            <p className="mb-4 font-semibold uppercase tracking-widest text-amber-600">
              Frequently Asked Questions
            </p>

            <h2 className="text-3xl font-bold text-[#071b33] md:text-4xl">
              Loan Related Questions
            </h2>
          </div>

          <div className="space-y-5">
            {faqs.map((faq) => (
              <div
                key={faq.question}
                className="rounded-xl border border-slate-100 bg-white p-6 shadow-sm"
              >
                <div className="flex items-start gap-3">
                  <HelpCircle
                    size={22}
                    className="mt-0.5 shrink-0 text-amber-600"
                  />

                  <div>
                    <h3 className="font-bold text-[#071b33]">
                      {faq.question}
                    </h3>

                    <p className="mt-3 text-sm leading-7 text-slate-600">
                      {faq.answer}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="px-6 py-20 text-center md:py-24">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-3xl font-bold text-[#071b33] md:text-4xl">
            Have Questions About Our Loan Options?
          </h2>

          <p className="mt-5 leading-7 text-slate-600">
            Contact Paramount Bank to learn more about the financing
            information and assistance available.
          </p>

          <Link
            to="/contact"
            className="mt-8 inline-flex items-center gap-2 rounded-lg bg-amber-600 px-7 py-3.5 font-semibold text-white transition hover:bg-amber-700"
          >
            Get in Touch <ArrowRight size={18} />
          </Link>
        </div>
      </section>
    </main>
  );
}
