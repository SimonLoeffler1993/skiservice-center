import { Button } from "@/components/ui/button";
import { FELD } from "@/lib/feldlaengen";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Search } from "lucide-react";
import { useBelegungPruefung } from "@/hooks/useBelegungPruefung";
import BelegungHinweis from "./BelegungHinweis";
import { useActionState, startTransition, useEffect, useState } from "react";
import { getSkiNrCheck } from "@/lib/materialactions";
import { Ski } from "@/types/materialtypes";
import SaisonMaterialSkiAnzeige from "./SaisonMaterialSkiAnzeige";

interface SaisonMaterialSkiProps {
    value: string;
    onChange: (value: string) => void;
    onCheck?: (isValid: boolean) => void;
    // Belegter Ski wird bewusst übernommen
    onTrotzdem?: (trotzdem: boolean) => void;
    // Der gefundene Ski, z.B. für Modell und Länge in der Materialliste
    onGefunden?: (ski: Ski | undefined) => void;
    // Bisheriger Ski beim Bearbeiten, wird ohne erneute Prüfung angezeigt
    vorgabe?: Ski | null;
    error?: string;
}

export default function SaisonMaterialSki({ 
    value, 
    onChange, 
    onCheck,
    onTrotzdem,
    onGefunden,
    vorgabe,
    error 
}: SaisonMaterialSkiProps) {
    const [state, action, isPending] = useActionState(getSkiNrCheck, null);
    // Zusätzlich prüfen, ob der Ski schon verliehen ist (Tagesverleih im Zeitraum, sonst heute)
    const belegung = useBelegungPruefung("ski");
    const belegungsErgebnis = belegung.aktuellesErgebnis(value);
    const belegt = !!belegungsErgebnis && (belegungsErgebnis.belegungen.length > 0 || !!belegungsErgebnis.fehler);
    // "Trotzdem übernehmen" gilt nur für die Nummer, für die es bestätigt wurde
    const [trotzdemFuer, setTrotzdemFuer] = useState<string | null>(null);
    const trotzdem = belegt && !belegungsErgebnis?.fehler && trotzdemFuer === value;

    const handleSkiNrChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        onChange(e.target.value);
    };

    function handleSkiNrCheck() {
        startTransition(() => action(value));
        belegung.pruefen(value);
    }

    // Notify parent about check result
    useEffect(() => {
        if (state) {
            onCheck?.(state.success && (!belegt || trotzdem));
        }
    }, [state, belegt, trotzdem, onCheck]);

    useEffect(() => {
        onTrotzdem?.(trotzdem);
    }, [trotzdem, onTrotzdem]);

    useEffect(() => {
        onGefunden?.(state?.success ? state.data?.[0] : undefined);
    }, [state, onGefunden]);
    
    return (
        <div>
            <Label htmlFor="skiNr" className="block text-sm font-medium text-gray-700 mb-1">
                Ski Nr.
            </Label>
            <div className="flex gap-2">
                <Input 
                    type="text" 
                    id="skiNr" 
                    value={value} 
                    maxLength={FELD.skiNr}
                    onChange={handleSkiNrChange}
                    className={error ? 'border-red-500' : ''}
                />
                <Button 
                    type="button" 
                    onClick={handleSkiNrCheck}
                    disabled={isPending || !value.trim()}
                >
                    {isPending ? <Loader2 className="animate-spin" /> : <Search />}
                </Button>
            </div>
            {error && !isPending && (
                <p className="mt-1 text-sm text-red-600">{error}</p>
            )}
            {isPending && <p className="mt-1 text-sm text-gray-500">Prüfe Ski-Nummer...</p>}
            {state?.success ? (
                <SaisonMaterialSkiAnzeige ski={state.data![0]} />
            ) : (
                vorgabe && value === vorgabe.SkiNr && <SaisonMaterialSkiAnzeige ski={vorgabe} />
            )}
            {state?.error && !isPending && (
                <p className="mt-1 text-sm text-red-600">{state.error}</p>
            )}
            {belegung.aktiv && state?.success && (
                <BelegungHinweis
                    belegungen={belegungsErgebnis?.belegungen ?? null}
                    fehler={belegungsErgebnis?.fehler ?? null}
                    isPending={belegung.isPending}
                    tagesverleih={belegung.tagesverleih}
                    onTrotzdem={() => setTrotzdemFuer(value)}
                    uebernommen={trotzdem}
                />
            )}
        </div>
    );
}