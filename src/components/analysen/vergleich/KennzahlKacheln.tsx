"use client";

import { CalendarDays, Clock, Euro, FileText, Gauge, type LucideIcon, MountainSnow, Package, Snowflake, Users, Wrench } from "lucide-react";

import KennzahlKachel from "@/components/werkstatt/KennzahlKachel";
import type { Teil, VergleichWerte } from "@/types/analysentypes";
import { berichtSeite, useBerichtAbschnitt, veraenderungZelle } from "../bericht";
import { type Format, veraenderung, wertText } from "../format";
import Veraenderung from "../Veraenderung";
import { offeneSeiten, useEinklappen } from "./einklappen";
import { groessenInfo, type Zaehltag } from "./groesse";
import Paar, { type Seite } from "./Paar";

type Kachel = {
    titel: string;
    icon: LucideIcon;
    format: Format;
    wenigerIstBesser?: boolean;
    wert: (werte: VergleichWerte) => number | null;
    // Kleine Angabe unter der Zahl
    zusatz?: (werte: VergleichWerte) => string;
};

const KUNDEN: Kachel = { titel: "Kunden", icon: Users, format: "zahl", wert: (w) => w.kunden };
const offenText = (tag: Zaehltag, offen: number) => `${tag === "fertig" ? "fertig, " : "angenommen, davon "}${offen} noch offen`;

const KACHELN: Record<Teil, (tag: Zaehltag) => Kachel[]> = {
    skiservice: (tag) => [
        { ...groessenInfo("services", tag), icon: Wrench, zusatz: (w) => offenText(tag, w.services_offen) },
        { ...groessenInfo("bindungschecks", tag), icon: Gauge, zusatz: (w) => offenText(tag, w.bindungschecks_offen) },
        { ...groessenInfo("umsatz_services", tag), icon: Euro },
        { ...groessenInfo("umsatz_bindungschecks", tag), icon: Euro },
        { ...groessenInfo("leihski_services", tag), icon: Snowflake },
        { ...groessenInfo("auftraege", tag), icon: FileText },
        { ...groessenInfo("ski_je_auftrag", tag), icon: MountainSnow },
        { ...groessenInfo("tage_bis_fertig", tag), icon: Clock, zusatz: (w) => (w.dauer_max === null ? "noch keine fertig" : `längster Fall: ${w.dauer_max} ${w.dauer_max === 1 ? "Tag" : "Tage"}`) },
        KUNDEN,
    ],
    verleih: (tag) => [
        { ...groessenInfo("verleihe", tag), icon: CalendarDays },
        { ...groessenInfo("material", tag), icon: Package },
        KUNDEN,
        { ...groessenInfo("umsatz", tag), icon: Euro },
        { ...groessenInfo("je_verleih", tag), icon: Euro },
    ],
};

// Die wichtigsten Zahlen je Saison, rechts mit der Veränderung zu links
export default function KennzahlKacheln({ teil, links, rechts, tag }: { teil: Teil; links: Seite | null; rechts: Seite; tag: Zaehltag }) {
    const { eingeklappt } = useEinklappen();
    const liste = KACHELN[teil](tag);

    useBerichtAbschnitt(0, () => ({
        seiten: offeneSeiten(links, rechts, eingeklappt).map((s) => berichtSeite(s, [{
            art: "kacheln",
            kacheln: liste.map(({ titel, format, wert, zusatz, wenigerIstBesser }) => {
                const gegen = s === rechts && links
                    ? veraenderungZelle(veraenderung(wert(s.saison.gesamt), wert(links.saison.gesamt)), wenigerIstBesser)
                    : null;
                return {
                    titel, text: wertText(wert(s.saison.gesamt), format), zusatz: zusatz?.(s.saison.gesamt) ?? "",
                    veraenderung: gegen && links ? `${gegen.text} zu ${links.saison.Name}` : "", ton: gegen?.ton ?? null,
                };
            }),
        }])),
    }));

    return (
        <Paar links={links} rechts={rechts}>
            {(s, istRechts) => (
                <div className="grid grid-cols-1 gap-3 @md:grid-cols-2 @3xl:grid-cols-3 @5xl:grid-cols-4">
                    {liste.map(({ titel, icon, format, wert, zusatz, wenigerIstBesser }) => (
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
    );
}
