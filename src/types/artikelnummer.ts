import { z } from "zod";
import { FELD, hoechstens } from "@/lib/feldlaengen";

// Artikelnummer in der Fremdkasse (POS-Connector). Der Connector gibt sie dort wie ein Handscanner ein,
// daher wie in der API nur druckbares ASCII ohne Leerzeichen. Leer = keine Zuordnung.
export const artikelnummerEingabe = z
    .string()
    .trim()
    .max(FELD.artikelnummer, hoechstens(FELD.artikelnummer))
    .regex(/^[\x21-\x7E]*$/, "Nur Ziffern, Buchstaben ohne Umlaute und Zeichen, keine Leerzeichen");

export const artikelnummerAntwort = z.string().nullable().optional();
