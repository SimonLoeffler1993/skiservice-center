"use client";

import { useState, useTransition } from "react";
import { ArchiveRestore, Pencil } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { skiservicesPreiseOptions } from "@/hooks/useSkiservicesPreiseOptions";
import { aendereSkiservicePreis, setzeSkiservicePreisArchiviert } from "@/lib/skiservicepreiseactions";
import { ApiAntwort } from "@/types/actiontypes";
import SkiservicePreisDialog from "./SkiservicePreisDialog";
import SkiservicePreisEntfernenDialog from "./SkiservicePreisEntfernenDialog";

export default function SkiservicePreiseListe() {
    const { data, isLoading, error } = useQuery(skiservicesPreiseOptions);
    const queryClient = useQueryClient();
    const [archivZeigen, setArchivZeigen] = useState(false);
    const [archivFehler, setArchivFehler] = useState<string | null>(null);
    const [isPending, startTransition] = useTransition();

    if (isLoading) return <p>Service Preise werden geladen...</p>

    if (error) return <p className="text-red-500">Fehler beim Laden der Service Preise: {error.message}</p>

    if (!data?.success) return <p>Service Preise konnten nicht geladen werden</p>

    // Speichern und danach die Liste neu laden
    async function speichern(aktion: () => Promise<ApiAntwort<unknown>>): Promise<string | null> {
        const antwort = await aktion();
        if (!antwort.success) return antwort.error;
        queryClient.invalidateQueries(skiservicesPreiseOptions);
        return null;
    }

    function neuLaden() {
        queryClient.invalidateQueries(skiservicesPreiseOptions);
    }

    function wiederherstellen(id: number) {
        setArchivFehler(null);
        startTransition(async () => {
            const antwort = await setzeSkiservicePreisArchiviert(id, false);
            if (!antwort.success) return setArchivFehler(antwort.error);
            neuLaden();
        });
    }

    const aktiv = data.data.filter((service) => !service.Archiviert);
    const archiviert = data.data.filter((service) => service.Archiviert);
    // „Kein Service“ gibt es nur bei einer aktiven Leistung
    const keinServiceBei = (id: number) => aktiv.find((service) => service.KeinService && service.id !== id)?.Service;

    return (
        <div className="grid gap-4">
            <div className="flex items-center justify-between">
                <h2 className="text-lg font-medium">Skiservice Preise</h2>
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {aktiv.map((service) => (
                    <div key={service.id} className="flex items-start justify-between gap-2 rounded-lg border p-4">
                        <div>
                            <h3 className="text-md font-semibold">{service.Service}</h3>
                            <p className="text-sm text-muted-foreground">€{service.Preis}</p>
                            {service.KeinService && (
                                <p className="text-sm text-muted-foreground">Kein Service (nur Bindungscheck)</p>
                            )}
                            {service.Bindung && (
                                <p className="text-sm text-muted-foreground">Bindungsservice</p>
                            )}
                            {service.Artikelnummer && (
                                <p className="text-sm text-muted-foreground">Art.-Nr. Fremdkasse: {service.Artikelnummer}</p>
                            )}
                        </div>
                        <span className="inline-flex shrink-0 gap-1">
                            <SkiservicePreisDialog
                                service={service}
                                keinServiceBei={keinServiceBei(service.id)}
                                trigger={<Button type="button" variant="ghost" size="icon" title="Bearbeiten"><Pencil className="h-4 w-4" /></Button>}
                                onSpeichern={(daten) => speichern(() => aendereSkiservicePreis(service.id, daten))}
                            />
                            <SkiservicePreisEntfernenDialog service={service} onGeaendert={neuLaden} />
                        </span>
                    </div>
                ))}
            </div>
            {archiviert.length > 0 && (
                <div className="grid gap-2">
                    <Button type="button" variant="ghost" size="sm" className="justify-self-start" onClick={() => setArchivZeigen((wert) => !wert)}>
                        {archivZeigen ? "Archivierte ausblenden" : `Archivierte anzeigen (${archiviert.length})`}
                    </Button>
                    {archivFehler && <p className="text-sm text-destructive">{archivFehler}</p>}
                    {archivZeigen && (
                        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                            {archiviert.map((service) => (
                                <div key={service.id} className="flex items-start justify-between gap-2 rounded-lg border border-dashed p-4 text-muted-foreground">
                                    <div>
                                        <h3 className="text-md font-semibold">{service.Service}</h3>
                                        <p className="text-sm">€{service.Preis} · archiviert</p>
                                        {service.Artikelnummer && (
                                            <p className="text-sm">Art.-Nr. Fremdkasse: {service.Artikelnummer}</p>
                                        )}
                                    </div>
                                    <Button type="button" variant="ghost" size="icon" title="Wiederherstellen" disabled={isPending} onClick={() => wiederherstellen(service.id)}>
                                        <ArchiveRestore className="h-4 w-4" />
                                    </Button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}
