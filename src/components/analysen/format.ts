const EURO = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" });
const EURO_KURZ = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const ZAHL = new Intl.NumberFormat("de-DE");
const KOMMA = new Intl.NumberFormat("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const KOMMA1 = new Intl.NumberFormat("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const PROZENT = new Intl.NumberFormat("de-DE", { style: "percent", maximumFractionDigits: 1 });
const VERAENDERUNG = new Intl.NumberFormat("de-DE", { style: "percent", maximumFractionDigits: 1, signDisplay: "exceptZero" });

export type Format = "euro" | "zahl" | "komma" | "komma1" | "prozent";

export function kennzahlFormat({ euro, stellen }: { euro: boolean; stellen: number }): Format {
    return euro ? "euro" : stellen > 1 ? "komma" : stellen > 0 ? "komma1" : "zahl";
}

export function wertText(wert: number | null | undefined, format: Format): string {
    if (wert === null || wert === undefined) return "–";
    return { euro: EURO, zahl: ZAHL, komma: KOMMA, komma1: KOMMA1, prozent: PROZENT }[format].format(wert);
}

// Für Achsen, ohne Cent
export function achsenText(wert: number, format: Format): string {
    return (format === "euro" ? EURO_KURZ : format === "prozent" ? PROZENT : ZAHL).format(wert);
}

export function prozentText(anteil: number | null): string {
    return anteil === null ? "–" : PROZENT.format(anteil);
}

// Veränderung als Anteil, null ohne Vergleichswert (von 0 aus gibt es keine Prozent)
export function veraenderung(neu: number | null | undefined, alt: number | null | undefined): number | null {
    if (neu === null || neu === undefined || !alt) return null;
    return (neu - alt) / Math.abs(alt);
}

export function veraenderungText(anteil: number): string {
    return VERAENDERUNG.format(anteil);
}

// Farbe einer Veränderung, null bei 0. wenigerIstBesser: ein Rückgang ist gut
export function veraenderungTon(anteil: number, wenigerIstBesser = false): "gut" | "schlecht" | null {
    return anteil === 0 ? null : anteil > 0 !== wenigerIstBesser ? "gut" : "schlecht";
}

export function datumText(datum: string): string {
    const [jahr, monat, tag] = datum.split("-");
    return `${tag}.${monat}.${jahr}`;
}
