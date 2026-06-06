/**
 * Validation Utilities for EDI Elements and Segments
 * Provides reusable validation functions and rule engines
 */

import { EDIElement, EDISegment, ValidationRule, ValidationResult } from './types';
import { ValidationError } from './errors';

/**
 * Validate a single EDI element against its rules
 */
export function validateElement(element: EDIElement): ValidationResult[] {
  const results: ValidationResult[] = [];

  // Check required
  if (element.required && (!element.value || element.value.trim() === '')) {
    results.push({
      target: element.id,
      severity: 'error',
      message: `Required element ${element.id} is missing`,
    });
    return results; // Don't check format if missing
  }

  if (!element.value) {
    return results; // Validation passes for optional empty elements
  }

  // Check length
  const valueLength = element.value.length;
  if (valueLength < element.minLength) {
    results.push({
      target: element.id,
      severity: 'error',
      message: `Element ${element.id} is too short (${valueLength} < ${element.minLength})`,
    });
  }
  if (valueLength > element.maxLength) {
    results.push({
      target: element.id,
      severity: 'error',
      message: `Element ${element.id} is too long (${valueLength} > ${element.maxLength})`,
    });
  }

  // Check data type
  const typeValidation = validateDataType(element.value, element.dataType);
  if (!typeValidation.valid) {
    results.push({
      target: element.id,
      severity: 'error',
      message: typeValidation.message,
    });
  }

  // Apply custom validation rules
  if (element.validationRules) {
    for (const rule of element.validationRules) {
      const ruleResult = applyValidationRule(element.id, element.value, rule);
      if (!ruleResult.valid) {
        results.push({
          target: element.id,
          severity: 'error',
          message: ruleResult.message,
        });
      }
    }
  }

  return results;
}

/**
 * Validate data type
 */
function validateDataType(
  value: string,
  dataType: string
): { valid: boolean; message: string } {
  switch (dataType) {
    case 'numeric':
      if (!/^\d+$/.test(value)) {
        return { valid: false, message: `Expected numeric value, got: ${value}` };
      }
      break;

    case 'decimal':
      if (!/^\d+(\.\d+)?$/.test(value)) {
        return { valid: false, message: `Expected decimal value, got: ${value}` };
      }
      break;

    case 'date':
      // Simple check: CCYYMMDD format
      if (!/^\d{8}$/.test(value)) {
        return {
          valid: false,
          message: `Expected date in CCYYMMDD format, got: ${value}`,
        };
      }
      break;

    case 'time':
      // Simple check: HHMM or HHMMSS format
      if (!/^\d{4}(\d{2})?$/.test(value)) {
        return {
          valid: false,
          message: `Expected time in HHMM(SS) format, got: ${value}`,
        };
      }
      break;

    case 'alphanumeric':
      // Alphanumeric allows letters, numbers, and spaces
      if (!/^[A-Za-z0-9\s\-._]*$/.test(value)) {
        return {
          valid: false,
          message: `Expected alphanumeric value, got: ${value}`,
        };
      }
      break;

    case 'code':
      // Code should be uppercase alphanumeric
      if (!/^[A-Z0-9]*$/.test(value)) {
        return { valid: false, message: `Expected code format, got: ${value}` };
      }
      break;
  }

  return { valid: true, message: '' };
}

/**
 * Apply a custom validation rule
 */
function applyValidationRule(
  elementId: string,
  value: string,
  rule: ValidationRule
): { valid: boolean; message: string } {
  switch (rule.type) {
    case 'format':
      const regex = new RegExp(rule.definition as string);
      if (!regex.test(value)) {
        return { valid: false, message: rule.errorMessage };
      }
      break;

    case 'range':
      const numValue = parseFloat(value);
      const range = rule.definition as Record<string, number>;
      if (numValue < range.min || numValue > range.max) {
        return { valid: false, message: rule.errorMessage };
      }
      break;

    case 'lookup':
      const allowedCodes = rule.definition as string[];
      if (!allowedCodes.includes(value)) {
        return { valid: false, message: rule.errorMessage };
      }
      break;

    case 'conditional':
      // Custom conditional logic would be defined in code elsewhere
      break;
  }

  return { valid: true, message: '' };
}

/**
 * Validate an entire segment
 */
export function validateSegment(segment: EDISegment): ValidationResult[] {
  const results: ValidationResult[] = [];

  // Validate each element in segment
  for (const element of segment.elements) {
    const elementResults = validateElement(element);
    results.push(...elementResults);
  }

  return results;
}

/**
 * Check for critical errors (vs warnings)
 */
export function hasCriticalErrors(results: ValidationResult[]): boolean {
  return results.some((r) => r.severity === 'error');
}
