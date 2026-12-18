"use client";

import { Control, Controller, UseFormRegister, UseFormSetValue } from "react-hook-form";

import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldContent, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Einstellung, EinstellungenWerte } from "@/types/einstellungentypes";

// Passender Port beim Wechsel der Verschlüsselung
const STANDARD_PORTS: Record<string, number> = { ssl: 465, starttls: 587, keine: 25 };

const AUSWAHL_TEXTE: Record<string, string> = {
    ssl: "SSL / TLS",
    starttls: "STARTTLS",
    keine: "Keine (interner Relay)",
    fertig: "Nur Fertig-Meldung",
    preise: "Fertig-Meldung mit Preisauflistung",
    pdf: "Eigene Quittung als PDF hochladen",
    rechnung: "Rechnung direkt in Lexware anlegen",
    vorbereitung: "In Vorbereitung",
    vorbereitet: "Vorbereitet",
    schwarz: "Schwarz (Standard)",
    rotschwarz: "Rot/Schwarz (z.B. DK-22251)",
    unterwegs: "Unterwegs",
    service: "Wenn alle Ski fertig sind (Bindungen egal)",
    service_bindung: "Erst wenn alle Ski fertig und alle Bindungen geprüft sind",
    datum: "03.12.2026 (Standard)",
    datum_kurz: "03.12.",
    wt_datum_kurz: "Do. 03.12.",
    wt_datum: "Do. 03.12.2026",
    wochentag_datum_kurz: "Donnerstag, 03.12.",
    wochentag: "Donnerstag",
    qr: "QR-Code (Standard)",
    barcode: "Barcode (Code 128)",
};

type EinstellungFeldProps = {
    einstellung: Einstellung;
    control: Control<EinstellungenWerte>;
    register: UseFormRegister<EinstellungenWerte>;
    setValue: UseFormSetValue<EinstellungenWerte>;
    onGeheimnisLoeschen: (schluessel: string) => void;
}

export default function EinstellungFeld({ einstellung, control, register, setValue, onGeheimnisLoeschen }: EinstellungFeldProps) {
    const id = `einstellung-${einstellung.schluessel}`;

    if (einstellung.typ === "bool") {
        return (
            <Field orientation="horizontal">
                <Controller
                    control={control}
                    name={einstellung.schluessel}
                    render={({ field }) => (
                        <Checkbox
                            id={id}
                            checked={field.value === true}
                            onCheckedChange={(wert) => field.onChange(wert === true)}
                        />
                    )}
                />
                <FieldContent>
                    <FieldLabel htmlFor={id}>{einstellung.bezeichnung}</FieldLabel>
                    {einstellung.beschreibung && <FieldDescription>{einstellung.beschreibung}</FieldDescription>}
                </FieldContent>
            </Field>
        );
    }

    return (
        <Field>
            <FieldLabel htmlFor={id}>{einstellung.bezeichnung}</FieldLabel>

            {einstellung.typ === "auswahl" ? (
                <Controller
                    control={control}
                    name={einstellung.schluessel}
                    render={({ field }) => (
                        <Select
                            value={field.value?.toString() ?? ""}
                            onValueChange={(wert) => {
                                field.onChange(wert);
                                if (einstellung.schluessel === "SMTP_MODUS") {
                                    setValue("SMTP_PORT", STANDARD_PORTS[wert], { shouldDirty: true });
                                }
                            }}
                        >
                            <SelectTrigger id={id} className="w-full">
                                <SelectValue placeholder="Bitte wählen" />
                            </SelectTrigger>
                            <SelectContent>
                                {einstellung.optionen.map((option) => (
                                    <SelectItem key={option} value={option}>
                                        {AUSWAHL_TEXTE[option] ?? option}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    )}
                />
            ) : einstellung.typ === "passwort" ? (
                <div className="flex gap-2">
                    <Input
                        id={id}
                        type="password"
                        autoComplete="new-password"
                        placeholder={einstellung.gesetzt ? "•••••••• (gespeichert, leer lassen = unverändert)" : "nicht gesetzt"}
                        {...register(einstellung.schluessel)}
                    />
                    {einstellung.gesetzt && (
                        <Button type="button" variant="outline" onClick={() => onGeheimnisLoeschen(einstellung.schluessel)}>
                            Löschen
                        </Button>
                    )}
                </div>
            ) : (
                <Input
                    id={id}
                    type={einstellung.typ === "zahl" || einstellung.typ === "dezimal" ? "number" : "text"}
                    // Beträge mit Cent, z.B. 7,50
                    step={einstellung.typ === "dezimal" ? "0.01" : undefined}
                    min={einstellung.typ === "dezimal" ? 0 : undefined}
                    maxLength={einstellung.typ === "text" ? einstellung.max_laenge ?? undefined : undefined}
                    {...register(einstellung.schluessel)}
                />
            )}

            {einstellung.beschreibung && <FieldDescription>{einstellung.beschreibung}</FieldDescription>}
        </Field>
    );
}
