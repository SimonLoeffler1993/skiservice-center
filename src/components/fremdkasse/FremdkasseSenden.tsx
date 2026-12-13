"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CircleAlert, CircleCheck, CircleHelp, ScanBarcode } from "lucide-react";

import { RUECKMELDUNG_TEXTE } from "@/components/scanner/PosConnectorVermerk";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { useBenutzer } from "@/context/benutzer-context";
import { fremdkasseStandOptions, fremdkasseVorschauOptions, istSendenFertig, posConnectorGeraeteOptions } from "@/hooks/usePosConnectorOptions";
import { sendeAnFremdkasse } from "@/lib/posconnectoractions";
import { PosConnectorGeraet, PosSendeStand, PosVorgangArt } from "@/types/posconnector";

type FremdkasseSendenProps = {
    art: PosVorgangArt;
    id: number;
    // Name des Auftrags bzw. Verleihs für den Dialog
    name: string;
    bezahlt: boolean;
    // Nur Symbol, für Listen
    kompakt?: boolean;
};

const KASSE_SCHLUESSEL = "fremdkasse-kennung";

function gemerkteKasse(): string | null {
    try {
        return localStorage.getItem(KASSE_SCHLUESSEL);
    } catch {
        return null;
    }
}

function kasseMerken(kennung: string) {
    try {
        localStorage.setItem(KASSE_SCHLUESSEL, kennung);
    } catch {
        // Ohne Speicher wird beim nächsten Mal wieder die erste bereite Kasse vorgeschlagen
    }
}

function nichtBereitWeil(kasse: PosConnectorGeraet): string | null {
    if (!kasse.verbunden) return "Der POS-Connector ist nicht verbunden.";
    if (!kasse.senden_faehig) return "Die Firmware dieses POS-Connectors ist dafür zu alt. Bitte unter Verwalten → Hardware-Geräte aktualisieren.";
    if (kasse.update_status === "pruefe" || kasse.update_status === "laedt") return "Der POS-Connector aktualisiert gerade seine Firmware.";
    if (!kasse.tipper) return "Die Fremdkasse ist nicht bereit: Der Tipper ist nicht verbunden oder die Kasse ist aus.";
    return null;
}

// Auftrag bzw. Verleih ohne Scannen an die Fremdkasse senden. Nur sichtbar mit Kassenrecht, einem registrierten
// POS-Connector und solange der Vorgang nicht bezahlt ist
export default function FremdkasseSenden({ art, id, name, bezahlt, kompakt = false }: FremdkasseSendenProps) {
    const { darf } = useBenutzer();
    const erlaubt = darf("kasse.kassieren");
    const queryClient = useQueryClient();
    const [offen, setOffen] = useState(false);
    const [auftragId, setAuftragId] = useState<string | null>(null);
    // Gesendet, aber die Ansichten dahinter noch nicht neu geladen
    const ungeladen = useRef(false);

    // In Listen je Zeile eingehängt: hier nicht regelmäßig abfragen, das macht erst der Dialog
    const { data: geraete } = useQuery({ ...posConnectorGeraeteOptions, refetchInterval: false, staleTime: 60_000, enabled: erlaubt });
    // Läuft auch nach dem Schließen weiter, bis das Ergebnis da ist
    const { data: stand, error: standFehler } = useQuery(fremdkasseStandOptions(auftragId));
    const fertig = istSendenFertig(stand?.stand) || !!standFehler;

    // Erst nach dem Schließen neu laden: ein jetzt bezahlter Vorgang kann aus der Liste fallen, samt offenem Dialog
    useEffect(() => {
        if (offen || !ungeladen.current || !fertig) return;
        ungeladen.current = false;
        const schluessel = art === "service"
            ? [["serviceAuftragDetails", id], ["skiserviceList"]]
            : [["saisonverleihDetails", id], ["saisonverleihList"]];
        for (const queryKey of [...schluessel, ["verlauf"], ["werkstatt"]]) queryClient.invalidateQueries({ queryKey });
    }, [offen, fertig, art, id, queryClient]);

    const kassen = (geraete ?? []).filter((geraet) => geraet.registriert === "ja");
    if (!offen && (!erlaubt || bezahlt || kassen.length === 0)) return null;

    function oeffnen() {
        // Ein noch laufender Vorgang bleibt sichtbar, ein abgeschlossener beginnt von vorn
        if (fertig) setAuftragId(null);
        setOffen(true);
    }

    return (
        // Portal-Events laufen durch den React-Baum: ohne Stopp würde ein Klick im Dialog die Listenzeile öffnen
        <span className="inline-flex" onClick={(event) => event.stopPropagation()}>
            {kompakt ? (
                <Button type="button" variant="ghost" size="icon" onClick={oeffnen} title="An Fremdkasse senden" aria-label={`${name} an Fremdkasse senden`}>
                    <ScanBarcode className="h-4 w-4" />
                </Button>
            ) : (
                <Button type="button" variant="outline" onClick={oeffnen}>
                    <ScanBarcode className="h-4 w-4" />
                    An Fremdkasse senden
                </Button>
            )}
            <Dialog open={offen} onOpenChange={setOffen}>
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>{name} an Fremdkasse senden</DialogTitle>
                        <DialogDescription>
                            {auftragId
                                ? "Bitte an der Fremdkasse nichts eintippen, bis alles eingegeben ist."
                                : "Die Artikelnummern werden dort eingegeben, wo an der Fremdkasse gerade der Cursor steht. Bitte vorher das richtige Eingabefeld öffnen."}
                        </DialogDescription>
                    </DialogHeader>
                    {auftragId ? (
                        <>
                            <Ergebnis stand={stand} fehler={standFehler?.message} />
                            <DialogFooter>
                                <Button type="button" variant={fertig ? "default" : "outline"} onClick={() => setOffen(false)}>Schließen</Button>
                            </DialogFooter>
                        </>
                    ) : (
                        <Vorschau
                            art={art}
                            id={id}
                            onGesendet={(neu) => { setAuftragId(neu.id); ungeladen.current = true; }}
                            onAbbrechen={() => setOffen(false)}
                        />
                    )}
                </DialogContent>
            </Dialog>
        </span>
    );
}

function Vorschau({ art, id, onGesendet, onAbbrechen }: {
    art: PosVorgangArt;
    id: number;
    onGesendet: (stand: PosSendeStand) => void;
    onAbbrechen: () => void;
}) {
    const { data: geraete } = useQuery({ ...posConnectorGeraeteOptions, refetchInterval: 5_000, staleTime: 0 });
    const { data: vorgang, error, isPending: laedt } = useQuery(fremdkasseVorschauOptions(art, id));
    const [gewaehlt, setGewaehlt] = useState<string | null>(gemerkteKasse);
    const [fehler, setFehler] = useState<string | null>(null);
    const [isPending, startTransition] = useTransition();

    const kassen = (geraete ?? []).filter((geraet) => geraet.registriert === "ja");
    const kasse = kassen.find((k) => k.kennung === gewaehlt) ?? kassen.find((k) => !nichtBereitWeil(k)) ?? kassen[0];
    const grund = !kasse ? "Kein registrierter POS-Connector gefunden." : nichtBereitWeil(kasse);
    const vorgangGrund = !vorgang ? null
        : vorgang.fehler ? vorgang.fehler
            : vorgang.bezahlt ? "Der Vorgang ist schon bezahlt oder steht auf einer Quittung."
                : vorgang.positionen.length === 0 ? "Keine Position hat eine Artikelnummer. Sie werden unter Verwalten → Preise eingetragen."
                    : null;

    function senden() {
        if (!kasse) return;
        startTransition(async () => {
            const antwort = await sendeAnFremdkasse(kasse.kennung, art, id);
            if (!antwort.success) {
                setFehler(antwort.error);
                return;
            }
            kasseMerken(kasse.kennung);
            onGesendet(antwort.data);
        });
    }

    return (
        <>
            <div className="space-y-4 text-sm">
                {kassen.length > 1 ? (
                    <div className="space-y-1.5">
                        <Label htmlFor="fremdkasse">Fremdkasse</Label>
                        <Select value={kasse?.kennung} onValueChange={(wert) => { setGewaehlt(wert); setFehler(null); }} disabled={isPending}>
                            <SelectTrigger id="fremdkasse" className="w-full"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                {kassen.map((k) => (
                                    <SelectItem key={k.kennung} value={k.kennung}>{k.name}{nichtBereitWeil(k) ? " (nicht bereit)" : ""}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                ) : kasse && <p>Fremdkasse: <span className="font-medium">{kasse.name}</span></p>}

                {laedt && <p className="text-muted-foreground">Positionen werden geladen...</p>}
                {error && <p className="text-destructive">{error.message}</p>}
                {vorgang && vorgang.positionen.length > 0 && (
                    <ul className="divide-y rounded-md border">
                        {vorgang.positionen.map((position) => (
                            <li key={position.artikelnummer} className="flex items-baseline gap-3 px-3 py-2">
                                <span className="w-8 shrink-0 tabular-nums">{position.menge}×</span>
                                <span className="min-w-0 flex-1">{position.bezeichnung}</span>
                                <span className="shrink-0 font-mono text-xs text-muted-foreground">{position.artikelnummer}</span>
                            </li>
                        ))}
                    </ul>
                )}
                {vorgang && vorgang.positionen.length > 0 && vorgang.fehlend.length > 0 && (
                    <p className="rounded-md border border-orange-300 bg-orange-50 px-3 py-2 text-orange-900">
                        Ohne Artikelnummer, bitte an der Kasse von Hand eingeben: {vorgang.fehlend.join(", ")}
                    </p>
                )}
                {kasse?.rueckmeldung && !grund && !vorgangGrund && (
                    <p className="text-muted-foreground">Danach in der Skiservice-App: {RUECKMELDUNG_TEXTE[kasse.rueckmeldung]}</p>
                )}
                {(vorgangGrund ?? grund) && <p className="text-destructive">{vorgangGrund ?? grund}</p>}
                {fehler && <p className="text-destructive">{fehler}</p>}
            </div>
            <DialogFooter>
                <Button type="button" variant="outline" onClick={onAbbrechen} disabled={isPending}>Abbrechen</Button>
                <Button type="button" onClick={senden} disabled={isPending || !vorgang || !!grund || !!vorgangGrund}>
                    {isPending ? "Sende..." : "Senden"}
                </Button>
            </DialogFooter>
        </>
    );
}

function Ergebnis({ stand, fehler }: { stand: PosSendeStand | undefined; fehler?: string }) {
    const [icon, titel, text] = (() => {
        if (fehler) return [<CircleHelp key="i" className="h-6 w-6 text-orange-600" />, "Ergebnis unbekannt", fehler];
        switch (stand?.stand) {
            case "eingegeben":
                return [<CircleCheck key="i" className="h-6 w-6 text-green-700" />, "Eingegeben", stand.meldung];
            case "fehlgeschlagen":
                return [<CircleAlert key="i" className="h-6 w-6 text-destructive" />, "Nicht vollständig eingegeben", stand.meldung];
            case "abgelaufen":
                return [<CircleAlert key="i" className="h-6 w-6 text-destructive" />, "Nicht gesendet", stand.meldung];
            case "unbekannt":
                return [<CircleHelp key="i" className="h-6 w-6 text-orange-600" />, "Ergebnis unbekannt", stand.meldung];
            case "gesendet":
                return [<Spinner key="i" className="h-6 w-6" />, "Wird in die Fremdkasse eingegeben...", null];
            default:
                return [<Spinner key="i" className="h-6 w-6" />, "Wird an den POS-Connector gesendet...", null];
        }
    })();
    return (
        <div role="status" aria-live="polite" className="flex items-start gap-3 rounded-lg border p-4">
            <span className="shrink-0">{icon}</span>
            <div className="min-w-0">
                <p className="font-semibold">{titel}</p>
                {text && <p className="break-words text-sm text-muted-foreground">{text}</p>}
            </div>
        </div>
    );
}
