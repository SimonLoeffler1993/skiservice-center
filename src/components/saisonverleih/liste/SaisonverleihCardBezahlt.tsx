import { CheckCircle2, Store, XCircle } from "lucide-react";

type SaisonverleihCardBezahltProps = {
  bezahlt: number | null | undefined;
  // In einer Fremdkasse bezahlt (POS-Connector oder von Hand)
  fremdkasse?: boolean;
};

export default function SaisonverleihCardBezahlt({ bezahlt, fremdkasse }: SaisonverleihCardBezahltProps) {
  // null oder 0 = nicht bezahlt
  const isBezahlt = bezahlt === 1;
  const istFremdkasse = isBezahlt && fremdkasse === true;
  const text = istFremdkasse ? "Bezahlt (Fremdkasse)" : isBezahlt ? "Bezahlt" : "Nicht bezahlt";

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium border ${
        istFremdkasse
          ? "bg-sky-50 text-sky-700 border-sky-200"
          : isBezahlt
            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
            : "bg-red-50 text-red-700 border-red-200"
      }`}
      title={`Bezahlung: ${text}`}
    >
      {istFremdkasse ? (
        <Store className="h-3.5 w-3.5" />
      ) : isBezahlt ? (
        <CheckCircle2 className="h-3.5 w-3.5" />
      ) : (
        <XCircle className="h-3.5 w-3.5" />
      )}
      {text}
    </span>
  );
}
