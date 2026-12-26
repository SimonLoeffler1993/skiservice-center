"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import type { AnalyseKatalog, AnalyseKonfiguration, DiagrammTyp, Kennzahl, PivotErgebnis } from "@/types/analysentypes";
import type { SaisonsNamenListe } from "@/types/saison";
import { MAX_SERIEN, saisonFarben, serienFarbe } from "../farben";
import KreisDiagramm, { kreisStuecke } from "../KreisDiagramm";
import ReihenDiagramm, { type Gruppe } from "../ReihenDiagramm";

const MAX_GRUPPEN = 40;
// Nur diese ergeben zusammengezählt wieder das Ganze. Vorgänge und Kunden kommen in mehreren Zeilen vor
const ADDIERBAR: Kennzahl[] = ["umsatz", "positionen"];

// Eine laufende Saison endet als Linie beim letzten Wert, statt in künftigen Monaten auf 0 zu fallen
function ohneNullenAmEnde(gruppen: Gruppe[], schluessel: string[]): Gruppe[] {
    const letzte = new Map(schluessel.map((s) => [s, gruppen.findLastIndex((g) => Boolean(g[s]))]));
    return gruppen.map((g, nr) => ({ ...g, ...Object.fromEntries(schluessel.filter((s) => nr > (letzte.get(s) ?? -1)).map((s) => [s, null])) }));
}

// Gezeichnet wird das erste Zeilenfeld, je Spalte eine Reihe. Verschiedene Kennzahlen nie auf einer Achse, sondern umschaltbar
export default function PivotDiagramm({ ergebnis, konfiguration: k, katalog, saisons }: {
    ergebnis: PivotErgebnis;
    konfiguration: AnalyseKonfiguration;
    katalog: AnalyseKatalog;
    saisons: SaisonsNamenListe;
}) {
    const [gewaehlt, setGewaehlt] = useState(0);
    const nr = Math.min(gewaehlt, k.kennzahlen.length - 1);
    const kennzahl = k.kennzahlen[nr];
    const euro = katalog.kennzahlen.find((e) => e.schluessel === kennzahl)?.euro ?? false;
    const titel = (schluessel: Kennzahl) => katalog.kennzahlen.find((e) => e.schluessel === schluessel)?.titel ?? schluessel;

    const alleZeilen = k.zeilen.length ? ergebnis.zeilen.filter((z) => z.pfad.length === 1) : [{ ...ergebnis.gesamt, pfad: ["Gesamt"] }];
    // Kreis: Anteile der Zeilen, ohne Zeilenfeld die der Spalten
    const anteile = k.zeilen.length || !ergebnis.spalten.length
        ? alleZeilen.map((z) => ({ name: z.pfad[0], wert: z.gesamt[nr] ?? 0 }))
        : ergebnis.spalten.map((spalte, index) => ({ name: spalte.join(" · "), wert: ergebnis.gesamt.zellen[index][nr] ?? 0 }));

    let typ: DiagrammTyp = k.diagramm;
    let hinweis = "";
    if ((typ === "kreis" || typ === "gestapelt") && !ADDIERBAR.includes(kennzahl)) {
        typ = "saeulen";
        hinweis = `„${titel(kennzahl)}“ lässt sich nicht zusammenzählen, deshalb Säulen statt ${k.diagramm === "kreis" ? "Kreis" : "Stapel"}. `;
    } else if (typ === "kreis" && anteile.some((a) => a.wert < 0)) {
        typ = "saeulen";
        hinweis = "Negative Beträge lassen sich nicht als Kreis zeigen, deshalb Säulen. ";
    }
    const zuVieleSpalten = typ !== "kreis" && ergebnis.spalten.length > MAX_SERIEN;
    const gekuerzt = typ !== "kreis" && alleZeilen.length > MAX_GRUPPEN;

    // Saisons behalten die Farbe aus dem Saisonvergleich
    const nurSaison = k.spalten.length === 1 && k.spalten[0] === "saison";
    const ids = ergebnis.spalten.map(([name]) => saisons.find((s) => s.Name === name)?.ID);
    const farben = nurSaison && ids.every((id) => id !== undefined) ? saisonFarben(saisons.map((s) => s.ID), ids) : null;

    const reihen = ergebnis.spalten.length
        ? ergebnis.spalten.map((spalte, index) => {
            const id = ids[index];
            return { schluessel: `w${index}`, name: spalte.join(" · "), farbe: (farben && id !== undefined && farben.get(id)) || serienFarbe(index) };
        })
        : [{ schluessel: "w0", name: titel(kennzahl), farbe: serienFarbe(0) }];
    const gruppen: Gruppe[] = alleZeilen.slice(0, MAX_GRUPPEN).map((z) => ({
        titel: z.pfad[0],
        ...Object.fromEntries((ergebnis.spalten.length ? z.zellen : [z.gesamt]).map((zelle, index) => [`w${index}`, zelle[nr]])),
    }));
    const zeitachse = k.zeilen[0] === "monat" || k.zeilen[0] === "woche";

    return (
        <div className="space-y-3 rounded-xl border bg-card p-4">
            {k.kennzahlen.length === 1 ? <h2 className="font-semibold">{titel(kennzahl)}</h2> : (
                <div className="flex flex-wrap gap-2" role="group" aria-label="Angezeigter Wert">
                    {k.kennzahlen.map((schluessel, index) => (
                        <Button key={schluessel} size="sm" variant={index === nr ? "default" : "outline"} aria-pressed={index === nr} onClick={() => setGewaehlt(index)}>
                            {titel(schluessel)}
                        </Button>
                    ))}
                </div>
            )}
            {zuVieleSpalten ? (
                <p className="px-6 py-10 text-center text-muted-foreground">
                    Dieses Diagramm zeigt höchstens {MAX_SERIEN} Spalten, hier sind es {ergebnis.spalten.length}. Bitte filtern oder die Tabelle verwenden.
                </p>
            ) : typ === "kreis"
                ? <KreisDiagramm stuecke={kreisStuecke(anteile, serienFarbe)} euro={euro} />
                : (
                    <ReihenDiagramm
                        typ={typ} reihen={reihen} euro={euro}
                        gruppen={typ === "linie" && zeitachse ? ohneNullenAmEnde(gruppen, reihen.map((r) => r.schluessel)) : gruppen}
                    />
                )}
            {(hinweis || k.zeilen.length > 1 || gekuerzt || (typ === "kreis" && k.zeilen.length > 0 && ergebnis.spalten.length > 0)) && (
                <p className="text-sm text-muted-foreground">
                    {hinweis}
                    {k.zeilen.length > 1 && "Das Diagramm zeigt nur das erste Zeilenfeld. "}
                    {typ === "kreis" && k.zeilen.length > 0 && ergebnis.spalten.length > 0 && "Der Kreis zeigt die Summe über alle Spalten. "}
                    {gekuerzt && `Zu sehen sind die ersten ${MAX_GRUPPEN} von ${alleZeilen.length} Zeilen, alle stehen in der Tabelle.`}
                </p>
            )}
        </div>
    );
}
