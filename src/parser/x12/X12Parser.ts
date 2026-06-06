/**
 * X12 EDI Parser
 * Handles parsing of X12 850 (PO), 810 (Invoice), 856 (ASN), etc.
 */

import { EDIMessage, EDISegment, EDIElement, EDIStandard } from '@/core/types';
import { ParsingError, ValidationError, UnsupportedVersionError } from '@/core/errors';
import { validateSegment, hasCriticalErrors } from '@/core/validators';
import { logger } from '@/index';
import { EDIParser } from '../ParserRegistry';

const X12_SEGMENT_DEFINITIONS: Record<string, Record<string, any>> = {
  ISA: {
    name: 'Interchange Control Header',
    elements: [
      { id: 'ISA01', pos: 0, name: 'Auth Info Qualifier', type: 'code', required: true, minLen: 2, maxLen: 2 },
      { id: 'ISA02', pos: 1, name: 'Auth Info', type: 'alphanumeric', required: true, minLen: 10, maxLen: 10 },
      { id: 'ISA03', pos: 2, name: 'Security Info Qualifier', type: 'code', required: true, minLen: 2, maxLen: 2 },
      { id: 'ISA04', pos: 3, name: 'Security Info', type: 'alphanumeric', required: true, minLen: 10, maxLen: 10 },
      { id: 'ISA05', pos: 4, name: 'Interchange ID Qualifier (Sender)', type: 'code', required: true, minLen: 2, maxLen: 2 },
      { id: 'ISA06', pos: 5, name: 'Interchange Sender ID', type: 'alphanumeric', required: true, minLen: 15, maxLen: 15 },
      { id: 'ISA07', pos: 6, name: 'Interchange ID Qualifier (Receiver)', type: 'code', required: true, minLen: 2, maxLen: 2 },
      { id: 'ISA08', pos: 7, name: 'Interchange Receiver ID', type: 'alphanumeric', required: true, minLen: 15, maxLen: 15 },
      { id: 'ISA09', pos: 8, name: 'Interchange Date', type: 'date', required: true, minLen: 6, maxLen: 6 },
      { id: 'ISA10', pos: 9, name: 'Interchange Time', type: 'time', required: true, minLen: 4, maxLen: 4 },
      { id: 'ISA11', pos: 10, name: 'Repetition Separator', type: 'alphanumeric', required: true, minLen: 1, maxLen: 1 },
      { id: 'ISA12', pos: 11, name: 'Version ID', type: 'code', required: true, minLen: 3, maxLen: 3 },
      { id: 'ISA13', pos: 12, name: 'Interchange Number', type: 'numeric', required: true, minLen: 9, maxLen: 9 },
      { id: 'ISA14', pos: 13, name: 'Ack Requested', type: 'code', required: true, minLen: 1, maxLen: 1 },
      { id: 'ISA15', pos: 14, name: 'Usage Indicator', type: 'code', required: true, minLen: 1, maxLen: 1 },
      { id: 'ISA16', pos: 15, name: 'Component Separator', type: 'alphanumeric', required: true, minLen: 1, maxLen: 1 },
    ],
  },
  GS: {
    name: 'Functional Group Header',
    elements: [
      { id: 'GS01', pos: 0, name: 'Functional ID Code', type: 'code', required: true, minLen: 1, maxLen: 3 },
      { id: 'GS02', pos: 1, name: 'Application Code Sender', type: 'alphanumeric', required: true, minLen: 2, maxLen: 15 },
      { id: 'GS03', pos: 2, name: 'Application Code Receiver', type: 'alphanumeric', required: true, minLen: 2, maxLen: 15 },
      { id: 'GS04', pos: 3, name: 'Date', type: 'date', required: true, minLen: 8, maxLen: 8 },
      { id: 'GS05', pos: 4, name: 'Time', type: 'time', required: true, minLen: 4, maxLen: 8 },
      { id: 'GS06', pos: 5, name: 'Group Control Number', type: 'numeric', required: true, minLen: 1, maxLen: 9 },
      { id: 'GS07', pos: 6, name: 'Responsible Agency Code', type: 'code', required: true, minLen: 1, maxLen: 2 },
      { id: 'GS08', pos: 7, name: 'Version ID', type: 'code', required: true, minLen: 1, maxLen: 12 },
    ],
  },
  ST: {
    name: 'Transaction Set Header',
    elements: [
      { id: 'ST01', pos: 0, name: 'Transaction Set Identifier Code', type: 'numeric', required: true, minLen: 3, maxLen: 3 },
      { id: 'ST02', pos: 1, name: 'Transaction Set Control Number', type: 'alphanumeric', required: true, minLen: 4, maxLen: 9 },
    ],
  },
};

export class X12Parser implements EDIParser {
  standard: EDIStandard = 'X12';
  supportedVersions = ['005010', '004010', '004010A1', '004010A1-LS', '004010X092', '003010'];

  private segmentTerminator = '~';
  private elementTerminator = '*';
  private componentTerminator = ':';
  private decimalNotation = '.';

  async parse(input: string): Promise<EDIMessage> {
    try {
      logger.debug('Starting X12 parse...');

      // Extract service characters from ISA segment
      this.extractServiceCharacters(input);

      // Split into segments
      const segmentStrings = this.splitSegments(input);
      if (segmentStrings.length === 0) {
        throw new ParsingError('No segments found in input', 'NONE', 1);
      }

      // Parse ISA segment (must be first)
      if (!segmentStrings[0].startsWith('ISA')) {
        throw new ParsingError('Invalid X12 message: must start with ISA', 'ISA', 1);
      }

      const segments: EDISegment[] = [];
      let sequenceNumber = 0;

      for (const segmentString of segmentStrings) {
        const segment = this.parseSegment(segmentString, sequenceNumber++);
        if (segment) {
          segments.push(segment);
        }
      }

      // Build message object
      const isaSegment = segments.find((s) => s.tag === 'ISA');
      const gsSegment = segments.find((s) => s.tag === 'GS');
      const stSegment = segments.find((s) => s.tag === 'ST');

      if (!isaSegment) {
        throw new ParsingError('ISA segment not found', 'ISA');
      }
      if (!gsSegment) {
        throw new ParsingError('GS segment not found', 'GS');
      }
      if (!stSegment) {
        throw new ParsingError('ST segment not found', 'ST');
      }

      const version = this.extractElementValue(isaSegment, 11); // ISA12
      if (!this.supportedVersions.includes(version)) {
        throw new UnsupportedVersionError('X12', version);
      }

      const sender = this.extractElementValue(isaSegment, 5); // ISA06
      const receiver = this.extractElementValue(isaSegment, 7); // ISA08
      const messageType = this.extractElementValue(stSegment, 0); // ST01

      // Validate all segments
      const allValidationResults = segments
        .flatMap((s) => validateSegment(s))
        .map((r) => ({ ...r }));

      const message: EDIMessage = {
        messageId: `X12-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        standard: 'X12',
        version,
        messageType,
        segments,
        loops: [],
        sender: sender?.trim() || 'UNKNOWN',
        receiver: receiver?.trim() || 'UNKNOWN',
        timestamp: new Date(),
        sequenceNumber: parseInt(this.extractElementValue(isaSegment, 12) || '0'),
        segmentCount: segments.length,
        validationStatus: hasCriticalErrors(allValidationResults) ? 'error' : 'valid',
        validationResults: allValidationResults,
        confidenceScore: 1.0, // Rule-based parser has high confidence
        metadata: {
          receivedAt: new Date(),
          source: 'api',
          parser: 'X12Parser',
          aiAssisted: false,
          status: 'parsed',
        },
      };

      logger.info(
        `Successfully parsed X12 message: ${message.messageType} from ${message.sender} to ${message.receiver}`
      );

      return message;
    } catch (error) {
      logger.error(`X12 parsing failed: ${error}`);
      throw error;
    }
  }

  validateStructure(input: string): boolean {
    return input.trim().startsWith('ISA');
  }

  private extractServiceCharacters(input: string): void {
    // ISA segment is fixed-width:
    // Positions 0-2: 'ISA'
    // Position 3: Element Separator
    // Position 103: Segment Terminator
    // Position 104: Component Element Separator

    if (input.length < 105) {
      throw new ParsingError('ISA segment is too short', 'ISA', 1);
    }

    this.elementTerminator = input[3];
    this.segmentTerminator = input[103];
    this.componentTerminator = input[104];

    logger.debug(
      `X12 Service chars: element='${this.elementTerminator}', segment='${this.segmentTerminator}', component='${this.componentTerminator}'`
    );
  }

  private splitSegments(input: string): string[] {
    return input.split(this.segmentTerminator).filter((s) => s.trim().length > 0);
  }

  private parseSegment(segmentString: string, sequenceNumber: number): EDISegment | null {
    const tag = segmentString.substring(0, 3);
    const definition = X12_SEGMENT_DEFINITIONS[tag];

    if (!definition) {
      logger.warn(`Unknown X12 segment: ${tag}`);
      return null;
    }

    const elementStrings = segmentString.substring(4).split(this.elementTerminator);
    const elements: EDIElement[] = [];

    for (const elemDef of definition.elements) {
      const value = elementStrings[elemDef.pos] || null;

      elements.push({
        id: elemDef.id,
        position: elemDef.pos,
        value,
        dataType: elemDef.type,
        minLength: elemDef.minLen,
        maxLength: elemDef.maxLen,
        required: elemDef.required,
        description: elemDef.name,
      });
    }

    return {
      tag,
      elements,
      sequenceNumber,
      rawValue: segmentString,
    };
  }

  private extractElementValue(segment: EDISegment, position: number): string | null {
    const element = segment.elements[position];
    return element?.value || null;
  }
}
