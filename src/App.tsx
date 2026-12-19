/**
 * ¿Quién Quiere Ser Smart?
 * Aplicación Interactiva de Trivia Regulatoria y Normativa
 */

import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  Question,
  Participant,
  LifelinesState,
  GameStage,
  GameRecord,
  PersonalStats,
  AdministratorConfig,
} from "./types/game";
import {
  INITIAL_QUESTIONS_POOL,
  POINT_LADDER,
  DEFAULT_PARTICIPANTS,
  INITIAL_LEADERBOARD,
} from "./data/defaultQuestions";
import { soundEngine } from "./services/soundEngine";
import { voiceAssistant } from "./services/voiceAssistant";
import confetti from "canvas-confetti";
import { Header } from "./components/Header";
import { Timer } from "./components/Timer";
import { MoneyLadder } from "./components/MoneyLadder";
import { QuestionCard } from "./components/QuestionCard";
import { RouletteModal } from "./components/RouletteModal";
import { LeaderboardModal } from "./components/LeaderboardModal";
import { GameOverModal } from "./components/GameOverModal";
import { BottomLeaderboard } from "./components/BottomLeaderboard";
import { AccuracyDashboardModal } from "./components/AccuracyDashboardModal";
import { AdminSettingsModal } from "./components/AdminSettingsModal";
import { PublishStandaloneModal } from "./components/PublishStandaloneModal";
import {
  Play,
  RotateCw,
  Trophy,
  Users,
  Sparkles,
  Zap,
  Target,
  Flame,
  Crown,
  Clock,
  Settings,
  Settings2,
} from "lucide-react";

const GUEST_PARTICIPANT: Participant = {
  id: "p-guest",
  name: "Participante Invitado",
  avatar: "👤",
  color: "#06B6D4",
  hasPlayed: false,
};

interface PreloadedSessionState {
  participants?: Participant[];
  admin?: AdministratorConfig;
  timerDuration?: number;
}

function getPreloadedState(): PreloadedSessionState | null {
  try {
    const win = window as unknown as { __QQSM_PRELOADED_STATE__?: PreloadedSessionState };
    return win.__QQSM_PRELOADED_STATE__ || null;
  } catch {
    return null;
  }
}

export default function App() {
  // LocalStorage state initialization (with standalone preloaded state fallback)
  const [participants, setParticipants] = useState<Participant[]>(() => {
    const preloaded = getPreloadedState();
    try {
      const saved = localStorage.getItem("qqsm_participants");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          // If it contains the old default mock players, reset to empty
          const isOldMock =
            parsed.some((p) => p.name === "Camilo Hernández") &&
            parsed.some((p) => p.name === "Elena Ramos");
          if (isOldMock) {
            localStorage.removeItem("qqsm_participants");
            return Array.isArray(preloaded?.participants) ? preloaded.participants : [];
          }
          if (parsed.length === 0 && Array.isArray(preloaded?.participants) && preloaded.participants.length > 0) {
            return preloaded.participants;
          }
          return parsed;
        }
      }
      if (Array.isArray(preloaded?.participants)) {
        return preloaded.participants;
      }
      return DEFAULT_PARTICIPANTS;
    } catch {
      return Array.isArray(preloaded?.participants) ? preloaded.participants : DEFAULT_PARTICIPANTS;
    }
  });

  const [activeParticipant, setActiveParticipant] = useState<Participant>(() => {
    try {
      const saved = localStorage.getItem("qqsm_active_participant");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.name && parsed.name !== "Camilo Hernández") {
          return parsed;
        }
      }
    } catch {}
    return DEFAULT_PARTICIPANTS[0] || GUEST_PARTICIPANT;
  });

  // When participants list changes, ensure active participant is updated if needed
  useEffect(() => {
    if (participants.length > 0) {
      if (activeParticipant.id === "p-guest" || !participants.some((p) => p.id === activeParticipant.id)) {
        const available = participants.find((p) => !p.hasPlayed) || participants[0];
        setActiveParticipant(available);
      }
    }
  }, [participants, activeParticipant]);

  const [leaderboard, setLeaderboard] = useState<GameRecord[]>(() => {
    try {
      const saved = localStorage.getItem("qqsm_leaderboard");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((item: any) => ({
            ...item,
            pointsWon:
              typeof item.pointsWon === "number" && !isNaN(item.pointsWon)
                ? item.pointsWon
                : typeof item.prizeWon === "number" && !isNaN(item.prizeWon)
                ? (item.prizeWon >= 1000 ? item.prizeWon / 1000 : item.prizeWon)
                : 0,
            basePoints:
              typeof item.basePoints === "number" && !isNaN(item.basePoints)
                ? item.basePoints
                : (item.correctAnswersCount || 0) * 10,
            speedBonusPoints:
              typeof item.speedBonusPoints === "number" && !isNaN(item.speedBonusPoints)
                ? item.speedBonusPoints
                : 0,
            totalLevels: item.totalLevels || 6,
            secondsElapsed: item.secondsElapsed || 60,
            lifelinesUsedCount: item.lifelinesUsedCount || 0,
            correctAnswersCount: item.correctAnswersCount || 0,
            maxStreak: item.maxStreak || (item.correctAnswersCount || 0),
            accuracyRate:
              typeof item.accuracyRate === "number"
                ? item.accuracyRate
                : Math.round(((item.correctAnswersCount || 0) / (item.totalLevels || 6)) * 100),
          }));
        }
      }
      return INITIAL_LEADERBOARD;
    } catch {
      return INITIAL_LEADERBOARD;
    }
  });

  const [personalStats, setPersonalStats] = useState<PersonalStats>(() => {
    try {
      const saved = localStorage.getItem("qqsm_stats");
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          gamesPlayed: parsed.gamesPlayed || 0,
          highestPrize: parsed.highestPrize || 0,
          totalWon: parsed.totalWon || 0,
          totalQuestionsAnswered: parsed.totalQuestionsAnswered || 0,
          correctAnswersCount: parsed.correctAnswersCount || 0,
          millionaireCount: parsed.millionaireCount || 0,
          lifelinesTotalUsed: parsed.lifelinesTotalUsed || 0,
          averageAnswerTimeSec: parsed.averageAnswerTimeSec || 18,
        };
      }
    } catch {}
    return {
      gamesPlayed: 0,
      highestPrize: 0,
      totalWon: 0,
      totalQuestionsAnswered: 0,
      correctAnswersCount: 0,
      millionaireCount: 0,
      lifelinesTotalUsed: 0,
      averageAnswerTimeSec: 18,
    };
  });

  const [recentGames, setRecentGames] = useState<GameRecord[]>(() => {
    try {
      const saved = localStorage.getItem("qqsm_recent_games");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.map((item: any) => ({
            ...item,
            pointsWon:
              typeof item.pointsWon === "number" && !isNaN(item.pointsWon)
                ? item.pointsWon
                : typeof item.prizeWon === "number" && !isNaN(item.prizeWon)
                ? (item.prizeWon >= 1000 ? item.prizeWon / 1000 : item.prizeWon)
                : 0,
            basePoints:
              typeof item.basePoints === "number" && !isNaN(item.basePoints)
                ? item.basePoints
                : (item.correctAnswersCount || 0) * 10,
            speedBonusPoints:
              typeof item.speedBonusPoints === "number" && !isNaN(item.speedBonusPoints)
                ? item.speedBonusPoints
                : 0,
            totalLevels: item.totalLevels || 6,
            secondsElapsed: item.secondsElapsed || 60,
            lifelinesUsedCount: item.lifelinesUsedCount || 0,
            correctAnswersCount: item.correctAnswersCount || 0,
            maxStreak: item.maxStreak || (item.correctAnswersCount || 0),
            accuracyRate:
              typeof item.accuracyRate === "number"
                ? item.accuracyRate
                : Math.round(((item.correctAnswersCount || 0) / (item.totalLevels || 6)) * 100),
          }));
        }
      }
      return [];
    } catch {
      return [];
    }
  });

  // Game Engine State
  const [currentLevel, setCurrentLevel] = useState<number>(1);
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const [selectedOptionIndex, setSelectedOptionIndex] = useState<number | null>(null);
  const [stage, setStage] = useState<GameStage>("READY_HOT_SEAT");

  // Streak tracking (racha de preguntas)
  const [currentStreak, setCurrentStreak] = useState<number>(0);
  const [maxStreak, setMaxStreak] = useState<number>(0);

  // Points & Tie-breaker Speed tracking
  const [basePointsWon, setBasePointsWon] = useState<number>(0);
  const [speedBonusPointsWon, setSpeedBonusPointsWon] = useState<number>(0);

  // Track last completed round result so Roulette opens immediately with the outcome
  const [lastRoundResult, setLastRoundResult] = useState<{
    playerName: string;
    avatar: string;
    pointsWon: number;
    outcome: "victory" | "walkaway" | "eliminated" | "timeout";
    levelReached: number;
  } | null>(null);

  // Configurable Timer (default 90s, supports 30s, 45s, 60s, 90s, 120s, 180s, or 0 = unlimited)
  const [timerDuration, setTimerDuration] = useState<number>(() => {
    const preloaded = getPreloadedState();
    try {
      const saved = localStorage.getItem("qqsm_timer_duration");
      if (saved !== null) {
        const parsed = parseInt(saved, 10);
        if (!isNaN(parsed) && parsed >= 0) return parsed;
      }
    } catch {}
    if (typeof preloaded?.timerDuration === "number" && !isNaN(preloaded.timerDuration) && preloaded.timerDuration >= 0) {
      return preloaded.timerDuration;
    }
    return 90;
  });

  const [timeLeft, setTimeLeft] = useState<number>(() => timerDuration);
  const [isTimerPaused, setIsTimerPaused] = useState<boolean>(false);
  const timerIntervalRef = useRef<number | null>(null);

  // Administrator & Moderator Configuration
  const [admin, setAdmin] = useState<AdministratorConfig>(() => {
    const preloaded = getPreloadedState();
    try {
      const saved = localStorage.getItem("qqsm_admin");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.name) return parsed;
      }
    } catch {}
    if (preloaded?.admin && preloaded.admin.name) {
      return preloaded.admin;
    }
    return {
      name: "Administrador / Capacitador",
      avatar: "👑",
      role: "Moderador de Sesión",
      isExcludedFromRoulette: true,
    };
  });

  const [isAdminModalOpen, setIsAdminModalOpen] = useState<boolean>(false);
  const [isPublishModalOpen, setIsPublishModalOpen] = useState<boolean>(false);

  // Handle deleting individual game record from history & leaderboard
  const handleDeleteRecord = (recordId: string) => {
    setLeaderboard((prev) => {
      const updated = prev.filter((r) => r.id !== recordId);
      try {
        localStorage.setItem("qqsm_leaderboard", JSON.stringify(updated));
      } catch {}
      return updated;
    });
    setRecentGames((prev) => {
      const updated = prev.filter((r) => r.id !== recordId);
      try {
        localStorage.setItem("qqsm_recent_games", JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  // Handle clearing all participation history
  const handleClearLeaderboard = () => {
    if (
      window.confirm(
        "¿Estás seguro de que deseas eliminar TODO el historial de participación? Esta acción borrará todos los récords de la sesión."
      )
    ) {
      setLeaderboard([]);
      setRecentGames([]);
      try {
        localStorage.removeItem("qqsm_leaderboard");
        localStorage.removeItem("qqsm_recent_games");
      } catch {}
    }
  };

  // Game Toasts
  const [gameToast, setGameToast] = useState<{
    text: string;
    icon: string;
    type: "info" | "bonus" | "shield";
  } | null>(null);

  // Modals
  const [isRouletteOpen, setIsRouletteOpen] = useState<boolean>(false);
  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState<boolean>(false);
  const [isAccuracyDashboardOpen, setIsAccuracyDashboardOpen] = useState<boolean>(false);
  const [isGameOverOpen, setIsGameOverOpen] = useState<boolean>(false);
  const [gameOverOutcome, setGameOverOutcome] = useState<
    "victory" | "walkaway" | "eliminated" | "timeout"
  >("eliminated");
  const [gameOverPoints, setGameOverPoints] = useState<number>(0);

  // Track session progress for statistics
  const sessionStartTimeRef = useRef<number>(Date.now());
  const sessionCorrectCountRef = useRef<number>(0);
  const sessionLifelinesUsedRef = useRef<number>(0);
  const questionStartTimeRef = useRef<number>(Date.now());

  // Trigger Toast Notification helper
  const showToast = (text: string, icon: string, type: "info" | "bonus" | "shield" = "info") => {
    setGameToast({ text, icon, type });
    setTimeout(() => {
      setGameToast(null);
    }, 4500);
  };

  // Save changes to LocalStorage
  useEffect(() => {
    localStorage.setItem("qqsm_participants", JSON.stringify(participants));
  }, [participants]);

  useEffect(() => {
    localStorage.setItem("qqsm_active_participant", JSON.stringify(activeParticipant));
  }, [activeParticipant]);

  useEffect(() => {
    localStorage.setItem("qqsm_leaderboard", JSON.stringify(leaderboard));
  }, [leaderboard]);

  useEffect(() => {
    localStorage.setItem("qqsm_stats", JSON.stringify(personalStats));
  }, [personalStats]);

  useEffect(() => {
    localStorage.setItem("qqsm_recent_games", JSON.stringify(recentGames));
  }, [recentGames]);

  useEffect(() => {
    localStorage.setItem("qqsm_admin", JSON.stringify(admin));
  }, [admin]);

  useEffect(() => {
    localStorage.setItem("qqsm_timer_duration", String(timerDuration));
  }, [timerDuration]);

  // Handle assigning a participant as Administrator
  const handleSelectAdminFromParticipants = (p: Participant) => {
    setAdmin((prev) => ({
      ...prev,
      id: p.id,
      name: p.name,
      avatar: "👑",
      role: prev.role || "Moderador de Sesión",
    }));
    voiceAssistant.speak(`Se ha seleccionado a ${p.name} como Administrador de la sesión.`);
  };

  // Helper to get a random question for a given level
  const pickQuestionForLevel = useCallback((level: number, excludeId?: string): Question => {
    const candidates = INITIAL_QUESTIONS_POOL.filter(
      (q) => q.level === level && q.id !== excludeId
    );
    if (candidates.length > 0) {
      const randomIndex = Math.floor(Math.random() * candidates.length);
      return candidates[randomIndex];
    }
    return INITIAL_QUESTIONS_POOL.find((q) => q.level === level) || INITIAL_QUESTIONS_POOL[0];
  }, []);

  // Calculate Safe Haven Points
  const getSecuredPoints = (level: number): number => {
    const passedSafeSteps = POINT_LADDER
      .filter((s) => s.isSafeHaven && s.level < level)
      .sort((a, b) => b.level - a.level);
    return passedSafeSteps.length > 0 ? passedSafeSteps[0].points : 0;
  };

  // Start Game for Active Participant
  const startNewGame = useCallback(
    (participant?: Participant) => {
      soundEngine.unlock();
      const p = participant || activeParticipant;
      setActiveParticipant(p);

      setCurrentLevel(1);
      const firstQ = pickQuestionForLevel(1);
      setCurrentQuestion(firstQ);
      setSelectedOptionIndex(null);
      setBasePointsWon(0);
      setSpeedBonusPointsWon(0);
      setCurrentStreak(0);
      setMaxStreak(0);
      setGameToast(null);
      setTimeLeft(timerDuration);
      setIsTimerPaused(false);
      setStage("PLAYING");
      setIsGameOverOpen(false);

      sessionStartTimeRef.current = Date.now();
      sessionCorrectCountRef.current = 0;
      sessionLifelinesUsedRef.current = 0;
      questionStartTimeRef.current = Date.now();

      // Start Quién Quiere Ser Millonario suspense background music & question intro stinger
      soundEngine.startSuspenseMusic(1);
      soundEngine.playQuestionIntro(1);
    },
    [activeParticipant, pickQuestionForLevel, timerDuration]
  );

  // Configurable Timer Tick (only ticks if timerDuration > 0 and not paused)
  useEffect(() => {
    if (
      stage === "PLAYING" &&
      timerDuration > 0 &&
      !isTimerPaused &&
      !isRouletteOpen &&
      !isLeaderboardOpen &&
      !isAccuracyDashboardOpen &&
      !isAdminModalOpen &&
      !isPublishModalOpen
    ) {
      timerIntervalRef.current = window.setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
    }

    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [
    stage,
    timerDuration,
    isTimerPaused,
    isRouletteOpen,
    isLeaderboardOpen,
    isAccuracyDashboardOpen,
    isAdminModalOpen,
    isPublishModalOpen,
  ]);

  // Live Timer Control Handlers for Administrator / Moderator
  const handleTogglePauseTimer = () => {
    setIsTimerPaused((prev) => !prev);
  };

  const handleAddExtraTime = (seconds: number) => {
    setTimeLeft((prev) => prev + seconds);
    showToast(`¡Se otorgaron +${seconds} segundos de prórroga!`, "⏱️", "info");
  };

  const handleResetQuestionTimer = () => {
    setTimeLeft(timerDuration);
    showToast(`Tiempo restablecido a ${timerDuration} segundos`, "🔄", "info");
  };

  // Finish Game logic
  const finishGame = (
    outcome: "victory" | "walkaway" | "eliminated" | "timeout",
    finalBase: number,
    finalSpeedBonus: number,
    streakRecorded?: number
  ) => {
    soundEngine.stopSuspenseMusic();
    const totalPoints = Number((finalBase + finalSpeedBonus).toFixed(1));

    setStage(outcome === "victory" ? "VICTORY" : outcome === "walkaway" ? "WALKAWAY" : "GAME_OVER");
    setGameOverOutcome(outcome);
    setGameOverPoints(totalPoints);

    // Save round summary for the immediate roulette banner
    const roundSummary = {
      playerName: activeParticipant.name,
      avatar: activeParticipant.avatar,
      pointsWon: totalPoints,
      outcome,
      levelReached: currentLevel,
    };
    setLastRoundResult(roundSummary);

    // Prompt requirement: "quiero que cuando termine una ronda salga la ruleta de una vez"
    setIsGameOverOpen(false);
    setIsRouletteOpen(true);

    const timeSpent = Math.floor((Date.now() - sessionStartTimeRef.current) / 1000);
    const accuracy = Math.round((sessionCorrectCountRef.current / 6) * 100);
    const finalStreak = streakRecorded !== undefined ? streakRecorded : Math.max(maxStreak, currentStreak);

    // Mark current player as played so they cannot re-participate
    const updatedParticipants = participants.map((p) =>
      p.id === activeParticipant.id ||
      p.name.trim().toLowerCase() === activeParticipant.name.trim().toLowerCase()
        ? { ...p, hasPlayed: true }
        : p
    );
    setParticipants(updatedParticipants);

    // Check if ALL participants in the tournament have now completed their turn
    const tournamentContestants = updatedParticipants.filter((p) => {
      if (
        admin?.isExcludedFromRoulette &&
        (p.id === admin.id || p.name.trim().toLowerCase() === admin.name.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });

    const unplayedCount = tournamentContestants.filter((p) => !p.hasPlayed).length;
    const isTournamentComplete = tournamentContestants.length > 0 && unplayedCount === 0;

    const newRecord: GameRecord = {
      id: `game-${Date.now()}`,
      playerName: activeParticipant.name,
      avatar: activeParticipant.avatar,
      prizeWon: totalPoints * 1000,
      pointsWon: totalPoints,
      basePoints: finalBase,
      speedBonusPoints: finalSpeedBonus,
      levelReached: currentLevel,
      totalLevels: 6,
      date: new Date().toLocaleDateString("es-ES", {
        year: "numeric",
        month: "short",
        day: "numeric",
      }),
      timestamp: Date.now(),
      lifelinesUsedCount: sessionLifelinesUsedRef.current,
      secondsElapsed: timeSpent,
      correctAnswersCount: sessionCorrectCountRef.current,
      maxStreak: finalStreak,
      accuracyRate: accuracy,
      outcome,
    };

    // Update Recent Games
    setRecentGames((prev) => [newRecord, ...prev.slice(0, 19)]);

    // Update Leaderboard sorted by Points Won descending, then lowest seconds elapsed
    const updatedLeaderboard = [...leaderboard, newRecord].sort(
      (a, b) => (b.pointsWon || 0) - (a.pointsWon || 0) || a.secondsElapsed - b.secondsElapsed
    );
    setLeaderboard(updatedLeaderboard.slice(0, 50));

    // Handle Tournament Completion vs Next Turn Roulette
    if (isTournamentComplete) {
      // 1. ALL participants have played: proclaim the official tournament champion!
      const champion = updatedLeaderboard[0];
      soundEngine.playVictoryGrandFanfare();
      confetti({
        particleCount: 160,
        spread: 100,
        origin: { y: 0.4 },
        colors: ["#38BDF8", "#FBBF24", "#FDE68A", "#10B981", "#3B82F6", "#FFFFFF"],
      });

      voiceAssistant.announceTournamentChampion(
        champion.playerName,
        champion.pointsWon,
        champion.correctAnswersCount
      );

      // 2. Automatically show the dashboard of positions
      setIsAccuracyDashboardOpen(true);
      setIsRouletteOpen(false);
      setIsGameOverOpen(false);
    } else {
      // Tournament still in progress - other players still need to take their turn
      if (outcome === "victory") {
        // Individual player answered all 6 correctly, but others haven't played yet
        voiceAssistant.announceRoundVictory(activeParticipant.name, totalPoints);
      }

      // Open roulette right away to spin for the next participant
      setIsRouletteOpen(true);
      setIsGameOverOpen(false);
      setIsAccuracyDashboardOpen(false);
    }

    // Update Personal Stats
    setPersonalStats((prev) => {
      const newTotalAnswered =
        prev.totalQuestionsAnswered +
        sessionCorrectCountRef.current +
        (outcome === "eliminated" || outcome === "timeout" ? 1 : 0);
      const newCorrect = prev.correctAnswersCount + sessionCorrectCountRef.current;
      return {
        gamesPlayed: prev.gamesPlayed + 1,
        highestPrize: Math.max(prev.highestPrize, totalPoints),
        totalWon: prev.totalWon + totalPoints,
        totalQuestionsAnswered: newTotalAnswered,
        correctAnswersCount: newCorrect,
        millionaireCount: prev.millionaireCount + (outcome === "victory" ? 1 : 0),
        lifelinesTotalUsed: prev.lifelinesTotalUsed + sessionLifelinesUsedRef.current,
        averageAnswerTimeSec: Math.max(
          5,
          Math.min(60, Math.round(timeSpent / Math.max(1, currentLevel)))
        ),
      };
    });
  };

  // Handle Time Expired
  const handleTimeExpired = useCallback(() => {
    if (stage !== "PLAYING" || timerDuration === 0) return;
    soundEngine.playWrong();
    soundEngine.stopSuspenseMusic();
    voiceAssistant.announceTimeout();

    const secured = getSecuredPoints(currentLevel);
    finishGame("timeout", secured, speedBonusPointsWon);
  }, [stage, currentLevel, speedBonusPointsWon, timerDuration]);

  // Option Selection with Direct Lock-in (no "última palabra" required)
  const handleSelectOption = (index: number) => {
    if (stage !== "PLAYING" || !currentQuestion || selectedOptionIndex !== null) return;

    soundEngine.playOptionSelect();
    setSelectedOptionIndex(index);

    // Direct lock-in for fast suspenseful gameplay
    soundEngine.playLockIn();
    setStage("LOCKED_IN");
    setIsTimerPaused(true);

    const secondsRemaining = timeLeft;

    setTimeout(() => {
      const isCorrect = index === currentQuestion.correctAnswerIndex;

      if (isCorrect) {
        soundEngine.playCorrect();
        setStage("REVEALING_CORRECT");
        sessionCorrectCountRef.current += 1;

        // Increase streak
        const newStreak = currentStreak + 1;
        setCurrentStreak(newStreak);
        setMaxStreak((prev) => Math.max(prev, newStreak));

        // Calculate Points: 10 base points + speed bonus for remaining seconds
        const speedBonus =
          timerDuration > 0
            ? Number(((secondsRemaining / timerDuration) * 10).toFixed(1))
            : 0;
        const newBase = basePointsWon + 10;
        const newSpeedBonus = Number((speedBonusPointsWon + speedBonus).toFixed(1));

        setBasePointsWon(newBase);
        setSpeedBonusPointsWon(newSpeedBonus);

        voiceAssistant.announceCorrect(newBase + newSpeedBonus, currentLevel < 6);

        setTimeout(() => {
          if (currentLevel >= 6) {
            // Level 6 completed - finishGame determines whether tournament is over or round ended
            finishGame("victory", newBase, newSpeedBonus, newStreak);
          } else {
            const nextLvl = currentLevel + 1;
            const nextQ = pickQuestionForLevel(nextLvl);
            setCurrentLevel(nextLvl);
            setCurrentQuestion(nextQ);
            setSelectedOptionIndex(null);
            setTimeLeft(timerDuration);
            setIsTimerPaused(false);
            setStage("PLAYING");
            questionStartTimeRef.current = Date.now();
            soundEngine.updateMusicIntensity(nextLvl);
            soundEngine.playQuestionIntro(nextLvl);

            voiceAssistant.announceQuestion(nextLvl, 10, nextQ.question);
          }
        }, 2200);
      } else {
        // Wrong Answer (Direct Elimination - Sin Ayudas)
        setCurrentStreak(0);
        soundEngine.playWrong();
        setStage("REVEALING_WRONG");
        voiceAssistant.announceWrong(activeParticipant.name);

        setTimeout(() => {
          const secured = getSecuredPoints(currentLevel);
          finishGame("eliminated", secured, speedBonusPointsWon, maxStreak);
        }, 1200);
      }
    }, 1600);
  };

  // Participant picked in Roulette
  const handleSelectParticipantFromRoulette = (participant: Participant) => {
    setActiveParticipant(participant);
    startNewGame(participant);
  };

  // Reset all participations for a fresh tournament round
  const handleResetAllParticipations = () => {
    setParticipants((prev) => prev.map((p) => ({ ...p, hasPlayed: false })));
  };

  const totalPointsAccumulated = Number(
    ((basePointsWon || 0) + (speedBonusPointsWon || 0)).toFixed(1)
  );

  return (
    <div className="min-h-screen bg-[#030712] text-slate-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-slate-950 relative overflow-x-hidden">
      {/* Background Studio Lighting with Frosted Glass gradients */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-10%] left-[20%] w-[600px] h-[600px] bg-cyan-600/15 rounded-full blur-[140px]"></div>
        <div className="absolute bottom-[-10%] right-[20%] w-[600px] h-[600px] bg-blue-600/15 rounded-full blur-[140px]"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-blue-950/20 via-[#030712]/90 to-[#030712]"></div>
      </div>

      {/* Header */}
      <Header
        participant={activeParticipant}
        currentLevel={currentLevel}
        accumulatedPrize={totalPointsAccumulated}
        isGameActive={stage === "PLAYING"}
        admin={admin}
        timerDuration={timerDuration}
        isTimerPaused={isTimerPaused}
        onOpenRoulette={() => setIsRouletteOpen(true)}
        onOpenLeaderboard={() => setIsLeaderboardOpen(true)}
        onOpenAccuracyDashboard={() => setIsAccuracyDashboardOpen(true)}
        onOpenAdminSettings={() => setIsAdminModalOpen(true)}
        onOpenPublish={() => setIsPublishModalOpen(true)}
        onTogglePauseTimer={handleTogglePauseTimer}
        onRestartGame={() => startNewGame()}
      />

      {/* Main Game Screen */}
      <main className="flex-1 w-full max-w-7xl mx-auto p-4 sm:p-6 flex flex-col gap-6 z-10">
        {/* Toast Alert / Lifeline Award Banner */}
        {gameToast && (
          <div className="w-full max-w-xl mx-auto animate-in slide-in-from-top-4 fade-in duration-300">
            <div
              className={`p-3.5 rounded-2xl border flex items-center gap-3 backdrop-blur-xl shadow-2xl ${
                gameToast.type === "shield"
                  ? "bg-emerald-950/80 border-emerald-500/50 text-emerald-200 shadow-[0_0_30px_rgba(16,185,129,0.3)]"
                  : "bg-cyan-950/80 border-cyan-500/50 text-cyan-200 shadow-[0_0_30px_rgba(6,182,212,0.3)]"
              }`}
            >
              <span className="text-2xl p-1.5 bg-white/10 rounded-xl border border-white/20">
                {gameToast.icon}
              </span>
              <p className="text-xs sm:text-sm font-bold flex-1 leading-snug">
                {gameToast.text}
              </p>
            </div>
          </div>
        )}

        {stage === "READY_HOT_SEAT" ? (
          /* WELCOME / HOT SEAT INTRO SCREEN */
          <div className="flex-1 flex flex-col items-center justify-center text-center max-w-2xl mx-auto py-8">
            <div className="relative mb-6">
              <div className="w-28 h-28 rounded-3xl bg-white/10 border border-white/20 backdrop-blur-xl flex items-center justify-center text-6xl shadow-[0_0_40px_rgba(6,182,212,0.4)] ring-1 ring-white/30 animate-pulse">
                ⚡
              </div>
              <span className="absolute -bottom-2 -right-2 px-3 py-1 bg-cyan-950/90 border border-cyan-400/40 rounded-full text-xs font-black text-cyan-300 shadow-md backdrop-blur-md">
                6 NIVELES SMART
              </span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-cyan-100 to-cyan-300 tracking-tight mb-3">
              ¿Quién Quiere Ser Smart?
            </h1>

            <p className="text-sm sm:text-base text-blue-200/80 mb-6 leading-relaxed max-w-xl">
              6 preguntas normativas de servicios públicos de energía (Ley 142 de 1994, Resolución CREG 108 de 1997, Constitución Política). 
              <strong className="text-cyan-300"> 10 Puntos por pregunta + Bono de velocidad</strong>. Reto individual directo sin ayudas con la auténtica música de suspenso de Quién Quiere Ser Millonario.
            </p>

            {/* Session Administrator & Timer Status Card */}
            <div className="w-full bg-gradient-to-r from-cyan-950/50 via-slate-900/60 to-blue-950/50 border border-cyan-500/30 rounded-3xl p-4 sm:p-5 mb-4 shadow-xl flex flex-col sm:flex-row items-center justify-between gap-3.5 backdrop-blur-xl">
              <div className="flex items-center gap-3 text-left w-full sm:w-auto">
                <div className="w-12 h-12 rounded-2xl bg-cyan-500/20 border border-cyan-400/30 flex items-center justify-center text-2xl shadow-[0_0_15px_rgba(6,182,212,0.3)] shrink-0">
                  {admin.avatar || "👑"}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] uppercase font-bold text-cyan-400 tracking-wider flex items-center gap-1">
                      <Crown className="w-3 h-3" /> Moderador de Sesión
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 font-mono">
                      ⏱️ {timerDuration === 0 ? "Sin límite" : `${timerDuration}s / pregunta`}
                    </span>
                  </div>
                  <h3 className="text-base sm:text-lg font-black text-white">
                    {admin.name}
                  </h3>
                  <p className="text-xs text-blue-200/60 font-medium">
                    {admin.role}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <button
                  id="btn-intro-open-admin-settings"
                  onClick={() => setIsAdminModalOpen(true)}
                  className="w-full sm:w-auto px-4 py-2.5 bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 hover:text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-sm active:scale-95"
                >
                  <Crown className="w-3.5 h-3.5 text-cyan-400" />
                  Escoger Administrador / Tiempo
                </button>
              </div>
            </div>

            {/* Active Contestant Card */}
            <div className="w-full bg-white/10 border border-white/20 rounded-3xl p-5 mb-6 shadow-2xl flex flex-col sm:flex-row items-center justify-between gap-4 backdrop-blur-2xl">
              <div className="flex items-center gap-3 text-left w-full sm:w-auto">
                <span className="text-4xl p-2.5 bg-white/10 rounded-2xl border border-white/15 backdrop-blur-md shrink-0">
                  {activeParticipant.avatar}
                </span>
                <div className="truncate">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] uppercase font-bold text-cyan-300/80 tracking-wider">
                      Concursante en Turno
                    </span>
                    {participants.length > 0 && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-400/30 font-bold font-mono">
                        {participants.filter((p) => !p.hasPlayed).length} de {participants.length} listos
                      </span>
                    )}
                  </div>
                  <h3 className="text-xl font-black text-white truncate">
                    {activeParticipant.name}
                  </h3>
                  {activeParticipant.organization ? (
                    <span className="text-xs text-blue-200/60 font-medium truncate block">
                      {activeParticipant.organization}
                    </span>
                  ) : participants.length === 0 ? (
                    <span className="text-xs text-cyan-300/80 font-medium block">
                      Lista vacía — Haz clic en "Sorteo y Lista" para importar
                    </span>
                  ) : null}
                </div>
              </div>

              <button
                id="btn-intro-spin-roulette"
                onClick={() => setIsRouletteOpen(true)}
                className="w-full sm:w-auto px-5 py-3 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white border border-cyan-400/40 rounded-2xl text-xs font-black transition-all flex items-center justify-center gap-2 shadow-lg backdrop-blur-md active:scale-95"
              >
                <Users className="w-4 h-4" />
                {participants.length === 0 ? "Cargar Participantes" : "Sorteo en Ruleta"}
              </button>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-3.5 w-full justify-center">
              <button
                id="btn-start-game-hotseat"
                onClick={() => startNewGame()}
                className="w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-cyan-600 via-blue-600 to-indigo-600 hover:from-cyan-500 hover:to-blue-500 text-white font-black text-base tracking-wider uppercase rounded-2xl shadow-[0_0_30px_rgba(6,182,212,0.4)] border border-cyan-400/40 active:scale-95 transition-all flex items-center justify-center gap-3"
              >
                <Play className="w-5 h-5 fill-current" />
                Iniciar Asiento Caliente
              </button>

              <button
                id="btn-open-accuracy-dash-intro"
                onClick={() => setIsAccuracyDashboardOpen(true)}
                className="w-full sm:w-auto px-6 py-4 bg-gradient-to-r from-cyan-600/20 to-blue-600/20 hover:from-cyan-600/40 hover:to-blue-600/40 text-cyan-200 hover:text-white font-bold text-sm rounded-2xl border border-cyan-400/30 transition-all flex items-center justify-center gap-2 backdrop-blur-md shadow-sm"
              >
                <Target className="w-5 h-5 text-amber-300" />
                Dashboard de Aciertos
              </button>

              <button
                id="btn-view-records-intro"
                onClick={() => setIsLeaderboardOpen(true)}
                className="w-full sm:w-auto px-6 py-4 bg-white/10 hover:bg-white/20 text-white font-bold text-sm rounded-2xl border border-white/20 transition-all flex items-center justify-center gap-2 backdrop-blur-md"
              >
                <Trophy className="w-5 h-5 text-amber-400" />
                Ver Récords
              </button>
            </div>
          </div>
        ) : (
          /* ACTIVE GAMEPLAY SCREEN */
          <div className="flex flex-col lg:flex-row gap-6 items-start">
            {/* Left/Center: Stage & Question Area */}
            <div className="flex-1 w-full flex flex-col gap-4 items-center">
              {/* Gameplay Top Bar: Millionaire Status Badge & Timer */}
              <div className="w-full max-w-3xl flex flex-wrap items-center justify-between gap-3 bg-white/5 p-3 rounded-2xl border border-white/15 backdrop-blur-md">
                {/* Millionaire Status Pill (Reto Directo Sin Ayudas) */}
                <div className="flex items-center gap-2.5 bg-gradient-to-r from-blue-950/70 to-slate-900/80 border border-cyan-400/30 px-3.5 py-2 rounded-2xl backdrop-blur-md shadow-sm">
                  <div className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping"></div>
                  <div className="flex flex-col text-left">
                    <span className="text-[9px] uppercase tracking-widest font-black text-cyan-300">
                      Nivel {currentLevel} de 6 • 10 Pts
                    </span>
                    <span className="text-xs font-bold text-white flex items-center gap-1.5">
                      <span>🎯 Reto Directo</span>
                      <span className="text-blue-300/60 font-medium">• Sin Ayudas</span>
                    </span>
                  </div>
                </div>

                {/* Configurable Timer */}
                <Timer
                  timeLeft={timeLeft}
                  totalTime={timerDuration}
                  isPaused={isTimerPaused || stage !== "PLAYING"}
                  onTimeExpired={handleTimeExpired}
                  onTogglePause={handleTogglePauseTimer}
                  onAddExtraTime={handleAddExtraTime}
                  onOpenSettings={() => setIsAdminModalOpen(true)}
                />
              </div>

              {/* Main Question Card Component */}
              {currentQuestion && (
                <QuestionCard
                  question={currentQuestion}
                  selectedOptionIndex={selectedOptionIndex}
                  stage={stage}
                  currentLevel={currentLevel}
                  currentPrize={totalPointsAccumulated}
                  streak={currentStreak}
                  onSelectOption={handleSelectOption}
                />
              )}
            </div>

            {/* Right: Point Ladder Sidebar */}
            <div className="w-full lg:w-auto shrink-0 flex justify-center">
              <MoneyLadder
                currentLevel={currentLevel}
                totalPointsWon={totalPointsAccumulated}
                basePoints={basePointsWon}
                speedBonusPoints={speedBonusPointsWon}
              />
            </div>
          </div>
        )}

        {/* BOTTOM PARTICIPATION HISTORY & POINTS LEADERBOARD (Positioned at bottom) */}
        <div className="w-full mt-4">
          <BottomLeaderboard
            leaderboard={leaderboard}
            onOpenAccuracyDashboard={() => setIsAccuracyDashboardOpen(true)}
            onDeleteRecord={handleDeleteRecord}
            onClearHistory={handleClearLeaderboard}
          />
        </div>
      </main>

      {/* PARTICIPANTS ROULETTE MODAL (with Excel import & re-participation lock) */}
      <RouletteModal
        isOpen={isRouletteOpen}
        onClose={() => setIsRouletteOpen(false)}
        participants={participants}
        onUpdateParticipants={setParticipants}
        onSelectParticipant={handleSelectParticipantFromRoulette}
        onResetAllParticipations={handleResetAllParticipations}
        admin={admin}
        onSelectAdmin={handleSelectAdminFromParticipants}
        onOpenAdminSettings={() => setIsAdminModalOpen(true)}
        onOpenAccuracyDashboard={() => setIsAccuracyDashboardOpen(true)}
        lastRoundResult={lastRoundResult}
      />

      {/* DYNAMIC ACCURACY RANKING DASHBOARD MODAL */}
      <AccuracyDashboardModal
        isOpen={isAccuracyDashboardOpen}
        onClose={() => setIsAccuracyDashboardOpen(false)}
        leaderboard={leaderboard}
        onDeleteRecord={handleDeleteRecord}
      />

      {/* LEADERBOARD & STATS MODAL */}
      <LeaderboardModal
        isOpen={isLeaderboardOpen}
        onClose={() => setIsLeaderboardOpen(false)}
        leaderboard={leaderboard}
        personalStats={personalStats}
        recentGames={recentGames}
        onDeleteRecord={handleDeleteRecord}
        onClearHistory={handleClearLeaderboard}
      />

      {/* ADMINISTRATOR & TIMER CONFIGURATION MODAL */}
      <AdminSettingsModal
        isOpen={isAdminModalOpen}
        onClose={() => setIsAdminModalOpen(false)}
        admin={admin}
        onUpdateAdmin={setAdmin}
        participants={participants}
        onUpdateParticipants={setParticipants}
        timerDuration={timerDuration}
        onUpdateTimerDuration={(newDuration) => {
          setTimerDuration(newDuration);
          if (stage === "PLAYING") {
            setTimeLeft(newDuration);
          }
        }}
        isGameActive={stage === "PLAYING"}
        isTimerPaused={isTimerPaused}
        onTogglePauseTimer={handleTogglePauseTimer}
        onAddExtraTime={handleAddExtraTime}
        onResetQuestionTimer={handleResetQuestionTimer}
        currentQuestion={currentQuestion}
        onSkipQuestion={() => {
          if (!currentQuestion) return;
          const newQ = pickQuestionForLevel(currentLevel, currentQuestion.id);
          setCurrentQuestion(newQ);
          setSelectedOptionIndex(null);
          setTimeLeft(timerDuration);
          voiceAssistant.announceQuestion(currentLevel, 10, newQ.question);
        }}
      />

      {/* GAME OVER / VICTORY MODAL */}
      <GameOverModal
        isOpen={isGameOverOpen}
        outcome={gameOverOutcome}
        pointsWon={gameOverPoints}
        basePoints={basePointsWon}
        speedBonusPoints={speedBonusPointsWon}
        levelReached={currentLevel}
        participant={activeParticipant}
        correctAnswersCount={sessionCorrectCountRef.current}
        lifelinesUsedCount={sessionLifelinesUsedRef.current}
        onPlayAgain={() => startNewGame()}
        onOpenRoulette={() => {
          setIsGameOverOpen(false);
          setIsRouletteOpen(true);
        }}
        onOpenLeaderboard={() => {
          setIsGameOverOpen(false);
          setIsLeaderboardOpen(true);
        }}
      />
      {/* PUBLISH WITHOUT REPOSITORY MODAL */}
      <PublishStandaloneModal
        isOpen={isPublishModalOpen}
        onClose={() => setIsPublishModalOpen(false)}
        participants={participants}
        admin={admin}
        timerDuration={timerDuration}
      />
    </div>
  );
}
