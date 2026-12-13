import { queryOptions } from "@tanstack/react-query";
import { holeFremdkasseStand, holeFremdkasseVorschau, holeNeuestePosConnectorFirmware, holePosConnectorGeraete } from "@/lib/posconnectoractions";
import { PosSendeStand, PosVorgangArt } from "@/types/posconnector";

// POS-Connectoren mit Verbindungs- und Registrierungsstand, regelmäßig neu geladen
export const posConnectorGeraeteOptions = queryOptions({
    queryKey: ["posconnectorGeraete"],
    queryFn: async () => {
        const antwort = await holePosConnectorGeraete();
        if (!antwort.success) throw new Error(antwort.error);
        return antwort.data;
    },
    refetchInterval: 10_000,
});

// Neueste veröffentlichte POS-Connector-Firmware (manifest.json auf GitHub Pages), null wenn nicht abrufbar
export const neuestePosConnectorFirmwareOptions = queryOptions({
    queryKey: ["posconnectorFirmware"],
    queryFn: async () => {
        const antwort = await holeNeuestePosConnectorFirmware();
        return antwort.success ? antwort.data : null;
    },
    staleTime: 10 * 60_000,
});

// Vorschau vor dem Senden an die Fremdkasse, immer frisch
export const fremdkasseVorschauOptions = (art: PosVorgangArt, id: number) => queryOptions({
    queryKey: ["fremdkasseVorschau", art, id],
    queryFn: async () => {
        const antwort = await holeFremdkasseVorschau(art, id);
        if (!antwort.success) throw new Error(antwort.error);
        return antwort.data;
    },
    staleTime: 0,
    gcTime: 0,
});

export function istSendenFertig(stand: PosSendeStand["stand"] | undefined) {
    return stand !== undefined && stand !== "wartet" && stand !== "gesendet";
}

// Stand eines gesendeten Vorgangs, jede Sekunde bis zum Ergebnis
export const fremdkasseStandOptions = (auftragId: string | null) => queryOptions({
    queryKey: ["fremdkasseStand", auftragId],
    queryFn: async () => {
        const antwort = await holeFremdkasseStand(auftragId!);
        if (!antwort.success) throw new Error(antwort.error);
        return antwort.data;
    },
    enabled: auftragId !== null,
    staleTime: 0,
    refetchInterval: (query) => istSendenFertig(query.state.data?.stand) ? false : 1_000,
});
