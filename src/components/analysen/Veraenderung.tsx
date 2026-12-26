import { ArrowDown, ArrowRight, ArrowUp } from "lucide-react";

import { cn } from "@/lib/utils";
import { veraenderungText } from "./format";

// Veränderung mit Pfeil und Vorzeichen, die Farbe ist nur zusätzlich
export default function Veraenderung({ anteil, className }: { anteil: number | null; className?: string }) {
    if (anteil === null) return <span className={cn("text-muted-foreground", className)}>–</span>;
    const Pfeil = anteil > 0 ? ArrowUp : anteil < 0 ? ArrowDown : ArrowRight;
    return (
        <span className={cn(
            "inline-flex items-center gap-0.5 whitespace-nowrap tabular-nums",
            anteil > 0 ? "text-green-700" : anteil < 0 ? "text-red-700" : "text-muted-foreground",
            className,
        )}>
            <Pfeil className="h-3.5 w-3.5" />
            {veraenderungText(anteil)}
        </span>
    );
}
