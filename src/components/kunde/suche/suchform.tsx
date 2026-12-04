"use client";

import { FELD } from "@/lib/feldlaengen";
import { useActionState, startTransition, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { skiSuchKundeSchema, SkiSuchKunde, Kunde } from "@/types/skikundentypes";
import { kundeSuchen } from "@/lib/kundeactions";
import KundeSuchErgebnisseTabelle from "./KundeSuchErgebnisseTabelle";
import KundeForm from "@/components/kunde/KundeForm";
import KundeErfassenDialog from "@/components/kunde/KundeErfassenDialog";
import { useKundeStore } from "@/stores/useKundeStore";
import LetzteKunden, { LetzteKundenButton, useLetzteKunden } from "./LetzteKunden";

type KundeSuchFormProps = {
    onKundeSelected?: (kunde: Kunde) => void;
    // Nur melden: der Kunde wird weder in den Kunden-Store übernommen noch als Karte angezeigt (Kundenbereich)
    nurAuswahl?: boolean;
};

export default function KundeSuchForm({ onKundeSelected, nurAuswahl = false }: KundeSuchFormProps = {}) {
    const {
        register,
        handleSubmit,
        control,
        formState: { errors },
    } = useForm<SkiSuchKunde>({
        resolver: zodResolver(skiSuchKundeSchema),
    });

    const [state, action, isPending] = useActionState(kundeSuchen, null);
    const { setKunde } = useKundeStore();
    // Aktuelle Eingabe, zur Vorbelegung bei "Neuer Kunde" ohne vorherige Suche
    const eingabeVorname = useWatch({ control, name: "Vorname" }) ?? "";
    const eingabeNachname = useWatch({ control, name: "Nachname" }) ?? "";
    const [ausgewaehlterKunde, setAusgewaehlterKunde] = useState<Kunde | null>(null);
    // Letzte Suche, zur Vorbelegung beim Neuanlegen
    const [suche, setSuche] = useState<SkiSuchKunde>({ Vorname: "", Nachname: "" });
    // Zuletzt angelegte Kunden (z.B. vom Kundenterminal), nicht gleichzeitig mit den Suchergebnissen
    const letzteKunden = useLetzteKunden();
    const [letzteOffen, setLetzteOffen] = useState(false);

    // Ergebnis direkt aus der Server Action (dort bereits mit kundenArraySchema geprüft)
    const suchErgebnis = state?.success ? state.data : null;
    const suchFehler = state && !state.success ? ("error" in state && typeof state.error === "string" ? state.error : "Fehler beim Suchen") : null;

    function onSubmit(data: SkiSuchKunde) {
        setLetzteOffen(false);
        setSuche(data);
        startTransition(() => action(data));
    }

    function onKundeAuswaehlen(kunde: Kunde) {
        if (!nurAuswahl) {
            setLetzteOffen(false);
            setKunde(kunde);
            setAusgewaehlterKunde(kunde);
        }
        onKundeSelected?.(kunde);
    }

    return (
        <div>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-2">
                {/* Handy untereinander, ab Tablet nebeneinander mit dem Button unten bündig */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1fr_auto_auto_auto] sm:items-end">
                    <div className="space-y-1.5">
                        <Label htmlFor="vorname">Vorname</Label>
                        <Input id="vorname" className="h-10" autoComplete="off" maxLength={FELD.kundeName} {...register("Vorname")} />
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="nachname">Nachname</Label>
                        <Input id="nachname" className="h-10" autoComplete="off" autoFocus maxLength={FELD.kundeName} {...register("Nachname")} />
                    </div>
                    <Button type="submit" className="h-10 w-full sm:w-auto" disabled={isPending}>
                        {isPending ? "Suche…" : "Suchen"}
                    </Button>
                    {/* Direkt anlegen, ohne vorher zu suchen */}
                    <KundeErfassenDialog
                        vorname={eingabeVorname.trim()}
                        nachname={eingabeNachname.trim()}
                        onGespeichert={onKundeAuswaehlen}
                        beschriftung="Neuer Kunde"
                        buttonClassName="h-10"
                    />
                    <LetzteKundenButton
                        isPending={letzteKunden.isPending}
                        onClick={() => {
                            setLetzteOffen(true);
                            letzteKunden.laden();
                        }}
                    />
                </div>
                {errors.Vorname && <p className="text-sm text-destructive">{errors.Vorname.message}</p>}
                {suchFehler && <p className="text-sm text-destructive">{suchFehler}</p>}
            </form>
            {/* Ergebnisse erst nach einer Suche */}
            <LetzteKunden offen={letzteOffen} setOffen={setLetzteOffen} onKundeAuswaehlen={onKundeAuswaehlen} {...letzteKunden} />
            {!letzteOffen && !isPending && state?.success && <KundeSuchErgebnisseTabelle daten={suchErgebnis} suche={suche} onKundeAuswaehlen={onKundeAuswaehlen} />}
            {ausgewaehlterKunde && <KundeForm kunde={ausgewaehlterKunde} />}
        </div>
    );
}
