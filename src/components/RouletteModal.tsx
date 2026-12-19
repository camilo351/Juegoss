import React, { useState, useEffect, useRef, useMemo } from "react";
import { Participant, AdministratorConfig } from "../types/game";
import { soundEngine } from "../services/soundEngine";
import { voiceAssistant } from "../services/voiceAssistant";
import { ExcelService } from "../services/excelService";
import {
  X,
  Plus,
  Trash2,
  RotateCw,
  Sparkles,
  UserCheck,
  Shuffle,
  FileSpreadsheet,
  Download,
  Upload,
  CheckCircle2,
  AlertCircle,
  Volume2,
  Lock,
  RotateCcw,
  Search,
  ClipboardPaste,
  SlidersHorizontal,
  Flame,
  Check,
  Disc,
  Crown,
  Trophy,
} from "lucide-react";
import confetti from "canvas-confetti";

interface RouletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  participants: Participant[];
  onUpdateParticipants: (list: Participant[]) => void;
  onSelectParticipant: (participant: Participant) => void;
  onResetAllParticipations?: () => void;
  admin?: AdministratorConfig;
  onSelectAdmin?: (participant: Participant) => void;
  onOpenAdminSettings?: () => void;
  onOpenAccuracyDashboard?: () => void;
  lastRoundResult?: {
    playerName: string;
    avatar: string;
    pointsWon: number;
    outcome: "victory" | "walkaway" | "eliminated" | "timeout";
    levelReached: number;
  } | null;
}

const EMOJIS = [
  "⚡", "💡", "⚖️", "📊", "🏛️", "📚", "🎯", "🌟", "🛡️", "🔮", "💼", "🚀", "👑", "🔥", "💎", "🧠", "🦁", "🍀"
];

const COLOR_PALETTE = [
  "#0284C7", "#059669", "#D97706", "#7C3AED",
  "#DB2777", "#0891B2", "#DC2626", "#0D9488",
  "#4F46E5", "#C026D3", "#65A30D", "#EA580C"
];

export const RouletteModal: React.FC<RouletteModalProps> = ({
  isOpen,
  onClose,
  participants,
  onUpdateParticipants,
  onSelectParticipant,
  onResetAllParticipations,
  admin,
  onSelectAdmin,
  onOpenAdminSettings,
  onOpenAccuracyDashboard,
  lastRoundResult,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Available participants (who haven't played yet and are not the excluded admin)
  const availableParticipants = useMemo(() => {
    return participants.filter((p) => {
      if (p.hasPlayed) return false;
      if (
        admin?.isExcludedFromRoulette &&
        (p.id === admin.id || p.name.trim().toLowerCase() === admin.name.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [participants, admin]);

  // Active pool on the wheel
  const wheelParticipants = availableParticipants.length > 0 ? availableParticipants : participants;

  const [isSpinning, setIsSpinning] = useState(false);
  const [winner, setWinner] = useState<Participant | null>(null);
  const [highlightedIndex, setHighlightedIndex] = useState<number>(0);
  const [currentAngle, setCurrentAngle] = useState(0);

  // UI state
  const [activeTab, setActiveTab] = useState<"wheel" | "manage" | "import">("wheel");
  const [rouletteMode, setRouletteMode] = useState<"wheel" | "slot">("wheel");
  const [spinSpeed, setSpinSpeed] = useState<"normal" | "turbo" | "epic">("epic");
  const [searchQuery, setSearchQuery] = useState("");

  // Manage form state
  const [newParticipantName, setNewParticipantName] = useState("");
  const [newParticipantOrg, setNewParticipantOrg] = useState("");
  const [selectedEmoji, setSelectedEmoji] = useState("⚡");

  // Bulk paste state
  const [bulkText, setBulkText] = useState("");

  // Notifications
  const [importStatus, setImportStatus] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [isImporting, setIsImporting] = useState(false);

  // Animation frame references
  const animFrameRef = useRef<number | null>(null);
  const lastTickIndexRef = useRef<number>(-1);
  const flapperAngleRef = useRef<number>(0);
  const ledPhaseRef = useRef<number>(0);

  // Slot ticker animation state
  const [slotOffset, setSlotOffset] = useState<number>(0);
  const slotContainerRef = useRef<HTMLDivElement | null>(null);

  // Current highlighted contestant for dynamic HUD
  const activeHoverContestant = wheelParticipants[highlightedIndex % Math.max(1, wheelParticipants.length)] || null;

  // Filtered list for manage tab
  const filteredParticipants = useMemo(() => {
    if (!searchQuery.trim()) return participants;
    const q = searchQuery.toLowerCase();
    return participants.filter(
      (p) => p.name.toLowerCase().includes(q) || (p.organization && p.organization.toLowerCase().includes(q))
    );
  }, [participants, searchQuery]);

  // 1. Draw High-Tech Wheel on Canvas (Optimized for 1 to 100+ participants)
  const drawWheel = (angle: number, flapperDeflection: number = 0) => {
    const canvas = canvasRef.current;
    if (!canvas || wheelParticipants.length === 0) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = Math.min(centerX, centerY) - 20;

    ctx.clearRect(0, 0, width, height);

    const total = wheelParticipants.length;
    const sliceAngle = (2 * Math.PI) / total;
    const isDense = total > 18; // Dense mode for 71 participants

    // A. Outer LED Matrix Ring
    const ledCount = Math.min(36, Math.max(20, total));
    ledPhaseRef.current += isSpinning ? 0.3 : 0.03;
    const phase = ledPhaseRef.current;

    for (let i = 0; i < ledCount; i++) {
      const ledAngle = (i / ledCount) * 2 * Math.PI;
      const ledX = centerX + Math.cos(ledAngle) * (radius + 12);
      const ledY = centerY + Math.sin(ledAngle) * (radius + 12);

      const isActive = Math.sin(phase + i * 0.7) > 0;
      ctx.save();
      ctx.beginPath();
      ctx.arc(ledX, ledY, 3, 0, 2 * Math.PI);
      ctx.fillStyle = isActive ? "#38BDF8" : "#1E293B";
      if (isActive) {
        ctx.shadowColor = "#0284C7";
        ctx.shadowBlur = 8;
      }
      ctx.fill();
      ctx.restore();
    }

    // B. Outer Metallic/Cyan Bezel
    ctx.save();
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius + 6, 0, 2 * Math.PI);
    const goldGrad = ctx.createRadialGradient(centerX, centerY, radius - 6, centerX, centerY, radius + 6);
    goldGrad.addColorStop(0, "#0369A1");
    goldGrad.addColorStop(0.5, "#38BDF8");
    goldGrad.addColorStop(1, "#082F49");
    ctx.fillStyle = goldGrad;
    ctx.shadowColor = "rgba(14, 165, 233, 0.5)";
    ctx.shadowBlur = 14;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#FFFFFF";
    ctx.stroke();
    ctx.restore();

    // C. Wheel Slices
    wheelParticipants.forEach((p, index) => {
      const startAngle = angle + index * sliceAngle;
      const endAngle = startAngle + sliceAngle;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, radius, startAngle, endAngle);
      ctx.closePath();

      // Alternate color palette
      const sliceColor = p.color || COLOR_PALETTE[index % COLOR_PALETTE.length];
      const sliceGrad = ctx.createRadialGradient(centerX, centerY, 20, centerX, centerY, radius);
      sliceGrad.addColorStop(0, "#090D1A");
      sliceGrad.addColorStop(0.4, sliceColor);
      sliceGrad.addColorStop(1, sliceColor);

      ctx.fillStyle = sliceGrad;
      ctx.fill();

      // Divider line
      ctx.lineWidth = isDense ? 0.8 : 1.5;
      ctx.strokeStyle = isDense ? "rgba(255, 255, 255, 0.25)" : "rgba(255, 255, 255, 0.4)";
      ctx.stroke();

      // Text/Marker Rendering:
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(startAngle + sliceAngle / 2);

      if (!isDense) {
        // Less than 18 participants: draw full name and emoji
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#FFFFFF";
        ctx.shadowColor = "rgba(0, 0, 0, 0.9)";
        ctx.shadowBlur = 4;
        ctx.font = "bold 13px sans-serif";
        const displayName = p.name.length > 12 ? p.name.substring(0, 11) + "…" : p.name;
        ctx.fillText(`${p.avatar} ${displayName}`, radius - 14, 0);
      } else {
        // Dense mode (e.g. 71 participants): Draw crisp outer index badge and star
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "bold 9px sans-serif";
        ctx.shadowColor = "rgba(0, 0, 0, 0.8)";
        ctx.shadowBlur = 2;
        // Show number every slice or every 2 slices
        ctx.fillText(`${index + 1}`, radius - 8, 0);
      }

      ctx.restore();
      ctx.restore();
    });

    // D. Outer Pegs
    const pegFrequency = isDense ? Math.ceil(total / 36) : 1;
    for (let i = 0; i < total; i += pegFrequency) {
      const pegAngle = angle + i * sliceAngle;
      const pegX = centerX + Math.cos(pegAngle) * (radius - 1);
      const pegY = centerY + Math.sin(pegAngle) * (radius - 1);

      ctx.save();
      ctx.beginPath();
      ctx.arc(pegX, pegY, isDense ? 2.5 : 3.5, 0, 2 * Math.PI);
      ctx.fillStyle = "#FFFFFF";
      ctx.shadowColor = "rgba(0,0,0,0.6)";
      ctx.shadowBlur = 3;
      ctx.fill();
      ctx.restore();
    }

    // E. High-Tech Center Hub
    ctx.save();
    ctx.beginPath();
    ctx.arc(centerX, centerY, 36, 0, 2 * Math.PI);
    const centerGrad = ctx.createRadialGradient(centerX, centerY, 4, centerX, centerY, 36);
    centerGrad.addColorStop(0, "#FFFFFF");
    centerGrad.addColorStop(0.5, "#0284C7");
    centerGrad.addColorStop(1, "#032442");
    ctx.fillStyle = centerGrad;
    ctx.shadowColor = "rgba(14, 165, 233, 0.8)";
    ctx.shadowBlur = 12;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#FFFFFF";
    ctx.stroke();

    // Center total badge
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`${total} 👥`, centerX, centerY - 2);
    ctx.restore();

    // F. Top Pointer Flapper
    ctx.save();
    const pinX = centerX;
    const pinY = centerY - radius - 12;

    ctx.translate(pinX, pinY);
    ctx.rotate(flapperDeflection);

    ctx.beginPath();
    ctx.moveTo(-11, -6);
    ctx.lineTo(11, -6);
    ctx.lineTo(0, 24);
    ctx.closePath();

    const pinGrad = ctx.createLinearGradient(-11, -6, 11, 24);
    pinGrad.addColorStop(0, "#EF4444");
    pinGrad.addColorStop(0.5, "#F87171");
    pinGrad.addColorStop(1, "#991B1B");
    ctx.fillStyle = pinGrad;
    ctx.shadowColor = "rgba(239, 68, 68, 0.9)";
    ctx.shadowBlur = 10;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#FFFFFF";
    ctx.stroke();
    ctx.restore();
  };

  useEffect(() => {
    if (isOpen && rouletteMode === "wheel") {
      drawWheel(currentAngle, 0);
    }
  }, [isOpen, wheelParticipants, currentAngle, rouletteMode]);

  // Spin Wheel Function
  const spinWheel = () => {
    if (isSpinning || wheelParticipants.length === 0) return;

    if (availableParticipants.length === 0) {
      alert("Todos los participantes ya jugaron su turno. Puedes reiniciar la ronda o añadir más personas.");
      return;
    }

    soundEngine.unlock();
    soundEngine.playWheelPowerSpin();
    setIsSpinning(true);
    setWinner(null);

    const total = wheelParticipants.length;
    const sliceAngle = (2 * Math.PI) / total;

    let minSpins = 6;
    let extraSpins = Math.random() * 3 + 3;
    let duration = 5400;

    if (spinSpeed === "turbo") {
      minSpins = 4;
      extraSpins = Math.random() * 2 + 2;
      duration = 3200;
    } else if (spinSpeed === "epic") {
      minSpins = 8;
      extraSpins = Math.random() * 4 + 4;
      duration = 6800;
    }

    const randomStopOffset = Math.random() * 2 * Math.PI;
    const targetTotalAngle = (minSpins + extraSpins) * 2 * Math.PI + randomStopOffset;

    const startTime = performance.now();
    const startAngle = currentAngle;
    lastTickIndexRef.current = -1;

    // Slot mode target index
    const targetWinnerIndex = Math.floor(Math.random() * total);

    const animate = (time: number) => {
      const elapsed = time - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // Smooth Quintic Ease-Out
      const easeOut = 1 - Math.pow(1 - progress, 4.5);
      const newAngle = (startAngle + targetTotalAngle * easeOut) % (2 * Math.PI);
      setCurrentAngle(newAngle);

      // Determine current pointed slice
      const topPointerAngle = (3 * Math.PI) / 2;
      let normalizedAngle = (topPointerAngle - newAngle) % (2 * Math.PI);
      if (normalizedAngle < 0) normalizedAngle += 2 * Math.PI;

      const currentSliceIndex = Math.floor(normalizedAngle / sliceAngle) % total;
      setHighlightedIndex(currentSliceIndex);

      // Slot ticker offset calculation
      if (rouletteMode === "slot") {
        const totalItemsScrolled = (minSpins * total) + targetWinnerIndex;
        setSlotOffset(totalItemsScrolled * easeOut);
      }

      if (currentSliceIndex !== lastTickIndexRef.current) {
        lastTickIndexRef.current = currentSliceIndex;
        const pitch = 0.85 + (1 - progress) * 0.8;
        soundEngine.playWheelTick(pitch);
        flapperAngleRef.current = (Math.random() - 0.5) * 0.45 * (1 - progress * 0.5);
      } else {
        flapperAngleRef.current *= 0.8;
      }

      if (rouletteMode === "wheel") {
        drawWheel(newAngle, flapperAngleRef.current);
      }

      if (progress < 1) {
        animFrameRef.current = requestAnimationFrame(animate);
      } else {
        setIsSpinning(false);
        const winningParticipant = wheelParticipants[currentSliceIndex];
        setWinner(winningParticipant);
        soundEngine.playWheelWin();

        // Voice Assistant Announcement
        voiceAssistant.callPlayerToFront(winningParticipant.name);

        confetti({
          particleCount: 110,
          spread: 90,
          origin: { y: 0.6 },
          colors: [winningParticipant.color || "#38BDF8", "#38BDF8", "#F59E0B", "#10B981", "#FFFFFF"],
        });
      }
    };

    animFrameRef.current = requestAnimationFrame(animate);
  };

  const handleShuffleParticipants = () => {
    if (isSpinning || participants.length <= 1) return;
    const shuffled = [...participants].sort(() => Math.random() - 0.5);
    onUpdateParticipants(shuffled);
  };

  // Add individual participant
  const handleAddParticipant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newParticipantName.trim()) return;

    const randomColor = COLOR_PALETTE[participants.length % COLOR_PALETTE.length];
    const newP: Participant = {
      id: `p-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      name: newParticipantName.trim(),
      avatar: selectedEmoji,
      color: randomColor,
      hasPlayed: false,
      organization: newParticipantOrg.trim() || undefined,
    };

    onUpdateParticipants([...participants, newP]);
    setNewParticipantName("");
    setNewParticipantOrg("");
  };

  // Bulk paste participants (e.g. 71 names from list)
  const handleBulkImport = () => {
    if (!bulkText.trim()) return;

    const lines = bulkText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) return;

    const newItems: Participant[] = lines.map((line, idx) => {
      // Check if format is "Name - Org" or "Name, Org" or "1. Name"
      let cleanLine = line.replace(/^\d+[\.\-\)]\s*/, "").trim();
      let name = cleanLine;
      let org: string | undefined = undefined;

      if (cleanLine.includes(" - ")) {
        const parts = cleanLine.split(" - ");
        name = parts[0].trim();
        org = parts.slice(1).join(" - ").trim();
      } else if (cleanLine.includes(";")) {
        const parts = cleanLine.split(";");
        name = parts[0].trim();
        org = parts[1]?.trim();
      } else if (cleanLine.includes("\t")) {
        const parts = cleanLine.split("\t");
        name = parts[0].trim();
        org = parts[1]?.trim();
      }

      const emoji = EMOJIS[(participants.length + idx) % EMOJIS.length];
      const color = COLOR_PALETTE[(participants.length + idx) % COLOR_PALETTE.length];

      return {
        id: `p-${Date.now()}-${idx}-${Math.random().toString(36).substring(2, 5)}`,
        name: name || `Participante ${idx + 1}`,
        avatar: emoji,
        color: color,
        hasPlayed: false,
        organization: org,
      };
    });

    onUpdateParticipants([...participants, ...newItems]);
    setBulkText("");
    setImportStatus({
      type: "success",
      message: `¡Se agregaron con éxito ${newItems.length} participantes a la ruleta!`,
    });
    setActiveTab("wheel");
  };

  // Clear all participants
  const handleClearAllParticipants = () => {
    if (participants.length === 0) return;
    if (window.confirm("¿Estás seguro de que deseas eliminar TODOS los participantes de la lista?")) {
      onUpdateParticipants([]);
      setWinner(null);
      setImportStatus({
        type: "success",
        message: "Se eliminaron todos los participantes.",
      });
    }
  };

  const handleRemoveParticipant = (id: string) => {
    onUpdateParticipants(participants.filter((p) => p.id !== id));
  };

  const handleResetParticipations = () => {
    if (onResetAllParticipations) {
      onResetAllParticipations();
    } else {
      const resetList = participants.map((p) => ({ ...p, hasPlayed: false }));
      onUpdateParticipants(resetList);
    }
    setWinner(null);
  };

  const handleConfirmWinner = (participant: Participant) => {
    voiceAssistant.callPlayerToFront(participant.name);
    onSelectParticipant(participant);
    onClose();
  };

  // Excel File Upload & Import
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    setImportStatus(null);

    try {
      const importedList = await ExcelService.importParticipantsFromExcel(file);
      onUpdateParticipants(importedList);
      setImportStatus({
        type: "success",
        message: `¡Éxito! Se importaron ${importedList.length} participantes desde "${file.name}".`,
      });
      setActiveTab("wheel");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Error al importar el archivo Excel.";
      setImportStatus({
        type: "error",
        message,
      });
    } finally {
      setIsImporting(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#030712]/90 backdrop-blur-2xl animate-in fade-in duration-200">
      <div className="relative w-full max-w-3xl bg-[#050b18]/95 border border-white/20 rounded-3xl shadow-[0_0_70px_rgba(14,165,233,0.35)] overflow-hidden flex flex-col max-h-[95vh] backdrop-blur-2xl">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-3.5 border-b border-white/15 bg-white/5 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 border border-cyan-400/30 flex items-center justify-center text-xl shadow-[0_0_15px_rgba(6,182,212,0.3)] backdrop-blur-md">
              👑
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-cyan-100 to-cyan-300 tracking-wide">
                  Ruleta de Sorteo Smart
                </h2>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-400/30 font-bold">
                  {availableParticipants.length} de {participants.length} listos
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-blue-200/70">
                Diseñada para grupos grandes (71+ personas) con radar en vivo y detector de turnos
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Tab switch */}
            <div className="flex bg-white/10 p-1 rounded-xl border border-white/15 backdrop-blur-md">
              <button
                id="btn-tab-wheel"
                onClick={() => setActiveTab("wheel")}
                className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                  activeTab === "wheel"
                    ? "bg-cyan-600 text-white shadow-[0_0_10px_rgba(6,182,212,0.5)]"
                    : "text-blue-200/70 hover:text-white"
                }`}
              >
                Girar
              </button>
              <button
                id="btn-tab-manage"
                onClick={() => setActiveTab("manage")}
                className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                  activeTab === "manage"
                    ? "bg-cyan-600 text-white shadow-[0_0_10px_rgba(6,182,212,0.5)]"
                    : "text-blue-200/70 hover:text-white"
                }`}
              >
                Lista ({participants.length})
              </button>
              <button
                id="btn-tab-import"
                onClick={() => setActiveTab("import")}
                className={`px-3 py-1 text-xs font-bold rounded-lg transition-all flex items-center gap-1 ${
                  activeTab === "import"
                    ? "bg-emerald-600 text-white shadow-[0_0_10px_rgba(16,185,129,0.5)]"
                    : "text-emerald-300 hover:text-white"
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                Cargar
              </button>
            </div>

            <button
              id="btn-close-roulette"
              disabled={isSpinning}
              onClick={onClose}
              className="p-2 text-blue-200/70 hover:text-white rounded-xl hover:bg-white/10 transition-colors disabled:opacity-30"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Status notification banner */}
        {importStatus && (
          <div
            className={`px-6 py-2.5 flex items-center justify-between text-xs font-bold border-b ${
              importStatus.type === "success"
                ? "bg-emerald-500/20 text-emerald-200 border-emerald-500/30"
                : "bg-rose-500/20 text-rose-200 border-rose-500/30"
            }`}
          >
            <div className="flex items-center gap-2">
              {importStatus.type === "success" ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-400" />
              )}
              <span>{importStatus.message}</span>
            </div>
            <button
              onClick={() => setImportStatus(null)}
              className="text-xs hover:underline opacity-80"
            >
              Cerrar
            </button>
          </div>
        )}

        {/* All Participants Played Warning Banner */}
        {participants.length > 0 && availableParticipants.length === 0 && (
          <div className="px-6 py-2.5 bg-amber-500/20 border-b border-amber-500/30 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-bold text-amber-200">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Todos los {participants.length} participantes registrados ya jugaron su turno.</span>
            </div>
            <button
              onClick={handleResetParticipations}
              className="px-3 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-lg transition-all flex items-center gap-1 shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reiniciar Ronda para Todos
            </button>
          </div>
        )}

        {/* Empty Participants Banner */}
        {participants.length === 0 && (
          <div className="px-6 py-3 bg-cyan-500/20 border-b border-cyan-500/30 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-bold text-cyan-200">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-300 shrink-0" />
              <span>No hay participantes en la lista. ¡Importa tu archivo Excel o pega los nombres de tu grupo!</span>
            </div>
            <button
              onClick={() => setActiveTab("import")}
              className="px-3 py-1 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black rounded-lg transition-all flex items-center gap-1 shrink-0"
            >
              <Upload className="w-3.5 h-3.5" />
              Cargar Participantes
            </button>
          </div>
        )}

        {/* Modal Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 flex flex-col items-center justify-center">
          {activeTab === "wheel" ? (
            <div className="flex flex-col items-center w-full gap-3 max-w-xl">
              {/* Last Round Completed Result Alert */}
              {lastRoundResult && (
                <div className="w-full bg-gradient-to-r from-cyan-950/80 via-blue-900/50 to-cyan-950/80 border border-cyan-400/40 rounded-2xl p-3 shadow-[0_0_20px_rgba(6,182,212,0.2)] flex items-center justify-between gap-3 text-left animate-in fade-in duration-200">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-2xl p-1.5 bg-white/10 rounded-xl border border-white/20 shrink-0">
                      {lastRoundResult.avatar}
                    </span>
                    <div className="truncate">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[9px] uppercase font-black px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/30">
                          Ronda Terminada
                        </span>
                        <span className="text-[11px] text-blue-200/70 font-semibold truncate">
                          {lastRoundResult.outcome === "victory"
                            ? "👑 ¡Victoria!"
                            : lastRoundResult.outcome === "timeout"
                            ? "⏱️ Tiempo agotado"
                            : lastRoundResult.outcome === "walkaway"
                            ? "🎯 Retiro seguro"
                            : "❌ Concluida"}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm font-black text-white mt-0.5 truncate">
                        {lastRoundResult.playerName}:{" "}
                        <span className="text-amber-300 font-mono font-bold">
                          {lastRoundResult.pointsWon} pts
                        </span>{" "}
                        <span className="text-[11px] text-blue-200/60 font-normal">
                          (Nivel {lastRoundResult.levelReached}/6)
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 flex flex-col items-end">
                    <span className="text-[10px] text-cyan-300 font-bold uppercase tracking-wider">
                      Siguiente Turno
                    </span>
                    <span className="text-xs text-white font-bold">
                      ¡Gira la ruleta! 🎯
                    </span>
                  </div>
                </div>
              )}

              {/* Administrator Moderator Banner */}
              {admin && (
                <div className="w-full px-3.5 py-2 rounded-2xl bg-cyan-950/40 border border-cyan-500/30 flex items-center justify-between text-xs backdrop-blur-md shadow-sm">
                  <div className="flex items-center gap-2 truncate">
                    <span className="text-base">{admin.avatar || "👑"}</span>
                    <div className="truncate">
                      <span className="text-blue-200/80 font-medium text-[11px] block">
                        Moderador de Sesión:
                      </span>
                      <span className="font-bold text-white text-xs truncate block">
                        {admin.name}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {admin.isExcludedFromRoulette && (
                      <span className="text-[9px] px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-400/30 font-semibold hidden sm:inline">
                        Excluido del sorteo
                      </span>
                    )}
                    {onOpenAdminSettings && (
                      <button
                        onClick={onOpenAdminSettings}
                        className="px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/30 text-cyan-200 text-[10px] font-bold transition-all"
                      >
                        Cambiar Admin
                      </button>
                    )}
                  </div>
                </div>
              )}
              
              {/* Dynamic Live Spotlight HUD Box (Always displays the name under the pointer in high definition!) */}
              {wheelParticipants.length > 0 && (
                <div className={`w-full p-3 rounded-2xl border transition-all duration-200 flex items-center justify-between gap-3 backdrop-blur-xl ${
                  winner 
                    ? "bg-gradient-to-r from-amber-500/20 via-yellow-500/30 to-amber-500/20 border-yellow-400 shadow-[0_0_30px_rgba(234,179,8,0.4)] scale-102"
                    : isSpinning
                    ? "bg-cyan-950/70 border-cyan-400/50 shadow-[0_0_20px_rgba(6,182,212,0.3)] animate-pulse"
                    : "bg-white/10 border-white/15 shadow-md"
                }`}>
                  <div className="flex items-center gap-3 overflow-hidden">
                    <span className="text-3xl p-2 bg-white/10 rounded-xl border border-white/20 shrink-0">
                      {winner ? winner.avatar : activeHoverContestant?.avatar || "⚡"}
                    </span>
                    <div className="truncate">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] uppercase font-bold tracking-wider text-cyan-300">
                          {winner ? "🎉 ¡GANADOR DEL SORTEO!" : isSpinning ? "🎯 EN LA MIRA..." : "👁️ CONCURSANTE APUNTADO"}
                        </span>
                        <span className="text-[10px] px-2 py-0.2 bg-white/10 rounded-full text-blue-200/80 font-mono">
                          #{((highlightedIndex % wheelParticipants.length) + 1)} / {wheelParticipants.length}
                        </span>
                      </div>
                      <h4 className="text-base sm:text-lg font-black text-white truncate leading-tight">
                        {winner ? winner.name : activeHoverContestant?.name || "Gira la ruleta"}
                      </h4>
                      {(winner?.organization || activeHoverContestant?.organization) && (
                        <p className="text-[11px] text-cyan-200/80 truncate">
                          {winner?.organization || activeHoverContestant?.organization}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Roulette Display Mode Toggle Button */}
                  <div className="flex items-center gap-1 bg-black/40 p-1 rounded-xl border border-white/10 shrink-0">
                    <button
                      type="button"
                      disabled={isSpinning}
                      onClick={() => setRouletteMode("wheel")}
                      title="Vista Rueda Circular"
                      className={`p-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
                        rouletteMode === "wheel"
                          ? "bg-cyan-600 text-white shadow"
                          : "text-blue-200/50 hover:text-white"
                      }`}
                    >
                      <Disc className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Rueda</span>
                    </button>
                    <button
                      type="button"
                      disabled={isSpinning}
                      onClick={() => setRouletteMode("slot")}
                      title="Vista Tambor / Slot Machine (Ideal para 71+ nombres)"
                      className={`p-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
                        rouletteMode === "slot"
                          ? "bg-cyan-600 text-white shadow"
                          : "text-blue-200/50 hover:text-white"
                      }`}
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Tambor</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Center Game Roulette: Wheel or Slot mode */}
              {wheelParticipants.length === 0 ? (
                <div className="py-12 px-6 text-center flex flex-col items-center gap-4 bg-white/5 border border-white/10 rounded-3xl w-full">
                  <div className="w-16 h-16 rounded-3xl bg-cyan-500/20 border border-cyan-400/30 flex items-center justify-center text-3xl">
                    👥
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-white">Lista de Participantes Vacía</h3>
                    <p className="text-xs text-blue-200/70 max-w-sm mt-1">
                      Para comenzar a sortear los turnos, carga tu archivo de Excel o escribe los nombres en la pestaña de carga.
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab("import")}
                    className="px-6 py-3 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold rounded-2xl text-sm shadow-[0_0_20px_rgba(6,182,212,0.4)] flex items-center gap-2 transition-all"
                  >
                    <Upload className="w-4 h-4" />
                    Cargar Nombres Ahora
                  </button>
                </div>
              ) : rouletteMode === "wheel" ? (
                /* Mode 1: Radial Wheel */
                <div className="relative flex items-center justify-center my-1">
                  <div className="relative rounded-full p-2 bg-gradient-to-b from-white/15 to-transparent border border-white/20 shadow-[0_0_50px_rgba(8,145,178,0.4)]">
                    <canvas
                      ref={canvasRef}
                      width={360}
                      height={360}
                      className="max-w-[270px] max-h-[270px] sm:max-w-[340px] sm:max-h-[340px] cursor-pointer"
                      onClick={spinWheel}
                    />
                  </div>
                </div>
              ) : (
                /* Mode 2: 3D Slot Cylinder (TV Show Ticker) */
                <div className="w-full relative py-2">
                  <div 
                    ref={slotContainerRef}
                    className="relative w-full h-[220px] bg-slate-950/80 border border-cyan-400/30 rounded-3xl overflow-hidden shadow-[0_0_40px_rgba(6,182,212,0.25)] flex flex-col justify-center items-center"
                  >
                    {/* Top & Bottom Vignette Overlay */}
                    <div className="absolute top-0 inset-x-0 h-16 bg-gradient-to-b from-[#050b18] to-transparent z-10 pointer-events-none"></div>
                    <div className="absolute bottom-0 inset-x-0 h-16 bg-gradient-to-t from-[#050b18] to-transparent z-10 pointer-events-none"></div>

                    {/* Central Target Spotlight Bracket */}
                    <div className="absolute inset-x-3 h-14 border-y-2 border-cyan-400 bg-cyan-500/15 z-10 pointer-events-none flex items-center justify-between px-4 shadow-[0_0_25px_rgba(6,182,212,0.3)]">
                      <span className="text-cyan-300 text-xs font-black">▶</span>
                      <span className="text-cyan-300 text-xs font-black">◀</span>
                    </div>

                    {/* Scrolling participant list */}
                    <div className="flex flex-col items-center transition-none w-full">
                      {[-2, -1, 0, 1, 2].map((offset) => {
                        const total = wheelParticipants.length;
                        const effectiveIndex = ((highlightedIndex + offset) % total + total) % total;
                        const item = wheelParticipants[effectiveIndex];
                        const isCenter = offset === 0;

                        return (
                          <div
                            key={offset}
                            className={`h-11 flex items-center justify-center gap-3 w-full px-6 transition-all duration-100 ${
                              isCenter
                                ? "scale-110 text-white font-black opacity-100"
                                : "text-blue-200/40 font-medium scale-90 opacity-40 blur-[0.5px]"
                            }`}
                          >
                            <span className="text-xl">{item?.avatar}</span>
                            <span className="text-sm sm:text-base truncate max-w-[280px]">
                              {item?.name}
                            </span>
                            {item?.organization && (
                              <span className="text-[10px] text-cyan-300/60 hidden sm:inline truncate max-w-[120px]">
                                ({item.organization})
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Speed Mode Selector & Controls */}
              {wheelParticipants.length > 0 && !winner && (
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <div className="flex items-center gap-1.5 bg-white/5 p-1 rounded-2xl border border-white/10 text-xs">
                    <span className="text-[11px] text-cyan-300/80 font-bold px-2">Velocidad:</span>
                    <button
                      type="button"
                      disabled={isSpinning}
                      onClick={() => setSpinSpeed("normal")}
                      className={`px-2.5 py-1 rounded-xl font-bold transition-all ${
                        spinSpeed === "normal"
                          ? "bg-blue-600 text-white shadow-md"
                          : "text-blue-200/60 hover:text-white"
                      }`}
                    >
                      Normal
                    </button>
                    <button
                      type="button"
                      disabled={isSpinning}
                      onClick={() => setSpinSpeed("turbo")}
                      className={`px-2.5 py-1 rounded-xl font-bold transition-all ${
                        spinSpeed === "turbo"
                          ? "bg-cyan-600 text-white shadow-md"
                          : "text-blue-200/60 hover:text-white"
                      }`}
                    >
                      ⚡ Turbo
                    </button>
                    <button
                      type="button"
                      disabled={isSpinning}
                      onClick={() => setSpinSpeed("epic")}
                      className={`px-2.5 py-1 rounded-xl font-bold transition-all ${
                        spinSpeed === "epic"
                          ? "bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 shadow-md font-black"
                          : "text-blue-200/60 hover:text-white"
                      }`}
                    >
                      🌟 Épico
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={isSpinning}
                    onClick={handleShuffleParticipants}
                    title="Mezclar el orden de los concursantes"
                    className="p-2 bg-white/10 hover:bg-white/20 text-cyan-200 hover:text-white border border-white/15 rounded-xl text-xs font-bold transition-all flex items-center gap-1 backdrop-blur-md"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    <span>Mezclar</span>
                  </button>
                </div>
              )}

              {/* Spin Button or Tournament Completed Actions */}
              {wheelParticipants.length > 0 && (
                <div className="flex flex-col items-center gap-3 w-full max-w-sm">
                  {availableParticipants.length === 0 ? (
                    <div className="w-full bg-gradient-to-r from-amber-950/80 via-yellow-950/60 to-amber-950/80 border border-amber-400/50 p-4 rounded-3xl text-center space-y-3 shadow-[0_0_30px_rgba(251,191,36,0.3)] animate-in zoom-in-95 duration-200">
                      <div className="flex items-center justify-center gap-2 text-amber-300 font-black text-sm uppercase tracking-wider">
                        <span>👑</span>
                        <span>¡Todos los participantes han jugado!</span>
                        <span>👑</span>
                      </div>
                      <p className="text-xs text-amber-100/80">
                        La ronda de todos los concursantes ha terminado. Revisa el podio de ganadores y el ranking oficial.
                      </p>
                      <div className="flex flex-col gap-2 pt-1">
                        {onOpenAccuracyDashboard && (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onOpenAccuracyDashboard();
                            }}
                            className="w-full py-3 px-4 bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-[0_0_20px_rgba(251,191,36,0.4)] transition-all flex items-center justify-center gap-1.5 active:scale-95"
                          >
                            <Trophy className="w-4 h-4" />
                            <span>Ver Dashboard de Puestos</span>
                          </button>
                        )}
                        {onResetAllParticipations && (
                          <button
                            type="button"
                            onClick={onResetAllParticipations}
                            className="w-full py-2.5 px-4 bg-white/10 hover:bg-white/20 text-white font-bold text-xs rounded-xl border border-white/20 transition-all flex items-center justify-center gap-1.5"
                          >
                            <RotateCw className="w-3.5 h-3.5" />
                            <span>Reiniciar Ronda para Todos</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <button
                      id="btn-spin-wheel"
                      onClick={spinWheel}
                      disabled={isSpinning}
                      className={`w-full py-4 px-6 rounded-2xl font-black text-base tracking-wider transition-all flex items-center justify-center gap-2 uppercase shadow-xl ${
                        isSpinning
                          ? "bg-white/5 text-slate-500 cursor-not-allowed border border-white/10"
                          : "bg-gradient-to-r from-cyan-600 via-blue-600 to-indigo-600 hover:from-cyan-500 hover:to-blue-500 text-white border border-cyan-400/40 shadow-[0_0_25px_rgba(6,182,212,0.4)] active:scale-95 hover:scale-[1.02]"
                      }`}
                    >
                      <RotateCw className={`w-5 h-5 ${isSpinning ? "animate-spin" : ""}`} />
                      {isSpinning
                        ? "Sorteando..."
                        : `¡Girar Ruleta (${availableParticipants.length} Concursantes)!`}
                    </button>
                  )}

                  {/* Winner Popup Card */}
                  {winner && !isSpinning && (
                    <div className="w-full bg-cyan-950/80 border border-cyan-400/50 p-5 rounded-3xl shadow-2xl flex flex-col items-center gap-2.5 animate-in zoom-in-95 duration-300 backdrop-blur-xl">
                      <div className="flex items-center gap-2 text-yellow-400 font-bold text-xs uppercase tracking-wider">
                        <Sparkles className="w-4 h-4 text-yellow-400" />
                        ¡CONCURSANTE SELECCIONADO!
                        <Sparkles className="w-4 h-4 text-yellow-400" />
                      </div>
                      <div className="flex items-center gap-3 my-1">
                        <span className="text-4xl p-2.5 bg-white/10 rounded-2xl border border-white/20 shadow">
                          {winner.avatar}
                        </span>
                        <div className="text-left">
                          <span className="text-2xl font-black text-white tracking-wide block leading-tight">
                            {winner.name}
                          </span>
                          {winner.organization && (
                            <span className="text-xs text-cyan-200/80 font-medium">
                              {winner.organization}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex gap-2 w-full mt-2">
                        <button
                          onClick={() => voiceAssistant.callPlayerToFront(winner.name)}
                          title="Llamar al Concursante con Asistente de Voz"
                          className="p-3.5 bg-cyan-600/30 hover:bg-cyan-600/50 border border-cyan-400/40 text-cyan-200 rounded-2xl transition-all flex items-center justify-center"
                        >
                          <Volume2 className="w-5 h-5" />
                        </button>

                        <button
                          id="btn-confirm-selected-player"
                          onClick={() => handleConfirmWinner(winner)}
                          className="flex-1 py-3.5 px-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm uppercase tracking-wider rounded-2xl transition-all flex items-center justify-center gap-2 shadow-[0_0_25px_rgba(16,185,129,0.4)] active:scale-95"
                        >
                          <UserCheck className="w-5 h-5" />
                          ¡Pase al Frente a Jugar!
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : activeTab === "manage" ? (
            /* TAB 2: Manage Participants (Search, Add, Clear, List for 71+ contestants) */
            <div className="w-full max-w-xl flex flex-col gap-4">
              
              {/* Header Bar with Search & Quick Actions */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 p-3.5 bg-white/5 border border-white/10 rounded-2xl">
                {/* Search input */}
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-blue-200/50 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Buscar concursante o área..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-white/10 border border-white/15 pl-9 pr-3 py-1.5 rounded-xl text-xs text-white placeholder-blue-200/40 focus:outline-none focus:border-cyan-400"
                  />
                </div>

                {/* Bulk Actions */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleResetParticipations}
                    title="Reiniciar todos los estados para que puedan volver a jugar"
                    className="px-2.5 py-1.5 bg-white/10 hover:bg-white/20 text-cyan-200 border border-white/15 rounded-xl text-xs font-bold transition-all flex items-center gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reiniciar Turnos</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleClearAllParticipants}
                    title="Eliminar todos los participantes de la lista"
                    className="px-2.5 py-1.5 bg-rose-500/20 hover:bg-rose-500/40 text-rose-300 border border-rose-500/30 rounded-xl text-xs font-bold transition-all flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Borrar Todo</span>
                  </button>
                </div>
              </div>

              {/* Add New Participant Form */}
              <form onSubmit={handleAddParticipant} className="flex flex-col gap-2.5 bg-white/5 p-4 rounded-2xl border border-white/10">
                <label className="text-xs font-bold text-cyan-200/90 flex items-center justify-between">
                  <span>Añadir Concursante Individual:</span>
                  <span className="text-[10px] text-blue-200/50">o usa la pestaña "Cargar" para importar listas</span>
                </label>
                
                <div className="flex flex-wrap gap-1.5 py-1 bg-black/20 p-2 rounded-xl border border-white/10">
                  {EMOJIS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setSelectedEmoji(em)}
                      className={`p-1.5 text-base rounded-lg transition-all ${
                        selectedEmoji === em ? "bg-cyan-500/40 border border-cyan-400 scale-110 shadow" : "hover:bg-white/10"
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    id="input-participant-name"
                    type="text"
                    placeholder="Nombre completo..."
                    value={newParticipantName}
                    onChange={(e) => setNewParticipantName(e.target.value)}
                    maxLength={35}
                    className="flex-1 bg-white/10 border border-white/20 text-white placeholder-blue-200/40 px-3.5 py-2 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-cyan-400"
                  />
                  <input
                    id="input-participant-org"
                    type="text"
                    placeholder="Área o entidad (opcional)..."
                    value={newParticipantOrg}
                    onChange={(e) => setNewParticipantOrg(e.target.value)}
                    maxLength={30}
                    className="sm:w-44 bg-white/10 border border-white/20 text-white placeholder-blue-200/40 px-3.5 py-2 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-cyan-400"
                  />
                  <button
                    id="btn-add-participant"
                    type="submit"
                    className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-xl text-xs sm:text-sm flex items-center justify-center gap-1 transition-all shadow-[0_0_15px_rgba(6,182,212,0.4)]"
                  >
                    <Plus className="w-4 h-4" />
                    Añadir
                  </button>
                </div>
              </form>

              {/* Scrollable Participants List */}
              <div className="flex flex-col gap-2 max-h-72 overflow-y-auto pr-1">
                <div className="text-xs font-semibold text-blue-200/70 mb-0.5 flex items-center justify-between px-1">
                  <span>
                    Mostrando {filteredParticipants.length} de {participants.length} participantes:
                  </span>
                  <span className="text-[11px] text-cyan-300 font-bold">
                    {availableParticipants.length} pendientes por jugar
                  </span>
                </div>

                {filteredParticipants.length === 0 ? (
                  <div className="p-8 text-center bg-white/5 border border-white/10 rounded-2xl text-xs text-blue-200/50">
                    No se encontraron participantes con "{searchQuery}".
                  </div>
                ) : (
                  filteredParticipants.map((p, idx) => {
                    const hasPlayed = !!p.hasPlayed;
                    return (
                      <div
                        key={p.id}
                        className={`flex items-center justify-between p-2.5 sm:p-3 border rounded-2xl backdrop-blur-md transition-colors ${
                          hasPlayed
                            ? "bg-slate-900/60 border-white/5 opacity-70"
                            : "bg-white/5 border-white/10 hover:bg-white/10"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 truncate">
                          <span className="text-[11px] font-mono text-blue-200/40 w-6 shrink-0">
                            #{idx + 1}
                          </span>
                          <div
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: p.color || "#38BDF8" }}
                          ></div>
                          <span className="text-lg shrink-0">{p.avatar}</span>
                          <div className="truncate">
                            <div className="flex items-center gap-2 truncate">
                              <span className="font-bold text-slate-100 text-xs sm:text-sm truncate">
                                {p.name}
                              </span>
                              {admin && (admin.id === p.id || admin.name.trim().toLowerCase() === p.name.trim().toLowerCase()) ? (
                                <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-400/40 font-bold shrink-0 flex items-center gap-1">
                                  <Crown className="w-2.5 h-2.5 text-cyan-400" /> Admin
                                </span>
                              ) : hasPlayed ? (
                                <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700 font-bold shrink-0 flex items-center gap-1">
                                  <Lock className="w-2.5 h-2.5" /> Jugó
                                </span>
                              ) : (
                                <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold shrink-0">
                                  🟢 Listo
                                </span>
                              )}
                            </div>
                            {p.organization && (
                              <span className="text-[10px] text-cyan-300/80 truncate block">{p.organization}</span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0 ml-2">
                          {onSelectAdmin && (
                            <button
                              onClick={() => onSelectAdmin(p)}
                              title={
                                admin && (admin.id === p.id || admin.name.trim().toLowerCase() === p.name.trim().toLowerCase())
                                  ? "Administrador actual de la sesión"
                                  : "Escoger a esta persona como Administrador / Moderador"
                              }
                              className={`p-1.5 rounded-xl border text-xs font-bold transition-all flex items-center gap-1 ${
                                admin && (admin.id === p.id || admin.name.trim().toLowerCase() === p.name.trim().toLowerCase())
                                  ? "bg-cyan-500/30 text-cyan-200 border-cyan-400/50 shadow-sm"
                                  : "bg-white/5 hover:bg-cyan-500/20 text-slate-400 hover:text-cyan-300 border-white/10"
                              }`}
                            >
                              <Crown className="w-3.5 h-3.5 text-cyan-400" />
                              <span className="hidden md:inline text-[10px]">
                                {admin && (admin.id === p.id || admin.name.trim().toLowerCase() === p.name.trim().toLowerCase())
                                  ? "Admin"
                                  : "Hacer Admin"}
                              </span>
                            </button>
                          )}

                          <button
                            disabled={hasPlayed}
                            onClick={() => handleConfirmWinner(p)}
                            title={hasPlayed ? "Este participante ya jugó su turno" : "Seleccionar directamente"}
                            className={`px-2.5 py-1 text-xs font-bold rounded-xl transition-all border flex items-center gap-1 ${
                              hasPlayed
                                ? "opacity-30 cursor-not-allowed bg-white/5 text-slate-500 border-white/5"
                                : "bg-cyan-500/20 hover:bg-cyan-500 hover:text-slate-950 text-cyan-300 border-cyan-400/30"
                            }`}
                          >
                            <UserCheck className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Jugar</span>
                          </button>
                          <button
                            onClick={() => handleRemoveParticipant(p.id)}
                            title="Eliminar de la lista"
                            className="p-1.5 text-blue-200/50 hover:text-rose-400 rounded-xl transition-colors hover:bg-white/10"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          ) : (
            /* TAB 3: Fast Load / Import (Excel & Bulk Paste) */
            <div className="w-full max-w-xl flex flex-col gap-4">
              
              {/* Option A: Excel File Import */}
              <div className="bg-white/5 border border-white/10 rounded-3xl p-5 backdrop-blur-xl flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.3)]">
                    <FileSpreadsheet className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-white">
                      1. Importar Archivo Excel (.xlsx / .xls / .csv)
                    </h3>
                    <p className="text-[11px] text-blue-200/70">
                      Sube tu plantilla con la lista de participantes y sus áreas
                    </p>
                  </div>
                </div>

                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-emerald-400/40 hover:border-emerald-400 bg-emerald-950/20 hover:bg-emerald-950/30 rounded-2xl p-4 text-center cursor-pointer transition-all flex flex-col items-center gap-2 group"
                >
                  <Upload className="w-5 h-5 text-emerald-300 group-hover:scale-110 transition-transform" />
                  <div>
                    <p className="text-xs font-bold text-white">
                      {isImporting ? "Procesando archivo..." : "Haz clic aquí para seleccionar tu archivo Excel"}
                    </p>
                    <p className="text-[10px] text-emerald-200/60 mt-0.5">
                      Formatos soportados: .xlsx, .xls, .csv
                    </p>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    className="hidden"
                    onChange={handleFileUpload}
                    disabled={isImporting}
                  />
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] text-blue-200/60">¿No tienes plantilla?</span>
                  <button
                    type="button"
                    onClick={() => ExcelService.downloadParticipantsTemplate()}
                    className="px-3 py-1 bg-cyan-600/30 hover:bg-cyan-600 text-cyan-200 hover:text-white border border-cyan-400/40 rounded-xl text-xs font-bold transition-all flex items-center gap-1"
                  >
                    <Download className="w-3 h-3" />
                    Descargar Plantilla Modelo
                  </button>
                </div>
              </div>

              {/* Option B: Fast Bulk Paste (Paste 71 names directly) */}
              <div className="bg-white/5 border border-white/10 rounded-3xl p-5 backdrop-blur-xl flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 border border-cyan-400/30 flex items-center justify-center text-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.3)]">
                    <ClipboardPaste className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-white">
                      2. Pegado Rápido de Nombres (1 por línea)
                    </h3>
                    <p className="text-[11px] text-blue-200/70">
                      Copia y pega tu lista de 71 participantes directamente desde Word, Teams o bloc de notas
                    </p>
                  </div>
                </div>

                <textarea
                  rows={4}
                  placeholder={`Ejemplo:\nJuan Carlos Pérez - Regulación CREG\nMaría Elena Gómez - Jurídica\nCarlos Silva - Operaciones\nDiana Martínez`}
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  className="w-full bg-white/10 border border-white/20 rounded-2xl p-3 text-xs text-white placeholder-blue-200/30 focus:outline-none focus:border-cyan-400 resize-none font-mono"
                />

                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-cyan-300/80 font-bold">
                    {bulkText.split(/\r?\n/).filter((l) => l.trim()).length} nombres detectados
                  </span>
                  <button
                    type="button"
                    disabled={!bulkText.trim()}
                    onClick={handleBulkImport}
                    className="px-4 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 disabled:opacity-30 text-white font-bold rounded-xl text-xs shadow-md flex items-center gap-1.5 transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Cargar Nombres Pegados
                  </button>
                </div>
              </div>

            </div>
          )}
        </div>
      </div>
    </div>
  );
};
