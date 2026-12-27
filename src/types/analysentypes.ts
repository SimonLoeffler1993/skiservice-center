import { z } from "zod";

export const MAX_ZEILENFELDER = 3;
export const MAX_SPALTENFELDER = 2;

export const FeldSchema = z.enum([
    "saison", "monat", "woche", "wochentag", "bereich", "leistung", "status", "bezahlstatus", "zahlungsart", "dauer",
    "skiart", "hersteller", "modell", "kunde", "kundenart", "plz", "ort",
]);
export type Feld = z.infer<typeof FeldSchema>;

export const KennzahlSchema = z.enum(["umsatz", "positionen", "bindungschecks", "leihski_services", "vorgaenge", "verleihe", "material", "kunden", "durchschnitt", "je_position", "ski", "ski_je_auftrag", "tage_bis_fertig"]);
export type Kennzahl = z.infer<typeof KennzahlSchema>;

export const AnalyseKatalogSchema = z.object({
    felder: z.array(z.object({ schluessel: FeldSchema, titel: z.string(), gruppe: z.string() })),
    kennzahlen: z.array(z.object({ schluessel: KennzahlSchema, titel: z.string(), euro: z.boolean(), stellen: z.number().int() })),
});
export type AnalyseKatalog = z.infer<typeof AnalyseKatalogSchema>;

export const PivotAnfrageSchema = z.object({
    zeilen: z.array(FeldSchema).max(MAX_ZEILENFELDER).default([]),
    spalten: z.array(FeldSchema).max(MAX_SPALTENFELDER).default([]),
    kennzahlen: z.array(KennzahlSchema).min(1).default(["umsatz"]),
    filter: z.array(z.object({ feld: FeldSchema, werte: z.array(z.string()) })).default([]),
    // Feste Auswahl, leer: die neuesten nach letzte_saisons (0 = alle)
    saisons: z.array(z.number().int()).default([]),
    letzte_saisons: z.number().int().min(0).max(50).default(2),
    stichtag: z.boolean().default(false),
    // Tag für Monat, Woche, Wochentag und Stichtag
    datum: z.enum(["annahme", "fertig"]).default("annahme"),
});
export type PivotAnfrage = z.infer<typeof PivotAnfrageSchema>;

export const AnzeigeSchema = z.enum(["wert", "zeile", "spalte", "vorsaison"]);
export type Anzeige = z.infer<typeof AnzeigeSchema>;

export const DiagrammTypSchema = z.enum(["saeulen", "balken", "gestapelt", "linie", "kreis"]);
export type DiagrammTyp = z.infer<typeof DiagrammTypSchema>;
// Im Saisonvergleich keine Linie: Bereiche haben keine Reihenfolge
export const VERGLEICH_DIAGRAMME: readonly DiagrammTyp[] = ["saeulen", "balken", "gestapelt", "kreis"];

// Anfrage und wie sie angezeigt wird, so auch gespeichert
export const AnalyseKonfigurationSchema = PivotAnfrageSchema.extend({
    anzeige: AnzeigeSchema.default("wert"),
    ansicht: z.enum(["tabelle", "diagramm"]).default("tabelle"),
    diagramm: DiagrammTypSchema.default("saeulen"),
    // Im Diagramm gezeigter Wert, null = der erste aus kennzahlen
    diagramm_kennzahl: KennzahlSchema.nullable().default(null),
});
export type AnalyseKonfiguration = z.infer<typeof AnalyseKonfigurationSchema>;

// Werte in der Reihenfolge der Kennzahlen, null = nicht berechenbar
const ZelleSchema = z.array(z.number().nullable());
export type Zelle = z.infer<typeof ZelleSchema>;

const PivotZeileSchema = z.object({
    // Kürzer als die Anzahl der Zeilenfelder = Zwischensumme
    pfad: z.array(z.string()),
    zellen: z.array(ZelleSchema),
    gesamt: ZelleSchema,
});
export type PivotZeile = z.infer<typeof PivotZeileSchema>;

export const PivotErgebnisSchema = z.object({
    spalten: z.array(z.array(z.string())),
    zeilen: z.array(PivotZeileSchema),
    gesamt: PivotZeileSchema,
    saisons: z.array(z.string()),
    ohne_datum: z.number().int(),
});
export type PivotErgebnis = z.infer<typeof PivotErgebnisSchema>;

// Der Saisonvergleich zeigt immer nur einen Teil
export const TeilSchema = z.enum(["skiservice", "verleih"]);
export type Teil = z.infer<typeof TeilSchema>;

// Werte, die sich über Wochen, Monate und Bereiche addieren lassen
const ZeitraumWerteSchema = z.object({
    umsatz: z.number(),
    // Alles zusammen, für die Zeilen je Bereich und Leistung. Ohne _fertig am Tag der Annahme gezählt
    positionen: z.number().int(),
    positionen_fertig: z.number().int(),
    // Services an Kundenski und Bindungschecks getrennt
    services: z.number().int(),
    services_fertig: z.number().int(),
    umsatz_services: z.number(),
    bindungschecks: z.number().int(),
    bindungschecks_fertig: z.number().int(),
    umsatz_bindungschecks: z.number(),
    leihski_services: z.number().int(),
    // Aufträge und ihre Ski, nur Skiservice
    vorgaenge: z.number().int(),
    ski: z.number().int(),
    verleihe: z.number().int(),
    // Materialzeilen der Verleihe
    material: z.number().int(),
    // Fertige Ski und ihre Tage von der Annahme bis zur Fertigstellung
    dauer_ski: z.number().int(),
    dauer_tage: z.number().int(),
});
export type ZeitraumWerte = z.infer<typeof ZeitraumWerteSchema>;

// Durchschnitte rechnet vergleich/groesse.ts, damit sie überall gleich gerundet sind
const VergleichWerteSchema = ZeitraumWerteSchema.extend({
    kunden: z.number().int(),
    // Angenommen, aber noch nicht fertig
    offen: z.number().int(),
    services_offen: z.number().int(),
    bindungschecks_offen: z.number().int(),
    dauer_max: z.number().int().nullable(),
    // Ski je Dauer, in der Reihenfolge von dauer_stufen
    dauer_stufen: z.array(z.number().int()),
});
export type VergleichWerte = z.infer<typeof VergleichWerteSchema>;

const VergleichZeileSchema = z.object({
    bereich: z.string(),
    leistung: z.string().nullable(),
    werte: z.array(VergleichWerteSchema),
});
export type VergleichZeile = z.infer<typeof VergleichZeileSchema>;

export const SaisonVergleichSchema = z.object({
    teil: TeilSchema,
    dauer_stufen: z.array(z.string()),
    // Älteste zuerst
    saisons: z.array(z.object({
        ID: z.number().int(),
        Name: z.string(),
        // Nur bis zu diesem Tag ausgewertet
        bis: z.string().nullable(),
        gesamt: VergleichWerteSchema,
        // Je Woche die Bereiche mit Vorgängen, null = liegt noch in der Zukunft
        verlauf: z.array(z.array(ZeitraumWerteSchema.extend({ bereich: z.string() })).nullable()),
        monate: z.array(ZeitraumWerteSchema.extend({ monat: z.string() })),
    })),
    wochen: z.array(z.string()),
    bereiche: z.array(VergleichZeileSchema),
    leistungen: z.array(VergleichZeileSchema),
    ohne_datum: z.number().int(),
});
export type SaisonVergleich = z.infer<typeof SaisonVergleichSchema>;
export type VergleichSaison = SaisonVergleich["saisons"][number];

export const GespeicherteAnalyseSchema = z.object({
    ID: z.number().int(),
    Name: z.string(),
    Konfiguration: AnalyseKonfigurationSchema,
});
export type GespeicherteAnalyse = z.infer<typeof GespeicherteAnalyseSchema>;
