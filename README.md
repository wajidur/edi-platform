# EDI Platform

A production-ready, full-stack EDI (Electronic Data Interchange) integration platform with hybrid AI-assisted parsing.

## Features

- **Multi-Standard Support**: X12, EDIFACT, TRADACOMS, XML-based EDI
- **Advanced Parsing**: Rule-based parser with automatic validation and semantic fallback
- **Mapping Engine**: Flexible transformation rules with conditional logic and lookups
- **Communication**: AS2, SFTP, HTTPS APIs, email support
- **Message Queue**: RabbitMQ integration for async processing
- **Database**: PostgreSQL for trading partners, mappings, audit trails
- **Hybrid AI**: Claude-powered fallback for non-standard formats and partner variations
- **Dashboard**: Web UI for monitoring, configuration, and error inspection
- **Audit & Compliance**: Full message tracking, error logging, and audit trails

## Architecture

```
edi-platform/
├── src/
│   ├── parser/           # EDI parsing engines
│   ├── mapping/          # Transformation rules
│   ├── communication/    # Protocol handlers (AS2, SFTP, etc)
│   ├── database/         # PostgreSQL models and queries
│   ├── queue/            # RabbitMQ integration
│   ├── api/              # Express routes
│   ├── ui/               # React dashboard
│   ├── core/             # Domain models and utilities
│   └── index.ts          # Application entry point
├── tests/                # Test suites
├── docs/                 # Architecture and API documentation
└── migrations/           # Database schema migrations
```

## Development Phases

1. **Phase 1**: Foundation & Core Parser
2. **Phase 2**: Mapping Engine & Transformation
3. **Phase 3**: Communication Layer (AS2, SFTP, APIs)
4. **Phase 4**: Database & Persistence
5. **Phase 5**: Message Queue Integration
6. **Phase 6**: Web Dashboard & UI
7. **Phase 7**: Hybrid LLM Layer & Advanced Features

## Quick Start

```bash
# Install dependencies
npm install

# Set up environment
cp .env.example .env

# Development
npm run dev

# Build
npm run build

# Test
npm test
```

## Project Status

🔨 **Phase 1: Foundation** (In Progress)
- [x] Project scaffold
- [x] TypeScript setup
- [ ] Core domain models
- [ ] X12 parser
- [ ] EDIFACT parser
- [ ] Validation framework

## Contributing

See CONTRIBUTING.md for guidelines.

## License

MIT
