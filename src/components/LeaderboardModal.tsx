import React, { useState } from "react";
import { GameRecord, PersonalStats } from "../types/game";
import {
  Trophy,
  BarChart3,
  User,
  History,
  Clock,
  CheckCircle2,
  X,
  Sparkles,
  Shield,
  Medal,
  Flame,
  Award,
  Trash2,
} from "lucide-react";

interface LeaderboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  leaderboard: GameRecord[];
  personalStats: PersonalStats;
  recentGames: GameRecord[];
  onDeleteRecord?: (recordId: string) => void;
  onClearHistory?: () => void;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  isOpen,
  onClose,
  leaderboard,
  personalStats,
  recentGames,
  onDeleteRecord,
  onClearHistory,
}) => {
  const [activeTab, setActiveTab] = useState<"global" | "personal" | "history">("global");

  if (!isOpen) return null;

  // Calculate win rate
  const winRate =
    personalStats.totalQuestionsAnswered > 0
      ? Math.round(
          (personalStats.correctAnswersCount / personalStats.totalQuestionsAnswered) * 100
        )
      : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#050b18]/80 backdrop-blur-xl animate-in fade-in duration-200">
      <div className="relative w-full max-w-3xl bg-[#050b18]/90 border border-white/20 rounded-3xl shadow-[0_0_50px_rgba(30,58,138,0.4)] overflow-hidden flex flex-col max-h-[90vh] backdrop-blur-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/15 bg-white/5 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center text-xl shadow-[0_0_15px_rgba(59,130,246,0.3)] backdrop-blur-md">
              🏆
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-100 to-blue-300 tracking-wide">
                  Salón de la Fama & Estadísticas
                </h2>
                <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[10px] font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  Auto-guardado Activo
                </span>
              </div>
              <p className="text-xs text-blue-200/70">
                Récords mundiales, estadísticas personales e historial sincronizado automáticamente
              </p>
            </div>
          </div>

          <button
            id="btn-close-leaderboard"
            onClick={onClose}
            className="p-2 text-blue-200/70 hover:text-white rounded-xl hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex px-6 pt-3 border-b border-white/10 bg-white/[0.02] gap-2">
          <button
            id="btn-tab-global"
            onClick={() => setActiveTab("global")}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-black border-b-2 transition-all ${
              activeTab === "global"
                ? "border-blue-400 text-white bg-blue-500/15 rounded-t-xl"
                : "border-transparent text-blue-200/60 hover:text-white"
            }`}
          >
            <Trophy className="w-4 h-4 text-yellow-400" />
            Top Mundial
          </button>

          <button
            id="btn-tab-personal"
            onClick={() => setActiveTab("personal")}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-black border-b-2 transition-all ${
              activeTab === "personal"
                ? "border-blue-400 text-white bg-blue-500/15 rounded-t-xl"
                : "border-transparent text-blue-200/60 hover:text-white"
            }`}
          >
            <BarChart3 className="w-4 h-4 text-blue-400" />
            Mis Récords
          </button>

          <button
            id="btn-tab-history"
            onClick={() => setActiveTab("history")}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-black border-b-2 transition-all ${
              activeTab === "history"
                ? "border-blue-400 text-white bg-blue-500/15 rounded-t-xl"
                : "border-transparent text-blue-200/60 hover:text-white"
            }`}
          >
            <History className="w-4 h-4 text-cyan-400" />
            Historial de Partidas
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-6 overflow-y-auto flex-1 flex flex-col gap-4">
          {/* TAB 1: TOP MUNDIAL */}
          {activeTab === "global" && (
            <div className="flex flex-col gap-2.5">
              <div className="grid grid-cols-12 text-[11px] font-bold text-blue-200/60 uppercase tracking-wider px-3 py-1">
                <span className="col-span-1 text-center">#</span>
                <span className="col-span-4">Jugador</span>
                <span className="col-span-3 text-right">Premio</span>
                <span className="col-span-2 text-center">Nivel</span>
                <span className="col-span-1 text-right">Fecha</span>
                <span className="col-span-1 text-center">Acción</span>
              </div>

              {leaderboard.length === 0 ? (
                <div className="text-center py-12 text-blue-200/50 text-sm">
                  No hay récords registrados todavía. ¡Juega una partida para inaugurar el podio!
                </div>
              ) : (
                leaderboard.map((item, index) => {
                  const isFirst = index === 0;
                  const isSecond = index === 1;
                  const isThird = index === 2;

                  return (
                    <div
                      key={item.id}
                      className={`grid grid-cols-12 items-center p-3 rounded-2xl border transition-all backdrop-blur-md ${
                        isFirst
                          ? "bg-blue-600/20 border-yellow-400/50 shadow-[0_0_20px_rgba(234,179,8,0.2)]"
                          : isSecond
                          ? "bg-white/10 border-white/20"
                          : isThird
                          ? "bg-white/5 border-white/15"
                          : "bg-white/[0.03] border-white/5"
                      }`}
                    >
                      {/* Rank Badge */}
                      <div className="col-span-1 flex justify-center">
                        {isFirst ? (
                          <span className="w-6 h-6 rounded-full bg-yellow-400 text-slate-950 font-black text-xs flex items-center justify-center shadow">
                            🥇
                          </span>
                        ) : isSecond ? (
                          <span className="w-6 h-6 rounded-full bg-slate-300 text-slate-950 font-black text-xs flex items-center justify-center shadow">
                            🥈
                          </span>
                        ) : isThird ? (
                          <span className="w-6 h-6 rounded-full bg-amber-700 text-amber-100 font-black text-xs flex items-center justify-center shadow">
                            🥉
                          </span>
                        ) : (
                          <span className="text-xs font-mono font-bold text-blue-200/60">
                            {index + 1}
                          </span>
                        )}
                      </div>

                      {/* Player Info */}
                      <div className="col-span-4 flex items-center gap-2">
                        <span className="text-lg">{item.avatar}</span>
                        <div className="flex flex-col truncate">
                          <span className="text-sm font-bold text-white truncate">
                            {item.playerName}
                          </span>
                          {item.outcome === "victory" && (
                            <span className="text-[10px] text-yellow-400 font-black flex items-center gap-0.5">
                              <Sparkles className="w-3 h-3" /> ¡CAMPEÓN SMART!
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Prize */}
                      <div className="col-span-3 text-right">
                        <span
                          className={`font-mono font-black text-sm ${
                            isFirst
                              ? "text-yellow-300 text-base"
                              : item.prizeWon >= 1000000
                              ? "text-yellow-400"
                              : item.prizeWon >= 100000
                              ? "text-blue-300"
                              : "text-slate-200"
                          }`}
                        >
                          ${item.prizeWon.toLocaleString()}
                        </span>
                      </div>

                      {/* Level */}
                      <div className="col-span-2 text-center">
                        <span className="px-2.5 py-0.5 rounded-full bg-white/10 border border-white/20 text-xs font-mono font-bold text-blue-200">
                          {item.levelReached}/6
                        </span>
                      </div>

                      {/* Date */}
                      <div className="col-span-1 text-right">
                        <span className="text-[11px] text-blue-200/50 font-mono">
                          {item.date}
                        </span>
                      </div>

                      {/* Delete */}
                      <div className="col-span-1 flex justify-center">
                        {onDeleteRecord && (
                          <button
                            onClick={() => onDeleteRecord(item.id)}
                            className="p-1 rounded-lg text-blue-300/40 hover:text-rose-400 hover:bg-rose-500/20 transition-colors"
                            title={`Eliminar el récord de ${item.playerName}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* TAB 2: MIS RÉCORDS PERSONALES */}
          {activeTab === "personal" && (
            <div className="flex flex-col gap-4">
              {/* Stat Cards Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="p-4 bg-white/10 border border-white/20 rounded-2xl flex flex-col gap-1 backdrop-blur-md">
                  <span className="text-xs text-blue-200/70 flex items-center gap-1.5 font-bold">
                    <Trophy className="w-3.5 h-3.5 text-yellow-400" /> Mayor Premio
                  </span>
                  <span className="text-2xl font-black text-yellow-400 font-mono">
                    ${personalStats.highestPrize.toLocaleString()}
                  </span>
                </div>

                <div className="p-4 bg-white/10 border border-white/20 rounded-2xl flex flex-col gap-1 backdrop-blur-md">
                  <span className="text-xs text-blue-200/70 flex items-center gap-1.5 font-bold">
                    <Medal className="w-3.5 h-3.5 text-blue-400" /> Total Acumulado
                  </span>
                  <span className="text-2xl font-black text-blue-300 font-mono">
                    ${personalStats.totalWon.toLocaleString()}
                  </span>
                </div>

                <div className="p-4 bg-white/10 border border-white/20 rounded-2xl flex flex-col gap-1 backdrop-blur-md">
                  <span className="text-xs text-blue-200/70 flex items-center gap-1.5 font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Precisión
                  </span>
                  <span className="text-2xl font-black text-emerald-400 font-mono">
                    {winRate}%
                  </span>
                </div>

                <div className="p-4 bg-white/10 border border-white/20 rounded-2xl flex flex-col gap-1 backdrop-blur-md">
                  <span className="text-xs text-blue-200/70 flex items-center gap-1.5 font-bold">
                    <Sparkles className="w-3.5 h-3.5 text-yellow-400" /> Millonario
                  </span>
                  <span className="text-2xl font-black text-yellow-400 font-mono">
                    {personalStats.millionaireCount} {personalStats.millionaireCount === 1 ? "vez" : "veces"}
                  </span>
                </div>
              </div>

              {/* Extra Stats Table */}
              <div className="bg-white/5 border border-white/15 rounded-2xl p-5 flex flex-col gap-3 backdrop-blur-md">
                <h3 className="text-xs font-bold uppercase tracking-wider text-blue-300">
                  Métricas Detalladas de Rendimiento
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/10">
                    <span className="text-blue-100">Partidas Jugadas:</span>
                    <span className="font-mono font-bold text-white">
                      {personalStats.gamesPlayed}
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/10">
                    <span className="text-blue-100">Preguntas Acertadas:</span>
                    <span className="font-mono font-bold text-emerald-400">
                      {personalStats.correctAnswersCount} / {personalStats.totalQuestionsAnswered}
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/10">
                    <span className="text-blue-100">Comodines Utilizados:</span>
                    <span className="font-mono font-bold text-yellow-400">
                      {personalStats.lifelinesTotalUsed}
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/10">
                    <span className="text-blue-100">Tiempo Promedio por Pregunta:</span>
                    <span className="font-mono font-bold text-cyan-300">
                      {personalStats.averageAnswerTimeSec || 18}s
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: HISTORIAL DE PARTIDAS */}
          {activeTab === "history" && (
            <div className="flex flex-col gap-2">
              {recentGames.length === 0 ? (
                <div className="text-center py-12 text-blue-200/50 text-sm">
                  Aún no hay partidas registradas en esta sesión. ¡Juega una ronda para guardar tu historial!
                </div>
              ) : (
                recentGames.map((g) => {
                  return (
                    <div
                      key={g.id}
                      className="p-3.5 bg-white/5 border border-white/15 rounded-2xl flex items-center justify-between backdrop-blur-md"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-2xl p-1.5 bg-white/10 rounded-xl border border-white/20">
                          {g.avatar}
                        </span>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-white text-sm">{g.playerName}</span>
                            <span
                              className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase ${
                                g.outcome === "victory"
                                  ? "bg-yellow-500/20 text-yellow-300 border border-yellow-500/40"
                                  : g.outcome === "walkaway"
                                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                                  : "bg-rose-500/20 text-rose-300 border border-rose-500/40"
                              }`}
                            >
                              {g.outcome === "victory"
                                ? "¡Victoria Smart!"
                                : g.outcome === "walkaway"
                                ? "Retiro Voluntario"
                                : g.outcome === "timeout"
                                ? "Tiempo Agotado"
                                : "Eliminado"}
                            </span>
                          </div>
                          <span className="text-xs text-blue-200/60 mt-0.5 block">
                            Nivel {g.levelReached}/6 • {g.correctAnswersCount} correctas • {g.date}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <span className="font-mono font-black text-yellow-400 text-base">
                            ${g.prizeWon.toLocaleString()}
                          </span>
                        </div>
                        {onDeleteRecord && (
                          <button
                            onClick={() => onDeleteRecord(g.id)}
                            className="p-2 rounded-xl text-blue-300/40 hover:text-rose-400 hover:bg-rose-500/20 transition-colors"
                            title={`Eliminar este registro de ${g.playerName}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* Auto-Save Persistence Footer Info */}
        <div className="px-6 py-3 border-t border-white/10 bg-white/5 backdrop-blur-md flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-blue-200/70">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
            <span>Auto-guardado permanente activado en tu navegador.</span>
          </div>

          <div className="flex items-center gap-3">
            <span className="font-mono text-[11px] text-blue-300">
              {leaderboard.length} récords almacenados
            </span>
            {onClearHistory && leaderboard.length > 0 && (
              <button
                onClick={onClearHistory}
                className="px-2.5 py-1 bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 rounded-lg text-[11px] font-bold border border-rose-500/30 transition-colors flex items-center gap-1"
                title="Borrar todo el historial guardado"
              >
                <Trash2 className="w-3 h-3" />
                <span>Limpiar Historial</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
