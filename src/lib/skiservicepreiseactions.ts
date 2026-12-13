"use server"

import { anfrage, apiFetch, LoeschenSchema } from "@/lib/apianfrage";
import { skiServicePreiseListeSchema, SkiServicePreiseListe, CreateSkiservicePreis, AendereSkiservicePreis, skiServicePreiseSchema, SkiServicePreise, skiServicePreisVerwendungSchema, SkiServicePreisVerwendung } from "@/types/skiservicepreisetypes";
import { config } from "./config";
import { ApiAntwort } from "@/types/actiontypes";
import { toApiAntwort } from "./helfer";

export async function getSkiservicesPreise(): Promise<ApiAntwort<SkiServicePreiseListe>> {
    const response = await apiFetch(`${config.backendUrl}/api/v1/skiservice/preise`);
    
   if (!response.ok) {
        console.error("Fehler beim Abrufen der Skiservicepreise:", response.statusText);
        throw new Error("Fehler beim Abrufen der Skiservicepreise");
    }
     
    const data = await response.json();
    
    const parse = skiServicePreiseListeSchema.safeParse(data);

    return toApiAntwort(parse, "Fehler beim abfragen der Preis");
    // if (!parse.success) {
    //     console.error("Fehler beim Parsen der Skiservicepreise:", parse.error);
    //     throw new Error("Ungültige Daten vom Server erhalten");
    // }

    // return parse.data;
}

export async function createSkiservicePreis(previousState: unknown, data: CreateSkiservicePreis): Promise<ApiAntwort<SkiServicePreise>> {
    // anfrage() wirft nicht: Fehler der API (z.B. 422 bei zu langem Namen) kommen als Meldung zurück
    return anfrage("/skiservice/preise", "POST", skiServicePreiseSchema, "Fehler beim Erstellen des Skiservicepreises.", data);
}

export async function setzeBindungsserviceAction(previousState: unknown, serviceId: number): Promise<ApiAntwort<SkiServicePreise>> {
    return anfrage(`/skiservice/bindungsservice?bindungsserviceid=${serviceId}`, "POST", skiServicePreiseSchema, "Fehler beim Setzen des Bindungsservices.");
}


export async function aendereSkiservicePreis(id: number, daten: AendereSkiservicePreis): Promise<ApiAntwort<SkiServicePreise>> {
    return anfrage(`/skiservice/preise/${id}`, "PATCH", skiServicePreiseSchema, "Service konnte nicht geändert werden.", daten);
}

export async function loescheSkiservicePreis(id: number): Promise<ApiAntwort<{ success: boolean }>> {
    return anfrage(`/skiservice/preise/${id}`, "DELETE", LoeschenSchema, "Service konnte nicht gelöscht werden.");
}

export async function getSkiservicePreisVerwendung(id: number): Promise<ApiAntwort<SkiServicePreisVerwendung>> {
    return anfrage(`/skiservice/preise/${id}/verwendung`, "GET", skiServicePreisVerwendungSchema, "Verwendung des Service konnte nicht geprüft werden.");
}

export async function setzeSkiservicePreisArchiviert(id: number, archiviert: boolean): Promise<ApiAntwort<SkiServicePreise>> {
    return anfrage(`/skiservice/preise/${id}/archiviert`, "PATCH", skiServicePreiseSchema,
        archiviert ? "Service konnte nicht archiviert werden." : "Service konnte nicht wiederhergestellt werden.", { Archiviert: archiviert });
}
