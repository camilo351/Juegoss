/**
 * Voice Assistant Service (Asistente de Voz del Presentador Smart)
 * Powered by Web Speech API (SpeechSynthesis)
 * Calls participants by name, announces questions, levels and dramatic milestones.
 */

class VoiceAssistant {
  private isEnabled: boolean = true;
  private selectedVoice: SpeechSynthesisVoice | null = null;
  private voicePitch: number = 1.0;
  private voiceRate: number = 1.05;

  constructor() {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      this.initVoices();
      if (speechSynthesis.onvoiceschanged !== undefined) {
        speechSynthesis.onvoiceschanged = () => this.initVoices();
      }
      const savedState = localStorage.getItem("qqsm_voice_enabled");
      if (savedState !== null) {
        this.isEnabled = savedState === "true";
      }
    }
  }

  private initVoices() {
    if (!("speechSynthesis" in window)) return;
    const voices = window.speechSynthesis.getVoices();
    // Prioritize Spanish voices
    const spanishVoice =
      voices.find((v) => v.lang === "es-CO") ||
      voices.find((v) => v.lang.startsWith("es-")) ||
      voices.find((v) => v.lang.toLowerCase().includes("spanish") || v.lang.startsWith("es")) ||
      voices[0] ||
      null;

    this.selectedVoice = spanishVoice;
  }

  public setEnabled(enabled: boolean) {
    this.isEnabled = enabled;
    localStorage.setItem("qqsm_voice_enabled", String(enabled));
    if (!enabled && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }

  public getEnabled(): boolean {
    return this.isEnabled;
  }

  /**
   * Internal speech method
   */
  private doSpeak(text: string, priority: "normal" | "urgent" = "normal") {
    if (!this.isEnabled || typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }

    try {
      if (priority === "urgent") {
        window.speechSynthesis.cancel();
      }

      const utterance = new SpeechSynthesisUtterance(text);
      if (this.selectedVoice) {
        utterance.voice = this.selectedVoice;
      }
      utterance.lang = this.selectedVoice?.lang || "es-ES";
      utterance.rate = this.voiceRate;
      utterance.pitch = this.voicePitch;

      window.speechSynthesis.speak(utterance);
    } catch {
      // Graceful fallback if speech synthesis is not allowed/supported
    }
  }

  public speak(text: string, priority: "normal" | "urgent" = "normal") {
    // Left for backward compatibility if needed, but primary moments are controlled below
    this.doSpeak(text, priority);
  }

  public cancel() {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }

  /**
   * MOMENTO 1: Cuando se escoge el jugador (en ruleta o asignación)
   */
  public callPlayerToFront(playerName: string) {
    const phrases = [
      `¡Atención en el auditorio! Es el turno de ${playerName}. ¡Por favor pase al frente a jugar!`,
      `¡La ruleta ha seleccionado a ${playerName}! Por favor pase al frente a iniciar su participación.`,
      `¡Bienvenido ${playerName}, por favor pase al frente! Comienza su turno en Quién Quiere Ser Smart.`,
      `¡${playerName}, pase al frente a iniciar su ronda de preguntas!`,
    ];
    const phrase = phrases[Math.floor(Math.random() * phrases.length)];
    this.doSpeak(phrase, "urgent");
  }

  /**
   * Alias for backward compatibility
   */
  public callPlayerToHotSeat(playerName: string) {
    this.callPlayerToFront(playerName);
  }

  /**
   * MOMENTO 2: Cuando el jugador queda eliminado porque se equivoca
   */
  public announceWrong(playerName?: string | number) {
    const nameStr = typeof playerName === "string" && playerName.trim() ? `${playerName.trim()}, ` : "";
    this.doSpeak(`Respuesta incorrecta. ${nameStr}tu ronda ha finalizado. ¡Buen esfuerzo en el juego!`, "urgent");
  }

  /**
   * MOMENTO 3: Cuando se va a anunciar el ganador definitivo (todos ya participaron)
   */
  public announceTournamentChampion(championName: string, totalPoints: number, correctCount: number = 6) {
    this.doSpeak(
      `¡Atención auditorio y participantes! Todos los concursantes han completado su participación en el torneo. Oficialmente, proclamamos a ${championName} como el Gran Campeón de Quién Quiere Ser Smart, logrando el primer lugar con ${Math.round(totalPoints)} puntos y ${correctCount} aciertos. ¡Un gran aplauso para nuestro campeón! Presentamos a continuación el dashboard oficial de posiciones.`,
      "urgent"
    );
  }

  // --- MÉTODOS SILENCIADOS POR SOLICITUD DEL USUARIO ---
  // El asistente NO debe hablar en preguntas, aciertos, tiempo ni felicitaciones intermedias.
  public announceQuestion(_level: number, _points: number, _questionText?: string) {
    // Silenciado
  }

  public announceCorrect(_pointsWon: number, _hasNextLevel: boolean = true) {
    // Silenciado
  }

  public announceRoundVictory(_playerName: string, _totalPoints: number) {
    // Silenciado (solo se proclama al ganador final cuando todos hayan participado)
  }

  public announceVictory(playerName: string, totalPoints: number) {
    // Silenciado
  }

  public announceTimeout() {
    // Silenciado (solo habla si se equivoca de opción)
  }

  public announceShieldSaved() {
    // Silenciado
  }
}

export const voiceAssistant = new VoiceAssistant();
