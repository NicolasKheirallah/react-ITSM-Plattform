export const ProvisioningConstants = {
    MAX_RETRIES: 3,
    BASE_DELAY_MS: 1000,
    DEFAULT_VIEW_ROW_LIMIT: 50,
    CACHE_TTL_MS: 5 * 60 * 1000,
    ADD_FIELD_OPTIONS: 4,
    DEFAULT_NOTE_LINES: 6,
    DEFAULT_VIEW_NAME: 'Support Hub',
    SETTINGS_ITEM_TITLE: 'AppSettings',
    SYSTEM_VIEW_FIELDS: new Set([
        'id',
        'title',
        'created',
        'modified',
        'author',
        'editor'
    ]),
    SYSTEM_FIELD_CASING: new Map<string, string>([
        ['id', 'ID'],
        ['title', 'Title'],
        ['created', 'Created'],
        ['modified', 'Modified'],
        ['author', 'Author'],
        ['editor', 'Editor']
    ]),
    NON_RETRYABLE_STATUS_CODES: new Set([400, 401, 403, 404, 405, 409, 422]),
    USER_FIELD_TYPES: new Set(['User', 'UserMulti']),
    LIST_CREATION_VERIFY_DELAY_MS: 1500,
    LIST_CREATION_VERIFY_ATTEMPTS: 3,
    PARSE_INT_RADIX: 10,
    HEADERS: {
        Accept: 'application/json;odata=verbose',
        'Content-Type': 'application/json;odata=verbose',
        'odata-version': ''
    }
};
