"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { useState } from "react";

import { cn } from "@/lib/utils";
import type { AnalyseKatalog, AnalyseKonfiguration, Kennzahl, PivotErgebnis, PivotZeile } from "@/types/analysentypes";
import { type BerichtZelle, useBerichtAbschnitt, veraenderungZelle } from "../bericht";
import { kennzahlFormat, prozentText, wertText } from "../format";
import Veraenderung from "../Veraenderung";
import { anteil, sortiere, type Sortierung, vorsaisonSpalten } from "./pivotRechnen";

const DURCHSCHNITTE: Kennzahl[] = ["durchschnitt", "je_position", "ski_je_auftrag", "tage_bis_fertig"];
const EINZUG = ["", "pl-7", "pl-11"];

// Pivot-Tabelle mit Zwischensummen und Gesamt. Beim Wechsel der Auswertung neu einhängen (key), sonst passt die Sortierung nicht
export default function PivotTabelle({ ergebnis, konfiguration: k, katalog }: {
    ergebnis: PivotErgebnis;
    konfiguration: AnalyseKonfiguration;
    katalog: AnalyseKatalog;
}) {
    const [sortierung, setSortierung] = useState<Sortierung | null>(null);
    const kennzahlen = k.kennzahlen.map((s) => katalog.kennzahlen.find((e) => e.schluessel === s) ?? { schluessel: s, titel: s, euro: false, stellen: 0 });
    const saisonStelle = k.spalten.indexOf("saison");
    const vorsaison = saisonStelle >= 0 ? vorsaisonSpalten(ergebnis, saisonStelle) : [];
    // Ohne Saison in den Spalten gibt es keine Vorsaison
    const anzeige = k.anzeige === "vorsaison" && saisonStelle < 0 ? "wert" : k.anzeige;
    // Spalten und dahinter die Gesamtspalte
    const spalten: (number | "gesamt")[] = [...ergebnis.spalten.keys(), "gesamt"];
    const zeilenTitel = k.zeilen.map((f) => katalog.felder.find((e) => e.schluessel === f)?.titel ?? f).join(" / ");

    function sortieren(spalte: number | "gesamt", kennzahl: number) {
        setSortierung((alt) => {
            if (alt?.spalte !== spalte || alt.kennzahl !== kennzahl) return { spalte, kennzahl, absteigend: true };
            // Absteigend → aufsteigend → ursprüngliche Reihenfolge
            return alt.absteigend ? { ...alt, absteigend: false } : null;
        });
    }

    const wenigerIstBesser = (nr: number) => kennzahlen[nr].schluessel === "tage_bis_fertig";

    // veraenderung: undefined = hier gibt es keine, null = nicht berechenbar
    function inhalt(zeile: PivotZeile, spalte: number | "gesamt", nr: number): { text: string; veraenderung?: number | null } {
        const wert = (spalte === "gesamt" ? zeile.gesamt : zeile.zellen[spalte])[nr];
        const { schluessel } = kennzahlen[nr];
        const text = wertText(wert, kennzahlFormat(kennzahlen[nr]));
        if (anzeige === "wert") return { text };
        const prozent = anteil(anzeige, zeile, ergebnis.gesamt, spalte, nr, vorsaison);
        if (anzeige === "vorsaison") {
            return { text, veraenderung: spalte !== "gesamt" && vorsaison[spalte] !== null ? prozent : undefined };
        }
        // Ein Durchschnitt hat keinen Anteil am Ganzen
        return { text: DURCHSCHNITTE.includes(schluessel) ? text : prozentText(prozent) };
    }

    function zelle(zeile: PivotZeile, spalte: number | "gesamt", nr: number) {
        const { text, veraenderung } = inhalt(zeile, spalte, nr);
        return <>{text}{veraenderung !== undefined && <Veraenderung wenigerIstBesser={wenigerIstBesser(nr)} anteil={veraenderung} className="flex justify-end text-xs font-normal" />}</>;
    }

    const zeilen = sortiere(ergebnis.zeilen, sortierung);
    const spaltenTitel = (spalte: number | "gesamt") => (spalte === "gesamt" ? "Gesamt" : ergebnis.spalten[spalte].join(" · "));

    useBerichtAbschnitt(0, () => {
        const zellen = (zeile: PivotZeile) => spalten.flatMap((spalte) => kennzahlen.map((_, nr): BerichtZelle => {
            const { text, veraenderung } = inhalt(zeile, spalte, nr);
            if (veraenderung === undefined) return { text };
            const zusatz = veraenderungZelle(veraenderung, wenigerIstBesser(nr));
            return { text, zusatz: zusatz.text, ton: zusatz.ton };
        }));
        return {
            seiten: [{ teile: [{
                art: "tabelle",
                titel: zeilenTitel,
                kopf: spalten.flatMap(() => kennzahlen.map((kz) => kz.titel)),
                gruppen: ergebnis.spalten.length ? spalten.map(spaltenTitel) : [],
                zeilen: [
                    ...zeilen.map((z) => ({ titel: z.pfad.at(-1) ?? "", ebene: z.pfad.length - 1, fett: z.pfad.length < k.zeilen.length, zellen: zellen(z) })),
                    { titel: "Gesamt", ebene: 0, fett: true, zellen: zellen(ergebnis.gesamt) },
                ],
            }] }],
        };
    });

    const zellenKlasse = (spalte: number | "gesamt", nr: number) => cn(
        "whitespace-nowrap px-3 py-1.5 text-right align-top tabular-nums",
        nr === 0 && "border-l", spalte === "gesamt" && ergebnis.spalten.length > 0 && "bg-muted/40",
    );

    const werteZellen = (zeile: PivotZeile) => spalten.flatMap((spalte) => kennzahlen.map((kz, nr) => (
        <td key={`${spalte}-${kz.schluessel}`} className={zellenKlasse(spalte, nr)}>{zelle(zeile, spalte, nr)}</td>
    )));

    return (
        <div className="max-h-[75vh] overflow-auto rounded-xl border bg-card">
            <table className="w-full border-collapse text-sm">
                <thead className="sticky top-0 z-20 bg-card shadow-[0_1px_0_var(--border)]">
                    {ergebnis.spalten.length > 0 && (
                        <tr>
                            <th className="sticky left-0 z-10 bg-card" />
                            {spalten.map((spalte) => (
                                <th key={spalte} colSpan={kennzahlen.length} className="whitespace-nowrap border-l px-3 pt-2 text-center font-semibold">
                                    {spaltenTitel(spalte)}
                                </th>
                            ))}
                        </tr>
                    )}
                    <tr>
                        <th className="sticky left-0 z-10 bg-card px-3 py-2 text-left font-medium">{zeilenTitel}</th>
                        {spalten.flatMap((spalte) => kennzahlen.map((kz, nr) => {
                            const aktiv = sortierung?.spalte === spalte && sortierung.kennzahl === nr;
                            const Pfeil = sortierung?.absteigend ? ArrowDown : ArrowUp;
                            return (
                                <th
                                    key={`${spalte}-${kz.schluessel}`} className={cn("p-0 text-right font-medium text-muted-foreground", nr === 0 && "border-l")}
                                    aria-sort={aktiv ? (sortierung.absteigend ? "descending" : "ascending") : undefined}
                                >
                                    <button type="button" className="inline-flex h-9 w-full items-center justify-end gap-1 whitespace-nowrap px-3 hover:text-foreground" onClick={() => sortieren(spalte, nr)}>
                                        {aktiv && <Pfeil className="h-3.5 w-3.5" />}
                                        {kz.titel}
                                    </button>
                                </th>
                            );
                        }))}
                    </tr>
                </thead>
                <tbody>
                    {zeilen.map((zeile) => {
                        const tiefe = zeile.pfad.length;
                        const summe = tiefe < k.zeilen.length;
                        return (
                            <tr key={JSON.stringify(zeile.pfad)} className={cn("border-t", summe && "font-semibold", summe && tiefe === 1 && "bg-muted/50")}>
                                <th scope="row" className={cn("sticky left-0 min-w-40 max-w-72 bg-card px-3 py-1.5 text-left align-top", EINZUG[tiefe - 1], summe ? "font-semibold" : "font-normal")}>
                                    {zeile.pfad.at(-1)}
                                </th>
                                {werteZellen(zeile)}
                            </tr>
                        );
                    })}
                </tbody>
                <tfoot className="sticky bottom-0 bg-card font-semibold shadow-[0_-2px_0_var(--border)]">
                    <tr>
                        <th scope="row" className="sticky left-0 bg-card px-3 py-2 text-left">Gesamt</th>
                        {werteZellen(ergebnis.gesamt)}
                    </tr>
                </tfoot>
            </table>
        </div>
    );
}
