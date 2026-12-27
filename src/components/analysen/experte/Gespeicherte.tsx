"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, FolderOpen, Save } from "lucide-react";
import { useState } from "react";

import EingabeDialog from "@/components/benutzer/EingabeDialog";
import BestaetigenDialog from "@/components/scanner/BestaetigenDialog";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { gespeicherteAnalysenOptions } from "@/hooks/useAnalysenOptions";
import { aendereAnalyse, loescheAnalyse, speichereAnalyse } from "@/lib/analysenactions";
import type { AnalyseKonfiguration, GespeicherteAnalyse } from "@/types/analysentypes";
import { VORLAGEN } from "./konfiguration";

// Vorlagen und gespeicherte Auswertungen öffnen, speichern, umbenennen und löschen. Gespeicherte sehen alle mit dem Recht
export default function Gespeicherte({ konfiguration, oeffnen }: {
    konfiguration: AnalyseKonfiguration;
    oeffnen: (konfiguration: AnalyseKonfiguration) => void;
}) {
    const queryClient = useQueryClient();
    const { data: gespeicherte, error } = useQuery(gespeicherteAnalysenOptions);
    const [offene, setOffene] = useState<GespeicherteAnalyse | null>(null);
    const [dialog, setDialog] = useState<"neu" | "umbenennen" | "ueberschreiben" | "loeschen" | null>(null);
    const schliessen = (offen: boolean) => { if (!offen) setDialog(null); };
    const neuLaden = () => queryClient.invalidateQueries({ queryKey: gespeicherteAnalysenOptions.queryKey });

    async function speichern(formular: FormData): Promise<string | null> {
        const name = String(formular.get("name") ?? "").trim();
        if (!name) return "Bitte einen Namen eingeben.";
        const antwort = dialog === "umbenennen" && offene
            ? await aendereAnalyse(offene.ID, { Name: name })
            : await speichereAnalyse(name, konfiguration);
        if (!antwort.success) return antwort.error;
        setOffene(antwort.data);
        await neuLaden();
        return null;
    }

    async function ueberschreiben(): Promise<string | null> {
        if (!offene) return null;
        const antwort = await aendereAnalyse(offene.ID, { Konfiguration: konfiguration });
        if (!antwort.success) return antwort.error;
        setOffene(antwort.data);
        await neuLaden();
        return null;
    }

    async function loeschen(): Promise<string | null> {
        if (!offene) return null;
        const antwort = await loescheAnalyse(offene.ID);
        if (!antwort.success) return antwort.error;
        setOffene(null);
        await neuLaden();
        return null;
    }

    return (
        <div className="flex flex-wrap items-center gap-2">
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="outline" className="h-10 max-w-full">
                        <FolderOpen /> <span className="truncate">{offene?.Name ?? "Auswertung öffnen"}</span> <ChevronDown />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="max-h-96 max-w-80 overflow-y-auto">
                    <DropdownMenuLabel>Gespeichert</DropdownMenuLabel>
                    {gespeicherte?.map((a) => (
                        <DropdownMenuItem key={a.ID} className="min-h-10" onSelect={() => { setOffene(a); oeffnen(a.Konfiguration); }}>{a.Name}</DropdownMenuItem>
                    ))}
                    {!gespeicherte?.length && (
                        <p className="px-2 py-1.5 text-sm text-muted-foreground">{error ? error.message : "Noch keine gespeichert"}</p>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuLabel>Vorlagen</DropdownMenuLabel>
                    {VORLAGEN.map((v) => (
                        <DropdownMenuItem key={v.name} className="min-h-10" onSelect={() => { setOffene(null); oeffnen(v.konfiguration); }}>{v.name}</DropdownMenuItem>
                    ))}
                </DropdownMenuContent>
            </DropdownMenu>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="outline" className="h-10"><Save /> Speichern <ChevronDown /></Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start">
                    <DropdownMenuItem className="min-h-10" onSelect={() => setDialog("neu")}>Als neue Auswertung speichern…</DropdownMenuItem>
                    <DropdownMenuItem className="min-h-10" disabled={!offene} onSelect={() => setDialog("ueberschreiben")}>Änderungen speichern…</DropdownMenuItem>
                    <DropdownMenuItem className="min-h-10" disabled={!offene} onSelect={() => setDialog("umbenennen")}>Umbenennen…</DropdownMenuItem>
                    <DropdownMenuItem className="min-h-10" variant="destructive" disabled={!offene} onSelect={() => setDialog("loeschen")}>Löschen…</DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>

            <EingabeDialog
                key={dialog === "umbenennen" ? `u${offene?.ID}` : "neu"}
                offen={dialog === "neu" || dialog === "umbenennen"} onOffenChange={schliessen}
                titel={dialog === "umbenennen" ? "Auswertung umbenennen" : "Auswertung speichern"}
                beschreibung="Gespeicherte Auswertungen sehen alle, die Analysen ansehen dürfen."
                aktionText="Speichern" onAbsenden={speichern}
            >
                <div className="space-y-1">
                    <Label htmlFor="analyse-name">Name</Label>
                    <Input id="analyse-name" name="name" maxLength={100} required defaultValue={dialog === "umbenennen" ? offene?.Name : ""} />
                </div>
            </EingabeDialog>
            <BestaetigenDialog offen={dialog === "ueberschreiben"} setOffen={schliessen} titel="Änderungen speichern" knopf="Speichern" onBestaetigen={ueberschreiben}>
                <p>„{offene?.Name}“ wird für alle durch die aktuelle Zusammenstellung ersetzt.</p>
            </BestaetigenDialog>
            <BestaetigenDialog offen={dialog === "loeschen"} setOffen={schliessen} titel="Auswertung löschen" knopf="Löschen" knopfVariante="destructive" onBestaetigen={loeschen}>
                <p>„{offene?.Name}“ wird für alle gelöscht. Aufträge und Verleihe bleiben unverändert.</p>
            </BestaetigenDialog>
        </div>
    );
}
