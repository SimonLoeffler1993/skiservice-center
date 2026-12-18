"use client";

import { useState, useTransition } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { CircleCheck, CircleX } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useBenutzer } from "@/context/benutzer-context";
import { Label } from "@/components/ui/label";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

type BezahltUmschaltenProps = {
    // Gespeicherter Status des Auftrags bzw. Verleihs (ohne Quittung mitzuzählen)
    bezahlt: boolean;
    hatQuittung: boolean;
    // "Auftrag" oder "Verleih", für die Texte im Dialog
    bezeichnung: string;
    // mitQuittung: Quittung und alle Positionen darauf ebenfalls ändern (nur beim Setzen auf bezahlt).
    // quittungEntfernen: nur diese Position von der Quittung nehmen (nur beim Zurücksetzen).
    // fremdkasse: in einer Fremdkasse bezahlt (nur beim Setzen auf bezahlt und ohne Quittung).
    // Gibt eine Fehlermeldung zurück oder null bei Erfolg
    onSetzen: (bezahlt: boolean, mitQuittung: boolean, quittungEntfernen: boolean, fremdkasse: boolean) => Promise<string | null>;
};

// Bezahlt-Status von Hand setzen, immer mit Rückfrage: ohne Quittung mit der Wahl "über Fremdkasse bezahlt"
export default function BezahltUmschalten({ bezahlt, hatQuittung, bezeichnung, onSetzen }: BezahltUmschaltenProps) {
    const queryClient = useQueryClient();
    const [offen, setOffen] = useState(false);
    // Je nach Richtung: "mit Quittung" (bezahlt) oder "aus Quittung entfernen" (nicht bezahlt)
    const [haken, setHaken] = useState(false);
    const [fremdkasse, setFremdkasse] = useState(false);
    const [fehler, setFehler] = useState<string | null>(null);
    const [isPending, startTransition] = useTransition();
    const ziel = !bezahlt;
    // "Aus Quittung entfernen" ist eine Geld-Korrektur
    const { darf } = useBenutzer();

    function setzen(hakenGesetzt: boolean) {
        startTransition(async () => {
            const ergebnis = await onSetzen(ziel, ziel && hakenGesetzt, !ziel && hakenGesetzt, ziel && !hatQuittung && fremdkasse);
            if (ergebnis) {
                setFehler(ergebnis);
                return;
            }
            setFehler(null);
            setOffen(false);
            if (hakenGesetzt) {
                // Die Quittung und andere Positionen darauf haben sich mit geändert
                queryClient.invalidateQueries({ queryKey: ["quittung"] });
                queryClient.invalidateQueries({ queryKey: ["quittungenListe"] });
                queryClient.invalidateQueries({ queryKey: ["kunde"] });
                queryClient.invalidateQueries({ queryKey: ["serviceAuftragDetails"] });
                queryClient.invalidateQueries({ queryKey: ["saisonverleihDetails"] });
                queryClient.invalidateQueries({ queryKey: ["skiserviceList"] });
                queryClient.invalidateQueries({ queryKey: ["saisonverleihList"] });
            }
        });
    }

    function klick() {
        // In beiden Richtungen vorausgewählt: ein nicht bezahlter Auftrag mit Quittung erscheint nicht in der Kasse
        setHaken(true);
        setFremdkasse(false);
        setFehler(null);
        setOffen(true);
    }

    return (
        <span className="inline-flex flex-col gap-1">
            <Button type="button" variant="outline" size="sm" onClick={klick} disabled={isPending}>
                {ziel ? <CircleCheck className="h-4 w-4" /> : <CircleX className="h-4 w-4" />}
                {ziel ? "Als bezahlt markieren" : "Als nicht bezahlt markieren"}
            </Button>
            {fehler && !offen && <span className="text-sm text-destructive">{fehler}</span>}

            <Dialog open={offen} onOpenChange={(wert) => { setOffen(wert); setFehler(null); }}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>{ziel ? "Als bezahlt markieren" : "Als nicht bezahlt markieren"}</DialogTitle>
                        <DialogDescription>
                            {ziel
                                ? `Der ${bezeichnung} wird mit dem heutigen Datum als bezahlt markiert.`
                                : `Der ${bezeichnung} wird als nicht bezahlt markiert, das Bezahldatum wird entfernt.`}
                            {!ziel && hatQuittung && (haken
                                ? ` Der ${bezeichnung} wird von der Quittung genommen und kann an der Kasse neu kassiert werden. War es die letzte Position, wird die Quittung storniert. Ein Beleg in Lexware muss von Hand angepasst werden.`
                                : ` Der ${bezeichnung} bleibt auf der Quittung und erscheint deshalb nicht wieder in der Kasse.`)}
                        </DialogDescription>
                    </DialogHeader>
                    {hatQuittung && (ziel || darf("quittungen.verwalten")) && (
                        <div className="flex items-start gap-2">
                            <Checkbox
                                id="bezahlt-mit-quittung"
                                checked={haken}
                                onCheckedChange={(wert) => setHaken(wert === true)}
                                disabled={isPending}
                            />
                            <Label htmlFor="bezahlt-mit-quittung" className="font-normal leading-snug">
                                {ziel ? "Quittung und alle Positionen darauf ebenfalls ändern" : "Aus Quittung entfernen"}
                            </Label>
                        </div>
                    )}
                    {ziel && !hatQuittung && (
                        <div className="flex items-start gap-2">
                            <Checkbox
                                id="bezahlt-fremdkasse"
                                checked={fremdkasse}
                                onCheckedChange={(wert) => setFremdkasse(wert === true)}
                                disabled={isPending}
                            />
                            <Label htmlFor="bezahlt-fremdkasse" className="font-normal leading-snug">
                                Über Fremdkasse bezahlt
                            </Label>
                        </div>
                    )}
                    {fehler && <p className="text-sm text-destructive">{fehler}</p>}
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button type="button" variant="outline" disabled={isPending}>Abbrechen</Button>
                        </DialogClose>
                        <Button
                            type="button"
                            variant={ziel ? "default" : "destructive"}
                            onClick={() => setzen(hatQuittung && haken)}
                            disabled={isPending}
                        >
                            {isPending ? "Speichern..." : ziel ? "Als bezahlt markieren" : "Als nicht bezahlt markieren"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </span>
    );
}
