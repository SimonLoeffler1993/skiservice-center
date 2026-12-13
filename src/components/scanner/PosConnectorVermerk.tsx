"use client";

import { useState, useTransition } from "react";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PosConnectorGeraet, PosRueckmeldung } from "@/types/posconnector";
import BestaetigenDialog from "./BestaetigenDialog";

const TEXTE: Record<PosRueckmeldung, string> = {
    keine: "Nichts vermerken",
    verlauf: "Nur im Verlauf vermerken",
    abgeholt: "Als abgeholt markieren",
    bezahlt_abgeholt: "Als bezahlt und abgeholt markieren",
};

// Was nach dem Eingeben in der Fremdkasse mit dem Auftrag bzw. Verleih passiert (auch im Leser einstellbar)
export default function PosConnectorVermerk({ geraet, onSetzen }: {
    geraet: PosConnectorGeraet;
    onSetzen: (wert: PosRueckmeldung) => Promise<string | null>;
}) {
    const [bezahltOffen, setBezahltOffen] = useState(false);
    const [fehler, setFehler] = useState<string | null>(null);
    const [isPending, startTransition] = useTransition();

    if (geraet.registrierung_id == null) {
        return <span className="text-xs text-muted-foreground">nach dem Registrieren einstellbar</span>;
    }

    function gewaehlt(wert: PosRueckmeldung) {
        setFehler(null);
        if (wert === "bezahlt_abgeholt") {
            setBezahltOffen(true);
            return;
        }
        startTransition(async () => setFehler(await onSetzen(wert)));
    }

    return (
        <div className="flex flex-col items-start gap-1">
            <Select value={geraet.rueckmeldung ?? ""} onValueChange={(wert) => gewaehlt(wert as PosRueckmeldung)} disabled={isPending}>
                <SelectTrigger size="sm" className="w-64" aria-label={`Nach dem Scannen mit ${geraet.name}`}>
                    <SelectValue placeholder="wie im Leser eingestellt" />
                </SelectTrigger>
                <SelectContent>
                    {Object.entries(TEXTE).map(([wert, text]) => <SelectItem key={wert} value={wert}>{text}</SelectItem>)}
                </SelectContent>
            </Select>
            {fehler && <p className="max-w-xs whitespace-normal text-xs text-destructive">{fehler}</p>}
            <BestaetigenDialog
                offen={bezahltOffen}
                setOffen={setBezahltOffen}
                titel="Als bezahlt und abgeholt markieren"
                knopf="Einstellen"
                onBestaetigen={() => onSetzen("bezahlt_abgeholt")}
            >
                <p>
                    Aufträge und Verleihe, die mit {geraet.name} gescannt werden, gelten danach als bezahlt, ohne Quittung in der Skiservice-App.
                </p>
                <p>Das gilt, sobald alles in die Fremdkasse eingegeben ist, auch wenn der Bon dort noch abgebrochen wird.</p>
            </BestaetigenDialog>
        </div>
    );
}
