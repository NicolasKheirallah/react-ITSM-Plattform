export function sanitizeODataString(value: string): string {
    if (value === null || value === undefined) {
        return '';
    }
    return String(value).replace(/'/g, "''");
}
export function sanitizeSearchQuery(value: string): string {
    if (value === null || value === undefined) {
        return '';
    }
    return String(value)
        .replace(/[\\+\-!(){}[\]^"~*?:&|]/g, '\\$&')
        .trim();
}
export function isSafeIdentifier(value: string): boolean {
    if (!value)
        return false;
    return /^[a-zA-Z][a-zA-Z0-9_]*$/.test(value);
}
export function sanitizeHtml(html: string): string {
    if (html === null || html === undefined) {
        return '';
    }
    return String(html)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#x27;')
        .replace(/\//g, '&#x2F;');
}
export function sanitizeUrl(url: string): string {
    if (!url)
        return '';
    const trimmedUrl = url.trim().toLowerCase();
    if (trimmedUrl.startsWith('javascript:') ||
        trimmedUrl.startsWith('data:') ||
        trimmedUrl.startsWith('vbscript:')) {
        return '';
    }
    return url;
}
export function buildODataFilter(field: string, value: string, operator: 'eq' | 'ne' | 'contains' | 'startswith' | 'endswith' = 'eq'): string {
    if (!isSafeIdentifier(field)) {
        throw new Error(`Invalid field name: ${field}`);
    }
    const sanitizedValue = sanitizeODataString(value);
    switch (operator) {
        case 'contains':
            return `substringof('${sanitizedValue}', ${field})`;
        case 'startswith':
            return `startswith(${field}, '${sanitizedValue}')`;
        case 'endswith':
            return `endswith(${field}, '${sanitizedValue}')`;
        case 'ne':
            return `${field} ne '${sanitizedValue}'`;
        case 'eq':
        default:
            return `${field} eq '${sanitizedValue}'`;
    }
}
export function buildODataNumericFilter(field: string, value: number, operator: 'eq' | 'ne' | 'gt' | 'ge' | 'lt' | 'le' = 'eq'): string {
    if (!isSafeIdentifier(field)) {
        throw new Error(`Invalid field name: ${field}`);
    }
    if (typeof value !== 'number' || isNaN(value)) {
        throw new Error(`Invalid numeric value: ${value}`);
    }
    return `${field} ${operator} ${value}`;
}
