import { useState } from "react";
import {
  Mail,
  Phone,
  MapPin,
  Clock,
  MessageSquare,
  Send,
  Headphones,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import { Link } from "react-router-dom";

const contactInfo = [
  {
    icon: Mail,
    title: "Project Enquiries",
    value: "No customer support",
    description: "Educational project enquiries only",
  },
  {
    icon: Phone,
    title: "Phone Contact",
    value: "Not provided",
    description: "No phone support is available",
  },
  {
    icon: MapPin,
    title: "Project Location",
    value: "Online portfolio project",
    description: "No physical bank branches exist",
  },
  {
    icon: Clock,
    title: "Service Hours",
    value: "Not applicable",
    description: "This is not a financial service",
  },
];

const faqs = [
  {
    question: "How can I access the demo dashboard?",
    answer:
      "The dashboard is part of an educational software project. Access requires authorized demo credentials.",
  },
  {
    question: "Can I make a real transaction?",
    answer:
      "No. All banking operations are intended for software demonstration purposes only.",
  },
  {
    question: "Can I open a real bank account?",
    answer:
      "No. The account page demonstrates a simulated account-request workflow only.",
  },
  {
    question: "Does this project provide customer support?",
    answer:
      "No. This is a portfolio project and does not provide banking or financial services.",
  },
];

const initialForm = {
  subject: "",
  message: "",
};

export default function Contact() {
  const [form, setForm] = useState(initialForm);
  const [submitted, setSubmitted] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setSubmitted(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    // Demonstration only: no API request or data transmission.
    setSubmitted(true);
    setForm(initialForm);
  };

  return (
    <main className="bg-white text-slate-800">
      <section className="relative overflow-hidden bg-[#071b33] px-6 py-24 text-white md:py-28">
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-amber-500/10 blur-3xl" />
        <div className="absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-amber-500/10 blur-3xl" />

        <div className="relative mx-auto max-w-7xl">
          <p className="mb-5 font-semibold uppercase tracking-[0.25em] text-amber-400">
            Project Enquiry
          </p>

          <h1 className="max-w-3xl text-4xl font-bold leading-tight md:text-6xl">
            Questions About the{" "}
            <span className="text-amber-400">Project?</span>
          </h1>

          <p className="mt-7 max-w-2xl text-base leading-8 text-slate-300 md:text-lg">
            Learn more about this educational portfolio project.
            This page is not a bank support channel.
          </p>

          <div className="mt-9 flex flex-wrap gap-4">
            <a
              href="#contact-information"
              className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-7 py-3.5 font-semibold text-white transition hover:bg-amber-600"
            >
              Project Information <ArrowRight size={18} />
            </a>

            <Link
              to="/login/customer"
              className="rounded-lg border border-white/30 px-7 py-3.5 font-semibold text-white transition hover:bg-white/10"
            >
              Demo Login
            </Link>
          </div>
        </div>
      </section>

      <section
        id="contact-information"
        className="scroll-mt-24 px-6 py-20 md:py-24"
      >
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto mb-14 max-w-2xl text-center">
            <p className="mb-4 font-semibold uppercase tracking-widest text-amber-600">
              Project Details
            </p>

            <h2 className="text-3xl font-bold text-[#071b33] md:text-4xl">
              Project Information
            </h2>

            <p className="mt-4 leading-7 text-slate-600">
              This page provides information about the software demonstration only.
            </p>
          </div>

          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-4">
            {contactInfo.map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-slate-100 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:border-amber-200 hover:shadow-lg"
                >
                  <div className="mb-6 inline-flex rounded-xl bg-amber-50 p-4">
                    <Icon size={29} className="text-amber-600" />
                  </div>

                  <h3 className="text-lg font-bold text-[#071b33]">
                    {item.title}
                  </h3>

                  <p className="mt-3 break-words font-semibold text-amber-700">
                    {item.value}
                  </p>

                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section
        id="contact-form"
        className="bg-slate-50 px-6 py-20 md:py-24"
      >
        <div className="mx-auto grid max-w-7xl items-start gap-12 lg:grid-cols-2">
          <div>
            <p className="mb-4 font-semibold uppercase tracking-widest text-amber-600">
              Interactive Demonstration
            </p>

            <h2 className="text-3xl font-bold leading-tight text-[#071b33] md:text-4xl">
              Explore a Sample Enquiry Form
            </h2>

            <p className="mt-5 leading-8 text-slate-600">
              This form demonstrates frontend form handling and validation.
              It does not collect contact details or send information to a server.
            </p>

            <div className="mt-8 space-y-5">
              <div className="flex items-start gap-4">
                <div className="rounded-xl bg-amber-50 p-3">
                  <Headphones size={23} className="text-amber-600" />
                </div>

                <div>
                  <h3 className="font-bold text-[#071b33]">
                    Educational Project
                  </h3>
                  <p className="mt-1 text-sm leading-6 text-slate-600">
                    Built to demonstrate a banking application interface.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="rounded-xl bg-amber-50 p-3">
                  <MessageSquare size={23} className="text-amber-600" />
                </div>

                <div>
                  <h3 className="font-bold text-[#071b33]">
                    Local Form Simulation
                  </h3>
                  <p className="mt-1 text-sm leading-6 text-slate-600">
                    Form interactions happen only in the browser.
                  </p>
                </div>
              </div>
            </div>

            <Link
              to="/login/customer"
              className="mt-9 inline-flex items-center gap-2 rounded-lg bg-amber-600 px-7 py-3.5 font-semibold text-white transition hover:bg-amber-700"
            >
              Explore Demo Login <ArrowRight size={18} />
            </Link>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-lg sm:p-9">
            <h3 className="text-2xl font-bold text-[#071b33]">
              Sample Enquiry
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Demonstration only. Do not enter personal or confidential information.
            </p>

            {submitted && (
              <div
                role="status"
                aria-live="polite"
                className="mt-6 flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800"
              >
                <CheckCircle2 size={20} className="shrink-0" />
                <p>
                  Form demonstration completed. No information was transmitted or stored.
                </p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-7 space-y-5">
              <div>
                <label
                  htmlFor="contact-subject"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Enquiry Category
                </label>

                <select
                  id="contact-subject"
                  name="subject"
                  value={form.subject}
                  onChange={handleChange}
                  required
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none transition focus:border-amber-600 focus:ring-2 focus:ring-amber-100"
                >
                  <option value="">Select a category</option>
                  <option value="Project Overview">Project Overview</option>
                  <option value="Technology Stack">Technology Stack</option>
                  <option value="UI Demonstration">UI Demonstration</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="contact-message"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Sample Message
                </label>

                <textarea
                  id="contact-message"
                  name="message"
                  value={form.message}
                  onChange={handleChange}
                  minLength={10}
                  maxLength={500}
                  rows={5}
                  required
                  placeholder="Write a fictional sample message..."
                  className="w-full resize-y rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-amber-600 focus:ring-2 focus:ring-amber-100"
                />

                <p className="mt-1 text-right text-xs text-slate-400">
                  {form.message.length}/500
                </p>
              </div>

              <p className="text-xs leading-5 text-slate-500">
                This is a local frontend demonstration. Do not enter real names,
                email addresses, phone numbers, passwords, OTPs, PINs, account
                numbers or financial details.
              </p>

              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-600 px-6 py-3.5 font-semibold text-white transition hover:bg-amber-700"
              >
                <Send size={18} />
                Run Form Demo
              </button>
            </form>
          </div>
        </div>
      </section>

      <section className="px-6 py-20 md:py-24">
        <div className="mx-auto max-w-4xl">
          <div className="mb-12 text-center">
            <p className="mb-4 font-semibold uppercase tracking-widest text-amber-600">
              Project Information
            </p>

            <h2 className="text-3xl font-bold text-[#071b33] md:text-4xl">
              Frequently Asked Questions
            </h2>

            <p className="mt-4 leading-7 text-slate-600">
              Information about this educational software project.
            </p>
          </div>

          <div className="space-y-5">
            {faqs.map((faq) => (
              <div
                key={faq.question}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <h3 className="font-bold text-[#071b33]">
                  {faq.question}
                </h3>

                <p className="mt-3 text-sm leading-7 text-slate-600">
                  {faq.answer}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}