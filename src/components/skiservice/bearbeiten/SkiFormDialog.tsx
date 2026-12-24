"use client";

import { useState, useTransition } from "react";
import { useForm, Controller } from "react-hook-form";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { skiservicesPreiseOptions } from "@/hooks/useSkiservicesPreiseOptions";
import { aendereSki, fuegeSkiHinzu, SkiDaten } from "@/lib/bearbeitenactions";
import { Ski } from "@/types/skiservicetypes";
import { useAuftragAktualisieren } from "./useAuftragAktualisieren";
import BindungsdatenFelder from "../bindung/BindungsdatenFelder";
import { BindungsdatenEingabe, zuBindungsdaten, zuEingabe } from "@/types/bindungsdatentypes";

type SkiFormDialogProps = {
    auftragId: number;
    // Ohne Ski wird ein neuer Ski hinzugefügt
    ski?: Ski;
    // Bezahlte Aufträge: nur Kommentar und Bindungsdaten änderbar
    bezahlt: boolean;
    // Für "Letzte Daten abfragen"
    kundeId: number;
};

type FormWerte = {
    service: string;
    // Gewählte Leistung, null = (noch) keine Zuordnung
    dienstleistung_id: number | null;
    preis: number;
    komentar: string;
    bindung_check: boolean;
    bindungsdaten: BindungsdatenEingabe;
};

export default function SkiFormDialog({ auftragId, ski, bezahlt, kundeId }: SkiFormDialogProps) {
    const [offen, setOffen] = useState(false);
    const [fehler, setFehler] = useState<string | null>(null);
    const [isPending, startTransition] = useTransition();
    const aktualisieren = useAuftragAktualisieren(auftragId);
    const queryClient = useQueryClient();
    const { data: preise } = useQuery(skiservicesPreiseOptions);

    // Archivierte Leistungen sind nicht mehr wählbar, außer der Ski hat sie schon
    const servicePreise = preise?.success
        ? preise.data.filter((p) => !p.Bindung && (!p.Archiviert || p.id === ski?.dienstleistung_id))
        : [];
    const bindungPreis = preise?.success ? preise.data.find((p) => p.Bindung)?.Preis ?? 0 : 0;

    const standardWerte: FormWerte = {
        service: ski?.service ?? "",
        dienstleistung_id: ski?.dienstleistung_id ?? null,
        preis: ski?.preis ?? 0,
        komentar: ski?.komentar ?? "",
        bindung_check: ski?.bindung_check ?? false,
        bindungsdaten: zuEingabe(ski?.bindungsdaten),
    };
    const { register, control, handleSubmit, reset, setValue, watch } = useForm<FormWerte>({ defaultValues: standardWerte });
    const service = watch("service");
    const dienstleistungId = watch("dienstleistung_id");
    const bindungCheck = watch("bindung_check");
    // Kein Service: Preis 0, Bindungscheck vorbelegt
    const nurBindung = !!servicePreise.find((p) => p.id === dienstleistungId)?.KeinService;

    function onSubmit(werte: FormWerte) {
        if (!werte.service || Number.isNaN(werte.preis) || werte.preis < 0) {
            setFehler("Bitte einen Service und einen gültigen Preis angeben.");
            return;
        }
        const bindung = werte.bindung_check ? zuBindungsdaten(werte.bindungsdaten) : { daten: null, fehler: null };
        if (bindung.fehler) {
            setFehler(bindung.fehler);
            return;
        }
        const bindungsdaten = {
            bindungsdaten: bindung.daten,
            vorlage_id: bindung.daten ? werte.bindungsdaten.vorlage_id ?? null : null,
        };
        const daten: SkiDaten = {
            service: werte.service,
            dienstleistung_id: werte.dienstleistung_id ?? undefined,
            preis: werte.preis,
            komentar: werte.komentar || null,
            bindung_check: werte.bindung_check,
            // Vorhandenen Bindungspreis behalten, sonst aktuellen Preis aus der Preisliste
            bindung_preis: werte.bindung_check ? (ski?.bindung_check ? ski.bindung_preis : bindungPreis) : 0,
        };
        startTransition(async () => {
            const antwort = ski
                ? await aendereSki(auftragId, ski.id, bezahlt ? { komentar: daten.komentar, ...bindungsdaten } : { ...daten, ...bindungsdaten })
                : await fuegeSkiHinzu(auftragId, { ...daten, ...bindungsdaten });
            if (!antwort.success) {
                setFehler(antwort.error);
                return;
            }
            aktualisieren(antwort.data);
            queryClient.invalidateQueries({ queryKey: ["skiserviceList"] });
            queryClient.invalidateQueries({ queryKey: ["bindungsdaten", kundeId] });
            setOffen(false);
        });
    }

    return (
        <Dialog
            open={offen}
            onOpenChange={(wert) => {
                setOffen(wert);
                setFehler(null);
                if (wert) reset(standardWerte);
            }}
        >
            <DialogTrigger asChild>
                {ski ? (
                    <Button type="button" variant="ghost" size="icon" title="Bearbeiten">
                        <Pencil className="h-4 w-4" />
                    </Button>
                ) : (
                    <Button type="button" variant="outline" size="sm" disabled={bezahlt} title={bezahlt ? "Auftrag ist bezahlt" : undefined}>
                        <Plus className="h-4 w-4" />
                        Ski hinzufügen
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle>{ski ? `Ski ${ski.name ?? ""} bearbeiten` : "Ski hinzufügen"}</DialogTitle>
                </DialogHeader>
                <form id={`ski-form-${ski?.id ?? "neu"}`} onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    {bezahlt && (
                        <p className="text-sm text-muted-foreground">Der Auftrag ist bezahlt, nur Kommentar und Bindungsdaten können geändert werden.</p>
                    )}
                    <div className="space-y-2">
                        <Label>Service</Label>
                        <Select
                            value={String(servicePreise.find((p) => p.id === dienstleistungId)?.id ?? "")}
                            onValueChange={(id) => {
                                const preis = servicePreise.find((p) => String(p.id) === id);
                                if (!preis) return;
                                setValue("dienstleistung_id", preis.id);
                                setValue("service", preis.Service);
                                setValue("preis", preis.KeinService ? 0 : preis.Preis);
                                if (preis.KeinService) setValue("bindung_check", true);
                            }}
                            disabled={bezahlt}
                        >
                            <SelectTrigger className="w-full">
                                {/* Service, der nicht (mehr) in der Preisliste steht, trotzdem anzeigen */}
                                <SelectValue placeholder={service || "Service auswählen..."} />
                            </SelectTrigger>
                            <SelectContent>
                                {servicePreise.map((p) => (
                                    <SelectItem key={p.id} value={String(p.id)}>{p.Service}{p.Archiviert ? " (archiviert)" : ""}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        {ski && dienstleistungId == null && (
                            <p className="text-xs text-muted-foreground">
                                Keine Leistung zugeordnet (z.B. für die Artikelnummer der Fremdkasse). Leistung auswählen, um sie zuzuordnen.
                            </p>
                        )}
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor={`ski-preis-${ski?.id ?? "neu"}`}>Preis (€)</Label>
                        <Input
                            id={`ski-preis-${ski?.id ?? "neu"}`}
                            type="number"
                            step="0.01"
                            min={0}
                            disabled={bezahlt}
                            readOnly={nurBindung}
                            {...register("preis", { valueAsNumber: true })}
                        />
                    </div>
                    <label className="flex items-center gap-2">
                        <Controller
                            control={control}
                            name="bindung_check"
                            render={({ field }) => (
                                <Checkbox checked={field.value} onCheckedChange={(wert) => field.onChange(wert === true)} disabled={bezahlt} />
                            )}
                        />
                        <span className="text-sm">Bindung prüfen / einstellen</span>
                    </label>
                    {nurBindung && bindungCheck && (
                        <p className="text-xs text-muted-foreground">Kein Service: der Ski bekommt nur den Bindungscheck und ist mit der Bindungsprüfung fertig.</p>
                    )}
                    {bindungCheck && (
                        <Controller
                            control={control}
                            name="bindungsdaten"
                            render={({ field }) => (
                                <BindungsdatenFelder
                                    idPrefix={`ski-${ski?.id ?? "neu"}`}
                                    wert={field.value}
                                    onChange={field.onChange}
                                    kundeId={kundeId}
                                />
                            )}
                        />
                    )}
                    <div className="space-y-2">
                        <Label htmlFor={`ski-kommentar-${ski?.id ?? "neu"}`}>Kommentar</Label>
                        <Textarea id={`ski-kommentar-${ski?.id ?? "neu"}`} rows={2} {...register("komentar")} />
                    </div>
                    {fehler && <p className="text-sm text-destructive">{fehler}</p>}
                </form>
                <DialogFooter>
                    <Button type="submit" form={`ski-form-${ski?.id ?? "neu"}`} disabled={isPending}>
                        {isPending ? "Speichern..." : "Speichern"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
