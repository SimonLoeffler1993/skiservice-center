import { type Format, wertText } from "./format";

type Eintrag = { name?: unknown; value?: unknown; color?: string };

// Inhalt des Tooltips: Wert zuerst, dahinter die Reihe mit einem Strich in ihrer Farbe
export default function DiagrammTooltip({ active, titel, eintraege, format, mitSumme = false }: {
    active?: boolean;
    titel: string;
    eintraege: readonly Eintrag[];
    format: Format;
    // Summe aller Einträge, für Stapel
    mitSumme?: boolean;
}) {
    if (!active || eintraege.length === 0) return null;
    return (
        <div className="rounded-lg border bg-popover px-3 py-2 text-sm text-popover-foreground shadow-md">
            <p className="mb-1 text-xs text-muted-foreground">{titel}</p>
            {eintraege.map((eintrag, index) => (
                <p key={index} className="flex items-center gap-2">
                    <span className="h-0.5 w-3 shrink-0 rounded-full" style={{ background: eintrag.color }} />
                    <span className="font-semibold tabular-nums">{wertText(typeof eintrag.value === "number" ? eintrag.value : null, format)}</span>
                    <span className="text-muted-foreground">{String(eintrag.name ?? "")}</span>
                </p>
            ))}
            {mitSumme && (
                <p className="mt-1 border-t pt-1 font-semibold tabular-nums">
                    {wertText(eintraege.reduce((summe, e) => summe + (typeof e.value === "number" ? e.value : 0), 0), format)}
                    <span className="ml-2 font-normal text-muted-foreground">Summe</span>
                </p>
            )}
        </div>
    );
}
