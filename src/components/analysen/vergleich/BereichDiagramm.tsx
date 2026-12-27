"use client";

import { useState } from "react";

import { type DiagrammTyp, type SaisonVergleich, VERGLEICH_DIAGRAMME } from "@/types/analysentypes";
import { berichtSeite, kreisTeil, reihenTeil, useBerichtAbschnitt } from "../bericht";
import DiagrammTypWahl from "../DiagrammTypWahl";
import { bereichFarbe } from "../farben";
import KreisDiagramm from "../KreisDiagramm";
import ReihenDiagramm, { type Gruppe, type Reihe } from "../ReihenDiagramm";
import { gemeinsameSkala } from "../skala";
import { urlSetzen } from "../url";
import { offeneSeiten, useEinklappen } from "./einklappen";
import { type Groesse, groessenInfo, type Zaehltag } from "./groesse";
import Paar, { type Seite } from "./Paar";
import { typHinweis, zeigbarerTyp } from "./typ";

// Die gewählte Größe je Bereich, links und rechts mit derselben Skala
export default function BereichDiagramm({ vergleich, links, rechts, groesse, tag, anfangTyp }: {
    vergleich: SaisonVergleich;
    links: Seite | null;
    rechts: Seite;
    groesse: Groesse;
    tag: Zaehltag;
    anfangTyp: DiagrammTyp;
}) {
    const [gewaehlt, setGewaehlt] = useState(anfangTyp);
    const { titel, format, addierbar, wert } = groessenInfo(groesse, tag);
    const seiten = offeneSeiten(links, rechts, useEinklappen().eingeklappt);
    // Aufträge gibt es z.B. nur im Skiservice
    const bereiche = vergleich.bereiche.filter((b) => seiten.some((s) => wert(b.werte[s.nr])));
    const typ = zeigbarerTyp(gewaehlt, addierbar, bereiche.some((b) => seiten.some((s) => (wert(b.werte[s.nr]) ?? 0) < 0)));

    function setzen(neu: DiagrammTyp) {
        setGewaehlt(neu);
        urlSetzen({ diagramm: neu === "saeulen" ? null : neu });
    }

    const gestapelt = typ === "gestapelt";
    const reihen = (s: Seite): Reihe[] => gestapelt
        ? bereiche.map((b) => ({ schluessel: b.bereich, name: b.bereich, farbe: bereichFarbe(b.bereich) }))
        : [{ schluessel: "wert", name: s.saison.Name, farbe: s.farbe }];
    const gruppen = (s: Seite): Gruppe[] => gestapelt
        ? [{ titel: s.saison.Name, ...Object.fromEntries(bereiche.map((b) => [b.bereich, wert(b.werte[s.nr])])) }]
        : bereiche.map((b) => ({ titel: b.bereich, wert: wert(b.werte[s.nr]) }));
    const skala = gemeinsameSkala(seiten.flatMap(gruppen), reihen(seiten[0]), gestapelt, format);

    const stuecke = (s: Seite) => bereiche.map((b) => ({ name: b.bereich, wert: wert(b.werte[s.nr]) ?? 0, farbe: bereichFarbe(b.bereich) })).filter((b) => b.wert > 0);

    useBerichtAbschnitt(2, () => ({
        titel: `${titel} je Bereich`,
        seiten: seiten.map((s) => berichtSeite(s, [
            bereiche.length === 0 ? { art: "text", text: "Keine Werte in diesen Saisons." }
                : typ === "kreis" ? kreisTeil(stuecke(s), format)
                : reihenTeil({ typ, format, reihen: reihen(s), gruppen: gruppen(s), skala }),
        ])),
        hinweise: typ !== gewaehlt ? [typHinweis(titel, addierbar)] : [],
    }));

    return (
        <section data-diagramm="bereich" className="min-w-0 space-y-3 rounded-xl border bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold">{titel} je Bereich</h2>
                <DiagrammTypWahl typ={gewaehlt} typen={VERGLEICH_DIAGRAMME} onTyp={setzen} />
            </div>
            {typ !== gewaehlt && <p className="text-sm text-muted-foreground">{typHinweis(titel, addierbar)}</p>}
            {bereiche.length === 0 ? <p className="py-8 text-center text-sm text-muted-foreground">Keine Werte in diesen Saisons.</p> : (
                <Paar links={links} rechts={rechts}>
                    {(s) => typ === "kreis" ? (
                        <KreisDiagramm format={format} stuecke={stuecke(s)} />
                    ) : <ReihenDiagramm typ={typ} format={format} skala={skala} gruppen={gruppen(s)} reihen={reihen(s)} />}
                </Paar>
            )}
        </section>
    );
}
