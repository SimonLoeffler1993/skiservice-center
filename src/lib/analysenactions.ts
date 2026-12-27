"use server";

import { z } from "zod";

import { ApiAntwort } from "@/types/actiontypes";
import {
    AnalyseKatalog, AnalyseKatalogSchema, AnalyseKonfiguration, Feld, GespeicherteAnalyse, GespeicherteAnalyseSchema,
    PivotAnfrage, PivotErgebnis, PivotErgebnisSchema, SaisonVergleich, SaisonVergleichSchema, Teil,
} from "@/types/analysentypes";
import { anfrage, LoeschenSchema } from "./apianfrage";

export async function holeAnalyseKatalog(): Promise<ApiAntwort<AnalyseKatalog>> {
    return anfrage("/analysen/katalog", "GET", AnalyseKatalogSchema, "Die Felder konnten nicht geladen werden.");
}

export async function holeFeldWerte(feld: Feld): Promise<ApiAntwort<string[]>> {
    return anfrage(`/analysen/werte?feld=${encodeURIComponent(feld)}`, "GET", z.array(z.string()), "Die Werte konnten nicht geladen werden.");
}

// Ohne Saisons vergleicht die API die aktuelle mit der Vorsaison
export async function holeSaisonVergleich(teil: Teil, saisons: number[], stichtag: boolean): Promise<ApiAntwort<SaisonVergleich>> {
    const abfrage = new URLSearchParams({ teil, stichtag: String(stichtag) });
    for (const saison of saisons) abfrage.append("saison", String(saison));
    return anfrage(`/analysen/vergleich?${abfrage}`, "GET", SaisonVergleichSchema, "Der Saisonvergleich konnte nicht geladen werden.");
}

export async function holePivot(daten: PivotAnfrage): Promise<ApiAntwort<PivotErgebnis>> {
    return anfrage("/analysen/pivot", "POST", PivotErgebnisSchema, "Die Auswertung konnte nicht geladen werden.", daten);
}

export async function holeGespeicherteAnalysen(): Promise<ApiAntwort<GespeicherteAnalyse[]>> {
    return anfrage("/analysen/gespeichert", "GET", z.array(GespeicherteAnalyseSchema), "Gespeicherte Auswertungen konnten nicht geladen werden.");
}

export async function speichereAnalyse(name: string, konfiguration: AnalyseKonfiguration): Promise<ApiAntwort<GespeicherteAnalyse>> {
    return anfrage("/analysen/gespeichert", "POST", GespeicherteAnalyseSchema, "Die Auswertung konnte nicht gespeichert werden.", { Name: name, Konfiguration: konfiguration });
}

export async function aendereAnalyse(id: number, daten: { Name?: string; Konfiguration?: AnalyseKonfiguration }): Promise<ApiAntwort<GespeicherteAnalyse>> {
    return anfrage(`/analysen/gespeichert/${id}`, "PATCH", GespeicherteAnalyseSchema, "Die Auswertung konnte nicht geändert werden.", daten);
}

export async function loescheAnalyse(id: number): Promise<ApiAntwort<{ success: boolean }>> {
    return anfrage(`/analysen/gespeichert/${id}`, "DELETE", LoeschenSchema, "Die Auswertung konnte nicht gelöscht werden.");
}
