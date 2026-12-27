"use client";

import { createContext, type ReactNode, useContext, useEffect, useState } from "react";

import { type Format, veraenderungText, veraenderungTon } from "./format";
import type { Stueck } from "./KreisDiagramm";
import type { Gruppe, Reihe } from "./ReihenDiagramm";
import type { Seite } from "./vergleich/Paar";

// Aufbau des PDFs wie in der API (schemas/analysebericht.py). Es enthält genau das, was gerade zu sehen ist
export type BerichtZelle = { text: string; zusatz?: string; ton?: "gut" | "schlecht" | null };
export type BerichtTeil =
    | { art: "reihen"; typ: string; format: Format; reihen: { name: string; farbe: number }[]; gruppen: { titel: string; werte: (number | null)[] }[]; skala: number[]; zeitachse: boolean }
    | { art: "kreis"; format: Format; stuecke: { name: string; wert: number; farbe: number }[] }
    | { art: "kacheln"; kacheln: (BerichtZelle & { titel: string; veraenderung?: string })[] }
    | { art: "tabelle"; titel: string; kopf: string[]; gruppen?: string[]; zeilen: { titel: string; ebene: number; fett: boolean; zellen: BerichtZelle[] }[] }
    | { art: "text"; text: string };
export type BerichtAbschnitt = {
    titel?: string;
    seiten: { titel?: string; farbe?: number; teile: BerichtTeil[] }[];
    hinweise?: string[];
};
export type Bericht = {
    art: "saisonvergleich" | "analyse";
    saisons: string[];
    titel: string;
    angaben: string[];
    abschnitte: BerichtAbschnitt[];
    fussnote?: string;
};

// Jeder gezeigte Abschnitt meldet hier an, wie er im PDF aussieht. Zusammengestellt wird erst beim Klick
type Abschnitte = Map<number, () => BerichtAbschnitt>;
const BerichtContext = createContext<Abschnitte | null>(null);

export function BerichtProvider({ children }: { children: ReactNode }) {
    const [abschnitte] = useState<Abschnitte>(() => new Map());
    return <BerichtContext value={abschnitte}>{children}</BerichtContext>;
}

export function useBerichtAbschnitte(): () => BerichtAbschnitt[] {
    const abschnitte = useContext(BerichtContext);
    return () => [...(abschnitte ?? [])].sort(([a], [b]) => a - b).map(([, bauen]) => bauen());
}

/** platz: Reihenfolge im PDF */
export function useBerichtAbschnitt(platz: number, bauen: () => BerichtAbschnitt) {
    const abschnitte = useContext(BerichtContext);
    // Nach jedem Zeichnen, damit immer der gezeigte Stand im PDF landet
    useEffect(() => {
        abschnitte?.set(platz, bauen);
        return () => { abschnitte?.delete(platz); };
    });
}

// "var(--serie-3)" → 3, alles andere (Übrige) ist grau
const farbNummer = (farbe: string) => Number(/--serie-(\d)/.exec(farbe)?.[1] ?? 0);

export function berichtSeite(seite: Seite, teile: BerichtTeil[]) {
    return { titel: seite.saison.Name, farbe: farbNummer(seite.farbe), teile };
}

export function reihenTeil({ typ, format, reihen, gruppen, skala, zeitachse = false }: {
    typ: string; format: Format; reihen: Reihe[]; gruppen: Gruppe[]; skala: number[]; zeitachse?: boolean;
}): BerichtTeil {
    return {
        art: "reihen", typ, format, skala, zeitachse,
        reihen: reihen.map((r) => ({ name: r.name, farbe: farbNummer(r.farbe) })),
        gruppen: gruppen.map((g) => ({
            titel: g.titel,
            werte: reihen.map(({ schluessel }) => {
                const wert = g[schluessel];
                return typeof wert === "number" ? wert : null;
            }),
        })),
    };
}

export function kreisTeil(stuecke: Stueck[], format: Format): BerichtTeil {
    return { art: "kreis", format, stuecke: stuecke.map((s) => ({ name: s.name, wert: s.wert, farbe: farbNummer(s.farbe) })) };
}

// Wie Veraenderung.tsx, mit Pfeil als Zeichen
export function veraenderungZelle(anteil: number | null, wenigerIstBesser = false): BerichtZelle {
    if (anteil === null) return { text: "–" };
    return { text: `${anteil > 0 ? "↑" : anteil < 0 ? "↓" : "→"} ${veraenderungText(anteil)}`, ton: veraenderungTon(anteil, wenigerIstBesser) };
}
