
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
    title: "Sample Personal Loan UI",
    description:
      "Illustrative content only. No loan products or offers are available.",
    features: [
      "Sample summary card",
      "Illustrative detail section",
      "Non-functional interface example",
    ],
  },
  {
    icon: Home,
    title: "Sample Home Loan UI",
    description:
      "Illustrative content only. No loan products or offers are available.",
    features: [
      "Sample information layout",
      "Illustrative content block",
      "Non-functional interface example",
    ],
  },
  {
    icon: GraduationCap,
    title: "Sample Education Loan UI",
    description:
      "Illustrative content only. No loan products or offers are available.",
    features: [
      "Sample information layout",
      "Illustrative content block",
      "Non-functional interface example",
    ],
  },
  {
    icon: BriefcaseBusiness,
    title: "Sample Business Loan UI",
    description:
      "Illustrative content only. No loan products or offers are available.",
    features: [
      "Sample information layout",
      "Illustrative content block",
      "Non-functional interface example",
    ],
  },
];

const benefits = [
  {
    icon: BadgeIndianRupee,
    title: "Sample Category Cards",
    description:
      "Review sample cards and content layout in a fictional interface.",
  },
  {
    icon: ShieldCheck,
    title: "No Financial Guidance",
    description:
      "This project does not provide financial guidance or loan services.",
  },
  {
    icon: Clock,
    title: "Frontend-only Example",
    description:
      "No bank or financing provider is connected to this demonstration.",
  },
];

const faqs = [
  {
    question: "What does this sample interface demonstrate?",
    answer:
      "The cards are illustrative UI content only. No loans, credit, or financing are offered.",
  },
  {
    question: "Does this page collect documents?",
    answer:
      "No documents are collected for a loan. This page is only a front-end demonstration.",
  },
  {
    question: "Does this page assess eligibility?",
    answer:
      "No eligibility assessment or credit check is performed by this application.",
  },
  {
    question: "Can I apply for a loan here?",
    answer:
      "No loan application, eligibility assessment, or financing service is available. This page contains sample interface content only.",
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
            Illustrative UI Module
          </p>

          <h1 className="max-w-3xl text-4xl font-bold leading-tight md:text-6xl">
            Explore a Sample{" "}
            <span className="text-amber-400">Loan Information Interface.</span>
          </h1>

          <p className="mt-7 max-w-2xl text-base leading-8 text-slate-300 md:text-lg">
            This page is an illustrative interface for a banking software portfolio project. It does not offer
            loans, credit, or financial advice.
          </p>

          <div className="mt-9 flex flex-wrap gap-4">
            <a
              href="#loan-options"
              className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-7 py-3.5 font-semibold text-white transition hover:bg-amber-600"
            >
              View Sample Loan Categories <ArrowRight size={18} />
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
              SAMPLE UI CONTENT
            </p>

            <h2 className="text-3xl font-bold text-[#071b33] md:text-4xl">
              Illustrative Loan UI Categories
            </h2>

            <p className="mt-4 leading-7 text-slate-600">
              Review sample card layouts used to demonstrate how a financial-category interface can be presented. No products, offers, eligibility checks, or applications are available.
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
              Review illustrative interface components. This page does not provide
              financial advice or connect to a lender.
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
              Illustrative Eligibility UI
            </h2>

            <p className="mt-5 leading-8 text-slate-600">
              This section demonstrates how informational content can be displayed.
              No eligibility checks or credit assessments are performed.
            </p>

            <div className="mt-8 space-y-4">
              {[
                "Sample information panel",
                "Illustrative status indicators",
                "Example document checklist UI",
                "No real credit or eligibility checks",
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
              These are illustrative interface elements only. No bank or lender is connected.
            </p>
          </div>

          <div className="rounded-3xl bg-gradient-to-br from-[#0b2947] to-[#071b33] p-9 text-white shadow-xl md:p-12">
            <div className="inline-flex rounded-2xl bg-amber-500/15 p-5">
              <ShieldCheck size={45} className="text-amber-400" />
            </div>

            <h3 className="mt-8 text-3xl font-bold">
              Explore the UI Demonstration
            </h3>

            <p className="mt-5 leading-8 text-slate-300">
              This section is sample content for a portfolio project. No financial
              decisions, loan applications, or credit checks are supported.
            </p>

            <Link
              to="/contact"
              className="mt-8 inline-flex items-center gap-2 rounded-lg bg-amber-500 px-7 py-3.5 font-semibold text-white transition hover:bg-amber-600"
            >
              Project Details <ArrowRight size={18} />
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
              Sample UI Questions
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
            Questions About This Sample UI?
          </h2>

          <p className="mt-5 leading-7 text-slate-600">
            This page is an illustrative interface only. No financing or financial assistance is available.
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
