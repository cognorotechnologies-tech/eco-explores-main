"use client";

import { useEffect } from "react";
import { captureUTMParams } from "@/lib/utm";

/**
 * Client component that captures UTM parameters from the URL on mount
 * and persists them to sessionStorage via the captureUTMParams utility.
 * Renders nothing — purely a side-effect component.
 */
export default function UTMCapture() {
  useEffect(() => {
    captureUTMParams(new URLSearchParams(window.location.search));
  }, []);

  return null;
}
