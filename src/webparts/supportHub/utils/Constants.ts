import * as strings from 'SupportHubWebPartStrings';
export const SLA_CHECK_INTERVAL_MS = 60 * 1000;
export const AUTO_REFRESH_INTERVAL_MS = 5 * 60 * 1000;
export const NOTIFICATION_EXPIRY_MS = 24 * 60 * 60 * 1000;
export const SEARCH_DEBOUNCE_MS = 300;
export const RETRY_BASE_DELAY_MS = 1000;
export const MAX_RETRY_ATTEMPTS = 3;
export const DEFAULT_PAGE_SIZE = 25;
export const DASHBOARD_PAGE_SIZE = 500;
export const MAX_DROPDOWN_ITEMS = 100;
export const MAX_NOTIFICATIONS = 100;
export const TOAST_DURATION_MS = 5000;
export const ERROR_TOAST_DURATION_MS = 8000;
export const MIN_SUBJECT_LENGTH = 5;
export const MAX_SUBJECT_LENGTH = 200;
export const MIN_DESCRIPTION_LENGTH = 10;
export const MAX_DESCRIPTION_LENGTH = 5000;
export const MAX_ATTACHMENT_SIZE_BYTES = 10 * 1024 * 1024;
export const ALLOWED_ATTACHMENT_TYPES = [
    'image/jpeg',
    'image/png',
    'image/gif',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/plain',
    'text/csv'
];
export const PANEL_WIDTH = 480;
export const ANIMATION_DURATION_MS = 200;
export const CHART_HEIGHT = 250;
export const STORAGE_KEY_PREFIX = 'm365-support-hub-';
export const STORAGE_KEY_TICKET_FILTERS = `${STORAGE_KEY_PREFIX}ticketFilters`;
export const STORAGE_KEY_CHANGE_FILTERS = `${STORAGE_KEY_PREFIX}changeFilters`;
export const STORAGE_KEY_CI_FILTERS = `${STORAGE_KEY_PREFIX}ciFilters`;
export const TICKET_CATEGORIES = [
    { key: 'Hardware', text: strings.CategoryHardware },
    { key: 'Software', text: strings.CategorySoftware },
    { key: 'Network', text: strings.CategoryNetwork },
    { key: 'Email', text: strings.CategoryEmail },
    { key: 'Access', text: strings.CategoryAccess },
    { key: 'Other', text: strings.CategoryOther }
] as const;
export const DEFAULT_SLA_HOURS = {
    critical: { response: 1, resolution: 4 },
    high: { response: 4, resolution: 8 },
    medium: { response: 8, resolution: 24 },
    low: { response: 24, resolution: 72 }
} as const;
