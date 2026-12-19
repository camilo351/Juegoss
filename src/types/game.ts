export interface Question {
  id: string;
  level: number; // 1 to 6
  prize?: number;
  points: number; // 10, 20, 30, 40, 50, 60
  question: string;
  options: string[];
  correctAnswerIndex: number; // 0, 1, 2, 3
  category: string;
  explanation?: string;
  questionNumber?: number; // 1 to 19 from official question bank
}

export interface Participant {
  id: string;
  name: string;
  avatar: string;
  color: string;
  gamesPlayed?: number;
  bestScore?: number;
  hasPlayed?: boolean;
  organization?: string;
  isAdmin?: boolean;
}

export interface AdministratorConfig {
  id?: string;
  name: string;
  avatar: string;
  role: string;
  isExcludedFromRoulette: boolean;
}

export interface TimerConfig {
  durationSeconds: number; // e.g. 30, 45, 60, 90, 120, 180, or 0 (sin límite)
  allowPause: boolean;
}

export interface LifelinesState {
  fiftyFifty: boolean;
  switchQuestion: boolean;
  secondChance?: boolean;
}

export type LifelineType =
  | "fiftyFifty"
  | "switchQuestion"
  | "secondChance";

export interface LifelineRouletteItem {
  id: LifelineType;
  name: string;
  shortName: string;
  icon: string;
  color: string;
  description: string;
}

export type GameStage =
  | "ROULETTE"
  | "READY_HOT_SEAT"
  | "PLAYING"
  | "LOCKED_IN"
  | "REVEALING_CORRECT"
  | "REVEALING_WRONG"
  | "LEVEL_PASSED"
  | "GAME_OVER"
  | "VICTORY";

export interface GameRecord {
  id: string;
  playerName: string;
  avatar: string;
  pointsWon: number; // Total points including speed bonus
  basePoints: number; // 10 pts per question
  speedBonusPoints: number; // Speed bonus for ties
  prizeWon?: number; // legacy backwards compat
  levelReached: number;
  totalLevels: number;
  date: string;
  timestamp: number;
  lifelinesUsedCount: number;
  secondsElapsed: number;
  correctAnswersCount: number;
  accuracyRate?: number; // Percentage of accuracy (0-100%)
  maxStreak?: number; // Best consecutive correct streak
  outcome: "victory" | "walkaway" | "eliminated" | "timeout";
}

export interface PersonalStats {
  gamesPlayed: number;
  highestPoints: number;
  totalPointsWon: number;
  highestPrize?: number;
  totalWon?: number;
  totalQuestionsAnswered: number;
  correctAnswersCount: number;
  smartChampionCount: number;
  lifelinesTotalUsed: number;
  averageAnswerTimeSec: number;
}

export interface LadderStep {
  level: number;
  points: number;
  formattedPoints: string;
  prize?: number;
  formattedPrize?: string;
  isSafeHaven: boolean;
}

