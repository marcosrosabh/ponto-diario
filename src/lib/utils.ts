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
