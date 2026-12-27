import type { Anzeige, PivotErgebnis, PivotZeile, Zelle } from "@/types/analysentypes";
import { veraenderung } from "../format";

export type Sortierung = {
    // Index der Spalte, "gesamt" = Gesamtspalte
    spalte: number | "gesamt";
    kennzahl: number;
    absteigend: boolean;
};

type Knoten = { zeile: PivotZeile; kinder: Knoten[] };

function wertVon(zeile: PivotZeile, s: Sortierung): number | null {
    const zelle: Zelle | undefined = s.spalte === "gesamt" ? zeile.gesamt : zeile.zellen[s.spalte];
    return zelle?.[s.kennzahl] ?? null;
}

// Sortiert innerhalb jeder Gruppe, die Unterzeilen bleiben bei ihrer Zwischensumme. Ohne Wert ans Ende
export function sortiere(zeilen: PivotZeile[], sortierung: Sortierung | null): PivotZeile[] {
    if (!sortierung) return zeilen;
    const wurzel: Knoten[] = [];
    const offen: Knoten[] = [];
    // Jede Zwischensumme steht vor ihren Unterzeilen
    for (const zeile of zeilen) {
        const knoten: Knoten = { zeile, kinder: [] };
        const tiefe = zeile.pfad.length;
        (tiefe <= 1 ? wurzel : offen[tiefe - 2].kinder).push(knoten);
        offen[tiefe - 1] = knoten;
    }
    const flach = (knoten: Knoten[]): PivotZeile[] => [...knoten]
        .sort((a, b) => {
            const wa = wertVon(a.zeile, sortierung);
            const wb = wertVon(b.zeile, sortierung);
            if (wa === null || wb === null) return Number(wa === null) - Number(wb === null);
            return sortierung.absteigend ? wb - wa : wa - wb;
        })
        .flatMap((k) => [k.zeile, ...flach(k.kinder)]);
    return flach(wurzel);
}

/**
 * Zu jeder Spalte die Spalte derselben Gruppe in der Saison davor: Index
 * oder null (keine Vorsaison ausgewertet oder dort nichts vorhanden). saisonStelle = Stelle der Saison in den Spaltenfeldern.
 */
export function vorsaisonSpalten(ergebnis: PivotErgebnis, saisonStelle: number): (number | null)[] {
    const indexe = new Map(ergebnis.spalten.map((spalte, index) => [JSON.stringify(spalte), index]));
    return ergebnis.spalten.map((spalte) => {
        const nr = ergebnis.saisons.indexOf(spalte[saisonStelle]);
        if (nr < 1) return null;
        const davor = spalte.map((wert, i) => (i === saisonStelle ? ergebnis.saisons[nr - 1] : wert));
        return indexe.get(JSON.stringify(davor)) ?? null;
    });
}

// Prozentwert zu einer Zelle, null = nicht berechenbar. spalte "gesamt" = Gesamtspalte
export function anteil(
    anzeige: Exclude<Anzeige, "wert">, zeile: PivotZeile, gesamt: PivotZeile, spalte: number | "gesamt", kennzahl: number,
    vorsaison: (number | null)[],
): number | null {
    const wert = (z: PivotZeile, s: number | "gesamt") => (s === "gesamt" ? z.gesamt : z.zellen[s])[kennzahl];
    const eigener = wert(zeile, spalte);
    if (anzeige === "vorsaison") {
        const davor = spalte === "gesamt" ? null : vorsaison[spalte];
        return davor === null ? null : veraenderung(eigener, wert(zeile, davor));
    }
    const bezug = anzeige === "zeile" ? wert(zeile, "gesamt") : wert(gesamt, spalte);
    return eigener === null || !bezug ? null : eigener / bezug;
}
