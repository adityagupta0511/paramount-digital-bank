import { Info } from "lucide-react";

// Honest, always-visible notice: this is a demonstration project, not a real bank.
// It also tells visitors (and Google's reviewers) that the site is not trying to collect real details.
const TEXT = "Demonstration project - not a real bank. Please do not enter real personal, banking or card details.";

const DemoNotice = ({ variant = "inline" }) =>
  variant === "banner" ? (
    <div role="note" className="bg-amber-50 px-4 py-2 text-center text-xs font-medium text-amber-900 sm:text-sm">
      <Info size={14} className="mr-1.5 inline -mt-0.5" aria-hidden="true" />
      {TEXT}
    </div>
  ) : (
    <div role="note" className="mb-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 sm:text-sm">
      <Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
      <span>{TEXT}</span>
    </div>
  );

export default DemoNotice;
