import { Romcal, type RomcalBundleObject } from 'romcal';
import { kebabCase } from 'lodash';

import { assetUrl } from '../utils/assetUrl';

export const toCalendarKey = (name: string) => name.split('_').map(kebabCase).join('_');

export const CALENDARS = Object.keys(CALENDAR_URLS).map((name) => ({
  name,
  key: toCalendarKey(name),
}));

export async function loadCalendar(calendarKey: string, localeKey: string): Promise<RomcalBundleObject> {
  const calendar = CALENDARS.find(({ key }) => key === calendarKey);
  const localeIndex = Romcal.LOCALE_IDS.indexOf(localeKey);
  if (!calendar || localeIndex === -1) throw new Error(`Unknown calendar or locale: ${calendarKey}/${localeKey}`);

  const url = assetUrl(`${CALENDAR_URLS[calendar.name]}${localeKey}.js`);
  const bundle: Record<string, RomcalBundleObject> = await import(/* @vite-ignore */ url);
  const name = `${calendar.name}_${Romcal.LOCALE_VAR_NAMES[localeIndex]}`;
  if (!bundle[name]) throw new Error(`Missing calendar export: ${name}`);
  return bundle[name];
}
