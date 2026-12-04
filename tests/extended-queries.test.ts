import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import moment from 'moment';
import NLDParser from '../src/parser';

describe('Tareekh date queries', () => {
  const dateFormat = 'YYYY-MM-DD';
  let parser: NLDParser;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 4, 10));
    parser = new NLDParser(['en']);
  });
  afterEach(() => vi.useRealTimers());

  it.each([
    ['2 weeks after the last Friday of Q1 2027', '2027-04-09'],
    ['1 day before 2 weeks after the last Friday of Q1 2027', '2027-04-08'],
    ['1 month after 2028-01-31', '2028-02-29'],
    ['2 weeks after Jan 8, 2027', '2027-01-22'],
    ['aaj', '2026-12-04'],
    ['kal', '2026-12-05'],
    ['guzra kal', '2026-12-03'],
    ['aglay mahine ka teesra jumma', '2027-01-15'],
    ['is mahine ka aakhri din', '2026-12-31'],
    ['aglay saal ka pehla peer', '2027-01-04'],
    ['aaj se 3 din baad', '2026-12-07'],
    ['3 din pehle', '2026-12-01'],
    ['aglay mahine ke aakhri jumme ke 2 haftay baad', '2027-02-12'],
  ])('resolves %s', (query, expected) => {
    expect(moment(parser.getParsedDate(query, 'monday')).format(dateFormat)).toBe(expected);
    expect(parser.hasTimeComponent(query)).toBe(false);
  });

  it.each([
    ['en', 'Monday'], ['fr', 'lundi'], ['es', 'lunes'], ['it', 'lunedì'],
    ['de', 'Montag'], ['pt', 'segunda-feira'], ['nl', 'maandag'], ['ru', 'понедельник'],
    ['uk', 'понеділок'], ['ja', '月曜日'], ['ko', '월요일'], ['zh.hant', '星期一'],
  ])('supports the new operators with %s enabled', (language, weekday) => {
    const localized = new NLDParser([language]);
    const days = localized.getParsedDateRange('next 2 ' + weekday, 'monday')?.dateList;
    expect(days?.map(day => day.format(dateFormat))).toEqual(['2026-12-07', '2026-12-14']);
    const stacked = localized.getParsedDate('2 days after ' + weekday, 'monday');
    expect(moment(stacked).format(dateFormat)).toBe('2026-12-09');
    const roman = localized.getParsedDate('aglay mahine ka teesra jumma', 'monday');
    expect(moment(roman).format(dateFormat)).toBe('2027-01-15');
  });

  it.each([
    ['next 2 Fridays', ['2026-12-11', '2026-12-18']],
    ['aglay 2 jummay', ['2026-12-11', '2026-12-18']],
    ['every other Friday from 2027-01-08 to 2027-01-31', ['2027-01-08', '2027-01-22']],
    ['2027-01-08 se 2027-01-22 tak har doosra jumma', ['2027-01-08', '2027-01-22']],
    ['every Monday from 2027-01-01 to 2027-01-11', ['2027-01-04', '2027-01-11']],
  ])('expands the recurring query %s', (query, expected) => {
    expect(parser.getParsedDateRange(query, 'monday')?.dateList?.map(day => day.format(dateFormat))).toEqual(expected);
  });

  it('reads the current value of a note property on every invocation', () => {
    const reader = vi.fn().mockReturnValueOnce('2027-01-20').mockReturnValueOnce('2027-01-21');
    const queries = ['7 days before the due date in this note', 'due tareekh se 7 din pehle'];
    const actual = queries.map(query => moment(parser.getParsedDate(query, 'monday', reader)).format(dateFormat));
    expect(actual).toEqual(['2027-01-13', '2027-01-14']);
    expect(reader.mock.calls).toEqual([['due'], ['due']]);
  });

  it.each([
    '7 days before property missing',
    '2 days before 2027-02-30',
    '2 days after several random words',
    '2 weeks after 5th Monday of 2027-02',
    'every Friday from 2027-02-01 to 2027-01-01',
    'next 500 Mondays',
  ])('rejects an unresolved or impossible query %s', query => {
    expect(parser.getParsedDateRange(query, 'monday')).toBeNull();
    expect(parser.getParsedDate(query, 'monday').getTime()).toBeNaN();
  });
});
