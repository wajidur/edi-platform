/**
 * Core EDI Domain Models & Types
 * Foundational data structures for all parsing and transformation
 */

/**
 * Represents a single EDI data element
 * Examples: Invoice number, date, address line
 */
export interface EDIElement {
  /** Unique identifier within segment (e.g., 'ISA01' for X12) */
  id: string;
  /** Element position/index in segment */
  position: number;
  /** Raw value from the EDI message */
  value: string | null;
  /** Data type: numeric, alphanumeric, date, time, etc */
  dataType: EDIDataType;
  /** Length constraints */
  minLength: number;
  maxLength: number;
  /** Whether element is required in this context */
  required: boolean;
  /** Human-readable description */
  description: string;
  /** Validation rules specific to this element */
  validationRules?: ValidationRule[];
}

/**
 * Represents a repeating group of elements or sub-segments
 */
export interface EDILoop {
  /** Loop identifier (e.g., 'N1' loop in X12 850) */
  loopId: string;
  /** Human-readable name */
  name: string;
  /** Segments contained in this loop */
  segments: EDISegment[];
  /** Minimum occurrences */
  minOccurs: number;
  /** Maximum occurrences (0 = unlimited) */
  maxOccurs: number;
  /** Nested loops (sub-loops) */
  nestedLoops: EDILoop[];
}

/**
 * Represents a single EDI segment
 * Examples: ISA (X12 header), UNB (EDIFACT header), segment with multiple elements
 */
export interface EDISegment {
  /** Segment tag/identifier (e.g., 'ISA', 'GS', 'ST', 'N1') */
  tag: string;
  /** Elements within this segment */
  elements: EDIElement[];
  /** Loop this segment belongs to (if any) */
  loopId?: string;
  /** Segment sequence number in message */
  sequenceNumber: number;
  /** Repeating occurrence (for repeated segments) */
  occurrence?: number;
  /** Raw segment line from input (for debugging) */
  rawValue?: string;
}

/**
 * Represents a complete EDI message
 * Contains all segments, metadata, and validation results
 */
export interface EDIMessage {
  /** Unique message identifier */
  messageId: string;
  /** EDI standard: X12, EDIFACT, TRADACOMS, XML */
  standard: EDIStandard;
  /** Standard version (e.g., '005010', '96A')
  */
  version: string;
  /** Message type (e.g., 'PO', 'INVOICE', 'ORDERS') */
  messageType: string;
  /** All segments in document order */
  segments: EDISegment[];
  /** Top-level loops (if structured) */
  loops: EDILoop[];
  /** Sender identifier */
  sender: string;
  /** Receiver identifier */
  receiver: string;
  /** Message timestamp */
  timestamp: Date;
  /** Interchange sequence number */
  sequenceNumber: number;
  /** Total segment count */
  segmentCount: number;
  /** Validation status */
  validationStatus: ValidationStatus;
  /** Validation errors/warnings */
  validationResults: ValidationResult[];
  /** Confidence score (0-1) for hybrid parsing */
  confidenceScore: number;
  /** Metadata for audit/tracking */
  metadata: MessageMetadata;
}

/**
 * Parsed and normalized EDI message as JSON
 * Used for internal processing, mapping, and storage
 */
export interface EDIJsonModel {
  messageId: string;
  standard: EDIStandard;
  version: string;
  messageType: string;
  sender: string;
  receiver: string;
  timestamp: string;
  sequenceNumber: number;
  /** Flattened key-value structure */
  data: Record<string, any>;
  /** Hierarchical structure for complex messages */
  hierarchies?: Record<string, EDIJsonModel[]>;
  /** Validation metadata */
  validation: {
    status: ValidationStatus;
    errors: string[];
    warnings: string[];
    confidenceScore: number;
  };
}

/**
 * EDI standards supported by this platform
 */
export type EDIStandard = 'X12' | 'EDIFACT' | 'TRADACOMS' | 'XML';

/**
 * Supported data types for EDI elements
 */
export type EDIDataType =
  | 'numeric'
  | 'alphanumeric'
  | 'decimal'
  | 'date'
  | 'time'
  | 'identifier'
  | 'code'
  | 'binary';

/**
 * Validation status
 */
export type ValidationStatus = 'valid' | 'warning' | 'error' | 'critical';

/**
 * Single validation rule for an element or segment
 */
export interface ValidationRule {
  /** Rule type: format, range, lookup, etc */
  type: 'format' | 'range' | 'lookup' | 'conditional' | 'custom';
  /** Rule definition (e.g., regex pattern, allowed codes) */
  definition: string | Record<string, any>;
  /** Error message if rule fails */
  errorMessage: string;
}

/**
 * Validation result for segment/element
 */
export interface ValidationResult {
  /** Segment/element that failed validation */
  target: string;
  /** Severity: error or warning */
  severity: 'error' | 'warning';
  /** What failed */
  message: string;
  /** Suggested fix (if available) */
  suggestion?: string;
  /** Confidence in fix (0-1) */
  confidenceScore?: number;
}

/**
 * Message metadata for audit and tracking
 */
export interface MessageMetadata {
  /** When message was received by platform */
  receivedAt: Date;
  /** When message was parsed */
  parsedAt?: Date;
  /** Source of message: 'api', 'sftp', 'as2', 'email', etc */
  source: 'api' | 'sftp' | 'as2' | 'email' | 'other';
  /** Trading partner ID */
  tradingPartnerId?: string;
  /** Whether this was parsed with AI fallback */
  aiAssisted: boolean;
  /** Parser used */
  parser: string;
  /** File/attachment name if applicable */
  fileName?: string;
  /** Processing status */
  status: 'received' | 'parsed' | 'mapped' | 'processed' | 'failed';
  /** Any error if status is failed */
  error?: string;
}

/**
 * Trading Partner Profile
 * Defines partner-specific rules, variations, and communication preferences
 */
export interface TradingPartner {
  id: string;
  /** Partner name */
  name: string;
  /** EDI standards they support */
  supportedStandards: EDIStandard[];
  /** Preferred versions per standard */
  preferredVersions: Record<EDIStandard, string>;
  /** Partner-specific parsing rules/overrides */
  customRules?: Record<string, any>;
  /** Communication settings */
  communication: {
    protocols: ('AS2' | 'SFTP' | 'HTTP' | 'EMAIL')[];
    details: Record<string, any>;
  };
  /** Mapping rules ID for this partner */
  mappingRulesId?: string;
  /** Active flag */
  active: boolean;
  /** Metadata */
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Mapping Rule
 * Defines transformation from inbound EDI → JSON and JSON → outbound EDI
 */
export interface MappingRule {
  id: string;
  /** Name of the mapping */
  name: string;
  /** Source standard (e.g., 'X12') */
  sourceStandard: EDIStandard;
  /** Source message type (e.g., 'PO') */
  sourceMessageType: string;
  /** Target format: 'json', 'internal_model', etc */
  targetFormat: string;
  /** Mapping definitions */
  mappings: FieldMapping[];
  /** Validation rules for target */
  validationRules: ValidationRule[];
  /** Whether this mapping is active */
  active: boolean;
  /** Partner-specific overrides */
  partnerOverrides: Record<string, FieldMapping[]>;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Field-level mapping definition
 */
export interface FieldMapping {
  /** Source field path (e.g., 'N101', 'hierarchies.shipTo.address') */
  sourcePath: string;
  /** Target field path (e.g., 'vendor.id', 'shipto.city') */
  targetPath: string;
  /** Transformation function if needed */
  transform?: (value: any) => any;
  /** Conditional logic (e.g., only map if N101 == 'SH') */
  condition?: (segment: EDISegment) => boolean;
  /** Static value (if source is not dynamic) */
  staticValue?: any;
  /** Default value if source is missing */
  defaultValue?: any;
}
