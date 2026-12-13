"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import BestaetigenDialog from "./BestaetigenDialog";

// Getrenntes Gerät (Scanner oder POS-Connector) aus der Liste löschen, mit Bestätigung
export default function GeraetLoeschen({ name, children, onLoeschen }: {
    name: string;
    children: React.ReactNode;
    onLoeschen: () => Promise<string | null>;
}) {
    const [offen, setOffen] = useState(false);

    return (
        <>
            <Button type="button" size="sm" variant="outline" className="text-destructive" onClick={() => setOffen(true)}>
                <Trash2 className="h-4 w-4" />Löschen
            </Button>
            <BestaetigenDialog
                offen={offen}
                setOffen={setOffen}
                titel={`${name} löschen`}
                knopf="Löschen"
                knopfVariante="destructive"
                onBestaetigen={onLoeschen}
            >
                {children}
            </BestaetigenDialog>
        </>
    );
}
