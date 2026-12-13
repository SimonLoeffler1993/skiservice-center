"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Ban, ChevronDown, ExternalLink, Link2, ShieldCheck, Unlink } from "lucide-react";

import { StatusBadge, vorWann } from "@/components/skiservice/fertigstellen/HardwareScannerStatus";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useBackendUrl } from "@/context/backend-context";
import {
    DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { neuestePosConnectorFirmwareOptions, posConnectorGeraeteOptions } from "@/hooks/usePosConnectorOptions";
import {
    aenderePosConnectorRegistrierung,
    entfernePosConnectorRegistrierung,
    loeschePosConnector,
    registrierePosConnector,
    setzePosConnectorOhneHandscanner,
    setzePosConnectorRueckmeldung,
    startePosConnectorUpdate,
} from "@/lib/posconnectoractions";
import { cn } from "@/lib/utils";
import { ApiAntwort } from "@/types/actiontypes";
import { PosConnectorGeraet } from "@/types/posconnector";
import BestaetigenDialog from "./BestaetigenDialog";
import GeraetLoeschen from "./GeraetLoeschen";
import PosConnectorVermerk from "./PosConnectorVermerk";
import ScannerUpdateDialog from "./ScannerUpdateDialog";
import { UpdateStand, updateStand, updateStandKlasse } from "./updateStand";

const UPDATE_TEXT =
    "Der Leser prüft bei seiner nächsten Meldung (spätestens nach 30 Sekunden) selbst, ob es eine neue Firmware gibt. " +
    "Er aktualisiert zuerst den Tipper an der Fremdkasse und danach sich selbst. Das dauert einige Minuten: " +
    "so lange blinkt er weiß und gibt nichts in die Kasse ein. Bitte nichts ausstecken.";

type Aktion = () => Promise<string | null>;

function Verbindung({ geraet }: { geraet: PosConnectorGeraet }) {
    if (!geraet.verbunden) {
        return <StatusBadge farbe="grau" text={geraet.zuletzt ? `getrennt, zuletzt ${vorWann(geraet.zuletzt)}` : "länger nicht gemeldet"} />;
    }
    if (!geraet.tipper) return <StatusBadge farbe="orange" text="Tipper nicht bereit" />;
    // Nur ein Hinweis: Registrieren und Aktualisieren geht auch ohne Handscanner
    if (!geraet.usb_scanner && geraet.ohne_handscanner) return <StatusBadge farbe="gruen" text="verbunden, ohne Handscanner" />;
    if (!geraet.usb_scanner) return <StatusBadge farbe="orange" text="verbunden, kein Handscanner" />;
    return <StatusBadge farbe="gruen" text="verbunden" />;
}

function FirmwareZeile({ titel, version, neueste }: { titel: string; version?: string | null; neueste: string | null | undefined }) {
    return (
        <div className="flex flex-wrap items-center gap-2">
            <span className="w-12 text-xs text-muted-foreground">{titel}</span>
            <span className="font-mono text-sm">{version || "unbekannt"}</span>
            {neueste && version && (
                version === neueste
                    ? <StatusBadge farbe="gruen" text="aktuell" />
                    : <StatusBadge farbe="orange" text="Update verfügbar" />
            )}
        </div>
    );
}

function updateGesperrtWeil(geraet: PosConnectorGeraet, stand: UpdateStand | null): string | undefined {
    if (!geraet.verbunden) return "Der POS-Connector ist nicht verbunden.";
    if (!geraet.update_faehig) return "Diese Firmware kann sich noch nicht selbst aktualisieren.";
    if (!geraet.tipper) return "Der Tipper ist nicht bereit: Leser und Tipper werden zusammen aktualisiert.";
    if (stand?.laeuft) return "Das Update läuft bereits.";
    return undefined;
}

function Angaben({ geraet }: { geraet: PosConnectorGeraet }) {
    return (
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-md border p-3 text-sm text-foreground">
            <dt className="text-muted-foreground">Name</dt><dd>{geraet.name}</dd>
            <dt className="text-muted-foreground">Chip-ID</dt><dd className="font-mono">{geraet.chip_id ?? "–"}</dd>
            <dt className="text-muted-foreground">IP-Adresse</dt><dd>{geraet.ip ?? "–"}</dd>
            <dt className="text-muted-foreground">Schlüssel</dt><dd>{geraet.schluessel ?? "ohne Schlüssel"}</dd>
        </dl>
    );
}

function Registrierung({ geraet, onRegistrieren, onAktiv, onOhneHandscanner, onEntfernen }: {
    geraet: PosConnectorGeraet;
    onRegistrieren: Aktion;
    onAktiv: (aktiv: boolean) => Promise<string | null>;
    onOhneHandscanner: (ohne: boolean) => Promise<string | null>;
    onEntfernen: Aktion;
}) {
    const [registrierenOffen, setRegistrierenOffen] = useState(false);
    const [entfernenOffen, setEntfernenOffen] = useState(false);
    const [fehler, setFehler] = useState<string | null>(null);
    const [isPending, startTransition] = useTransition();

    function aktivSetzen(aktiv: boolean) {
        startTransition(async () => setFehler(await onAktiv(aktiv)));
    }

    const registrierbar = geraet.registriert === "nein" || geraet.registriert === "abgelaufen";
    const grund = !geraet.verbunden
        ? "Der POS-Connector muss verbunden sein, damit er das Token bekommt."
        : !geraet.chip_id ? "Ältere Firmware: bitte zuerst den Leser aktualisieren (Web-Oberfläche oder Webflasher), danach registrieren." : undefined;

    return (
        <div className="flex flex-col items-start gap-1">
            <div className="flex items-center gap-1">
                {geraet.registriert === "ja" && <StatusBadge farbe="gruen" text="registriert" title={geraet.registriert_von ? `von ${geraet.registriert_von}` : undefined} />}
                {geraet.registriert === "uebertragung" && <StatusBadge farbe="orange" text="wird übertragen…" />}
                {geraet.registriert === "abgelaufen" && <StatusBadge farbe="rot" text="Übertragung abgelaufen" />}
                {geraet.registriert === "gesperrt" && <StatusBadge farbe="rot" text="gesperrt" />}
                {geraet.registriert === "nein" && <StatusBadge farbe="orange" text="nicht registriert" />}
                {geraet.registrierung_id != null && (
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button type="button" variant="ghost" size="sm" className="h-7 px-2" disabled={isPending} aria-label="Registrierung verwalten">
                                Verwalten<ChevronDown className="h-4 w-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="start">
                            {/* Ebenso im Leser einstellbar: der fehlende Scanner gilt dann nicht als Fehler */}
                            <DropdownMenuCheckboxItem
                                checked={geraet.ohne_handscanner ?? false}
                                onCheckedChange={(ohne) => startTransition(async () => setFehler(await onOhneHandscanner(ohne)))}
                            >
                                Ohne Handscanner betreiben
                            </DropdownMenuCheckboxItem>
                            <DropdownMenuSeparator />
                            {geraet.registriert === "gesperrt"
                                ? <DropdownMenuItem onSelect={() => aktivSetzen(true)}><ShieldCheck className="h-4 w-4" />Entsperren</DropdownMenuItem>
                                : <DropdownMenuItem onSelect={() => aktivSetzen(false)}><Ban className="h-4 w-4" />Sperren</DropdownMenuItem>}
                            <DropdownMenuItem variant="destructive" onSelect={() => setEntfernenOffen(true)}>
                                <Unlink className="h-4 w-4" />Registrierung aufheben
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                )}
            </div>
            {registrierbar && (
                <Button type="button" size="sm" onClick={() => setRegistrierenOffen(true)} disabled={grund !== undefined}>
                    <Link2 className="h-4 w-4" />
                    {geraet.registriert === "abgelaufen" ? "Erneut registrieren" : "Registrieren"}
                </Button>
            )}
            {registrierbar && grund && <p className="max-w-xs whitespace-normal text-xs text-muted-foreground">{grund}</p>}
            {fehler && <p className="max-w-xs whitespace-normal text-xs text-destructive">{fehler}</p>}

            <BestaetigenDialog
                offen={registrierenOffen}
                setOffen={setRegistrierenOffen}
                titel={`${geraet.name} registrieren`}
                knopf="Registrieren"
                onBestaetigen={onRegistrieren}
            >
                <p>
                    Erst danach löst der POS-Connector Skiservice- und Verleih-Etiketten auf und gibt sie in die Fremdkasse ein.
                    Je nach Einstellung setzt er Vorgänge dabei abgeholt oder bezahlt.
                </p>
                <Angaben geraet={geraet} />
                <p>
                    Bitte die Chip-ID mit der Web-Oberfläche des Lesers vergleichen. Er bekommt sein Token mit seiner nächsten
                    Meldung (spätestens nach 30 Sekunden), nur von derselben Adresse und höchstens 10 Minuten lang.
                </p>
                {geraet.usb_scanner === false && <p>Der Handscanner kann auch später angeschlossen werden.</p>}
            </BestaetigenDialog>
            <BestaetigenDialog
                offen={entfernenOffen}
                setOffen={setEntfernenOffen}
                titel={`Registrierung von ${geraet.name} aufheben`}
                knopf="Aufheben"
                knopfVariante="destructive"
                onBestaetigen={onEntfernen}
            >
                <p>
                    Der POS-Connector bekommt ab sofort keine Daten mehr, auch wenn er gerade nicht verbunden ist. Sein Token ist ungültig.
                    Zum erneuten Verwenden muss er wieder registriert werden. Nur vorübergehend? Dann lieber sperren.
                </p>
            </BestaetigenDialog>
        </div>
    );
}

// Webflasher der POS-Connectoren mit vorbelegter Server-Adresse. Sie steht hinter #, damit sie nicht an den
// Webserver des Webflashers geht; WLAN-Passwort und Geräteschlüssel nimmt der Webflasher bewusst nicht aus dem Link.
function posWebflasherUrl(basis: string, server: string): string {
    const parameter = new URLSearchParams();
    if (server.trim()) parameter.set("server", server.trim());
    return `${basis.trim().replace(/#.*$/, "")}#${parameter.toString()}`;
}

// POS-Connectoren (Leser + Tipper an einer Fremdkasse): Registrierung, Verbindung, Firmware und Update
export default function PosConnectorVerwaltung({ webflasherUrl }: { webflasherUrl: string }) {
    const queryClient = useQueryClient();
    const backendUrl = useBackendUrl();
    const { data: geraete, isLoading, error } = useQuery(posConnectorGeraeteOptions);
    const { data: neueste } = useQuery(neuestePosConnectorFirmwareOptions);

    async function ausfuehren(aufruf: Promise<ApiAntwort<unknown>>): Promise<string | null> {
        const antwort = await aufruf;
        if (!antwort.success) return antwort.error;
        await queryClient.invalidateQueries({ queryKey: posConnectorGeraeteOptions.queryKey });
        return null;
    }

    const wartend = geraete?.filter((g) => g.verbunden && g.registriert === "nein").length ?? 0;

    return (
        <Card>
            <CardHeader className="space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle>POS-Connectoren{geraete ? ` (${geraete.length})` : ""}</CardTitle>
                    <Button asChild variant="outline" size="sm">
                        <a href={posWebflasherUrl(webflasherUrl, backendUrl)} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="mr-1 h-4 w-4" />
                            Webflasher
                        </a>
                    </Button>
                </div>
                <CardDescription>
                    Geben Skiservice- und Verleih-Etiketten in eine Fremdkasse ein. Nur registrierte Connectoren bekommen dafür Daten.
                    {" "}{neueste ? <>Neueste Firmware: <span className="font-mono">{neueste}</span></> : "Neueste Firmware-Version nicht abrufbar."}
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
                {isLoading && <p>POS-Connectoren werden geladen...</p>}
                {(error || (!isLoading && !geraete)) && <p>Fehler beim Laden der POS-Connectoren{error ? `: ${error.message}` : ""}</p>}
                {wartend > 0 && (
                    <p className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-300">
                        {wartend === 1 ? "Ein POS-Connector wartet" : `${wartend} POS-Connectoren warten`} auf die Registrierung.
                        Bis dahin gibt er keine Etiketten in die Kasse ein.
                    </p>
                )}
                {geraete && geraete.length === 0 && (
                    <p className="text-sm text-muted-foreground">
                        In den letzten 24 Stunden hat sich kein POS-Connector gemeldet. Eingeschaltete Connectoren erscheinen innerhalb von 30 Sekunden.
                    </p>
                )}
                {geraete && geraete.length > 0 && (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Name</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Registrierung</TableHead>
                                <TableHead>Nach dem Scannen</TableHead>
                                <TableHead className="hidden md:table-cell">IP-Adresse</TableHead>
                                <TableHead className="hidden sm:table-cell">Schlüssel</TableHead>
                                <TableHead>Firmware</TableHead>
                                <TableHead className="text-right">Aktionen</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {geraete.map((geraet) => {
                                const stand = updateStand(geraet, { auf: "den Leser", von: "vom Leser" }, "Lädt und installiert (erst Tipper, dann Leser)…");
                                const grund = updateGesperrtWeil(geraet, stand);
                                // Leser und Tipper werden zusammen aktualisiert: erst wenn beide aktuell sind, gibt es nichts zu tun
                                const aktuell = !!neueste && geraet.firmware === neueste && geraet.tipper_firmware === neueste;
                                const id = geraet.registrierung_id;
                                return (
                                    <TableRow key={geraet.kennung}>
                                        <TableCell>
                                            <div className="font-medium">{geraet.name}</div>
                                            {geraet.chip_id && <div className="font-mono text-xs text-muted-foreground">{geraet.chip_id}</div>}
                                        </TableCell>
                                        <TableCell><Verbindung geraet={geraet} /></TableCell>
                                        <TableCell>
                                            <Registrierung
                                                geraet={geraet}
                                                onRegistrieren={() => ausfuehren(registrierePosConnector(geraet.kennung))}
                                                onAktiv={(aktiv) => id == null ? Promise.resolve(null) : ausfuehren(aenderePosConnectorRegistrierung(id, aktiv))}
                                                onOhneHandscanner={(ohne) => id == null ? Promise.resolve(null) : ausfuehren(setzePosConnectorOhneHandscanner(id, ohne))}
                                                onEntfernen={() => id == null ? Promise.resolve(null) : ausfuehren(entfernePosConnectorRegistrierung(id))}
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <PosConnectorVermerk
                                                geraet={geraet}
                                                onSetzen={(wert) => id == null ? Promise.resolve(null) : ausfuehren(setzePosConnectorRueckmeldung(id, wert))}
                                            />
                                        </TableCell>
                                        <TableCell className="hidden md:table-cell">
                                            {geraet.ip ? (
                                                <a className="underline underline-offset-2" href={`http://${geraet.ip}`} target="_blank" rel="noreferrer" title="Web-Oberfläche des Lesers öffnen">
                                                    {geraet.ip}
                                                </a>
                                            ) : <span className="text-muted-foreground">–</span>}
                                        </TableCell>
                                        <TableCell className="hidden sm:table-cell">
                                            {geraet.schluessel
                                                ? <StatusBadge farbe="gruen" text={geraet.schluessel} />
                                                : geraet.verbunden
                                                    ? <Link href="/verwalten/geraete"><StatusBadge farbe="orange" text="ohne Schlüssel" /></Link>
                                                    : <span className="text-muted-foreground">–</span>}
                                        </TableCell>
                                        <TableCell>
                                            <div className="space-y-1">
                                                <FirmwareZeile titel="Leser" version={geraet.firmware} neueste={neueste} />
                                                <FirmwareZeile titel="Tipper" version={geraet.tipper_firmware} neueste={neueste} />
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex flex-col items-end gap-1">
                                                {!geraet.verbunden && (
                                                    <GeraetLoeschen name={geraet.name} onLoeschen={() => ausfuehren(loeschePosConnector(geraet.kennung))}>
                                                        <p>
                                                            Der POS-Connector verschwindet aus der Liste.
                                                            {id != null && " Auch seine Registrierung wird gelöscht, sein Token ist sofort ungültig."}
                                                        </p>
                                                        <Angaben geraet={geraet} />
                                                        <p>Wird er wieder eingeschaltet, erscheint er neu und muss registriert werden.</p>
                                                    </GeraetLoeschen>
                                                )}
                                                {!aktuell && (
                                                    <ScannerUpdateDialog
                                                        name={geraet.name}
                                                        deaktiviert={grund !== undefined}
                                                        deaktiviertGrund={grund}
                                                        beschreibung={UPDATE_TEXT}
                                                        onStarten={() => ausfuehren(startePosConnectorUpdate(geraet.kennung))}
                                                    />
                                                )}
                                                {stand && (
                                                    <p className={cn("max-w-xs whitespace-normal text-xs", updateStandKlasse(stand))}>{stand.text}</p>
                                                )}
                                                {!aktuell && geraet.verbunden && !geraet.update_faehig && (
                                                    <p className="max-w-xs whitespace-normal text-xs text-muted-foreground">
                                                        Ältere Firmware: einmalig über die Web-Oberfläche des Lesers aktualisieren.
                                                    </p>
                                                )}
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                )}
            </CardContent>
        </Card>
    );
}
