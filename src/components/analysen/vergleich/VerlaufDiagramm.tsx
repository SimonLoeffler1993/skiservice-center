"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import type { DiagrammTyp, SaisonVergleich } from "@/types/analysentypes";
import DiagrammTypWahl from "../DiagrammTypWahl";
import { wertText } from "../format";
import KreisDiagramm, { kreisStuecke } from "../KreisDiagramm";
import ReihenDiagramm from "../ReihenDiagramm";
import { urlSetzen } from "../url";

// Aus aufgelaufenen Werten der Zuwachs je Woche, auf Cent gerundet
function jeWocheWerte(verlauf: (number | null)[]): (number | null)[] {
    return verlauf.map((wert, nr) => (wert === null ? null : Math.round((wert - (nr > 0 ? verlauf[nr - 1] ?? 0 : 0)) * 100) / 100));
}

// Umsatz über die Saison, alle Saisons auf derselben Kalenderachse: aufgelaufen oder je Woche
export default function VerlaufDiagramm({ vergleich, farben, anfangTyp, anfangJeWoche }: {
    vergleich: SaisonVergleich;
    farben: Map<number, string>;
    anfangTyp: DiagrammTyp;
    anfangJeWoche: boolean;
}) {
    const [gewaehlt, setGewaehlt] = useState(anfangTyp);
    const [jeWoche, setJeWoche] = useState(anfangJeWoche);
    const { wochen, saisons } = vergleich;
    const typ = gewaehlt === "kreis" && saisons.some((s) => s.gesamt.umsatz < 0) ? "saeulen" : gewaehlt;
    const werte = saisons.map((s) => (jeWoche ? jeWocheWerte(s.verlauf) : s.verlauf));
    const farbe = (id: number) => farben.get(id) ?? "";
    // Die laufende Saison hat in späteren Wochen noch keinen Wert
    const endetFrueher = saisons.filter((s) => s.verlauf.at(-1) === null).map((s) => s.Name);

    function typSetzen(neu: DiagrammTyp) {
        setGewaehlt(neu);
        urlSetzen({ verlauf: neu === "linie" ? null : neu });
    }

    function jeWocheSetzen(an: boolean) {
        setJeWoche(an);
        urlSetzen({ werte: an ? "woche" : null });
    }

    return (
        <section className="min-w-0 space-y-3 rounded-xl border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold">Umsatz im Lauf der Saison</h2>
                <DiagrammTypWahl typ={gewaehlt} onTyp={typSetzen} />
            </div>
            {typ !== "kreis" && (
                <div className="flex gap-1" role="group" aria-label="Werte im Verlauf">
                    <Button size="sm" variant={jeWoche ? "outline" : "default"} aria-pressed={!jeWoche} onClick={() => jeWocheSetzen(false)}>Aufgelaufen</Button>
                    <Button size="sm" variant={jeWoche ? "default" : "outline"} aria-pressed={jeWoche} onClick={() => jeWocheSetzen(true)}>Je Woche</Button>
                </div>
            )}
            {typ !== gewaehlt && <p className="text-sm text-muted-foreground">Negative Beträge lassen sich nicht als Kreis zeigen, deshalb Säulen.</p>}

            {typ === "kreis" ? (
                <>
                    <KreisDiagramm
                        euro
                        stuecke={kreisStuecke(
                            saisons.map((s) => ({ name: s.Name, wert: s.gesamt.umsatz })),
                            (_, name) => farbe(saisons.find((s) => s.Name === name)?.ID ?? 0),
                        )}
                    />
                    <p className="text-sm text-muted-foreground">Anteil jeder Saison am Umsatz aller gewählten Saisons.</p>
                </>
            ) : wochen.length === 0 ? <p className="py-8 text-center text-sm text-muted-foreground">Noch kein Umsatz in diesen Saisons.</p> : (
                <>
                    <ReihenDiagramm
                        typ={typ} euro zeitachse
                        gruppen={wochen.map((woche, nr) => ({ titel: woche, ...Object.fromEntries(saisons.map((s, i) => [`s${s.ID}`, werte[i][nr] ?? null])) }))}
                        reihen={saisons.map((s) => ({ schluessel: `s${s.ID}`, name: s.Name, farbe: farbe(s.ID) }))}
                    />
                    {typ === "gestapelt" && saisons.length > 1 && endetFrueher.length > 0 && (
                        <p className="text-sm text-muted-foreground">{endetFrueher.join(", ")} läuft noch und fehlt in den späteren Wochen im Stapel.</p>
                    )}
                    {jeWoche && <p className="text-sm text-muted-foreground">Die letzte Woche einer Saison kann angebrochen und deshalb niedriger sein.</p>}
                    <details className="text-sm">
                        <summary className="cursor-pointer text-muted-foreground">Als Tabelle</summary>
                        <div className="mt-2 max-h-72 overflow-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className="border-b text-left">
                                        <th className="py-1 pr-4 font-medium">{jeWoche ? "Woche bis" : "bis"}</th>
                                        {saisons.map((s) => <th key={s.ID} className="py-1 pl-4 text-right font-medium">{s.Name}</th>)}
                                    </tr>
                                </thead>
                                <tbody>
                                    {wochen.map((woche, nr) => (
                                        <tr key={nr} className="border-b last:border-0">
                                            <td className="py-1 pr-4">{woche}</td>
                                            {saisons.map((s, i) => <td key={s.ID} className="py-1 pl-4 text-right tabular-nums">{wertText(werte[i][nr], true)}</td>)}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </details>
                </>
            )}
        </section>
    );
}
