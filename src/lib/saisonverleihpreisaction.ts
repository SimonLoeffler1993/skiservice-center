"use server"

import { anfrage, apiFetch } from "@/lib/apianfrage";
import { config } from "./config";
import { ApiAntwort } from "@/types/actiontypes";
import { toApiAntwort } from "./helfer";

import { AendereSaisonverleihPreis, CreateSaisonverleihPreis, SaisonverleihPreise, saisonverleihPreiseSchema } from "@/types/saisonverleihpreisetypes";


export async function createSaisonverleihPreis(previousState: unknown, data: CreateSaisonverleihPreis): Promise<ApiAntwort<SaisonverleihPreise>> {
    try {
        const response = await apiFetch(`${config.backendUrl}/api/v1/saisonverleih/preise`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(data),
        });

        if (!response.ok) {
            console.error("Fehler beim Erstellen des Saisonverleihpreises:", response.statusText);
            return { success: false, error: "Fehler beim Erstellen des Saisonverleihpreises" };
        }

        const responseData = await response.json();
        const parse = saisonverleihPreiseSchema.safeParse(responseData);

        return toApiAntwort(parse, "Fehler beim erstellen der Preis");
    } catch (error) {
        console.error("Backend nicht erreichbar:", error);
        return { success: false, error: "Backend nicht erreichbar" };
    }
}

// Nur die Artikelnummer der Fremdkasse, Bezeichnung und Preis bleiben (bestehende Verleihe verweisen darauf)
export async function aendereSaisonverleihPreis(id: number, daten: AendereSaisonverleihPreis): Promise<ApiAntwort<SaisonverleihPreise>> {
    return anfrage(`/saisonverleih/preise/${id}`, "PATCH", saisonverleihPreiseSchema, "Artikelnummer konnte nicht gespeichert werden.", daten);
}
