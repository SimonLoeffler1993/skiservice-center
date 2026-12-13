"use client";

import { Pencil } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { saisonverleihPreiseOptions } from "@/hooks/useSaisonverleihPreiseOptions";
import { aendereSaisonverleihPreis } from "@/lib/saisonverleihpreisaction";
import SaisonverleihArtikelnummerDialog from "./SaisonverleihArtikelnummerDialog";

export default function SaisonverleihPreiseliste() {
    const { data, isLoading, error } = useQuery(saisonverleihPreiseOptions);
    const queryClient = useQueryClient();

    if (isLoading) return <p>Preise werden geladen...</p>

    if (error) return <p className="text-red-500">Fehler beim Laden der Preise: {error.message}</p>

    if (!data?.success) return <p>Preise konnten nicht geladen werden</p>

    return (
        <div>
            <div className="flex items-center justify-between">
                <h2 className="text-lg font-medium">Saisonverleih Preise</h2>
            </div>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {data.data.preise.map((preis) => (
                    <div key={preis.ID} className="flex items-start justify-between gap-2 rounded-lg border p-4">
                        <div>
                            <h3 className="text-md font-semibold">{preis.Bezeichnung}</h3>
                            <p className="text-sm text-muted-foreground">€{preis.Preis}</p>
                            {preis.Artikelnummer && (
                                <p className="text-sm text-muted-foreground">Art.-Nr. Fremdkasse: {preis.Artikelnummer}</p>
                            )}
                        </div>
                        <SaisonverleihArtikelnummerDialog
                            preis={preis}
                            trigger={<Button type="button" variant="ghost" size="icon" title="Artikelnummer bearbeiten"><Pencil className="h-4 w-4" /></Button>}
                            onSpeichern={async (daten) => {
                                const antwort = await aendereSaisonverleihPreis(preis.ID, daten);
                                if (!antwort.success) return antwort.error;
                                queryClient.invalidateQueries(saisonverleihPreiseOptions);
                                return null;
                            }}
                        />
                    </div>
                ))}
            </div>
        </div>
    )
}
