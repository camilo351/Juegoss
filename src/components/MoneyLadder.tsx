import React from "react";
import { LadderStep } from "../types/game";
import { POINT_LADDER } from "../data/defaultQuestions";
import { Shield, Trophy, CheckCircle2, ChevronRight, Zap } from "lucide-react";

interface MoneyLadderProps {
  currentLevel: number;
  securedMoney?: number;
  currentPrize?: number;
  totalPointsWon?: number;
  basePoints?: number;
  speedBonusPoints?: number;
}

export const MoneyLadder: React.FC<MoneyLadderProps> = ({
  currentLevel,
  totalPointsWon = 0,
  basePoints = 0,
  speedBonusPoints = 0,
}) => {
  const safeTotal = typeof totalPointsWon === "number" && !isNaN(totalPointsWon) ? totalPointsWon : 0;
  const safeBase = typeof basePoints === "number" && !isNaN(basePoints) ? basePoints : 0;
  const safeSpeed = typeof speedBonusPoints === "number" && !isNaN(speedBonusPoints) ? speedBonusPoints : 0;

  return (
    <div className="w-full lg:w-72 bg-white/10 border border-white/20 rounded-2xl p-3.5 shadow-2xl flex flex-col gap-2.5 backdrop-blur-md">
      {/* Header Points Summary */}
      <div className="bg-white/5 border border-white/10 rounded-xl p-2.5 flex items-center justify-between backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-cyan-400" />
          <div className="flex flex-col">
            <span className="text-[9px] uppercase font-bold text-cyan-300/70 tracking-wider">
              Pts Base
            </span>
            <span className="text-xs font-black text-cyan-300 font-mono">
              {safeBase} pts
            </span>
          </div>
        </div>

        <div className="h-6 w-px bg-white/10"></div>

        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-amber-400 animate-pulse" />
          <div className="flex flex-col text-right">
            <span className="text-[9px] uppercase font-bold text-amber-300/80 tracking-wider flex items-center gap-1 justify-end">
              Bono Velocidad
            </span>
            <span className="text-xs font-black text-amber-400 font-mono">
              +{Number(safeSpeed.toFixed(1))} pts
            </span>
          </div>
        </div>
      </div>

      {/* Total Score Badge */}
      <div className="bg-gradient-to-r from-blue-900/40 via-cyan-900/40 to-blue-900/40 border border-cyan-400/30 rounded-xl px-3 py-1.5 flex items-center justify-between">
        <span className="text-[10px] font-black uppercase tracking-wider text-cyan-200">
          Puntos Acumulados:
        </span>
        <span className="text-base font-black text-white font-mono drop-shadow-[0_0_8px_rgba(6,182,212,0.6)]">
          {Number(safeTotal.toFixed(1))} <span className="text-xs text-cyan-300">pts</span>
        </span>
      </div>

      {/* 6-tier ladder */}
      <div className="flex flex-col gap-1 overflow-y-auto max-h-[460px] pr-0.5">
        {POINT_LADDER.map((step) => {
          const isCurrent = step.level === currentLevel;
          const isPassed = step.level < currentLevel;
          const isSafe = step.isSafeHaven;

          return (
            <div
              key={step.level}
              className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                isCurrent
                  ? "bg-amber-400 text-slate-950 font-black scale-[1.02] shadow-[0_0_18px_rgba(251,191,36,0.5)] border border-amber-200"
                  : isPassed
                  ? "text-blue-200/40 border border-transparent bg-transparent"
                  : isSafe
                  ? "bg-cyan-500/20 text-cyan-300 border border-cyan-400/40"
                  : "bg-white/5 text-blue-100 hover:bg-white/10 border border-white/5"
              }`}
            >
              <div className="flex items-center gap-2">
                <span
                  className={`w-5 text-right font-mono text-[11px] ${
                    isCurrent
                      ? "text-slate-950 font-black"
                      : isSafe
                      ? "text-cyan-300 font-extrabold"
                      : isPassed
                      ? "text-blue-200/40"
                      : "text-blue-200/70"
                  }`}
                >
                  {step.level}
                </span>

                {isCurrent && (
                  <span className="text-slate-950 animate-bounce">
                    <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                )}

                {isPassed && (
                  <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400/80" />
                )}

                {isSafe && !isPassed && !isCurrent && (
                  <span className="text-[9px] px-1.5 py-0.2 bg-cyan-500/30 text-cyan-200 rounded border border-cyan-400/40">
                    SEGURO
                  </span>
                )}
              </div>

              <span
                className={`font-mono tracking-wide ${
                  isCurrent
                    ? "text-slate-950 text-sm font-black"
                    : isSafe
                    ? "text-cyan-300 font-black text-xs"
                    : isPassed
                    ? "text-blue-200/40"
                    : "text-white"
                }`}
              >
                {step.points} Pts
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
