"use client";

import { Fragment, useState } from "react";

import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { SaisonVergleich, VergleichZeile } from "@/types/analysentypes";
import { veraenderung, wertText } from "../format";
import Veraenderung from "../Veraenderung";

type Groesse = "umsatz" | "positionen";

// Bereiche mit ihren Leistungen je Saison, dazu die Veränderung der neuesten zur Saison davor
export default function LeistungTabelle({ vergleich }: { vergleich: SaisonVergleich }) {
    const [groesse, setGroesse] = useState<Groesse>("umsatz");
    const { saisons, bereiche, leistungen } = vergleich;
    const mitVergleich = saisons.length > 1;

    function zeile(z: VergleichZeile, summe: boolean) {
        const werte = z.werte.map((w) => w[groesse]);
        return (
            <TableRow className={summe ? "bg-muted/50 font-semibold" : undefined}>
                <TableCell className={summe ? undefined : "pl-6 whitespace-normal"}>{summe ? z.bereich : z.leistung}</TableCell>
                {werte.map((wert, nr) => <TableCell key={nr} className="text-right tabular-nums">{wertText(wert, groesse === "umsatz")}</TableCell>)}
                {mitVergleich && <TableCell className="text-right"><Veraenderung anteil={veraenderung(werte.at(-1), werte.at(-2))} /></TableCell>}
            </TableRow>
        );
    }

    return (
        <section className="space-y-3 rounded-xl border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold">Leistungen</h2>
                <div className="flex gap-1" role="group" aria-label="Angezeigte Größe">
                    <Button size="sm" variant={groesse === "umsatz" ? "default" : "outline"} aria-pressed={groesse === "umsatz"} onClick={() => setGroesse("umsatz")}>Umsatz</Button>
                    <Button size="sm" variant={groesse === "positionen" ? "default" : "outline"} aria-pressed={groesse === "positionen"} onClick={() => setGroesse("positionen")}>Anzahl</Button>
                </div>
            </div>
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Leistung</TableHead>
                        {saisons.map((s) => <TableHead key={s.ID} className="text-right">{s.Name}</TableHead>)}
                        {mitVergleich && <TableHead className="text-right">zu {saisons.at(-2)?.Name}</TableHead>}
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {bereiche.map((b) => (
                        <Fragment key={b.bereich}>
                            {zeile(b, true)}
                            {leistungen.filter((l) => l.bereich === b.bereich).map((l) => <Fragment key={l.leistung}>{zeile(l, false)}</Fragment>)}
                        </Fragment>
                    ))}
                </TableBody>
            </Table>
        </section>
    );
}
