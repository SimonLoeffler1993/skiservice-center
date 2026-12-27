"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { ListenFehler, ListenSkeleton } from "@/components/liste/ListenTeile";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { analyseKatalogOptions, pivotOptions } from "@/hooks/useAnalysenOptions";
import { type AnalyseKonfiguration, type Anzeige, AnzeigeSchema } from "@/types/analysentypes";
import type { SaisonsNamenListe } from "@/types/saison";
import type { Bericht, BerichtAbschnitt } from "../bericht";
import DiagrammTypWahl from "../DiagrammTypWahl";
import ExportKnoepfe from "../ExportKnoepfe";
import { urlSetzen } from "../url";
import Baukasten from "./Baukasten";
import Gespeicherte from "./Gespeicherte";
import { alsAnfrage } from "./konfiguration";
import PivotDiagramm from "./PivotDiagramm";
import PivotTabelle from "./PivotTabelle";

const ANZEIGE_TEXT: Record<Anzeige, string> = { wert: "", zeile: "% der Zeile", spalte: "% der Spalte", vorsaison: "mit Veränderung zur Vorsaison" };

// Expertenmodus: Auswertung wie eine Pivot-Tabelle zusammenstellen. Der Stand steht als ?k= in der Adresse
export default function Experte({ saisons, anfang }: { saisons: SaisonsNamenListe; anfang: AnalyseKonfiguration }) {
    const [k, setK] = useState(anfang);
    const anfrage = alsAnfrage(k);
    const katalog = useQuery(analyseKatalogOptions);
    const pivot = useQuery(pivotOptions(anfrage));

    function setzen(neu: AnalyseKonfiguration) {
        setK(neu);
        urlSetzen({ k: JSON.stringify(neu) });
    }

    if (katalog.isPending) return <ListenSkeleton ansicht="liste" />;
    if (!katalog.data) return <ListenFehler titel={katalog.error?.message ?? "Die Felder konnten nicht geladen werden."} laedt={katalog.isFetching} nochmal={katalog.refetch} />;

    const mitSaison = k.spalten.includes("saison");
    const schluessel = JSON.stringify(anfrage);

    const fussnote = "Aufträge, Verleihe, Kunden und Ski zählen in Summen nur einmal, deshalb kann eine Summe kleiner sein als ihre Einzelwerte zusammen."
        + (pivot.data?.ohne_datum ? ` ${pivot.data.ohne_datum} Services haben kein Datum.` : "");

    function bericht(abschnitte: BerichtAbschnitt[]): Bericht {
        const namen = pivot.data?.saisons ?? [];
        const filter = anfrage.filter.map((f) => `${katalog.data?.felder.find((e) => e.schluessel === f.feld)?.titel ?? f.feld}: ${f.werte.join(", ")}`);
        return {
            art: "analyse", titel: "Analyse", saisons: namen,
            angaben: [
                `Saisons: ${namen.join(", ") || "keine"}${k.stichtag ? " (Vorsaisons nur bis zum selben Kalendertag)" : ""}`,
                `Tag im Skiservice: ${k.datum === "fertig" ? "Fertigstellung" : "Annahme"}`,
                ...(filter.length ? [`Filter: ${filter.join("; ")}`] : []),
                ...(k.ansicht === "tabelle" && ANZEIGE_TEXT[k.anzeige] && (k.anzeige !== "vorsaison" || mitSaison) ? [`Anzeige: ${ANZEIGE_TEXT[k.anzeige]}`] : []),
            ],
            // Ohne Ergebnis gibt es weder Tabelle noch Diagramm
            abschnitte: abschnitte.length ? abschnitte : [{ seiten: [{ teile: [{ art: "text", text: "Für diese Auswahl gibt es keine Daten." }] }] }],
            fussnote,
        };
    }

    return (
        <div className="space-y-4">
            <Gespeicherte konfiguration={k} oeffnen={setzen} />
            <Baukasten katalog={katalog.data} saisons={saisons} konfiguration={k} aendern={(teil) => setzen({ ...k, ...teil })} />

            <div className="flex flex-wrap items-center gap-3">
                <div className="flex gap-1" role="group" aria-label="Ansicht">
                    <Button className="h-10" variant={k.ansicht === "tabelle" ? "default" : "outline"} aria-pressed={k.ansicht === "tabelle"} onClick={() => setzen({ ...k, ansicht: "tabelle" })}>Tabelle</Button>
                    <Button className="h-10" variant={k.ansicht === "diagramm" ? "default" : "outline"} aria-pressed={k.ansicht === "diagramm"} onClick={() => setzen({ ...k, ansicht: "diagramm" })}>Diagramm</Button>
                </div>
                {k.ansicht === "diagramm" && <DiagrammTypWahl typ={k.diagramm} onTyp={(diagramm) => setzen({ ...k, diagramm })} />}
                {k.ansicht === "tabelle" && (
                    <div className="flex items-center gap-2">
                        <Label htmlFor="analyse-anzeige" className="text-muted-foreground">Anzeigen als</Label>
                        <Select value={k.anzeige === "vorsaison" && !mitSaison ? "wert" : k.anzeige} onValueChange={(wert) => setzen({ ...k, anzeige: AnzeigeSchema.parse(wert) })}>
                            <SelectTrigger id="analyse-anzeige" className="min-w-52 bg-background data-[size=default]:h-10"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="wert">Wert</SelectItem>
                                <SelectItem value="zeile">% der Zeile</SelectItem>
                                <SelectItem value="spalte">% der Spalte</SelectItem>
                                <SelectItem value="vorsaison" disabled={!mitSaison}>Veränderung zur Vorsaison{!mitSaison && " (Saison in die Spalten)"}</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                )}
                {pivot.data && (
                    <ExportKnoepfe excelUrl={`/api/export/analysen?k=${encodeURIComponent(schluessel)}`} excelText="Excel (Werte)" bericht={bericht} />
                )}
            </div>

            {pivot.isPending ? <ListenSkeleton ansicht="liste" />
                : !pivot.data ? <ListenFehler titel={pivot.error?.message ?? "Die Auswertung konnte nicht geladen werden."} laedt={pivot.isFetching} nochmal={pivot.refetch} />
                    : pivot.data.gesamt.gesamt.every((wert) => !wert) && pivot.data.zeilen.length === 0 ? (
                        <p className="rounded-xl border border-dashed px-6 py-10 text-center text-muted-foreground">Für diese Auswahl gibt es keine Daten.</p>
                    ) : k.ansicht === "diagramm"
                        ? (
                            <PivotDiagramm
                                ergebnis={pivot.data} konfiguration={k} katalog={katalog.data} saisons={saisons}
                                // Ein noch nicht gewählter Wert kommt zu den Werten dazu, die API muss ihn erst berechnen
                                onKennzahl={(kennzahl) => setzen({
                                    ...k, diagramm_kennzahl: kennzahl, kennzahlen: k.kennzahlen.includes(kennzahl) ? k.kennzahlen : [...k.kennzahlen, kennzahl],
                                })}
                            />
                        )
                        : <PivotTabelle key={schluessel} ergebnis={pivot.data} konfiguration={k} katalog={katalog.data} />}
            {pivot.data && (
                <p className="text-sm text-muted-foreground">
                    Saisons: {pivot.data.saisons.join(", ") || "keine"}. {fussnote}
                </p>
            )}
        </div>
    );
}
