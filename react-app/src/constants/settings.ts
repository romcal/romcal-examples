import { CALENDARS } from './calendars';

export const DEFAULT_CALENDAR = CALENDARS.find(({ key }) => key === 'general-roman')?.key ?? CALENDARS[0]?.key;
export const DEFAULT_LOCALE = 'en';
