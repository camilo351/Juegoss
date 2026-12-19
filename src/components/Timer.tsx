import React, { useEffect, useRef } from "react";
import { soundEngine } from "../services/soundEngine";
import { Clock, Play, Pause, Plus, Settings2 } from "lucide-react";

interface TimerProps {
  timeLeft: number;
  totalTime?: number;
  isPaused?: boolean;
  onTimeExpired: () => void;
  onTogglePause?: () => void;
  onAddExtraTime?: (seconds: number) => void;
  onOpenSettings?: () => void;
}

export const Timer: React.FC<TimerProps> = ({
  timeLeft,
  totalTime = 90,
  isPaused = false,
  onTimeExpired,
  onTogglePause,
  onAddExtraTime,
  onOpenSettings,
}) => {
  const expiredHandledRef = useRef(false);
  const isUnlimited = totalTime === 0;

  useEffect(() => {
    if (isUnlimited) return;

    if (timeLeft <= 0 && !expiredHandledRef.current) {
      expiredHandledRef.current = true;
      onTimeExpired();
    } else if (timeLeft > 0) {
      expiredHandledRef.current = false;
    }

    // Play tick sound in tense seconds (last 20 seconds, or last 25% of time)
    const tickThreshold = Math.min(20, Math.max(5, Math.floor(totalTime * 0.25)));
    if (!isPaused && timeLeft > 0 && timeLeft <= tickThreshold) {
      const isUrgent = timeLeft <= Math.min(10, Math.max(3, Math.floor(totalTime * 0.12)));
      soundEngine.playTimerTick(isUrgent);
    }
  }, [timeLeft, isPaused, onTimeExpired, isUnlimited, totalTime]);

  // Color calculation based on remaining time
  const progressRatio = isUnlimited ? 1 : Math.max(0, Math.min(1, timeLeft / Math.max(1, totalTime)));
  const isUrgent = !isUnlimited && timeLeft <= Math.min(15, Math.max(5, Math.floor(totalTime * 0.2)));
  const isWarning = !isUnlimited && timeLeft <= Math.floor(totalTime * 0.45) && !isUrgent;

  const strokeColor = isUnlimited
    ? "#06B6D4" // cyan
    : isUrgent
    ? "#EF4444" // red
    : isWarning
    ? "#F59E0B" // amber
    : "#10B981"; // emerald

  // SVG Circular math
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = isUnlimited ? 0 : circumference - progressRatio * circumference;

  return (
    <div className="flex items-center gap-2.5 sm:gap-3 bg-white/10 border border-white/20 backdrop-blur-md px-3 sm:px-4 py-1.5 sm:py-2 rounded-2xl shadow-[0_0_20px_rgba(0,0,0,0.25)]">
      {/* Dial SVG */}
      <div className="relative w-11 h-11 sm:w-12 sm:h-12 flex items-center justify-center shrink-0">
        <svg className="w-11 h-11 sm:w-12 sm:h-12 -rotate-90 transform" viewBox="0 0 60 60">
          {/* Background circle */}
          <circle
            cx="30"
            cy="30"
            r={radius}
            stroke="rgba(255, 255, 255, 0.12)"
            strokeWidth="4"
            fill="transparent"
          />
          {/* Active progress circle */}
          <circle
            cx="30"
            cy="30"
            r={radius}
            stroke={strokeColor}
            strokeWidth="4"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            fill="transparent"
            className="transition-all duration-1000 ease-linear shadow-[0_0_10px_currentColor]"
          />
        </svg>

        {/* Center number / symbol */}
        <div className="absolute inset-0 flex items-center justify-center flex-col">
          {isUnlimited ? (
            <span className="font-mono font-black text-xl leading-none text-cyan-300">
              ♾️
            </span>
          ) : (
            <>
              <span
                className={`font-mono font-black text-sm sm:text-base leading-none ${
                  isUrgent
                    ? "text-red-400 animate-pulse scale-110"
                    : isWarning
                    ? "text-orange-400 font-bold"
                    : "text-blue-300 font-bold"
                }`}
              >
                {timeLeft}
              </span>
              <span className="text-[7px] uppercase tracking-tighter text-blue-200/60 font-semibold">seg</span>
            </>
          )}
        </div>
      </div>

      {/* Info label & status */}
      <div className="flex flex-col">
        <div className="flex items-center gap-1.5">
          <Clock className={`w-3.5 h-3.5 ${isUrgent ? "text-red-400 animate-bounce" : isPaused ? "text-amber-400" : "text-blue-400"}`} />
          <span className="text-[11px] font-bold uppercase tracking-wider text-white">
            {isPaused ? "Pausado" : isUnlimited ? "Tiempo Libre" : isUrgent ? "¡Crítico!" : "Tiempo"}
          </span>
        </div>
        <div className="text-[10px] text-blue-200/70 font-mono font-medium">
          {isUnlimited ? "Sin límite" : `${timeLeft} / ${totalTime}s`}
        </div>
      </div>

      {/* Interactive Quick Buttons for Moderator */}
      <div className="flex items-center gap-1 ml-1 pl-2 border-l border-white/15">
        {onTogglePause && !isUnlimited && (
          <button
            onClick={onTogglePause}
            title={isPaused ? "Reanudar cronómetro" : "Pausar cronómetro (Moderador)"}
            className={`p-1.5 rounded-lg border transition-all ${
              isPaused
                ? "bg-amber-500/20 border-amber-400/50 text-amber-300 hover:bg-amber-500/40 animate-pulse"
                : "bg-white/5 border-white/10 text-slate-300 hover:bg-white/15 hover:text-white"
            }`}
          >
            {isPaused ? <Play className="w-3.5 h-3.5 fill-current" /> : <Pause className="w-3.5 h-3.5 fill-current" />}
          </button>
        )}

        {onAddExtraTime && !isUnlimited && (
          <button
            onClick={() => onAddExtraTime(15)}
            title="Añadir +15 segundos de prórroga"
            className="hidden sm:flex items-center gap-0.5 px-1.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/30 border border-cyan-400/30 text-cyan-200 text-[10px] font-mono font-bold transition-all"
          >
            <Plus className="w-2.5 h-2.5" />
            15s
          </button>
        )}

        {onOpenSettings && (
          <button
            onClick={onOpenSettings}
            title="Ajustar tiempo o administrador"
            className="p-1.5 rounded-lg bg-white/5 border border-white/10 text-slate-400 hover:text-cyan-300 hover:bg-white/15 transition-all"
          >
            <Settings2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};

