import React from "react";
import { Question, GameStage } from "../types/game";
import { Check, Flame, Zap } from "lucide-react";

interface QuestionCardProps {
  question: Question;
  selectedOptionIndex: number | null;
  stage: GameStage;
  eliminatedOptions?: number[]; // deprecated
  currentLevel: number;
  currentPrize: number;
  streak?: number;
  onSelectOption: (index: number) => void;
}

const OPTION_LETTERS = ["A", "B", "C", "D"];

export const QuestionCard: React.FC<QuestionCardProps> = ({
  question,
  selectedOptionIndex,
  stage,
  currentLevel,
  currentPrize,
  streak = 0,
  onSelectOption,
}) => {
  const isLocked = stage === "LOCKED_IN" || stage === "REVEALING_CORRECT" || stage === "REVEALING_WRONG";
  const isRevealing = stage === "REVEALING_CORRECT" || stage === "REVEALING_WRONG";

  return (
    <div className="flex-1 w-full max-w-3xl flex flex-col gap-4 items-center">
      {/* Category, Level Header & Streak Pill */}
      <div className="flex flex-wrap items-center justify-between gap-2 w-full px-2">
        <div className="flex items-center gap-2">
          <span className="px-3.5 py-1 bg-cyan-500/20 border border-cyan-400/30 rounded-full text-cyan-300 text-xs font-bold uppercase tracking-wider backdrop-blur-md">
            Nivel {currentLevel} / 6
          </span>
          {question.questionNumber && (
            <span className="px-2.5 py-1 bg-amber-500/20 border border-amber-400/40 rounded-full text-amber-300 text-xs font-mono font-bold backdrop-blur-md">
              #{question.questionNumber}
            </span>
          )}
          <span className="px-3.5 py-1 bg-white/10 border border-white/20 rounded-full text-blue-200 text-xs font-semibold backdrop-blur-md">
            {question.category}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Consecutive Streak Badge */}
          {streak > 0 && (
            <div className="flex items-center gap-1.5 px-3.5 py-1 bg-gradient-to-r from-amber-500/20 via-orange-500/20 to-red-500/20 border border-amber-400/50 rounded-full text-amber-300 text-xs font-bold shadow-[0_0_15px_rgba(245,158,11,0.35)] backdrop-blur-md animate-pulse">
              <Flame className="w-4 h-4 text-orange-400 fill-amber-400" />
              <span>
                Racha: <strong className="font-mono text-amber-200">{streak}x</strong>{" "}
                {streak >= 3 ? "¡Imparable!" : "aciertos"}
              </span>
            </div>
          )}

          <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md border border-white/20 px-3.5 py-1 rounded-full shadow-sm">
            <span className="text-xs text-blue-200/70">Puntos acumulados:</span>
            <span className="text-sm font-black text-amber-300 font-mono">
              {typeof currentPrize === "number" && !isNaN(currentPrize) ? Number(currentPrize.toFixed(1)) : 0} pts
            </span>
          </div>
        </div>
      </div>

      {/* Main Question Frosted Glass Box */}
      <div className="relative w-full">
        <div className="relative w-full bg-blue-900/40 backdrop-blur-xl border border-white/20 rounded-3xl sm:rounded-[36px] p-6 sm:p-10 shadow-[0_0_40px_rgba(30,58,138,0.25)] text-center flex flex-col items-center justify-center min-h-[150px] overflow-hidden">
          {/* Top subtle blue glow line */}
          <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-blue-400 to-transparent"></div>

          {/* Glowing badge */}
          <div className="flex items-center gap-1.5 text-blue-400 text-xs font-bold uppercase tracking-[0.25em] mb-2">
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span>Selecciona tu respuesta directamente</span>
          </div>

          <h2 className="text-xl sm:text-2xl md:text-3xl font-semibold text-white leading-relaxed tracking-normal max-w-2xl">
            {question.question}
          </h2>
        </div>
      </div>

      {/* 4 Options Grid (2x2) with Frosted Glass */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 w-full">
        {question.options.map((optionText, index) => {
          const isSelected = selectedOptionIndex === index;
          const isCorrect = question.correctAnswerIndex === index;

          let btnStyle =
            "bg-white/5 backdrop-blur-md border-white/20 text-white hover:border-cyan-400 hover:bg-white/10 hover:shadow-[0_0_20px_rgba(6,182,212,0.25)] active:scale-[0.99] cursor-pointer";
          let letterStyle = "text-cyan-400";

          if (isRevealing) {
            if (isCorrect) {
              btnStyle =
                "bg-emerald-500/30 border-emerald-400 text-white shadow-[0_0_25px_rgba(16,185,129,0.45)] scale-[1.02] animate-pulse";
              letterStyle = "text-emerald-300";
            } else if (isSelected) {
              btnStyle =
                "bg-rose-500/30 border-rose-400 text-white shadow-[0_0_25px_rgba(244,63,94,0.45)]";
              letterStyle = "text-rose-300";
            }
          } else if (isSelected) {
            if (isLocked) {
              btnStyle =
                "bg-yellow-500/30 border-yellow-400 text-white shadow-[0_0_25px_rgba(234,179,8,0.5)] animate-pulse";
              letterStyle = "text-yellow-300";
            } else {
              btnStyle =
                "bg-cyan-600/30 border-cyan-400 text-white shadow-[0_0_20px_rgba(6,182,212,0.35)] scale-[1.01]";
              letterStyle = "text-cyan-300 font-black";
            }
          }

          return (
            <button
              id={`btn-option-${OPTION_LETTERS[index]}`}
              key={index}
              disabled={isLocked}
              onClick={() => onSelectOption(index)}
              className={`group relative flex items-center gap-3.5 p-5 rounded-2xl border transition-all text-left font-medium overflow-hidden ${btnStyle}`}
            >
              {/* Option Letter Tag */}
              <span
                className={`font-black text-lg sm:text-xl shrink-0 transition-colors ${letterStyle}`}
              >
                {OPTION_LETTERS[index]}:
              </span>

              {/* Option Text */}
              <span className="text-base sm:text-lg flex-1 leading-snug">
                {optionText}
              </span>

              {/* Status Icons / Glowing indicator */}
              {isSelected && !isRevealing && (
                <div className="w-3 h-3 bg-amber-400 rounded-full animate-ping shrink-0 shadow-[0_0_10px_rgba(251,191,36,0.8)]"></div>
              )}
              {isRevealing && isCorrect && (
                <Check className="w-6 h-6 text-emerald-300 shrink-0 animate-bounce" />
              )}
            </button>
          );
        })}
      </div>

      {/* Lock-in Verification Alert Banner */}
      {isLocked && !isRevealing && (
        <div className="w-full bg-yellow-500/15 border border-yellow-400/40 p-3 rounded-2xl text-center text-xs text-yellow-200 backdrop-blur-md animate-pulse flex items-center justify-center gap-2 shadow-lg">
          <div className="w-2 h-2 rounded-full bg-yellow-400 animate-ping"></div>
          <span className="font-bold">Respuesta fijada. Comprobando con la normativa regulatoria...</span>
        </div>
      )}

      {/* Explanation Banner (when revealed) */}
      {isRevealing && question.explanation && (
        <div className="w-full bg-white/10 backdrop-blur-md border border-cyan-400/40 p-4 rounded-2xl text-center text-xs text-blue-100 animate-in fade-in duration-300 shadow-md">
          <span className="font-bold text-cyan-300 mr-1.5">💡 Fundamento Normativo:</span>
          {question.explanation}
        </div>
      )}
    </div>
  );
};


