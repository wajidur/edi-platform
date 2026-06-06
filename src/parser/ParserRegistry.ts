/**
 * Parser Registry
 * Maintains a registry of available parsers and routes messages to the correct one
 */

import { EDIStandard, EDIMessage } from '@/core/types';
import { UnsupportedStandardError } from '@/core/errors';
import { logger } from '@/index';

export interface EDIParser {
  /** The standard this parser handles */
  standard: EDIStandard;
  /** Supported versions for this standard */
  supportedVersions: string[];
  /** Parse an EDI message */
  parse(input: string): Promise<EDIMessage>;
  /** Validate message structure before parsing */
  validateStructure(input: string): boolean;
}

export class ParserRegistry {
  private parsers: Map<EDIStandard, EDIParser> = new Map();

  /**
   * Register a parser for a specific EDI standard
   */
  registerParser(parser: EDIParser): void {
    this.parsers.set(parser.standard, parser);
    logger.info(
      `Registered parser for ${parser.standard} (versions: ${parser.supportedVersions.join(', ')})`
    );
  }

  /**
   * Get a parser for a specific standard
   */
  getParser(standard: EDIStandard): EDIParser {
    const parser = this.parsers.get(standard);
    if (!parser) {
      throw new UnsupportedStandardError(standard);
    }
    return parser;
  }

  /**
   * Detect EDI standard from input
   * Returns the detected standard or null if unable to determine
   */
  detectStandard(input: string): EDIStandard | null {
    const trimmed = input.trim();

    // X12: starts with ISA
    if (trimmed.startsWith('ISA')) {
      return 'X12';
    }

    // EDIFACT: starts with UNA or UNB
    if (trimmed.startsWith('UNA') || trimmed.startsWith('UNB')) {
      return 'EDIFACT';
    }

    // TRADACOMS: starts with UNH with specific format
    if (trimmed.startsWith('UNH')) {
      // Could be TRADACOMS or EDIFACT - need more context
      // For now, we'll try to determine by content
      if (trimmed.includes("'ORDERS'") || trimmed.includes("'INVOIC'")) {
        return 'TRADACOMS';
      }
    }

    // XML: starts with < and contains xml
    if (trimmed.startsWith('<') && trimmed.includes('<?xml')) {
      return 'XML';
    }

    return null;
  }

  /**
   * Auto-parse: detect standard and parse accordingly
   */
  async autoParse(input: string): Promise<EDIMessage> {
    const detected = this.detectStandard(input);
    if (!detected) {
      throw new Error('Unable to auto-detect EDI standard from input');
    }

    logger.info(`Auto-detected EDI standard: ${detected}`);
    const parser = this.getParser(detected);
    return parser.parse(input);
  }

  /**
   * List all registered parsers
   */
  listRegisteredParsers(): Array<{ standard: EDIStandard; versions: string[] }> {
    return Array.from(this.parsers.values()).map((p) => ({
      standard: p.standard,
      versions: p.supportedVersions,
    }));
  }
}

// Global singleton instance
export const parserRegistry = new ParserRegistry();
