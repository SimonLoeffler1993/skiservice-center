"use client";

import { useQuery } from "@tanstack/react-query";
import { CalendarDays, Wrench } from "lucide-react";
import { useState } from "react";

import { ListenFehler, ListenSkeleton } from "@/components/liste/ListenTeile";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { saisonVergleichOptions } from "@/hooks/useAnalysenOptions";
import { cn } from "@/lib/utils";
import type { DiagrammTyp, SaisonVergleich, Teil, VergleichSaison } from "@/types/analysentypes";
import type { SaisonsNamenListe } from "@/types/saison";
import type { Bericht, BerichtAbschnitt } from "../bericht";
import ExportKnoepfe from "../ExportKnoepfe";
import { saisonFarben } from "../farben";
import { datumText } from "../format";
import { urlSetzen } from "../url";
import BereichDiagramm from "./BereichDiagramm";
import DauerDiagramm from "./DauerDiagramm";
import { EinklappenContext, kopfId, offeneSeiten, SEITEN, type SeitenName, spalten, Streifen } from "./einklappen";
import { type Groesse, groessenInfo, GROESSEN, nachTag, type Zaehltag } from "./groesse";
import KennzahlKacheln from "./KennzahlKacheln";
import LeistungTabelle from "./LeistungTabelle";
import type { Seite } from "./Paar";
import SaisonWahl from "./SaisonWahl";
import VerlaufDiagramm from "./VerlaufDiagramm";

const TEILE = [
    { teil: "skiservice", titel: "Skiservice", icon: Wrench },
    { teil: "verleih", titel: "Verleih", icon: CalendarDays },
] as const;

const FUSSNOTE: Record<Teil, string> = {
    skiservice: "Services sind die Services an Kundenski. Bindungschecks und Services an Leihski zählen extra. Aufträge, Ski und Kunden zählen auch dann nur einmal, wenn Service und Bindungscheck bestellt sind.",
    verleih: "Verliehenes Material zählt jede Materialzeile eines Verleihs, z. B. ein Set aus Ski, Schuhen und Stöcken einmal.",
};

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

export default function Saisonvergleich({ saisons, anfangTeil, anfangPaar, anfangStichtag, anfangGroesse, anfangTag, anfangDiagramm, anfangDauer, anfangVerlauf, anfangJeWoche, anfangEingeklappt }: {
    saisons: SaisonsNamenListe;
    anfangTeil: Teil;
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
    const [teil, setTeil] = useState(anfangTeil);
    const [paar, setPaar] = useState(anfangPaar);
    const [stichtag, setStichtag] = useState(anfangStichtag);
    const [groesse, setGroesse] = useState(anfangGroesse);
    const [tag, setTag] = useState(anfangTag);
    const [gewaehltEingeklappt, setGewaehltEingeklappt] = useState(anfangEingeklappt);
    // Sortiert, damit Tauschen nichts neu lädt
    const ids = paar ? [paar.links, paar.rechts].sort((a, b) => a - b) : [];
    const { data, isPending, isFetching, isError, error, isPlaceholderData, refetch } = useQuery(saisonVergleichOptions(teil, ids, stichtag));

    const gezeigt = data && zuordnen(data, paar);
    const aktiv = { links: paar?.links ?? gezeigt?.links?.ID, rechts: paar?.rechts ?? gezeigt?.rechts?.ID };

    function teilSetzen(neu: Teil) {
        if (neu === teil) return;
        setTeil(neu);
        setGroesse(GROESSEN[neu][0]);
        // Die gezeigten Saisons bleiben stehen, während der andere Teil lädt
        if (!paar && aktiv.links !== undefined && aktiv.rechts !== undefined) setPaar({ links: aktiv.links, rechts: aktiv.rechts });
        urlSetzen({ teil: neu === "skiservice" ? null : neu, groesse: null });
    }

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
        urlSetzen({ groesse: neu === GROESSEN[teil][0] ? null : neu });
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

    const titelTeil = TEILE.find((t) => t.teil === teil)?.titel ?? "";
    const fussnote = FUSSNOTE[teil]
        + (data?.ohne_datum ? ` ${data.ohne_datum} Einträge haben kein Datum. Sie zählen in den Summen mit, fehlen aber im Verlauf.` : "");

    function bericht(abschnitte: BerichtAbschnitt[]): Bericht {
        const offen = rechts ? offeneSeiten(links, rechts, eingeklappt) : [];
        return {
            art: "saisonvergleich",
            titel: `${titelTeil}: ${offen.length > 1 ? "Saisonvergleich" : `Saison ${offen[0]?.saison.Name ?? ""}`}`,
            saisons: offen.map((s) => s.saison.Name),
            angaben: [
                offen.map((s) => `${s.saison.Name}: ${stand(s)}`).join(" · "),
                `${teil === "skiservice" ? `Services und Bindungschecks gezählt nach ${tag === "fertig" ? "Fertigstellung" : "Annahme"}. ` : ""}Umsatz ist der Auftragswert, auch noch nicht bezahlt.`,
            ],
            abschnitte, fussnote,
        };
    }

    return (
        <EinklappenContext value={{ eingeklappt, umschalten }}>
            <div className="space-y-4">
                <div className="flex gap-2" role="group" aria-label="Skiservice oder Verleih">
                    {TEILE.map(({ teil: t, titel, icon: Icon }) => (
                        <Button key={t} className="h-12 px-6 text-base" variant={t === teil ? "default" : "outline"} aria-pressed={t === teil} onClick={() => teilSetzen(t)}>
                            <Icon /> {titel}
                        </Button>
                    ))}
                </div>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                    <div className="flex flex-wrap gap-2" role="group" aria-label="Angezeigte Größe">
                        {GROESSEN[teil].map((g) => (
                            <Button key={g} className="h-10" variant={g === groesse ? "default" : "outline"} aria-pressed={g === groesse} onClick={() => groesseSetzen(g)}>
                                {groessenInfo(g, tag).titel}
                            </Button>
                        ))}
                    </div>
                    {nachTag(groesse) && (
                        <div className="flex gap-1" role="group" aria-label="Tag, an dem gezählt wird">
                            <Button className="h-10" variant={tag === "fertig" ? "default" : "outline"} aria-pressed={tag === "fertig"} onClick={() => tagSetzen("fertig")}>Nach Fertigstellung</Button>
                            <Button className="h-10" variant={tag === "annahme" ? "default" : "outline"} aria-pressed={tag === "annahme"} onClick={() => tagSetzen("annahme")}>Nach Annahme</Button>
                        </div>
                    )}
                    <Label className="font-normal">
                        <Checkbox checked={stichtag} onCheckedChange={(wert) => stichtagSetzen(wert === true)} />
                        Gleicher Stichtag (beide Saisons nur bis zum selben Kalendertag)
                    </Label>
                    {links && rechts && (
                        <ExportKnoepfe
                            excelUrl={`/api/export/analysen/vergleich?saisons=${links.saison.ID},${rechts.saison.ID}&stichtag=${stichtag ? 1 : 0}`}
                            bericht={bericht} gesperrt={isPlaceholderData}
                        />
                    )}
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
                        <KennzahlKacheln teil={teil} links={links} rechts={rechts} tag={tag} />
                        <VerlaufDiagramm vergleich={data} links={links} rechts={rechts} groesse={groesse} tag={tag} anfangTyp={anfangVerlauf} anfangJeWoche={anfangJeWoche} />
                        {teil === "verleih" && <BereichDiagramm vergleich={data} links={links} rechts={rechts} groesse={groesse} tag={tag} anfangTyp={anfangDiagramm} />}
                        {teil === "skiservice" && <DauerDiagramm vergleich={data} links={links} rechts={rechts} anfangTyp={anfangDauer} />}
                        <LeistungTabelle vergleich={data} links={links} rechts={rechts} groesse={groesse} tag={tag} />
                        <p className="text-sm text-muted-foreground">{fussnote}</p>
                    </div>
                )}
            </div>
        </EinklappenContext>
    );
}
