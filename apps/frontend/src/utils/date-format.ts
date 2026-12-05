import { parseISO } from 'date-fns';

export const DEFAULT_TIMEZONE = 'Indian/Reunion';

export type DateFormatPreference = 'MM/DD/YYYY' | 'DD/MM/YYYY' | 'YYYY-MM-DD';

export type TimeFormatPreference = '12h' | '24h';

const DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

function getReunionDateParts(date: Date | string): {
  year: string;
  month: string;
  day: string;
  hour: string;
  minute: string;
  hour12: string;
  dayPeriod: string;
} | null {
  if (typeof date === 'string') {
    const match = DATE_ONLY_REGEX.exec(date.trim());
    if (match) {
      return {
        year: match[1],
        month: match[2],
        day: match[3],
        hour: '00',
        minute: '00',
        hour12: '12',
        dayPeriod: 'AM',
      };
    }
  }

  const dateObj = typeof date === 'string' ? parseISO(date) : date;
  if (isNaN(dateObj.getTime())) return null;

  const parts24 = new Intl.DateTimeFormat('en-GB', {
    timeZone: DEFAULT_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(dateObj);

  const parts12 = new Intl.DateTimeFormat('en-US', {
    timeZone: DEFAULT_TIMEZONE,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).formatToParts(dateObj);

  const get = (parts: Intl.DateTimeFormatPart[], type: string) =>
    parts.find(p => p.type === type)?.value ?? '';

  const rawHour = get(parts24, 'hour');

  return {
    year: get(parts24, 'year'),
    month: get(parts24, 'month'),
    day: get(parts24, 'day'),
    hour: rawHour === '24' ? '00' : rawHour,
    minute: get(parts24, 'minute'),
    hour12: get(parts12, 'hour'),
    dayPeriod: get(parts12, 'dayPeriod'),
  };
}

function formatDateFromParts(
  parts: { year: string; month: string; day: string },
  preference: DateFormatPreference,
): string {
  switch (preference) {
    case 'MM/DD/YYYY':
      return `${parts.month}/${parts.day}/${parts.year}`;
    case 'YYYY-MM-DD':
      return `${parts.year}-${parts.month}-${parts.day}`;
    case 'DD/MM/YYYY':
    default:
      return `${parts.day}/${parts.month}/${parts.year}`;
  }
}

/**
 * Format a time according to the user's 12h/24h preference in La Réunion timezone (UTC+4)
 * @param date - Date object, Date string, or ISO string
 * @param preference - User's preferred time format (defaults to 24h)
 * @returns Formatted time string (e.g. "17:00" or "5:00 PM")
 */
export function formatTimeWithPreference(
  date: Date | string,
  preference: TimeFormatPreference = '24h',
): string {
  try {
    const parts = getReunionDateParts(date);
    if (!parts) return typeof date === 'string' ? date : date.toISOString();
    return preference === '12h'
      ? `${parts.hour12}:${parts.minute} ${parts.dayPeriod}`
      : `${parts.hour}:${parts.minute}`;
  } catch (error) {
    console.warn('Failed to format time:', error);
    return typeof date === 'string' ? date : date.toISOString();
  }
}

/**
 * Format a date according to user preference in La Réunion timezone (UTC+4)
 * @param date - Date object, Date string, or ISO string
 * @param preference - User's preferred date format (defaults to DD/MM/YYYY)
 * @returns Formatted date string
 */
export function formatDateWithPreference(
  date: Date | string,
  preference: DateFormatPreference = 'DD/MM/YYYY',
): string {
  try {
    const parts = getReunionDateParts(date);
    if (!parts) {
      return typeof date === 'string' ? date : date.toISOString().split('T')[0];
    }
    return formatDateFromParts(parts, preference);
  } catch (error) {
    console.warn('Failed to format date:', error);
    return typeof date === 'string' ? date : date.toISOString().split('T')[0];
  }
}

/**
 * Format a date for display with time according to user preference in La Réunion timezone (UTC+4)
 * @param date - Date object, Date string, or ISO string
 * @param preference - User's preferred date format (defaults to DD/MM/YYYY)
 * @returns Formatted date and time string
 */
export function formatDateTimeWithPreference(
  date: Date | string,
  preference: DateFormatPreference = 'DD/MM/YYYY',
  timeFormat: TimeFormatPreference = '24h',
): string {
  try {
    const parts = getReunionDateParts(date);
    if (!parts) return typeof date === 'string' ? date : date.toISOString();
    const datePart = formatDateFromParts(parts, preference);
    const timePart =
      timeFormat === '12h'
        ? `${parts.hour12}:${parts.minute} ${parts.dayPeriod}`
        : `${parts.hour}:${parts.minute}`;
    return `${datePart} ${timePart}`;
  } catch (error) {
    console.warn('Failed to format date with time:', error);
    return typeof date === 'string' ? date : date.toISOString();
  }
}

/**
 * Format a date for input fields (always returns YYYY-MM-DD for HTML date inputs in La Réunion timezone)
 * @param date - Date object, Date string, or ISO string
 * @returns Date string in YYYY-MM-DD format for HTML date inputs
 */
export function formatDateForInput(date: Date | string): string {
  try {
    const parts = getReunionDateParts(date);
    if (!parts) return '';
    return `${parts.year}-${parts.month}-${parts.day}`;
  } catch (error) {
    console.warn('Failed to format date for input:', error);
    return '';
  }
}

/**
 * Get the display format string for the given preference (for showing to users)
 * @param preference - User's preferred date format
 * @returns Human-readable format string
 */
export function getDateFormatDisplay(preference: DateFormatPreference): string {
  return preference;
}

/**
 * Parse user input date according to their preference
 * @param dateString - Date string in user's preferred format
 * @param preference - User's preferred date format
 * @returns Date object or null if parsing fails
 */
export function parseDateWithPreference(
  dateString: string,
  preference: DateFormatPreference = 'DD/MM/YYYY',
): Date | null {
  if (!dateString.trim()) return null;

  try {
    // For HTML date inputs, always expect YYYY-MM-DD
    if (dateString.match(/^\d{4}-\d{2}-\d{2}$/)) {
      return parseISO(dateString);
    }

    // Parse according to user preference
    const parts = dateString.split(/[-/]/);
    if (parts.length !== 3) return null;

    let year: number, month: number, day: number;

    switch (preference) {
      case 'MM/DD/YYYY':
        [month, day, year] = parts.map(Number);
        break;
      case 'DD/MM/YYYY':
        [day, month, year] = parts.map(Number);
        break;
      case 'YYYY-MM-DD':
        [year, month, day] = parts.map(Number);
        break;
      default:
        return null;
    }

    // Validate the date parts
    if (isNaN(year) || isNaN(month) || isNaN(day)) return null;
    if (month < 1 || month > 12) return null;
    if (day < 1 || day > 31) return null;
    if (year < 1900 || year > 2100) return null;

    return new Date(year, month - 1, day);
  } catch (error) {
    console.warn('Failed to parse date:', error);
    return null;
  }
}
