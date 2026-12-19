import React from "react";
import { Participant, AdministratorConfig } from "../types/game";
import { AudioControls } from "./AudioControls";
import { Trophy, Users, RotateCcw, Sparkles, Target, Crown, Clock, Pause, Play, Globe } from "lucide-react";

interface HeaderProps {
  participant: Participant;
  currentLevel: number;
  accumulatedPrize: number;
  isGameActive: boolean;
  admin?: AdministratorConfig;
  timerDuration?: number;
  isTimerPaused?: boolean;
  onOpenRoulette: () => void;
  onOpenLeaderboard: () => void;
  onOpenAccuracyDashboard?: () => void;
  onOpenAdminSettings?: () => void;
  onOpenPublish?: () => void;
  onTogglePauseTimer?: () => void;
  onRestartGame: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  participant,
  currentLevel,
  accumulatedPrize,
  isGameActive,
  admin,
  timerDuration = 90,
  isTimerPaused = false,
  onOpenRoulette,
  onOpenLeaderboard,
  onOpenAccuracyDashboard,
  onOpenAdminSettings,
  onOpenPublish,
  onTogglePauseTimer,
  onRestartGame,
}) => {
  return (
    <header className="w-full bg-[#050b18]/70 border-b border-white/15 px-3 sm:px-6 py-2.5 sm:py-3 backdrop-blur-xl sticky top-0 z-40 shadow-[0_4px_30px_rgba(0,0,0,0.3)]">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
        {/* Left: Brand Logo & Title */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          <div className="relative flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-white/10 border border-white/25 backdrop-blur-md text-white font-black shadow-[0_0_15px_rgba(59,130,246,0.3)]">
            <span className="text-lg sm:text-xl">💰</span>
          </div>

          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <h1 className="text-sm sm:text-lg font-black tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-white via-blue-100 to-blue-400">
                QUIÉN QUIERE SER SMART
              </h1>
              <span className="hidden sm:inline bg-cyan-500/20 px-2.5 py-0.5 rounded-full border border-cyan-400/30 text-[9px] tracking-[0.2em] font-bold text-cyan-300">
                EDICIÓN SMART
              </span>
            </div>
            <div className="flex items-center gap-2 text-[10px] sm:text-[11px] text-blue-200/70">
              <span className="flex items-center gap-1 text-blue-300 font-medium">
                <Sparkles className="w-3 h-3 text-blue-400" /> Asiento Caliente
              </span>
            </div>
          </div>
        </div>

        {/* Center: Active Participant & Administrator Badges */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Active Contestant */}
          <div className="flex items-center gap-2 bg-white/10 border border-white/20 backdrop-blur-md px-3 py-1.5 rounded-full shadow-[0_0_15px_rgba(0,0,0,0.2)]">
            <span className="text-base sm:text-lg">{participant.avatar}</span>
            <div className="flex flex-col">
              <span className="text-[8px] uppercase font-bold text-blue-300/80 tracking-wider leading-tight">
                En Asiento
              </span>
              <span className="text-xs font-black text-white max-w-[90px] sm:max-w-[120px] truncate leading-tight">
                {participant.name}
              </span>
            </div>

            <button
              id="btn-header-open-roulette"
              onClick={onOpenRoulette}
              title="Sorteo en la Ruleta"
              className="ml-1 p-1 bg-blue-500/20 hover:bg-blue-500 border border-blue-400/30 text-blue-300 hover:text-white rounded-full transition-all shadow-sm"
            >
              <Users className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Administrator Badge (Clickable to select/change admin & time) */}
          {admin && onOpenAdminSettings && (
            <button
              id="btn-header-open-admin-settings"
              onClick={onOpenAdminSettings}
              title="Panel del Administrador & Tiempo: Haz clic para escoger moderador o cambiar tiempo"
              className="flex items-center gap-1.5 bg-gradient-to-r from-cyan-950/60 to-blue-950/60 hover:from-cyan-900/80 hover:to-blue-900/80 border border-cyan-400/40 backdrop-blur-md px-2.5 sm:px-3 py-1.5 rounded-full shadow-sm transition-all active:scale-95 group"
            >
              <span className="text-sm">{admin.avatar || "👑"}</span>
              <div className="flex flex-col text-left">
                <span className="text-[8px] uppercase font-bold text-cyan-300 tracking-wider flex items-center gap-1 leading-tight">
                  <Crown className="w-2.5 h-2.5 text-cyan-400" />
                  Admin / Mod
                </span>
                <span className="text-[11px] font-bold text-white max-w-[85px] sm:max-w-[110px] truncate leading-tight group-hover:text-cyan-200">
                  {admin.name}
                </span>
              </div>
            </button>
          )}

          {/* Timer Mode Badge */}
          {onOpenAdminSettings && (
            <button
              id="btn-header-timer-settings"
              onClick={onOpenAdminSettings}
              title={`Tiempo configurado: ${timerDuration === 0 ? "Sin límite" : `${timerDuration}s`}. Haz clic para cambiarlo.`}
              className={`hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border text-xs font-mono font-bold transition-all ${
                isTimerPaused
                  ? "bg-amber-500/20 border-amber-400/50 text-amber-300 animate-pulse"
                  : "bg-white/10 border-white/20 text-blue-200 hover:border-cyan-400/50"
              }`}
            >
              <Clock className="w-3 h-3 text-cyan-400" />
              <span>{timerDuration === 0 ? "Libre" : isTimerPaused ? "Pausado" : `${timerDuration}s`}</span>
            </button>
          )}
        </div>

        {/* Right: Controls (Accuracy Dashboard, Records, Audio, Restart) */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Accuracy Dashboard Dynamic Ranking Button */}
          {onOpenAccuracyDashboard && (
            <button
              id="btn-header-open-accuracy-dashboard"
              onClick={onOpenAccuracyDashboard}
              title="Ver Dashboard Dinámico de Aciertos & Precisión"
              className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 bg-gradient-to-r from-cyan-600/30 to-blue-600/30 hover:from-cyan-600 hover:to-blue-600 text-cyan-200 hover:text-white border border-cyan-400/40 rounded-full text-xs font-bold transition-all backdrop-blur-md shadow-sm active:scale-95"
            >
              <Target className="w-3.5 h-3.5 text-amber-300" />
              <span className="hidden sm:inline">Ranking Aciertos</span>
            </button>
          )}

          <AudioControls
            currentLevel={currentLevel}
            isGameActive={isGameActive}
            onOpenAdminSettings={onOpenAdminSettings}
          />

          <button
            id="btn-header-open-leaderboard"
            onClick={onOpenLeaderboard}
            title="Ver Historial & Estadísticas Generales"
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 bg-white/10 hover:bg-white/20 text-blue-200 border border-white/20 hover:border-blue-400/50 rounded-full text-xs font-bold transition-all backdrop-blur-md shadow-sm"
          >
            <Trophy className="w-3.5 h-3.5 text-yellow-400" />
            <span className="hidden sm:inline">Puntos</span>
          </button>

          {onOpenPublish && (
            <button
              id="btn-header-open-publish"
              onClick={onOpenPublish}
              title="Publicar página sin repositorio (descargar index.html único)"
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-200 hover:text-white border border-emerald-400/40 rounded-full text-xs font-bold transition-all backdrop-blur-md shadow-sm active:scale-95"
            >
              <Globe className="w-3.5 h-3.5 text-emerald-300" />
              <span className="hidden sm:inline">Publicar</span>
            </button>
          )}

          <button
            id="btn-header-restart"
            onClick={onRestartGame}
            title="Reiniciar partida"
            className="p-2 bg-white/10 hover:bg-white/20 text-blue-200 hover:text-white border border-white/15 rounded-full backdrop-blur-md transition-all shadow-sm"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};



