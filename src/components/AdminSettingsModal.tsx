import React, { useState, useEffect, useMemo } from "react";
import { AdministratorConfig, Participant, Question } from "../types/game";
import { INITIAL_QUESTIONS_POOL } from "../data/defaultQuestions";
import { soundEngine } from "../services/soundEngine";
import { voiceAssistant } from "../services/voiceAssistant";
import {
  X,
  Crown,
  Clock,
  UserCheck,
  Volume2,
  VolumeX,
  Music,
  Bell,
  Play,
  Pause,
  Plus,
  Minus,
  PlusCircle,
  RotateCcw,
  Sparkles,
  ShieldAlert,
  Sliders,
  Check,
  Search,
  BookOpen,
  FastForward,
  Dices,
  Filter,
} from "lucide-react";

interface AdminSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  admin: AdministratorConfig;
  onUpdateAdmin: (newAdmin: AdministratorConfig) => void;
  participants: Participant[];
  onUpdateParticipants?: (participants: Participant[]) => void;
  timerDuration: number;
  onUpdateTimerDuration: (seconds: number) => void;
  isGameActive: boolean;
  isTimerPaused: boolean;
  onTogglePauseTimer: () => void;
  onAddExtraTime?: (seconds: number) => void;
  onResetQuestionTimer?: () => void;
  currentQuestion?: Question | null;
  onSkipQuestion?: () => void;
  initialTab?: "admin" | "timer" | "audio" | "questions" | "live";
}

const TIMER_PRESETS = [
  { seconds: 30, label: "30s", description: "Rápido / Relámpago", icon: "⚡" },
  { seconds: 45, label: "45s", description: "Dinámico", icon: "⏱️" },
  { seconds: 60, label: "60s", description: "1 Minuto", icon: "⏳" },
  { seconds: 90, label: "90s", description: "Recomendado", icon: "🎯" },
  { seconds: 120, label: "120s", description: "2 Minutos", icon: "🧠" },
  { seconds: 180, label: "180s", description: "3 Minutos", icon: "💬" },
  { seconds: 0, label: "Sin Límite", description: "Modo Debate / Libre", icon: "♾️" },
];

const ADMIN_AVATARS = ["👑", "🎓", "⚖️", "🏛️", "💼", "🎙️", "⭐", "🧙‍♂️", "⚡"];

const ROLES = [
  "Moderador Principal",
  "Capacitador CREG & Ley 142",
  "Dinamizador de Sesión",
  "Juez Evaluador",
  "Administrador de Trivia",
];

export const AdminSettingsModal: React.FC<AdminSettingsModalProps> = ({
  isOpen,
  onClose,
  admin,
  onUpdateAdmin,
  participants,
  onUpdateParticipants,
  timerDuration,
  onUpdateTimerDuration,
  isGameActive,
  isTimerPaused,
  onTogglePauseTimer,
  onAddExtraTime,
  onResetQuestionTimer,
  currentQuestion,
  onSkipQuestion,
  initialTab = "admin",
}) => {
  const [activeTab, setActiveTab] = useState<"admin" | "timer" | "audio" | "questions" | "live">(initialTab);
  const [adminNameInput, setAdminNameInput] = useState(admin.name);
  const [adminRoleInput, setAdminRoleInput] = useState(admin.role);
  const [adminAvatarInput, setAdminAvatarInput] = useState(admin.avatar);
  const [excludeFromRoulette, setExcludeFromRoulette] = useState(admin.isExcludedFromRoulette);
  const [participantSearch, setParticipantSearch] = useState("");
  const [customTimeInput, setCustomTimeInput] = useState(timerDuration.toString());
  const [showAnswerFundament, setShowAnswerFundament] = useState(false);

  // Question Bank filters
  const [questionFilterLevel, setQuestionFilterLevel] = useState<number | "ALL">("ALL");
  const [questionSearchQuery, setQuestionSearchQuery] = useState("");

  // Audio configuration state
  const [musicVol, setMusicVol] = useState(soundEngine.getMusicVolume());
  const [sfxVol, setSfxVol] = useState(soundEngine.getSfxVolume());
  const [masterVol, setMasterVol] = useState(soundEngine.getVolume());
  const [isMuted, setIsMuted] = useState(soundEngine.getMuted());
  const [isMusicActive, setIsMusicActive] = useState(soundEngine.getIsMusicPlaying());

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab, isOpen]);

  // Sync audio state with soundEngine events
  useEffect(() => {
    const handleAudioChange = (e: Event) => {
      const custom = e as CustomEvent;
      if (custom.detail) {
        setMusicVol(custom.detail.musicVolume);
        setSfxVol(custom.detail.sfxVolume);
        setMasterVol(custom.detail.masterVolume);
        setIsMuted(custom.detail.isMuted);
        setIsMusicActive(custom.detail.isMusicPlaying);
      }
    };
    window.addEventListener("qqsm-audio-change", handleAudioChange);
    return () => {
      window.removeEventListener("qqsm-audio-change", handleAudioChange);
    };
  }, []);

  // Filtered Questions from Official 19-Question Bank
  const filteredQuestions = useMemo(() => {
    return INITIAL_QUESTIONS_POOL.filter((q) => {
      const matchesLevel =
        questionFilterLevel === "ALL" ? true : q.level === questionFilterLevel;
      const qText = q.question.toLowerCase();
      const qCat = q.category.toLowerCase();
      const qExp = (q.explanation || "").toLowerCase();
      const query = questionSearchQuery.toLowerCase().trim();
      const matchesSearch =
        !query ||
        qText.includes(query) ||
        qCat.includes(query) ||
        qExp.includes(query) ||
        (q.questionNumber !== undefined && q.questionNumber.toString() === query) ||
        (query.startsWith("#") && q.questionNumber !== undefined && `#${q.questionNumber}` === query);

      return matchesLevel && matchesSearch;
    });
  }, [questionFilterLevel, questionSearchQuery]);

  if (!isOpen) return null;

  // Handle saving admin details
  const handleSaveAdmin = (overrideName?: string, overrideId?: string) => {
    const finalName = (overrideName || adminNameInput).trim() || "Administrador";
    const updated: AdministratorConfig = {
      id: overrideId !== undefined ? overrideId : admin.id,
      name: finalName,
      avatar: adminAvatarInput,
      role: adminRoleInput,
      isExcludedFromRoulette: excludeFromRoulette,
    };
    onUpdateAdmin(updated);
    soundEngine.playOptionSelect();
  };

  // Select participant from loaded list to be admin
  const handleSelectParticipantAsAdmin = (participant: Participant) => {
    setAdminNameInput(participant.name);
    setAdminAvatarInput("👑");
    const updated: AdministratorConfig = {
      id: participant.id,
      name: participant.name,
      avatar: "👑",
      role: adminRoleInput || "Moderador de Sesión",
      isExcludedFromRoulette: excludeFromRoulette,
    };
    onUpdateAdmin(updated);

    // If update participants is provided, mark participant as admin
    if (onUpdateParticipants) {
      onUpdateParticipants(
        participants.map((p) => ({
          ...p,
          isAdmin: p.id === participant.id,
        }))
      );
    }

    soundEngine.playOptionSelect();
  };

  // Filter participants for admin picker
  const filteredParticipants = participants.filter((p) =>
    p.name.toLowerCase().includes(participantSearch.toLowerCase()) ||
    (p.organization && p.organization.toLowerCase().includes(participantSearch.toLowerCase()))
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-gradient-to-b from-[#0a1426] to-[#040814] border border-cyan-500/30 rounded-3xl shadow-[0_0_50px_rgba(6,182,212,0.25)] flex flex-col max-h-[90vh] overflow-hidden text-slate-100">
        {/* Top Header */}
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between bg-white/[0.03]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-xl shadow-[0_0_15px_rgba(6,182,212,0.3)]">
              👑
            </div>
            <div>
              <h2 className="text-lg font-black text-white flex items-center gap-2">
                Panel del Administrador & Tiempo
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-400/30">
                  Control
                </span>
              </h2>
              <p className="text-xs text-blue-200/60 font-medium">
                Escoge al moderador de la sesión y configura la duración de cada pregunta
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 border border-transparent hover:border-white/10 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-white/10 bg-white/[0.02] px-4 pt-2">
          <button
            onClick={() => setActiveTab("admin")}
            className={`flex-1 py-3 px-4 text-xs font-bold flex items-center justify-center gap-2 border-b-2 transition-all ${
              activeTab === "admin"
                ? "border-cyan-400 text-cyan-300 bg-cyan-500/10 rounded-t-xl"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <Crown className="w-4 h-4" />
            <span>Escoger Administrador</span>
          </button>

          <button
            onClick={() => setActiveTab("timer")}
            className={`flex-1 py-3 px-3 text-xs font-bold flex items-center justify-center gap-2 border-b-2 transition-all ${
              activeTab === "timer"
                ? "border-cyan-400 text-cyan-300 bg-cyan-500/10 rounded-t-xl"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Configurar Tiempo ({timerDuration === 0 ? "Sin Límite" : `${timerDuration}s`})</span>
          </button>

          <button
            onClick={() => setActiveTab("audio")}
            className={`flex-1 py-3 px-3 text-xs font-bold flex items-center justify-center gap-2 border-b-2 transition-all ${
              activeTab === "audio"
                ? "border-cyan-400 text-cyan-300 bg-cyan-500/10 rounded-t-xl"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <Music className="w-4 h-4 text-cyan-400" />
            <span>Música & Suspenso</span>
          </button>

          <button
            onClick={() => setActiveTab("questions")}
            className={`flex-1 py-3 px-3 text-xs font-bold flex items-center justify-center gap-2 border-b-2 transition-all ${
              activeTab === "questions"
                ? "border-cyan-400 text-cyan-300 bg-cyan-500/10 rounded-t-xl"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <BookOpen className="w-4 h-4 text-cyan-400" />
            <span>Banco Oficial (19)</span>
          </button>

          {isGameActive && (
            <button
              onClick={() => setActiveTab("live")}
              className={`flex-1 py-3 px-4 text-xs font-bold flex items-center justify-center gap-2 border-b-2 transition-all ${
                activeTab === "live"
                  ? "border-amber-400 text-amber-300 bg-amber-500/10 rounded-t-xl"
                  : "border-transparent text-slate-400 hover:text-slate-200"
              }`}
            >
              <Sliders className="w-4 h-4 text-amber-400 animate-pulse" />
              <span>Controles en Vivo</span>
            </button>
          )}
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* TAB 1: ADMINISTRATOR SELECTION */}
          {activeTab === "admin" && (
            <div className="space-y-6">
              {/* Current Active Admin Display Card */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-cyan-950/60 via-blue-950/40 to-indigo-950/60 border border-cyan-400/30 flex flex-col sm:flex-row items-center justify-between gap-4 backdrop-blur-md shadow-lg">
                <div className="flex items-center gap-3.5 text-center sm:text-left">
                  <div className="w-14 h-14 rounded-2xl bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-3xl shadow-[0_0_20px_rgba(6,182,212,0.3)] shrink-0">
                    {admin.avatar}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 justify-center sm:justify-start">
                      <span className="text-[10px] uppercase font-bold text-cyan-400 tracking-wider">
                        Administrador Actual
                      </span>
                      {admin.isExcludedFromRoulette && (
                        <span className="text-[9px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 font-semibold">
                          Excluido de la ruleta (Solo modera)
                        </span>
                      )}
                    </div>
                    <h3 className="text-lg font-black text-white">{admin.name}</h3>
                    <p className="text-xs text-blue-200/70 font-medium">{admin.role}</p>
                  </div>
                </div>
              </div>

              {/* Quick Select from Participants */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 text-cyan-400" />
                    Escoger de la Lista de Participantes ({participants.length})
                  </label>
                  {participants.length > 5 && (
                    <div className="relative w-44">
                      <Search className="w-3 h-3 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Buscar..."
                        value={participantSearch}
                        onChange={(e) => setParticipantSearch(e.target.value)}
                        className="w-full pl-7 pr-2 py-1 bg-white/5 border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-cyan-400"
                      />
                    </div>
                  )}
                </div>

                {participants.length === 0 ? (
                  <div className="p-4 rounded-xl bg-white/5 border border-white/10 text-center text-xs text-slate-400">
                    No hay participantes registrados aún en la ruleta. Puedes escribir el nombre del administrador abajo o cargar participantes en el sorteo.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                    {filteredParticipants.map((p) => {
                      const isThisAdmin =
                        admin.id === p.id ||
                        admin.name.trim().toLowerCase() === p.name.trim().toLowerCase();

                      return (
                        <div
                          key={p.id}
                          className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 transition-all ${
                            isThisAdmin
                              ? "bg-cyan-500/20 border-cyan-400/50 shadow-[0_0_10px_rgba(6,182,212,0.2)]"
                              : "bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20"
                          }`}
                        >
                          <div className="flex items-center gap-2 truncate">
                            <span className="text-base">{p.avatar}</span>
                            <div className="truncate">
                              <span className="text-xs font-bold text-white block truncate">
                                {p.name}
                              </span>
                              {p.organization && (
                                <span className="text-[10px] text-blue-200/50 block truncate">
                                  {p.organization}
                                </span>
                              )}
                            </div>
                          </div>

                          <button
                            onClick={() => handleSelectParticipantAsAdmin(p)}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold shrink-0 transition-all flex items-center gap-1 ${
                              isThisAdmin
                                ? "bg-cyan-400 text-slate-950 font-black"
                                : "bg-white/10 hover:bg-cyan-500/30 text-cyan-200 border border-white/15"
                            }`}
                          >
                            {isThisAdmin ? (
                              <>
                                <Check className="w-3 h-3" />
                                Asignado
                              </>
                            ) : (
                              <>
                                <Crown className="w-3 h-3" />
                                Elegir
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Manual Custom Administrator Info Form */}
              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-4">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-300 block">
                  O Personalizar Datos del Administrador Manualmente
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2 space-y-1">
                    <label className="text-[11px] text-slate-400 font-medium">
                      Nombre del Administrador
                    </label>
                    <input
                      type="text"
                      value={adminNameInput}
                      onChange={(e) => setAdminNameInput(e.target.value)}
                      placeholder="Ej. Ing. Camilo Hernández"
                      className="w-full px-3 py-2 bg-slate-900/80 border border-white/20 rounded-xl text-xs font-semibold text-white focus:outline-none focus:border-cyan-400"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] text-slate-400 font-medium">Ícono / Avatar</label>
                    <div className="flex items-center gap-1.5">
                      <span className="w-9 h-9 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center text-lg shrink-0">
                        {adminAvatarInput}
                      </span>
                      <div className="flex gap-1 overflow-x-auto py-1">
                        {ADMIN_AVATARS.slice(0, 5).map((emoji) => (
                          <button
                            key={emoji}
                            onClick={() => setAdminAvatarInput(emoji)}
                            className={`p-1 text-sm rounded-lg hover:bg-white/10 transition-all ${
                              adminAvatarInput === emoji ? "ring-1 ring-cyan-400 bg-cyan-500/20" : ""
                            }`}
                          >
                            {emoji}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] text-slate-400 font-medium">
                    Rol o Título en la Sesión
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {ROLES.map((role) => (
                      <button
                        key={role}
                        onClick={() => setAdminRoleInput(role)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold transition-all ${
                          adminRoleInput === role
                            ? "bg-cyan-500/30 text-cyan-200 border border-cyan-400/40"
                            : "bg-white/5 text-slate-400 border border-white/10 hover:text-white"
                        }`}
                      >
                        {role}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Exclude from Roulette Toggle */}
                <div className="pt-2 border-t border-white/10 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-white block">
                      Excluir al Administrador de la ruleta de concursantes
                    </span>
                    <span className="text-[11px] text-blue-200/60 font-medium block">
                      Recomendado: Evita que el moderador sea seleccionado para el asiento caliente
                    </span>
                  </div>

                  <button
                    onClick={() => {
                      const next = !excludeFromRoulette;
                      setExcludeFromRoulette(next);
                      onUpdateAdmin({ ...admin, isExcludedFromRoulette: next });
                    }}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      excludeFromRoulette ? "bg-cyan-500" : "bg-slate-700"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                        excludeFromRoulette ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    onClick={() => handleSaveAdmin()}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-black text-xs transition-all shadow-md active:scale-95 flex items-center gap-2"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Guardar Administrador
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: TIMER CONFIGURATION */}
          {activeTab === "timer" && (
            <div className="space-y-6">
              <div className="p-4 rounded-2xl bg-cyan-950/30 border border-cyan-400/20 text-center">
                <span className="text-xs uppercase font-bold text-cyan-300 tracking-wider block mb-1">
                  Tiempo Actual por Pregunta
                </span>
                <div className="text-4xl font-black font-mono text-white mb-1">
                  {timerDuration === 0 ? "♾️ Sin Límite" : `${timerDuration} Segundos`}
                </div>
                <p className="text-xs text-blue-200/70">
                  {timerDuration === 0
                    ? "Modo libre: El participante tiene tiempo ilimitado para analizar y debatir sin perder por tiempo."
                    : `Cada participante dispondrá de ${timerDuration} segundos para responder cada pregunta.`}
                </p>
              </div>

              {/* Presets Grid */}
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-300 block">
                  Seleccionar Tiempo Predefinido
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {TIMER_PRESETS.map((preset) => {
                    const isSelected = timerDuration === preset.seconds;
                    return (
                      <button
                        key={preset.seconds}
                        onClick={() => {
                          onUpdateTimerDuration(preset.seconds);
                          setCustomTimeInput(preset.seconds.toString());
                          soundEngine.playOptionSelect();
                        }}
                        className={`p-3 rounded-2xl border text-left transition-all flex flex-col justify-between ${
                          isSelected
                            ? "bg-cyan-500/20 border-cyan-400 text-white shadow-[0_0_15px_rgba(6,182,212,0.3)] ring-1 ring-cyan-400"
                            : "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10 hover:border-white/20"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-lg">{preset.icon}</span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-cyan-300" />}
                        </div>
                        <span className="text-sm font-black text-white">{preset.label}</span>
                        <span className="text-[10px] text-blue-200/60 leading-tight">
                          {preset.description}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Custom Seconds Input */}
              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 flex items-center justify-between gap-4">
                <div>
                  <span className="text-xs font-bold text-white block">
                    Tiempo Personalizado en Segundos
                  </span>
                  <span className="text-[11px] text-blue-200/60 font-medium block">
                    Ingresa cualquier número de segundos (ej. 75, 100, 150)
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="10"
                    max="600"
                    value={customTimeInput}
                    onChange={(e) => setCustomTimeInput(e.target.value)}
                    className="w-20 px-3 py-2 bg-slate-900 border border-white/20 rounded-xl text-center font-mono font-bold text-sm text-white focus:outline-none focus:border-cyan-400"
                  />
                  <button
                    onClick={() => {
                      const val = parseInt(customTimeInput, 10);
                      if (!isNaN(val) && val >= 5) {
                        onUpdateTimerDuration(val);
                        soundEngine.playOptionSelect();
                      }
                    }}
                    className="px-3.5 py-2 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold rounded-xl transition-all shadow-md active:scale-95"
                  >
                    Aplicar
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: AUDIO & SUSPENSE MUSIC CONFIGURATION */}
          {activeTab === "audio" && (
            <div className="space-y-6">
              {/* Suspense Music Section */}
              <div className="p-5 rounded-3xl bg-gradient-to-br from-cyan-950/70 via-blue-950/50 to-slate-900 border border-cyan-500/40 shadow-xl space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-cyan-500/20">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-300 shadow-md">
                      <Music className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-white flex items-center gap-2">
                        Música de Suspenso "¿Quién Quiere Ser Millonario?"
                        <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full border ${
                          isMusicActive
                            ? "bg-cyan-500/20 text-cyan-300 border-cyan-400/40 animate-pulse"
                            : "bg-white/10 text-slate-400 border-white/10"
                        }`}>
                          {isMusicActive ? "Activa" : "Pausada"}
                        </span>
                      </h3>
                      <p className="text-xs text-blue-200/60 font-medium">
                        Arreglo sinfónico procedimental con progresión de acordes menores, latido sub-grave y reloj de tensión
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.unlock();
                      if (isMusicActive) {
                        soundEngine.stopSuspenseMusic();
                        setIsMusicActive(false);
                      } else {
                        soundEngine.startSuspenseMusic(1);
                        setIsMusicActive(true);
                      }
                    }}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shadow-md active:scale-95 ${
                      isMusicActive
                        ? "bg-cyan-500 text-slate-950 shadow-cyan-500/30"
                        : "bg-white/10 hover:bg-white/20 text-white border border-white/20"
                    }`}
                  >
                    {isMusicActive ? (
                      <>
                        <Pause className="w-3.5 h-3.5 fill-current" />
                        Pausar Música
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current" />
                        Activar Música
                      </>
                    )}
                  </button>
                </div>

                {/* Suspense Music Volume Slider & Steppers */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-cyan-200 flex items-center gap-1.5">
                      <Sliders className="w-3.5 h-3.5 text-cyan-400" />
                      Nivel de Volumen de la Música de Suspenso
                    </span>
                    <span className="text-sm font-mono font-black text-cyan-300 bg-cyan-950/90 px-3 py-1 rounded-xl border border-cyan-400/30 shadow-inner">
                      {Math.round(musicVol * 100)}%
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        const next = Math.max(0, Math.round((musicVol - 0.05) * 100) / 100);
                        soundEngine.unlock();
                        soundEngine.setMusicVolume(next);
                        setMusicVol(next);
                      }}
                      className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-cyan-200 border border-white/10 active:scale-95 transition-all"
                    >
                      <Minus className="w-4 h-4" />
                    </button>

                    <input
                      id="admin-music-volume-slider"
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={musicVol}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        soundEngine.unlock();
                        soundEngine.setMusicVolume(val);
                        setMusicVol(val);
                      }}
                      className="flex-1 accent-cyan-400 h-2.5 bg-slate-950 rounded-lg cursor-pointer"
                    />

                    <button
                      type="button"
                      onClick={() => {
                        const next = Math.min(1, Math.round((musicVol + 0.05) * 100) / 100);
                        soundEngine.unlock();
                        soundEngine.setMusicVolume(next);
                        setMusicVol(next);
                      }}
                      className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-cyan-200 border border-white/10 active:scale-95 transition-all"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Volume Presets */}
                  <div className="grid grid-cols-5 gap-2 pt-1">
                    {[
                      { label: "Silencio (0%)", val: 0 },
                      { label: "Suave (25%)", val: 0.25 },
                      { label: "Media (50%)", val: 0.5 },
                      { label: "Intensa (75%)", val: 0.75 },
                      { label: "Máxima (100%)", val: 1.0 },
                    ].map((preset) => {
                      const isSelected = Math.abs(musicVol - preset.val) < 0.04;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            soundEngine.unlock();
                            soundEngine.setMusicVolume(preset.val);
                            setMusicVol(preset.val);
                          }}
                          className={`py-2 px-2 rounded-xl text-xs font-bold transition-all border text-center ${
                            isSelected
                              ? "bg-cyan-500/25 border-cyan-400 text-cyan-200 shadow-[0_0_12px_rgba(6,182,212,0.3)] ring-1 ring-cyan-400"
                              : "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10 hover:text-white"
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Preview Button */}
                <div className="pt-2 flex items-center justify-between border-t border-cyan-500/20">
                  <span className="text-xs text-blue-200/70 font-medium">
                    Prueba el volumen en tiempo real en los altavoces de la sala
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.unlock();
                      soundEngine.previewSuspenseMusic(6000);
                    }}
                    className="px-4 py-2 rounded-xl bg-cyan-600/30 hover:bg-cyan-600/50 text-cyan-200 text-xs font-bold transition-all flex items-center gap-2 border border-cyan-400/40 shadow-sm"
                  >
                    <Music className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Probar Música (6s)</span>
                  </button>
                </div>
              </div>

              {/* Sound Effects (Stingers) Section */}
              <div className="p-5 rounded-3xl bg-white/[0.03] border border-white/10 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-blue-500/20 text-blue-300 flex items-center justify-center">
                      <Bell className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-white uppercase tracking-wider">
                        Efectos de Sonido del Concurso
                      </h4>
                      <p className="text-[11px] text-blue-200/60">
                        Intro de pregunta, bloqueo de respuesta definitiva, aciertos y errores
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-mono font-bold text-blue-200 bg-white/10 px-2.5 py-1 rounded-lg">
                    {Math.round(sfxVol * 100)}%
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      const next = Math.max(0, Math.round((sfxVol - 0.05) * 100) / 100);
                      soundEngine.unlock();
                      soundEngine.setSfxVolume(next);
                      setSfxVol(next);
                    }}
                    className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>

                  <input
                    id="admin-sfx-volume-slider"
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={sfxVol}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      soundEngine.unlock();
                      soundEngine.setSfxVolume(val);
                      setSfxVol(val);
                    }}
                    className="flex-1 accent-blue-500 h-2 bg-slate-900 rounded-lg cursor-pointer"
                  />

                  <button
                    type="button"
                    onClick={() => {
                      const next = Math.min(1, Math.round((sfxVol + 0.05) * 100) / 100);
                      soundEngine.unlock();
                      soundEngine.setSfxVolume(next);
                      setSfxVol(next);
                    }}
                    className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* SFX Test Buttons */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.unlock();
                      soundEngine.playQuestionIntro(1);
                    }}
                    className="p-2.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-xs font-bold text-cyan-200 flex items-center justify-center gap-1.5 transition-all"
                  >
                    <span>🔔 Intro Pregunta</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.unlock();
                      soundEngine.playLockIn();
                    }}
                    className="p-2.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-xs font-bold text-amber-200 flex items-center justify-center gap-1.5 transition-all"
                  >
                    <span>🔒 Bloqueo</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.unlock();
                      soundEngine.playCorrect();
                    }}
                    className="p-2.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-xs font-bold text-emerald-200 flex items-center justify-center gap-1.5 transition-all"
                  >
                    <span>✅ Acierto</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.unlock();
                      soundEngine.playWrong();
                    }}
                    className="p-2.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-xs font-bold text-rose-200 flex items-center justify-center gap-1.5 transition-all"
                  >
                    <span>❌ Error</span>
                  </button>
                </div>
              </div>

              {/* Master Volume & Mute Section */}
              <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/10 flex items-center justify-between gap-4">
                <div>
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                    Silenciador General de la Aplicación
                  </h4>
                  <p className="text-[11px] text-blue-200/60 font-medium">
                    Silencia o activa instantáneamente todo el audio de la sesión
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.unlock();
                    const next = !isMuted;
                    soundEngine.setMuted(next);
                    setIsMuted(next);
                  }}
                  className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 border ${
                    isMuted
                      ? "bg-rose-500/20 text-rose-300 border-rose-500/40"
                      : "bg-white/10 hover:bg-white/20 text-white border-white/20"
                  }`}
                >
                  {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  <span>{isMuted ? "Quitar Silencio" : "Silenciar Todo"}</span>
                </button>
              </div>

              {/* Tournament Dynamics Banner: Ruleta Inmediata */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-cyan-950/40 to-blue-950/40 border border-cyan-400/30 flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-cyan-500/20 text-cyan-300 shrink-0">
                  <Dices className="w-5 h-5" />
                </div>
                <div>
                  <h5 className="text-xs font-bold text-white flex items-center gap-2">
                    Ruleta Inmediata al Terminar Ronda
                    <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 px-2 py-0.5 rounded-full font-bold">
                      Activada
                    </span>
                  </h5>
                  <p className="text-[11px] text-blue-200/70">
                    Al fallar, agotarse el tiempo o ganar un concursante, la ruleta se abre automáticamente de una vez para seleccionar al siguiente participante sin demoras.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: BANCO OFICIAL DE PREGUNTAS (19 PREGUNTAS) */}
          {activeTab === "questions" && (
            <div className="space-y-5 animate-in fade-in duration-200">
              {/* Header Info Banner */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-cyan-950/70 via-blue-950/60 to-indigo-950/70 border border-cyan-400/40 shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-cyan-500/20 text-cyan-300 border border-cyan-400/30 shrink-0">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-white flex items-center gap-2">
                      Banco Oficial de Preguntas
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/30 text-cyan-200 border border-cyan-400/30 font-mono">
                        19 Preguntas
                      </span>
                    </h4>
                    <p className="text-xs text-blue-200/80">
                      Marco legal: Resolución CREG 108 de 1997, Ley 142 de 1994, Constitución Política y Trámite de Recursos (CPACA Ley 1437).
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-auto">
                  <span className="text-xs text-amber-300 bg-amber-500/15 border border-amber-400/30 px-3 py-1.5 rounded-xl font-bold font-mono">
                    6 Niveles Smart
                  </span>
                </div>
              </div>

              {/* Search Bar & Filters */}
              <div className="space-y-2.5">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={questionSearchQuery}
                    onChange={(e) => setQuestionSearchQuery(e.target.value)}
                    placeholder="Buscar por norma (CREG 108, Ley 142, Art. 150), palabra clave o número (#1 a #19)..."
                    className="w-full pl-10 pr-10 py-2.5 bg-black/40 border border-white/15 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 transition-all"
                  />
                  {questionSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setQuestionSearchQuery("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white text-xs font-bold"
                    >
                      Limpiar
                    </button>
                  )}
                </div>

                {/* Level Filter Chips */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1 mr-1">
                    <Filter className="w-3 h-3" /> Filtrar:
                  </span>

                  <button
                    type="button"
                    onClick={() => setQuestionFilterLevel("ALL")}
                    className={`px-3 py-1 rounded-xl text-xs font-bold transition-all border ${
                      questionFilterLevel === "ALL"
                        ? "bg-cyan-500 text-slate-950 border-cyan-400 shadow-[0_0_10px_rgba(6,182,212,0.4)]"
                        : "bg-white/5 text-slate-300 border-white/10 hover:bg-white/10"
                    }`}
                  >
                    Todas (19)
                  </button>

                  <button
                    type="button"
                    onClick={() => setQuestionFilterLevel(1)}
                    className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all border ${
                      questionFilterLevel === 1
                        ? "bg-cyan-500 text-slate-950 border-cyan-400 shadow-[0_0_10px_rgba(6,182,212,0.4)]"
                        : "bg-white/5 text-slate-300 border-white/10 hover:bg-white/10"
                    }`}
                  >
                    Nivel 1 (10 pts)
                  </button>

                  <button
                    type="button"
                    onClick={() => setQuestionFilterLevel(2)}
                    className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all border ${
                      questionFilterLevel === 2
                        ? "bg-cyan-500 text-slate-950 border-cyan-400 shadow-[0_0_10px_rgba(6,182,212,0.4)]"
                        : "bg-white/5 text-slate-300 border-white/10 hover:bg-white/10"
                    }`}
                  >
                    Nivel 2 (20 pts)
                  </button>

                  <button
                    type="button"
                    onClick={() => setQuestionFilterLevel(3)}
                    className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all border ${
                      questionFilterLevel === 3
                        ? "bg-emerald-500 text-slate-950 border-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.4)]"
                        : "bg-white/5 text-emerald-300 border-emerald-500/30 hover:bg-white/10"
                    }`}
                  >
                    Nivel 3 🛡️ (30 pts)
                  </button>

                  <button
                    type="button"
                    onClick={() => setQuestionFilterLevel(4)}
                    className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all border ${
                      questionFilterLevel === 4
                        ? "bg-cyan-500 text-slate-950 border-cyan-400 shadow-[0_0_10px_rgba(6,182,212,0.4)]"
                        : "bg-white/5 text-slate-300 border-white/10 hover:bg-white/10"
                    }`}
                  >
                    Nivel 4 (40 pts)
                  </button>

                  <button
                    type="button"
                    onClick={() => setQuestionFilterLevel(5)}
                    className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all border ${
                      questionFilterLevel === 5
                        ? "bg-cyan-500 text-slate-950 border-cyan-400 shadow-[0_0_10px_rgba(6,182,212,0.4)]"
                        : "bg-white/5 text-slate-300 border-white/10 hover:bg-white/10"
                    }`}
                  >
                    Nivel 5 (50 pts)
                  </button>

                  <button
                    type="button"
                    onClick={() => setQuestionFilterLevel(6)}
                    className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all border ${
                      questionFilterLevel === 6
                        ? "bg-amber-500 text-slate-950 border-amber-400 shadow-[0_0_10px_rgba(245,158,11,0.4)]"
                        : "bg-white/5 text-amber-300 border-amber-500/30 hover:bg-white/10"
                    }`}
                  >
                    Nivel 6 👑 (60 pts)
                  </button>
                </div>
              </div>

              {/* Questions List */}
              <div className="space-y-4">
                {filteredQuestions.length === 0 ? (
                  <div className="p-8 text-center bg-white/5 rounded-2xl border border-white/10 text-slate-400">
                    <p className="text-sm font-bold">No se encontraron preguntas que coincidan con la búsqueda.</p>
                    <button
                      type="button"
                      onClick={() => {
                        setQuestionSearchQuery("");
                        setQuestionFilterLevel("ALL");
                      }}
                      className="mt-3 px-4 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl text-xs font-bold"
                    >
                      Restablecer filtros
                    </button>
                  </div>
                ) : (
                  filteredQuestions.map((q) => {
                    const optionLetters = ["A", "B", "C", "D"];
                    return (
                      <div
                        key={q.id}
                        className="p-5 rounded-2xl bg-white/[0.03] border border-white/10 hover:border-cyan-500/40 transition-all space-y-3.5 shadow-md"
                      >
                        {/* Question Badges Header */}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-300 font-mono font-black text-xs">
                              Pregunta #{q.questionNumber || "?"}
                            </span>
                            <span
                              className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                                q.level === 6
                                  ? "bg-amber-500/20 text-amber-300 border-amber-400/40"
                                  : q.level === 3
                                  ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/40"
                                  : "bg-cyan-500/20 text-cyan-300 border-cyan-400/40"
                              }`}
                            >
                              Nivel {q.level} • {q.points} Puntos {q.level === 3 ? "(Zona Segura)" : q.level === 6 ? "(¡Gran Campeón!)" : ""}
                            </span>
                          </div>

                          <span className="text-[11px] text-blue-200/70 font-semibold px-2.5 py-0.5 rounded-md bg-white/5 border border-white/10">
                            {q.category}
                          </span>
                        </div>

                        {/* Question Text */}
                        <h5 className="text-sm font-bold text-white leading-relaxed">
                          {q.question}
                        </h5>

                        {/* Options */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                          {q.options.map((opt, optIdx) => {
                            const isCorrect = optIdx === q.correctAnswerIndex;
                            const prefix = q.options.length === 2 ? (optIdx === 0 ? "a" : "b") : optionLetters[optIdx];

                            return (
                              <div
                                key={optIdx}
                                className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 transition-all ${
                                  isCorrect
                                    ? "bg-emerald-950/60 border-emerald-400 text-emerald-100 font-semibold shadow-[0_0_15px_rgba(16,185,129,0.2)]"
                                    : "bg-white/[0.02] border-white/10 text-slate-300"
                                }`}
                              >
                                <span
                                  className={`w-5 h-5 rounded-md flex items-center justify-center text-[11px] font-black shrink-0 ${
                                    isCorrect
                                      ? "bg-emerald-500 text-slate-950 font-bold"
                                      : "bg-white/10 text-slate-400"
                                  }`}
                                >
                                  {prefix.toUpperCase()}
                                </span>
                                <div className="flex-1 leading-snug">
                                  <span>{opt}</span>
                                  {isCorrect && (
                                    <span className="ml-2 inline-block px-1.5 py-0.5 rounded bg-emerald-500/30 border border-emerald-400/40 text-emerald-300 text-[10px] font-bold">
                                      (Correcta) ✓
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* Legal Explanation */}
                        {q.explanation && (
                          <div className="p-3 rounded-xl bg-blue-950/40 border border-blue-400/25 text-xs text-blue-200/90 leading-relaxed flex items-start gap-2">
                            <span className="text-cyan-400 text-base shrink-0">🏛️</span>
                            <div>
                              <strong className="text-cyan-300 font-bold">Fundamento Normativo: </strong>
                              <span>{q.explanation}</span>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* TAB 5: LIVE CONTROLS (WHEN GAME IS ACTIVE) */}
          {activeTab === "live" && isGameActive && (
            <div className="space-y-5">
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-400/30 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-300">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                      Estado del Cronómetro en Vivo
                    </h4>
                    <p className="text-xs text-amber-100/80 font-medium">
                      {isTimerPaused ? "El tiempo está actualmente PAUSADO" : "El tiempo está CORRIENDO"}
                    </p>
                  </div>
                </div>

                <button
                  onClick={onTogglePauseTimer}
                  className={`px-4 py-2.5 rounded-xl font-black text-xs transition-all flex items-center gap-2 shadow-md active:scale-95 ${
                    isTimerPaused
                      ? "bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-500/30"
                      : "bg-amber-600 hover:bg-amber-500 text-white shadow-amber-500/30"
                  }`}
                >
                  {isTimerPaused ? (
                    <>
                      <Play className="w-4 h-4 fill-current" />
                      Reanudar Tiempo
                    </>
                  ) : (
                    <>
                      <Pause className="w-4 h-4 fill-current" />
                      Pausar Tiempo
                    </>
                  )}
                </button>
              </div>

              {/* Extra Time Buttons */}
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-300 block">
                  Prórroga de Tiempo para el Concursante
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => {
                      if (onAddExtraTime) onAddExtraTime(15);
                      soundEngine.playOptionSelect();
                    }}
                    className="p-3 bg-white/5 hover:bg-white/10 border border-white/15 rounded-xl text-xs font-bold text-cyan-200 transition-all flex items-center justify-center gap-2"
                  >
                    <PlusCircle className="w-4 h-4 text-cyan-400" />
                    +15 Segundos
                  </button>

                  <button
                    onClick={() => {
                      if (onAddExtraTime) onAddExtraTime(30);
                      soundEngine.playOptionSelect();
                    }}
                    className="p-3 bg-white/5 hover:bg-white/10 border border-white/15 rounded-xl text-xs font-bold text-cyan-200 transition-all flex items-center justify-center gap-2"
                  >
                    <PlusCircle className="w-4 h-4 text-cyan-400" />
                    +30 Segundos
                  </button>

                  <button
                    onClick={() => {
                      if (onResetQuestionTimer) onResetQuestionTimer();
                      soundEngine.playOptionSelect();
                    }}
                    className="p-3 bg-white/5 hover:bg-white/10 border border-white/15 rounded-xl text-xs font-bold text-blue-200 transition-all flex items-center justify-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4 text-blue-400" />
                    Reiniciar {timerDuration}s
                  </button>
                </div>
              </div>

              {/* Pedagogical Question Aid for the Administrator */}
              {currentQuestion && (
                <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5" />
                      Fundamento Normativo de la Pregunta en Pantalla
                    </span>
                    <button
                      onClick={() => setShowAnswerFundament(!showAnswerFundament)}
                      className="text-[11px] font-bold text-cyan-400 hover:text-cyan-200 underline"
                    >
                      {showAnswerFundament ? "Ocultar" : "Mostrar al Moderador"}
                    </button>
                  </div>

                  <p className="text-xs text-white font-medium bg-slate-900/60 p-2.5 rounded-xl border border-white/10">
                    "{currentQuestion.question}"
                  </p>

                  {showAnswerFundament && (
                    <div className="p-3 rounded-xl bg-cyan-950/50 border border-cyan-400/30 text-xs text-cyan-200 space-y-1.5">
                      <div>
                        <strong className="text-cyan-300">Respuesta Correcta: </strong>
                        <span className="text-white font-bold">
                          {currentQuestion.options[currentQuestion.correctAnswerIndex]}
                        </span>
                      </div>
                      {currentQuestion.explanation && (
                        <div>
                          <strong className="text-cyan-300">Explicación Regulatoria: </strong>
                          <span className="text-blue-100">{currentQuestion.explanation}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {onSkipQuestion && (
                    <div className="pt-2 flex justify-end">
                      <button
                        onClick={() => {
                          if (window.confirm("¿Deseas cambiar esta pregunta por otra del mismo nivel?")) {
                            onSkipQuestion();
                          }
                        }}
                        className="px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 text-xs font-bold transition-all flex items-center gap-1.5"
                      >
                        <FastForward className="w-3.5 h-3.5 text-cyan-400" />
                        Saltar Pregunta (Moderador)
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 border-t border-white/10 bg-white/[0.02] flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span>👑 Administrador: <strong className="text-white">{admin.name}</strong></span>
            <span>•</span>
            <span>⏱️ Tiempo: <strong className="text-cyan-300">{timerDuration === 0 ? "Sin Límite" : `${timerDuration}s`}</strong></span>
          </div>

          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs transition-all border border-white/15"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
