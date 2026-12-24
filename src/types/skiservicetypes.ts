import { z } from "zod";
import { BindungsdatenReadSchema, type BindungsdatenEingabe } from "./bindungsdatentypes";
import { kundeSchema } from "./skikundentypes";
import { type BezahltFilter, type JaNein } from "./liste";

export const SkiSchema = z.object({
    id: z.number().int(),
    auftrag_id: z.number().int(),
    service: z.string(),
    preis: z.number(),
    status: z.number().int().nullable().optional(),
    komentar: z.string().nullable().optional(),
    dabei: z.number().int().nullable().optional(),
    fertig_date: z.string().nullable().optional(),
    bindung_id: z.number().int(),
    bindung_check: z.boolean().default(false),
    bindung_preis: z.number(),
    name: z.string().nullable().optional(),
    band: z.number().int(),
    sack: z.number().int(),
    bindung_status: z.boolean().default(false),
    gepueft: z.iso.date().nullable().optional(), // ISO date string "YYYY-MM-DD"
    bindungsdaten: BindungsdatenReadSchema.nullish(),
    // Gewählte Leistung aus der Preisliste, fehlt bei alten Ski ohne Zuordnung
    dienstleistung_id: z.number().int().nullish(),
    // Leistung „Kein Service“: nur Bindungscheck, die Bindungsprüfung stellt den Ski fertig
    nur_bindung: z.boolean().default(false),
});

// Filter der Serviceliste, URL-Werte statt Wie (bearbeitung = 0/leer, fertig = 1, abgeholt = 2)
export const AuftragStatusFilterSchema = z.enum(["bearbeitung", "fertig", "abgeholt"]);

// Ohne Angabe = kein Filter
export type ServiceListenFilter = {
    status?: z.infer<typeof AuftragStatusFilterSchema>;
    bezahlt?: BezahltFilter;
    benachrichtigt?: JaNein;
    // "false" blendet erledigte Aufträge aus (abgeholt und bezahlt), das ist der Standard der Liste
    erledigte?: "false";
};

// Wie = Status 0: in Bearbeitung 1: fertig 2: abgeholt
export const AuftragSchema = z.object({
    id: z.number().int(),
    kunden_id: z.number().int(),
    kunde: kundeSchema,
    start_date: z.iso.datetime({ offset: true, local: true }), // ISO datetime, local = bedeutet ohne Zeitzone
    ende_date: z.string().nullable().optional(),
    // wie: z.string().nullable().optional(),
    wie: z.enum(["0", "1", "2"]).nullable().optional(),
    a_ski: z.string().nullable().optional(),
    ettiket: z.string().nullable().optional(),
    zu: z.string(),
    fertig_date: z.string().nullable().optional(),
    // Gewünschtes "Fertig bis", die tatsächliche Abholung steht in abgeholt_am
    abhol_date: z.string().nullable().optional(),
    abgeholt_am: z.iso.date().nullish(),
    anzahlung: z.string().nullable().optional(),
    bezahlt: z.enum(["ja", "nein"]),
    bezahlt_am: z.iso.date().nullable().optional(), // ISO date string "YYYY-MM-DD"
    // In einer Fremdkasse bezahlt (POS-Connector oder von Hand), bezahlt ist dann "ja"
    bezahlt_fremdkasse: z.boolean().optional(),
    benachrichtigt: z.string().nullable().optional(),
    abgerechnet: z.number().int().nullable().optional(),
    uberweisung: z.number().int().nullable().optional(),
    name: z.string().nullable().optional(),
    anz_leih: z.number().int().nullable().optional(),
    rabat: z.number().nullable().optional(),
    rabat_name: z.string().nullable().optional(),
    rabat_waerung: z.number().int().nullable().optional(),
    leih_versicherung: z.number().int().nullable().optional(),
    quittung_id: z.number().int().nullable().optional(),
    // Nachvollziehbarkeit, bei alten Aufträgen leer
    angelegt_von_name: z.string().nullish(),
    geaendert_von_name: z.string().nullish(),
    geaendert_am: z.string().nullish(),

    skis: z.array(SkiSchema).default([]),
});

export type Ski = z.infer<typeof SkiSchema>;
export type Auftrag = z.infer<typeof AuftragSchema>;

// Mehrfach für Übersicht
export const AuftragListeSchema = z.array(AuftragSchema)
export type AuftragListe = z.infer<typeof AuftragListeSchema>;

export const SkiserviceEintragSchema = z.object({
    service: z.string(),
    // ID der gewählten Leistung (feste Zuordnung, z.B. für die Artikelnummer der Fremdkasse)
    dienstleistung_id: z.number().int().optional(),
    preis: z.number(),
    bindung_check: z.boolean(),
    bindung_preis: z.number()
});

// Formularzeile beim Erfassen, Bindungsdaten als Texte
export type SkiserviceEintrag = z.infer<typeof SkiserviceEintragSchema> & {
    bindungsdaten?: BindungsdatenEingabe;
};


export const AntwortSchema = z.discriminatedUnion("success", [
  z.object({
    success: z.literal(false),
    error: z.string(),
    data: z.null(),
  }),
  z.object({
    success: z.literal(true),
    error: z.null(),
    data: AuftragSchema,
  }),
]);

export type Antwort = z.infer<typeof AntwortSchema>;
