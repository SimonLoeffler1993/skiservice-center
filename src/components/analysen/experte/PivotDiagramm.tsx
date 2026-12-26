"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import type { AnalyseKatalog, AnalyseKonfiguration, Kennzahl, PivotErgebnis } from "@/types/analysentypes";
import type { SaisonsNamenListe } from "@/types/saison";
import { MAX_SERIEN, saisonFarben, serienFarbe } from "../farben";
import SaeulenDiagramm from "../SaeulenDiagramm";

const MAX_GRUPPEN = 40;

// Säulen je Wert des ersten Zeilenfeldes, je Spalte eine Reihe. Verschiedene Kennzahlen nie auf einer Achse, sondern umschaltbar
export default function PivotDiagramm({ ergebnis, konfiguration: k, katalog, saisons }: {
    ergebnis: PivotErgebnis;
    konfiguration: AnalyseKonfiguration;
    katalog: AnalyseKatalog;
    saisons: SaisonsNamenListe;
}) {
    const [gewaehlt, setGewaehlt] = useState(0);
    const nr = Math.min(gewaehlt, k.kennzahlen.length - 1);
    const euro = katalog.kennzahlen.find((e) => e.schluessel === k.kennzahlen[nr])?.euro ?? false;

    const titel = (kennzahl: Kennzahl) => katalog.kennzahlen.find((e) => e.schluessel === kennzahl)?.titel ?? kennzahl;

    if (ergebnis.spalten.length > MAX_SERIEN) {
        return (
            <p className="rounded-xl border border-dashed px-6 py-10 text-center text-muted-foreground">
                Ein Diagramm zeigt höchstens {MAX_SERIEN} Spalten, hier sind es {ergebnis.spalten.length}. Bitte filtern oder die Tabelle verwenden.
            </p>
        );
    }

    const alleZeilen = k.zeilen.length ? ergebnis.zeilen.filter((z) => z.pfad.length === 1) : [{ ...ergebnis.gesamt, pfad: ["Gesamt"] }];
    const zeilen = alleZeilen.slice(0, MAX_GRUPPEN);

    // Saisons behalten die Farbe aus dem Saisonvergleich
    const nurSaison = k.spalten.length === 1 && k.spalten[0] === "saison";
    const ids = ergebnis.spalten.map(([name]) => saisons.find((s) => s.Name === name)?.ID);
    const farben = nurSaison && ids.every((id) => id !== undefined) ? saisonFarben(saisons.map((s) => s.ID), ids) : null;

    const reihen = ergebnis.spalten.length
        ? ergebnis.spalten.map((spalte, index) => {
            const id = ids[index];
            return { schluessel: `w${index}`, name: spalte.join(" · "), farbe: (farben && id !== undefined && farben.get(id)) || serienFarbe(index) };
        })
        : [{ schluessel: "w0", name: "Gesamt", farbe: serienFarbe(0) }];
    const gruppen = zeilen.map((z) => ({
        titel: z.pfad[0],
        ...Object.fromEntries((ergebnis.spalten.length ? z.zellen : [z.gesamt]).map((zelle, index) => [`w${index}`, zelle[nr]])),
    }));

    return (
        <div className="space-y-3 rounded-xl border bg-card p-4">
            {k.kennzahlen.length === 1 ? <h2 className="font-semibold">{titel(k.kennzahlen[0])}</h2> : <div className="flex flex-wrap gap-2" role="group" aria-label="Angezeigter Wert">
                {k.kennzahlen.map((kennzahl, index) => (
                    <Button key={kennzahl} size="sm" variant={index === nr ? "default" : "outline"} aria-pressed={index === nr} onClick={() => setGewaehlt(index)}>
                        {titel(kennzahl)}
                    </Button>
                ))}
            </div>}
            <SaeulenDiagramm gruppen={gruppen} reihen={reihen} euro={euro} />
            {(k.zeilen.length > 1 || alleZeilen.length > MAX_GRUPPEN) && (
                <p className="text-sm text-muted-foreground">
                    {k.zeilen.length > 1 && "Das Diagramm zeigt nur das erste Zeilenfeld. "}
                    {alleZeilen.length > MAX_GRUPPEN && `Zu sehen sind die ersten ${MAX_GRUPPEN} von ${alleZeilen.length} Zeilen, alle stehen in der Tabelle.`}
                </p>
            )}
        </div>
    );
}
