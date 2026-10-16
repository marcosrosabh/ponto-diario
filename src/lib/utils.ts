/**
 * Converts decimal hours (e.g., 7.9) to a formatted string (e.g., "07h 54m").
 * @param hoursDecimal The duration in decimal hours.
 * @returns A formatted string in the format "HHh MMm".
 */
export function formatHoursToHHmm(hoursDecimal: number): string {
  const totalMinutes = Math.round(hoursDecimal * 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours.toString().padStart(2, '0')}h ${minutes.toString().padStart(2, '0')}m`;
}

/**
 * Retorna string YYYY-MM-DD usando a data local (evitando problemas de timezone com UTC).
 */
export function toLocalDateString(dateInput: Date | number): string {
  const d = typeof dateInput === "number" ? new Date(dateInput) : dateInput;
  const year = d.getFullYear();
  const month = (d.getMonth() + 1).toString().padStart(2, "0");
  const day = d.getDate().toString().padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Converte string YYYY-MM-DD para objeto Date na meia-noite local.
 */
export function parseLocalDate(dateStr: string): Date {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(year, month - 1, day, 0, 0, 0, 0);
}

/**
 * Calcula as horas trabalhadas a partir de uma lista de logs de ponto.
 */
export function calculateLogsHours(logs: { type: string; timestamp: number }[]): number {
  const sorted = [...logs].sort((a, b) => a.timestamp - b.timestamp);
  let dayMins = 0;
  let lastIn = 0;
  let pauseMins = 0;
  let inPause = false;
  let pauseStart = 0;

  sorted.forEach((l) => {
    if (l.type === "in") lastIn = l.timestamp;
    if (l.type === "out" && lastIn) {
      dayMins += (l.timestamp - lastIn) / 60000;
      lastIn = 0;
    }
    if (l.type === "pause_start") {
      pauseStart = l.timestamp;
      inPause = true;
    }
    if (l.type === "pause_end" && inPause) {
      pauseMins += (l.timestamp - pauseStart) / 60000;
      inPause = false;
    }
  });

  return Math.max(0, (dayMins - pauseMins) / 60);
}

