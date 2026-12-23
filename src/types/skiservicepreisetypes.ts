import { z } from "zod";
import { FELD, hoechstens } from "@/lib/feldlaengen";
import { artikelnummerAntwort, artikelnummerEingabe } from "@/types/artikelnummer";

export const skiServicePreiseSchema = z.object({
  id: z.number().int(),
  Service: z.string(),
  Preis: z.number().int(),
  Bindung: z.boolean().nullable(),
  Artikelnummer: artikelnummerAntwort,
  // Archiviert: nicht mehr wählbar, bestehende Ski bleiben verknüpft
  Archiviert: z.boolean().default(false),
  // Kein Service: der Ski bekommt nur einen Bindungscheck, Preis ist immer 0
  KeinService: z.boolean().default(false),
});

export const skiServicePreiseListeSchema = z.array(skiServicePreiseSchema);

export type SkiServicePreise = z.infer<typeof skiServicePreiseSchema>;
export type SkiServicePreiseListe = z.infer<typeof skiServicePreiseListeSchema>;


export const CreateSkiservicePreisSchema = z.object({
  Service: z.string().trim().min(1, "Bitte einen Namen angeben").max(FELD.skiservicePreisService, hoechstens(FELD.skiservicePreisService)),
  Preis: z.number({ error: "Bitte einen Preis angeben" }).int("Nur ganze Euro").min(0, "Der Preis darf nicht negativ sein"),
  Bindung: z.boolean().optional(),
  Artikelnummer: artikelnummerEingabe.optional(),
  KeinService: z.boolean().optional(),
});

export type CreateSkiservicePreis = z.infer<typeof CreateSkiservicePreisSchema>;

// Nachträglich ändern: Name, Preis, Artikelnummer und „Kein Service“, der Bindungsservice wird im Tab Bindung festgelegt
export const AendereSkiservicePreisSchema = CreateSkiservicePreisSchema.omit({ Bindung: true });

export type AendereSkiservicePreis = z.infer<typeof AendereSkiservicePreisSchema>;

// Wie viele Ski die Leistung verknüpfen (als Service bzw. Bindungscheck), nur unbenutzte lassen sich löschen
export const skiServicePreisVerwendungSchema = z.object({
  Skis: z.number().int(),
  Bindungen: z.number().int(),
});

export type SkiServicePreisVerwendung = z.infer<typeof skiServicePreisVerwendungSchema>;
