// Höchstlängen der Texteingaben, gespiegelt aus den Eingabe-Schemas der API
// (skiserviceapi/app/schemas, dort max_length bzw. die Spaltenlänge String(n)).
// Ändert sich ein Wert in der API, muss er hier mitgeändert werden.
// zod-Schemas nutzen ihn für .max(), Eingabefelder für maxLength.

export const FELD = {
    // Preise
    skiservicePreisService: 100,
    verleihPreisBezeichnung: 50,
    // Artikelnummer der Fremdkasse (POS-Connector)
    artikelnummer: 64,

    // Skiservice
    skiServiceRepariert: 200,

    // Saison
    saisonName: 50,

    // Saisonverleih
    verleihBemerkung: 500,
    skiFahrerName: 150,
    skiNr: 50,
    schuhNr: 50,

    // Material
    herstellerName: 100,
    skiArt: 100,
    modell: 100,
    materialSaison: 50,
    stockBezeichnung: 100,

    // Kunde
    kundeName: 100,
    kundeStrasse: 250,
    kundeTelefon: 50,
    kundeEmail: 50,

    // Bindungsdaten
    fahrer: 100,

    // Handware
    handwareName: 100,
    handwareBeschreibung: 500,
    handwareKategorie: 50,

    // Benutzer, Rollen, Gruppen, Geräte
    benutzername: 50,
    anzeigename: 100,
    email: 255,
    passwort: 256,
    rolleName: 100,
    beschreibung: 255,
    oidcGruppe: 255,
    geraetName: 100,

    // Suche
    suche: 100,
} as const;

/** zod-Meldung für zu lange Texte. */
export const hoechstens = (laenge: number) => `Höchstens ${laenge} Zeichen`;
