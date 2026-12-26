"use client";

import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import type { DiagrammTyp } from "@/types/analysentypes";
import DiagrammTooltip from "./DiagrammTooltip";
import { achsenText } from "./format";

export type Reihe = { schluessel: string; name: string; farbe: string };
// titel und je Reihe ein Wert unter ihrem Schlüssel
export type Gruppe = { titel: string } & Record<string, string | number | null>;

const SCHRIFT = { fill: "var(--muted-foreground)", fontSize: 12 };
const RAND = { top: 8, right: 28, bottom: 0, left: 8 };

const gekuerzt = (laenge: number) => (text: string) => (text.length > laenge ? `${text.slice(0, laenge - 1)}…` : text);

// Säulen, waagerechte Balken, gestapelte Säulen oder Linien: je Gruppe ein Wert je Reihe
export default function ReihenDiagramm({ typ, gruppen, reihen, euro }: {
    typ: Exclude<DiagrammTyp, "kreis">;
    gruppen: Gruppe[];
    reihen: Reihe[];
    euro: boolean;
}) {
    const waagerecht = typ === "balken";
    const schraeg = gruppen.length > 6;
    const stelle = (schluessel: unknown) => reihen.findIndex((r) => r.schluessel === schluessel);

    const teile = [
        <CartesianGrid key="raster" vertical={waagerecht} horizontal={!waagerecht} stroke="var(--border)" />,
        waagerecht
            ? <XAxis key="x" type="number" tickFormatter={(wert: number) => achsenText(wert, euro)} tickLine={false} axisLine={false} tick={SCHRIFT} />
            : (
                <XAxis
                    key="x" dataKey="titel" tickLine={false} axisLine={false} interval={0}
                    angle={schraeg ? -35 : 0} textAnchor={schraeg ? "end" : "middle"} height={schraeg ? 90 : 30}
                    tickFormatter={gekuerzt(18)} tick={SCHRIFT}
                />
            ),
        waagerecht
            ? <YAxis key="y" type="category" dataKey="titel" tickLine={false} axisLine={false} interval={0} width={150} tickFormatter={gekuerzt(24)} tick={SCHRIFT} />
            : <YAxis key="y" tickFormatter={(wert: number) => achsenText(wert, euro)} tickLine={false} axisLine={false} width={72} tick={SCHRIFT} />,
        <Tooltip
            key="tooltip" cursor={typ === "linie" ? { stroke: "var(--border)" } : { fill: "var(--muted)" }}
            // Sonst alphabetisch statt in der Reihenfolge der Reihen
            itemSorter={(eintrag) => stelle(eintrag.dataKey)}
            content={({ active, payload, label }) => (
                <DiagrammTooltip active={active} titel={String(label ?? "")} eintraege={payload ?? []} euro={euro} mitSumme={typ === "gestapelt" && reihen.length > 1} />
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
        <div className="overflow-x-auto">
            <div style={waagerecht
                ? { height: Math.max(220, 80 + gruppen.length * (14 + reihen.length * 16)) }
                : { height: 320, minWidth: Math.min(2400, gruppen.length * Math.max(40, typ === "saeulen" ? reihen.length * 14 : 0)) }}
            >
                <ResponsiveContainer width="100%" height="100%">
                    {typ === "linie" ? (
                        <LineChart key={schluessel} data={gruppen} margin={RAND} accessibilityLayer>
                            {teile}
                            {reihen.map((reihe) => (
                                <Line
                                    key={reihe.schluessel} dataKey={reihe.schluessel} name={reihe.name} stroke={reihe.farbe} strokeWidth={2}
                                    dot={{ r: 3, fill: reihe.farbe }} activeDot={{ r: 5 }} isAnimationActive={false}
                                />
                            ))}
                        </LineChart>
                    ) : (
                        <BarChart
                            key={schluessel} data={gruppen} layout={waagerecht ? "vertical" : "horizontal"} margin={RAND}
                            barGap={2} barCategoryGap="20%" stackOffset="sign" accessibilityLayer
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
