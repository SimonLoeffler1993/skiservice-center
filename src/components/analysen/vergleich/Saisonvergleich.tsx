"use client";

import { useQuery } from "@tanstack/react-query";
import { Euro, FileText, type LucideIcon, MountainSnow, Sigma, Users } from "lucide-react";
import { useState } from "react";

import { ListenFehler, ListenSkeleton } from "@/components/liste/ListenTeile";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import KennzahlKachel from "@/components/werkstatt/KennzahlKachel";
import { saisonVergleichOptions } from "@/hooks/useAnalysenOptions";
import { cn } from "@/lib/utils";
import type { DiagrammTyp, SaisonVergleich, VergleichSaison, VergleichWerte } from "@/types/analysentypes";
import type { SaisonsNamenListe } from "@/types/saison";
import { saisonFarben } from "../farben";
import { datumText, type Format, veraenderung, wertText } from "../format";
import { urlSetzen } from "../url";
import Veraenderung from "../Veraenderung";
import BereichDiagramm from "./BereichDiagramm";
import { GROESSE, GROESSEN, type Groesse } from "./groesse";
import LeistungTabelle from "./LeistungTabelle";
import Paar, { type Seite } from "./Paar";
import SaisonWahl from "./SaisonWahl";
import VerlaufDiagramm from "./VerlaufDiagramm";

const KACHELN: { titel: string; icon: LucideIcon; format: Format; wert: (werte: VergleichWerte) => number | null }[] = [
    { ...GROESSE.umsatz, icon: Euro },
    { ...GROESSE.vorgaenge, icon: FileText },
    { titel: "Kunden", icon: Users, format: "zahl", wert: (w) => w.kunden },
    { ...GROESSE.je_vorgang, icon: Sigma },
    { ...GROESSE.ski_je_auftrag, icon: MountainSnow },
];

export type Paarung = { links: number; rechts: number };

// Welche Saison der Antwort steht wo? Ohne eigene Auswahl links die ältere. Solange die Antwort einer neuen Auswahl
// noch fehlt, bleibt die bisherige Saison auf ihrer Seite stehen
function zuordnen(vergleich: SaisonVergleich, paar: Paarung | null): { links: VergleichSaison | undefined; rechts: VergleichSaison | undefined } {
    const { saisons } = vergleich;
    let rechts = saisons.find((s) => s.ID === paar?.rechts);
    const links = saisons.find((s) => s.ID === paar?.links) ?? (saisons.length > 1 ? saisons.find((s) => s.ID !== rechts?.ID) : undefined);
    rechts ??= saisons.findLast((s) => s.ID !== links?.ID);
    return { links, rechts };
}

export default function Saisonvergleich({ saisons, anfangPaar, anfangStichtag, anfangGroesse, anfangDiagramm, anfangVerlauf, anfangJeWoche }: {
    saisons: SaisonsNamenListe;
    // null: links die Vorsaison, rechts die aktuelle
    anfangPaar: Paarung | null;
    anfangStichtag: boolean;
    anfangGroesse: Groesse;
    anfangDiagramm: DiagrammTyp;
    anfangVerlauf: DiagrammTyp;
    anfangJeWoche: boolean;
}) {
    const [paar, setPaar] = useState(anfangPaar);
    const [stichtag, setStichtag] = useState(anfangStichtag);
    const [groesse, setGroesse] = useState(anfangGroesse);
    // Sortiert, damit Tauschen nichts neu lädt
    const ids = paar ? [paar.links, paar.rechts].sort((a, b) => a - b) : [];
    const { data, isPending, isFetching, isError, error, isPlaceholderData, refetch } = useQuery(saisonVergleichOptions(ids, stichtag));

    const gezeigt = data && zuordnen(data, paar);
    const aktiv = { links: paar?.links ?? gezeigt?.links?.ID, rechts: paar?.rechts ?? gezeigt?.rechts?.ID };

    function saisonSetzen(seite: "links" | "rechts", id: number) {
        const andere = seite === "links" ? "rechts" : "links";
        // Steht die Saison schon auf der anderen Seite, tauschen beide
        const gegenueber = aktiv[andere] === id ? aktiv[seite] : aktiv[andere];
        if (gegenueber === undefined || gegenueber === id) return;
        const neu = seite === "links" ? { links: id, rechts: gegenueber } : { links: gegenueber, rechts: id };
        setPaar(neu);
        urlSetzen({ links: String(neu.links), rechts: String(neu.rechts), saisons: null });
    }

    function stichtagSetzen(an: boolean) {
        setStichtag(an);
        urlSetzen({ stichtag: an ? null : "0" });
    }

    function groesseSetzen(neu: Groesse) {
        setGroesse(neu);
        urlSetzen({ groesse: neu === "umsatz" ? null : neu });
    }

    const farben = saisonFarben(saisons.map((s) => s.ID), data?.saisons.map((s) => s.ID) ?? []);
    const seite = (saison: VergleichSaison | undefined): Seite | null => saison && data
        ? { saison, nr: data.saisons.indexOf(saison), farbe: farben.get(saison.ID) ?? "" }
        : null;
    const links = seite(gezeigt?.links);
    const rechts = seite(gezeigt?.rechts);
    const stand = (s: Seite | null) => (!s || isPlaceholderData ? undefined : s.saison.bis ? `bis ${datumText(s.saison.bis)}` : "ganze Saison");

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                <div className="flex flex-wrap gap-2" role="group" aria-label="Angezeigte Größe">
                    {GROESSEN.map((g) => (
                        <Button key={g} className="h-10" variant={g === groesse ? "default" : "outline"} aria-pressed={g === groesse} onClick={() => groesseSetzen(g)}>
                            {GROESSE[g].titel}
                        </Button>
                    ))}
                </div>
                <Label className="font-normal">
                    <Checkbox checked={stichtag} onCheckedChange={(wert) => stichtagSetzen(wert === true)} />
                    Gleicher Stichtag (beide Saisons nur bis zum selben Kalendertag)
                </Label>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <SaisonWahl seite="links" saisons={saisons} gewaehlt={aktiv.links} onWahl={(id) => saisonSetzen("links", id)} stand={stand(links)} />
                <SaisonWahl seite="rechts" saisons={saisons} gewaehlt={aktiv.rechts} onWahl={(id) => saisonSetzen("rechts", id)} stand={stand(rechts)} />
            </div>

            {isPending ? <ListenSkeleton /> : isError || !data ? (
                <ListenFehler titel={error?.message ?? "Der Saisonvergleich konnte nicht geladen werden."} laedt={isFetching} nochmal={refetch} />
            ) : !rechts ? <p className="text-muted-foreground">Noch keine Saison vorhanden.</p> : (
                <div className={cn("space-y-4 transition-opacity", isPlaceholderData && "opacity-60")}>
                    <Paar links={links} rechts={rechts}>
                        {(s, istRechts) => (
                            <div className="grid grid-cols-1 gap-3 @md:grid-cols-2 @3xl:grid-cols-3">
                                {KACHELN.map(({ titel, icon, format, wert }) => (
                                    <KennzahlKachel key={titel} titel={titel} icon={icon} wert={wertText(wert(s.saison.gesamt), format)}>
                                        {links && (istRechts ? (
                                            <p className="flex items-center gap-2">
                                                <Veraenderung anteil={veraenderung(wert(s.saison.gesamt), wert(links.saison.gesamt))} />
                                                <span>zu {links.saison.Name}</span>
                                            </p>
                                        ) : <p>Vergleichswert</p>)}
                                    </KennzahlKachel>
                                ))}
                            </div>
                        )}
                    </Paar>
                    <VerlaufDiagramm vergleich={data} links={links} rechts={rechts} groesse={groesse} anfangTyp={anfangVerlauf} anfangJeWoche={anfangJeWoche} />
                    <BereichDiagramm vergleich={data} links={links} rechts={rechts} groesse={groesse} anfangTyp={anfangDiagramm} />
                    <LeistungTabelle vergleich={data} links={links} rechts={rechts} groesse={groesse} />
                    <p className="text-sm text-muted-foreground">
                        Positionen sind einzelne Leistungen, Vorgänge ganze Aufträge, Verleihe und Quittungen. Ski je Auftrag zählt nur den Skiservice.
                        {data.ohne_datum > 0 && ` ${data.ohne_datum} Positionen haben kein Datum. Sie zählen in den Summen mit, fehlen aber im Verlauf.`}
                    </p>
                </div>
            )}
        </div>
    );
}
