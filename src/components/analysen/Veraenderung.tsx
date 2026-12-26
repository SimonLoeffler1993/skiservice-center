import { ArrowDown, ArrowRight, ArrowUp } from "lucide-react";

import { cn } from "@/lib/utils";
import { veraenderungText } from "./format";

// Veränderung mit Pfeil und Vorzeichen, die Farbe ist nur zusätzlich
export default function Veraenderung({ anteil, className, wenigerIstBesser = false }: { anteil: number | null; className?: string; wenigerIstBesser?: boolean }) {
    if (anteil === null) return <span className={cn("text-muted-foreground", className)}>–</span>;
    const Pfeil = anteil > 0 ? ArrowUp : anteil < 0 ? ArrowDown : ArrowRight;
    return (
        <span className={cn(
            "inline-flex items-center gap-0.5 whitespace-nowrap tabular-nums",
            anteil === 0 ? "text-muted-foreground" : anteil > 0 !== wenigerIstBesser ? "text-green-700" : "text-red-700",
            className,
        )}>
            <Pfeil className="h-3.5 w-3.5" />
            {veraenderungText(anteil)}
        </span>
    );
}
