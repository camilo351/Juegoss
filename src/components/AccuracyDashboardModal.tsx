import React, { useState, useMemo } from "react";
import { GameRecord } from "../types/game";
import { ExcelService } from "../services/excelService";
import {
  Trophy,
  Target,
  Flame,
  Zap,
  Clock,
  Sparkles,
  FileSpreadsheet,
  X,
  Search,
  CheckCircle2,
  TrendingUp,
  BarChart3,
  Award,
  Filter,
  Trash2,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  CartesianGrid,
  Legend,
  ComposedChart,
  Line,
} from "recharts";

interface AccuracyDashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  leaderboard: GameRecord[];
  onDeleteRecord?: (recordId: string) => void;
}

export const AccuracyDashboardModal: React.FC<AccuracyDashboardModalProps> = ({
  isOpen,
  onClose,
  leaderboard,
  onDeleteRecord,
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState<"all" | "perfect" | "high_streak" | "fastest">("all");
  const [activeChartTab, setActiveChartTab] = useState<"accuracy" | "points_speed">("accuracy");

  // Helper to extract clean points
  const getPoints = (r: GameRecord) => {
    if (typeof r.pointsWon === "number" && !isNaN(r.pointsWon)) return r.pointsWon;
    if (typeof r.prizeWon === "number" && !isNaN(r.prizeWon)) {
      return r.prizeWon >= 1000 ? r.prizeWon / 1000 : r.prizeWon;
    }
    return 0;
  };

  // Rank records prioritized by:
  // 1. Correct answers count (descending)
  // 2. Max streak (descending)
  // 3. Points won (descending)
  // 4. Seconds elapsed (ascending - faster is better)
  const rankedByAccuracy = useMemo(() => {
    return [...leaderboard].sort((a, b) => {
      const aCorrect = a.correctAnswersCount || 0;
      const bCorrect = b.correctAnswersCount || 0;
      if (bCorrect !== aCorrect) return bCorrect - aCorrect;

      const aStreak = a.maxStreak || a.correctAnswersCount || 0;
      const bStreak = b.maxStreak || b.correctAnswersCount || 0;
      if (bStreak !== aStreak) return bStreak - aStreak;

      const aPoints = getPoints(a);
      const bPoints = getPoints(b);
      if (bPoints !== aPoints) return bPoints - aPoints;

      return (a.secondsElapsed || 999) - (b.secondsElapsed || 999);
    });
  }, [leaderboard]);

  // Filtered list
  const filteredList = useMemo(() => {
    return rankedByAccuracy.filter((record) => {
      const matchesSearch = record.playerName.toLowerCase().includes(searchTerm.toLowerCase());
      if (!matchesSearch) return false;

      if (filterType === "perfect") {
        return (record.correctAnswersCount || 0) >= (record.totalLevels || 6);
      }
      if (filterType === "high_streak") {
        return (record.maxStreak || record.correctAnswersCount || 0) >= 3;
      }
      if (filterType === "fastest") {
        return (record.secondsElapsed || 999) <= 90;
      }
      return true;
    });
  }, [rankedByAccuracy, searchTerm, filterType]);

  // Top 3 Podium
  const top1 = rankedByAccuracy[0] || null;
  const top2 = rankedByAccuracy[1] || null;
  const top3 = rankedByAccuracy[2] || null;

  // Global KPIs
  const stats = useMemo(() => {
    if (rankedByAccuracy.length === 0) {
      return {
        totalPlayers: 0,
        maxCorrect: 0,
        avgAccuracy: 0,
        maxStreak: 0,
        perfectCount: 0,
      };
    }

    const totalPlayers = rankedByAccuracy.length;
    const maxCorrect = Math.max(...rankedByAccuracy.map((r) => r.correctAnswersCount || 0));
    const totalCorrect = rankedByAccuracy.reduce((acc, r) => acc + (r.correctAnswersCount || 0), 0);
    const totalQuestions = rankedByAccuracy.reduce((acc, r) => acc + (r.totalLevels || 6), 0);
    const avgAccuracy = totalQuestions > 0 ? (totalCorrect / totalQuestions) * 100 : 0;
    const maxStreak = Math.max(...rankedByAccuracy.map((r) => r.maxStreak || r.correctAnswersCount || 0));
    const perfectCount = rankedByAccuracy.filter((r) => (r.correctAnswersCount || 0) >= (r.totalLevels || 6)).length;

    return {
      totalPlayers,
      maxCorrect,
      avgAccuracy,
      maxStreak,
      perfectCount,
    };
  }, [rankedByAccuracy]);

  // Chart Data Preparation
  const chartData = useMemo(() => {
    return rankedByAccuracy.slice(0, 10).map((r) => {
      const correct = r.correctAnswersCount || 0;
      const total = r.totalLevels || 6;
      const accuracyPct = Math.round((correct / total) * 100);
      const points = Number(getPoints(r).toFixed(1));
      const speedBonus = Number((r.speedBonusPoints || 0).toFixed(1));

      return {
        name: r.playerName.length > 10 ? r.playerName.substring(0, 9) + "…" : r.playerName,
        fullName: r.playerName,
        avatar: r.avatar,
        aciertos: correct,
        fallos: total - correct,
        precision: accuracyPct,
        puntos: points,
        bonoVelocidad: speedBonus,
        tiempo: r.secondsElapsed || 0,
      };
    });
  }, [rankedByAccuracy]);

  const handleExportExcel = () => {
    ExcelService.exportLeaderboardToExcel(
      rankedByAccuracy,
      "Ranking_Aciertos_Quien_Quiere_Ser_Smart.xlsx"
    );
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#030712]/90 backdrop-blur-2xl animate-in fade-in duration-200">
      <div className="relative w-full max-w-5xl bg-[#050b18]/95 border border-white/20 rounded-3xl shadow-[0_0_80px_rgba(14,165,233,0.35)] overflow-hidden flex flex-col max-h-[92vh] backdrop-blur-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/15 bg-white/5 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-cyan-500/30 to-blue-600/30 border border-cyan-400/40 flex items-center justify-center text-2xl shadow-[0_0_20px_rgba(6,182,212,0.4)]">
              🎯
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl sm:text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-cyan-100 to-cyan-300 tracking-wide">
                  Dashboard Dinámico de Aciertos & Precisión
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-400/30 text-xs font-bold font-mono">
                  {rankedByAccuracy.length} Participantes
                </span>
              </div>
              <p className="text-xs text-blue-200/70">
                Clasificación en tiempo real de los concursantes que más preguntas correctas acertaron
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleExportExcel}
              className="px-3.5 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs rounded-xl shadow-[0_0_15px_rgba(16,185,129,0.35)] border border-emerald-400/40 transition-all flex items-center gap-1.5 active:scale-95"
              title="Descargar ranking de aciertos en formato Excel"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span className="hidden sm:inline">Excel</span>
            </button>

            <button
              onClick={onClose}
              className="p-2 text-blue-200/70 hover:text-white rounded-xl hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 flex flex-col gap-6">
          {/* KPI Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-4 bg-white/5 border border-white/10 rounded-2xl backdrop-blur-md flex flex-col justify-between shadow-sm">
              <div className="flex items-center justify-between text-cyan-300/80 text-xs font-bold">
                <span>Plenos (6/6)</span>
                <Award className="w-4 h-4 text-amber-400" />
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-black text-amber-300 font-mono">
                  {stats.perfectCount}
                </span>
                <span className="text-[11px] text-blue-200/60 font-semibold">campeones</span>
              </div>
            </div>

            <div className="p-4 bg-white/5 border border-white/10 rounded-2xl backdrop-blur-md flex flex-col justify-between shadow-sm">
              <div className="flex items-center justify-between text-cyan-300/80 text-xs font-bold">
                <span>Precisión Global</span>
                <Target className="w-4 h-4 text-cyan-400" />
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-black text-cyan-300 font-mono">
                  {stats.avgAccuracy.toFixed(0)}%
                </span>
                <span className="text-[11px] text-blue-200/60 font-semibold">tasa de acierto</span>
              </div>
            </div>

            <div className="p-4 bg-white/5 border border-white/10 rounded-2xl backdrop-blur-md flex flex-col justify-between shadow-sm">
              <div className="flex items-center justify-between text-cyan-300/80 text-xs font-bold">
                <span>Racha Máxima</span>
                <Flame className="w-4 h-4 text-orange-400" />
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-black text-orange-300 font-mono">
                  {stats.maxStreak}x
                </span>
                <span className="text-[11px] text-blue-200/60 font-semibold">consecutivas</span>
              </div>
            </div>

            <div className="p-4 bg-white/5 border border-white/10 rounded-2xl backdrop-blur-md flex flex-col justify-between shadow-sm">
              <div className="flex items-center justify-between text-cyan-300/80 text-xs font-bold">
                <span>Participaciones</span>
                <TrendingUp className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl sm:text-3xl font-black text-white font-mono">
                  {stats.totalPlayers}
                </span>
                <span className="text-[11px] text-blue-200/60 font-semibold">jugadas</span>
              </div>
            </div>
          </div>

          {/* Dynamic Interactive Podium (Top 3 Aciertos) */}
          {rankedByAccuracy.length > 0 && (
            <div className="relative bg-gradient-to-b from-cyan-950/40 via-blue-950/30 to-[#050b18] border border-cyan-500/30 rounded-3xl p-5 sm:p-6 shadow-[0_0_40px_rgba(6,182,212,0.15)] overflow-hidden">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <h3 className="text-sm font-black uppercase tracking-wider text-cyan-200">
                    Podio de Honor — Máximos Aciertos Regulatorios
                  </h3>
                </div>
                <span className="text-[11px] text-blue-200/60 font-medium hidden sm:inline">
                  Ordenado por precisión, racha y velocidad
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 items-end pt-2">
                {/* Second Place */}
                {top2 ? (
                  <div className="bg-white/5 border border-white/15 rounded-2xl p-4 flex flex-col items-center text-center backdrop-blur-md relative order-2 md:order-1 hover:border-slate-300 transition-colors">
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-slate-300 text-slate-950 text-xs font-black shadow flex items-center gap-1">
                      🥈 2° Lugar
                    </div>
                    <span className="text-3xl mt-2">{top2.avatar}</span>
                    <h4 className="font-bold text-white text-sm mt-1">{top2.playerName}</h4>
                    <div className="flex items-center gap-2 mt-2">
                      <span className="px-2 py-0.5 bg-cyan-500/20 text-cyan-300 rounded-lg text-xs font-mono font-black">
                        {top2.correctAnswersCount}/6 Aciertos
                      </span>
                      <span className="text-xs font-mono font-bold text-amber-300">
                        {Number(getPoints(top2).toFixed(1))} pts
                      </span>
                    </div>
                    {top2.maxStreak && top2.maxStreak > 0 && (
                      <span className="text-[10px] text-orange-300 font-bold mt-1 flex items-center gap-0.5">
                        🔥 Racha de {top2.maxStreak}x
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="hidden md:flex h-32 rounded-2xl border border-dashed border-white/10 items-center justify-center text-xs text-blue-200/30 order-2 md:order-1">
                    Pendiente 2° Lugar
                  </div>
                )}

                {/* First Place (Center & Elevated) */}
                {top1 ? (
                  <div className="bg-gradient-to-b from-amber-500/20 via-cyan-500/15 to-white/5 border-2 border-amber-400/50 rounded-2xl p-5 flex flex-col items-center text-center backdrop-blur-md relative order-1 md:order-2 shadow-[0_0_30px_rgba(251,191,36,0.3)] hover:scale-[1.02] transition-transform">
                    <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 text-xs font-black shadow-[0_0_15px_rgba(251,191,36,0.6)] flex items-center gap-1">
                      👑 1° Lugar — Máximo Acierto
                    </div>
                    <span className="text-4xl mt-2">{top1.avatar}</span>
                    <h4 className="font-black text-white text-base mt-1.5">{top1.playerName}</h4>
                    <div className="flex items-center gap-2 mt-2">
                      <span className="px-3 py-1 bg-amber-400/20 border border-amber-400/40 text-amber-300 rounded-xl text-sm font-mono font-black shadow">
                        {top1.correctAnswersCount}/6 Correctas (
                        {Math.round(((top1.correctAnswersCount || 0) / (top1.totalLevels || 6)) * 100)}%)
                      </span>
                    </div>
                    <div className="flex items-center gap-3 mt-2 text-xs font-mono">
                      <span className="text-amber-300 font-bold">{Number(getPoints(top1).toFixed(1))} pts</span>
                      <span className="text-cyan-200/70">{top1.secondsElapsed || 0}s</span>
                      {top1.maxStreak && (
                        <span className="text-orange-300 font-bold flex items-center gap-0.5">
                          🔥 {top1.maxStreak}x racha
                        </span>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="flex h-36 rounded-2xl border border-dashed border-white/10 items-center justify-center text-xs text-blue-200/30 order-1 md:order-2">
                    ¡Sé el primer participante en jugar!
                  </div>
                )}

                {/* Third Place */}
                {top3 ? (
                  <div className="bg-white/5 border border-white/15 rounded-2xl p-4 flex flex-col items-center text-center backdrop-blur-md relative order-3 md:order-3 hover:border-amber-700 transition-colors">
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-amber-700 text-amber-100 text-xs font-black shadow flex items-center gap-1">
                      🥉 3° Lugar
                    </div>
                    <span className="text-3xl mt-2">{top3.avatar}</span>
                    <h4 className="font-bold text-white text-sm mt-1">{top3.playerName}</h4>
                    <div className="flex items-center gap-2 mt-2">
                      <span className="px-2 py-0.5 bg-cyan-500/20 text-cyan-300 rounded-lg text-xs font-mono font-black">
                        {top3.correctAnswersCount}/6 Aciertos
                      </span>
                      <span className="text-xs font-mono font-bold text-amber-300">
                        {Number(getPoints(top3).toFixed(1))} pts
                      </span>
                    </div>
                    {top3.maxStreak && top3.maxStreak > 0 && (
                      <span className="text-[10px] text-orange-300 font-bold mt-1 flex items-center gap-0.5">
                        🔥 Racha de {top3.maxStreak}x
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="hidden md:flex h-32 rounded-2xl border border-dashed border-white/10 items-center justify-center text-xs text-blue-200/30 order-3 md:order-3">
                    Pendiente 3° Lugar
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Dynamic Recharts Chart Section */}
          {chartData.length > 0 && (
            <div className="bg-white/5 border border-white/10 rounded-3xl p-4 sm:p-5 backdrop-blur-xl flex flex-col gap-3">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pb-2 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-cyan-400" />
                  <h3 className="text-sm font-bold text-white">
                    Gráfico Dinámico: Comparativa de Aciertos y Rendimiento
                  </h3>
                </div>

                <div className="flex items-center gap-1.5 bg-white/5 p-1 rounded-xl border border-white/10 text-xs">
                  <button
                    onClick={() => setActiveChartTab("accuracy")}
                    className={`px-3 py-1 rounded-lg font-bold transition-all ${
                      activeChartTab === "accuracy"
                        ? "bg-cyan-600 text-white shadow"
                        : "text-blue-200/60 hover:text-white"
                    }`}
                  >
                    Aciertos (Preguntas)
                  </button>
                  <button
                    onClick={() => setActiveChartTab("points_speed")}
                    className={`px-3 py-1 rounded-lg font-bold transition-all ${
                      activeChartTab === "points_speed"
                        ? "bg-cyan-600 text-white shadow"
                        : "text-blue-200/60 hover:text-white"
                    }`}
                  >
                    Puntos vs Bono Velocidad
                  </button>
                </div>
              </div>

              {/* Responsive Chart Container */}
              <div className="h-64 sm:h-72 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  {activeChartTab === "accuracy" ? (
                    <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                      <XAxis
                        dataKey="name"
                        stroke="#94A3B8"
                        fontSize={11}
                        tickLine={false}
                        interval={0}
                        angle={-20}
                        textAnchor="end"
                      />
                      <YAxis stroke="#94A3B8" fontSize={11} domain={[0, 6]} ticks={[0, 1, 2, 3, 4, 5, 6]} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#050b18",
                          borderColor: "rgba(14,165,233,0.4)",
                          borderRadius: "12px",
                          boxShadow: "0 0 20px rgba(0,0,0,0.8)",
                          color: "#fff",
                          fontSize: "12px",
                        }}
                        formatter={(value: any, name: string) => {
                          if (name === "aciertos") return [`${value} preguntas`, "Aciertos Correctos"];
                          if (name === "precision") return [`${value}%`, "Tasa de Precisión"];
                          return [value, name];
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }} />
                      <Bar dataKey="aciertos" name="Preguntas Acertadas (sobre 6)" fill="#06B6D4" radius={[6, 6, 0, 0]}>
                        {chartData.map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={
                              entry.aciertos === 6
                                ? "#F59E0B"
                                : entry.aciertos >= 5
                                ? "#10B981"
                                : entry.aciertos >= 4
                                ? "#06B6D4"
                                : "#3B82F6"
                            }
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  ) : (
                    <ComposedChart data={chartData} margin={{ top: 10, right: 10, left: -15, bottom: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                      <XAxis
                        dataKey="name"
                        stroke="#94A3B8"
                        fontSize={11}
                        tickLine={false}
                        interval={0}
                        angle={-20}
                        textAnchor="end"
                      />
                      <YAxis stroke="#94A3B8" fontSize={11} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#050b18",
                          borderColor: "rgba(14,165,233,0.4)",
                          borderRadius: "12px",
                          color: "#fff",
                          fontSize: "12px",
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }} />
                      <Bar dataKey="puntos" name="Puntos Totales" fill="#3B82F6" radius={[6, 6, 0, 0]} />
                      <Line
                        type="monotone"
                        dataKey="bonoVelocidad"
                        name="Bono de Velocidad"
                        stroke="#F59E0B"
                        strokeWidth={3}
                        dot={{ r: 4, fill: "#F59E0B" }}
                      />
                    </ComposedChart>
                  )}
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Search, Filter Bar & Ranking Table */}
          <div className="flex flex-col gap-3">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
              {/* Search Bar */}
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-blue-200/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Buscar concursante por nombre..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-white/10 border border-white/20 text-white placeholder-blue-200/40 pl-10 pr-4 py-2 rounded-xl text-xs focus:outline-none focus:border-cyan-400 backdrop-blur-md"
                />
              </div>

              {/* Filter Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
                <button
                  onClick={() => setFilterType("all")}
                  className={`px-3 py-1.5 rounded-xl font-bold transition-all shrink-0 ${
                    filterType === "all"
                      ? "bg-cyan-600 text-white shadow"
                      : "bg-white/5 text-blue-200/70 hover:text-white border border-white/10"
                  }`}
                >
                  Todos ({rankedByAccuracy.length})
                </button>
                <button
                  onClick={() => setFilterType("perfect")}
                  className={`px-3 py-1.5 rounded-xl font-bold transition-all shrink-0 flex items-center gap-1 ${
                    filterType === "perfect"
                      ? "bg-amber-500 text-slate-950 font-black shadow"
                      : "bg-white/5 text-amber-300/80 hover:text-amber-200 border border-white/10"
                  }`}
                >
                  👑 Pleno 6/6
                </button>
                <button
                  onClick={() => setFilterType("high_streak")}
                  className={`px-3 py-1.5 rounded-xl font-bold transition-all shrink-0 flex items-center gap-1 ${
                    filterType === "high_streak"
                      ? "bg-orange-500 text-slate-950 font-black shadow"
                      : "bg-white/5 text-orange-300/80 hover:text-orange-200 border border-white/10"
                  }`}
                >
                  🔥 Racha ≥ 3
                </button>
                <button
                  onClick={() => setFilterType("fastest")}
                  className={`px-3 py-1.5 rounded-xl font-bold transition-all shrink-0 flex items-center gap-1 ${
                    filterType === "fastest"
                      ? "bg-emerald-500 text-slate-950 font-black shadow"
                      : "bg-white/5 text-emerald-300/80 hover:text-emerald-200 border border-white/10"
                  }`}
                >
                  ⚡ Rápidos (≤90s)
                </button>
              </div>
            </div>

            {/* Table of Accuracy Ranking */}
            <div className="overflow-x-auto rounded-2xl border border-white/15 bg-white/[0.02]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-white/15 bg-white/5 text-[11px] font-black text-cyan-300/80 uppercase tracking-wider">
                    <th className="py-3 px-3 text-center w-12">Pos</th>
                    <th className="py-3 px-4">Participante</th>
                    <th className="py-3 px-4 text-center">Preguntas Acertadas</th>
                    <th className="py-3 px-3 text-center">% Precisión</th>
                    <th className="py-3 px-3 text-center">Racha Máx.</th>
                    <th className="py-3 px-4 text-right">Puntos Totales</th>
                    <th className="py-3 px-3 text-center hidden sm:table-cell">Tiempo</th>
                    <th className="py-3 px-3 text-center hidden md:table-cell">Bono Rapidez</th>
                    <th className="py-3 px-3 text-center w-12">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {filteredList.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-blue-200/50">
                        No se encontraron participantes con los filtros seleccionados.
                      </td>
                    </tr>
                  ) : (
                    filteredList.map((record, index) => {
                      const isFirst = index === 0;
                      const correct = record.correctAnswersCount || 0;
                      const total = record.totalLevels || 6;
                      const accuracyPct = Math.round((correct / total) * 100);
                      const points = getPoints(record);
                      const streak = record.maxStreak || (record.outcome === "victory" ? 6 : record.correctAnswersCount || 0);

                      return (
                        <tr
                          key={record.id}
                          className={`transition-colors hover:bg-white/10 ${
                            isFirst ? "bg-cyan-500/15 font-semibold" : ""
                          }`}
                        >
                          <td className="py-3 px-3 text-center font-mono font-bold">
                            {index === 0 ? (
                              <span className="inline-flex w-6 h-6 rounded-full bg-amber-400 text-slate-950 font-black items-center justify-center shadow">
                                🥇
                              </span>
                            ) : index === 1 ? (
                              <span className="inline-flex w-6 h-6 rounded-full bg-slate-300 text-slate-950 font-black items-center justify-center shadow">
                                🥈
                              </span>
                            ) : index === 2 ? (
                              <span className="inline-flex w-6 h-6 rounded-full bg-amber-700 text-amber-100 font-black items-center justify-center shadow">
                                🥉
                              </span>
                            ) : (
                              <span className="text-blue-200/60">{index + 1}</span>
                            )}
                          </td>

                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2">
                              <span className="text-base">{record.avatar}</span>
                              <div>
                                <span className="font-bold text-white block leading-tight">
                                  {record.playerName}
                                </span>
                                {correct === 6 && (
                                  <span className="text-[10px] text-amber-300 font-bold flex items-center gap-0.5">
                                    🎯 100% Precisión
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>

                          {/* Progress bar + Count of correct answers */}
                          <td className="py-3 px-4 text-center">
                            <div className="flex flex-col items-center gap-1">
                              <span className="font-mono font-black text-sm text-cyan-300">
                                {correct} <span className="text-xs text-blue-200/60 font-normal">/ {total}</span>
                              </span>
                              <div className="w-24 bg-white/10 rounded-full h-1.5 overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${
                                    correct === 6
                                      ? "bg-amber-400"
                                      : correct >= 4
                                      ? "bg-emerald-400"
                                      : "bg-cyan-400"
                                  }`}
                                  style={{ width: `${(correct / total) * 100}%` }}
                                ></div>
                              </div>
                            </div>
                          </td>

                          {/* Accuracy % */}
                          <td className="py-3 px-3 text-center">
                            <span
                              className={`px-2 py-0.5 rounded-full font-mono font-bold text-xs ${
                                accuracyPct === 100
                                  ? "bg-amber-400/20 text-amber-300 border border-amber-400/40"
                                  : accuracyPct >= 80
                                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                                  : "bg-white/10 text-cyan-200 border border-white/15"
                              }`}
                            >
                              {accuracyPct}%
                            </span>
                          </td>

                          {/* Streak */}
                          <td className="py-3 px-3 text-center">
                            {streak > 0 ? (
                              <span className="px-2 py-0.5 rounded-full bg-orange-500/20 text-orange-300 border border-orange-500/30 text-xs font-mono font-bold inline-flex items-center gap-1">
                                <Flame className="w-3 h-3 text-orange-400" />
                                {streak}x
                              </span>
                            ) : (
                              <span className="text-blue-200/40 font-mono">-</span>
                            )}
                          </td>

                          {/* Points */}
                          <td className="py-3 px-4 text-right">
                            <span className="font-mono font-black text-sm text-amber-300">
                              {Number(points.toFixed(1))} <span className="text-[10px] font-normal text-cyan-200/70">pts</span>
                            </span>
                          </td>

                          {/* Time */}
                          <td className="py-3 px-3 text-center hidden sm:table-cell font-mono text-blue-200/70">
                            {record.secondsElapsed || 0}s
                          </td>

                          {/* Speed Bonus */}
                          <td className="py-3 px-3 text-center hidden md:table-cell font-mono text-amber-300/80 font-bold">
                            +{Number((record.speedBonusPoints || 0).toFixed(1))} pts
                          </td>

                          {/* Action Delete */}
                          <td className="py-3 px-3 text-center">
                            {onDeleteRecord && (
                              <button
                                onClick={() => onDeleteRecord(record.id)}
                                className="p-1.5 rounded-lg text-blue-300/40 hover:text-rose-400 hover:bg-rose-500/20 transition-colors"
                                title={`Eliminar registro de ${record.playerName}`}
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
          </div>
        </div>
      </div>
    </div>
  );
};
