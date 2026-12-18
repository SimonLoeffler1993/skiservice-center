"use server"

// Bearbeiten und Löschen von Skiservice Aufträgen und Verleihen

import { anfrage, LoeschenSchema } from "./apianfrage";
import { Auftrag, AuftragSchema } from "@/types/skiservicetypes";
import { SaisonverleihRead, SaisonverleihReadSchema, VerleihArt, VerleihBenachrichtigung, VerleihStatus } from "@/types/saisonverleihtypes";
import type { Bindungsdaten } from "@/types/bindungsdatentypes";
import { ApiAntwort } from "@/types/actiontypes";
import { MailStatus, MailStatusSchema } from "@/types/skiscanner";

// --- Skiservice ---

export type SkiDaten = {
    service: string;
    // Gewählte Leistung, weglassen = Zuordnung bleibt
    dienstleistung_id?: number;
    preis: number;
    komentar?: string | null;
    bindung_check: boolean;
    bindung_preis: number;
    // null entfernt die Bindungsdaten
    bindungsdaten?: Bindungsdaten | null;
    vorlage_id?: number | null;
    // Ski bzw. Schuh bewusst übernehmen, obwohl sie schon verliehen sind
    trotz_belegung?: boolean;
};

// benachrichtigt: Kunde von Hand informiert (z.B. angerufen), false nimmt das zurück
export async function aendereAuftrag(auftragId: number, daten: { kunden_id?: number; abhol_date?: string; benachrichtigt?: boolean }): Promise<ApiAntwort<Auftrag>> {
    return anfrage(`/skiservice/auftrag/${auftragId}`, "PATCH", AuftragSchema, "Auftrag konnte nicht geändert werden.", daten);
}

// Fertig-Mail von Hand senden (auch erneut), danach ist der Auftrag benachrichtigt
export async function sendeFertigMail(auftragId: number): Promise<ApiAntwort<Auftrag>> {
    return anfrage(`/skiservice/auftrag/${auftragId}/benachrichtigen`, "POST", AuftragSchema, "E-Mail konnte nicht versendet werden.");
}

// Bezahlt-Status von Hand setzen, mitQuittung ändert die Quittung und alle Positionen darauf ebenfalls.
// quittungEntfernen (nur bei nicht bezahlt) nimmt stattdessen nur diesen Auftrag von der Quittung
// fremdkasse (nur bei bezahlt und ohne Quittung): in einer Fremdkasse bezahlt
export async function setzeAuftragBezahlt(auftragId: number, bezahlt: boolean, mitQuittung: boolean, quittungEntfernen = false, fremdkasse = false): Promise<ApiAntwort<Auftrag>> {
    return anfrage(`/skiservice/auftrag/${auftragId}/bezahlt`, "PATCH", AuftragSchema, "Bezahlt-Status konnte nicht geändert werden.", { bezahlt, mit_quittung: mitQuittung, quittung_entfernen: quittungEntfernen, fremdkasse });
}

// Abgeholt setzen (mit Datum), false nimmt die Abholung zurück
export async function setzeAuftragAbgeholt(auftragId: number, abgeholt: boolean): Promise<ApiAntwort<Auftrag>> {
    return anfrage(`/skiservice/auftrag/${auftragId}/abgeholt`, "PATCH", AuftragSchema, "Abgeholt-Status konnte nicht geändert werden.", { abgeholt });
}

export async function loescheAuftrag(auftragId: number): Promise<ApiAntwort<{ success: boolean }>> {
    return anfrage(`/skiservice/auftrag/${auftragId}`, "DELETE", LoeschenSchema, "Auftrag konnte nicht gelöscht werden.");
}

export async function fuegeSkiHinzu(auftragId: number, ski: SkiDaten): Promise<ApiAntwort<Auftrag>> {
    return anfrage(`/skiservice/auftrag/${auftragId}/ski`, "POST", AuftragSchema, "Ski konnte nicht hinzugefügt werden.", ski);
}

export async function aendereSki(auftragId: number, skiId: number, daten: Partial<SkiDaten> & { status?: 0 | 1 }): Promise<ApiAntwort<Auftrag>> {
    return anfrage(`/skiservice/auftrag/${auftragId}/ski/${skiId}`, "PATCH", AuftragSchema, "Ski konnte nicht geändert werden.", daten);
}

export async function entferneSki(auftragId: number, skiId: number): Promise<ApiAntwort<Auftrag>> {
    return anfrage(`/skiservice/auftrag/${auftragId}/ski/${skiId}`, "DELETE", AuftragSchema, "Ski konnte nicht entfernt werden.");
}

// --- Saisonverleih ---

export type VerleihAenderung = {
    Bemerkung?: string | null;
    Art?: VerleihArt;
    Start_Am?: string;
    Ende_Am?: string | null;
};

export type MaterialDaten = {
    Preis?: number;
    Preis_ID?: number | null;
    skinr?: string | null;
    schuhnr?: number | null;
    stockbez_ID?: number | null;
    stocklaenge?: number | null;
    SkiFahrerName?: string | null;
    // null entfernt die Bindungsdaten
    bindungsdaten?: Bindungsdaten | null;
    vorlage_id?: number | null;
};

export async function aendereVerleih(verleihId: number, daten: VerleihAenderung): Promise<ApiAntwort<SaisonverleihRead>> {
    return anfrage(`/saisonverleih/${verleihId}`, "PATCH", SaisonverleihReadSchema, "Verleih konnte nicht geändert werden.", daten);
}

// Bezahlt-Status von Hand setzen, mitQuittung ändert die Quittung und alle Positionen darauf ebenfalls.
// quittungEntfernen (nur bei nicht bezahlt) nimmt stattdessen nur diesen Verleih von der Quittung
// fremdkasse (nur bei bezahlt und ohne Quittung): in einer Fremdkasse bezahlt
export async function setzeVerleihBezahlt(verleihId: number, bezahlt: boolean, mitQuittung: boolean, quittungEntfernen = false, fremdkasse = false): Promise<ApiAntwort<SaisonverleihRead>> {
    return anfrage(`/saisonverleih/${verleihId}/bezahlt`, "PATCH", SaisonverleihReadSchema, "Bezahlt-Status konnte nicht geändert werden.", { bezahlt, mit_quittung: mitQuittung, quittung_entfernen: quittungEntfernen, fremdkasse });
}

export async function loescheVerleih(verleihId: number): Promise<ApiAntwort<{ success: boolean }>> {
    return anfrage(`/saisonverleih/${verleihId}`, "DELETE", LoeschenSchema, "Verleih konnte nicht gelöscht werden.");
}

export async function fuegeMaterialHinzu(verleihId: number, material: MaterialDaten): Promise<ApiAntwort<SaisonverleihRead>> {
    return anfrage(`/saisonverleih/${verleihId}/material`, "POST", SaisonverleihReadSchema, "Material konnte nicht hinzugefügt werden.", material);
}

export async function aendereMaterial(verleihId: number, materialId: number, daten: MaterialDaten): Promise<ApiAntwort<SaisonverleihRead>> {
    return anfrage(`/saisonverleih/${verleihId}/material/${materialId}`, "PATCH", SaisonverleihReadSchema, "Material konnte nicht geändert werden.", daten);
}

export async function entferneMaterial(verleihId: number, materialId: number): Promise<ApiAntwort<SaisonverleihRead>> {
    return anfrage(`/saisonverleih/${verleihId}/material/${materialId}`, "DELETE", SaisonverleihReadSchema, "Material konnte nicht entfernt werden.");
}

// Bindungen als geprüft markieren, ohne materialIds alle mit Ski. Sind alle geprüft, wird der Verleih "vorbereitet"
// mail: Ergebnis der automatischen Abhol-Mail
export async function pruefeVerleihBindungen(verleihId: number, materialIds?: number[]): Promise<ApiAntwort<SaisonverleihRead & { mail?: MailStatus | null }>> {
    return anfrage(`/saisonverleih/${verleihId}/bindung-geprueft`, "POST", SaisonverleihReadSchema.extend({ mail: MailStatusSchema.nullish() }), "Bindung konnte nicht als geprüft markiert werden.", { material_ids: materialIds ?? null });
}

// Status setzen: vorbereitung -> vorbereitet -> unterwegs (abgeholt) -> zurueck, auch rückwärts zum Korrigieren
export async function setzeVerleihStatus(verleihId: number, status: VerleihStatus): Promise<ApiAntwort<SaisonverleihRead>> {
    return anfrage(`/saisonverleih/${verleihId}/status`, "PATCH", SaisonverleihReadSchema, "Status konnte nicht geändert werden.", { Status: status });
}

// Abhol- bzw. Rückgabe-Mail versenden, danach ist der Kunde entsprechend benachrichtigt
export async function benachrichtigeVerleih(verleihId: number, art: "abholung" | "rueckgabe"): Promise<ApiAntwort<SaisonverleihRead>> {
    return anfrage(`/saisonverleih/${verleihId}/benachrichtigen`, "POST", SaisonverleihReadSchema, "E-Mail konnte nicht versendet werden.", { art });
}

// Benachrichtigung von Hand setzen, ohne Mail (z.B. Kunde angerufen)
export async function setzeVerleihBenachrichtigt(verleihId: number, wert: VerleihBenachrichtigung): Promise<ApiAntwort<SaisonverleihRead>> {
    return anfrage(`/saisonverleih/${verleihId}/benachrichtigt`, "PATCH", SaisonverleihReadSchema, "Benachrichtigung konnte nicht geändert werden.", { Benachrichtigt: wert });
}
