import type { ReactNode } from "react";

import type { VergleichSaison } from "@/types/analysentypes";

// Linke und rechte Saison mit ihrer Stelle in den Wertelisten der API
export type Seite = { saison: VergleichSaison; nr: number; farbe: string };

// Zwei Hälften nebeneinander, auf dem Handy untereinander. Ohne Vorsaison bleibt links leer
export default function Paar({ links, rechts, titel = true, children }: {
    links: Seite | null;
    rechts: Seite;
    titel?: boolean;
    children: (seite: Seite, istRechts: boolean) => ReactNode;
}) {
    return (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-0">
            {[links, rechts].map((seite, index) => (
                <div key={index} data-seite={index === 0 ? "links" : "rechts"} className="@container min-w-0 space-y-2 md:first:border-r md:first:pr-5 md:last:pl-5">
                    {seite ? (
                        <>
                            {titel && (
                                <h3 className="flex items-center gap-2 text-sm font-medium">
                                    <span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: seite.farbe }} />
                                    {seite.saison.Name}
                                </h3>
                            )}
                            {children(seite, index === 1)}
                        </>
                    ) : <p className="py-8 text-center text-sm text-muted-foreground">Keine Saison zum Vergleichen gewählt.</p>}
                </div>
            ))}
        </div>
    );
}
