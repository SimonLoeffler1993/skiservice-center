"use client";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { SaisonVergleich, VergleichZeile } from "@/types/analysentypes";
import { berichtSeite, useBerichtAbschnitt, veraenderungZelle } from "../bericht";
import { veraenderung, wertText } from "../format";
import Veraenderung from "../Veraenderung";
import { offeneSeiten, useEinklappen } from "./einklappen";
import { type Groesse, groessenInfo, type Zaehltag } from "./groesse";
import Paar, { type Seite } from "./Paar";

// Bereiche mit ihren Leistungen, links und rechts dieselben Zeilen; rechts dazu die Veränderung zu links
export default function LeistungTabelle({ vergleich, links, rechts, groesse, tag }: {
    vergleich: SaisonVergleich;
    links: Seite | null;
    rechts: Seite;
    groesse: Groesse;
    tag: Zaehltag;
}) {
    const { titel, format, wert, addierbar, wenigerIstBesser } = groessenInfo(groesse, tag);
    // Neben den Anzahlen steht der Umsatz, wenn Platz ist
    const mitUmsatz = addierbar && groesse !== "umsatz";
    const seiten = offeneSeiten(links, rechts, useEinklappen().eingeklappt);
    const haupt = seiten[seiten.length - 1];
    const zeilen = vergleich.bereiche
        .flatMap((b) => [b, ...vergleich.leistungen
            .filter((l) => l.bereich === b.bereich)
            // Größte zuerst, nach der rechten Saison (eingeklappt nach der linken)
            .sort((a, c) => (wert(c.werte[haupt.nr]) ?? 0) - (wert(a.werte[haupt.nr]) ?? 0))])
        .filter((z) => seiten.some((s) => (addierbar ? wert(z.werte[s.nr]) : wert(z.werte[s.nr]) !== null)));

    // Ohne eine einzige Position gab es die Leistung in dieser Saison nicht
    const von = (z: VergleichZeile, seite: Seite) => (z.werte[seite.nr].positionen === 0 ? null : wert(z.werte[seite.nr]));
    const umsatz = (z: VergleichZeile, seite: Seite) => wertText(von(z, seite) === null ? null : z.werte[seite.nr].umsatz, "euro");

    useBerichtAbschnitt(4, () => ({
        titel: `${titel} je Leistung`,
        seiten: seiten.map((s) => {
            const vergleichswert = s === rechts ? links : null;
            return berichtSeite(s, [{
                art: "tabelle",
                titel: "Leistung",
                kopf: [titel, ...(mitUmsatz ? ["Umsatz"] : []), ...(vergleichswert ? [`zu ${vergleichswert.saison.Name}`] : [])],
                zeilen: zeilen.map((z) => ({
                    titel: z.leistung ?? z.bereich, ebene: z.leistung === null ? 0 : 1, fett: z.leistung === null,
                    zellen: [
                        { text: wertText(von(z, s), format) },
                        ...(mitUmsatz ? [{ text: umsatz(z, s) }] : []),
                        ...(vergleichswert ? [veraenderungZelle(veraenderung(von(z, s), von(z, vergleichswert)), wenigerIstBesser)] : []),
                    ],
                })),
            }]);
        }),
    }));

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
                                {mitUmsatz && <TableHead className="hidden text-right @lg:table-cell">Umsatz</TableHead>}
                                {istRechts && links && <TableHead className="text-right">zu {links.saison.Name}</TableHead>}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {zeilen.map((z) => {
                                const name = z.leistung ?? z.bereich;
                                return (
                                    // Gleiche Höhe, damit die Zeilen links und rechts nebeneinander stehen
                                    <TableRow key={`${z.bereich}|${z.leistung ?? ""}`} className={cn("h-10", z.leistung === null && "bg-muted/50 font-semibold")}>
                                        <TableCell title={name} className={cn("w-full max-w-0 truncate", z.leistung !== null && "pl-6")}>{name}</TableCell>
                                        <TableCell className="text-right tabular-nums">{wertText(von(z, s), format)}</TableCell>
                                        {mitUmsatz && <TableCell className="hidden text-right tabular-nums @lg:table-cell">{umsatz(z, s)}</TableCell>}
                                        {istRechts && links && <TableCell className="text-right"><Veraenderung wenigerIstBesser={wenigerIstBesser} anteil={veraenderung(von(z, s), von(z, links))} /></TableCell>}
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
