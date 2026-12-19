import React, { useState, useEffect, useRef } from "react";
import {
  Volume2,
  VolumeX,
  Music,
  Sliders,
  X,
  Play,
  Pause,
  Bell,
  Plus,
  Minus,
  Settings2,
} from "lucide-react";
import { soundEngine } from "../services/soundEngine";

interface AudioControlsProps {
  currentLevel?: number;
  isGameActive?: boolean;
  onOpenAdminSettings?: () => void;
}

export const AudioControls: React.FC<AudioControlsProps> = ({
  currentLevel = 1,
  isGameActive = false,
  onOpenAdminSettings,
}) => {
  const [isMuted, setIsMuted] = useState(soundEngine.getMuted());
  const [masterVolume, setMasterVolume] = useState(soundEngine.getVolume());
  const [musicVolume, setMusicVolume] = useState(soundEngine.getMusicVolume());
  const [sfxVolume, setSfxVolume] = useState(soundEngine.getSfxVolume());
  const [isMusicActive, setIsMusicActive] = useState(soundEngine.getIsMusicPlaying());
  const [isPanelOpen, setIsPanelOpen] = useState(false);

  const panelRef = useRef<HTMLDivElement | null>(null);

  // Sync state via global audio change event
  useEffect(() => {
    const handleAudioEvent = (e: Event) => {
      const custom = e as CustomEvent;
      if (custom.detail) {
        setIsMuted(custom.detail.isMuted);
        setMasterVolume(custom.detail.masterVolume);
        setMusicVolume(custom.detail.musicVolume);
        setSfxVolume(custom.detail.sfxVolume);
        setIsMusicActive(custom.detail.isMusicPlaying);
      }
    };

    window.addEventListener("qqsm-audio-change", handleAudioEvent);
    return () => {
      window.removeEventListener("qqsm-audio-change", handleAudioEvent);
    };
  }, []);

  useEffect(() => {
    setIsMusicActive(soundEngine.getIsMusicPlaying());
  }, [isGameActive, currentLevel]);

  // Close panel if clicked outside, but prevent premature closure on touch or drag
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        setIsPanelOpen(false);
      }
    };

    if (isPanelOpen) {
      // Use mousedown with a small guard so slider release doesn't close
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isPanelOpen]);

  const toggleMute = () => {
    soundEngine.unlock();
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    soundEngine.setMuted(nextMuted);
  };

  const handleMasterVolumeChange = (val: number) => {
    soundEngine.unlock();
    const safe = Math.max(0, Math.min(1, Math.round(val * 100) / 100));
    setMasterVolume(safe);
    if (isMuted && safe > 0) {
      setIsMuted(false);
      soundEngine.setMuted(false);
    }
    soundEngine.setVolume(safe);
  };

  const handleMusicVolumeChange = (val: number) => {
    soundEngine.unlock();
    const safe = Math.max(0, Math.min(1, Math.round(val * 100) / 100));
    setMusicVolume(safe);
    soundEngine.setMusicVolume(safe);
    if (!isMusicActive && safe > 0) {
      soundEngine.startSuspenseMusic(currentLevel);
      setIsMusicActive(true);
    }
  };

  const handleSfxVolumeChange = (val: number) => {
    soundEngine.unlock();
    const safe = Math.max(0, Math.min(1, Math.round(val * 100) / 100));
    setSfxVolume(safe);
    soundEngine.setSfxVolume(safe);
  };

  const toggleMusic = () => {
    soundEngine.unlock();
    if (isMusicActive) {
      soundEngine.stopSuspenseMusic();
      setIsMusicActive(false);
    } else {
      soundEngine.startSuspenseMusic(currentLevel);
      setIsMusicActive(true);
    }
  };

  const handleTestStinger = () => {
    soundEngine.unlock();
    soundEngine.playQuestionIntro(currentLevel);
  };

  const handleTestSuspense = () => {
    soundEngine.unlock();
    soundEngine.previewSuspenseMusic(5000);
  };

  return (
    <div className="relative flex items-center" ref={panelRef}>
      {/* Header Quick Audio Pill */}
      <div className="flex items-center gap-1 bg-white/10 border border-white/20 backdrop-blur-md p-1 rounded-full shadow-[0_0_15px_rgba(0,0,0,0.2)]">
        {/* Toggle Music Play/Stop */}
        <button
          id="btn-toggle-suspense-music"
          onClick={toggleMusic}
          title={
            isMusicActive
              ? "Pausar música de suspenso Millonario"
              : "Activar música de suspenso Millonario"
          }
          className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full text-xs font-semibold tracking-wide transition-all backdrop-blur-md ${
            isMusicActive
              ? "bg-cyan-500/30 text-cyan-200 border border-cyan-400/50 shadow-[0_0_12px_rgba(6,182,212,0.4)]"
              : "bg-white/5 text-blue-200/70 hover:text-white border border-white/10"
          }`}
        >
          <Music className={`w-3.5 h-3.5 ${isMusicActive ? "animate-pulse text-cyan-400" : ""}`} />
          <span className="hidden sm:inline font-bold">
            {isMusicActive ? `Suspenso ${Math.round(musicVolume * 100)}%` : "Música"}
          </span>
          {isMusicActive && (
            <span className="flex items-center gap-0.5 ml-0.5">
              <span className="w-1 h-2 bg-cyan-400 animate-[bounce_0.8s_infinite]"></span>
              <span className="w-1 h-3 bg-cyan-400 animate-[bounce_0.6s_infinite_0.2s]"></span>
              <span className="w-1 h-2 bg-cyan-400 animate-[bounce_0.8s_infinite_0.4s]"></span>
            </span>
          )}
        </button>

        {/* Open Sound Settings Panel */}
        <button
          id="btn-open-sound-settings"
          onClick={() => setIsPanelOpen((prev) => !prev)}
          title="Configurar volumen de música de suspenso y efectos"
          className={`p-1.5 rounded-full transition-all border ${
            isPanelOpen
              ? "bg-cyan-500/30 text-white border-cyan-400/50"
              : isMuted
              ? "text-rose-400 hover:text-white border-transparent hover:bg-white/10"
              : "text-blue-300 hover:text-white border-transparent hover:bg-white/10"
          }`}
        >
          {isMuted ? (
            <VolumeX className="w-4 h-4 text-rose-400" />
          ) : (
            <Sliders className="w-4 h-4 text-cyan-300" />
          )}
        </button>
      </div>

      {/* POPUP: Dedicated Audio & Suspense Music Configuration Modal */}
      {isPanelOpen && (
        <div
          onMouseDown={(e) => e.stopPropagation()}
          className="absolute right-0 top-full mt-2.5 w-84 sm:w-96 bg-[#070e1e]/95 border border-cyan-500/40 rounded-3xl p-4 sm:p-5 shadow-[0_10px_40px_rgba(0,0,0,0.7)] backdrop-blur-2xl z-50 text-slate-100 animate-in fade-in zoom-in-95 duration-150"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-white/10 mb-3.5">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-300 shadow-sm">
                <Music className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-1.5">
                  Música de Suspenso & Audio
                </h4>
                <p className="text-[10px] text-blue-200/60 font-medium">
                  Banda sonora oficial ¿Quién Quiere Ser Millonario?
                </p>
              </div>
            </div>

            <button
              onClick={() => setIsPanelOpen(false)}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-4">
            {/* 1. SUSPENSE MUSIC VOLUME SLIDER & STEPPERS */}
            <div className="p-3 sm:p-3.5 rounded-2xl bg-gradient-to-b from-cyan-950/60 to-blue-950/40 border border-cyan-500/35 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-cyan-200 flex items-center gap-1.5">
                  <Music className="w-3.5 h-3.5 text-cyan-400" />
                  Música de Suspenso
                </span>
                <span className="text-xs font-mono font-black text-cyan-300 bg-cyan-950/80 px-2 py-0.5 rounded-lg border border-cyan-500/30">
                  {Math.round(musicVolume * 100)}%
                </span>
              </div>

              {/* Slider + Stepper Controls */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleMusicVolumeChange(musicVolume - 0.05)}
                  title="Reducir volumen de música"
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-cyan-200 active:scale-95 transition-all"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>

                <input
                  id="input-suspense-music-volume"
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={musicVolume}
                  onChange={(e) => handleMusicVolumeChange(parseFloat(e.target.value))}
                  className="flex-1 accent-cyan-400 h-2 bg-slate-900 rounded-lg cursor-pointer"
                />

                <button
                  type="button"
                  onClick={() => handleMusicVolumeChange(musicVolume + 0.05)}
                  title="Aumentar volumen de música"
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-cyan-200 active:scale-95 transition-all"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Presets and Play Button */}
              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={toggleMusic}
                  className={`px-3 py-1.5 rounded-xl text-[10px] font-bold transition-all flex items-center gap-1.5 ${
                    isMusicActive
                      ? "bg-cyan-500 text-slate-950 shadow-[0_0_12px_rgba(6,182,212,0.4)]"
                      : "bg-white/10 text-slate-300 hover:text-white hover:bg-white/20"
                  }`}
                >
                  {isMusicActive ? (
                    <Pause className="w-3 h-3 fill-current" />
                  ) : (
                    <Play className="w-3 h-3 fill-current" />
                  )}
                  {isMusicActive ? "Música Sonando" : "Activar Música"}
                </button>

                {/* Preset Chips */}
                <div className="flex gap-1">
                  {[
                    { label: "Mute", val: 0 },
                    { label: "25%", val: 0.25 },
                    { label: "50%", val: 0.5 },
                    { label: "75%", val: 0.75 },
                    { label: "100%", val: 1.0 },
                  ].map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => handleMusicVolumeChange(p.val)}
                      className={`px-1.5 py-1 rounded text-[9px] font-mono transition-all border ${
                        Math.abs(musicVolume - p.val) < 0.04
                          ? "bg-cyan-400/30 border-cyan-400/60 text-cyan-200 font-bold"
                          : "border-transparent text-slate-400 hover:text-white hover:bg-white/5"
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 2. SOUND EFFECTS VOLUME */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  <Bell className="w-3 h-3 text-blue-400" />
                  Efectos de Sonido (Stingers & Aciertos)
                </span>
                <span className="text-xs font-mono font-bold text-blue-200">
                  {Math.round(sfxVolume * 100)}%
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSfxVolumeChange(sfxVolume - 0.05)}
                  className="p-1 rounded bg-white/10 hover:bg-white/20 text-slate-200"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <input
                  id="input-sfx-volume"
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={sfxVolume}
                  onChange={(e) => handleSfxVolumeChange(parseFloat(e.target.value))}
                  className="flex-1 accent-blue-500 h-1.5 bg-slate-900 rounded-lg cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => handleSfxVolumeChange(sfxVolume + 0.05)}
                  className="p-1 rounded bg-white/10 hover:bg-white/20 text-slate-200"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* 3. MASTER VOLUME */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-300">
                  Volumen General del Juego
                </span>
                <span className="text-xs font-mono font-bold text-blue-200">
                  {isMuted ? "Silenciado" : `${Math.round(masterVolume * 100)}%`}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleMasterVolumeChange(masterVolume - 0.05)}
                  className="p-1 rounded bg-white/10 hover:bg-white/20 text-slate-200"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <input
                  id="input-master-volume"
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={isMuted ? 0 : masterVolume}
                  onChange={(e) => handleMasterVolumeChange(parseFloat(e.target.value))}
                  className="flex-1 accent-blue-400 h-1.5 bg-slate-900 rounded-lg cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => handleMasterVolumeChange(masterVolume + 0.05)}
                  className="p-1 rounded bg-white/10 hover:bg-white/20 text-slate-200"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Audio Action Buttons & Tests */}
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={toggleMute}
                className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                  isMuted
                    ? "bg-rose-500/20 text-rose-300 border border-rose-500/40"
                    : "bg-white/5 text-slate-300 hover:text-white border border-white/10"
                }`}
              >
                {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                <span>{isMuted ? "Quitar Silencio" : "Silenciar"}</span>
              </button>

              <button
                type="button"
                onClick={handleTestSuspense}
                title="Escuchar 5s de prueba de música de suspenso"
                className="py-2 px-3 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-200 text-xs font-bold transition-all flex items-center justify-center gap-1.5 border border-cyan-400/30"
              >
                <Music className="w-3.5 h-3.5 text-cyan-400" />
                <span>Probar Suspenso</span>
              </button>
            </div>

            {/* Open Admin Settings Tab if callback available */}
            {onOpenAdminSettings && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setIsPanelOpen(false);
                    onOpenAdminSettings();
                  }}
                  className="w-full py-1.5 px-3 rounded-xl bg-white/5 hover:bg-white/10 text-blue-200/80 hover:text-white text-[11px] font-semibold flex items-center justify-center gap-1.5 border border-white/10 transition-all"
                >
                  <Settings2 className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Configuración Completa en Panel de Control</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

