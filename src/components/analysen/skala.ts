import type { Format } from "./format";
import type { Gruppe, Reihe } from "./ReihenDiagramm";

/** Gemeinsame Teilstriche der Werteachse für mehrere Diagramme mit denselben Reihen, runde Schritte und immer mit 0. */
export function gemeinsameSkala(gruppen: Gruppe[], reihen: Reihe[], gestapelt: boolean, format: Format): number[] {
    let min = 0;
    let max = 0;
    for (const gruppe of gruppen) {
        const werte = reihen.map((r) => gruppe[r.schluessel]).filter((w) => typeof w === "number");
        // Im Stapel liegen negative Werte unter der Nulllinie
        const oben = gestapelt ? [werte.reduce((s, w) => s + Math.max(0, w), 0)] : werte;
        const unten = gestapelt ? [werte.reduce((s, w) => s + Math.min(0, w), 0)] : werte;
        max = Math.max(max, ...oben);
        min = Math.min(min, ...unten);
    }
    const roh = (max - min) / 5 || 1;
    const zehner = 10 ** Math.floor(Math.log10(roh));
    const rund = ([1, 2, 5, 10].find((f) => f * zehner >= roh) ?? 10) * zehner;
    // Anzahlen und Euro ohne Cent brauchen ganze Schritte
    const schritt = format === "euro" || format === "zahl" ? Math.max(1, rund) : rund;
    const erster = Math.floor(min / schritt);
    const letzter = Math.max(erster + 1, Math.ceil(max / schritt));
    return Array.from({ length: letzter - erster + 1 }, (_, nr) => Math.round((erster + nr) * schritt * 1000) / 1000);
}
