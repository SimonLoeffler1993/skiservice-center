import { queryOptions } from "@tanstack/react-query";

import { holeAnalyseKatalog, holeFeldWerte, holeGespeicherteAnalysen, holePivot, holeSaisonVergleich } from "@/lib/analysenactions";
import type { ApiAntwort } from "@/types/actiontypes";
import type { Feld, PivotAnfrage, Teil } from "@/types/analysentypes";

// Fehler werfen, damit TanStack Query den Fehlerzustand setzt
async function daten<T>(antwort: Promise<ApiAntwort<T>>): Promise<T> {
    const ergebnis = await antwort;
    if (!ergebnis.success) throw new Error(ergebnis.error);
    return ergebnis.data;
}

export const analyseKatalogOptions = queryOptions({
    queryKey: ["analysen", "katalog"],
    queryFn: () => daten(holeAnalyseKatalog()),
    staleTime: Infinity,
});

export const feldWerteOptions = (feld: Feld) => queryOptions({
    queryKey: ["analysen", "werte", feld],
    queryFn: () => daten(holeFeldWerte(feld)),
});

export const saisonVergleichOptions = (teil: Teil, saisons: number[], stichtag: boolean) => queryOptions({
    queryKey: ["analysen", "vergleich", teil, saisons, stichtag],
    queryFn: () => daten(holeSaisonVergleich(teil, saisons, stichtag)),
    // Bei anderer Saison oder anderem Stichtag das Bisherige stehen lassen, der andere Teil hat andere Werte
    placeholderData: (bisher) => (bisher?.teil === teil ? bisher : undefined),
});

export const pivotOptions = (anfrage: PivotAnfrage) => queryOptions({
    queryKey: ["analysen", "pivot", anfrage],
    queryFn: () => daten(holePivot(anfrage)),
    // "Zu viele Zeilen" wird durch Wiederholen nicht besser
    retry: false,
});

export const gespeicherteAnalysenOptions = queryOptions({
    queryKey: ["analysen", "gespeichert"],
    queryFn: () => daten(holeGespeicherteAnalysen()),
});
