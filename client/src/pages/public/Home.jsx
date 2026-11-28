import { Link } from "react-router-dom";
import {
  ArrowRight, ShieldCheck, Zap, Headphones, Smartphone,
  Wallet, CreditCard, TrendingUp, LockKeyhole, CheckCircle2
} from "lucide-react";

const highlights = [
  { icon: ShieldCheck, title: "Security Engineering Demo", description: "Explore example security controls in a simulated banking application." },
  { icon: Zap, title: "Workflow Demonstration", description: "Explore simulated account and transaction workflows in a portfolio application." },
  { icon: Headphones, title: "Demo Enquiries", description: "Explore the enquiry workflow included in this portfolio project." },
];

const features = [
  { icon: Wallet, title: "Sample Accounts", description: "View sample account records and simulated balances." },
  { icon: CreditCard, title: "Simulated Transfers", description: "Explore a demonstration transfer workflow using test data only." },
  { icon: Smartphone, title: "Digital Banking Simulation", description: "Explore the responsive interface of this educational project." },
  { icon: TrendingUp, title: "Dashboard Analytics", description: "Review sample transaction and account information in the demo dashboard." },
];

const Home = () => {
  return (
    <div className="overflow-hidden bg-white">
      <section className="relative isolate min-h-[570px] overflow-hidden bg-[#061e46] text-white">
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#041638] via-[#082d66] to-[#1761a6]" />
        <div className="absolute inset-0 -z-10 opacity-20"
          style={{ backgroundImage: "linear-gradient(110deg, transparent 45%, #65b7ff 45.2%, transparent 45.5%), linear-gradient(0deg, transparent 96%, #ffffff 96.3%, transparent 96.6%)", backgroundSize: "100% 100%, 100% 45px" }} />
        <div className="absolute -right-24 bottom-0 -z-10 h-[440px] w-[58%] skew-x-[-18deg] border-l-[10px] border-[#8bbce9]/30 bg-gradient-to-br from-[#1d5790]/70 to-[#061b3b]/90 shadow-2xl">
          <div className="grid h-full grid-cols-6 gap-1 p-4 opacity-50">
            {Array.from({ length: 36 }, (_, i) => (
              <div key={i} className="border border-amber-200/40 bg-gradient-to-br from-amber-200/30 to-slate-950/50" />
            ))}
          </div>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-[#e9a000] via-[#ffd15b] to-[#e9a000]" />

        <div className="mx-auto grid min-h-[570px] max-w-7xl items-center gap-12 px-6 py-20 lg:grid-cols-2">
          <div className="relative z-10 max-w-2xl">
            <p className="text-2xl font-medium text-white sm:text-3xl">Welcome to</p>
            <h1 className="mt-1 text-4xl font-extrabold leading-tight sm:text-5xl lg:text-6xl">
              Paramount <span className="text-[#ffbd35]">Digital Banking Demo</span>
            </h1>
            <p className="mt-5 text-lg text-amber-100 sm:text-2xl">
              An educational project demonstrating digital banking workflows.
            </p>
            <p className="mt-5 max-w-xl leading-7 text-amber-100/80">
              Explore a fictional software project built to demonstrate full-stack engineering,
              role-based application architecture, and simulated financial workflows.
              This is not a real bank or financial service.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link to="/open-account" className="inline-flex items-center gap-2 rounded-xl bg-[#f5b52e] px-7 py-4 font-bold text-[#071d42] shadow-lg transition hover:bg-[#ffd15b]">
                Explore Demo <ArrowRight size={19} />
              </Link>
              <Link to="/services" className="inline-flex items-center gap-2 rounded-xl border border-white/50 px-7 py-4 font-semibold text-white transition hover:bg-white/10">
                Explore Project Modules
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-6 text-sm text-amber-100">
              <span className="flex items-center gap-2"><CheckCircle2 size={18} className="text-[#ffbd35]" /> Demo Environment</span>
              <span className="flex items-center gap-2"><CheckCircle2 size={18} className="text-[#ffbd35]" /> Portfolio Preview</span>
            </div>
          </div>

          <div className="relative z-10 hidden min-h-[330px] items-end justify-center lg:flex">
            <div className="absolute bottom-0 right-0 h-[310px] w-[88%] -skew-x-12 border border-white/30 bg-gradient-to-br from-amber-300/30 via-[#0b3973]/80 to-[#061b3b] shadow-2xl">
              <div className="grid h-full grid-cols-5 gap-2 p-3">
                {Array.from({ length: 25 }, (_, i) => (
                  <div key={i} className="border border-amber-100/30 bg-gradient-to-br from-amber-100/30 to-slate-950/70" />
                ))}
              </div>
            </div>
            <div className="relative mb-16 mr-8 rounded-xl border border-white/20 bg-[#061e46]/80 p-5 shadow-xl backdrop-blur">
              <img src="/logo.svg" alt="Paramount Digital Banking Demo — Educational Portfolio Project" className="w-72" />
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-slate-100 bg-white py-12">
        <div className="mx-auto grid max-w-7xl gap-9 px-6 md:grid-cols-3">
          {highlights.map(({ icon: Icon, title, description }) => (
            <div key={title} className="flex gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-[#b77900]"><Icon size={24} /></div>
              <div><h3 className="font-bold text-slate-900">{title}</h3><p className="mt-2 text-sm leading-6 text-slate-500">{description}</p></div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-slate-50 py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-sm font-bold uppercase tracking-widest text-[#a66c00]">EDUCATIONAL PORTFOLIO PROJECT</span>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">Explore Simulated Banking Workflows</h2>
            <p className="mt-5 leading-7 text-slate-500">Explore sample account management, transaction, approval, and reporting workflows.</p>
          </div>
          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {features.map(({ icon: Icon, title, description }) => (
              <div key={title} className="group rounded-2xl border border-slate-200 bg-white p-7 transition duration-300 hover:-translate-y-2 hover:border-amber-200 hover:shadow-xl">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-[#a66c00] transition group-hover:bg-[#082b63] group-hover:text-white"><Icon size={27} /></div>
                <h3 className="mt-6 text-lg font-bold text-slate-900">{title}</h3>
                <p className="mt-3 text-sm leading-7 text-slate-500">{description}</p>
                <Link to="/services" className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-[#a66c00]">Learn More <ArrowRight size={16} /></Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white px-6 py-20">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-8 rounded-3xl bg-[#082b63] px-8 py-12 text-center text-white sm:px-14 lg:flex-row lg:text-left">
          <div>
            <h2 className="text-3xl font-extrabold">Explore the Software Demo</h2>
            <p className="mt-3 max-w-xl leading-7 text-amber-100">See how a full-stack banking workflow application works. All accounts and transactions are simulated.</p>
          </div>
          <Link to="/open-account" className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#f5b52e] px-7 py-4 font-bold text-[#071d42] transition hover:bg-[#ffd15b]">Explore Demo <ArrowRight size={18} /></Link>
        </div>
      </section>
    </div>
  );
};

export default Home;
