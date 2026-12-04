import NLDParser from "./parser";
import type { DayOfWeek } from "./settings";
import type { DatePropertyReader } from "./extended-queries";
import moment from "./window-moment";
import { sanitizeInput } from "./utils";

export interface RozgoEditorOptions {
  languages?: string[];
  dateFormat?: string;
  weekStart?: DayOfWeek;
}

/** Returns plain date strings for a host editor to render or link. */
export function createDateResolver({
  languages = ["en"],
  dateFormat = "YYYY-MM-DD",
  weekStart = "monday",
}: RozgoEditorOptions = {}): (query: string, readProperty?: DatePropertyReader) => string[] {
  const parser = new NLDParser(languages);
  return (query, readProperty) => {
    const input = sanitizeInput(query);
    if (!input || input !== query.trim()) return [];

    const occurrences = parser.getParsedDateRange(input, weekStart, readProperty)?.dateList;
    if (occurrences?.length) return occurrences.map(day => day.format(dateFormat));

    const date = parser.getRecognizedDate(input, readProperty);
    return date ? [moment(date).format(dateFormat)] : [];
  };
}
