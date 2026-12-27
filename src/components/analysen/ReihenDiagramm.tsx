"use client";

import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import type { DiagrammTyp } from "@/types/analysentypes";
import DiagrammTooltip from "./DiagrammTooltip";
import { achsenText, type Format } from "./format";

export type Reihe = { schluessel: string; name: string; farbe: string };
// titel, im Tooltip dahinter zusatz, und je Reihe ein Wert unter ihrem Schlüssel
export type Gruppe = { titel: string; zusatz?: string } & Record<string, string | number | null | undefined>;

const SCHRIFT = { fill: "var(--muted-foreground)", fontSize: 12 };
const RAND = { top: 8, right: 28, bottom: 0, left: 8 };

const gekuerzt = (laenge: number) => (text: string) => (text.length > laenge ? `${text.slice(0, laenge - 1)}…` : text);

// Säulen, waagerechte Balken, gestapelte Säulen oder Linien: je Gruppe ein Wert je Reihe
export default function ReihenDiagramm({ typ, gruppen, reihen, format, zeitachse = false, skala }: {
    typ: Exclude<DiagrammTyp, "kreis">;
    gruppen: Gruppe[];
    reihen: Reihe[];
    format: Format;
    // Viele Wochen mit dem letzten Tag als Titel: nicht jede beschriften, Linien ohne Punkte
    zeitachse?: boolean;
    // Feste Teilstriche der Werteachse, damit zwei Diagramme nebeneinander dieselbe Höhe haben
    skala?: number[];
}) {
    const waagerecht = typ === "balken";
    // Schräg, sobald die Titel nebeneinander keinen Platz haben
    const [breite, setBreite] = useState(0);
    const schraeg = !zeitachse && (gruppen.length > 6 || (breite > 0 && gruppen.length > 1 && (breite - 108) / gruppen.length < 85));
    const beschriftung = zeitachse ? { interval: "preserveStartEnd" as const, minTickGap: 24 } : { interval: 0 as const };
    const achse = skala ? { ticks: skala, domain: [skala[0], skala[skala.length - 1]] } : {};
    const stelle = (schluessel: unknown) => reihen.findIndex((r) => r.schluessel === schluessel);

    const teile = [
        <CartesianGrid key="raster" vertical={waagerecht} horizontal={!waagerecht} stroke="var(--border)" />,
        waagerecht
            // Lange Zeitachsen scrollen: die Werteachse steht dort oben und ist gleich zu sehen
            ? <XAxis key="x" type="number" {...achse} orientation={zeitachse ? "top" : "bottom"} tickFormatter={(wert: number) => achsenText(wert, format)} tickLine={false} axisLine={false} tick={SCHRIFT} />
            : (
                <XAxis
                    key="x" dataKey="titel" tickLine={false} axisLine={false} {...beschriftung}
                    angle={schraeg ? -35 : 0} textAnchor={schraeg ? "end" : "middle"} height={schraeg ? 90 : 30}
                    tickFormatter={gekuerzt(18)} tick={SCHRIFT}
                />
            ),
        waagerecht
            ? <YAxis key="y" type="category" dataKey="titel" tickLine={false} axisLine={false} interval={0} width={150} tickFormatter={gekuerzt(24)} tick={SCHRIFT} />
            : <YAxis key="y" {...achse} tickFormatter={(wert: number) => achsenText(wert, format)} tickLine={false} axisLine={false} width={72} tick={SCHRIFT} />,
        <Tooltip
            key="tooltip" cursor={typ === "linie" ? { stroke: "var(--border)" } : { fill: "var(--muted)" }}
            // Sonst alphabetisch statt in der Reihenfolge der Reihen
            itemSorter={(eintrag) => stelle(eintrag.dataKey)}
            content={({ active, payload, label }) => (
                <DiagrammTooltip active={active} titel={[`${zeitachse ? "bis " : ""}${label ?? ""}`, (payload?.[0]?.payload as Gruppe | undefined)?.zusatz].filter(Boolean).join(" · ")} eintraege={payload ?? []} format={format} mitSumme={typ === "gestapelt" && reihen.length > 1} />
            )}
        />,
        reihen.length > 1 && (
            <Legend
                key="legende" verticalAlign="top" wrapperStyle={{ paddingBottom: 12 }} itemSorter={null}
                iconType={typ === "linie" ? "plainline" : "square"} formatter={(name) => <span className="text-sm text-foreground">{name}</span>}
            />
        ),
    ];

    // Eine später dazugekommene Reihe hängt recharts sonst hinten an statt an ihren Platz
    const schluessel = `${typ}:${reihen.map((r) => r.schluessel).join()}`;

    return (
        <div className="max-h-[32rem] overflow-auto">
            <div style={waagerecht
                ? { height: Math.max(220, 80 + gruppen.length * (14 + reihen.length * 16)) }
                : { height: 320, minWidth: Math.min(2400, gruppen.length * (zeitachse ? (typ === "saeulen" ? reihen.length * 10 : 0) : Math.max(40, typ === "saeulen" ? reihen.length * 14 : 0))) }}
            >
                <ResponsiveContainer width="100%" height="100%" onResize={(neu) => setBreite(neu)}>
                    {typ === "linie" ? (
                        <LineChart key={schluessel} data={gruppen} margin={RAND} accessibilityLayer>
                            {teile}
                            {reihen.map((reihe) => (
                                <Line
                                    key={reihe.schluessel} dataKey={reihe.schluessel} name={reihe.name} stroke={reihe.farbe} strokeWidth={2}
                                    dot={zeitachse && gruppen.length > 1 ? false : { r: 3, fill: reihe.farbe }} activeDot={{ r: 5 }} isAnimationActive={false}
                                />
                            ))}
                        </LineChart>
                    ) : (
                        <BarChart
                            key={schluessel} data={gruppen} layout={waagerecht ? "vertical" : "horizontal"} margin={RAND}
                            barGap={zeitachse && !waagerecht ? 0 : 2} barCategoryGap={zeitachse && !waagerecht ? "12%" : "20%"} stackOffset="sign" accessibilityLayer
                        >
                            {teile}
                            {reihen.map((reihe) => (
                                <Bar
                                    key={reihe.schluessel} dataKey={reihe.schluessel} name={reihe.name} fill={reihe.farbe} isAnimationActive={false}
                                    {...(typ === "gestapelt"
                                        // Schmaler Rand in der Hintergrundfarbe trennt die Teile
                                        ? { stackId: "stapel", stroke: "var(--card)", strokeWidth: 1, maxBarSize: 64 }
                                        : { radius: waagerecht ? [0, 4, 4, 0] as const : [4, 4, 0, 0] as const, maxBarSize: waagerecht ? 20 : 36 })}
                                />
                            ))}
                        </BarChart>
                    )}
                </ResponsiveContainer>
            </div>
        </div>
    );
}
