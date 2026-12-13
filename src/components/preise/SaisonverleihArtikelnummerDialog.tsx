"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FELD } from "@/lib/feldlaengen";
import { AendereSaisonverleihPreis, AendereSaisonverleihPreisSchema, SaisonverleihPreise } from "@/types/saisonverleihpreisetypes";

type SaisonverleihArtikelnummerDialogProps = {
    trigger: ReactNode;
    preis: SaisonverleihPreise;
    // Gibt eine Fehlermeldung zurück oder null bei Erfolg
    onSpeichern: (daten: AendereSaisonverleihPreis) => Promise<string | null>;
};

// Artikelnummer der Fremdkasse (POS-Connector) eines Saisonverleihpreises ändern
export default function SaisonverleihArtikelnummerDialog({ trigger, preis, onSpeichern }: SaisonverleihArtikelnummerDialogProps) {
    const [offen, setOffen] = useState(false);
    const [fehler, setFehler] = useState<string | null>(null);
    const [isPending, startTransition] = useTransition();
    const { register, reset, handleSubmit, formState: { errors } } = useForm<AendereSaisonverleihPreis>({
        resolver: zodResolver(AendereSaisonverleihPreisSchema),
        defaultValues: { Artikelnummer: preis.Artikelnummer ?? "" },
    });

    function oeffnen(neu: boolean) {
        if (neu) {
            reset({ Artikelnummer: preis.Artikelnummer ?? "" });
            setFehler(null);
        }
        setOffen(neu);
    }

    function speichern(daten: AendereSaisonverleihPreis) {
        startTransition(async () => {
            const ergebnis = await onSpeichern(daten);
            if (ergebnis) {
                setFehler(ergebnis);
                return;
            }
            setOffen(false);
        });
    }

    return (
        <Dialog open={offen} onOpenChange={oeffnen}>
            <DialogTrigger asChild>{trigger}</DialogTrigger>
            <DialogContent>
                <form onSubmit={handleSubmit(speichern)} className="space-y-4">
                    <DialogHeader>
                        <DialogTitle>{preis.Bezeichnung}</DialogTitle>
                        <DialogDescription>
                            Artikelnummer, die der POS-Connector in der Fremdkasse eingibt. Bezeichnung und Preis bleiben unverändert.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-1">
                        <Label htmlFor="vp-artikelnummer">Artikelnummer Fremdkasse</Label>
                        <Input id="vp-artikelnummer" {...register("Artikelnummer")} maxLength={FELD.artikelnummer} autoFocus placeholder="leer = keine Zuordnung" aria-invalid={!!errors.Artikelnummer} />
                        {errors.Artikelnummer && <p className="text-sm text-destructive">{errors.Artikelnummer.message}</p>}
                    </div>

                    {fehler && <p className="text-sm text-destructive">{fehler}</p>}

                    <DialogFooter>
                        <Button type="submit" disabled={isPending}>
                            {isPending ? "Wird gespeichert..." : "Speichern"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
