import { ChartColumn } from "lucide-react";

import Analysen from "@/components/analysen/Analysen";
import { leseKonfiguration } from "@/components/analysen/experte/konfiguration";
import { leseGroesse } from "@/components/analysen/vergleich/groesse";
import BackendFehler from "@/components/saison/BackendFehler";
import { getSaisonDaten } from "@/lib/saisonactions";
import { rechtSeite } from "@/lib/seitenschutz";
import { DiagrammTypSchema, VERGLEICH_DIAGRAMME } from "@/types/analysentypes";

type AnalysenSeiteProps = {
    // reiter=experte; teil=verleih, links=1, rechts=2 (früher saisons=1,2), stichtag=0, groesse=auftraege, tag=annahme, diagramm=kreis, dauer=kreis, verlauf=linie und werte=aufgelaufen, eingeklappt=links|rechts (Vergleich); k = Konfiguration des Expertenmodus als JSON
    searchParams: Promise<Partial<Record<"reiter" | "teil" | "links" | "rechts" | "saisons" | "stichtag" | "groesse" | "tag" | "diagramm" | "dauer" | "verlauf" | "werte" | "eingeklappt" | "k", string | string[]>>>;
};

export default async function AnalysenSeite({ searchParams }: AnalysenSeiteProps) {
    await rechtSeite("analysen.ansehen");
    const saisonDaten = await getSaisonDaten(true);
    if (!saisonDaten.success) return <BackendFehler meldung={saisonDaten.error} />;

    const { reiter, teil, links, rechts, saisons, stichtag, groesse, tag, diagramm, dauer, verlauf, werte, eingeklappt, k } = await searchParams;
    const bekannt = saisonDaten.data.saisons.map((s) => s.ID);
    // Alte Links nannten bis zu fünf Saisons, davon die ersten beiden
    const [idLinks, idRechts] = (links || rechts ? [links, rechts] : typeof saisons === "string" ? saisons.split(",") : [])
        .map((text) => bekannt.find((id) => String(id) === text));
    const paar = idLinks !== undefined && idRechts !== undefined && idLinks !== idRechts ? { links: idLinks, rechts: idRechts } : null;

    const anfang = leseGroesse(teil, groesse);

    return (
        <section className="space-y-4">
            <div>
                <div className="flex items-center gap-2">
                    <ChartColumn className="h-5 w-5 text-muted-foreground" />
                    <h1 className="text-xl font-semibold">Analysen</h1>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                    Wie viel gearbeitet wurde, wie lange es dauert und was es gebracht hat. Umsatz ist der Auftragswert, auch noch nicht bezahlter Aufträge und Verleihe, ohne Rabatte. Verkaufte Handware ist nicht enthalten.
                </p>
            </div>
            <Analysen
                saisons={saisonDaten.data.saisons}
                anfangReiter={reiter === "experte" ? "experte" : "vergleich"}
                anfangTeil={anfang.teil}
                anfangPaar={paar}
                anfangStichtag={stichtag !== "0"}
                anfangGroesse={anfang.groesse}
                anfangTag={tag === "annahme" ? tag : "fertig"}
                anfangDiagramm={VERGLEICH_DIAGRAMME.find((typ) => typ === diagramm) ?? "saeulen"}
                anfangVerlauf={DiagrammTypSchema.safeParse(verlauf).data ?? "saeulen"}
                anfangDauer={VERGLEICH_DIAGRAMME.find((typ) => typ === dauer) ?? "saeulen"}
                anfangJeWoche={werte !== "aufgelaufen"}
                anfangEingeklappt={eingeklappt === "links" || eingeklappt === "rechts" ? eingeklappt : null}
                anfangKonfiguration={leseKonfiguration(typeof k === "string" ? k : null)}
            />
        </section>
    );
}
