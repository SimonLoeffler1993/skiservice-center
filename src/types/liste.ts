import { z } from "zod";

// Reihenfolge der Listen: zuletzt oder zuerst erfasste oben
export const ListenSortierungSchema = z.enum(["neueste", "aelteste"]);

export type ListenSortierung = z.infer<typeof ListenSortierungSchema>;

// Filter Bezahlt bzw. Benachrichtigt, ohne Angabe alle
export const JaNeinSchema = z.enum(["ja", "nein"]);

export type JaNein = z.infer<typeof JaNeinSchema>;

// Filter Bezahlt: "ja" = alle bezahlten, "fremdkasse" = nur die in einer Fremdkasse bezahlten
export const BezahltFilterSchema = z.enum(["ja", "nein", "fremdkasse"]);

export type BezahltFilter = z.infer<typeof BezahltFilterSchema>;

export const BEZAHLT_FILTER_OPTIONEN = [
    { wert: "ja", text: "Ja" },
    { wert: "fremdkasse", text: "Über Fremdkasse" },
    { wert: "nein", text: "Nein" },
];
