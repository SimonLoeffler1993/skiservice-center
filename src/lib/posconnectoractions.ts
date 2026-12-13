"use server";

import { ApiAntwort } from "@/types/actiontypes";
import { PosConnectorGeraet, PosConnectorGeraetListeSchema, PosConnectorGeraetSchema, PosRueckmeldung } from "@/types/posconnector";
import { FirmwareManifestSchema } from "@/types/skiscanner";
import { anfrage, LoeschenSchema } from "./apianfrage";
import { getConfig } from "./config";

export async function holePosConnectorGeraete(): Promise<ApiAntwort<PosConnectorGeraet[]>> {
    return anfrage("/posconnector/geraete", "GET", PosConnectorGeraetListeSchema, "POS-Connectoren konnten nicht geladen werden.");
}

// Stößt das Update nur an: der Leser lädt bei seiner nächsten Meldung selbst, erst Tipper, dann sich
export async function startePosConnectorUpdate(kennung: string): Promise<ApiAntwort<PosConnectorGeraet>> {
    return anfrage(
        `/posconnector/geraete/${encodeURIComponent(kennung)}/update`, "POST", PosConnectorGeraetSchema,
        "Das Firmware-Update konnte nicht angestoßen werden.",
    );
}

// Registriert (koppelt) einen gerade verbundenen Connector, das Token geht mit seiner nächsten Meldung an ihn
export async function registrierePosConnector(kennung: string): Promise<ApiAntwort<PosConnectorGeraet>> {
    return anfrage(
        `/posconnector/geraete/${encodeURIComponent(kennung)}/registrieren`, "POST", PosConnectorGeraetSchema,
        "Der POS-Connector konnte nicht registriert werden.",
    );
}

export async function aenderePosConnectorRegistrierung(id: number, aktiv: boolean): Promise<ApiAntwort<PosConnectorGeraet>> {
    return anfrage(
        `/posconnector/registrierung/${id}`, "PATCH", PosConnectorGeraetSchema,
        aktiv ? "Der POS-Connector konnte nicht entsperrt werden." : "Der POS-Connector konnte nicht gesperrt werden.",
        { aktiv },
    );
}

// Was nach dem Eingeben in der Fremdkasse mit dem Vorgang passiert, gilt ab dem nächsten Scan
export async function setzePosConnectorRueckmeldung(id: number, rueckmeldung: PosRueckmeldung): Promise<ApiAntwort<PosConnectorGeraet>> {
    return anfrage(
        `/posconnector/registrierung/${id}`, "PATCH", PosConnectorGeraetSchema,
        "Die Einstellung konnte nicht gespeichert werden.", { rueckmeldung },
    );
}

export async function entfernePosConnectorRegistrierung(id: number): Promise<ApiAntwort<{ success: boolean }>> {
    return anfrage(`/posconnector/registrierung/${id}`, "DELETE", LoeschenSchema, "Die Registrierung konnte nicht entfernt werden.");
}

// Löscht einen getrennten Connector aus der Liste, auch nie registrierte, samt Registrierung
export async function loeschePosConnector(kennung: string): Promise<ApiAntwort<{ success: boolean }>> {
    return anfrage(
        `/posconnector/geraete/${encodeURIComponent(kennung)}`, "DELETE", LoeschenSchema,
        "Der POS-Connector konnte nicht gelöscht werden.",
    );
}

// Version der neuesten POS-Connector-Firmware (dieselbe Quelle, von der sich die Leser aktualisieren)
export async function holeNeuestePosConnectorFirmware(): Promise<ApiAntwort<string>> {
    const fehler = "Die neueste POS-Connector-Firmware konnte nicht abgerufen werden.";
    try {
        const basis = getConfig().posconnectorFirmwareUrl.replace(/\/+$/, "");
        const antwort = await fetch(`${basis}/manifest.json`, { cache: "no-store", signal: AbortSignal.timeout(5000) });
        if (!antwort.ok) return { success: false, error: fehler };
        const manifest = FirmwareManifestSchema.safeParse(await antwort.json());
        return manifest.success ? { success: true, data: manifest.data.version } : { success: false, error: fehler };
    } catch {
        return { success: false, error: fehler };
    }
}
