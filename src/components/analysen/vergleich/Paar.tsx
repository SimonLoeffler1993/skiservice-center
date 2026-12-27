"use client";

import type { ReactNode } from "react";

import { cn } from "@/lib/utils";
import type { VergleichSaison } from "@/types/analysentypes";
import { SEITEN, spalten, Streifen, useEinklappen } from "./einklappen";

// Linke und rechte Saison mit ihrer Stelle in den Wertelisten der API
export type Seite = { saison: VergleichSaison; nr: number; farbe: string };

// Zwei Hälften nebeneinander, auf dem Handy untereinander. Ohne Vorsaison bleibt links leer, eine eingeklappte Seite ist ein Streifen am Rand
export default function Paar({ links, rechts, children }: {
    links: Seite | null;
    rechts: Seite;
    children: (seite: Seite, istRechts: boolean) => ReactNode;
}) {
    const { eingeklappt } = useEinklappen();
    return (
        <div className={cn("grid gap-6 md:gap-0", spalten(eingeklappt))}>
            {SEITEN.map((name) => {
                const seite = name === "links" ? links : rechts;
                if (seite && name === eingeklappt) {
                    return <div key={name} data-seite={name} data-eingeklappt><Streifen seite={name} name={seite.saison.Name} farbe={seite.farbe} /></div>;
                }
                return (
                    <div key={name} data-seite={name} className={cn("@container min-w-0 space-y-2 md:first:pr-5 md:last:pl-5", !eingeklappt && "md:first:border-r")}>
                        {seite ? (
                            <>
                                <h3 className="flex items-center gap-2 text-sm font-medium">
                                    <span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: seite.farbe }} />
                                    {seite.saison.Name}
                                </h3>
                                {children(seite, name === "rechts")}
                            </>
                        ) : <p className="py-8 text-center text-sm text-muted-foreground">Keine Saison zum Vergleichen gewählt.</p>}
                    </div>
                );
            })}
        </div>
    );
}
