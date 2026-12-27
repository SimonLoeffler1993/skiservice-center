"use client";

import { useState } from "react";

import { type DiagrammTyp, type SaisonVergleich, VERGLEICH_DIAGRAMME } from "@/types/analysentypes";
import { berichtSeite, kreisTeil, reihenTeil, useBerichtAbschnitt } from "../bericht";
import DiagrammTypWahl from "../DiagrammTypWahl";
import { serienFarbe } from "../farben";
import { prozentText } from "../format";
import KreisDiagramm from "../KreisDiagramm";
import ReihenDiagramm, { type Gruppe, type Reihe } from "../ReihenDiagramm";
import { gemeinsameSkala } from "../skala";
import { urlSetzen } from "../url";
import { offeneSeiten, useEinklappen } from "./einklappen";
import Paar, { type Seite } from "./Paar";

const TITEL = "Wie lange dauert es von der Annahme bis fertig?";
const HINWEIS = "Anteil der fertigen Ski in Kalendertagen. Ski ohne eingetragenes Fertigdatum fehlen.";

// Wie viele Ski nach wie vielen Tagen fertig waren. Als Anteil, damit eine laufende Saison mit einer ganzen vergleichbar ist
export default function DauerDiagramm({ vergleich, links, rechts, anfangTyp }: {
    vergleich: SaisonVergleich;
    links: Seite | null;
    rechts: Seite;
    anfangTyp: DiagrammTyp;
}) {
    const [typ, setTyp] = useState(anfangTyp);
    const stufen = vergleich.dauer_stufen;
    const seiten = offeneSeiten(links, rechts, useEinklappen().eingeklappt);
    const anteil = (s: Seite, nr: number) => (s.saison.gesamt.dauer_ski ? s.saison.gesamt.dauer_stufen[nr] / s.saison.gesamt.dauer_ski : 0);

    function setzen(neu: DiagrammTyp) {
        setTyp(neu);
        urlSetzen({ dauer: neu === "saeulen" ? null : neu });
    }

    const gestapelt = typ === "gestapelt";
    const reihen = (s: Seite): Reihe[] => gestapelt
        ? stufen.map((stufe, nr) => ({ schluessel: `d${nr}`, name: stufe, farbe: serienFarbe(nr) }))
        : [{ schluessel: "wert", name: "der Ski", farbe: s.farbe }];
    const gruppen = (s: Seite): Gruppe[] => gestapelt
        ? [{ titel: s.saison.Name, ...Object.fromEntries(stufen.map((_, nr) => [`d${nr}`, anteil(s, nr)])) }]
        : stufen.map((stufe, nr) => ({ titel: stufe, zusatz: `${s.saison.gesamt.dauer_stufen[nr]} Ski`, wert: anteil(s, nr) }));
    // Zusammen immer 100 %, auch wenn die Anteile gerundet etwas darüber liegen
    const skala = gestapelt ? [0, 0.2, 0.4, 0.6, 0.8, 1] : gemeinsameSkala(seiten.flatMap(gruppen), reihen(seiten[0]), false, "prozent");

    const stuecke = (s: Seite) => stufen.map((name, nr) => ({ name, wert: s.saison.gesamt.dauer_stufen[nr], farbe: serienFarbe(nr) })).filter((e) => e.wert > 0);

    useBerichtAbschnitt(3, () => ({
        titel: TITEL,
        seiten: seiten.map((s) => berichtSeite(s, [
            s.saison.gesamt.dauer_ski === 0 ? { art: "text", text: "Noch keine fertigen Ski in dieser Saison." }
                : typ === "kreis" ? kreisTeil(stuecke(s), "zahl")
                : reihenTeil({ typ, format: "prozent", reihen: reihen(s), gruppen: gruppen(s), skala }),
        ])),
        hinweise: [HINWEIS],
    }));

    return (
        <section data-diagramm="dauer" className="min-w-0 space-y-3 rounded-xl border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold">{TITEL}</h2>
                <DiagrammTypWahl typ={typ} typen={VERGLEICH_DIAGRAMME} onTyp={setzen} />
            </div>
            <Paar links={links} rechts={rechts}>
                {(s) => s.saison.gesamt.dauer_ski === 0 ? <p className="py-8 text-center text-sm text-muted-foreground">Noch keine fertigen Ski in dieser Saison.</p> : (
                    <>
                        {typ === "kreis" ? (
                            <KreisDiagramm format="zahl" stuecke={stuecke(s)} />
                        ) : <ReihenDiagramm typ={typ} format="prozent" skala={skala} gruppen={gruppen(s)} reihen={reihen(s)} />}
                        {typ !== "kreis" && (
                            <details className="text-sm">
                                <summary className="cursor-pointer text-muted-foreground">Als Tabelle</summary>
                                <table className="mt-2 w-full">
                                    <thead><tr className="border-b text-left"><th className="py-1 font-medium">Dauer</th><th className="py-1 text-right font-medium">Ski</th><th className="py-1 text-right font-medium">Anteil</th></tr></thead>
                                    <tbody>
                                        {stufen.map((stufe, nr) => (
                                            <tr key={stufe} className="border-b tabular-nums last:border-0">
                                                <td className="py-1">{stufe}</td>
                                                <td className="py-1 text-right">{s.saison.gesamt.dauer_stufen[nr]}</td>
                                                <td className="py-1 text-right">{prozentText(anteil(s, nr))}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </details>
                        )}
                    </>
                )}
            </Paar>
            <p className="text-sm text-muted-foreground">{HINWEIS}</p>
        </section>
    );
}
