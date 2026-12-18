import { z } from "zod";
import { MaterialNeuSchema, MaterialReadSchema } from "./materialtypes";
import { kundeSchema } from "./skikundentypes";
import { type BezahltFilter } from "./liste";

// --- SaisonVerleihPreis ---
export const SkiSaisonverleihPreisSchema = z.object({
    ID: z.number().int(),
    Bezeichnung: z.string().max(50),
    Preis: z.number(),
    vonL: z.number().int().nullable().optional(),
    bisL: z.number().int().nullable().optional(),
    SkiArt_ID: z.number().int().nullable().optional(),
    inaktiv: z.number().int().default(0),
    Artikelnummer: z.string().nullable().optional(),
});

export const SaisonverleihPreiseSchema = z.object({
    preise: z.array(SkiSaisonverleihPreisSchema),
})

// Einzeln
export type SaisonverleihPreis = z.infer<typeof SkiSaisonverleihPreisSchema>;
// Mehrfach
export type SaisonverleihPreise = z.infer<typeof SaisonverleihPreiseSchema>;

// --- SaisonVerleihMaterial ---
// export const SaisonVerleihMaterialCreateSchema = z.object({
//     skinr: z.string().optional(),
//     schuhnr: z.number().int().optional(),
//     stockbez_ID: z.number().int().optional(),
//     stocklaenge: z.number().int().optional(),
//     Preis: z.number(),
//     SkiFahrerName: z.string().optional(),
//   });

//   export type SaisonVerleihMaterialCreate = z.infer<typeof SaisonVerleihMaterialCreateSchema>;

// --- SaisonVerleih ---
// "saison" = Saisonverleih, "tag" = Tagesverleih
export const VerleihArtSchema = z.enum(["saison", "tag"]);
export type VerleihArt = z.infer<typeof VerleihArtSchema>;

// Ablauf: vorbereitung -> vorbereitet (alle Bindungen geprüft) -> unterwegs (abgeholt) -> zurueck
export const VerleihStatusSchema = z.enum(["vorbereitung", "vorbereitet", "unterwegs", "zurueck"]);
export type VerleihStatus = z.infer<typeof VerleihStatusSchema>;

// Benachrichtigung des Kunden: nein, abholung (Ski abholbereit) oder rueckgabe (Erinnerung)
export const VerleihBenachrichtigungSchema = z.enum(["nein", "abholung", "rueckgabe"]);
export type VerleihBenachrichtigung = z.infer<typeof VerleihBenachrichtigungSchema>;

// Filter der Verleihliste, ohne Angabe = kein Filter
export type VerleihListenFilter = {
    status?: VerleihStatus;
    bezahlt?: BezahltFilter;
    benachrichtigt?: VerleihBenachrichtigung;
};

export const SaisonVerleihSchema = z.object({
    ID: z.number().int(),
    Kunde_ID: z.number().int(),
    Ueberweisung: z.number().int().optional().nullable(),
    Bezahlt: z.number().int().optional().nullable(),
    Bezahlt_Am: z.string().date().optional().nullable(), // oder z.date()
    // In einer Fremdkasse bezahlt (POS-Connector oder von Hand), Bezahlt ist dann gesetzt
    Bezahlt_Fremdkasse: z.boolean().optional(),
    Zurueck: z.boolean().optional().nullable(),
    Zurueck_Am: z.string().date().optional().nullable(),
    Status: VerleihStatusSchema.default("unterwegs"),
    Abgeholt_Am: z.string().date().nullish(),
    Benachrichtigt: VerleihBenachrichtigungSchema.default("nein"),
    Benachrichtigt_Am: z.string().date().nullish(),
    Bemerkung: z.string().nullish(),
    Saison_ID: z.number().int(), //nur wen es abweicht von der aktuellen Saison
    Abgerechnet: z.number().int().optional().nullable(),
    Name: z.string(),
    Start_Am: z.string().date().optional().nullable(),
    Ende_Am: z.string().date().optional().nullable(),
    Art: VerleihArtSchema.default("saison"),
    Tage: z.number().int().optional().nullable(),
    Bezeichnung: z.string().optional(),
    QuittungID: z.number().int().optional().nullable(),
    Material: z.array(MaterialReadSchema).optional().nullable(),
    // Nachvollziehbarkeit, bei alten Verleihen leer
    AngelegtVonName: z.string().nullish(),
    GeaendertVonName: z.string().nullish(),
    Geaendert_Am: z.string().nullish(),
})

export type SaisonVerleih = z.infer<typeof SaisonVerleihSchema>;

export const SaisonVerleihCreateSchema = z.object({
    Kunde_ID: z.number().int(),
    Ueberweisung: z.number().int().optional(),
    Bezahlt: z.number().int().optional(),
    Bezahlt_Am: z.string().date().optional(), // oder z.date()
    Zurueck: z.boolean().optional(),
    Zurueck_Am: z.string().date().optional(),
    Bemerkung: z.string().optional(),
    Saison_ID: z.number().int().optional(), //nur wen es abweicht von der aktuellen Saison
    Abgerechnet: z.number().int().optional(),
    // Name: z.string(),
    Start_Am: z.string().date().optional(),
    Ende_Am: z.string().date().optional(),
    Art: VerleihArtSchema.optional(),
    QuittungID: z.number().int().optional(),
    Material: z.array(MaterialNeuSchema).optional().nullable(),
});

export type SaisonVerleihCreate = z.infer<typeof SaisonVerleihCreateSchema>;

export const SaisonVerleihCreateResponseSchema = z.object({
    success: z.boolean(),
    message: z.string().optional(),
    error: z.string().nullish(),
    data: SaisonVerleihSchema.nullish(),
});

export type SaisonVerleihCreateResponse = z.infer<typeof SaisonVerleihCreateResponseSchema>;

export const SaisonverleihReadSchema = SaisonVerleihSchema.extend({
    Kunde: kundeSchema,
});

export type SaisonverleihRead = z.infer<typeof SaisonverleihReadSchema>;

// Mehrfach für Übersicht
export const SaisonverleihReadListSchema = z.array(SaisonverleihReadSchema);
export type SaisonverleihReadList = z.infer<typeof SaisonverleihReadListSchema>;

// Namen Ettiket Response
export const SaisonVerleihNamenEttiketResponseSchema = z.object({
    success: z.boolean(),
    message: z.string().optional(),
});
export type SaisonVerleihNamenEttiketResponse = z.infer<typeof SaisonVerleihNamenEttiketResponseSchema>;


// --- Belegung (Prüfung beim Tagesverleih) ---
export const VerleihBelegungSchema = z.object({
    ID: z.number().int(),
    Name: z.string(),
    Art: VerleihArtSchema,
    Start_Am: z.string().date().nullable().optional(),
    Ende_Am: z.string().date().nullable().optional(),
    Kunde: z.string(),
    Material: z.enum(["Ski", "Schuh"]),
});
export const VerleihBelegungListeSchema = z.array(VerleihBelegungSchema);
export type VerleihBelegung = z.infer<typeof VerleihBelegungSchema>;

// Etikett für einen Leihski oder Leihschuh, Schlüssel z.B. "12-ski" / "12-schuh"
export const VerleihEtikettSchema = z.object({
    Schluessel: z.string(),
    Name: z.string(),
    // SkiFahrerName, null wenn keiner angegeben ist
    Fahrer: z.string().nullish(),
    // Fahrer bzw. "Ausrüstung #n"
    Bezeichnung: z.string(),
    Teil: z.string(),
});
export type VerleihEtikett = z.infer<typeof VerleihEtikettSchema>;
export const VerleihEtikettListeSchema = z.array(VerleihEtikettSchema);
