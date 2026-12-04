"use client";

import { useQuery } from "@tanstack/react-query";

import DetailKopf from "@/components/detail/DetailKopf";
import { ListenSkeleton } from "@/components/liste/ListenTeile";
import NachSaison, { ListeLeerText } from "@/components/liste/NachSaison";
import MailProtokollListe from "@/components/mail/MailProtokollListe";
import { QuittungenTabelle } from "@/components/quittung/QuittungenListe";
import SaisonverleihListeCard from "@/components/saisonverleih/liste/SaisonverleihListeCard";
import AuftragKurzCard from "@/components/skiservice/anzeigen/AuftragKurzCard";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useKundeGeaendert } from "@/hooks/useKundeGeaendert";
import { kundeHistorieOptions, kundeOptions } from "@/hooks/useKundeOptions";
import { mailProtokollOptions } from "@/hooks/useMailProtokollOptions";
import { SaisonsNamen } from "@/types/saison";
import KundeForm from "./KundeForm";
import KundenberichtDialog from "./KundenberichtDialog";

type KundeDetailsProps = {
    kundeID: number;
    // Für die Saison-Überschriften in der Historie
    saisons: SaisonsNamen[];
};

// Kundenseite: Kunde bearbeiten, darunter seine Aufträge, Verleihe, Quittungen und Nachrichten über alle Saisons
export default function KundeDetails({ kundeID, saisons }: KundeDetailsProps) {
    const kunde = useQuery(kundeOptions(kundeID));
    const historie = useQuery(kundeHistorieOptions(kundeID));
    const nachrichten = useQuery(mailProtokollOptions("kunde", kundeID));
    const kundeGeaendert = useKundeGeaendert();

    if (kunde.isPending) return <p className="text-sm text-muted-foreground">Kunde wird geladen...</p>;
    if (kunde.error) {
        return (
            <div className="space-y-4">
                <DetailKopf zurueckHref="/kunde" zurueckText="Kunden" titel="Kunde" />
                <p className="text-sm text-destructive">{kunde.error.message}</p>
            </div>
        );
    }

    const name = [kunde.data.Vorname, kunde.data.Nachname].filter((teil) => teil?.trim()).join(" ") || "Ohne Namen";
    const anzahl = (liste: unknown[] | undefined) => (liste ? ` (${liste.length})` : "");

    return (
        <div className="space-y-6">
            <DetailKopf zurueckHref="/kunde" zurueckText="Kunden" titel={name} />
            <KundeForm kunde={kunde.data} onGeaendert={kundeGeaendert} />

            <Tabs defaultValue="skiservice" className="w-full">
                <TabsList>
                    <TabsTrigger value="skiservice">Skiservice{anzahl(historie.data?.auftraege)}</TabsTrigger>
                    <TabsTrigger value="verleih">Verleih{anzahl(historie.data?.verleihe)}</TabsTrigger>
                    <TabsTrigger value="quittungen">Quittungen{anzahl(historie.data?.quittungen)}</TabsTrigger>
                    <TabsTrigger value="nachrichten">Nachrichten{anzahl(nachrichten.data)}</TabsTrigger>
                </TabsList>

                {historie.isPending ? (
                    <div className="mt-4"><ListenSkeleton /></div>
                ) : historie.error ? (
                    <p className="mt-4 text-sm text-destructive">{historie.error.message}</p>
                ) : (
                    <>
                        {historie.data.unlesbar > 0 && (
                            <p className="mt-4 text-sm text-amber-700">
                                {historie.data.unlesbar} {historie.data.unlesbar === 1 ? "alter Eintrag konnte" : "alte Einträge konnten"} nicht gelesen werden und {historie.data.unlesbar === 1 ? "fehlt" : "fehlen"} hier.
                            </p>
                        )}
                        <TabsContent value="skiservice" className="mt-4 space-y-4">
                            {historie.data.auftraege.length > 0 && (
                                <div className="flex justify-end">
                                    <KundenberichtDialog kundeID={kundeID} />
                                </div>
                            )}
                            <NachSaison
                                eintraege={historie.data.auftraege}
                                // Die Saison steht beim Auftrag als Text
                                saisonID={(auftrag) => (/^\d+$/.test(auftrag.zu) ? Number(auftrag.zu) : null)}
                                saisons={saisons}
                                leer="Noch kein Skiservice."
                                karte={(auftrag) => <AuftragKurzCard key={auftrag.id} skiserviceAuftrag={auftrag} />}
                            />
                        </TabsContent>
                        <TabsContent value="verleih" className="mt-4">
                            <NachSaison
                                eintraege={historie.data.verleihe}
                                saisonID={(verleih) => verleih.Saison_ID}
                                saisons={saisons}
                                leer="Noch kein Verleih."
                                karte={(verleih) => <SaisonverleihListeCard key={verleih.ID} saisonverleih={verleih} />}
                            />
                        </TabsContent>
                        <TabsContent value="quittungen" className="mt-4">
                            {historie.data.quittungen.length === 0 ? (
                                <ListeLeerText text="Noch keine Quittung." />
                            ) : (
                                <QuittungenTabelle quittungen={historie.data.quittungen} />
                            )}
                        </TabsContent>
                    </>
                )}
                {/* Eigene Abfrage: die Nachrichten bleiben sichtbar, auch wenn die Historie nicht lädt */}
                <TabsContent value="nachrichten" className="mt-4">
                    <MailProtokollListe bezug="kunde" id={kundeID} />
                </TabsContent>
            </Tabs>
        </div>
    );
}
