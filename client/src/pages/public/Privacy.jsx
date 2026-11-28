import { ShieldCheck, Database, Eye, FileText } from "lucide-react";

const sections = [
  {
    icon: Database,
    title: "1. Information entered on this public site",
    content:
      "The public portfolio pages do not ask visitors for real names, email addresses, phone numbers, passwords, OTPs, identity documents, account numbers, or financial details. The sample enquiry and account-category interactions run locally in the browser; their contents are not sent to the application API or saved by this project.",
  },
  {
    icon: ShieldCheck,
    title: "2. Public deployment mode",
    content:
      "This hosted version is a software portfolio showcase. Interactive banking APIs, sign-in, password recovery, account applications, and customer-data endpoints are disabled on the public deployment. The source repository contains the full application for local development with synthetic test data.",
  },
  {
    icon: Eye,
    title: "3. Hosting and technical logs",
    content:
      "The hosting providers may process standard technical information such as IP addresses, request timestamps, browser details, and server logs to deliver and protect the website. Their own privacy policies govern that processing. This project does not add advertising or analytics trackers.",
  },
  {
    icon: FileText,
    title: "4. Safe use of the demonstration",
    content:
      "Do not enter real personal, financial, banking, identity, or authentication information anywhere in this demonstration. All names, accounts, balances, and transactions shown in the software are fictional sample data. This project is not a bank or financial service.",
  },
];

export default function Privacy() {
  return (
    <main className="bg-white text-slate-800">
      <section className="bg-[#071b33] px-6 py-20 text-white md:py-28">
        <div className="mx-auto max-w-7xl">
          <p className="mb-5 font-semibold uppercase tracking-[0.25em] text-amber-400">
            Educational Portfolio Project
          </p>
          <h1 className="text-4xl font-bold md:text-6xl">
            Privacy <span className="text-amber-400">Notice</span>
          </h1>
          <p className="mt-6 max-w-2xl leading-8 text-slate-300">
            This notice explains how the public demonstration website handles information.
          </p>
        </div>
      </section>

      <section className="px-6 py-16">
        <div className="mx-auto max-w-4xl">
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-7">
            <div className="flex items-center gap-3">
              <ShieldCheck size={27} className="text-amber-700" />
              <h2 className="text-xl font-bold text-[#071b33]">Public demo — no real customer service</h2>
            </div>
            <p className="mt-4 leading-8 text-slate-700">
              Paramount Digital Banking Demo is a fictional software portfolio project. It is not a bank, lender, payment provider, or licensed financial institution and is not affiliated with any real financial institution.
            </p>
          </div>
          <div className="mt-8 space-y-5">
            {sections.map((section) => {
              const Icon = section.icon;
              return (
                <article key={section.title} className="rounded-2xl border border-slate-200 bg-white p-7">
                  <div className="flex items-start gap-4">
                    <div className="rounded-xl bg-amber-50 p-3">
                      <Icon size={25} className="text-amber-600" />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-[#071b33]">{section.title}</h2>
                      <p className="mt-3 leading-8 text-slate-600">{section.content}</p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          <p className="mt-8 text-sm leading-7 text-slate-500">
            Last reviewed: November 28, 2026. This notice applies to the public portfolio deployment; hosting-provider processing is subject to the providers’ own policies.
          </p>
        </div>
      </section>
    </main>
  );
}
