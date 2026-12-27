// Feste Reihenfolge, auch bei Farbfehlsichtigkeit unterscheidbar (globals.css --serie-1 … --serie-8)
export const MAX_SERIEN = 8;

export function serienFarbe(index: number): string {
    return `var(--serie-${(index % MAX_SERIEN) + 1})`;
}

const BEREICHE = ["Skiservice", "Saisonverleih", "Tagesverleih", "Bindungscheck", "Leihski-Service"];

// Bereiche beginnen bei der fünften Farbe, damit sie neben den Saisonfarben möglichst nicht verwechselt werden
export function bereichFarbe(bereich: string): string {
    return serienFarbe(4 + Math.max(0, BEREICHE.indexOf(bereich)));
}

/**
 * Farbe je Saison. Sie hängt an der Saison und nicht an der Auswahl, damit sie beim Umschalten gleich bleibt.
 * alleIDs: alle Saisons. Nur wenn zwei gewählte dieselbe Farbe hätten (mehr als 8 Saisons), bekommt die zweite eine freie.
 */
export function saisonFarben(alleIDs: number[], gewaehlt: number[]): Map<number, string> {
    const neuesteZuerst = [...alleIDs].sort((a, b) => b - a);
    const belegt = new Set<number>();
    const farben = new Map<number, string>();
    for (const id of [...gewaehlt].sort((a, b) => b - a)) {
        let platz = Math.max(0, neuesteZuerst.indexOf(id)) % MAX_SERIEN;
        while (belegt.has(platz) && belegt.size < MAX_SERIEN) platz = (platz + 1) % MAX_SERIEN;
        belegt.add(platz);
        farben.set(id, serienFarbe(platz));
    }
    return farben;
}
