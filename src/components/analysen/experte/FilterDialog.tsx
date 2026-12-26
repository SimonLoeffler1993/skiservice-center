"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { feldWerteOptions } from "@/hooks/useAnalysenOptions";
import type { Feld } from "@/types/analysentypes";

const MAX_SICHTBAR = 200;

// Werte eines Feldes ankreuzen. Beim Öffnen neu einhängen (key), damit die Auswahl zum Filter passt
export default function FilterDialog({ feld, titel, werte, onUebernehmen, onSchliessen }: {
    feld: Feld;
    titel: string;
    werte: string[];
    onUebernehmen: (werte: string[]) => void;
    onSchliessen: () => void;
}) {
    const { data, isPending, error } = useQuery(feldWerteOptions(feld));
    const [auswahl, setAuswahl] = useState(() => new Set(werte));
    const [suche, setSuche] = useState("");

    // Gewählte, die es nicht mehr gibt, bleiben sichtbar und abwählbar
    const alle = data ? [...data, ...werte.filter((w) => !data.includes(w))] : [];
    const treffer = alle.filter((w) => w.toLocaleLowerCase("de").includes(suche.trim().toLocaleLowerCase("de")));

    function umschalten(wert: string, an: boolean) {
        const neu = new Set(auswahl);
        if (an) neu.add(wert);
        else neu.delete(wert);
        setAuswahl(neu);
    }

    return (
        <Dialog open onOpenChange={(offen) => { if (!offen) onSchliessen(); }}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Filter: {titel}</DialogTitle>
                    <DialogDescription>Nur die angekreuzten Werte zählen. Ohne Auswahl wird nicht gefiltert.</DialogDescription>
                </DialogHeader>
                {alle.length > 10 && <Input placeholder="Suchen" value={suche} onChange={(e) => setSuche(e.target.value)} />}
                <div className="max-h-80 overflow-y-auto rounded-md border p-1">
                    {isPending ? <p className="p-3 text-sm text-muted-foreground">Lade Werte...</p>
                        : error ? <p className="p-3 text-sm text-destructive">{error.message}</p>
                            : treffer.length === 0 ? <p className="p-3 text-sm text-muted-foreground">Keine Treffer</p>
                                : treffer.slice(0, MAX_SICHTBAR).map((wert) => (
                                    <Label key={wert} className="min-h-10 rounded px-2 font-normal hover:bg-muted">
                                        <Checkbox checked={auswahl.has(wert)} onCheckedChange={(an) => umschalten(wert, an === true)} />
                                        {wert}
                                    </Label>
                                ))}
                    {treffer.length > MAX_SICHTBAR && <p className="p-2 text-xs text-muted-foreground">{treffer.length - MAX_SICHTBAR} weitere, bitte suchen.</p>}
                </div>
                <DialogFooter>
                    <Button type="button" variant="outline" disabled={auswahl.size === 0} onClick={() => setAuswahl(new Set())}>Auswahl leeren</Button>
                    <Button type="button" onClick={() => { onUebernehmen([...auswahl]); onSchliessen(); }}>Übernehmen</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
