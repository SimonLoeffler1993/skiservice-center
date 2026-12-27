"use client";

import { FileDown, LoaderCircle } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { type Bericht, type BerichtAbschnitt, useBerichtAbschnitte } from "./bericht";

type Art = "xlsx" | "pdf";
const TYP: Record<Art, string> = { xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", pdf: "application/pdf" };

// Datei holen und speichern. Wirft mit einem Text für die Oberfläche
async function herunterladen(art: Art, url: string, init?: RequestInit) {
    const antwort = await fetch(url, init).catch(() => null);
    if (!antwort) throw new Error("Server nicht erreichbar. Bitte später erneut versuchen.");
    if (antwort.status === 401 || antwort.redirected) throw new Error("Die Anmeldung ist abgelaufen. Bitte neu anmelden.");
    if (antwort.status === 403) throw new Error("Für den Export fehlt das Recht.");
    if (!antwort.ok || !antwort.headers.get("content-type")?.startsWith(TYP[art])) {
        const daten = await antwort.json().catch(() => null);
        throw new Error(typeof daten?.detail === "string" ? daten.detail : "Die Datei konnte nicht erstellt werden.");
    }
    const name = /filename="([^"]+)"/.exec(antwort.headers.get("content-disposition") ?? "")?.[1] ?? `analyse.${art}`;
    const adresse = URL.createObjectURL(await antwort.blob());
    const link = document.createElement("a");
    link.href = adresse;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    // Erst später freigeben, manche Browser lesen die Datei verzögert
    setTimeout(() => URL.revokeObjectURL(adresse), 60_000);
}

export default function ExportKnoepfe({ excelUrl, excelText = "Excel", bericht, gesperrt = false }: {
    excelUrl: string;
    excelText?: string;
    // Kopf des PDFs, die Abschnitte melden sich über useBerichtAbschnitt
    bericht: (abschnitte: BerichtAbschnitt[]) => Bericht;
    // Solange noch die vorige Auswahl zu sehen ist
    gesperrt?: boolean;
}) {
    const [laeuft, setLaeuft] = useState<Art | null>(null);
    const [fehler, setFehler] = useState<string | null>(null);
    const abschnitte = useBerichtAbschnitte();

    async function exportieren(art: Art) {
        setLaeuft(art);
        setFehler(null);
        try {
            if (art === "xlsx") await herunterladen(art, excelUrl);
            else {
                await herunterladen(art, "/api/export/analysen/pdf", {
                    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(bericht(abschnitte())),
                });
            }
        } catch (error) {
            setFehler(error instanceof Error ? error.message : "Die Datei konnte nicht erstellt werden.");
        }
        setLaeuft(null);
    }

    return (
        <div className="flex flex-wrap items-center gap-2 sm:ml-auto" data-export>
            {(["xlsx", "pdf"] as const).map((art) => (
                <Button key={art} type="button" variant="outline" className="h-10" disabled={gesperrt || laeuft !== null} aria-busy={laeuft === art} onClick={() => exportieren(art)}>
                    {laeuft === art ? <LoaderCircle className="animate-spin" /> : <FileDown />}
                    {art === "xlsx" ? excelText : "PDF"}
                </Button>
            ))}
            {fehler && <p role="alert" className="basis-full text-sm text-destructive sm:text-right">{fehler}</p>}
        </div>
    );
}
