
import {
  ShieldCheck,
  Target,
  Eye,
  HeartHandshake,
  Users,
  TrendingUp,
  LockKeyhole,
  Headphones,
  Landmark,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";
import { Link } from "react-router-dom";

const values = [
  {
    icon: ShieldCheck,
    title: "Trust & Security",
    description:
      "We prioritize the safety of your money and personal information through secure banking practices.",
  },
  {
    icon: HeartHandshake,
    title: "Customer First",
    description:
      "Our customers are at the heart of everything we do. We aim to make every banking experience simple.",
  },
  {
    icon: TrendingUp,
    title: "Innovation",
    description:
      "We embrace modern technology to make banking more convenient, accessible, and efficient.",
  },
  {
    icon: Users,
    title: "Transparency",
    description:
      "We believe in honest communication, responsible banking, and building long-term relationships.",
  },
];

const features = [
  "Convenient digital banking experience",
  "Secure account and transaction management",
  "Dedicated customer support",
  "Simple and transparent banking services",
];

export default function About() {
  return (
    <main className="bg-white text-slate-800">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#071b33] px-6 py-24 text-white md:py-32">
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-amber-500/10 blur-3xl" />
        <div className="absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-amber-500/10 blur-3xl" />

        <div className="relative mx-auto max-w-7xl">
          <p className="mb-5 font-semibold uppercase tracking-[0.25em] text-amber-400">
            About Paramount Bank
          </p>

          <h1 className="max-w-3xl text-4xl font-bold leading-tight md:text-6xl">
            Banking Built on <span className="text-amber-400">Trust.</span>
            <br />
            Designed for Your Future.
          </h1>

          <p className="mt-7 max-w-2xl text-base leading-8 text-slate-300 md:text-lg">
            We believe banking should be simple, secure, and accessible.
            Paramount Bank aims to bring convenience and confidence to your
            everyday financial journey.
          </p>

          <div className="mt-9">
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-7 py-3.5 font-semibold text-white transition hover:bg-amber-600"
            >
              Get in Touch <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>

      {/* Introduction */}
      <section className="px-6 py-20 md:py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-14 md:grid-cols-2">
          <div>
            <p className="mb-4 font-semibold uppercase tracking-widest text-amber-600">
              Who We Are
            </p>

            <h2 className="text-3xl font-bold leading-tight text-[#071b33] md:text-4xl">
              Making Banking Simpler for Everyone
            </h2>

            <p className="mt-6 leading-8 text-slate-600">
              Paramount Bank is a modern banking platform designed to make
              essential banking services convenient and accessible. From
              managing accounts to tracking transactions, our goal is to
              provide a smooth digital banking experience.
            </p>

            <p className="mt-4 leading-8 text-slate-600">
              We focus on customer convenience, responsible banking practices,
              and technology-driven solutions that help customers manage
              their financial activities with confidence.
            </p>

            <div className="mt-8 space-y-4">
              {features.map((feature) => (
                <div key={feature} className="flex items-start gap-3">
                  <CheckCircle2
                    className="mt-0.5 shrink-0 text-amber-600"
                    size={21}
                  />
                  <span className="text-slate-700">{feature}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="relative">
            <div className="absolute -right-4 -top-4 h-full w-full rounded-2xl border-2 border-amber-500/30" />

            <div className="relative flex min-h-[350px] flex-col items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-[#0b2947] to-[#071b33] p-10 text-center text-white shadow-xl">
              <div className="mb-7 rounded-2xl bg-amber-500/15 p-6">
                <Landmark size={65} className="text-amber-400" />
              </div>

              <h3 className="text-3xl font-bold">Paramount Bank</h3>

              <p className="mt-4 max-w-sm leading-7 text-slate-300">
                Your financial journey deserves confidence, convenience, and
                care.
              </p>

              <div className="mt-8 h-1 w-20 rounded-full bg-amber-400" />
            </div>
          </div>
        </div>
      </section>

      {/* Mission and Vision */}
      <section className="bg-slate-50 px-6 py-20 md:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto mb-14 max-w-2xl text-center">
            <p className="mb-4 font-semibold uppercase tracking-widest text-amber-600">
              Our Purpose
            </p>
            <h2 className="text-3xl font-bold text-[#071b33] md:text-4xl">
              Mission & Vision
            </h2>
            <p className="mt-4 leading-7 text-slate-600">
              Our purpose is to create a banking experience that puts
              convenience, trust, and customer needs first.
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-100 bg-white p-9 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
              <div className="mb-6 inline-flex rounded-xl bg-amber-50 p-4">
                <Target size={32} className="text-amber-600" />
              </div>

              <h3 className="text-2xl font-bold text-[#071b33]">
                Our Mission
              </h3>

              <p className="mt-4 leading-8 text-slate-600">
                To make everyday banking simpler and more convenient through
                customer-focused services, secure processes, and accessible
                digital solutions.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-white p-9 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
              <div className="mb-6 inline-flex rounded-xl bg-amber-50 p-4">
                <Eye size={32} className="text-amber-600" />
              </div>

              <h3 className="text-2xl font-bold text-[#071b33]">
                Our Vision
              </h3>

              <p className="mt-4 leading-8 text-slate-600">
                To build a trusted, technology-driven banking platform where
                customers can manage their financial needs with confidence and
                ease.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Core Values */}
      <section className="px-6 py-20 md:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto mb-14 max-w-2xl text-center">
            <p className="mb-4 font-semibold uppercase tracking-widest text-amber-600">
              What We Believe In
            </p>

            <h2 className="text-3xl font-bold text-[#071b33] md:text-4xl">
              Our Core Values
            </h2>

            <p className="mt-4 leading-7 text-slate-600">
              The principles that guide our approach to banking and customer
              relationships.
            </p>
          </div>

          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-4">
            {values.map((value) => {
              const Icon = value.icon;

              return (
                <div
                  key={value.title}
                  className="rounded-2xl border border-slate-100 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:border-amber-200 hover:shadow-lg"
                >
                  <div className="mb-6 inline-flex rounded-xl bg-amber-50 p-4">
                    <Icon size={29} className="text-amber-600" />
                  </div>

                  <h3 className="text-xl font-bold text-[#071b33]">
                    {value.title}
                  </h3>

                  <p className="mt-3 text-sm leading-7 text-slate-600">
                    {value.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Security Section */}
      <section className="bg-[#071b33] px-6 py-20 text-white md:py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-10 md:grid-cols-2">
          <div>
            <p className="mb-4 font-semibold uppercase tracking-widest text-amber-400">
              Your Security Matters
            </p>

            <h2 className="text-3xl font-bold leading-tight md:text-4xl">
              Banking with Confidence and Care
            </h2>

            <p className="mt-6 leading-8 text-slate-300">
              Protecting customer information and maintaining secure banking
              operations are important priorities. We aim to provide a
              dependable environment for managing your banking activities.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-white/5 p-6">
              <LockKeyhole size={32} className="text-amber-400" />
              <h3 className="mt-5 text-lg font-semibold">Secure Banking</h3>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                Security-focused banking processes.
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/5 p-6">
              <Headphones size={32} className="text-amber-400" />
              <h3 className="mt-5 text-lg font-semibold">Customer Support</h3>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                Customer assistance is an important part of our approach.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="px-6 py-20 text-center md:py-24">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-3xl font-bold text-[#071b33] md:text-4xl">
            Let's Build a Better Banking Experience Together
          </h2>

          <p className="mt-5 leading-7 text-slate-600">
            Explore our banking services or get in touch to learn more about
            Paramount Bank.
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link
              to="/services"
              className="rounded-lg bg-amber-600 px-7 py-3.5 font-semibold text-white transition hover:bg-amber-700"
            >
              Explore Services
            </Link>

            <Link
              to="/contact"
              className="rounded-lg border border-slate-300 px-7 py-3.5 font-semibold text-[#071b33] transition hover:border-amber-500 hover:text-amber-600"
            >
              Contact Us
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
