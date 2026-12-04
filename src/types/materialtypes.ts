import { z } from "zod";

import { FELD, hoechstens } from "@/lib/feldlaengen";
import { BindungsdatenEingabe, BindungsdatenReadSchema, BindungsdatenSchema } from "./bindungsdatentypes";

// Skischema
export const ArtSchema = z.object({
  Art: z.string(),
  ID: z.number(),
});
export type Art = z.infer<typeof ArtSchema>;
// Mehrzahlschema
export const SkiArtArraySchema = z.array(ArtSchema);
export type SkiArtArray = z.infer<typeof SkiArtArraySchema>;


// Hersteller Schema
export const HerstellerSchema = z.object({
  Name: z.string(),
  ID: z.number(),
});
export type Hersteller = z.infer<typeof HerstellerSchema>;

export const HerstellerCreateSchema = z.object({
  Name: z.string().min(1, "Darf nicht leer sein").max(FELD.herstellerName, hoechstens(FELD.herstellerName)),
});
export type HerstellerCreate = z.infer<typeof HerstellerCreateSchema>;

export const SkiHerstellerArraySchema = z.array(HerstellerSchema);
export type SkiHerstellerArray = z.infer<typeof SkiHerstellerArraySchema>;

// Modell Schema
export const SkiModellCreateSchema = z.object({
  Modell: z.string().min(1, "Darf nicht leer sein").max(FELD.modell, hoechstens(FELD.modell)),
  Art_ID: z.number().min(1, "Darf nicht leer sein"),
  Hersteller_ID: z.number().min(1, "Darf nicht leer sein"),
});
export type SkiModellCreate = z.infer<typeof SkiModellCreateSchema>;

export const ModellSchema = z.object({
  Modell: z.string(),
  Art_ID: z.number(),
  Hersteller_ID: z.number(),
  ID: z.number(),
  Art: ArtSchema,
  Hersteller: HerstellerSchema,
});

export type Modell = z.infer<typeof ModellSchema>;

export const ModellArraySchema = z.array(ModellSchema);
export type ModellArray = z.infer<typeof ModellArraySchema>;

// Ski Schema
export const SkiCreateSchema = z.object({
  Modell_ID: z.number(),
  Laenge: z.number().min(1, "Darf nicht leer sein").max(250, "Maximal 250cm"),
  VK: z.number(),
  EK: z.number(),
  Saison: z.string().max(FELD.materialSaison, hoechstens(FELD.materialSaison)),
  SkiNr: z.string().min(1, "Darf nicht leer sein").max(FELD.skiNr, hoechstens(FELD.skiNr)),
});
export type SkiCreate = z.infer<typeof SkiCreateSchema>;

export const SkiSchema = z.object({
  Modell_ID: z.number(),
  Laenge: z.number(),
  VK: z.number(),
  EK: z.number(),
  Saison: z.string(),
  SkiNr: z.string(),
  ID: z.number(),
  Modell: ModellSchema,
  Ausgemustert: z.boolean().default(false),
  // Steckt der Ski in einem Verleih
  ImVerleih: z.boolean().default(false),
});

export const SkiArraySchema = z.array(SkiSchema);
export type SkiArray = z.infer<typeof SkiArraySchema>;
export type Ski = z.infer<typeof SkiSchema>;



// Schuhschema
export const SchuhHerstellerSchema = z.object({
  Name: z.string(),
  ID: z.number(),
});

export const SchuhModellSchema = z.object({
  Modell: z.string(),
  Jugend: z.boolean(),
  Hersteller_ID: z.number(),
  ID: z.number(),
  Hersteller: HerstellerSchema,
});

export type SchuhModell = z.infer<typeof SchuhModellSchema>;
export const SchuhModellArraySchema = z.array(SchuhModellSchema);
export type SchuhModellArray = z.infer<typeof SchuhModellArraySchema>;

export const SchuhModellCreateSchema = z.object({
  Modell: z.string().max(FELD.modell, hoechstens(FELD.modell)),
  Jugend: z.boolean(),
  Hersteller_ID: z.number(),
})

export type SchuhModellCreate = z.infer<typeof SchuhModellCreateSchema>;



// Skischuh
export const CreateSchuhSchema = z.object({
  Modell_ID: z.number(),
  // Eigene Nummer, z.B. Inventur-Aufkleber. Leer = interne ID
  SchuhNr: z.string().max(FELD.schuhNr, hoechstens(FELD.schuhNr)).optional(),
  Groese: z.number(),
  // Sohlenlänge in mm, optional
  Sohle: z.number({ error: "Bitte eine Zahl eingeben" }).int("Bitte ganze mm eingeben").min(150, "Mindestens 150 mm").max(400, "Höchstens 400 mm").optional(),
  Saison: z.string().max(FELD.materialSaison, hoechstens(FELD.materialSaison)),
  VK: z.number(),
  EK: z.number(),
});
export type CreateSkiSchuh = z.infer<typeof CreateSchuhSchema>;

export const SchuhSchema = z.object({
  Modell_ID: z.number(),
  Groese: z.number(),
  Sohle: z.number().nullish(),
  Saison: z.string(),
  VK: z.number(),
  EK: z.number(),
  ID: z.number(),
  // Sichtbare Schuh-Nr., Standard ist die ID
  SchuhNr: z.string(),
  Ausgemustert: z.boolean().default(false),
  // Steckt der Schuh in einem Verleih
  ImVerleih: z.boolean().default(false),
  Modell: SchuhModellSchema,
});

export const SchuhArraySchema = z.array(SchuhSchema);

export type Schuh = z.infer<typeof SchuhSchema>;
export type SchuhArray = z.infer<typeof SchuhArraySchema>;



// Für Skistock
export const SkistockSchema = z.object({
  ID: z.number(),
  Bezeichnung: z.string(),
  Ausgemustert: z.boolean().default(false),
  // Steckt der Stock in einem Verleih
  ImVerleih: z.boolean().default(false),
})

export const SkistockCreateSchema = z.object({
  Bezeichnung: z.string().min(1, "Darf nicht leer sein").max(FELD.stockBezeichnung, hoechstens(FELD.stockBezeichnung)),
})

export type SkistockCreate = z.infer<typeof SkistockCreateSchema>;

// Skistock Einzeln
export type Skistock = z.infer<typeof SkistockSchema>;

// Skistock Mehrfach
export const SkistockArraySchema = z.array(SkistockSchema);
export type SkistockArray = z.infer<typeof SkistockArraySchema>;

// Für MaterialEingabe
export const MaterialSchema = z.object({
  Preis: z.number().positive('Bitte wählen oder geben Sie einen Preis ein'),
  // Gewählter Preis aus der Preisliste, null bei individuellem Preis
  Preis_ID: z.number().nullable(),
  skinr: z.string().max(FELD.skiNr, hoechstens(FELD.skiNr)),
  stockbez_ID: z.number(),
  stocklaenge: z.number(),
  // Interne ID des Schuhs (aus der Nummernprüfung)
  schuhnr: z.number().optional(),
  // Eingegebene bzw. angezeigte Schuh-Nr.
  schuhAnzeige: z.string().max(FELD.schuhNr, hoechstens(FELD.schuhNr)).optional(),
  SkiFahrerName: z.string().max(FELD.skiFahrerName, hoechstens(FELD.skiFahrerName)),
  // Optionale Bindungsdaten, Formularwerte (werden beim Hinzufügen umgewandelt)
  bindungAktiv: z.boolean(),
  bindungsEingabe: z.custom<BindungsdatenEingabe>().optional(),
});

export type MaterialEingabeWerte = z.infer<typeof MaterialSchema>;

// Material eines neuen Verleihs, so wie es an die API geht
export const MaterialNeuSchema = MaterialSchema.omit({ bindungAktiv: true, bindungsEingabe: true }).extend({
  bindungsdaten: BindungsdatenSchema.nullable(),
  // Aus "Letzte Daten abfragen" übernommener Eintrag, wird archiviert
  vorlage_id: z.number().nullable(),
  // Ski bzw. Schuh bewusst übernehmen, obwohl sie schon verliehen sind
  trotz_belegung: z.boolean().optional(),
});

export type Material = z.infer<typeof MaterialNeuSchema>;

// Zeile in der Liste eines neuen Verleihs: dazu der geprüfte Ski und Schuh, nur für die Anzeige.
// Beide gehen nicht an die API.
export type MaterialZeile = Material & { ski?: Ski; schuh?: Schuh };

// z.B. "Atomic Redster · 150 cm"
export function skiText(ski: Ski): string {
  return `${ski.Modell.Hersteller.Name} ${ski.Modell.Modell} · ${ski.Laenge} cm`;
}

// z.B. "Nordica Speedmachine · Gr. 26.5"
export function schuhText(schuh: Schuh): string {
  return `${schuh.Modell.Hersteller.Name} ${schuh.Modell.Modell} · Gr. ${schuh.Groese}`;
}


// TODO Ski usw vertiefen
export const MaterialReadSchema = z.object({
  ID: z.number(),
  skinr: z.string().optional().nullable(),
  Ski: SkiSchema.optional().nullable(),
  stockbez_ID: z.number().optional().nullable(),
  stocklaenge: z.number().optional().nullable(),
  Stock: SkistockSchema.optional().nullable(),
  schuhnr: z.number().optional().nullable(),
  Schuh: SchuhSchema.optional().nullable(),
  Preis: z.number(),
  Preis_ID: z.number().nullish(),
  // Bezeichnung des gebuchten Preises, z.B. "Erwachsene Ski-Set"
  PreisBezeichnung: z.string().nullish(),
  SkiFahrerName: z.string().optional().nullable(),
  bindungsdaten: BindungsdatenReadSchema.nullish(),
  // Bindung des Leihski von der Werkstatt geprüft
  BindungGeprueft: z.boolean().default(false),
  BindungGeprueft_Am: z.string().nullish(),
})

export type MaterialRead = z.infer<typeof MaterialReadSchema>;


// --- Bearbeiten / Ausmustern / Löschen ---

// Ein Verleih, in dem ein Ski, Schuh oder Stock steckt
export const VerleihVerwendungSchema = z.object({
  ID: z.number(),
  Name: z.string(),
  Art: z.string(),
  Start_Am: z.string().nullish(),
  Ende_Am: z.string().nullish(),
  Kunde: z.string(),
  Fahrer: z.string().nullish(),
  Zurueck: z.boolean(),
  // vorbereitung, vorbereitet, unterwegs oder zurueck
  Status: z.enum(["vorbereitung", "vorbereitet", "unterwegs", "zurueck"]).default("unterwegs"),
});
export const VerleihVerwendungListeSchema = z.array(VerleihVerwendungSchema);
export type VerleihVerwendung = z.infer<typeof VerleihVerwendungSchema>;

// Wie oft ein Hersteller oder Modell noch verwendet wird
export const StammdatenVerwendungSchema = z.object({
  Anzahl: z.number(),
  Beispiele: z.array(z.string()),
});
export type StammdatenVerwendung = z.infer<typeof StammdatenVerwendungSchema>;

// Antwort beim Ändern eines Ski: Anzahl der auf die neue Ski-Nr. umgestellten Verleihe
export const SkiAenderungSchema = SkiSchema.extend({
  UmgestellteVerleihe: z.number().default(0),
});

/**
 * Anzeigename einer Materialzeile im Verleih: Fahrername, sonst "Ausrüstung #n".
 * n ist die Position der Zeile im Verleih (Erfassungsreihenfolge), wie die Nummer auf dem Etikett.
 */
export function materialBezeichnung(material: MaterialRead, alle: MaterialRead[]): string {
  const fahrer = material.SkiFahrerName?.trim();
  if (fahrer) return fahrer;
  const sortiert = [...alle].sort((a, b) => a.ID - b.ID);
  return `Ausrüstung #${sortiert.findIndex((m) => m.ID === material.ID) + 1}`;
}
