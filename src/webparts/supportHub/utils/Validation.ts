export interface IFieldValidation {
    isValid: boolean;
    errorMessage?: string;
}
export interface IFormValidation<T> {
    isValid: boolean;
    errors: Partial<Record<keyof T, string>>;
}
export type Validator<T> = (value: T) => IFieldValidation;
export const Validators = {
    required: (message: string = 'This field is required'): Validator<unknown> => {
        return (value: unknown): IFieldValidation => {
            const isEmpty = value === null ||
                value === undefined ||
                (typeof value === 'string' && value.trim() === '') ||
                (Array.isArray(value) && value.length === 0);
            return {
                isValid: !isEmpty,
                errorMessage: isEmpty ? message : undefined
            };
        };
    },
    minLength: (min: number, message?: string): Validator<string> => {
        return (value: string): IFieldValidation => {
            const isValid = value.length >= min;
            return {
                isValid,
                errorMessage: isValid ? undefined : message || `Must be at least ${min} characters`
            };
        };
    },
    maxLength: (max: number, message?: string): Validator<string> => {
        return (value: string): IFieldValidation => {
            const isValid = value.length <= max;
            return {
                isValid,
                errorMessage: isValid ? undefined : message || `Must be no more than ${max} characters`
            };
        };
    },
    email: (message: string = 'Invalid email address'): Validator<string> => {
        return (value: string): IFieldValidation => {
            if (!value)
                return { isValid: true };
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            const isValid = emailRegex.test(value);
            return {
                isValid,
                errorMessage: isValid ? undefined : message
            };
        };
    },
    pattern: (regex: RegExp, message: string): Validator<string> => {
        return (value: string): IFieldValidation => {
            if (!value)
                return { isValid: true };
            const isValid = regex.test(value);
            return {
                isValid,
                errorMessage: isValid ? undefined : message
            };
        };
    },
    min: (min: number, message?: string): Validator<number> => {
        return (value: number): IFieldValidation => {
            const isValid = value >= min;
            return {
                isValid,
                errorMessage: isValid ? undefined : message || `Must be at least ${min}`
            };
        };
    },
    max: (max: number, message?: string): Validator<number> => {
        return (value: number): IFieldValidation => {
            const isValid = value <= max;
            return {
                isValid,
                errorMessage: isValid ? undefined : message || `Must be no more than ${max}`
            };
        };
    },
    futureDate: (message: string = 'Date must be in the future'): Validator<string | Date> => {
        return (value: string | Date): IFieldValidation => {
            if (!value)
                return { isValid: true };
            const date = typeof value === 'string' ? new Date(value) : value;
            const isValid = date > new Date();
            return {
                isValid,
                errorMessage: isValid ? undefined : message
            };
        };
    },
    dateRange: (startDate: string | Date | undefined, message: string = 'End date must be after start date'): Validator<string | Date> => {
        return (endDate: string | Date): IFieldValidation => {
            if (!startDate || !endDate)
                return { isValid: true };
            const start = typeof startDate === 'string' ? new Date(startDate) : startDate;
            const end = typeof endDate === 'string' ? new Date(endDate) : endDate;
            const isValid = end > start;
            return {
                isValid,
                errorMessage: isValid ? undefined : message
            };
        };
    },
    custom: <T>(validateFn: (value: T) => boolean, message: string): Validator<T> => {
        return (value: T): IFieldValidation => {
            const isValid = validateFn(value);
            return {
                isValid,
                errorMessage: isValid ? undefined : message
            };
        };
    }
};
export function combineValidators<T>(...validators: Validator<T>[]): Validator<T> {
    return (value: T): IFieldValidation => {
        for (const validator of validators) {
            const result = validator(value);
            if (!result.isValid) {
                return result;
            }
        }
        return { isValid: true };
    };
}
export function validateForm<T extends Record<string, unknown>>(values: T, validationRules: Partial<Record<keyof T, Validator<T[keyof T]>>>): IFormValidation<T> {
    const errors: Partial<Record<keyof T, string>> = {};
    let isValid = true;
    for (const field of Object.keys(validationRules) as Array<keyof T>) {
        const validator = validationRules[field];
        if (validator) {
            const result = validator(values[field] as T[keyof T]);
            if (!result.isValid) {
                errors[field] = result.errorMessage;
                isValid = false;
            }
        }
    }
    return { isValid, errors };
}
export const ticketValidationRules = {
    subject: combineValidators(Validators.required('Subject is required'), Validators.minLength(5, 'Subject must be at least 5 characters'), Validators.maxLength(200, 'Subject must be no more than 200 characters')),
    description: combineValidators(Validators.required('Description is required'), Validators.minLength(10, 'Description must be at least 10 characters')),
    category: Validators.required('Category is required'),
    priority: Validators.required('Priority is required')
};
export const changeValidationRules = {
    subject: combineValidators(Validators.required('Subject is required'), Validators.minLength(5, 'Subject must be at least 5 characters'), Validators.maxLength(200, 'Subject must be no more than 200 characters')),
    description: combineValidators(Validators.required('Description is required'), Validators.minLength(10, 'Description must be at least 10 characters')),
    type: Validators.required('Change type is required'),
    riskLevel: Validators.required('Risk level is required'),
    implementationPlan: combineValidators(Validators.required('Implementation plan is required'), Validators.minLength(20, 'Implementation plan must be at least 20 characters')),
    backoutPlan: combineValidators(Validators.required('Backout plan is required'), Validators.minLength(20, 'Backout plan must be at least 20 characters')),
    plannedStartDate: Validators.futureDate('Planned start date must be in the future'),
    plannedEndDate: Validators.custom<string | Date>((value) => !!value, 'Planned end date is required')
};
export function sanitizeInput(input: string): string {
    return input
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#x27;')
        .replace(/\//g, '&#x2F;');
}
export function truncateText(text: string, maxLength: number): string {
    if (text.length <= maxLength)
        return text;
    return text.substring(0, maxLength - 3) + '...';
}
export function formatFileSize(bytes: number): string {
    if (bytes === 0)
        return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}
export function validateFile(file: File, options: {
    maxSize?: number;
    allowedTypes?: string[];
} = {}): IFieldValidation {
    const { maxSize = 10 * 1024 * 1024, allowedTypes } = options;
    if (file.size > maxSize) {
        return {
            isValid: false,
            errorMessage: `File size exceeds ${formatFileSize(maxSize)} limit`
        };
    }
    if (allowedTypes && !allowedTypes.includes(file.type)) {
        return {
            isValid: false,
            errorMessage: `File type ${file.type} is not allowed`
        };
    }
    return { isValid: true };
}
