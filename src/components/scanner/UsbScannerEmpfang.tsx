"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Loader2, ScanBarcode, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
    DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { etikettAuswerten } from "@/components/skiservice/fertigstellen/etikettAuswerten";
import KameraVorschau from "@/components/skiservice/fertigstellen/KameraVorschau";
import { useUsbScanner } from "@/hooks/useUsbScanner";
import { materialNachNummer } from "@/lib/materialdetailactions";
import { useUsbScannerAn } from "./usbScannerAn";
import type { MaterialTreffer } from "@/types/materialdetailtypes";

type Hinweis =
    | { art: "suche"; code: string }
    | { art: "fehler"; text: string }
    | { art: "auswahl"; code: string; treffer: MaterialTreffer[] };

// So lange bleibt eine Fehlermeldung stehen
const FEHLER_MS = 6000;

function materialPfad(treffer: MaterialTreffer): string {
    return `/material/${treffer.art}/${treffer.id}`;
}

function kurz(code: string): string {
    return code.length > 40 ? `${code.slice(0, 40)}…` : code;
}

/**
 * Scannen auf Startseite, Übersichts- und Detailseiten: ein Etikett öffnet den Auftrag bzw. Verleih mit
 * hervorgehobenem Ski/Material, eine Ski- oder Schuh-Nr. das Material.
 * Der Knopf unten rechts öffnet ein Menü:
 * - USB-Scanner ein/aus (gemerkt nur in diesem Browser). Gescannt wird außerhalb von Eingabefeldern,
 *   der Scanner muss dasselbe Tastaturlayout nutzen wie das Gerät. Solange ein Dialog offen ist
 *   (z.B. Ski bearbeiten), wird ein Scan verworfen, damit keine Eingaben verloren gehen.
 * - Mit der Kamera scannen (einmalig, Dialog mit KameraVorschau).
 */
export default function UsbScannerEmpfang() {
    const router = useRouter();
    const [an, setAn] = useUsbScannerAn();
    const [hinweis, setHinweis] = useState<Hinweis | null>(null);
    const [kameraOffen, setKameraOffen] = useState(false);
    // Nur das Ergebnis des letzten Scans zählt
    const scanNr = useRef(0);

    useEffect(() => {
        if (hinweis?.art !== "fehler") return;
        const zeit = setTimeout(() => setHinweis(null), FEHLER_MS);
        return () => clearTimeout(zeit);
    }, [hinweis]);

    // Gemeinsam für USB-Scanner und Kamera
    async function codeVerarbeiten(code: string, quelle: "usb" | "kamera") {
        const nr = ++scanNr.current;
        // Nicht aus einem offenen Dialog wegnavigieren (der eigene Kamera-Dialog pausiert den USB-Scanner selbst)
        if (quelle === "usb" && document.querySelector('[role="dialog"], [role="alertdialog"]')) {
            setHinweis({ art: "fehler", text: "Erst den offenen Dialog schließen, dann erneut scannen." });
            return;
        }
        const etikett = etikettAuswerten(code);
        if (etikett) {
            setHinweis(null);
            router.push(etikett.art === "service"
                ? `/skiservice/anzeigen/${etikett.id}${etikett.skiId ? `?ski=${etikett.skiId}` : ""}`
                : `/saisonverleih/anzeigen/${etikett.id}${etikett.materialId ? `?material=${etikett.materialId}` : ""}`);
            return;
        }

        setHinweis({ art: "suche", code });
        const antwort = await materialNachNummer(code);
        if (nr !== scanNr.current) return;
        if (!antwort.success) {
            setHinweis({ art: "fehler", text: antwort.error });
        } else if (antwort.data.length === 1) {
            setHinweis(null);
            router.push(materialPfad(antwort.data[0]));
        } else if (antwort.data.length > 1) {
            setHinweis({ art: "auswahl", code, treffer: antwort.data });
        } else {
            setHinweis({
                art: "fehler",
                text: `Kein Auftrag, Verleih oder Material zu „${kurz(code)}“ gefunden.`
                    + (quelle === "usb" ? " Stimmt das Tastaturlayout des Scanners?" : ""),
            });
        }
    }

    // Während die Kamera offen ist, ruht der USB-Scanner
    useUsbScanner((code) => codeVerarbeiten(code, "usb"), an && !kameraOffen);

    return (
        <div className="fixed right-4 bottom-4 z-50 flex flex-col items-end gap-2">
            {hinweis && (
                <div role="status" className="w-[min(24rem,calc(100vw-2rem))] rounded-xl border bg-background p-3 shadow-lg">
                    <div className="flex items-start gap-2">
                        {hinweis.art === "suche"
                            ? <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin" />
                            : <ScanBarcode className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />}
                        <div className="min-w-0 flex-1 space-y-2 text-sm">
                            {hinweis.art === "suche" && <p>„{kurz(hinweis.code)}“ wird gesucht…</p>}
                            {hinweis.art === "fehler" && <p className="text-red-700">{hinweis.text}</p>}
                            {hinweis.art === "auswahl" && (
                                <>
                                    <p>Die Nummer „{kurz(hinweis.code)}“ gibt es mehrfach:</p>
                                    <div className="flex flex-col gap-1">
                                        {hinweis.treffer.map((treffer) => (
                                            <Button
                                                key={`${treffer.art}-${treffer.id}`}
                                                variant="outline"
                                                size="sm"
                                                className="h-auto justify-start py-1.5 text-left whitespace-normal"
                                                onClick={() => {
                                                    setHinweis(null);
                                                    router.push(materialPfad(treffer));
                                                }}
                                            >
                                                {treffer.art === "ski" ? "Ski" : "Schuh"} {treffer.nummer}: {treffer.bezeichnung}
                                                {treffer.ausgemustert && " (ausgemustert)"}
                                            </Button>
                                        ))}
                                    </div>
                                </>
                            )}
                        </div>
                        <Button variant="ghost" size="icon" className="h-6 w-6 shrink-0" aria-label="Schließen" onClick={() => setHinweis(null)}>
                            <X className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
            )}

            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button
                        type="button"
                        variant={an ? "default" : "outline"}
                        size="icon"
                        aria-label={an ? "Scanner (USB-Scanner an)" : "Scanner"}
                        className={cn(
                            "relative h-10 w-10 rounded-full shadow-md",
                            an ? "bg-emerald-600 text-white hover:bg-emerald-700" : "bg-background/80 text-muted-foreground backdrop-blur",
                        )}
                    >
                        <ScanBarcode className="h-5 w-5" />
                        {an && <span className="absolute -top-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-background bg-emerald-400" />}
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                    side="top"
                    align="end"
                    className="w-64"
                    // Fokus nicht zurück auf den Knopf, sonst öffnet das Enter eines USB-Scans das Menü wieder
                    onCloseAutoFocus={(e) => e.preventDefault()}
                >
                    <DropdownMenuCheckboxItem
                        checked={an}
                        onCheckedChange={(neu) => {
                            setAn(neu);
                            setHinweis(null);
                        }}
                    >
                        <div className="flex flex-col">
                            <span className="flex items-center gap-2"><ScanBarcode className="h-4 w-4" /> USB-Scanner</span>
                            <span className="text-xs text-muted-foreground">
                                {an ? "Bereit: Etikett oder Material-Nr. scannen" : "Aus, nur in diesem Browser gemerkt"}
                            </span>
                        </div>
                    </DropdownMenuCheckboxItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onSelect={() => setKameraOffen(true)}>
                        <Camera className="h-4 w-4" /> Mit der Kamera scannen
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>

            <Dialog open={kameraOffen} onOpenChange={setKameraOffen}>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Etikett scannen</DialogTitle>
                        <DialogDescription>
                            QR-Code oder Barcode eines Etiketts bzw. eine Ski- oder Schuh-Nr. vor die Kamera halten.
                        </DialogDescription>
                    </DialogHeader>
                    {/* Nur eingehängt, solange der Dialog offen ist: danach ist die Kamera aus */}
                    {kameraOffen && (
                        <KameraVorschau
                            onTreffer={(text) => {
                                setKameraOffen(false);
                                codeVerarbeiten(text, "kamera");
                            }}
                        />
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}
