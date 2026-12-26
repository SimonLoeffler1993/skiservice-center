"use client";

import { useQuery } from "@tanstack/react-query";
import { Euro, FileText, type LucideIcon, Sigma, Users } from "lucide-react";
import { useState } from "react";

import { ListenFehler, ListenSkeleton } from "@/components/liste/ListenTeile";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import KennzahlKachel from "@/components/werkstatt/KennzahlKachel";
import { saisonVergleichOptions } from "@/hooks/useAnalysenOptions";
import { cn } from "@/lib/utils";
import { MAX_VERGLEICH, type VergleichWerte } from "@/types/analysentypes";
import type { SaisonsNamenListe } from "@/types/saison";
import { saisonFarben } from "../farben";
import { datumText, veraenderung, wertText } from "../format";
import SaeulenDiagramm from "../SaeulenDiagramm";
import { urlSetzen } from "../url";
import Veraenderung from "../Veraenderung";
import LeistungTabelle from "./LeistungTabelle";
import VerlaufDiagramm from "./VerlaufDiagramm";

const KACHELN: { feld: keyof VergleichWerte; titel: string; icon: LucideIcon; euro: boolean }[] = [
    { feld: "umsatz", titel: "Umsatz", icon: Euro, euro: true },
    { feld: "vorgaenge", titel: "Vorgänge", icon: FileText, euro: false },
    { feld: "kunden", titel: "Kunden", icon: Users, euro: false },
    { feld: "durchschnitt", titel: "Ø je Vorgang", icon: Sigma, euro: true },
];

export default function Saisonvergleich({ saisons, anfangSaisons, anfangStichtag }: {
    saisons: SaisonsNamenListe;
    // Leer: aktuelle und Vorsaison
    anfangSaisons: number[];
    anfangStichtag: boolean;
}) {
    const [gewaehlt, setGewaehlt] = useState(anfangSaisons);
    const [stichtag, setStichtag] = useState(anfangStichtag);
    const { data, isPending, isFetching, isError, error, isPlaceholderData, refetch } = useQuery(saisonVergleichOptions(gewaehlt, stichtag));

    // Ohne eigene Auswahl gilt die der API
    const aktiv = gewaehlt.length ? gewaehlt : data?.saisons.map((s) => s.ID) ?? [];

    function umschalten(id: number) {
        const neu = aktiv.includes(id) ? aktiv.filter((s) => s !== id) : [...aktiv, id].sort((a, b) => a - b);
        if (neu.length === 0 || neu.length > MAX_VERGLEICH) return;
        setGewaehlt(neu);
        urlSetzen({ saisons: neu.join(",") });
    }

    function stichtagSetzen(an: boolean) {
        setStichtag(an);
        urlSetzen({ stichtag: an ? null : "0" });
    }

    const farben = saisonFarben(saisons.map((s) => s.ID), data?.saisons.map((s) => s.ID) ?? []);
    const neueste = data?.saisons.at(-1);

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Saisons">
                    {[...saisons].sort((a, b) => b.ID - a.ID).map((s) => {
                        const an = aktiv.includes(s.ID);
                        return (
                            <Button
                                key={s.ID} variant={an ? "default" : "outline"} aria-pressed={an} onClick={() => umschalten(s.ID)}
                                disabled={!an && aktiv.length >= MAX_VERGLEICH}
                            >
                                {s.Name}
                            </Button>
                        );
                    })}
                </div>
                <Label className="font-normal">
                    <Checkbox checked={stichtag} onCheckedChange={(wert) => stichtagSetzen(wert === true)} />
                    Gleicher Stichtag (Vorsaisons nur bis zum selben Kalendertag)
                </Label>
            </div>

            {isPending ? <ListenSkeleton /> : isError || !data ? (
                <ListenFehler titel={error?.message ?? "Der Saisonvergleich konnte nicht geladen werden."} laedt={isFetching} nochmal={refetch} />
            ) : !neueste ? <p className="text-muted-foreground">Noch keine Saison vorhanden.</p> : (
                <div className={cn("space-y-4 transition-opacity", isPlaceholderData && "opacity-60")}>
                    {data.saisons.some((s) => s.bis) && (
                        <p className="text-sm text-muted-foreground">
                            Stand: {data.saisons.map((s) => `${s.Name} ${s.bis ? `bis ${datumText(s.bis)}` : "ganze Saison"}`).join(" · ")}
                        </p>
                    )}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:gap-4 xl:grid-cols-4">
                        {KACHELN.map(({ feld, titel, icon, euro }) => (
                            <KennzahlKachel key={feld} titel={titel} icon={icon} wert={wertText(neueste.gesamt[feld], euro)} einheit={neueste.Name}>
                                {data.saisons.slice(0, -1).reverse().map((s) => (
                                    <p key={s.ID} className="flex items-baseline justify-between gap-3">
                                        <span>{s.Name}: {wertText(s.gesamt[feld], euro)}</span>
                                        <Veraenderung anteil={veraenderung(neueste.gesamt[feld], s.gesamt[feld])} />
                                    </p>
                                ))}
                            </KennzahlKachel>
                        ))}
                    </div>
                    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                        <section className="min-w-0 space-y-3 rounded-xl border bg-card p-4">
                            <h2 className="font-semibold">Umsatz im Lauf der Saison</h2>
                            <VerlaufDiagramm vergleich={data} farben={farben} />
                        </section>
                        <section className="min-w-0 space-y-3 rounded-xl border bg-card p-4">
                            <h2 className="font-semibold">Umsatz je Bereich</h2>
                            <SaeulenDiagramm
                                euro
                                gruppen={data.bereiche.map((b) => ({ titel: b.bereich, ...Object.fromEntries(data.saisons.map((s, nr) => [`s${s.ID}`, b.werte[nr].umsatz])) }))}
                                reihen={data.saisons.map((s) => ({ schluessel: `s${s.ID}`, name: s.Name, farbe: farben.get(s.ID) ?? "" }))}
                            />
                        </section>
                    </div>
                    <LeistungTabelle vergleich={data} />
                    {data.ohne_datum > 0 && (
                        <p className="text-sm text-muted-foreground">
                            {data.ohne_datum} Positionen haben kein Datum. Sie zählen in den Summen mit, fehlen aber im Verlauf.
                        </p>
                    )}
                </div>
            )}
        </div>
    );
}
