"use client";

import { PanelLeftClose, PanelRightClose } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { SaisonsNamenListe } from "@/types/saison";
import { kopfId, type SeitenName } from "./einklappen";

export default function SaisonWahl({ seite, saisons, gewaehlt, onWahl, stand, onEinklappen }: {
    seite: SeitenName;
    saisons: SaisonsNamenListe;
    gewaehlt: number | undefined;
    onWahl: (id: number) => void;
    stand?: string;
    // Fehlt ohne Vorsaison, dann gibt es nichts einzuklappen
    onEinklappen?: () => void;
}) {
    const id = `vergleich-${seite}`;
    const Icon = seite === "links" ? PanelLeftClose : PanelRightClose;
    return (
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border bg-card p-4">
            <Label htmlFor={id} className="text-muted-foreground">Saison {seite}</Label>
            <Select value={gewaehlt === undefined ? "" : String(gewaehlt)} onValueChange={(wert) => onWahl(Number(wert))}>
                <SelectTrigger id={id} className="min-w-40 bg-background text-base font-semibold data-[size=default]:h-11"><SelectValue placeholder="wählen" /></SelectTrigger>
                <SelectContent>
                    {/* Nach Name, die IDs folgen nicht unbedingt der Zeit */}
                    {[...saisons].sort((a, b) => b.Name.localeCompare(a.Name, "de", { numeric: true })).map((s) => (
                        <SelectItem key={s.ID} value={String(s.ID)} className="min-h-10">{s.Name}{s.Verwendet === 1 && " (aktuell)"}</SelectItem>
                    ))}
                </SelectContent>
            </Select>
            {stand && <span className="text-sm text-muted-foreground">{stand}</span>}
            {onEinklappen && (
                <Button id={kopfId(seite)} type="button" variant="outline" className="ml-auto h-11" aria-expanded aria-label={`Saison ${seite} einklappen`} onClick={onEinklappen}>
                    <Icon className="h-4 w-4" />
                    Einklappen
                </Button>
            )}
        </div>
    );
}
