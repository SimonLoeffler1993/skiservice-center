"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useForm, useWatch } from "react-hook-form";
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
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FELD } from "@/lib/feldlaengen";
import { AendereSkiservicePreis, AendereSkiservicePreisSchema, SkiServicePreise } from "@/types/skiservicepreisetypes";

type SkiservicePreisDialogProps = {
    trigger: ReactNode;
    service: SkiServicePreise;
    // Name einer anderen aktiven Leistung mit „Kein Service“, den Haken gibt es nur einmal
    keinServiceBei?: string;
    // Gibt eine Fehlermeldung zurück oder null bei Erfolg
    onSpeichern: (daten: AendereSkiservicePreis) => Promise<string | null>;
};

// Name, Preis und Artikelnummer der Fremdkasse eines vorhandenen Service ändern
export default function SkiservicePreisDialog({ trigger, service, keinServiceBei, onSpeichern }: SkiservicePreisDialogProps) {
    const [offen, setOffen] = useState(false);
    const [fehler, setFehler] = useState<string | null>(null);
    const [isPending, startTransition] = useTransition();
    const startwerte = { Service: service.Service, Preis: service.Preis, Artikelnummer: service.Artikelnummer ?? "", KeinService: service.KeinService };
    const { register, reset, handleSubmit, control, setValue, formState: { errors } } = useForm<AendereSkiservicePreis>({
        resolver: zodResolver(AendereSkiservicePreisSchema),
        defaultValues: startwerte,
    });
    const keinService = useWatch({ control, name: "KeinService" }) ?? false;
    // Eine andere Leistung hat den Haken: hier nur setzbar, wenn er schon gesetzt ist (zum Entfernen)
    const gesperrt = !!keinServiceBei && !keinService;

    function oeffnen(neu: boolean) {
        if (neu) {
            reset(startwerte);
            setFehler(null);
        }
        setOffen(neu);
    }

    function speichern(daten: AendereSkiservicePreis) {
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
                        <DialogTitle>{service.Service} bearbeiten</DialogTitle>
                        <DialogDescription>Gilt für neue Skis. Bestehende Aufträge behalten Name und Preis.</DialogDescription>
                    </DialogHeader>

                    <div className="space-y-1">
                        <Label htmlFor="sp-name">Service Name</Label>
                        <Input id="sp-name" {...register("Service")} maxLength={FELD.skiservicePreisService} autoFocus aria-invalid={!!errors.Service} />
                        {errors.Service && <p className="text-sm text-destructive">{errors.Service.message}</p>}
                    </div>
                    {/* Der Bindungsservice kann nicht „Kein Service“ sein, und es gibt ihn nur bei einer aktiven Leistung */}
                    {!service.Bindung && (
                        <div className="space-y-1 rounded-md border p-3">
                            <div className="flex items-center gap-2">
                                <Checkbox
                                    id="sp-kein-service"
                                    checked={keinService}
                                    disabled={gesperrt}
                                    onCheckedChange={(wert) => {
                                        const an = wert === true;
                                        setValue("KeinService", an, { shouldDirty: true });
                                        if (an) setValue("Preis", 0, { shouldValidate: true });
                                    }}
                                />
                                <Label htmlFor="sp-kein-service">Kein Service (nur Bindungscheck)</Label>
                            </div>
                            <p className="text-xs text-muted-foreground">
                                {gesperrt
                                    ? `Bereits bei „${keinServiceBei}“ gesetzt, dort erst entfernen.`
                                    : service.KeinService
                                        ? "Ohne Haken zählen die verknüpften Ski wieder als normaler Service."
                                        : "Für Ski, die nur einen Bindungscheck bekommen: Preis 0 €, zählt nicht in den Auswertungen, erscheint nicht auf Kasse und Quittung. Mit der Bindungsprüfung ist der Ski fertig."}
                            </p>
                        </div>
                    )}
                    <div className="space-y-1">
                        <Label htmlFor="sp-preis">Preis (€)</Label>
                        <Input id="sp-preis" type="number" min={0} step={1} {...register("Preis", { valueAsNumber: true })} readOnly={keinService} className="read-only:opacity-50" aria-invalid={!!errors.Preis} />
                        {errors.Preis && <p className="text-sm text-destructive">{errors.Preis.message}</p>}
                    </div>
                    <div className="space-y-1">
                        <Label htmlFor="sp-artikelnummer">Artikelnummer Fremdkasse</Label>
                        <Input id="sp-artikelnummer" {...register("Artikelnummer")} maxLength={FELD.artikelnummer} placeholder="leer = keine Zuordnung" aria-invalid={!!errors.Artikelnummer} />
                        <p className="text-xs text-muted-foreground">
                            Gibt der POS-Connector in der Fremdkasse ein.{service.Bindung ? " Gilt für jeden beauftragten Bindungscheck." : ""}
                        </p>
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
