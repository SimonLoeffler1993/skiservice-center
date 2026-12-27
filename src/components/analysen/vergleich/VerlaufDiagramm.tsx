"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { type DiagrammTyp, DiagrammTypSchema, type SaisonVergleich, type VergleichSaison, type ZeitraumWerte } from "@/types/analysentypes";
import { berichtSeite, kreisTeil, reihenTeil, useBerichtAbschnitt } from "../bericht";
import DiagrammTypWahl from "../DiagrammTypWahl";
import { bereichFarbe, MAX_SERIEN, serienFarbe } from "../farben";
import { wertText } from "../format";
import KreisDiagramm, { kreisStuecke } from "../KreisDiagramm";
import ReihenDiagramm, { type Gruppe, type Reihe } from "../ReihenDiagramm";
import { gemeinsameSkala } from "../skala";
import { urlSetzen } from "../url";
import { offeneSeiten, useEinklappen } from "./einklappen";
import { type Groesse, groessenInfo, summe, type Zaehltag } from "./groesse";
import Paar, { type Seite } from "./Paar";
import { typHinweis, zeigbarerTyp } from "./typ";

// Im Skiservice haben Services und Bindungschecks eigene Größen, zu stapeln gibt es dort nichts
const OHNE_STAPEL = DiagrammTypSchema.options.filter((typ) => typ !== "gestapelt");

// Werte je Woche, aufgelaufen seit Saisonbeginn oder nur diese Woche. null = liegt noch in der Zukunft
function wochenWerte(saison: VergleichSaison, jeWoche: boolean, bereich?: string): (ZeitraumWerte | null)[] {
    const wochen = saison.verlauf.map((woche) => woche && summe(bereich ? woche.filter((b) => b.bereich === bereich) : woche));
    if (jeWoche) return wochen;
    let bisher = summe([]);
    return wochen.map((woche) => {
        if (woche === null) return null;
        bisher = summe([bisher, woche]);
        return bisher;
    });
}

// Die gewählte Größe über die Saison, links und rechts mit derselben Skala und denselben Kalenderwochen
export default function VerlaufDiagramm({ vergleich, links, rechts, groesse, tag, anfangTyp, anfangJeWoche }: {
    vergleich: SaisonVergleich;
    links: Seite | null;
    rechts: Seite;
    groesse: Groesse;
    tag: Zaehltag;
    anfangTyp: DiagrammTyp;
    anfangJeWoche: boolean;
}) {
    const [gemerkt, setGemerkt] = useState(anfangTyp);
    const [jeWoche, setJeWoche] = useState(anfangJeWoche);
    const { titel, format, addierbar, wert } = groessenInfo(groesse, tag);
    const { wochen } = vergleich;
    const typen = vergleich.teil === "verleih" ? DiagrammTypSchema.options : OHNE_STAPEL;
    const gewaehlt = typen.includes(gemerkt) ? gemerkt : "saeulen";
    const seiten = offeneSeiten(links, rechts, useEinklappen().eingeklappt);
    const typ = zeigbarerTyp(gewaehlt, addierbar, seiten.some((s) => s.saison.monate.some((m) => (wert(m) ?? 0) < 0)));

    function typSetzen(neu: DiagrammTyp) {
        setGemerkt(neu);
        urlSetzen({ verlauf: neu === "saeulen" ? null : neu });
    }

    function jeWocheSetzen(an: boolean) {
        setJeWoche(an);
        urlSetzen({ werte: an ? null : "aufgelaufen" });
    }

    // Gestapelt teilt jede Woche nach Bereich, sonst eine Reihe in der Farbe der Saison
    const gestapelt = typ === "gestapelt";
    const reihen = (s: Seite): Reihe[] => gestapelt
        ? vergleich.bereiche.filter((b) => seiten.some((e) => wert(b.werte[e.nr]))).map((b) => ({ schluessel: b.bereich, name: b.bereich, farbe: bereichFarbe(b.bereich) }))
        : [{ schluessel: "wert", name: s.saison.Name, farbe: s.farbe }];
    function gruppen(s: Seite): Gruppe[] {
        const werte = reihen(s).map((r) => [r.schluessel, wochenWerte(s.saison, jeWoche, gestapelt ? r.schluessel : undefined)] as const);
        return wochen.map((woche, nr) => ({
            titel: woche,
            ...Object.fromEntries(werte.map(([schluessel, liste]) => {
                const eintrag = liste[nr];
                return [schluessel, eintrag ? wert(eintrag) : null];
            })),
        }));
    }
    const daten = new Map(seiten.map((s) => [s, gruppen(s)]));
    const skala = gemeinsameSkala([...daten.values()].flat(), reihen(seiten[0]), gestapelt, format);

    // Kreis: dieselbe Farbe je Monat auf beiden Seiten, in der Reihenfolge der Saison
    const monate = REIHENFOLGE.filter((m) => seiten.some((s) => s.saison.monate.some((e) => e.monat === m)));
    function stuecke(s: Seite) {
        const teile = s.saison.monate.map((m) => ({ name: m.monat, wert: wert(m) ?? 0 }));
        return monate.length > MAX_SERIEN
            ? kreisStuecke(teile, serienFarbe)
            : teile.filter((t) => t.wert > 0).map((t) => ({ ...t, farbe: serienFarbe(monate.indexOf(t.name)) }));
    }

    const hinweis = typ === "kreis" ? "Anteil der Monate an der jeweiligen Saison."
        : jeWoche ? "Jede Woche für sich: zeigt, wann viel los war. Die letzte Woche kann angebrochen und deshalb niedriger sein."
        : addierbar ? "Jede Woche zählt alles seit Saisonbeginn zusammen: zeigt, welche Saison insgesamt weiter vorne liegt."
        : "Durchschnitt von Saisonbeginn bis zur jeweiligen Woche.";
    const ueberschrift = `${titel} im Lauf der Saison`;
    useBerichtAbschnitt(1, () => ({
        titel: typ === "kreis" ? ueberschrift : `${ueberschrift} (${jeWoche ? "je Woche" : "seit Saisonbeginn"})`,
        seiten: seiten.map((s) => berichtSeite(s, [
            wochen.length === 0 ? { art: "text", text: "Noch nichts in diesen Saisons." }
                : typ === "kreis" ? kreisTeil(stuecke(s), format)
                : reihenTeil({ typ, format, reihen: reihen(s), gruppen: daten.get(s) ?? [], skala, zeitachse: true }),
        ])),
        hinweise: [...(typ !== gewaehlt ? [typHinweis(titel, addierbar)] : []), hinweis],
    }));

    return (
        <section data-diagramm="verlauf" className="min-w-0 space-y-3 rounded-xl border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold">{ueberschrift}</h2>
                <div className="flex flex-wrap items-center gap-2">
                    {typ !== "kreis" && (
                        <div className="flex gap-1" role="group" aria-label="Werte im Verlauf">
                            <Button className="h-10" variant={jeWoche ? "outline" : "default"} aria-pressed={!jeWoche} onClick={() => jeWocheSetzen(false)}>Seit Saisonbeginn</Button>
                            <Button className="h-10" variant={jeWoche ? "default" : "outline"} aria-pressed={jeWoche} onClick={() => jeWocheSetzen(true)}>Je Woche</Button>
                        </div>
                    )}
                    <DiagrammTypWahl typ={gewaehlt} typen={typen} onTyp={typSetzen} />
                </div>
            </div>
            {typ !== gewaehlt && <p className="text-sm text-muted-foreground">{typHinweis(titel, addierbar)}</p>}

            {wochen.length === 0 ? <p className="py-8 text-center text-sm text-muted-foreground">Noch nichts in diesen Saisons.</p> : (
                <Paar links={links} rechts={rechts}>
                    {(s) => typ === "kreis" ? <KreisDiagramm format={format} stuecke={stuecke(s)} /> : (
                        <>
                            <ReihenDiagramm typ={typ} format={format} zeitachse skala={skala} gruppen={daten.get(s) ?? []} reihen={reihen(s)} />
                            <details className="text-sm">
                                <summary className="cursor-pointer text-muted-foreground">Als Tabelle</summary>
                                <div className="mt-2 max-h-72 overflow-auto">
                                    <table className="w-full">
                                        <thead>
                                            <tr className="border-b text-left">
                                                <th className="py-1 pr-4 font-medium">{jeWoche ? "Woche bis" : "Seit Saisonbeginn bis"}</th>
                                                {reihen(s).map((r) => <th key={r.schluessel} className="py-1 pl-4 text-right font-medium">{gestapelt ? r.name : titel}</th>)}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {(daten.get(s) ?? []).map((g, nr) => (
                                                <tr key={nr} className="border-b last:border-0">
                                                    <td className="py-1 pr-4">{g.titel}</td>
                                                    {reihen(s).map((r) => <td key={r.schluessel} className="py-1 pl-4 text-right tabular-nums">{wertText(g[r.schluessel] as number | null, format)}</td>)}
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </details>
                        </>
                    )}
                </Paar>
            )}
            <p className="text-sm text-muted-foreground">{hinweis}</p>
        </section>
    );
}

// Eine Saison geht über den Jahreswechsel
const REIHENFOLGE = ["Juli", "August", "September", "Oktober", "November", "Dezember", "Januar", "Februar", "März", "April", "Mai", "Juni"];
