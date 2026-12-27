"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { AnalyseKonfiguration, DiagrammTyp } from "@/types/analysentypes";
import type { SaisonsNamenListe } from "@/types/saison";
import Experte from "./experte/Experte";
import { urlSetzen } from "./url";
import type { Groesse, Zaehltag } from "./vergleich/groesse";
import type { SeitenName } from "./vergleich/einklappen";
import Saisonvergleich, { type Paarung } from "./vergleich/Saisonvergleich";

export default function Analysen({ saisons, anfangReiter, anfangPaar, anfangStichtag, anfangGroesse, anfangTag, anfangDiagramm, anfangDauer, anfangVerlauf, anfangJeWoche, anfangEingeklappt, anfangKonfiguration }: {
    saisons: SaisonsNamenListe;
    anfangReiter: "vergleich" | "experte";
    anfangPaar: Paarung | null;
    anfangStichtag: boolean;
    anfangGroesse: Groesse;
    anfangTag: Zaehltag;
    anfangDiagramm: DiagrammTyp;
    anfangDauer: DiagrammTyp;
    anfangVerlauf: DiagrammTyp;
    anfangJeWoche: boolean;
    anfangEingeklappt: SeitenName | null;
    anfangKonfiguration: AnalyseKonfiguration;
}) {
    return (
        <Tabs defaultValue={anfangReiter} onValueChange={(wert) => urlSetzen({ reiter: wert === "experte" ? wert : null })}>
            <TabsList className="h-11">
                <TabsTrigger value="vergleich" className="px-4">Saisonvergleich</TabsTrigger>
                <TabsTrigger value="experte" className="px-4">Experte</TabsTrigger>
            </TabsList>
            {/* Beim Wechsel eingehängt lassen, damit die Einstellungen beider Reiter bleiben */}
            <TabsContent value="vergleich" forceMount className="min-w-0 pt-2 data-[state=inactive]:hidden">
                <Saisonvergleich
                    saisons={saisons} anfangPaar={anfangPaar} anfangStichtag={anfangStichtag} anfangGroesse={anfangGroesse} anfangTag={anfangTag}
                    anfangDiagramm={anfangDiagramm} anfangDauer={anfangDauer} anfangVerlauf={anfangVerlauf} anfangJeWoche={anfangJeWoche} anfangEingeklappt={anfangEingeklappt}
                />
            </TabsContent>
            <TabsContent value="experte" forceMount className="min-w-0 pt-2 data-[state=inactive]:hidden">
                <Experte saisons={saisons} anfang={anfangKonfiguration} />
            </TabsContent>
        </Tabs>
    );
}
