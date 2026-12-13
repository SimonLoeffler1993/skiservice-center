"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Check } from "lucide-react";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PosConnectorGeraet, PosRueckmeldung } from "@/types/posconnector";
import BestaetigenDialog from "./BestaetigenDialog";

export const RUECKMELDUNG_TEXTE: Record<PosRueckmeldung, string> = {
    keine: "Nichts vermerken",
    verlauf: "Nur im Verlauf vermerken",
    abgeholt: "Als abgeholt markieren",
    bezahlt_abgeholt: "Als bezahlt und abgeholt markieren",
};

// So lange steht "Gespeichert" unter der Auswahl
const ANZEIGE_MS = 4000;

// Was nach dem Eingeben in der Fremdkasse mit dem Auftrag bzw. Verleih passiert (auch im Leser einstellbar)
export default function PosConnectorVermerk({ geraet, onSetzen }: {
    geraet: PosConnectorGeraet;
    onSetzen: (wert: PosRueckmeldung) => Promise<string | null>;
}) {
    const [bezahltOffen, setBezahltOffen] = useState(false);
    const [fehler, setFehler] = useState<string | null>(null);
    const [gespeichert, setGespeichert] = useState(false);
    const [isPending, startTransition] = useTransition();
    const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

    useEffect(() => () => clearTimeout(timer.current), []);

    if (geraet.registrierung_id == null) {
        return <span className="text-xs text-muted-foreground">nach dem Registrieren einstellbar</span>;
    }

    // Meldet den Erfolg erst, wenn die API die Änderung bestätigt hat
    async function speichern(wert: PosRueckmeldung): Promise<string | null> {
        const ergebnis = await onSetzen(wert);
        if (!ergebnis) {
            clearTimeout(timer.current);
            setGespeichert(true);
            timer.current = setTimeout(() => setGespeichert(false), ANZEIGE_MS);
        }
        return ergebnis;
    }

    function gewaehlt(wert: PosRueckmeldung) {
        setFehler(null);
        clearTimeout(timer.current);
        setGespeichert(false);
        if (wert === "bezahlt_abgeholt") {
            setBezahltOffen(true);
            return;
        }
        startTransition(async () => setFehler(await speichern(wert)));
    }

    return (
        <div className="flex flex-col items-start gap-1">
            <Select value={geraet.rueckmeldung ?? ""} onValueChange={(wert) => gewaehlt(wert as PosRueckmeldung)} disabled={isPending}>
                <SelectTrigger size="sm" className="w-64" aria-label={`Nach dem Scannen mit ${geraet.name}`}>
                    <SelectValue placeholder="wie im Leser eingestellt" />
                </SelectTrigger>
                <SelectContent>
                    {Object.entries(RUECKMELDUNG_TEXTE).map(([wert, text]) => <SelectItem key={wert} value={wert}>{text}</SelectItem>)}
                </SelectContent>
            </Select>
            {/* Feste Höhe, damit die Tabelle beim Ein- und Ausblenden nicht springt */}
            <p role="status" className="flex min-h-4 items-center gap-1 text-xs text-muted-foreground">
                {isPending ? "Wird gespeichert…" : gespeichert && (
                    <span className="flex items-center gap-1 text-green-700"><Check className="h-3.5 w-3.5" />Gespeichert</span>
                )}
            </p>
            {fehler && <p className="max-w-xs whitespace-normal text-xs text-destructive">{fehler}</p>}
            <BestaetigenDialog
                offen={bezahltOffen}
                setOffen={setBezahltOffen}
                titel="Als bezahlt und abgeholt markieren"
                knopf="Einstellen"
                onBestaetigen={() => speichern("bezahlt_abgeholt")}
            >
                <p>
                    Aufträge und Verleihe, die mit {geraet.name} gescannt werden, gelten danach als bezahlt, ohne Quittung in der Skiservice-App.
                </p>
                <p>Das gilt, sobald alles in die Fremdkasse eingegeben ist, auch wenn der Bon dort noch abgebrochen wird.</p>
            </BestaetigenDialog>
        </div>
    );
}
