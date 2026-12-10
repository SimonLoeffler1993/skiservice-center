import { z } from 'zod'
import { FELD, hoechstens } from '@/lib/feldlaengen'
import { artikelnummerAntwort, artikelnummerEingabe } from '@/types/artikelnummer'

export const CreateSaisonverleihPreisSchema = z.object({
  Bezeichnung: z.string().max(FELD.verleihPreisBezeichnung, hoechstens(FELD.verleihPreisBezeichnung)),
  Preis: z.number(),
  vonL: z.number().int().nullable(),
  bisL: z.number().int().nullable(),
  SkiArt_ID: z.number().int().nullable(),
  inaktiv: z.boolean(),
  Artikelnummer: artikelnummerEingabe.optional(),
})

export const saisonverleihPreiseSchema = CreateSaisonverleihPreisSchema.extend({
  ID: z.number().int(),
  Artikelnummer: artikelnummerAntwort,
})

// Nachträglich änderbar ist nur die Artikelnummer der Fremdkasse
export const AendereSaisonverleihPreisSchema = z.object({
  Artikelnummer: artikelnummerEingabe,
})

export type AendereSaisonverleihPreis = z.infer<typeof AendereSaisonverleihPreisSchema>

export const saisonverleihPreiseListeSchema = z.object({
  preise: z.array(saisonverleihPreiseSchema),
})

export type CreateSaisonverleihPreis = z.infer<typeof CreateSaisonverleihPreisSchema>
export type SaisonverleihPreise = z.infer<typeof saisonverleihPreiseSchema>
export type SaisonverleihPreiseListe = z.infer<typeof saisonverleihPreiseListeSchema>