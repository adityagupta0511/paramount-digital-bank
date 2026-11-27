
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
  AlertCircle,
  Loader2,
} from "lucide-react";
import { Link } from "react-router-dom";
import api from "../../services/api";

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
    description: "For project-related questions only",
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
      "Demo users can explore the simulated customer dashboard with test credentials only.",
  },
  {
    question: "How can I get help with a transaction?",
    answer:
      "This project has no real banking support channel. Never share real credentials, OTPs, or financial details.",
  },
  {
    question: "Can I open a real bank account?",
    answer:
      "The application page demonstrates a simulated account-request workflow only.",
  },
  {
    question: "Is customer support available?",
    answer:
      "You can submit a project-related demo enquiry using this form.",
  },
];

const initialForm = {
  name: "",
  email: "",
  phone: "",
  subject: "",
  message: "",
};

export default function Contact() {
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState({
    type: "",
    message: "",
  });

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    if (feedback.message) {
      setFeedback({ type: "", message: "" });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: "", message: "" });

    setLoading(true);

    try {
      const response = await api.post("/contact", form);

      setFeedback({
        type: "success",
        message:
          response.data?.message ||
          "Your enquiry has been submitted successfully.",
      });

      setForm(initialForm);
    } catch (error) {
      setFeedback({
        type: "error",
        message:
          error.response?.data?.message ||
          "Unable to submit your enquiry. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="bg-white text-slate-800">
      {/* Hero */}
      <section className="relative overflow-hidden bg-[#071b33] px-6 py-24 text-white md:py-28">
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-amber-500/10 blur-3xl" />
        <div className="absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-amber-500/10 blur-3xl" />

        <div className="relative mx-auto max-w-7xl">
          <p className="mb-5 font-semibold uppercase tracking-[0.25em] text-amber-400">
            Project Enquiry
          </p>

          <h1 className="max-w-3xl text-4xl font-bold leading-tight md:text-6xl">
            We're Here to <span className="text-amber-400">Help You.</span>
          </h1>

          <p className="mt-7 max-w-2xl text-base leading-8 text-slate-300 md:text-lg">
            Have a question about this portfolio project? Send
            a demo enquiry. This is not a bank support channel.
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
              Customer Login
            </Link>
          </div>
        </div>
      </section>

      {/* Project Information */}
      <section
        id="contact-information"
        className="scroll-mt-24 px-6 py-20 md:py-24"
      >
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto mb-14 max-w-2xl text-center">
            <p className="mb-4 font-semibold uppercase tracking-widest text-amber-600">
              Get in Touch
            </p>

            <h2 className="text-3xl font-bold text-[#071b33] md:text-4xl">
              Project Information
            </h2>

            <p className="mt-4 leading-7 text-slate-600">
              This page is for questions about the software demonstration only.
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

      {/* Contact Form */}
      <section
        id="contact-form"
        className="bg-slate-50 px-6 py-20 md:py-24"
      >
        <div className="mx-auto grid max-w-7xl items-start gap-12 lg:grid-cols-2">
          <div>
            <p className="mb-4 font-semibold uppercase tracking-widest text-amber-600">
              Send an Enquiry
            </p>

            <h2 className="text-3xl font-bold leading-tight text-[#071b33] md:text-4xl">
              Questions About the Project?
            </h2>

            <p className="mt-5 leading-8 text-slate-600">
              Complete the form with your contact information and enquiry.
              Your demo enquiry will be stored for project demonstration purposes. Do not include sensitive information.
            </p>

            <div className="mt-8 space-y-5">
              <div className="flex items-start gap-4">
                <div className="rounded-xl bg-amber-50 p-3">
                  <Headphones size={23} className="text-amber-600" />
                </div>

                <div>
                  <h3 className="font-bold text-[#071b33]">
                    Banking Assistance
                  </h3>
                  <p className="mt-1 text-sm leading-6 text-slate-600">
                    Submit questions about this educational application only.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="rounded-xl bg-amber-50 p-3">
                  <MessageSquare size={23} className="text-amber-600" />
                </div>

                <div>
                  <h3 className="font-bold text-[#071b33]">
                    Account Support
                  </h3>
                  <p className="mt-1 text-sm leading-6 text-slate-600">
                    Demo users can explore the simulated dashboard with test credentials.
                  </p>
                </div>
              </div>
            </div>

            <Link
              to="/login/customer"
              className="mt-9 inline-flex items-center gap-2 rounded-lg bg-amber-600 px-7 py-3.5 font-semibold text-white transition hover:bg-amber-700"
            >
              Go to Customer Portal <ArrowRight size={18} />
            </Link>
          </div>

          {/* Form */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-lg sm:p-9">
            <h3 className="text-2xl font-bold text-[#071b33]">
              Send a Project Enquiry
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Use fictional test details only. Do not include passwords, OTPs, account numbers, or sensitive information.
            </p>

            {feedback.message && (
              <div
                role="alert"
                aria-live="polite"
                className={`mt-6 flex items-start gap-3 rounded-xl border p-4 text-sm ${
                  feedback.type === "success"
                    ? "border-green-200 bg-green-50 text-green-800"
                    : "border-red-200 bg-red-50 text-red-800"
                }`}
              >
                {feedback.type === "success" ? (
                  <CheckCircle2 size={20} className="shrink-0" />
                ) : (
                  <AlertCircle size={20} className="shrink-0" />
                )}

                <p>{feedback.message}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-7 space-y-5">
              <div>
                <label
                  htmlFor="contact-name"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Full Name
                </label>

                <input
                  id="contact-name"
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  minLength={2}
                  maxLength={100}
                  autoComplete="name"
                  required
                  placeholder="Enter your full name"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-amber-600 focus:ring-2 focus:ring-amber-100"
                />
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="contact-email"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Email Address
                  </label>

                  <input
                    id="contact-email"
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    maxLength={254}
                    autoComplete="email"
                    required
                    placeholder="demo@example.com"
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-amber-600 focus:ring-2 focus:ring-amber-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-phone"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Phone Number
                  </label>

                  <input
                    id="contact-phone"
                    type="tel"
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    minLength={7}
                    maxLength={20}
                    autoComplete="tel"
                    required
                    placeholder="Enter phone number"
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-amber-600 focus:ring-2 focus:ring-amber-100"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="contact-subject"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Subject
                </label>

                <input
                  id="contact-subject"
                  type="text"
                  name="subject"
                  value={form.subject}
                  onChange={handleChange}
                  minLength={3}
                  maxLength={120}
                  required
                  placeholder="What is your enquiry about?"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-amber-600 focus:ring-2 focus:ring-amber-100"
                />
              </div>

              <div>
                <label
                  htmlFor="contact-message"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Message
                </label>

                <textarea
                  id="contact-message"
                  name="message"
                  value={form.message}
                  onChange={handleChange}
                  minLength={10}
                  maxLength={2000}
                  rows={5}
                  required
                  placeholder="Write your message here..."
                  className="w-full resize-y rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-amber-600 focus:ring-2 focus:ring-amber-100"
                />
                <p className="mt-1 text-right text-xs text-slate-400">
                  {form.message.length}/2000
                </p>
              </div>

              <p className="text-xs leading-5 text-slate-500">
                Do not include passwords, OTPs, PINs, card details or other
                sensitive banking information in this form.
              </p>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-600 px-6 py-3.5 font-semibold text-white transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 size={19} className="animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Send size={18} />
                    Submit Enquiry
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section className="px-6 py-20 md:py-24">
        <div className="mx-auto max-w-4xl">
          <div className="mb-12 text-center">
            <p className="mb-4 font-semibold uppercase tracking-widest text-amber-600">
              Need More Information?
            </p>

            <h2 className="text-3xl font-bold text-[#071b33] md:text-4xl">
              Frequently Asked Questions
            </h2>

            <p className="mt-4 leading-7 text-slate-600">
              Here are some common banking-related questions.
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
