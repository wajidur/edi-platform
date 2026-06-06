/**
 * Custom Error Classes for EDI Platform
 * Provides structured error handling and debugging
 */

export class EDIError extends Error {
  constructor(
    message: string,
    public code: string,
    public details?: Record<string, any>
  ) {
    super(message);
    this.name = 'EDIError';
    Object.setPrototypeOf(this, EDIError.prototype);
  }
}

export class ParsingError extends EDIError {
  constructor(
    message: string,
    public segmentTag?: string,
    public lineNumber?: number,
    details?: Record<string, any>
  ) {
    super(message, 'PARSING_ERROR', details);
    this.name = 'ParsingError';
    Object.setPrototypeOf(this, ParsingError.prototype);
  }
}

export class ValidationError extends EDIError {
  constructor(
    message: string,
    public elementId?: string,
    public expectedFormat?: string,
    public receivedValue?: string,
    details?: Record<string, any>
  ) {
    super(message, 'VALIDATION_ERROR', details);
    this.name = 'ValidationError';
    Object.setPrototypeOf(this, ValidationError.prototype);
  }
}

export class UnsupportedStandardError extends EDIError {
  constructor(standard: string) {
    super(
      `Unsupported EDI standard: ${standard}`,
      'UNSUPPORTED_STANDARD',
      { standard }
    );
    this.name = 'UnsupportedStandardError';
    Object.setPrototypeOf(this, UnsupportedStandardError.prototype);
  }
}

export class UnsupportedVersionError extends EDIError {
  constructor(standard: string, version: string) {
    super(
      `Unsupported version for ${standard}: ${version}`,
      'UNSUPPORTED_VERSION',
      { standard, version }
    );
    this.name = 'UnsupportedVersionError';
    Object.setPrototypeOf(this, UnsupportedVersionError.prototype);
  }
}

export class MappingError extends EDIError {
  constructor(
    message: string,
    public mappingRuleId?: string,
    details?: Record<string, any>
  ) {
    super(message, 'MAPPING_ERROR', details);
    this.name = 'MappingError';
    Object.setPrototypeOf(this, MappingError.prototype);
  }
}

export class DatabaseError extends EDIError {
  constructor(message: string, details?: Record<string, any>) {
    super(message, 'DATABASE_ERROR', details);
    this.name = 'DatabaseError';
    Object.setPrototypeOf(this, DatabaseError.prototype);
  }
}

export class ConfigurationError extends EDIError {
  constructor(message: string, details?: Record<string, any>) {
    super(message, 'CONFIGURATION_ERROR', details);
    this.name = 'ConfigurationError';
    Object.setPrototypeOf(this, ConfigurationError.prototype);
  }
}
