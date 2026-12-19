import React, { useState } from "react";
import { Participant, AdministratorConfig } from "../types/game";
import {
  X,
  Download,
  Globe,
  Check,
  Copy,
  ExternalLink,
  Loader2,
  FolderUp,
  WifiOff,
  Sparkles,
  AlertCircle,
} from "lucide-react";

interface PublishStandaloneModalProps {
  isOpen: boolean;
  onClose: () => void;
  participants: Participant[];
  admin: AdministratorConfig;
  timerDuration: number;
}

interface HostingOption {
  id: string;
  name: string;
  badge: string;
  url: string;
  description: string;
}

const HOSTING_OPTIONS: HostingOption[] = [
  {
    id: "netlify",
    name: "Netlify Drop",
    badge: "Arrastrar y soltar",
    url: "https://app.netlify.com/drop",
    description:
      "Crea una carpeta con el archivo index.html descargado, arrástrala a la pantalla y obtén un enlace público en segundos sin usar Git.",
  },
  {
    id: "tiiny",
    name: "Tiiny.host",
    badge: "Sube el archivo directo",
    url: "https://tiiny.host",
    description:
      "Sube el archivo index.html (o en un .zip) directamente desde tu computador para publicarlo gratis sin repositorio.",
  },
  {
    id: "cloudflare",
    name: "Cloudflare Pages",
    badge: "Carga directa",
    url: "https://dash.cloudflare.com",
    description:
      "En Workers & Pages → Crear → Pages → Subir activos, selecciona la carpeta con index.html sin conectar GitHub.",
  },
];

function buildOfflineStandaloneHtml(
  includeState: boolean,
  state: {
    participants: Participant[];
    admin: AdministratorConfig;
    timerDuration: number;
  }
): string | null {
  // Only valid when running from an already-bundled standalone HTML file (inline module script)
  const scripts = Array.from(document.querySelectorAll("script"));
  const hasDevViteClient = scripts.some((s) =>
    (s.getAttribute("src") || "").includes("/@vite/client")
  );
  if (hasDevViteClient) {
    return null;
  }

  const clone = document.documentElement.cloneNode(true) as HTMLElement;
  const rootEl = clone.querySelector("#root");
  if (rootEl) {
    rootEl.innerHTML = "";
  }

  const existingPreload = clone.querySelector("#qqsm-preloaded-state");
  if (existingPreload) {
    existingPreload.remove();
  }

  if (includeState) {
    const head = clone.querySelector("head");
    if (head) {
      const script = document.createElement("script");
      script.id = "qqsm-preloaded-state";
      const safeJson = JSON.stringify(state).replace(/</g, "\\u003c");
      script.textContent = `window.__QQSM_PRELOADED_STATE__ = ${safeJson};`;
      head.appendChild(script);
    }
  }

  return `<!doctype html>\n${clone.outerHTML}`;
}

export const PublishStandaloneModal: React.FC<PublishStandaloneModalProps> = ({
  isOpen,
  onClose,
  participants,
  admin,
  timerDuration,
}) => {
  const [includeState, setIncludeState] = useState<boolean>(true);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);
  const [downloadSuccess, setDownloadSuccess] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!isOpen) return null;

  const triggerDownload = (htmlContent: string) => {
    const blob = new Blob([htmlContent], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "index.html";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDownloadStandalone = async () => {
    setIsDownloading(true);
    setErrorMessage(null);
    setDownloadSuccess(false);

    const payloadState = {
      participants,
      admin,
      timerDuration,
    };

    try {
      const response = await fetch("/api/export-standalone", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          includeState,
          state: includeState ? payloadState : undefined,
        }),
      });

      const contentType = response.headers.get("content-type") || "";
      if (response.ok && contentType.includes("text/html")) {
        const html = await response.text();
        triggerDownload(html);
        setDownloadSuccess(true);
        return;
      }

      // Fallback when running statically without the Node server (e.g., already published or offline)
      const offlineHtml = buildOfflineStandaloneHtml(includeState, payloadState);
      if (offlineHtml) {
        triggerDownload(offlineHtml);
        setDownloadSuccess(true);
        return;
      }

      throw new Error("No se pudo generar el archivo HTML desde el servidor.");
    } catch {
      const offlineHtml = buildOfflineStandaloneHtml(includeState, payloadState);
      if (offlineHtml) {
        triggerDownload(offlineHtml);
        setDownloadSuccess(true);
      } else {
        setErrorMessage(
          "No se pudo descargar el archivo en este momento. Intenta nuevamente en unos segundos."
        );
      }
    } finally {
      setIsDownloading(false);
    }
  };

  const handleCopyUrl = async (id: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Clipboard may be restricted in some iframe contexts
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-[#071124]/95 border border-cyan-500/30 rounded-3xl shadow-[0_0_50px_rgba(6,182,212,0.2)] text-slate-100">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 sm:px-6 py-4 bg-[#071124]/95 border-b border-white/10 backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-cyan-500/30 to-blue-600/30 border border-cyan-400/40 flex items-center justify-center">
              <Globe className="w-5 h-5 text-cyan-300" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-white leading-tight">
                Publicar Sin Repositorio
              </h2>
              <p className="text-xs text-blue-200/70">
                Descarga un único archivo <span className="font-mono text-cyan-300">index.html</span> listo para subir o abrir offline
              </p>
            </div>
          </div>

          <button
            id="btn-close-publish-modal"
            onClick={onClose}
            aria-label="Cerrar ventana de publicación"
            className="p-2 rounded-full bg-white/5 hover:bg-white/15 border border-white/10 text-slate-300 hover:text-white transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-5">
          {/* Step 1: Download Single HTML File */}
          <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-cyan-950/60 via-slate-900/70 to-blue-950/60 border border-cyan-400/30 space-y-4">
            <div className="flex items-start gap-3">
              <span className="w-7 h-7 rounded-xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 font-black text-xs flex items-center justify-center shrink-0 mt-0.5">
                1
              </span>
              <div className="flex-1">
                <h3 className="text-sm sm:text-base font-black text-white">
                  Descarga la página completa en un solo archivo
                </h3>
                <p className="text-xs text-blue-200/80 mt-1 leading-relaxed">
                  Todo el juego (banco de preguntas, ruleta, música de suspenso, voz, Excel y rankings) se empaqueta dentro de un único <span className="font-mono text-cyan-300">index.html</span> sin dependencias externas ni servidor.
                </p>
              </div>
            </div>

            {/* Include current state toggle */}
            <label className="flex items-start gap-3 p-3 rounded-xl bg-white/5 border border-white/10 hover:border-cyan-400/30 cursor-pointer transition-all">
              <input
                type="checkbox"
                checked={includeState}
                onChange={(e) => setIncludeState(e.target.checked)}
                className="mt-1 w-4 h-4 rounded accent-cyan-500 cursor-pointer"
              />
              <div className="flex-1 text-left">
                <div className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                  Incluir mi configuración actual precargada
                </div>
                <p className="text-[11px] text-blue-200/70 mt-0.5">
                  {participants.length} participante{participants.length === 1 ? "" : "s"} • Moderador:{" "}
                  <span className="text-cyan-200 font-semibold">{admin.name}</span> • Tiempo:{" "}
                  <span className="text-cyan-200 font-semibold">
                    {timerDuration === 0 ? "Sin límite" : `${timerDuration}s`}
                  </span>
                </p>
              </div>
            </label>

            {errorMessage && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-500/15 border border-rose-400/30 text-xs text-rose-200">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{errorMessage}</span>
              </div>
            )}

            {downloadSuccess && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-xs text-emerald-200">
                <Check className="w-4 h-4 shrink-0 text-emerald-400" />
                <span>
                  ¡Archivo <span className="font-mono font-bold">index.html</span> descargado! Ya puedes subirlo a cualquiera de los servicios de abajo o abrirlo en tu navegador.
                </span>
              </div>
            )}

            <button
              id="btn-download-standalone-html"
              onClick={handleDownloadStandalone}
              disabled={isDownloading}
              className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 hover:from-cyan-400 hover:to-blue-500 disabled:opacity-60 text-white font-black text-sm tracking-wide shadow-[0_0_25px_rgba(6,182,212,0.35)] border border-cyan-300/40 transition-all active:scale-[0.99] flex items-center justify-center gap-2.5 cursor-pointer"
            >
              {isDownloading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Empaquetando página independiente...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  Descargar Página Lista (index.html)
                </>
              )}
            </button>
          </div>

          {/* Step 2: Zero-Repository Publishing Options */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-xl bg-blue-500/20 border border-blue-400/40 text-blue-300 font-black text-xs flex items-center justify-center shrink-0">
                2
              </span>
              <h3 className="text-sm sm:text-base font-black text-white flex items-center gap-2">
                <FolderUp className="w-4 h-4 text-cyan-400" />
                Publícala gratis sin Git ni repositorio
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              {HOSTING_OPTIONS.map((option) => (
                <div
                  key={option.id}
                  className="p-3.5 rounded-2xl bg-white/5 border border-white/10 hover:border-cyan-400/30 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-black text-white">{option.name}</span>
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-cyan-500/15 text-cyan-300 border border-cyan-400/25">
                        {option.badge}
                      </span>
                    </div>
                    <p className="text-xs text-blue-200/75 leading-relaxed">
                      {option.description}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => handleCopyUrl(option.id, option.url)}
                      title="Copiar enlace"
                      className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-slate-200 transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedId === option.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          Copiado
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copiar URL
                        </>
                      )}
                    </button>
                    <a
                      href={option.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/40 text-xs font-bold text-cyan-200 hover:text-white transition-all flex items-center gap-1.5"
                    >
                      Abrir
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              ))}

              {/* Offline Mode Card */}
              <div className="p-3.5 rounded-2xl bg-emerald-950/30 border border-emerald-500/25 flex items-start gap-3">
                <div className="p-2 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 shrink-0">
                  <WifiOff className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs sm:text-sm font-black text-emerald-200">
                    También funciona 100% sin internet (Local)
                  </h4>
                  <p className="text-xs text-emerald-100/75 mt-0.5 leading-relaxed">
                    Si vas a presentar la trivia en un salón o reunión, solo haz doble clic sobre el archivo <span className="font-mono text-emerald-200">index.html</span> descargado para abrirlo directamente en Chrome o Edge.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
