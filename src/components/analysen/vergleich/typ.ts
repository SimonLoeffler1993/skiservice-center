import type { DiagrammTyp } from "@/types/analysentypes";

// Säulen statt Kreis oder Stapel, wenn sich die Werte so nicht zeigen lassen. Die Wahl selbst bleibt gemerkt
export function zeigbarerTyp(gewaehlt: DiagrammTyp, addierbar: boolean, negativ: boolean): DiagrammTyp {
    if ((gewaehlt === "kreis" || gewaehlt === "gestapelt") && !addierbar) return "saeulen";
    return gewaehlt === "kreis" && negativ ? "saeulen" : gewaehlt;
}

export function typHinweis(titel: string, addierbar: boolean): string {
    return addierbar
        ? "Negative Beträge lassen sich nicht als Kreis zeigen, deshalb Säulen."
        : `„${titel}“ ist ein Durchschnitt und lässt sich nicht zusammenzählen, deshalb Säulen.`;
}
