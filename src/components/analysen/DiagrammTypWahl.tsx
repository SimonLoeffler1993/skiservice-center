"use client";

import { ChartBar, ChartColumn, ChartColumnStacked, ChartLine, ChartPie, type LucideIcon } from "lucide-react";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { type DiagrammTyp, DiagrammTypSchema } from "@/types/analysentypes";

const TYPEN: Record<DiagrammTyp, { titel: string; icon: LucideIcon }> = {
    saeulen: { titel: "Säulen", icon: ChartColumn },
    balken: { titel: "Balken waagerecht", icon: ChartBar },
    gestapelt: { titel: "Säulen gestapelt", icon: ChartColumnStacked },
    linie: { titel: "Linie", icon: ChartLine },
    kreis: { titel: "Kreis", icon: ChartPie },
};

export default function DiagrammTypWahl({ typ, typen = DiagrammTypSchema.options, onTyp }: {
    typ: DiagrammTyp;
    // Angebotene Typen, sonst alle
    typen?: readonly DiagrammTyp[];
    onTyp: (typ: DiagrammTyp) => void;
}) {
    return (
        <Select value={typ} onValueChange={(wert) => onTyp(DiagrammTypSchema.parse(wert))}>
            <SelectTrigger aria-label="Diagrammtyp" className="min-w-52 bg-background data-[size=default]:h-10"><SelectValue /></SelectTrigger>
            <SelectContent>
                {typen.map((t) => {
                    const { titel, icon: Icon } = TYPEN[t];
                    return <SelectItem key={t} value={t} className="min-h-10"><Icon /> {titel}</SelectItem>;
                })}
            </SelectContent>
        </Select>
    );
}
