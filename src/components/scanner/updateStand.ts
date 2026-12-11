// Stand eines im Center angestoßenen Firmware-Updates, gemeinsam für Hardware-Scanner und POS-Connectoren

// So lange darf das Gerät nach dem Anstoßen brauchen (es meldet sich alle 30 s)
const REAKTION_MS = 2 * 60_000;

export type UpdateStand = { text: string; art: "laeuft" | "ok" | "fehler"; laeuft: boolean };

type UpdateAngaben = {
    verbunden: boolean;
    update_status?: string | null;
    update_fehler?: string | null;
    update_angefordert?: string | null;
};

// Gerät im Text, z.B. { auf: "den Scanner", von: "vom Scanner" }
export type GeraetWort = { auf: string; von: string };

// Erst die Anforderung aus dem Center, danach das, was das Gerät selbst meldet
export function updateStand(geraet: UpdateAngaben, wort: GeraetWort, laedtText = "Lädt und installiert, startet danach neu…"): UpdateStand | null {
    if (geraet.update_angefordert) {
        const wartet = Date.now() - new Date(geraet.update_angefordert).getTime() < REAKTION_MS;
        return wartet
            ? { text: `Angefordert, wartet auf ${wort.auf}…`, art: "laeuft", laeuft: true }
            : { text: `Keine Reaktion ${wort.von}`, art: "fehler", laeuft: false };
    }
    switch (geraet.update_status) {
        case "pruefe":
            return { text: "Prüft auf neue Firmware…", art: "laeuft", laeuft: geraet.verbunden };
        case "laedt":
            return { text: laedtText, art: "laeuft", laeuft: geraet.verbunden };
        case "aktuell":
            return { text: "Geprüft: bereits aktuell", art: "ok", laeuft: false };
        case "fehlgeschlagen":
            return { text: `Fehlgeschlagen${geraet.update_fehler ? `: ${geraet.update_fehler}` : ""}`, art: "fehler", laeuft: false };
        default:
            return null;
    }
}

export function updateStandKlasse(stand: UpdateStand): string {
    return stand.art === "fehler" ? "text-destructive" : stand.art === "ok" ? "text-green-700 dark:text-green-400" : "text-muted-foreground";
}
