"use client";

import { Pencil } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import LoeschenDialog from "@/components/bearbeiten/LoeschenDialog";
import { Button } from "@/components/ui/button";
import { skiservicesPreiseOptions } from "@/hooks/useSkiservicesPreiseOptions";
import { aendereSkiservicePreis, loescheSkiservicePreis } from "@/lib/skiservicepreiseactions";
import { ApiAntwort } from "@/types/actiontypes";
import SkiservicePreisDialog from "./SkiservicePreisDialog";

export default function SkiservicePreiseListe() {
    const { data, isLoading, error } = useQuery(skiservicesPreiseOptions);
    const queryClient = useQueryClient();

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

    return (
        <div className="grid gap-4">
            <div className="flex items-center justify-between">
                <h2 className="text-lg font-medium">Skiservice Preise</h2>
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {data.data.map((service) => (
                    <div key={service.id} className="flex items-start justify-between gap-2 rounded-lg border p-4">
                        <div>
                            <h3 className="text-md font-semibold">{service.Service}</h3>
                            <p className="text-sm text-muted-foreground">€{service.Preis}</p>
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
                                trigger={<Button type="button" variant="ghost" size="icon" title="Bearbeiten"><Pencil className="h-4 w-4" /></Button>}
                                onSpeichern={(daten) => speichern(() => aendereSkiservicePreis(service.id, daten))}
                            />
                            <LoeschenDialog
                                titel={`${service.Service} löschen`}
                                beschreibung="Der Service wird gelöscht. Bestehende Aufträge behalten Name und Preis."
                                deaktiviert={!!service.Bindung}
                                deaktiviertGrund="Der Bindungsservice kann nicht gelöscht werden. Erst im Tab Bindung einen anderen festlegen."
                                onLoeschen={() => speichern(() => loescheSkiservicePreis(service.id))}
                            />
                        </span>
                    </div>
                ))}
            </div>
        </div>
    )
}
