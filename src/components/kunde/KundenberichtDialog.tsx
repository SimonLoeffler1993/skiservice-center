"use client";

import { FileDown } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

type Umfang = "alle" | "zeitraum";
type Format = "pdf" | "xlsx";

// Bericht aller Skiservice-Aufträge eines Kunden mit Leistungen und Anzahl je Service herunterladen
export default function KundenberichtDialog({ kundeID }: { kundeID: number }) {
    const [offen, setOffen] = useState(false);
    const [umfang, setUmfang] = useState<Umfang>("alle");
    const [format, setFormat] = useState<Format>("pdf");
    const [von, setVon] = useState("");
    const [bis, setBis] = useState("");

    const zeitraum = umfang === "zeitraum";
    const fehler = !zeitraum
        ? null
        : !von && !bis
            ? "Bitte mindestens ein Datum wählen."
            : von && bis && von > bis
                ? "Das Von-Datum liegt nach dem Bis-Datum."
                : null;

    const abfrage = new URLSearchParams({ format });
    if (zeitraum && von) abfrage.set("von", von);
    if (zeitraum && bis) abfrage.set("bis", bis);
    const href = `/api/export/kunde/${kundeID}?${abfrage}`;

    return (
        <Dialog open={offen} onOpenChange={setOffen}>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                    <FileDown /> Bericht exportieren
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Bericht exportieren</DialogTitle>
                    <DialogDescription>
                        Alle Skiservice-Aufträge mit ihren Leistungen und eine Zusammenfassung mit der Anzahl je Service.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-5">
                    <div className="space-y-2">
                        <Label>Aufträge</Label>
                        <RadioGroup value={umfang} onValueChange={(wert) => setUmfang(wert as Umfang)}>
                            <Label className="font-normal">
                                <RadioGroupItem value="alle" /> Alle
                            </Label>
                            <Label className="font-normal">
                                <RadioGroupItem value="zeitraum" /> Zeitraum
                            </Label>
                        </RadioGroup>
                        {zeitraum && (
                            <div className="grid grid-cols-2 gap-3 pt-1">
                                <div className="space-y-1">
                                    <Label htmlFor="bericht-von">Von</Label>
                                    <Input id="bericht-von" type="date" value={von} onChange={(e) => setVon(e.target.value)} />
                                </div>
                                <div className="space-y-1">
                                    <Label htmlFor="bericht-bis">Bis</Label>
                                    <Input id="bericht-bis" type="date" value={bis} onChange={(e) => setBis(e.target.value)} />
                                </div>
                                <p className="col-span-2 text-xs text-muted-foreground">
                                    Erledigte Leistungen zählen nach ihrem Fertig-Datum, offene nach der Annahme des Auftrags.
                                </p>
                            </div>
                        )}
                    </div>

                    <div className="space-y-2">
                        <Label>Format</Label>
                        <RadioGroup value={format} onValueChange={(wert) => setFormat(wert as Format)}>
                            <Label className="font-normal">
                                <RadioGroupItem value="pdf" /> PDF
                            </Label>
                            <Label className="font-normal">
                                <RadioGroupItem value="xlsx" /> Excel
                            </Label>
                        </RadioGroup>
                    </div>

                    {fehler && <p className="text-sm text-destructive">{fehler}</p>}
                </div>

                <DialogFooter>
                    <DialogClose asChild>
                        <Button variant="outline">Abbrechen</Button>
                    </DialogClose>
                    {fehler ? (
                        <Button disabled>Herunterladen</Button>
                    ) : (
                        <Button asChild>
                            <a href={href} download onClick={() => setOffen(false)}>Herunterladen</a>
                        </Button>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
