"use client";

import { ChevronLeft, ChevronRight, Filter, X } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
    type AnalyseKatalog, type AnalyseKonfiguration, type Feld, type Kennzahl, MAX_SPALTENFELDER, MAX_ZEILENFELDER,
} from "@/types/analysentypes";
import type { SaisonsNamenListe } from "@/types/saison";
import FilterDialog from "./FilterDialog";

const LETZTE = [1, 2, 3, 5, 10];

function vertauscht<T>(liste: T[], a: number, b: number): T[] {
    const neu = [...liste];
    [neu[a], neu[b]] = [neu[b], neu[a]];
    return neu;
}

// Ein gewähltes Feld mit Pfeilen für die Reihenfolge (auch am Tablet) und Entfernen
function Baustein({ titel, vor, zurueck, entfernen, onClick }: {
    titel: string;
    vor?: () => void;
    zurueck?: () => void;
    entfernen?: () => void;
    onClick?: () => void;
}) {
    const knopf = "flex h-9 min-w-8 items-center justify-center rounded hover:bg-background/60";
    return (
        <span className="inline-flex items-center rounded-md border bg-secondary text-sm text-secondary-foreground">
            {zurueck && <button type="button" className={knopf} onClick={zurueck} aria-label={`${titel} weiter nach vorn`}><ChevronLeft className="h-4 w-4" /></button>}
            {onClick
                ? <button type="button" className="h-9 max-w-64 truncate px-2 text-left hover:underline" onClick={onClick}>{titel}</button>
                : <span className="px-2 py-1.5">{titel}</span>}
            {vor && <button type="button" className={knopf} onClick={vor} aria-label={`${titel} weiter nach hinten`}><ChevronRight className="h-4 w-4" /></button>}
            {entfernen && <button type="button" className={knopf} onClick={entfernen} aria-label={`${titel} entfernen`}><X className="h-4 w-4" /></button>}
        </span>
    );
}

function Bereich({ titel, leer, children }: { titel: string; leer: string | null; children?: React.ReactNode }) {
    return (
        <div className="min-h-20 space-y-2 rounded-lg border border-dashed p-3">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{titel}</p>
            <div className="flex flex-wrap gap-2">
                {children}
                {leer && <p className="text-sm text-muted-foreground">{leer}</p>}
            </div>
        </div>
    );
}

// Felder antippen und Zeilen, Spalten, Werten oder Filtern zuordnen
export default function Baukasten({ katalog, saisons, konfiguration: k, aendern }: {
    katalog: AnalyseKatalog;
    saisons: SaisonsNamenListe;
    konfiguration: AnalyseKonfiguration;
    aendern: (teil: Partial<AnalyseKonfiguration>) => void;
}) {
    const [filterFeld, setFilterFeld] = useState<Feld | null>(null);
    const titel = (feld: Feld) => katalog.felder.find((f) => f.schluessel === feld)?.titel ?? feld;
    const kennzahlTitel = (kennzahl: Kennzahl) => katalog.kennzahlen.find((f) => f.schluessel === kennzahl)?.titel ?? kennzahl;
    const gruppen = [...new Set(katalog.felder.map((f) => f.gruppe))];

    // Ein Feld steht entweder in Zeilen oder Spalten
    function legeAb(feld: Feld, ziel: "zeilen" | "spalten") {
        const zeilen = k.zeilen.filter((f) => f !== feld);
        const spalten = k.spalten.filter((f) => f !== feld);
        aendern(ziel === "zeilen" ? { zeilen: [...zeilen, feld], spalten } : { zeilen, spalten: [...spalten, feld] });
    }

    function filtere(feld: Feld, werte: string[]) {
        const andere = k.filter.filter((f) => f.feld !== feld);
        aendern({ filter: werte.length ? [...andere, { feld, werte }] : andere });
    }

    const reihe = (feldliste: Feld[], ziel: "zeilen" | "spalten") => feldliste.map((feld, nr) => (
        <Baustein
            key={feld} titel={titel(feld)}
            zurueck={nr > 0 ? () => aendern({ [ziel]: vertauscht(feldliste, nr, nr - 1) }) : undefined}
            vor={nr < feldliste.length - 1 ? () => aendern({ [ziel]: vertauscht(feldliste, nr, nr + 1) }) : undefined}
            entfernen={() => aendern({ [ziel]: feldliste.filter((f) => f !== feld) })}
        />
    ));

    const auswahl = k.saisons.length ? "bestimmte" : String(k.letzte_saisons);

    function saisonAuswahl(wert: string) {
        if (wert === "bestimmte") aendern({ saisons: saisons.filter((s) => s.Verwendet === 1).map((s) => s.ID).concat(saisons.some((s) => s.Verwendet === 1) ? [] : saisons.slice(-1).map((s) => s.ID)) });
        else aendern({ saisons: [], letzte_saisons: Number(wert) });
    }

    return (
        <div className="space-y-4 rounded-xl border bg-card p-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {gruppen.map((gruppe) => (
                    <div key={gruppe} className="space-y-2">
                        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{gruppe}</p>
                        <div className="flex flex-wrap gap-2">
                            {katalog.felder.filter((f) => f.gruppe === gruppe).map((f) => {
                                const inZeilen = k.zeilen.includes(f.schluessel);
                                const inSpalten = k.spalten.includes(f.schluessel);
                                const gefiltert = k.filter.some((e) => e.feld === f.schluessel);
                                return (
                                    <DropdownMenu key={f.schluessel}>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant={inZeilen || inSpalten ? "default" : "outline"} size="sm" className="h-9">
                                                {f.titel}
                                                {gefiltert && <Filter className="h-3.5 w-3.5" aria-label="gefiltert" />}
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="start">
                                            <DropdownMenuItem className="min-h-10" disabled={inZeilen || k.zeilen.length >= MAX_ZEILENFELDER} onSelect={() => legeAb(f.schluessel, "zeilen")}>
                                                In die Zeilen
                                            </DropdownMenuItem>
                                            <DropdownMenuItem className="min-h-10" disabled={inSpalten || k.spalten.length >= MAX_SPALTENFELDER} onSelect={() => legeAb(f.schluessel, "spalten")}>
                                                In die Spalten
                                            </DropdownMenuItem>
                                            {/* Saisons wählt man unten, dort lädt die API nur das Nötige */}
                                            {f.schluessel !== "saison" && (
                                                <DropdownMenuItem className="min-h-10" onSelect={() => setFilterFeld(f.schluessel)}>Filtern…</DropdownMenuItem>
                                            )}
                                            {(inZeilen || inSpalten) && (
                                                <DropdownMenuItem className="min-h-10" onSelect={() => aendern({ zeilen: k.zeilen.filter((e) => e !== f.schluessel), spalten: k.spalten.filter((e) => e !== f.schluessel) })}>
                                                    Entfernen
                                                </DropdownMenuItem>
                                            )}
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                );
                            })}
                        </div>
                    </div>
                ))}
            </div>

            <div className="grid gap-3 md:grid-cols-2">
                <Bereich titel={`Zeilen (höchstens ${MAX_ZEILENFELDER})`} leer={k.zeilen.length ? null : "Feld oben antippen"}>{reihe(k.zeilen, "zeilen")}</Bereich>
                <Bereich titel={`Spalten (höchstens ${MAX_SPALTENFELDER})`} leer={k.spalten.length ? null : "Feld oben antippen"}>{reihe(k.spalten, "spalten")}</Bereich>
                <Bereich titel="Werte" leer={null}>
                    {katalog.kennzahlen.map(({ schluessel }) => {
                        const an = k.kennzahlen.includes(schluessel);
                        return (
                            <Button
                                key={schluessel} size="sm" className="h-9" variant={an ? "default" : "outline"} aria-pressed={an}
                                onClick={() => {
                                    // Mindestens ein Wert bleibt
                                    if (an && k.kennzahlen.length === 1) return;
                                    aendern({ kennzahlen: an ? k.kennzahlen.filter((e) => e !== schluessel) : [...k.kennzahlen, schluessel] });
                                }}
                            >
                                {kennzahlTitel(schluessel)}
                            </Button>
                        );
                    })}
                </Bereich>
                <Bereich titel="Filter" leer={k.filter.length ? null : "Kein Filter"}>
                    {k.filter.map((f) => (
                        <Baustein
                            key={f.feld} titel={`${titel(f.feld)}: ${f.werte.join(", ")}`}
                            onClick={() => setFilterFeld(f.feld)} entfernen={() => filtere(f.feld, [])}
                        />
                    ))}
                </Bereich>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                <div className="flex flex-wrap items-center gap-2">
                    <Label htmlFor="analyse-saisons" className="text-muted-foreground">Saisons</Label>
                    <Select value={auswahl} onValueChange={saisonAuswahl}>
                        <SelectTrigger id="analyse-saisons" className="min-w-44 bg-background data-[size=default]:h-10"><SelectValue /></SelectTrigger>
                        <SelectContent>
                            {[...new Set([...LETZTE, ...(k.letzte_saisons ? [k.letzte_saisons] : [])])].sort((a, b) => a - b).map((n) => (
                                <SelectItem key={n} value={String(n)}>{n === 1 ? "Nur die neueste" : `Letzte ${n}`}</SelectItem>
                            ))}
                            <SelectItem value="0">Alle</SelectItem>
                            <SelectItem value="bestimmte">Bestimmte…</SelectItem>
                        </SelectContent>
                    </Select>
                    {k.saisons.length > 0 && [...saisons].sort((a, b) => b.ID - a.ID).map((s) => {
                        const an = k.saisons.includes(s.ID);
                        return (
                            <Button
                                key={s.ID} size="sm" className="h-9" variant={an ? "default" : "outline"} aria-pressed={an}
                                onClick={() => {
                                    // Mindestens eine Saison bleibt
                                    if (an && k.saisons.length === 1) return;
                                    aendern({ saisons: an ? k.saisons.filter((id) => id !== s.ID) : [...k.saisons, s.ID].sort((a, b) => a - b) });
                                }}
                            >
                                {s.Name}
                            </Button>
                        );
                    })}
                </div>
                <Label className="font-normal">
                    <Checkbox checked={k.stichtag} onCheckedChange={(wert) => aendern({ stichtag: wert === true })} />
                    Gleicher Stichtag
                </Label>
                <div className="flex items-center gap-2">
                    <Label htmlFor="analyse-datum" className="text-muted-foreground">Tag im Skiservice</Label>
                    <Select value={k.datum} onValueChange={(wert) => aendern({ datum: wert === "fertig" ? "fertig" : "annahme" })}>
                        <SelectTrigger id="analyse-datum" className="min-w-40 bg-background data-[size=default]:h-10"><SelectValue /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="annahme">Annahme</SelectItem>
                            <SelectItem value="fertig">Fertigstellung</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>

            {filterFeld && (
                <FilterDialog
                    key={filterFeld} feld={filterFeld} titel={titel(filterFeld)}
                    werte={k.filter.find((f) => f.feld === filterFeld)?.werte ?? []}
                    onUebernehmen={(werte) => filtere(filterFeld, werte)} onSchliessen={() => setFilterFeld(null)}
                />
            )}
        </div>
    );
}
