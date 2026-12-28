import { Romcal, type LiturgicalDay } from 'romcal';
import { loadCalendar } from '../constants/calendars';
import { useQuery } from '@tanstack/react-query';

export type MonthlyData = Record<number, LiturgicalDay[][]>;

const romcalQuery = async (calendarKey: string, localeKey: string, year: number): Promise<MonthlyData> => {
  const localizedCalendar = await loadCalendar(calendarKey, localeKey);

  const romcal = new Romcal({ localizedCalendar });
  const data = await romcal.generateCalendar(year);

  return Object.values(data).reduce<MonthlyData>(
    (acc, days) => {
      const month = new Date(days[0].date).getUTCMonth() + 1;
      if (!acc[month]) acc[month] = [];
      acc[month].push(days);
      return acc;
    },
    { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [], 7: [], 8: [], 9: [], 10: [], 11: [], 12: [] }
  );
};

export const useRomcal = (calendarKey: string, localeKey: string, year: number) => {
  return useQuery({
    queryKey: [calendarKey, localeKey, year],
    queryFn: () => romcalQuery(calendarKey, localeKey, year),
    retry: false,
  });
};
