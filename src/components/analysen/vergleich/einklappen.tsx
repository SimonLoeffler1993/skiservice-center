"use client";

import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from "lucide-react";
import { createContext, useContext } from "react";

import { cn } from "@/lib/utils";
import type { Seite } from "./Paar";

export const SEITEN = ["links", "rechts"] as const;
export type SeitenName = (typeof SEITEN)[number];

type Einklappen = {
    // Höchstens eine Seite, damit immer eine Saison zu sehen ist
    eingeklappt: SeitenName | null;
    umschalten: (seite: SeitenName) => void;
};

export const EinklappenContext = createContext<Einklappen>({ eingeklappt: null, umschalten: () => {} });
export const useEinklappen = () => useContext(EinklappenContext);

// Die sichtbaren Seiten: nach ihnen richten sich Skala, Reihen und Zeilen
export function offeneSeiten(links: Seite | null, rechts: Seite, eingeklappt: SeitenName | null): Seite[] {
    if (!links || eingeklappt === "links") return [rechts];
    return eingeklappt === "rechts" ? [links] : [links, rechts];
}

// Zwei Hälften, oder ein schmaler Streifen am Rand und daneben die offene Seite. Auf dem Handy untereinander
export function spalten(eingeklappt: SeitenName | null) {
    if (eingeklappt === "links") return "grid-cols-1 md:grid-cols-[2.75rem_minmax(0,1fr)]";
    if (eingeklappt === "rechts") return "grid-cols-1 md:grid-cols-[minmax(0,1fr)_2.75rem]";
    return "grid-cols-1 md:grid-cols-2";
}

// Knopf und Streifen im Kopf der Seite haben dieselbe ID, damit der Fokus beim Umschalten nicht verloren geht
export const kopfId = (seite: SeitenName) => `einklappen-${seite}`;

// Eingeklappte Saison am Rand, die ganze Fläche klappt sie wieder aus
export function Streifen({ seite, name, farbe, imKopf = false }: { seite: SeitenName; name: string; farbe?: string; imKopf?: boolean }) {
    const { umschalten } = useEinklappen();
    const text = `Saison ${name} ausklappen`;
    const Seitlich = seite === "links" ? ChevronRight : ChevronLeft;
    const Senkrecht = seite === "links" ? ChevronDown : ChevronUp;
    return (
        <button
            type="button" id={imKopf ? kopfId(seite) : undefined} aria-expanded={false} aria-label={text} title={text} onClick={() => umschalten(seite)}
            className="flex h-11 w-full cursor-pointer items-center gap-2 rounded-lg border bg-muted/40 px-3 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 md:h-full md:min-h-11 md:flex-col md:px-0 md:py-3"
        >
            <Seitlich className="hidden h-5 w-5 shrink-0 md:block" />
            <Senkrecht className="h-5 w-5 shrink-0 md:hidden" />
            {farbe && <span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: farbe }} />}
            {/* Im Kopf ist der Streifen am PC zu niedrig für den Namen */}
            <span className={cn("truncate md:max-h-48 md:[writing-mode:vertical-rl]", imKopf && "md:hidden")}>{name}</span>
        </button>
    );
}
