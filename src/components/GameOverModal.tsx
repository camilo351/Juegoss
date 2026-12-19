import React, { useEffect } from "react";
import { Participant } from "../types/game";
import { soundEngine } from "../services/soundEngine";
import confetti from "canvas-confetti";
import {
  Trophy,
  RotateCcw,
  Sparkles,
  Zap,
  Users,
} from "lucide-react";

interface GameOverModalProps {
  isOpen: boolean;
  outcome: "victory" | "walkaway" | "eliminated" | "timeout";
  pointsWon: number;
  basePoints: number;
  speedBonusPoints: number;
  levelReached: number;
  participant: Participant;
  correctAnswersCount: number;
  lifelinesUsedCount: number;
  onPlayAgain: () => void;
  onOpenRoulette: () => void;
  onOpenLeaderboard: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  isOpen,
  outcome,
  pointsWon,
  basePoints,
  speedBonusPoints,
  levelReached,
  participant,
  correctAnswersCount,
  lifelinesUsedCount,
  onPlayAgain,
  onOpenRoulette,
  onOpenLeaderboard,
}) => {
  useEffect(() => {
    if (isOpen) {
      if (outcome === "victory") {
        soundEngine.playVictoryGrandFanfare();
        // Fire burst confetti
        confetti({
          particleCount: 150,
          spread: 90,
          origin: { y: 0.5 },
          colors: ["#38BDF8", "#FBBF24", "#FDE68A", "#10B981", "#3B82F6", "#FFFFFF"],
        });
        const timer = setTimeout(() => {
          confetti({
            particleCount: 100,
            angle: 60,
            spread: 55,
            origin: { x: 0 },
          });
          confetti({
            particleCount: 100,
            angle: 120,
            spread: 55,
            origin: { x: 1 },
          });
        }, 600);
        return () => clearTimeout(timer);
      } else if (outcome === "walkaway") {
        soundEngine.playCorrect();
      }
    }
  }, [isOpen, outcome]);

  if (!isOpen) return null;

  const isVictory = outcome === "victory";
  const isWalkaway = outcome === "walkaway";

  const safePointsWon = typeof pointsWon === "number" && !isNaN(pointsWon) ? pointsWon : 0;
  const safeBasePoints = typeof basePoints === "number" && !isNaN(basePoints) ? basePoints : 0;
  const safeSpeedBonus = typeof speedBonusPoints === "number" && !isNaN(speedBonusPoints) ? speedBonusPoints : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#030712]/85 backdrop-blur-xl animate-in fade-in duration-300">
      <div className="relative w-full max-w-lg bg-[#050b18]/95 border border-white/25 rounded-3xl shadow-[0_0_60px_rgba(14,165,233,0.5)] overflow-hidden flex flex-col text-center p-6 sm:p-8 animate-in zoom-in-95 duration-200 backdrop-blur-2xl">
        {/* Glow backdrop orb */}
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-72 h-72 bg-cyan-600/30 rounded-full blur-[100px] pointer-events-none"></div>

        {/* Big Icon */}
        <div className="mx-auto mb-3">
          {isVictory ? (
            <div className="w-20 h-20 rounded-3xl bg-white/10 border border-amber-400/50 backdrop-blur-md flex items-center justify-center text-4xl shadow-[0_0_30px_rgba(251,191,36,0.5)] animate-bounce">
              👑
            </div>
          ) : isWalkaway ? (
            <div className="w-20 h-20 rounded-3xl bg-white/10 border border-emerald-400/50 backdrop-blur-md flex items-center justify-center text-4xl shadow-[0_0_30px_rgba(16,185,129,0.4)]">
              🎯
            </div>
          ) : (
            <div className="w-20 h-20 rounded-3xl bg-white/10 border border-white/20 backdrop-blur-md flex items-center justify-center text-4xl shadow-xl">
              ⚡
            </div>
          )}
        </div>

        {/* Title */}
        <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-white via-cyan-100 to-cyan-300 mb-1">
          {isVictory
            ? "¡ERES GRAN CAMPEÓN SMART!"
            : isWalkaway
            ? "¡RETIRO EXITOSO!"
            : outcome === "timeout"
            ? "¡TIEMPO AGOTADO!"
            : "¡FIN DE LA PARTIDA!"}
        </h2>

        <p className="text-xs sm:text-sm text-blue-200/80 max-w-sm mx-auto mb-4">
          {isVictory
            ? `¡Increíble desempeño, ${participant.name}! Respondiste las 6 preguntas regulatorias con máxima rapidez y conquistaste el ranking.`
            : isWalkaway
            ? `¡Excelente decisión, ${participant.name}! Aseguraste tus puntos base y bono de velocidad.`
            : `Buen intento, ${participant.name}. Caes a la zona segura y aseguras tus puntos garantizados.`}
        </p>

        {/* Points Box */}
        <div className="w-full bg-white/10 border border-white/20 rounded-2xl p-5 my-2 backdrop-blur-md shadow-[0_0_25px_rgba(0,0,0,0.3)] flex flex-col items-center">
          <span className="text-[11px] uppercase tracking-widest font-black text-amber-400">
            Puntuación Final Obtenida
          </span>
          <span className="text-3xl sm:text-4xl font-black text-amber-300 font-mono tracking-tight my-1 drop-shadow-[0_0_10px_rgba(251,191,36,0.6)]">
            {Number(safePointsWon.toFixed(1))} <span className="text-lg text-cyan-200">pts</span>
          </span>

          <div className="flex items-center gap-3 text-xs text-blue-200/90 font-mono mt-1">
            <span className="text-cyan-300 font-bold">{safeBasePoints} pts base</span>
            <span>+</span>
            <span className="text-amber-300 font-bold flex items-center gap-0.5">
              <Zap className="w-3 h-3 text-amber-400" />
              {Number(safeSpeedBonus.toFixed(1))} pts bono velocidad
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-blue-200/80 font-medium mt-2">
            <span>Concursante:</span>
            <span className="text-white font-bold">{participant.avatar} {participant.name}</span>
          </div>
        </div>

        {/* Session Stats Breakdown */}
        <div className="grid grid-cols-3 gap-2.5 my-4 w-full text-xs">
          <div className="p-3 bg-white/5 rounded-2xl border border-white/10 flex flex-col backdrop-blur-md">
            <span className="text-cyan-200/70 text-[10px] uppercase font-bold">Nivel Máximo</span>
            <span className="font-bold text-white text-sm mt-0.5">{levelReached}/6</span>
          </div>
          <div className="p-3 bg-white/5 rounded-2xl border border-white/10 flex flex-col backdrop-blur-md">
            <span className="text-cyan-200/70 text-[10px] uppercase font-bold">Aciertos</span>
            <span className="font-bold text-emerald-400 text-sm mt-0.5">{correctAnswersCount}</span>
          </div>
          <div className="p-3 bg-white/5 rounded-2xl border border-white/10 flex flex-col backdrop-blur-md">
            <span className="text-cyan-200/70 text-[10px] uppercase font-bold">Efectividad</span>
            <span className="font-bold text-cyan-300 text-sm mt-0.5">
              {Math.round((correctAnswersCount / Math.max(1, levelReached)) * 100)}%
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col gap-2.5 w-full mt-2">
          <button
            id="btn-play-again-same"
            onClick={onPlayAgain}
            className="w-full py-3.5 px-4 bg-gradient-to-r from-cyan-600 via-blue-600 to-indigo-600 hover:from-cyan-500 hover:to-blue-500 text-white font-black rounded-2xl text-base tracking-wide transition-all border border-cyan-400/40 shadow-[0_0_25px_rgba(6,182,212,0.4)] active:scale-95 flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-5 h-5" />
            Jugar de Nuevo
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              id="btn-open-roulette-next"
              onClick={onOpenRoulette}
              className="py-3 px-3 bg-white/10 hover:bg-white/20 text-white font-bold rounded-2xl text-xs sm:text-sm border border-white/20 transition-all flex items-center justify-center gap-1.5 backdrop-blur-md"
            >
              <Users className="w-4 h-4 text-cyan-400" />
              Siguiente Jugador
            </button>

            <button
              id="btn-view-stats-postgame"
              onClick={onOpenLeaderboard}
              className="py-3 px-3 bg-white/10 hover:bg-white/20 text-white font-bold rounded-2xl text-xs sm:text-sm border border-white/20 transition-all flex items-center justify-center gap-1.5 backdrop-blur-md"
            >
              <Trophy className="w-4 h-4 text-amber-400" />
              Ver Tabla
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
