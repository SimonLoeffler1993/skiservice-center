"use client";

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import DiagrammTooltip from "./DiagrammTooltip";
import { achsenText } from "./format";

export type Saeulenreihe = { schluessel: string; name: string; farbe: string };

// Gruppierte Säulen: je Gruppe (x-Achse) eine Säule je Reihe
export default function SaeulenDiagramm({ gruppen, reihen, euro }: {
    // titel und je Reihe ein Wert unter ihrem Schlüssel
    gruppen: ({ titel: string } & Record<string, string | number | null>)[];
    reihen: Saeulenreihe[];
    euro: boolean;
}) {
    const schraeg = gruppen.length > 6;
    return (
        <div className="overflow-x-auto">
            <div className="h-80" style={{ minWidth: Math.min(2400, gruppen.length * Math.max(40, reihen.length * 14)) }}>
                <ResponsiveContainer width="100%" height="100%">
                    {/* key: eine später dazugekommene Reihe hängt recharts sonst hinten an statt an ihren Platz */}
                    <BarChart key={reihen.map((r) => r.schluessel).join()} data={gruppen} margin={{ top: 8, right: 12, bottom: 0, left: 8 }} barGap={2} barCategoryGap="20%" accessibilityLayer>
                        <CartesianGrid vertical={false} stroke="var(--border)" />
                        <XAxis
                            dataKey="titel" tickLine={false} axisLine={false} interval={0}
                            angle={schraeg ? -35 : 0} textAnchor={schraeg ? "end" : "middle"} height={schraeg ? 90 : 30}
                            tickFormatter={(text: string) => (text.length > 18 ? `${text.slice(0, 17)}…` : text)}
                            tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                        />
                        <YAxis tickFormatter={(wert: number) => achsenText(wert, euro)} tickLine={false} axisLine={false} width={72} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
                        <Tooltip cursor={{ fill: "var(--muted)" }} content={({ active, payload, label }) => (
                            <DiagrammTooltip active={active} titel={String(label ?? "")} eintraege={payload ?? []} euro={euro} />
                        )} />
                        {reihen.length > 1 && <Legend verticalAlign="top" height={32} iconType="square" formatter={(name) => <span className="text-sm text-foreground">{name}</span>} />}
                        {reihen.map((reihe) => (
                            <Bar key={reihe.schluessel} dataKey={reihe.schluessel} name={reihe.name} fill={reihe.farbe} radius={[4, 4, 0, 0]} maxBarSize={36} isAnimationActive={false} />
                        ))}
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}
