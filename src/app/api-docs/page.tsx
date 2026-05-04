"use client";

import { useEffect, useRef, useState } from "react";

declare global {
  interface Window {
    SwaggerUIBundle?: (cfg: Record<string, unknown>) => unknown;
  }
}

const SWAGGER_VERSION = "5.17.14";

export default function ApiDocsPage() {
  const inited = useRef(false);
  const [loaded, setLoaded] = useState(
    typeof window !== "undefined" && typeof window.SwaggerUIBundle === "function"
  );

  useEffect(() => {
    // Inject CSS once
    const cssId = "swagger-ui-css";
    if (!document.getElementById(cssId)) {
      const link = document.createElement("link");
      link.id = cssId;
      link.rel = "stylesheet";
      link.href = `https://unpkg.com/swagger-ui-dist@${SWAGGER_VERSION}/swagger-ui.css`;
      document.head.appendChild(link);
    }
    // Inject bundle (NOT the standalone preset — that one drags in the
    // download/topbar plugin which expects specActions on the spec store
    // and crashes when downloadConfig is dispatched before the spec loads).
    const scriptId = "swagger-ui-bundle";
    const existing = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (existing) {
      if (typeof window.SwaggerUIBundle === "function") setLoaded(true);
      else existing.addEventListener("load", () => setLoaded(true));
      return;
    }
    const script = document.createElement("script");
    script.id = scriptId;
    script.src = `https://unpkg.com/swagger-ui-dist@${SWAGGER_VERSION}/swagger-ui-bundle.js`;
    script.crossOrigin = "anonymous";
    script.onload = () => setLoaded(true);
    document.head.appendChild(script);
  }, []);

  useEffect(() => {
    if (!loaded || inited.current) return;
    if (typeof window.SwaggerUIBundle !== "function") return;
    inited.current = true;
    window.SwaggerUIBundle({
      url: "/api/openapi.json",
      dom_id: "#swagger-ui",
      deepLinking: true,
      tryItOutEnabled: true,
      // No `presets`, no `plugins` — defaults are fine and avoid the
      // standalone-preset crash about C.specActions being undefined.
    });
  }, [loaded]);

  return (
    <div
      id="swagger-ui"
      style={{
        background: "#fafafa",
        minHeight: "100vh",
        color: "#111",
        padding: "12px 0",
      }}
    />
  );
}
