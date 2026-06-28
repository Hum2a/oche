/** OpenAPI 3.1 document — kept in sync with @oche/shared Zod schemas. */
export const openApiDocument = {
  openapi: '3.1.0',
  info: {
    title: 'Oche API',
    version: '1.0.0',
    description:
      'Game Session Dashboard API. All /sessions routes require header `x-oche-owner` (take-home stand-in for JWT auth).',
  },
  servers: [{ url: 'http://localhost:8787', description: 'Local wrangler dev' }],
  tags: [{ name: 'sessions' }],
  components: {
    securitySchemes: {
      OcheOwner: { type: 'apiKey', in: 'header', name: 'x-oche-owner' },
    },
    schemas: {
      ApiError: {
        type: 'object',
        required: ['error'],
        properties: {
          error: { type: 'string' },
          issues: {
            type: 'array',
            items: {
              type: 'object',
              properties: { path: { type: 'string' }, message: { type: 'string' } },
            },
          },
        },
      },
      SessionSummary: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          status: { type: 'string', enum: ['active', 'completed'] },
          title: { type: 'string' },
          videoPoster: { type: 'string', format: 'uri' },
          createdAt: { type: 'string', format: 'date-time' },
          playerCount: { type: 'integer' },
        },
      },
      Session: {
        allOf: [
          { $ref: '#/components/schemas/SessionSummary' },
          {
            type: 'object',
            properties: {
              videoUrl: { type: 'string', format: 'uri' },
              hlsUrl: { type: 'string', format: 'uri' },
              updatedAt: { type: 'string', format: 'date-time' },
              players: {
                type: 'array',
                items: { $ref: '#/components/schemas/Player' },
              },
              scoreEvents: {
                type: 'array',
                items: { $ref: '#/components/schemas/ScoreEvent' },
              },
            },
          },
        ],
      },
      Player: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          name: { type: 'string' },
          score: { type: 'integer' },
          photoUrl: { type: 'string', format: 'uri' },
          position: { type: 'integer' },
        },
      },
      ScoreEvent: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          playerId: { type: 'string', format: 'uuid' },
          delta: { type: 'integer' },
          newScore: { type: 'integer' },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      CreateSessionInput: {
        type: 'object',
        required: ['title', 'players'],
        additionalProperties: false,
        properties: {
          title: { type: 'string', minLength: 1, maxLength: 160 },
          status: { type: 'string', enum: ['active', 'completed'], default: 'active' },
          videoUrl: { type: 'string', format: 'uri' },
          videoPoster: { type: 'string', format: 'uri' },
          players: {
            type: 'array',
            minItems: 1,
            maxItems: 12,
            items: {
              type: 'object',
              required: ['name'],
              properties: {
                name: { type: 'string' },
                score: { type: 'integer', default: 0 },
                photoUrl: { type: 'string', format: 'uri' },
                position: { type: 'integer', default: 0 },
              },
            },
          },
        },
      },
      PatchSessionInput: {
        type: 'object',
        additionalProperties: false,
        properties: {
          status: { type: 'string', enum: ['active', 'completed'] },
          scores: {
            type: 'array',
            maxItems: 12,
            items: {
              type: 'object',
              required: ['playerId'],
              properties: {
                playerId: { type: 'string', format: 'uuid' },
                delta: { type: 'integer' },
                set: { type: 'integer' },
              },
            },
          },
        },
      },
    },
  },
  security: [{ OcheOwner: [] }],
  paths: {
    '/health': {
      get: {
        security: [],
        responses: {
          '200': {
            description: 'Liveness probe',
            content: { 'application/json': { schema: { type: 'object' } } },
          },
        },
      },
    },
    '/sessions': {
      get: {
        tags: ['sessions'],
        parameters: [
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 20, maximum: 50 } },
          { name: 'cursor', in: 'query', schema: { type: 'string' } },
        ],
        responses: {
          '200': {
            description: 'Paginated session list (owner-scoped via RLS)',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: { type: 'array', items: { $ref: '#/components/schemas/SessionSummary' } },
                    nextCursor: { type: 'string', nullable: true },
                  },
                },
              },
            },
          },
          '401': {
            description: 'Missing/invalid principal',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiError' } } },
          },
        },
      },
      post: {
        tags: ['sessions'],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateSessionInput' } } },
        },
        responses: {
          '201': {
            description: 'Created session',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Session' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiError' } } },
          },
        },
      },
    },
    '/sessions/{id}': {
      get: {
        tags: ['sessions'],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: {
          '200': {
            description: 'Session detail',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Session' } } },
          },
          '404': {
            description: 'Not found or not visible (RLS)',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiError' } } },
          },
        },
      },
      patch: {
        tags: ['sessions'],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/PatchSessionInput' } } },
        },
        responses: {
          '200': {
            description: 'Updated',
            content: {
              'application/json': { schema: { type: 'object', properties: { ok: { type: 'boolean' } } } },
            },
          },
          '404': {
            description: 'Not found',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiError' } } },
          },
          '422': {
            description: 'Validation error',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiError' } } },
          },
        },
      },
    },
    '/sessions/{id}/live': {
      get: {
        tags: ['sessions'],
        summary: 'WebSocket upgrade for live score/status stream',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '101': { description: 'Switching Protocols' } },
      },
    },
  },
} as const;
