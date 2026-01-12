import * as strings from 'SupportHubWebPartStrings';
export interface IDateFormatOptions {
    includeTime?: boolean;
    includeSeconds?: boolean;
    relative?: boolean;
    locale?: string;
}
export class DateUtils {
    public static formatDate(isoDate: string | Date | undefined | null, options: IDateFormatOptions = {}): string {
        if (!isoDate)
            return '-';
        const date = typeof isoDate === 'string' ? new Date(isoDate) : isoDate;
        if (isNaN(date.getTime()))
            return '-';
        const { includeTime = true, includeSeconds = false, relative = false, locale } = options;
        if (relative) {
            const relativeStr = this.formatRelative(date);
            if (relativeStr)
                return relativeStr;
        }
        const dateOptions: Intl.DateTimeFormatOptions = {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        };
        if (includeTime) {
            dateOptions.hour = '2-digit';
            dateOptions.minute = '2-digit';
            if (includeSeconds) {
                dateOptions.second = '2-digit';
            }
        }
        return date.toLocaleString(locale, dateOptions);
    }
    public static formatRelative(date: Date, now: Date = new Date()): string | null {
        const diffMs = now.getTime() - date.getTime();
        const diffSec = Math.floor(diffMs / 1000);
        const diffMin = Math.floor(diffSec / 60);
        const diffHour = Math.floor(diffMin / 60);
        const diffDay = Math.floor(diffHour / 24);
        const isFuture = diffMs < 0;
        const absDiffMin = Math.abs(diffMin);
        const absDiffHour = Math.abs(diffHour);
        const absDiffDay = Math.abs(diffDay);
        if (absDiffMin < 1) {
            return strings.DateJustNow;
        }
        if (absDiffMin < 60) {
            const suffix = absDiffMin === 1 ? '' : 's';
            return isFuture
                ? strings.DateMinutesFuture.replace('{0}', absDiffMin.toString()).replace('{1}', suffix)
                : strings.DateMinutesPast.replace('{0}', absDiffMin.toString()).replace('{1}', suffix);
        }
        if (absDiffHour < 24) {
            const suffix = absDiffHour === 1 ? '' : 's';
            return isFuture
                ? strings.DateHoursFuture.replace('{0}', absDiffHour.toString()).replace('{1}', suffix)
                : strings.DateHoursPast.replace('{0}', absDiffHour.toString()).replace('{1}', suffix);
        }
        if (absDiffDay < 7) {
            const suffix = absDiffDay === 1 ? '' : 's';
            return isFuture
                ? strings.DateDaysFuture.replace('{0}', absDiffDay.toString()).replace('{1}', suffix)
                : strings.DateDaysPast.replace('{0}', absDiffDay.toString()).replace('{1}', suffix);
        }
        return null;
    }
    public static formatDateRange(startDate: string | Date | undefined | null, endDate: string | Date | undefined | null, options: IDateFormatOptions = {}): string {
        const start = this.formatDate(startDate, { ...options, relative: false });
        const end = this.formatDate(endDate, { ...options, relative: false });
        if (start === '-' && end === '-')
            return '-';
        if (start === '-')
            return strings.DateUntil.replace('{0}', end);
        if (end === '-')
            return strings.DateFrom.replace('{0}', start);
        return `${start} - ${end}`;
    }
    public static getDuration(startDate: string | Date, endDate: string | Date): string {
        const start = typeof startDate === 'string' ? new Date(startDate) : startDate;
        const end = typeof endDate === 'string' ? new Date(endDate) : endDate;
        const diffMs = end.getTime() - start.getTime();
        if (diffMs < 0)
            return strings.DurationMinutes.replace('{0}', '0');
        const diffMin = Math.floor(diffMs / (60 * 1000));
        const diffHour = Math.floor(diffMin / 60);
        const diffDay = Math.floor(diffHour / 24);
        if (diffDay > 0) {
            const remainingHours = diffHour % 24;
            return remainingHours > 0
                ? strings.DurationDaysHours.replace('{0}', diffDay.toString()).replace('{1}', remainingHours.toString())
                : strings.DurationDays.replace('{0}', diffDay.toString());
        }
        if (diffHour > 0) {
            const remainingMin = diffMin % 60;
            return remainingMin > 0
                ? strings.DurationHoursMinutes.replace('{0}', diffHour.toString()).replace('{1}', remainingMin.toString())
                : strings.DurationHours.replace('{0}', diffHour.toString());
        }
        return strings.DurationMinutes.replace('{0}', diffMin.toString());
    }
    public static isPast(date: string | Date): boolean {
        const d = typeof date === 'string' ? new Date(date) : date;
        return d < new Date();
    }
    public static isFuture(date: string | Date): boolean {
        const d = typeof date === 'string' ? new Date(date) : date;
        return d > new Date();
    }
    public static isToday(date: string | Date): boolean {
        const d = typeof date === 'string' ? new Date(date) : date;
        const today = new Date();
        return d.toDateString() === today.toDateString();
    }
    public static startOfDay(date: Date = new Date()): Date {
        const result = new Date(date);
        result.setHours(0, 0, 0, 0);
        return result;
    }
    public static endOfDay(date: Date = new Date()): Date {
        const result = new Date(date);
        result.setHours(23, 59, 59, 999);
        return result;
    }
    public static startOfWeek(date: Date = new Date()): Date {
        const result = new Date(date);
        const day = result.getDay();
        const diff = day === 0 ? -6 : 1 - day;
        result.setDate(result.getDate() + diff);
        result.setHours(0, 0, 0, 0);
        return result;
    }
    public static endOfWeek(date: Date = new Date()): Date {
        const start = this.startOfWeek(date);
        const result = new Date(start);
        result.setDate(result.getDate() + 6);
        result.setHours(23, 59, 59, 999);
        return result;
    }
    public static startOfMonth(date: Date = new Date()): Date {
        const result = new Date(date);
        result.setDate(1);
        result.setHours(0, 0, 0, 0);
        return result;
    }
    public static endOfMonth(date: Date = new Date()): Date {
        const result = new Date(date.getFullYear(), date.getMonth() + 1, 0);
        result.setHours(23, 59, 59, 999);
        return result;
    }
    public static addDays(date: Date, days: number): Date {
        const result = new Date(date);
        result.setDate(result.getDate() + days);
        return result;
    }
    public static addMonths(date: Date, months: number): Date {
        const result = new Date(date);
        result.setMonth(result.getMonth() + months);
        return result;
    }
    public static addHours(date: Date, hours: number): Date {
        const result = new Date(date);
        result.setHours(result.getHours() + hours);
        return result;
    }
    public static toISOString(date: Date): string {
        return date.toISOString();
    }
    public static parseISO(isoString: string): Date | null {
        const date = new Date(isoString);
        return isNaN(date.getTime()) ? null : date;
    }
    public static toDateTimeLocalString(date: Date): string {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        return `${year}-${month}-${day}T${hours}:${minutes}`;
    }
    public static getWeekNumber(date: Date): number {
        const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
        const dayNum = d.getUTCDay() || 7;
        d.setUTCDate(d.getUTCDate() + 4 - dayNum);
        const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
        return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
    }
    public static getCalendarDates(year: number, month: number): Date[][] {
        const weeks: Date[][] = [];
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        let current = this.startOfWeek(firstDay);
        while (current <= lastDay || current.getDay() !== 1) {
            const week: Date[] = [];
            for (let i = 0; i < 7; i++) {
                week.push(new Date(current));
                current.setDate(current.getDate() + 1);
            }
            weeks.push(week);
            if (current > lastDay && current.getDay() === 1)
                break;
        }
        return weeks;
    }
}
