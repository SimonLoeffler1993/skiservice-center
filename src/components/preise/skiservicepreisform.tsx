"use client";
import { createSkiservicePreis } from "@/lib/skiservicepreiseactions";
import { CreateSkiservicePreis, CreateSkiservicePreisSchema } from "@/types/skiservicepreisetypes";
import { zodResolver } from "@hookform/resolvers/zod";
import { FELD } from "@/lib/feldlaengen";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { startTransition, useActionState, useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Checkbox } from "@/components/ui/checkbox";
import { skiservicesPreiseOptions } from "@/hooks/useSkiservicesPreiseOptions";

export default function SkiservicePreisForm() {
    const { register, reset, handleSubmit, control, setValue, formState: { errors } } = useForm<CreateSkiservicePreis>({
        resolver: zodResolver(CreateSkiservicePreisSchema),
        defaultValues: {
            Service: "",
            Preis: 0,
            Bindung: false,
            Artikelnummer: "",
            KeinService: false,
        }
    });
    const keinService = useWatch({ control, name: "KeinService" }) ?? false;
    // „Kein Service“ gibt es nur bei einer aktiven Leistung
    const { data: preise } = useQuery(skiservicesPreiseOptions);
    const keinServiceBei = preise?.success ? preise.data.find((s) => s.KeinService && !s.Archiviert)?.Service : undefined;
    const [state, action, isPending] = useActionState(createSkiservicePreis, null)
    const queryClient = useQueryClient();

    useEffect(() => {
        if (state?.success) {
            reset();
            queryClient.invalidateQueries({ queryKey: skiservicesPreiseOptions.queryKey });
        }
    }, [state, reset ,queryClient])

    function onSubmit(data: CreateSkiservicePreis) {
        startTransition(() => {
            action(data)
        })
    }

    return (
        <>
            <form className="grid gap-4" onSubmit={handleSubmit(onSubmit)}>
                <div className="grid gap-2">
                    <label htmlFor="serviceName" className="text-sm font-medium">
                        Service Name
                    </label>
                    <input
                        type="text"
                        id="serviceName"
                        {...register("Service")}
                        maxLength={FELD.skiservicePreisService}
                        className="rounded-lg border p-2 text-sm"
                        placeholder="Enter service name"
                    />
                    {errors.Service && <p className="text-sm text-red-600">{errors.Service.message}</p>}
                </div>

                <div className="grid gap-2">
                    <label htmlFor="price" className="text-sm font-medium">
                        Price (€)
                    </label>
                    <input
                        type="number"
                        id="price"
                        {...register("Preis", { valueAsNumber: true })}
                        readOnly={keinService}
                        className="rounded-lg border p-2 text-sm read-only:opacity-50"
                        placeholder="Enter price"
                    />
                    {errors.Preis && <p className="text-sm text-red-600">{errors.Preis.message}</p>}
                </div>

                <div className="grid gap-1">
                    <label className="flex items-center gap-2 text-sm font-medium">
                        <Checkbox
                            checked={keinService}
                            disabled={!!keinServiceBei}
                            onCheckedChange={(wert) => {
                                const an = wert === true;
                                setValue("KeinService", an);
                                if (an) setValue("Preis", 0, { shouldValidate: true });
                            }}
                        />
                        Kein Service (nur Bindungscheck)
                    </label>
                    <p className="text-xs text-muted-foreground">
                        {keinServiceBei
                            ? `Bereits bei „${keinServiceBei}“ gesetzt, es gibt ihn nur einmal.`
                            : "Für Ski, die nur einen Bindungscheck bekommen: Preis 0 €, zählt nicht in den Auswertungen."}
                    </p>
                </div>

                <div className="grid gap-2">
                    <label htmlFor="artikelnummer" className="text-sm font-medium">
                        Artikelnummer Fremdkasse (optional)
                    </label>
                    <input
                        type="text"
                        id="artikelnummer"
                        {...register("Artikelnummer")}
                        maxLength={FELD.artikelnummer}
                        className="rounded-lg border p-2 text-sm"
                        placeholder="leer = keine Zuordnung"
                    />
                    {errors.Artikelnummer && <p className="text-sm text-red-600">{errors.Artikelnummer.message}</p>}
                </div>

                <button
                    type="submit"
                    className="rounded-lg bg-blue-500 px-4 py-2 text-white hover:bg-blue-600"
                    disabled={isPending}
                >
                    Service Preis erstellen
                </button>
            </form>
            {state?.success === false && (
                <p className="text-sm text-red-600">{state.error}</p>
            )}
        </>
    )
}