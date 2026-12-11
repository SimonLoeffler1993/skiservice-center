import { ScanLine } from "lucide-react";

import PosConnectorVerwaltung from "@/components/scanner/PosConnectorVerwaltung";
import ScannerVerwaltung from "@/components/scanner/ScannerVerwaltung";
import { getConfig } from "@/lib/config";
import { rechtSeite } from "@/lib/seitenschutz";

export default async function ScannerSeite() {
    await rechtSeite("geraete.verwalten");
    return (
        <section className="space-y-4">
            <div className="flex items-center gap-2">
                <ScanLine className="h-5 w-5 text-muted-foreground" />
                <h1 className="text-xl font-semibold">Hardware-Scanner & POS-Connectoren</h1>
            </div>
            <ScannerVerwaltung />
            {/* Webflasher liegt eine Ebene über dem Firmware-Ordner (GitHub Pages des Repos pos-conector) */}
            <PosConnectorVerwaltung webflasherUrl={getConfig().posconnectorFirmwareUrl.replace(/\/firmware\/?$/, "/")} />
        </section>
    );
}
