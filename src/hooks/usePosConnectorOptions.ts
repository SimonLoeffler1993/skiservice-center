import { queryOptions } from "@tanstack/react-query";
import { holeNeuestePosConnectorFirmware, holePosConnectorGeraete } from "@/lib/posconnectoractions";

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
