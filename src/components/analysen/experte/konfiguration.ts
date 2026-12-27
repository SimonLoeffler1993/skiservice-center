import { type AnalyseKonfiguration, AnalyseKonfigurationSchema, type PivotAnfrage } from "@/types/analysentypes";

export type Vorlage = { name: string; konfiguration: AnalyseKonfiguration };

function vorlage(name: string, teil: Partial<AnalyseKonfiguration>): Vorlage {
    return { name, konfiguration: AnalyseKonfigurationSchema.parse(teil) };
}

// Fertige Auswertungen zum Start. Saisons nur relativ ("letzte 3"), damit sie nächstes Jahr noch passen
export const VORLAGEN: Vorlage[] = [
    vorlage("Services je Leistung und Saison", {
        zeilen: ["bereich", "leistung"], spalten: ["saison"], kennzahlen: ["positionen", "bindungschecks", "umsatz"], letzte_saisons: 3, stichtag: true, anzeige: "vorsaison", datum: "fertig",
        filter: [{ feld: "bereich", werte: ["Skiservice", "Bindungscheck"] }],
    }),
    vorlage("Verleih je Preis und Saison", {
        zeilen: ["bereich", "leistung"], spalten: ["saison"], kennzahlen: ["material", "verleihe", "umsatz"], letzte_saisons: 3, stichtag: true, anzeige: "vorsaison",
        filter: [{ feld: "bereich", werte: ["Saisonverleih", "Tagesverleih"] }],
    }),
    vorlage("Auslastung je Kalenderwoche", {
        zeilen: ["woche"], spalten: ["saison"], kennzahlen: ["positionen", "leihski_services"], letzte_saisons: 3, datum: "fertig", ansicht: "diagramm",
        filter: [{ feld: "bereich", werte: ["Skiservice", "Leihski-Service"] }],
    }),
    vorlage("Dauer bis fertig", {
        zeilen: ["dauer"], spalten: ["saison"], kennzahlen: ["ski", "tage_bis_fertig"], letzte_saisons: 3, filter: [{ feld: "bereich", werte: ["Skiservice"] }],
    }),
    vorlage("Umsatz je Leistung und Saison", { zeilen: ["bereich", "leistung"], spalten: ["saison"], letzte_saisons: 3, stichtag: true, anzeige: "vorsaison" }),
    vorlage("Umsatz je Monat", { zeilen: ["monat"], spalten: ["saison"], letzte_saisons: 3, diagramm: "linie" }),
    vorlage("Stoßzeiten nach Wochentag", { zeilen: ["wochentag"], kennzahlen: ["positionen", "bindungschecks", "vorgaenge", "verleihe"], letzte_saisons: 1 }),
    vorlage("Neu- und Stammkunden", { zeilen: ["kundenart"], spalten: ["saison"], kennzahlen: ["kunden", "umsatz", "durchschnitt"], letzte_saisons: 3 }),
    vorlage("Woher die Kunden kommen", { zeilen: ["plz", "ort"], spalten: ["saison"], kennzahlen: ["kunden", "umsatz"] }),
    vorlage("Leihski nach Hersteller und Modell", {
        zeilen: ["hersteller", "modell"], spalten: ["saison"], kennzahlen: ["material", "umsatz"], diagramm: "balken",
        filter: [{ feld: "bereich", werte: ["Saisonverleih", "Tagesverleih"] }],
    }),
    vorlage("Offene Beträge je Kunde", {
        zeilen: ["bereich", "kunde"], letzte_saisons: 0, filter: [{ feld: "bezahlstatus", werte: ["offen"] }],
    }),
];

export const STANDARD = VORLAGEN[0].konfiguration;

// Konfiguration aus der Adresse, bei Unlesbarem die Standardauswertung
export function leseKonfiguration(text: string | null): AnalyseKonfiguration {
    if (!text) return STANDARD;
    try {
        return AnalyseKonfigurationSchema.safeParse(JSON.parse(text)).data ?? STANDARD;
    } catch {
        return STANDARD;
    }
}

// Nur was die API zum Rechnen braucht: Anzeige und Ansicht lösen keine neue Abfrage aus
export function alsAnfrage(k: AnalyseKonfiguration): PivotAnfrage {
    return {
        zeilen: k.zeilen, spalten: k.spalten, kennzahlen: k.kennzahlen, filter: k.filter.filter((f) => f.werte.length > 0),
        saisons: k.saisons, letzte_saisons: k.letzte_saisons, stichtag: k.stichtag, datum: k.datum,
    };
}
