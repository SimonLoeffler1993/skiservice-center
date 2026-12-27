import type { Teil, ZeitraumWerte } from "@/types/analysentypes";
import type { Format } from "../format";

// Je Teil die eigenen Größen, die erste ist der Standard
export const GROESSEN = {
    skiservice: ["services", "bindungschecks", "umsatz_services", "umsatz_bindungschecks", "leihski_services", "auftraege", "ski_je_auftrag", "tage_bis_fertig", "je_service", "je_auftrag"],
    verleih: ["verleihe", "material", "umsatz", "je_verleih"],
} as const satisfies Record<Teil, readonly string[]>;
export type Groesse = (typeof GROESSEN)[Teil][number];

// Teil und Größe aus der Adresse. Alte Links kannten keinen Teil und nur einen gemeinsamen Umsatz
export function leseGroesse(teilText: unknown, groesseText: unknown): { teil: Teil; groesse: Groesse } {
    const teil = teilText === "verleih" || (teilText === undefined && groesseText === "verleihe") ? "verleih" : "skiservice";
    const gesucht = teil === "skiservice" && groesseText === "umsatz" ? "umsatz_services" : groesseText;
    return { teil, groesse: GROESSEN[teil].find((g) => g === gesucht) ?? GROESSEN[teil][0] };
}

// An welchem Tag ein Service oder Bindungscheck zählt. Alle anderen Größen kennen nur einen Tag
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

const GROESSE: Record<Exclude<Groesse, "services" | "bindungschecks">, Info> = {
    umsatz_services: { titel: "Umsatz Services", format: "euro", addierbar: true, wert: (w) => w.umsatz_services },
    umsatz_bindungschecks: { titel: "Umsatz Bindungschecks", format: "euro", addierbar: true, wert: (w) => w.umsatz_bindungschecks },
    leihski_services: { titel: "Leihski-Services", format: "zahl", addierbar: true, wert: (w) => w.leihski_services },
    auftraege: { titel: "Aufträge", format: "zahl", addierbar: true, wert: (w) => w.vorgaenge },
    ski_je_auftrag: { titel: "Ø Ski je Auftrag", format: "komma", addierbar: false, wert: (w) => durchschnitt(w.ski, w.vorgaenge) },
    tage_bis_fertig: { titel: "Ø Tage bis fertig", format: "komma1", addierbar: false, wenigerIstBesser: true, wert: (w) => durchschnitt(w.dauer_tage, w.dauer_ski, 1) },
    je_service: { titel: "Ø je Service", format: "euro", addierbar: false, wert: (w) => durchschnitt(w.umsatz_services, w.services) },
    je_auftrag: { titel: "Ø je Auftrag", format: "euro", addierbar: false, wert: (w) => durchschnitt(w.umsatz, w.vorgaenge) },
    verleihe: { titel: "Verleihe", format: "zahl", addierbar: true, wert: (w) => w.verleihe },
    material: { titel: "Verliehenes Material", format: "zahl", addierbar: true, wert: (w) => w.material },
    umsatz: { titel: "Umsatz", format: "euro", addierbar: true, wert: (w) => w.umsatz },
    je_verleih: { titel: "Ø je Verleih", format: "euro", addierbar: false, wert: (w) => durchschnitt(w.umsatz, w.verleihe) },
};

// Diese beiden haben einen Tag der Annahme und einen der Fertigstellung
export const nachTag = (groesse: Groesse): groesse is "services" | "bindungschecks" => groesse === "services" || groesse === "bindungschecks";

export function groessenInfo(groesse: Groesse, tag: Zaehltag): Info {
    if (!nachTag(groesse)) return GROESSE[groesse];
    return {
        titel: groesse === "services" ? "Services" : "Bindungschecks", format: "zahl", addierbar: true,
        wert: (w) => w[tag === "fertig" ? `${groesse}_fertig` as const : groesse],
    };
}

// In der Tabelle zeigt jede Zeile ihre eigene Anzahl bzw. ihren eigenen Umsatz, sonst blieben die anderen Bereiche leer
export function zeilenInfo(groesse: Groesse, tag: Zaehltag): Info {
    if (nachTag(groesse) || groesse === "leihski_services") {
        return { titel: "Anzahl", format: "zahl", addierbar: true, wert: (w) => (tag === "fertig" ? w.positionen_fertig : w.positionen) };
    }
    return groessenInfo(groesse === "umsatz_services" || groesse === "umsatz_bindungschecks" ? "umsatz" : groesse, tag);
}

const LEER: ZeitraumWerte = {
    umsatz: 0, positionen: 0, positionen_fertig: 0, services: 0, services_fertig: 0, umsatz_services: 0,
    bindungschecks: 0, bindungschecks_fertig: 0, umsatz_bindungschecks: 0, leihski_services: 0,
    vorgaenge: 0, ski: 0, verleihe: 0, material: 0, dauer_ski: 0, dauer_tage: 0,
};
const FELDER = Object.keys(LEER) as (keyof ZeitraumWerte)[];

export function summe(werte: ZeitraumWerte[]): ZeitraumWerte {
    const ergebnis = { ...LEER };
    for (const w of werte) for (const feld of FELDER) ergebnis[feld] += w[feld];
    // Cent-Beträge bleiben beim Addieren genau
    for (const feld of ["umsatz", "umsatz_services", "umsatz_bindungschecks"] as const) ergebnis[feld] = Math.round(ergebnis[feld] * 100) / 100;
    return ergebnis;
}
