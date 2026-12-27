import type { ZeitraumWerte } from "@/types/analysentypes";
import type { Format } from "../format";

// Anzahlen und Auslastung zuerst, danach der Umsatz
export const GROESSEN = ["services", "auftraege", "verleihe", "ski_je_auftrag", "tage_bis_fertig", "umsatz", "je_service", "je_auftrag"] as const;
export type Groesse = (typeof GROESSEN)[number];

// An welchem Tag ein Service zählt. Alle anderen Größen kennen nur einen Tag
export type Zaehltag = "fertig" | "annahme";

type Info = {
    titel: string;
    format: Format;
    // Durchschnitte lassen sich nicht zusammenzählen, also weder stapeln noch als Kreis zeigen
    addierbar: boolean;
    // Ein Rückgang ist gut
    wenigerIstBesser?: boolean;
    wert: (werte: ZeitraumWerte) => number | null;
};

function durchschnitt(wert: number, anzahl: number, stellen = 2): number | null {
    // Erst in ganze Hundertstel, damit API und Center gleich runden
    return anzahl ? Math.round((Math.round(wert * 100) * 10 ** (stellen - 2)) / anzahl) / 10 ** stellen : null;
}

const GROESSE: Record<Exclude<Groesse, "services">, Info> = {
    auftraege: { titel: "Aufträge", format: "zahl", addierbar: true, wert: (w) => w.vorgaenge },
    verleihe: { titel: "Verleihe", format: "zahl", addierbar: true, wert: (w) => w.verleihe },
    ski_je_auftrag: { titel: "Ø Ski je Auftrag", format: "komma", addierbar: false, wert: (w) => durchschnitt(w.ski, w.vorgaenge) },
    tage_bis_fertig: { titel: "Ø Tage bis fertig", format: "komma1", addierbar: false, wenigerIstBesser: true, wert: (w) => durchschnitt(w.dauer_tage, w.dauer_ski, 1) },
    umsatz: { titel: "Umsatz", format: "euro", addierbar: true, wert: (w) => w.umsatz },
    je_service: { titel: "Ø je Service", format: "euro", addierbar: false, wert: (w) => durchschnitt(w.umsatz, w.positionen_umsatz) },
    je_auftrag: { titel: "Ø je Auftrag", format: "euro", addierbar: false, wert: (w) => durchschnitt(w.umsatz_auftraege, w.vorgaenge) },
};

export function groessenInfo(groesse: Groesse, tag: Zaehltag): Info {
    if (groesse !== "services") return GROESSE[groesse];
    return { titel: "Services", format: "zahl", addierbar: true, wert: (w) => (tag === "fertig" ? w.positionen_fertig : w.positionen) };
}

const LEER: ZeitraumWerte = {
    umsatz: 0, positionen: 0, positionen_fertig: 0, positionen_umsatz: 0, vorgaenge: 0, umsatz_auftraege: 0, ski: 0, verleihe: 0, dauer_ski: 0, dauer_tage: 0,
};
const FELDER = Object.keys(LEER) as (keyof ZeitraumWerte)[];

export function summe(werte: ZeitraumWerte[]): ZeitraumWerte {
    const ergebnis = { ...LEER };
    for (const w of werte) for (const feld of FELDER) ergebnis[feld] += w[feld];
    // Cent-Beträge bleiben beim Addieren genau
    ergebnis.umsatz = Math.round(ergebnis.umsatz * 100) / 100;
    ergebnis.umsatz_auftraege = Math.round(ergebnis.umsatz_auftraege * 100) / 100;
    return ergebnis;
}
