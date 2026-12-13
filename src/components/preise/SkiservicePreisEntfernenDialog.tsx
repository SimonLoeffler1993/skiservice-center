"use client";

import { useState, useTransition } from "react";
import { useQuery } from "@tanstack/react-query";
import { Archive, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { getSkiservicePreisVerwendung, loescheSkiservicePreis, setzeSkiservicePreisArchiviert } from "@/lib/skiservicepreiseactions";
import { SkiServicePreise } from "@/types/skiservicepreisetypes";

type SkiservicePreisEntfernenDialogProps = {
    service: SkiServicePreise;
    onGeaendert: () => void;
};

function anzahlSki(anzahl: number) {
    return `${anzahl} ${anzahl === 1 ? "Ski" : "Skis"}`;
}

/**
 * Entfernen eines Skiservice-Preises:
 * - unbenutzt: archivieren oder endgültig löschen
 * - mit Skis verknüpft: nur archivieren, sonst verlören die Skis ihre Leistung (z.B. die Artikelnummer der Fremdkasse)
 * - Bindungsservice: weder noch, erst einen anderen festlegen
 */
export default function SkiservicePreisEntfernenDialog({ service, onGeaendert }: SkiservicePreisEntfernenDialogProps) {
    const [offen, setOffen] = useState(false);
    const [fehler, setFehler] = useState<string | null>(null);
    const [isPending, startTransition] = useTransition();
    const bindung = !!service.Bindung;

    const { data, isFetching } = useQuery({
        queryKey: ["skiservicePreisVerwendung", service.id],
        queryFn: () => getSkiservicePreisVerwendung(service.id),
        enabled: offen && !bindung,
        staleTime: 0,
    });
    const verwendung = data?.success ? data.data : null;
    const anzahl = verwendung ? verwendung.Skis + verwendung.Bindungen : 0;
    const benutzt = anzahl > 0;

    function ausfuehren(aktion: "archivieren" | "loeschen") {
        startTransition(async () => {
            const antwort = aktion === "archivieren"
                ? await setzeSkiservicePreisArchiviert(service.id, true)
                : await loescheSkiservicePreis(service.id);
            if (!antwort.success) {
                setFehler(antwort.error);
                return;
            }
            setOffen(false);
            onGeaendert();
        });
    }

    return (
        <Dialog open={offen} onOpenChange={(wert) => { setOffen(wert); setFehler(null); }}>
            <DialogTrigger asChild>
                <Button type="button" variant="ghost" size="icon" className="text-destructive hover:text-destructive" title="Entfernen">
                    <Trash2 className="h-4 w-4" />
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>{service.Service} entfernen</DialogTitle>
                    <DialogDescription asChild>
                        <div className="space-y-2 text-sm text-muted-foreground">
                            {bindung && (
                                <p>Der Bindungsservice kann weder archiviert noch gelöscht werden. Erst im Tab Bindung einen anderen festlegen.</p>
                            )}
                            {!bindung && isFetching && !verwendung && <p>Prüfe, ob der Service mit Skis verknüpft ist...</p>}
                            {data && !data.success && <p className="text-destructive">{data.error}</p>}
                            {verwendung && !benutzt && (
                                <>
                                    <p>Der Service ist mit keinem Ski verknüpft. Du kannst ihn archivieren oder endgültig löschen.</p>
                                    <ul className="list-disc pl-5">
                                        <li><strong>Archivieren:</strong> verschwindet aus der Auswahl, bleibt gespeichert und lässt sich wiederherstellen.</li>
                                        <li><strong>Endgültig löschen:</strong> wird unwiderruflich entfernt.</li>
                                    </ul>
                                </>
                            )}
                            {verwendung && benutzt && (
                                <p>
                                    Der Service ist mit {anzahlSki(anzahl)} verknüpft
                                    {verwendung.Bindungen > 0 && ` (davon ${verwendung.Bindungen} als Bindungscheck)`} und kann deshalb nicht gelöscht werden.
                                    Er wird <strong>archiviert</strong>: Er verschwindet aus der Auswahl, die Aufträge behalten ihre Leistung samt Artikelnummer.
                                </p>
                            )}
                        </div>
                    </DialogDescription>
                </DialogHeader>

                {fehler && <p className="text-sm text-destructive">{fehler}</p>}

                <DialogFooter className="gap-2">
                    <DialogClose asChild>
                        <Button type="button" variant="outline" disabled={isPending}>Abbrechen</Button>
                    </DialogClose>
                    {verwendung && (
                        <Button type="button" onClick={() => ausfuehren("archivieren")} disabled={isPending}>
                            <Archive className="h-4 w-4" />
                            Archivieren
                        </Button>
                    )}
                    {verwendung && !benutzt && (
                        <Button type="button" variant="destructive" onClick={() => ausfuehren("loeschen")} disabled={isPending}>
                            <Trash2 className="h-4 w-4" />
                            Endgültig löschen
                        </Button>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
