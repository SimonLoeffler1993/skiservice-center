import type { ZeitraumWerte } from "@/types/analysentypes";
import type { Format } from "../format";

export const GROESSEN = ["umsatz", "positionen", "vorgaenge", "je_position", "je_vorgang", "ski_je_auftrag"] as const;
export type Groesse = (typeof GROESSEN)[number];

function durchschnitt(wert: number, anzahl: number): number | null {
    // Erst in ganze Hundertstel, damit API und Center gleich runden
    return anzahl ? Math.round(Math.round(wert * 100) / anzahl) / 100 : null;
}

export const GROESSE: Record<Groesse, {
    titel: string;
    format: Format;
    // Durchschnitte lassen sich nicht zusammenzählen, also weder stapeln noch als Kreis zeigen
    addierbar: boolean;
    wert: (werte: ZeitraumWerte) => number | null;
}> = {
    umsatz: { titel: "Umsatz", format: "euro", addierbar: true, wert: (w) => w.umsatz },
    positionen: { titel: "Positionen", format: "zahl", addierbar: true, wert: (w) => w.positionen },
    vorgaenge: { titel: "Vorgänge", format: "zahl", addierbar: true, wert: (w) => w.vorgaenge },
    je_position: { titel: "Ø je Position", format: "euro", addierbar: false, wert: (w) => durchschnitt(w.umsatz, w.positionen) },
    je_vorgang: { titel: "Ø je Vorgang", format: "euro", addierbar: false, wert: (w) => durchschnitt(w.umsatz, w.vorgaenge) },
    ski_je_auftrag: { titel: "Ø Ski je Auftrag", format: "komma", addierbar: false, wert: (w) => durchschnitt(w.ski, w.auftraege) },
};

const FELDER = ["umsatz", "positionen", "vorgaenge", "ski", "auftraege"] as const;

export function summe(werte: ZeitraumWerte[]): ZeitraumWerte {
    const ergebnis: ZeitraumWerte = { umsatz: 0, positionen: 0, vorgaenge: 0, ski: 0, auftraege: 0 };
    for (const w of werte) for (const feld of FELDER) ergebnis[feld] += w[feld];
    // Cent-Beträge bleiben beim Addieren genau
    ergebnis.umsatz = Math.round(ergebnis.umsatz * 100) / 100;
    return ergebnis;
}
