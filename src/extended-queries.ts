export type DatePropertyReader = (key: string) => unknown;
type OffsetUnit = "day" | "week" | "month" | "year";

export type ExtendedQuery =
  | { kind: "date"; phrase: string }
  | { kind: "property"; key: string }
  | { kind: "offset"; amount: number; unit: OffsetUnit; anchor: string }
  | { kind: "count"; count: number; weekday: string }
  | { kind: "series"; interval: number; weekday: string; start: string; end: string };

const romanWeekdays: Record<string, string> = {
  itwar: "sunday", aitwar: "sunday",
  peer: "monday", pir: "monday", somwar: "monday",
  mangal: "tuesday",
  budh: "wednesday", budhwar: "wednesday",
  jumeraat: "thursday", jumerat: "thursday",
  jumma: "friday", juma: "friday", jumme: "friday", jumay: "friday", jummay: "friday",
  hafta: "saturday", hafte: "saturday", sanichar: "saturday",
};

const romanOrdinals: Record<string, string> = {
  pehla: "1", pehle: "1", doosra: "2", doosre: "2", dusra: "2", dusre: "2",
  teesra: "3", teesre: "3", chautha: "4", chauthe: "4",
  paanchwa: "5", paanchwe: "5", panchwa: "5", aakhri: "last", akhri: "last",
};

const romanUnits: Record<string, OffsetUnit> = {
  din: "day", hafta: "week", hafte: "week", haftay: "week",
  mahina: "month", mahine: "month", mahinay: "month", saal: "year",
};

function word<T>(dictionary: Record<string, T>, key: string): T | undefined {
  return Object.prototype.hasOwnProperty.call(dictionary, key) ? dictionary[key] : undefined;
}

function romanDate(phrase: string): string | null {
  if (phrase === "aaj") return "today";
  if (/^(?:kal|aane wala kal)$/.test(phrase)) return "tomorrow";
  if (/^(?:guzra kal|guzra hua kal)$/.test(phrase)) return "yesterday";

  const ordinal = /^(is|agl(?:a|e|ay)|pichl(?:a|e|ay)) (mahin[ae]|mahinay|saal) (?:ka|ke) (\S+) (\S+)$/.exec(phrase);
  if (ordinal) {
    const [, direction, period, position, day] = ordinal;
    const rank = word(romanOrdinals, position) ?? (/^\d{1,3}$/.test(position) ? position : null);
    const weekday = day === "din" ? "day" : word(romanWeekdays, day);
    const when = direction === "is" ? "this" : direction.startsWith("agl") ? "next" : "last";
    if (rank && weekday) return rank + " " + weekday + " of " + when + " " + romanUnits[period];
  }

  const relativeWeekday = /^(agl(?:a|e|ay)|pichl(?:a|e|ay)) (\S+)$/.exec(phrase);
  const weekday = relativeWeekday && word(romanWeekdays, relativeWeekday[2]);
  if (weekday) {
    return (relativeWeekday[1].startsWith("agl") ? "next " : "last ") + weekday;
  }
  return word(romanWeekdays, phrase) ?? null;
}

export function readExtendedQuery(input: string): ExtendedQuery | null {
  const phrase = input.trim().replace(/[!?.]+$/, "").replace(/\s+/g, " ").toLowerCase();
  const property = /^(?:property ([\p{L}\p{N}_-]+)|(?:the )?([\p{L}\p{N}_-]+) date in this note|([\p{L}\p{N}_-]+) tareekh)$/u.exec(phrase);
  if (property) return { kind: "property", key: property[1] ?? property[2] ?? property[3] };

  const offset = /^(\d+) (days?|weeks?|months?|years?) (before|after) (.+)$/.exec(phrase);
  if (offset) {
    const [, amount, unit, direction, anchor] = offset;
    return { kind: "offset", amount: Number(amount) * (direction === "before" ? -1 : 1), unit: unit.replace(/s$/, "") as OffsetUnit, anchor };
  }
  const romanOffset = /^(?:(.+?) (?:se|ke) )?(\d+) (din|hafta|hafte|haftay|mahina|mahine|mahinay|saal) (pehle|baad)$/.exec(phrase);
  if (romanOffset) {
    const [, anchor, amount, unit, direction] = romanOffset;
    return { kind: "offset", amount: Number(amount) * (direction === "pehle" ? -1 : 1), unit: romanUnits[unit], anchor: anchor ?? "aaj" };
  }

  const count = /^(?:next|agl(?:a|e|ay)) (\d+) (\S+)$/.exec(phrase);
  if (count && !/^(?:days?|weeks?|months?|years?)$/.test(count[2])) {
    return { kind: "count", count: Number(count[1]), weekday: word(romanWeekdays, count[2]) ?? count[2] };
  }
  const series = /^every (other )?(\S+) from (.+?) to (.+)$/.exec(phrase);
  if (series) {
    const [, alternate, day, start, end] = series;
    return { kind: "series", interval: alternate ? 2 : 1, weekday: word(romanWeekdays, day) ?? day, start, end };
  }
  const romanSeries = /^(.+?) se (.+?) tak har (?:(doosra|dusra) )?(\S+)$/.exec(phrase);
  if (romanSeries) {
    const [, start, end, alternate, day] = romanSeries;
    return { kind: "series", interval: alternate ? 2 : 1, weekday: word(romanWeekdays, day) ?? day, start, end };
  }

  const date = romanDate(phrase);
  return date ? { kind: "date", phrase: date } : null;
}
