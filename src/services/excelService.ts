import * as XLSX from "xlsx";
import { GameRecord, Participant } from "../types/game";

/**
 * Excel Service for ¿Quién Quiere Ser Smart?
 * Handles importing participant lists from .xlsx / .xls / .csv
 * and exporting game history / rankings to formatted .xlsx workbooks.
 */

const AVATARS = ["⚡", "💡", "⚖️", "📊", "🏛️", "📚", "🎯", "🌟", "🛡️", "🔮", "💼", "🚀"];
const COLORS = [
  "#3B82F6", // Blue
  "#8B5CF6", // Purple
  "#10B981", // Emerald
  "#F59E0B", // Amber
  "#EC4899", // Pink
  "#06B6D4", // Cyan
  "#6366F1", // Indigo
  "#14B8A6", // Teal
];

export class ExcelService {
  /**
   * Export game history to a formatted Excel file (.xlsx)
   */
  public static exportLeaderboardToExcel(
    records: GameRecord[],
    fileName: string = "Historial_Quien_Quiere_Ser_Smart.xlsx"
  ) {
    // Helper to safely get total points
    const getPoints = (r: GameRecord) => {
      if (typeof r.pointsWon === "number" && !isNaN(r.pointsWon)) return r.pointsWon;
      if (typeof r.prizeWon === "number" && !isNaN(r.prizeWon)) {
        return r.prizeWon >= 1000 ? r.prizeWon / 1000 : r.prizeWon;
      }
      return 0;
    };

    // Sort records descending by points won
    const sorted = [...records].sort((a, b) => getPoints(b) - getPoints(a));

    const formattedData = sorted.map((rec, index) => {
      const points = getPoints(rec);
      const mins = Math.floor((rec.secondsElapsed || 0) / 60);
      const secs = (rec.secondsElapsed || 0) % 60;
      const formattedTime = `${mins}:${secs < 10 ? "0" : ""}${secs}`;

      let estado = "Eliminado";
      if (rec.outcome === "victory") estado = "¡Gran Campeón Smart!";
      else if (rec.outcome === "walkaway") estado = "Retiro Voluntario";
      else if (rec.outcome === "timeout") estado = "Tiempo Agotado";

      return {
        "Puesto": index + 1,
        "Participante": rec.playerName,
        "PUNTOS TOTALES": Number(points.toFixed(1)),
        "Puntos Base (10 pts/preg)": rec.basePoints ?? (rec.correctAnswersCount ? rec.correctAnswersCount * 10 : 0),
        "Bono de Velocidad (Desempate)": Number((rec.speedBonusPoints || 0).toFixed(1)),
        "Preguntas Correctas": `${rec.correctAnswersCount || 0}/${rec.totalLevels || 6}`,
        "Nivel Alcanzado": `Nivel ${rec.levelReached || 1}`,
        "Tiempo Empleado": formattedTime,
        "Segundos Totales": rec.secondsElapsed || 0,
        "Comodines Usados": rec.lifelinesUsedCount || 0,
        "Estado Final": estado,
        "Fecha de Juego": rec.date || new Date(rec.timestamp || Date.now()).toLocaleDateString("es-CO"),
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(formattedData);

    // Auto-fit column widths
    const colWidths = [
      { wch: 8 },  // Puesto
      { wch: 25 }, // Participante
      { wch: 18 }, // Puntos Totales
      { wch: 25 }, // Puntos Base
      { wch: 28 }, // Bono Velocidad
      { wch: 20 }, // Preguntas Correctas
      { wch: 16 }, // Nivel Alcanzado
      { wch: 16 }, // Tiempo Empleado
      { wch: 16 }, // Segundos
      { wch: 16 }, // Comodines
      { wch: 22 }, // Estado Final
      { wch: 16 }, // Fecha
    ];
    worksheet["!cols"] = colWidths;

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Ranking Smart");

    XLSX.writeFile(workbook, fileName);
  }

  /**
   * Import participants from an uploaded Excel or CSV file
   */
  public static async importParticipantsFromExcel(file: File): Promise<Participant[]> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = (e) => {
        try {
          const data = new Uint8Array(e.target?.result as ArrayBuffer);
          const workbook = XLSX.read(data, { type: "array" });

          const firstSheetName = workbook.SheetNames[0];
          if (!firstSheetName) {
            throw new Error("El archivo Excel no contiene hojas de cálculo.");
          }

          const worksheet = workbook.Sheets[firstSheetName];
          const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, {
            header: "A",
            defval: "",
          });

          if (rawRows.length === 0) {
            throw new Error("La hoja de cálculo está vacía.");
          }

          const participants: Participant[] = [];
          const seenNames = new Set<string>();

          rawRows.forEach((row, idx) => {
            const values = Object.values(row).map((v) => String(v).trim());
            // Look for a valid name in row values
            let extractedName = "";
            let organization = "";

            for (const val of values) {
              if (
                val &&
                val.length >= 2 &&
                !/^(nombre|name|participante|concursante|participantes|puesto|no\.|id|fila)$/i.test(val)
              ) {
                if (!extractedName) {
                  extractedName = val;
                } else if (!organization && val.length < 50) {
                  organization = val;
                }
              }
            }

            if (extractedName && !seenNames.has(extractedName.toLowerCase())) {
              seenNames.add(extractedName.toLowerCase());
              participants.push({
                id: `p_imp_${Date.now()}_${idx}`,
                name: extractedName,
                avatar: AVATARS[participants.length % AVATARS.length],
                color: COLORS[participants.length % COLORS.length],
                gamesPlayed: 0,
                bestScore: 0,
                organization: organization || undefined,
              });
            }
          });

          if (participants.length === 0) {
            throw new Error("No se encontraron nombres válidos de participantes en el archivo Excel.");
          }

          resolve(participants);
        } catch (err: unknown) {
          const message = err instanceof Error ? err.message : "Error al procesar el archivo Excel.";
          reject(new Error(message));
        }
      };

      reader.onerror = () => {
        reject(new Error("Error al leer el archivo. Intenta de nuevo."));
      };

      reader.readAsArrayBuffer(file);
    });
  }

  /**
   * Generates and downloads a clean template Excel for participants
   */
  public static downloadParticipantsTemplate() {
    const templateData = [
      {
        "Nombre del Participante": "Camilo Hernández",
        "Área / Organización": "Sector Eléctrico",
      },
      {
        "Nombre del Participante": "Elena Ramos",
        "Área / Organización": "Regulación CREG",
      },
      {
        "Nombre del Participante": "Carlos Mendoza",
        "Área / Organización": "Operaciones y Facturación",
      },
      {
        "Nombre del Participante": "Sofía Valderrama",
        "Área / Organización": "Jurídica & Cumplimiento",
      },
    ];

    const worksheet = XLSX.utils.json_to_sheet(templateData);
    worksheet["!cols"] = [{ wch: 30 }, { wch: 30 }];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Plantilla Participantes");

    XLSX.writeFile(workbook, "Plantilla_Participantes_Smart.xlsx");
  }
}
