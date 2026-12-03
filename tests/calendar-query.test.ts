import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import moment from 'moment';
import NLDParser from '../src/parser';

describe('calendar queries', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 3, 9));
  });

  afterEach(() => vi.useRealTimers());

  it.each([
    ['en', 'the second Monday of next month'],
    ['fr', '2e lundi du mois prochain'],
    ['de', '2. Montag des nächsten Monats'],
    ['es', '2.º lunes del próximo mes'],
    ['it', '2º lunedì del prossimo mese'],
    ['nl', '2e maandag van volgende maand'],
    ['pt', '2ª segunda-feira do próximo mês'],
    ['ru', '2-й понедельник в Q1 2027'],
    ['uk', '2-й понеділок у Q1 2027'],
    ['ja', '来月の第2月曜日'],
    ['ko', '다음 달 2번째 월요일'],
    ['zh.hant', '下個月的第2個星期一'],
    ['zh.hant', '下个月的第2个星期一'],
  ])('resolves a numbered weekday in %s', (language, query) => {
    const parser = new NLDParser([language]);
    const result = parser.getParsedPeriod(query, 'monday');
    expect(result.granularity).toBe('day');
    expect(moment(result.date).format('YYYY-MM-DD HH:mm')).toBe('2027-01-11 00:00');
    expect(parser.hasTimeComponent(query)).toBe(false);
  });

  it.each([
    ['3rd Thursday of 2027-01', '2027-01-21'],
    ['first day of next quarter', '2027-01-01'],
    ['last Friday of Q1 2027', '2027-03-26'],
    ['last day of next quarter', '2027-03-31'],
    ['last day of 2028-02', '2028-02-29'],
    ['first Monday of 2027', '2027-01-04'],
    ['366th day of 2028', '2028-12-31'],
  ])('parses %s', (query, expected) => {
    const parser = new NLDParser(['en']);
    expect(moment(parser.getParsedDate(query, 'monday')).format('YYYY-MM-DD')).toBe(expected);
  });

  it.each([
    '5th Monday of 2027-02',
    '0th Tuesday of next month',
    '366th day of 2027',
    'last day of 2027-13',
  ])('rejects impossible calendar query %s', query => {
    const parser = new NLDParser(['en']);
    expect(parser.getParsedDate(query, 'monday').getTime()).toBeNaN();
  });
});
