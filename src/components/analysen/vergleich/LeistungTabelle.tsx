"use client";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { SaisonVergleich } from "@/types/analysentypes";
import { veraenderung, wertText } from "../format";
import Veraenderung from "../Veraenderung";
import { GROESSE, type Groesse } from "./groesse";
import Paar, { type Seite } from "./Paar";

// Bereiche mit ihren Leistungen, links und rechts dieselben Zeilen; rechts dazu die Veränderung zu links
export default function LeistungTabelle({ vergleich, links, rechts, groesse }: {
    vergleich: SaisonVergleich;
    links: Seite | null;
    rechts: Seite;
    groesse: Groesse;
}) {
    const { titel, format, wert } = GROESSE[groesse];
    const seiten = links ? [links, rechts] : [rechts];
    const zeilen = vergleich.bereiche
        .flatMap((b) => [b, ...vergleich.leistungen
            .filter((l) => l.bereich === b.bereich)
            // Größte zuerst, nach der rechten Saison
            .sort((a, c) => c.werte[rechts.nr].umsatz - a.werte[rechts.nr].umsatz)])
        .filter((z) => seiten.some((s) => wert(z.werte[s.nr]) !== null));

    return (
        <section data-diagramm="leistungen" className="space-y-3 rounded-xl border bg-card p-4">
            <h2 className="font-semibold">{titel} je Leistung</h2>
            <Paar links={links} rechts={rechts}>
                {(s, istRechts) => (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Leistung</TableHead>
                                <TableHead className="text-right">{titel}</TableHead>
                                {istRechts && links && <TableHead className="text-right">zu {links.saison.Name}</TableHead>}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {zeilen.map((z) => {
                                // Ohne eine einzige Position gab es die Leistung in dieser Saison nicht
                                const von = (seite: Seite) => (z.werte[seite.nr].positionen === 0 ? null : wert(z.werte[seite.nr]));
                                const name = z.leistung ?? z.bereich;
                                return (
                                    // Gleiche Höhe, damit die Zeilen links und rechts nebeneinander stehen
                                    <TableRow key={`${z.bereich}|${z.leistung ?? ""}`} className={cn("h-10", z.leistung === null && "bg-muted/50 font-semibold")}>
                                        <TableCell title={name} className={cn("w-full max-w-0 truncate", z.leistung !== null && "pl-6")}>{name}</TableCell>
                                        <TableCell className="text-right tabular-nums">{wertText(von(s), format)}</TableCell>
                                        {istRechts && links && <TableCell className="text-right"><Veraenderung anteil={veraenderung(von(s), von(links))} /></TableCell>}
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                )}
            </Paar>
        </section>
    );
}
