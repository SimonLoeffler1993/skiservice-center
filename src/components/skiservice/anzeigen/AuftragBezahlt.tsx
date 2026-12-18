import { Badge } from "@/components/ui/badge"
import { CircleCheck, CircleX, Store } from "lucide-react"
import { cn } from "@/lib/utils"

type AuftragBezahltProps = {
  bezahlt: string | null | undefined
  // In einer Fremdkasse bezahlt (POS-Connector oder von Hand)
  fremdkasse?: boolean
  className?: string
}

export function AuftragBezahlt({ bezahlt, fremdkasse, className }: AuftragBezahltProps) {
  const istBezahlt = bezahlt === "ja"
  const istFremdkasse = istBezahlt && fremdkasse === true

  return (
    <Badge
      variant="outline"
      className={cn(
        "gap-1",
        istFremdkasse
          ? "border-sky-300 bg-sky-50 text-sky-700"
          : istBezahlt
            ? "border-green-300 bg-green-50 text-green-700"
            : "border-red-300 bg-red-50 text-red-700",
        className
      )}
    >
      {istFremdkasse ? (
        <Store className="h-3 w-3" />
      ) : istBezahlt ? (
        <CircleCheck className="h-3 w-3" />
      ) : (
        <CircleX className="h-3 w-3" />
      )}
      {istFremdkasse ? "Bezahlt (Fremdkasse)" : istBezahlt ? "Bezahlt" : "Nicht bezahlt"}
    </Badge>
  )
}
