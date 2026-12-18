"use client";

import { useSyncExternalStore } from "react";

// Nur in diesem Browser gemerkt, Standard: aus
const SPEICHER_SCHLUESSEL = "usb-scanner";
const EREIGNIS = "usb-scanner";

function lesen(): boolean {
    try {
        return localStorage.getItem(SPEICHER_SCHLUESSEL) === "an";
    } catch {
        return false;
    }
}

function abonnieren(neu: () => void) {
    window.addEventListener("storage", neu);
    window.addEventListener(EREIGNIS, neu);
    return () => {
        window.removeEventListener("storage", neu);
        window.removeEventListener(EREIGNIS, neu);
    };
}

// USB-Scanner im Center ein- oder ausgeschaltet
export function useUsbScannerAn(): [boolean, (an: boolean) => void] {
    const an = useSyncExternalStore(abonnieren, lesen, () => false);
    function setzen(neu: boolean) {
        try {
            if (neu) localStorage.setItem(SPEICHER_SCHLUESSEL, "an");
            else localStorage.removeItem(SPEICHER_SCHLUESSEL);
        } catch {
            // Ohne Speicher (z.B. gesperrt) bleibt der Scanner aus
        }
        window.dispatchEvent(new Event(EREIGNIS));
    }
    return [an, setzen];
}
