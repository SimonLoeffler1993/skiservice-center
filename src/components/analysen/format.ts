const EURO = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" });
const EURO_KURZ = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const ZAHL = new Intl.NumberFormat("de-DE");
const PROZENT = new Intl.NumberFormat("de-DE", { style: "percent", maximumFractionDigits: 1 });
const VERAENDERUNG = new Intl.NumberFormat("de-DE", { style: "percent", maximumFractionDigits: 1, signDisplay: "exceptZero" });

export function wertText(wert: number | null | undefined, euro: boolean): string {
    if (wert === null || wert === undefined) return "–";
    return euro ? EURO.format(wert) : ZAHL.format(wert);
}

// Für Achsen, ohne Cent
export function achsenText(wert: number, euro: boolean): string {
    return euro ? EURO_KURZ.format(wert) : ZAHL.format(wert);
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

export function datumText(datum: string): string {
    const [jahr, monat, tag] = datum.split("-");
    return `${tag}.${monat}.${jahr}`;
}
