"use client";

import { useState } from "react";

import { type DiagrammTyp, type SaisonVergleich, VERGLEICH_DIAGRAMME } from "@/types/analysentypes";
import DiagrammTypWahl from "../DiagrammTypWahl";
import { bereichFarbe } from "../farben";
import KreisDiagramm, { kreisStuecke } from "../KreisDiagramm";
import ReihenDiagramm from "../ReihenDiagramm";
import { urlSetzen } from "../url";

// Umsatz je Bereich. Gestapelt und im Kreis steht jede Saison für sich, geteilt nach Bereichen: Saisons addiert man nicht
export default function BereichDiagramm({ vergleich, farben, anfangTyp }: {
    vergleich: SaisonVergleich;
    farben: Map<number, string>;
    anfangTyp: DiagrammTyp;
}) {
    const [gewaehlt, setGewaehlt] = useState(anfangTyp);
    const { saisons, bereiche } = vergleich;
    const negativ = bereiche.some((b) => b.werte.some((w) => w.umsatz < 0));
    const typ = gewaehlt === "kreis" && negativ ? "saeulen" : gewaehlt;

    function setzen(neu: DiagrammTyp) {
        setGewaehlt(neu);
        urlSetzen({ diagramm: neu === "saeulen" ? null : neu });
    }

    return (
        <section className="min-w-0 space-y-3 rounded-xl border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold">Umsatz je Bereich</h2>
                <DiagrammTypWahl typ={gewaehlt} typen={VERGLEICH_DIAGRAMME} onTyp={setzen} />
            </div>
            {typ !== gewaehlt && <p className="text-sm text-muted-foreground">Negative Beträge lassen sich nicht als Kreis zeigen, deshalb Säulen.</p>}
            {typ === "kreis" ? (
                <div className="flex flex-wrap gap-6">
                    {saisons.map((s, nr) => (
                        <KreisDiagramm
                            key={s.ID} euro titel={s.Name}
                            stuecke={kreisStuecke(bereiche.map((b) => ({ name: b.bereich, wert: b.werte[nr].umsatz })), (_, name) => bereichFarbe(name))}
                        />
                    ))}
                </div>
            ) : typ === "gestapelt" ? (
                <ReihenDiagramm
                    typ={typ} euro
                    gruppen={saisons.map((s, nr) => ({ titel: s.Name, ...Object.fromEntries(bereiche.map((b) => [b.bereich, b.werte[nr].umsatz])) }))}
                    reihen={bereiche.map((b) => ({ schluessel: b.bereich, name: b.bereich, farbe: bereichFarbe(b.bereich) }))}
                />
            ) : (
                <ReihenDiagramm
                    typ={typ} euro
                    gruppen={bereiche.map((b) => ({ titel: b.bereich, ...Object.fromEntries(saisons.map((s, nr) => [`s${s.ID}`, b.werte[nr].umsatz])) }))}
                    reihen={saisons.map((s) => ({ schluessel: `s${s.ID}`, name: s.Name, farbe: farben.get(s.ID) ?? "" }))}
                />
            )}
        </section>
    );
}
