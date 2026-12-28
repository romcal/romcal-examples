import { kebabCase } from 'lodash';
import { Link, Navigate, useParams } from 'react-router';
import { Romcal } from 'romcal';

import { CALENDARS, toCalendarKey } from '../constants/calendars';
import { DEFAULT_CALENDAR, DEFAULT_LOCALE } from '../constants/settings';
import { CalendarContent } from './CalendarContent';
import { CalendarToolbar } from './CalendarToolbar';

export const Calendar = () => {
  const { calendarKey = '', localeKey = '', year, month } = useParams();
  const calendar = toCalendarKey(calendarKey);
  const locale = kebabCase(localeKey);
  const hasCalendar = CALENDARS.some(({ key }) => key === calendar);
  const hasLocale = Romcal.LOCALE_IDS.includes(locale);
  if (!hasCalendar || !hasLocale) {
    const target = `/calendar/${hasLocale ? locale : DEFAULT_LOCALE}/${hasCalendar ? calendar : DEFAULT_CALENDAR}`;
    return (
      <p role="status">
        {hasCalendar ? 'This locale is unavailable.' : 'This calendar is unavailable.'}{' '}
        <Link to={`${target}/${year}/${month}`}>
          {hasCalendar ? 'Use the default locale' : 'Open the default calendar'}
        </Link>
      </p>
    );
  }
  if (calendar !== calendarKey || locale !== localeKey) {
    return <Navigate to={`/calendar/${locale}/${calendar}/${year}/${month}`} replace />;
  }

  return (
    <>
      <CalendarToolbar />
      <CalendarContent />
    </>
  );
};
