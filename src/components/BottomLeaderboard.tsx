import React, { useState } from "react";
import { GameRecord } from "../types/game";
import { ExcelService } from "../services/excelService";
import {
  Trophy,
  FileSpreadsheet,
  Zap,
  Sparkles,
  Target,
  Flame,
  ChevronDown,
  ChevronUp,
  Trash2,
} from "lucide-react";

interface BottomLeaderboardProps {
  leaderboard: GameRecord[];
  onOpenAccuracyDashboard?: () => void;
  onDeleteRecord?: (recordId: string) => void;
  onClearHistory?: () => void;
}

export const BottomLeaderboard: React.FC<BottomLeaderboardProps> = ({
  leaderboard,
  onOpenAccuracyDashboard,
  onDeleteRecord,
  onClearHistory,
}) => {
  const [isExpanded, setIsExpanded] = useState(true);
  const [filter, setFilter] = useState<"all" | "victory">("all");

  // Helper to safely get total points
  const getPoints = (r: GameRecord) => {
    if (typeof r.pointsWon === "number" && !isNaN(r.pointsWon)) return r.pointsWon;
    if (typeof r.prizeWon === "number" && !isNaN(r.prizeWon)) {
      return r.prizeWon >= 1000 ? r.prizeWon / 1000 : r.prizeWon;
    }
    return 0;
  };

  // Sort descending by pointsWon
  const sortedRecords = [...leaderboard].sort((a, b) => getPoints(b) - getPoints(a));
  const filteredRecords =
    filter === "victory"
      ? sortedRecords.filter((r) => r.outcome === "victory")
      : sortedRecords;

  const handleExportExcel = () => {
    ExcelService.exportLeaderboardToExcel(leaderboard);
  };

  return (
    <section className="w-full bg-[#050b18]/90 border border-white/20 rounded-3xl p-4 sm:p-6 shadow-[0_0_50px_rgba(14,165,233,0.25)] backdrop-blur-2xl transition-all">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 pb-4 border-b border-white/15">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-cyan-500/30 to-blue-600/30 border border-cyan-400/40 flex items-center justify-center text-xl shadow-[0_0_20px_rgba(6,182,212,0.3)]">
            🏆
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg sm:text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-cyan-100 to-cyan-300 tracking-wide">
                Historial de Participación & Tabla de Puntos
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-400/30 text-xs font-bold font-mono">
                {leaderboard.length} registros
              </span>
            </div>
            <p className="text-xs text-blue-200/70">
              10 Puntos por respuesta correcta + Bono de velocidad en cada acierto para desempates
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2 self-end md:self-auto">
          {/* Accuracy Dashboard Button */}
          {onOpenAccuracyDashboard && (
            <button
              id="btn-open-accuracy-dash-bottom"
              onClick={onOpenAccuracyDashboard}
              className="px-3.5 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-xs rounded-xl shadow-[0_0_15px_rgba(6,182,212,0.35)] border border-cyan-400/40 transition-all flex items-center gap-1.5 active:scale-95"
              title="Abrir Dashboard Dinámico de Aciertos y Precisión"
            >
              <Target className="w-4 h-4 text-amber-300" />
              <span>Dashboard de Aciertos</span>
            </button>
          )}

          {/* Excel Export Button */}
          <button
            id="btn-export-excel-history"
            onClick={handleExportExcel}
            className="px-3.5 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs rounded-xl shadow-[0_0_20px_rgba(16,185,129,0.35)] border border-emerald-400/40 transition-all flex items-center gap-1.5 active:scale-95"
            title="Exportar todos los resultados a un archivo Excel (.xlsx)"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Exportar Excel (.xlsx)</span>
          </button>

          {/* Clear All History Button */}
          {onClearHistory && leaderboard.length > 0 && (
            <button
              id="btn-clear-all-history-bottom"
              onClick={onClearHistory}
              className="px-3 py-2 bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 hover:text-rose-200 font-bold text-xs rounded-xl border border-rose-500/30 transition-all flex items-center gap-1.5 active:scale-95"
              title="Borrar todo el historial de partidas guardadas"
            >
              <Trash2 className="w-4 h-4 text-rose-400" />
              <span>Limpiar Historial</span>
            </button>
          )}

          {/* Toggle View */}
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-2 bg-white/10 hover:bg-white/20 text-cyan-200 hover:text-white rounded-xl border border-white/15 transition-colors"
            title={isExpanded ? "Contraer tabla" : "Expandir tabla"}
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="mt-4 flex flex-col gap-4 animate-in fade-in duration-200">
          {/* Tie-breaker explanation callout banner */}
          <div className="bg-gradient-to-r from-blue-950/60 via-cyan-950/40 to-blue-950/60 border border-cyan-500/30 rounded-2xl p-3.5 flex items-start sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5 text-cyan-200">
              <Zap className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                <strong className="text-white">Sistema de Desempate por Velocidad:</strong> Cada pregunta otorga{" "}
                <strong className="text-cyan-300">10 puntos base</strong>. Quien responda con mayor rapidez recibe más puntos adicionales de bono por segundos sobrantes.
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0 bg-white/5 p-1 rounded-xl border border-white/10 text-[11px]">
              <button
                onClick={() => setFilter("all")}
                className={`px-2.5 py-1 rounded-lg font-bold transition-all ${
                  filter === "all" ? "bg-cyan-600 text-white shadow" : "text-blue-200/60 hover:text-white"
                }`}
              >
                Todos
              </button>
              <button
                onClick={() => setFilter("victory")}
                className={`px-2.5 py-1 rounded-lg font-bold transition-all ${
                  filter === "victory" ? "bg-amber-500 text-slate-950 shadow" : "text-blue-200/60 hover:text-white"
                }`}
              >
                🏆 Solo Ganadores
              </button>
            </div>
          </div>

          {/* Table Container */}
          <div className="overflow-x-auto rounded-2xl border border-white/15 bg-white/[0.02]">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-white/15 bg-white/5 text-[11px] font-black text-cyan-300/80 uppercase tracking-wider">
                  <th className="py-3 px-3 text-center w-12">#</th>
                  <th className="py-3 px-4">Participante</th>
                  <th className="py-3 px-4 text-right">Puntos Totales</th>
                  <th className="py-3 px-3 text-right hidden sm:table-cell">Pts Base</th>
                  <th className="py-3 px-3 text-right hidden md:table-cell">Bono Vel.</th>
                  <th className="py-3 px-3 text-center">Nivel / Aciertos</th>
                  <th className="py-3 px-3 text-center">Racha</th>
                  <th className="py-3 px-3 text-center hidden sm:table-cell">Tiempo</th>
                  <th className="py-3 px-4 text-center">Estado</th>
                  <th className="py-3 px-3 text-right hidden md:table-cell">Fecha</th>
                  <th className="py-3 px-3 text-center w-12">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {filteredRecords.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="py-8 text-center text-blue-200/50">
                      No hay registros en esta categoría. ¡Gira la ruleta y pon a prueba a un participante!
                    </td>
                  </tr>
                ) : (
                  filteredRecords.map((record, index) => {
                    const isFirst = index === 0;
                    const isSecond = index === 1;
                    const isThird = index === 2;

                    const mins = Math.floor(record.secondsElapsed / 60);
                    const secs = record.secondsElapsed % 60;
                    const timeFormatted = `${mins}:${secs < 10 ? "0" : ""}${secs}`;
                    const streak = record.maxStreak || (record.outcome === "victory" ? 6 : record.correctAnswersCount || 0);

                    return (
                      <tr
                        key={record.id}
                        className={`transition-colors hover:bg-white/10 ${
                          isFirst
                            ? "bg-cyan-500/15 font-semibold"
                            : isSecond
                            ? "bg-white/[0.04]"
                            : isThird
                            ? "bg-white/[0.02]"
                            : ""
                        }`}
                      >
                        {/* Rank */}
                        <td className="py-3 px-3 text-center">
                          {isFirst ? (
                            <span className="inline-flex w-6 h-6 rounded-full bg-amber-400 text-slate-950 font-black items-center justify-center shadow-[0_0_10px_rgba(251,191,36,0.5)]">
                              🥇
                            </span>
                          ) : isSecond ? (
                            <span className="inline-flex w-6 h-6 rounded-full bg-slate-300 text-slate-950 font-black items-center justify-center shadow">
                              🥈
                            </span>
                          ) : isThird ? (
                            <span className="inline-flex w-6 h-6 rounded-full bg-amber-700 text-amber-100 font-black items-center justify-center shadow">
                              🥉
                            </span>
                          ) : (
                            <span className="font-mono font-bold text-blue-200/60">{index + 1}</span>
                          )}
                        </td>

                        {/* Player */}
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <span className="text-base">{record.avatar}</span>
                            <div>
                              <span className="font-bold text-white block leading-tight">
                                {record.playerName}
                              </span>
                              {record.outcome === "victory" && (
                                <span className="text-[10px] text-amber-300 font-bold flex items-center gap-0.5">
                                  <Sparkles className="w-2.5 h-2.5 text-amber-300" /> Gran Campeón Smart
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Total Points */}
                        <td className="py-3 px-4 text-right">
                          <span
                            className={`font-mono font-black text-sm tracking-tight ${
                              isFirst
                                ? "text-amber-300 text-base drop-shadow-[0_0_8px_rgba(251,191,36,0.6)]"
                                : getPoints(record) >= 80
                                ? "text-cyan-300"
                                : "text-white"
                            }`}
                          >
                            {Number(getPoints(record).toFixed(1))} <span className="text-[11px] font-normal text-cyan-200/70">pts</span>
                          </span>
                        </td>

                        {/* Base Points */}
                        <td className="py-3 px-3 text-right hidden sm:table-cell font-mono text-cyan-200/80">
                          {record.basePoints ?? (record.correctAnswersCount ? record.correctAnswersCount * 10 : 0)} pts
                        </td>

                        {/* Speed Bonus */}
                        <td className="py-3 px-3 text-right hidden md:table-cell font-mono text-amber-300/90 font-bold">
                          +{Number((record.speedBonusPoints ?? 0).toFixed(1))} pts
                        </td>

                        {/* Level / Correct Answers */}
                        <td className="py-3 px-3 text-center">
                          <span className="px-2 py-0.5 rounded-full bg-white/10 border border-white/15 font-mono font-bold text-cyan-200 text-[11px]">
                            Nivel {record.levelReached} ({record.correctAnswersCount}/{record.totalLevels || 6})
                          </span>
                        </td>

                        {/* Streak */}
                        <td className="py-3 px-3 text-center">
                          {streak > 0 ? (
                            <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-orange-500/20 text-orange-300 border border-orange-500/30 font-mono font-bold text-[11px]">
                              <Flame className="w-3 h-3 text-orange-400" />
                              {streak}x
                            </span>
                          ) : (
                            <span className="text-blue-200/40 font-mono">-</span>
                          )}
                        </td>

                        {/* Elapsed Time */}
                        <td className="py-3 px-3 text-center hidden sm:table-cell font-mono text-blue-200/80">
                          {timeFormatted}
                        </td>

                        {/* Outcome Badge */}
                        <td className="py-3 px-4 text-center">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              record.outcome === "victory"
                                ? "bg-amber-400/20 text-amber-300 border border-amber-400/40"
                                : record.outcome === "walkaway"
                                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                                : record.outcome === "timeout"
                                ? "bg-orange-500/20 text-orange-300 border border-orange-500/40"
                                : "bg-rose-500/20 text-rose-300 border border-rose-500/40"
                            }`}
                          >
                            {record.outcome === "victory"
                              ? "¡Campeón!"
                              : record.outcome === "walkaway"
                              ? "Retirado"
                              : record.outcome === "timeout"
                              ? "Tiempo"
                              : "Eliminado"}
                          </span>
                        </td>

                        {/* Date */}
                        <td className="py-3 px-3 text-right hidden md:table-cell font-mono text-[11px] text-blue-200/50">
                          {record.date}
                        </td>

                        {/* Delete Action Button */}
                        <td className="py-3 px-3 text-center">
                          {onDeleteRecord && (
                            <button
                              id={`btn-delete-history-record-${record.id}`}
                              onClick={() => onDeleteRecord(record.id)}
                              className="p-1.5 rounded-lg text-blue-300/40 hover:text-rose-400 hover:bg-rose-500/20 transition-colors"
                              title={`Eliminar el registro de ${record.playerName} del historial`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Footer note */}
          <div className="flex flex-col sm:flex-row items-center justify-between text-[11px] text-blue-200/60 px-1">
            <span>
              Todos los resultados se guardan de forma permanente y se pueden exportar a Excel en cualquier momento.
            </span>
            <button
              onClick={handleExportExcel}
              className="text-cyan-300 hover:text-white font-bold flex items-center gap-1 hover:underline mt-1 sm:mt-0"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Descargar archivo Excel con este ranking
            </button>
          </div>
        </div>
      )}
    </section>
  );
};

