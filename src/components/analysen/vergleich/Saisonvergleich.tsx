"use client";

import { useQuery } from "@tanstack/react-query";
import { CalendarDays, Clock, Euro, FileText, type LucideIcon, MountainSnow, Users, Wrench } from "lucide-react";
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
import DauerDiagramm from "./DauerDiagramm";
import { EinklappenContext, kopfId, SEITEN, type SeitenName, spalten, Streifen } from "./einklappen";
import { type Groesse, groessenInfo, GROESSEN, type Zaehltag } from "./groesse";
import LeistungTabelle from "./LeistungTabelle";
import Paar, { type Seite } from "./Paar";
import SaisonWahl from "./SaisonWahl";
import VerlaufDiagramm from "./VerlaufDiagramm";

type Kachel = {
    titel: string;
    icon: LucideIcon;
    format: Format;
    wenigerIstBesser?: boolean;
    wert: (werte: VergleichWerte) => number | null;
    // Kleine Angabe unter der Zahl
    zusatz?: (werte: VergleichWerte) => string;
};

const kacheln = (tag: Zaehltag): Kachel[] => [
    {
        ...groessenInfo("services", tag), icon: Wrench,
        zusatz: (w) => `${tag === "fertig" ? "fertig, " : "angenommen, davon "}${w.offen} noch offen`,
    },
    { ...groessenInfo("auftraege", tag), icon: FileText },
    { ...groessenInfo("ski_je_auftrag", tag), icon: MountainSnow },
    { ...groessenInfo("tage_bis_fertig", tag), icon: Clock, zusatz: (w) => (w.dauer_max === null ? "noch keine fertig" : `längster Fall: ${w.dauer_max} ${w.dauer_max === 1 ? "Tag" : "Tage"}`) },
    { ...groessenInfo("verleihe", tag), icon: CalendarDays },
    { titel: "Kunden", icon: Users, format: "zahl", wert: (w) => w.kunden },
    { ...groessenInfo("umsatz", tag), icon: Euro },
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

export default function Saisonvergleich({ saisons, anfangPaar, anfangStichtag, anfangGroesse, anfangTag, anfangDiagramm, anfangDauer, anfangVerlauf, anfangJeWoche, anfangEingeklappt }: {
    saisons: SaisonsNamenListe;
    // null: links die Vorsaison, rechts die aktuelle
    anfangPaar: Paarung | null;
    anfangStichtag: boolean;
    anfangGroesse: Groesse;
    anfangTag: Zaehltag;
    anfangDiagramm: DiagrammTyp;
    anfangDauer: DiagrammTyp;
    anfangVerlauf: DiagrammTyp;
    anfangJeWoche: boolean;
    anfangEingeklappt: SeitenName | null;
}) {
    const [paar, setPaar] = useState(anfangPaar);
    const [stichtag, setStichtag] = useState(anfangStichtag);
    const [groesse, setGroesse] = useState(anfangGroesse);
    const [tag, setTag] = useState(anfangTag);
    const [gewaehltEingeklappt, setGewaehltEingeklappt] = useState(anfangEingeklappt);
    // Sortiert, damit Tauschen nichts neu lädt
    const ids = paar ? [paar.links, paar.rechts].sort((a, b) => a - b) : [];
    const { data, isPending, isFetching, isError, error, isPlaceholderData, refetch } = useQuery(saisonVergleichOptions(ids, stichtag));

    const gezeigt = data && zuordnen(data, paar);
    const aktiv = { links: paar?.links ?? gezeigt?.links?.ID, rechts: paar?.rechts ?? gezeigt?.rechts?.ID };

    function saisonSetzen(seite: SeitenName, id: number) {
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
        urlSetzen({ groesse: neu === "services" ? null : neu });
    }

    function tagSetzen(neu: Zaehltag) {
        setTag(neu);
        urlSetzen({ tag: neu === "fertig" ? null : neu });
    }

    // Ohne Vorsaison gibt es nur die rechte Seite, sie bleibt offen
    const mitBeiden = aktiv.links !== undefined && aktiv.rechts !== undefined;
    const eingeklappt = mitBeiden ? gewaehltEingeklappt : null;

    function umschalten(seite: SeitenName) {
        const neu = eingeklappt === seite ? null : seite;
        const imKopf = document.activeElement?.id === kopfId(seite);
        setGewaehltEingeklappt(neu);
        urlSetzen({ eingeklappt: neu });
        // Knopf und Streifen im Kopf ersetzen sich, der Fokus soll dabei bleiben
        if (imKopf) requestAnimationFrame(() => document.getElementById(kopfId(seite))?.focus({ preventScroll: true }));
    }

    const farben = saisonFarben(saisons.map((s) => s.ID), data?.saisons.map((s) => s.ID) ?? []);
    const seite = (saison: VergleichSaison | undefined): Seite | null => saison && data
        ? { saison, nr: data.saisons.indexOf(saison), farbe: farben.get(saison.ID) ?? "" }
        : null;
    const links = seite(gezeigt?.links);
    const rechts = seite(gezeigt?.rechts);
    const stand = (s: Seite | null) => (!s || isPlaceholderData ? undefined : s.saison.bis ? `bis ${datumText(s.saison.bis)}` : "ganze Saison");

    return (
        <EinklappenContext value={{ eingeklappt, umschalten }}>
            <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                    <div className="flex flex-wrap gap-2" role="group" aria-label="Angezeigte Größe">
                        {GROESSEN.map((g) => (
                            <Button key={g} className="h-10" variant={g === groesse ? "default" : "outline"} aria-pressed={g === groesse} onClick={() => groesseSetzen(g)}>
                                {groessenInfo(g, tag).titel}
                            </Button>
                        ))}
                    </div>
                    {groesse === "services" && (
                        <div className="flex gap-1" role="group" aria-label="Services zählen">
                            <Button className="h-10" variant={tag === "fertig" ? "default" : "outline"} aria-pressed={tag === "fertig"} onClick={() => tagSetzen("fertig")}>Nach Fertigstellung</Button>
                            <Button className="h-10" variant={tag === "annahme" ? "default" : "outline"} aria-pressed={tag === "annahme"} onClick={() => tagSetzen("annahme")}>Nach Annahme</Button>
                        </div>
                    )}
                    <Label className="font-normal">
                        <Checkbox checked={stichtag} onCheckedChange={(wert) => stichtagSetzen(wert === true)} />
                        Gleicher Stichtag (beide Saisons nur bis zum selben Kalendertag)
                    </Label>
                </div>
                <div className={cn("grid gap-4", spalten(eingeklappt))}>
                    {SEITEN.map((name) => name === eingeklappt ? (
                        <Streifen key={name} imKopf seite={name} name={saisons.find((s) => s.ID === aktiv[name])?.Name ?? name} farbe={aktiv[name] === undefined ? undefined : farben.get(aktiv[name])} />
                    ) : (
                        <SaisonWahl
                            key={name} seite={name} saisons={saisons} gewaehlt={aktiv[name]} onWahl={(id) => saisonSetzen(name, id)}
                            stand={stand(name === "links" ? links : rechts)} onEinklappen={mitBeiden ? () => umschalten(name) : undefined}
                        />
                    ))}
                </div>

                {isPending ? <ListenSkeleton /> : isError || !data ? (
                    <ListenFehler titel={error?.message ?? "Der Saisonvergleich konnte nicht geladen werden."} laedt={isFetching} nochmal={refetch} />
                ) : !rechts ? <p className="text-muted-foreground">Noch keine Saison vorhanden.</p> : (
                    <div className={cn("space-y-4 transition-opacity", isPlaceholderData && "opacity-60")}>
                        <Paar links={links} rechts={rechts}>
                            {(s, istRechts) => (
                                <div className="grid grid-cols-1 gap-3 @md:grid-cols-2 @3xl:grid-cols-3 @5xl:grid-cols-4">
                                    {kacheln(tag).map(({ titel, icon, format, wert, zusatz, wenigerIstBesser }) => (
                                        <KennzahlKachel key={titel} titel={titel} icon={icon} wert={wertText(wert(s.saison.gesamt), format)}>
                                            {zusatz && <p>{zusatz(s.saison.gesamt)}</p>}
                                            {links && (istRechts ? (
                                                <p className="flex items-center gap-2">
                                                    <Veraenderung wenigerIstBesser={wenigerIstBesser} anteil={veraenderung(wert(s.saison.gesamt), wert(links.saison.gesamt))} />
                                                    <span>zu {links.saison.Name}</span>
                                                </p>
                                            ) : !eingeklappt && <p>Vergleichswert</p>)}
                                        </KennzahlKachel>
                                    ))}
                                </div>
                            )}
                        </Paar>
                        <VerlaufDiagramm vergleich={data} links={links} rechts={rechts} groesse={groesse} tag={tag} anfangTyp={anfangVerlauf} anfangJeWoche={anfangJeWoche} />
                        <BereichDiagramm vergleich={data} links={links} rechts={rechts} groesse={groesse} tag={tag} anfangTyp={anfangDiagramm} />
                        <DauerDiagramm vergleich={data} links={links} rechts={rechts} anfangTyp={anfangDauer} />
                        <LeistungTabelle vergleich={data} links={links} rechts={rechts} groesse={groesse} tag={tag} />
                        <p className="text-sm text-muted-foreground">
                            Services sind alle einzelnen Leistungen, auch Bindungschecks, Verleih-Material und Handware. Für die Auslastung der Maschinen zählen die Bereiche
                            Skiservice (ohne die Bindungschecks) und Leihski-Service. Aufträge gibt es nur im Skiservice.
                            {data.ohne_datum > 0 && ` ${data.ohne_datum} Services haben kein Datum. Sie zählen in den Summen mit, fehlen aber im Verlauf.`}
                        </p>
                    </div>
                )}
            </div>
        </EinklappenContext>
    );
}
