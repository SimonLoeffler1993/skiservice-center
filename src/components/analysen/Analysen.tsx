"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { AnalyseKonfiguration, DiagrammTyp } from "@/types/analysentypes";
import type { SaisonsNamenListe } from "@/types/saison";
import Experte from "./experte/Experte";
import { urlSetzen } from "./url";
import Saisonvergleich from "./vergleich/Saisonvergleich";

export default function Analysen({ saisons, anfangReiter, anfangSaisons, anfangStichtag, anfangDiagramm, anfangVerlauf, anfangJeWoche, anfangKonfiguration }: {
    saisons: SaisonsNamenListe;
    anfangReiter: "vergleich" | "experte";
    anfangSaisons: number[];
    anfangStichtag: boolean;
    anfangDiagramm: DiagrammTyp;
    anfangVerlauf: DiagrammTyp;
    anfangJeWoche: boolean;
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
                    saisons={saisons} anfangSaisons={anfangSaisons} anfangStichtag={anfangStichtag}
                    anfangDiagramm={anfangDiagramm} anfangVerlauf={anfangVerlauf} anfangJeWoche={anfangJeWoche}
                />
            </TabsContent>
            <TabsContent value="experte" forceMount className="min-w-0 pt-2 data-[state=inactive]:hidden">
                <Experte saisons={saisons} anfang={anfangKonfiguration} />
            </TabsContent>
        </Tabs>
    );
}
