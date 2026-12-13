"use client";

import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

// Bestätigung mit Fehleranzeige. Die Aktion liefert einen Fehlertext oder null, dann schließt der Dialog
export default function BestaetigenDialog({ offen, setOffen, titel, children, knopf, knopfVariante = "default", onBestaetigen }: {
    offen: boolean;
    setOffen: (offen: boolean) => void;
    titel: string;
    children: React.ReactNode;
    knopf: string;
    knopfVariante?: "default" | "destructive";
    onBestaetigen: () => Promise<string | null>;
}) {
    const [fehler, setFehler] = useState<string | null>(null);
    const [isPending, startTransition] = useTransition();

    function bestaetigen() {
        startTransition(async () => {
            const ergebnis = await onBestaetigen();
            setFehler(ergebnis);
            if (!ergebnis) setOffen(false);
        });
    }

    return (
        <Dialog open={offen} onOpenChange={(wert) => { setOffen(wert); setFehler(null); }}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{titel}</DialogTitle>
                    <DialogDescription asChild><div className="space-y-2">{children}</div></DialogDescription>
                </DialogHeader>
                {fehler && <p className="text-sm text-destructive">{fehler}</p>}
                <DialogFooter>
                    <DialogClose asChild>
                        <Button type="button" variant="outline" disabled={isPending}>Abbrechen</Button>
                    </DialogClose>
                    <Button type="button" variant={knopfVariante} onClick={bestaetigen} disabled={isPending}>
                        {isPending ? "Bitte warten..." : knopf}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
