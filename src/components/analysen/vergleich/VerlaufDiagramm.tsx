"use client";

import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import type { SaisonVergleich } from "@/types/analysentypes";
import DiagrammTooltip from "../DiagrammTooltip";
import { achsenText, wertText } from "../format";

// Aufgelaufener Umsatz je Woche, eine Linie je Saison auf derselben Kalenderachse
export default function VerlaufDiagramm({ vergleich, farben }: { vergleich: SaisonVergleich; farben: Map<number, string> }) {
    const { wochen, saisons } = vergleich;
    if (wochen.length === 0) return <p className="py-8 text-center text-sm text-muted-foreground">Noch kein Umsatz in diesen Saisons.</p>;
    const daten = wochen.map((_, nr) => ({ nr, ...Object.fromEntries(saisons.map((s) => [`s${s.ID}`, s.verlauf[nr] ?? null])) }));

    return (
        <div className="space-y-2">
            <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={daten} margin={{ top: 8, right: 12, bottom: 0, left: 8 }} accessibilityLayer>
                        <CartesianGrid vertical={false} stroke="var(--border)" />
                        <XAxis dataKey="nr" tickFormatter={(nr: number) => wochen[nr] ?? ""} tickLine={false} axisLine={false} minTickGap={24} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
                        <YAxis tickFormatter={(wert: number) => achsenText(wert, true)} tickLine={false} axisLine={false} width={72} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
                        <Tooltip content={({ active, payload, label }) => (
                            <DiagrammTooltip active={active} titel={`bis ${wochen[Number(label)] ?? ""}`} eintraege={payload ?? []} euro />
                        )} />
                        <Legend iconType="plainline" formatter={(name) => <span className="text-sm text-foreground">{name}</span>} />
                        {saisons.map((s) => (
                            <Line key={s.ID} dataKey={`s${s.ID}`} name={s.Name} stroke={farben.get(s.ID)} strokeWidth={2} dot={wochen.length === 1} activeDot={{ r: 4 }} isAnimationActive={false} />
                        ))}
                    </LineChart>
                </ResponsiveContainer>
            </div>
            <details className="text-sm">
                <summary className="cursor-pointer text-muted-foreground">Als Tabelle</summary>
                <div className="mt-2 max-h-72 overflow-auto">
                    <table className="w-full">
                        <thead>
                            <tr className="border-b text-left">
                                <th className="py-1 pr-4 font-medium">bis</th>
                                {saisons.map((s) => <th key={s.ID} className="py-1 pl-4 text-right font-medium">{s.Name}</th>)}
                            </tr>
                        </thead>
                        <tbody>
                            {wochen.map((woche, nr) => (
                                <tr key={nr} className="border-b last:border-0">
                                    <td className="py-1 pr-4">{woche}</td>
                                    {saisons.map((s) => <td key={s.ID} className="py-1 pl-4 text-right tabular-nums">{wertText(s.verlauf[nr], true)}</td>)}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </details>
        </div>
    );
}
