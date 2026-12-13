import { z } from "zod";

// ja = registriert und vom Leser bestätigt, uebertragung = Token wartet auf den Leser,
// abgelaufen = Token nicht übergeben (erneut registrieren), gesperrt, nein = nicht registriert
export const RegistrierungStatusSchema = z.enum(["ja", "uebertragung", "abgelaufen", "gesperrt", "nein"]);

// Was nach dem Eingeben in der Fremdkasse mit dem Auftrag bzw. Verleih passiert
export const PosRueckmeldungSchema = z.enum(["keine", "verlauf", "abgeholt", "bezahlt_abgeholt"]);

// POS-Connectoren (Leser + Tipper), die sich beim Backend melden (alle 30 s), und alle registrierten
export const PosConnectorGeraetSchema = z.object({
    // Eindeutig je Gerät (Chip-ID, bei alter Firmware "name:<Name>"), Pfad für Update und Registrieren
    kennung: z.string(),
    name: z.string(),
    chip_id: z.string().nullish(),
    firmware: z.string().nullish(),
    ip: z.string().nullish(),
    usb_scanner: z.boolean().nullish(),
    // Tipper antwortet und ist an der Fremdkasse als Tastatur angenommen
    tipper: z.boolean().nullish(),
    tipper_firmware: z.string().nullish(),
    // null = nur aus der Registrierung bekannt, in den letzten 24 h nicht gemeldet
    zuletzt: z.string().nullish(),
    verbunden: z.boolean(),
    schluessel: z.string().nullish(),
    update_faehig: z.boolean().default(false),
    update_status: z.string().nullish(),
    update_fehler: z.string().nullish(),
    update_angefordert: z.string().nullish(),
    // Im Center und in der Web-Oberfläche des Lesers änderbar, null = noch nicht mit dem Leser abgeglichen
    rueckmeldung: PosRueckmeldungSchema.nullish(),
    // Betrieb ohne Handscanner, ebenso an beiden Stellen änderbar
    ohne_handscanner: z.boolean().nullish(),
    // Nimmt Vorgänge aus dem Center an (ab neuerer Firmware)
    senden_faehig: z.boolean().default(false),
    registriert: RegistrierungStatusSchema,
    registrierung_id: z.number().int().nullish(),
    registriert_am: z.string().nullish(),
    registriert_von: z.string().nullish(),
});

export const PosConnectorGeraetListeSchema = z.array(PosConnectorGeraetSchema);

export const PosVorgangArtSchema = z.enum(["service", "verleih"]);

// Was beim Senden in die Fremdkasse eingegeben würde
export const PosVorschauSchema = z.object({
    positionen: z.array(z.object({
        artikelnummer: z.string(),
        bezeichnung: z.string(),
        menge: z.number().int(),
    })),
    // Positionen ohne Artikelnummer, werden übersprungen
    fehlend: z.array(z.string()),
    bezahlt: z.boolean(),
    fehler: z.string().nullish(),
});

// wartet = Leser hat noch nicht abgeholt, gesendet = wird eingegeben, abgelaufen = nichts eingegeben,
// unbekannt = keine Rückmeldung, an der Kasse prüfen
export const PosSendeStandSchema = z.object({
    id: z.string(),
    stand: z.enum(["wartet", "gesendet", "eingegeben", "fehlgeschlagen", "abgelaufen", "unbekannt"]),
    meldung: z.string().nullish(),
});

export type PosVorgangArt = z.infer<typeof PosVorgangArtSchema>;
export type PosVorschau = z.infer<typeof PosVorschauSchema>;
export type PosSendeStand = z.infer<typeof PosSendeStandSchema>;
export type PosConnectorGeraet = z.infer<typeof PosConnectorGeraetSchema>;
export type PosRueckmeldung = z.infer<typeof PosRueckmeldungSchema>;
export type RegistrierungStatus = z.infer<typeof RegistrierungStatusSchema>;
