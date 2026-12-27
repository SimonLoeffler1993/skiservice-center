"use client";

import { Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

import DiagrammTooltip from "./DiagrammTooltip";
import { MAX_SERIEN } from "./farben";
import { type Format, prozentText, wertText } from "./format";

export type Stueck = { name: string; wert: number; farbe: string };

/** Größte zuerst, mehr als 8 Stücke werden mit den kleinsten als "Übrige" zusammengefasst. farbe: je Platz oder je Name. */
export function kreisStuecke(werte: { name: string; wert: number }[], farbe: (platz: number, name: string) => string): Stueck[] {
    const sortiert = werte.filter((w) => w.wert > 0).sort((a, b) => b.wert - a.wert);
    const einzeln = sortiert.length > MAX_SERIEN ? sortiert.slice(0, MAX_SERIEN - 1) : sortiert;
    const rest = sortiert.slice(einzeln.length);
    const stuecke = einzeln.map((w, platz) => ({ ...w, farbe: farbe(platz, w.name) }));
    if (rest.length) stuecke.push({ name: `Übrige (${rest.length})`, wert: rest.reduce((summe, w) => summe + w.wert, 0), farbe: "var(--muted-foreground)" });
    return stuecke;
}

// Anteile am Ganzen. Betrag und Prozent stehen in der Legende, nicht nur im Tooltip
export default function KreisDiagramm({ titel, stuecke, format }: { titel?: string; stuecke: Stueck[]; format: Format }) {
    const summe = stuecke.reduce((zwischen, s) => zwischen + s.wert, 0);
    return (
        <figure className="flex min-w-0 flex-1 basis-56 flex-col items-center gap-3">
            {titel && <figcaption className="text-sm font-medium">{titel}</figcaption>}
            {summe === 0 ? <p className="py-8 text-sm text-muted-foreground">Keine Werte</p> : (
                <>
                    <div className="h-56 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={stuecke.map((s) => ({ name: s.name, value: s.wert, fill: s.farbe }))} dataKey="value" nameKey="name"
                                    outerRadius="95%" startAngle={90} endAngle={-270} stroke="var(--card)" strokeWidth={2} isAnimationActive={false}
                                />
                                <Tooltip content={({ active, payload }) => (
                                    <DiagrammTooltip
                                        active={active} titel={prozentText(Number(payload?.[0]?.value ?? 0) / summe)} format={format}
                                        eintraege={(payload ?? []).map((e) => ({ name: e.name, value: e.value, color: stuecke.find((s) => s.name === e.name)?.farbe }))}
                                    />
                                )} />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                    <ul className="w-full max-w-md space-y-1 text-sm">
                        {stuecke.map((s) => (
                            <li key={s.name} className="flex items-baseline gap-2">
                                <span className="h-3 w-3 shrink-0 self-center rounded-sm" style={{ background: s.farbe }} />
                                <span className="min-w-0 flex-1 truncate" title={s.name}>{s.name}</span>
                                <span className="whitespace-nowrap tabular-nums">{wertText(s.wert, format)}</span>
                                <span className="w-14 text-right tabular-nums text-muted-foreground">{prozentText(s.wert / summe)}</span>
                            </li>
                        ))}
                    </ul>
                </>
            )}
        </figure>
    );
}
