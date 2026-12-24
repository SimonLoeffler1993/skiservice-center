import { Info, TriangleAlert } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import VersionKarte from "@/components/ueber/VersionKarte";
import { getConfig } from "@/lib/config";
import { holeApiVersion } from "@/lib/healthactions";
import { centerVersion } from "@/lib/version";

// Für alle sichtbar, die das Center sehen: Versionen sind nicht geheim
export default async function UeberSeite() {
    const center = centerVersion();
    const api = await holeApiVersion();
    const { backendUrl } = getConfig();
    const abweichend = api.success && api.data.version !== center.version;

    return (
        <section className="space-y-4">
            <div className="flex items-center gap-2">
                <Info className="h-5 w-5 text-muted-foreground" />
                <h1 className="text-xl font-semibold">Über</h1>
            </div>
            <p className="text-sm text-muted-foreground">Installierte Versionen. Center und API werden gemeinsam versioniert und sollten dieselbe Nummer haben.</p>

            {abweichend && (
                <Alert>
                    <TriangleAlert className="h-4 w-4" />
                    <AlertTitle>Unterschiedliche Versionen</AlertTitle>
                    <AlertDescription>
                        Center und API haben unterschiedliche Versionen. Beide auf denselben Stand aktualisieren.
                    </AlertDescription>
                </Alert>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
                <VersionKarte titel="Skiservice Center" repo="skiservice-center" version={center} />
                <VersionKarte
                    titel="Skiservice API"
                    repo="skiserviceapi"
                    version={api.success ? api.data : null}
                    fehler={<>API nicht erreichbar <span className="block font-mono text-xs text-muted-foreground">{backendUrl}</span></>}
                />
            </div>
        </section>
    );
}
