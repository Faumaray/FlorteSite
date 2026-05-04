// Hand-authored OpenAPI 3.1 document mirroring the routes in src/app/api/*.
// Kept in one file so /api/openapi.json is a thin wrapper.

export const openapi = {
  openapi: "3.1.0",
  info: {
    title: "Codex of Florthoritania API",
    version: "1.0.0",
    description:
      "REST API for the Codex. Authentication is cookie-based (`florthoritania_session`). " +
      "Two roles exist: `dm` (full access) and `player` (read-only public content).",
  },
  servers: [{ url: "/", description: "this server" }],
  tags: [
    { name: "auth" },
    { name: "world" },
    { name: "entries" },
    { name: "stats" },
    { name: "timeline" },
    { name: "pins" },
    { name: "layers" },
    { name: "quests" },
    { name: "party" },
    { name: "journal" },
    { name: "threads" },
    { name: "sessions" },
    { name: "users" },
    { name: "import" },
  ],
  components: {
    securitySchemes: {
      sessionCookie: {
        type: "apiKey",
        in: "cookie",
        name: "florthoritania_session",
      },
    },
    schemas: {
      Error: {
        type: "object",
        required: ["error"],
        properties: { error: { type: "string" } },
      },
      Ok: {
        type: "object",
        required: ["ok"],
        properties: { ok: { type: "boolean", const: true } },
      },
      Role: { type: "string", enum: ["dm", "player"] },
      Kind: {
        type: "string",
        enum: [
          "location", "npc", "pc", "faction", "item", "lore",
          "session", "beast", "deity", "rule", "quest", "culture",
        ],
      },
      Me: {
        type: "object",
        properties: {
          userId: { type: ["string", "null"] },
          username: { type: ["string", "null"] },
          role: { oneOf: [{ $ref: "#/components/schemas/Role" }, { type: "null" }] },
        },
      },
      LoginBody: {
        type: "object",
        required: ["username", "password"],
        properties: {
          username: { type: "string" },
          password: { type: "string", minLength: 6 },
        },
      },
      SetupBody: {
        type: "object",
        required: ["username", "password"],
        properties: {
          username: { type: "string" },
          password: { type: "string", minLength: 6 },
          worldName: { type: "string" },
          tagline: { type: "string" },
          era: { type: "string" },
          playerPassword: { type: "string", minLength: 4 },
        },
      },
      World: {
        type: "object",
        properties: {
          id: { type: "integer" },
          name: { type: "string" },
          tagline: { type: "string" },
          era: { type: "string" },
          theme: { type: "string", enum: ["midnight", "obsidian", "parchment"] },
          accent: { type: "string", description: "CSS color (hex)" },
          showFog: { type: "boolean" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      Entry: {
        type: "object",
        properties: {
          id: { type: "string" },
          slug: { type: "string" },
          kind: { $ref: "#/components/schemas/Kind" },
          title: { type: "string" },
          subtitle: { type: "string" },
          summary: { type: "string" },
          body: { type: "string" },
          fields: {
            type: "object",
            additionalProperties: { type: "string" },
          },
          tags: { type: "array", items: { type: "string" } },
          isPublic: { type: "boolean" },
          stats: {
            type: "object",
            additionalProperties: { oneOf: [{ type: "string" }, { type: "number" }] },
          },
          abilities: {
            type: "array",
            items: {
              type: "object",
              required: ["name", "text"],
              properties: { name: { type: "string" }, text: { type: "string" } },
            },
          },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      EntryWriteBody: {
        type: "object",
        properties: {
          kind: { $ref: "#/components/schemas/Kind" },
          title: { type: "string" },
          slug: { type: "string", description: "Optional override" },
          subtitle: { type: "string" },
          summary: { type: "string" },
          body: { type: "string" },
          fields: { type: "object", additionalProperties: { type: "string" } },
          tags: { type: "array", items: { type: "string" } },
          isPublic: { type: "boolean" },
          stats: { type: "object" },
          abilities: { type: "array", items: { type: "object" } },
        },
      },
      EntryDetail: {
        type: "object",
        properties: {
          entry: { $ref: "#/components/schemas/Entry" },
          backlinks: {
            type: "array",
            items: {
              type: "object",
              properties: {
                slug: { type: "string" },
                title: { type: "string" },
                kind: { $ref: "#/components/schemas/Kind" },
              },
            },
          },
        },
      },
      Stats: {
        type: "object",
        properties: {
          totalAll: { type: "integer" },
          totalPublic: { type: "integer" },
          byKind: {
            type: "object",
            additionalProperties: { type: "integer" },
          },
        },
      },
      TimelineEvent: {
        type: "object",
        properties: {
          id: { type: "string" },
          year: { type: "integer" },
          era: { type: "string" },
          label: { type: "string" },
          text: { type: "string" },
          kind: { $ref: "#/components/schemas/Kind" },
          entrySlug: { type: ["string", "null"] },
        },
      },
      MapPin: {
        type: "object",
        properties: {
          id: { type: "string" },
          x: { type: "number", minimum: 0, maximum: 1 },
          y: { type: "number", minimum: 0, maximum: 1 },
          label: { type: "string" },
          kind: { $ref: "#/components/schemas/Kind" },
          entrySlug: { type: ["string", "null"] },
          layerId: { type: ["string", "null"] },
        },
      },
      MapLayerSummary: {
        type: "object",
        properties: {
          id: { type: "string" },
          name: { type: "string" },
          width: { type: "integer" },
          height: { type: "integer" },
          isDefault: { type: "boolean" },
          order: { type: "integer" },
        },
      },
      MapLayer: {
        allOf: [
          { $ref: "#/components/schemas/MapLayerSummary" },
          {
            type: "object",
            properties: {
              imageData: { type: "string", description: "data: URL or empty for procedural canvas" },
              createdAt: { type: "string", format: "date-time" },
            },
          },
        ],
      },
      Quest: {
        type: "object",
        properties: {
          id: { type: "string" },
          title: { type: "string" },
          meta: { type: "string" },
          priority: { type: "string", enum: ["normal", "critical"] },
          status: { type: "string", enum: ["active", "completed"] },
          isPublic: { type: "boolean" },
          createdAt: { type: "string", format: "date-time" },
        },
      },
      PartyMember: {
        type: "object",
        properties: {
          id: { type: "string" },
          name: { type: "string" },
          klass: { type: "string" },
          hpCur: { type: "integer" },
          hpMax: { type: "integer" },
          color: { type: "string" },
          order: { type: "integer" },
        },
      },
      JournalEntry: {
        type: "object",
        properties: {
          id: { type: "string" },
          who: { type: "string" },
          color: { type: "string" },
          text: { type: "string" },
          createdAt: { type: "string", format: "date-time" },
        },
      },
      Thread: {
        type: "object",
        properties: {
          id: { type: "string" },
          text: { type: "string" },
          who: { type: "string" },
          primary: { type: "boolean" },
          resolved: { type: "boolean" },
          createdAt: { type: "string", format: "date-time" },
        },
      },
      SessionBeat: {
        type: "object",
        properties: {
          id: { type: "string" },
          time: { type: "string" },
          title: { type: "string" },
          text: { type: "string" },
          flag: { type: "string", enum: ["", "rp", "key", "fight"] },
          order: { type: "integer" },
        },
      },
      User: {
        type: "object",
        properties: {
          id: { type: "string" },
          username: { type: "string" },
          role: { $ref: "#/components/schemas/Role" },
          createdAt: { type: "string", format: "date-time" },
        },
      },
      ImportPlan: {
        type: "object",
        properties: {
          source: { type: "string", enum: ["donjon", "azgaar", "fantasytown"] },
          entries: { type: "array", items: { type: "object" } },
          pins: { type: "array", items: { type: "object" } },
          layerName: { type: "string" },
          warnings: { type: "array", items: { type: "string" } },
        },
      },
      ImportResult: {
        type: "object",
        properties: {
          plan: { $ref: "#/components/schemas/ImportPlan" },
          result: {
            type: "object",
            properties: {
              entriesCreated: { type: "integer" },
              pinsCreated: { type: "integer" },
              created: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    slug: { type: "string" },
                    title: { type: "string" },
                    kind: { type: "string" },
                  },
                },
              },
            },
          },
          layerId: { type: ["string", "null"] },
        },
      },
    },
  },
  security: [{ sessionCookie: [] }],
  paths: buildPaths(),
} as const;

type AnyOpenApi = Record<string, unknown>;

function buildPaths(): AnyOpenApi {
  const ok = (schemaRef: string) => ({
    "200": {
      description: "OK",
      content: {
        "application/json": { schema: { $ref: `#/components/schemas/${schemaRef}` } },
      },
    },
  });
  const okList = (schemaRef: string) => ({
    "200": {
      description: "OK",
      content: {
        "application/json": {
          schema: { type: "array", items: { $ref: `#/components/schemas/${schemaRef}` } },
        },
      },
    },
  });
  const created = (schemaRef: string) => ({
    "201": {
      description: "Created",
      content: {
        "application/json": { schema: { $ref: `#/components/schemas/${schemaRef}` } },
      },
    },
  });
  const okOk = {
    "200": {
      description: "OK",
      content: {
        "application/json": { schema: { $ref: "#/components/schemas/Ok" } },
      },
    },
  };
  const errSchema = {
    description: "Error",
    content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
  };
  const idParam = {
    name: "id",
    in: "path",
    required: true,
    schema: { type: "string" },
  };
  const slugParam = {
    name: "slug",
    in: "path",
    required: true,
    schema: { type: "string" },
  };
  const reqBody = (schemaRef: string) => ({
    required: true,
    content: {
      "application/json": { schema: { $ref: `#/components/schemas/${schemaRef}` } },
    },
  });

  return {
    "/api/auth/setup": {
      get: {
        tags: ["auth"], summary: "Whether first-run setup is required",
        security: [],
        responses: {
          "200": {
            description: "OK",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { needsSetup: { type: "boolean" } },
                },
              },
            },
          },
        },
      },
      post: {
        tags: ["auth"], summary: "Create the initial DM and (optional) player user",
        security: [],
        requestBody: reqBody("SetupBody"),
        responses: { ...okOk, "409": errSchema, "400": errSchema },
      },
    },
    "/api/auth/login": {
      post: {
        tags: ["auth"], summary: "Sign in",
        security: [],
        requestBody: reqBody("LoginBody"),
        responses: {
          "200": {
            description: "OK",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    ok: { type: "boolean" },
                    role: { $ref: "#/components/schemas/Role" },
                  },
                },
              },
            },
          },
          "401": errSchema,
        },
      },
    },
    "/api/auth/logout": {
      post: {
        tags: ["auth"], summary: "Sign out (clear session cookie)",
        responses: okOk,
      },
    },
    "/api/auth/me": {
      get: {
        tags: ["auth"], summary: "Current session",
        security: [],
        responses: ok("Me"),
      },
    },

    "/api/world": {
      get: { tags: ["world"], summary: "Get world settings", responses: ok("World") },
      patch: {
        tags: ["world"], summary: "Update world settings (DM)",
        requestBody: reqBody("World"),
        responses: { ...ok("World"), "403": errSchema },
      },
    },

    "/api/entries": {
      get: {
        tags: ["entries"], summary: "List entries (player sees only public)",
        parameters: [
          { name: "kind", in: "query", schema: { $ref: "#/components/schemas/Kind" } },
          { name: "q", in: "query", schema: { type: "string" } },
        ],
        responses: okList("Entry"),
      },
      post: {
        tags: ["entries"], summary: "Create entry (DM)",
        requestBody: reqBody("EntryWriteBody"),
        responses: { ...created("Entry"), "400": errSchema, "403": errSchema },
      },
    },
    "/api/entries/{slug}": {
      parameters: [slugParam],
      get: {
        tags: ["entries"], summary: "Read entry + backlinks",
        responses: { ...ok("EntryDetail"), "404": errSchema },
      },
      patch: {
        tags: ["entries"], summary: "Update entry (DM)",
        requestBody: reqBody("EntryWriteBody"),
        responses: ok("Entry"),
      },
      delete: {
        tags: ["entries"], summary: "Delete entry (DM)",
        responses: okOk,
      },
    },

    "/api/stats": {
      get: { tags: ["stats"], summary: "Counts by kind", responses: ok("Stats") },
    },

    "/api/timeline": {
      get: { tags: ["timeline"], summary: "List events", responses: okList("TimelineEvent") },
      post: {
        tags: ["timeline"], summary: "Create event (DM)",
        responses: { ...created("TimelineEvent"), "400": errSchema },
      },
    },
    "/api/timeline/{id}": {
      parameters: [idParam],
      patch: { tags: ["timeline"], summary: "Update event (DM)", responses: ok("TimelineEvent") },
      delete: { tags: ["timeline"], summary: "Delete event (DM)", responses: okOk },
    },

    "/api/pins": {
      get: {
        tags: ["pins"], summary: "List map pins (filterable by layer)",
        parameters: [{ name: "layerId", in: "query", schema: { type: "string" } }],
        responses: okList("MapPin"),
      },
      post: {
        tags: ["pins"], summary: "Create pin (DM)",
        responses: { ...created("MapPin"), "400": errSchema },
      },
    },
    "/api/pins/{id}": {
      parameters: [idParam],
      patch: { tags: ["pins"], summary: "Update pin (DM)", responses: ok("MapPin") },
      delete: { tags: ["pins"], summary: "Delete pin (DM)", responses: okOk },
    },

    "/api/layers": {
      get: { tags: ["layers"], summary: "List map layers", responses: okList("MapLayerSummary") },
      post: {
        tags: ["layers"], summary: "Create layer (DM)",
        responses: { ...created("MapLayerSummary"), "413": errSchema },
      },
    },
    "/api/layers/{id}": {
      parameters: [idParam],
      get: { tags: ["layers"], summary: "Get layer with imageData", responses: ok("MapLayer") },
      patch: { tags: ["layers"], summary: "Update layer (DM)", responses: ok("MapLayer") },
      delete: { tags: ["layers"], summary: "Delete layer (DM)", responses: okOk },
    },

    "/api/quests": {
      get: { tags: ["quests"], summary: "List quests", responses: okList("Quest") },
      post: { tags: ["quests"], summary: "Create quest (DM)", responses: created("Quest") },
    },
    "/api/quests/{id}": {
      parameters: [idParam],
      patch: { tags: ["quests"], summary: "Update quest (DM)", responses: ok("Quest") },
      delete: { tags: ["quests"], summary: "Delete quest (DM)", responses: okOk },
    },

    "/api/party": {
      get: { tags: ["party"], summary: "List party members", responses: okList("PartyMember") },
      post: { tags: ["party"], summary: "Create party member (DM)", responses: created("PartyMember") },
    },
    "/api/party/{id}": {
      parameters: [idParam],
      patch: { tags: ["party"], summary: "Update member (DM)", responses: ok("PartyMember") },
      delete: { tags: ["party"], summary: "Delete member (DM)", responses: okOk },
    },

    "/api/journal": {
      get: { tags: ["journal"], summary: "List journal entries", responses: okList("JournalEntry") },
      post: { tags: ["journal"], summary: "Add journal entry", responses: created("JournalEntry") },
    },
    "/api/journal/{id}": {
      parameters: [idParam],
      delete: { tags: ["journal"], summary: "Delete journal entry", responses: okOk },
    },

    "/api/threads": {
      get: { tags: ["threads"], summary: "List unresolved threads (DM)", responses: okList("Thread") },
      post: { tags: ["threads"], summary: "Create thread (DM)", responses: created("Thread") },
    },
    "/api/threads/{id}": {
      parameters: [idParam],
      patch: { tags: ["threads"], summary: "Update thread (DM)", responses: ok("Thread") },
      delete: { tags: ["threads"], summary: "Delete thread (DM)", responses: okOk },
    },

    "/api/sessions/{slug}/beats": {
      parameters: [slugParam],
      get: { tags: ["sessions"], summary: "List beats for a session", responses: okList("SessionBeat") },
      post: { tags: ["sessions"], summary: "Add beat (DM)", responses: created("SessionBeat") },
    },
    "/api/beats/{id}": {
      parameters: [idParam],
      patch: { tags: ["sessions"], summary: "Update beat (DM)", responses: ok("SessionBeat") },
      delete: { tags: ["sessions"], summary: "Delete beat (DM)", responses: okOk },
    },

    "/api/users": {
      get: { tags: ["users"], summary: "List users (DM)", responses: okList("User") },
      post: { tags: ["users"], summary: "Create user (DM)", responses: { ...created("User"), "409": errSchema } },
    },
    "/api/users/{id}": {
      parameters: [idParam],
      patch: { tags: ["users"], summary: "Update user (DM): username, password, role", responses: ok("User") },
      delete: { tags: ["users"], summary: "Delete user (DM)", responses: okOk },
    },

    "/api/import/donjon": {
      post: {
        tags: ["import"], summary: "Parse Donjon-style input. Use ?action=apply to commit.",
        parameters: [{ name: "action", in: "query", schema: { type: "string", enum: ["preview", "apply"] } }],
        responses: ok("ImportResult"),
      },
    },
    "/api/import/azgaar": {
      post: {
        tags: ["import"],
        summary: "Parse Azgaar Fantasy Map JSON. Use ?action=apply to commit (creates entries + optional map layer + pins).",
        parameters: [{ name: "action", in: "query", schema: { type: "string", enum: ["preview", "apply"] } }],
        responses: ok("ImportResult"),
      },
    },
    "/api/import/fantasytown": {
      post: {
        tags: ["import"], summary: "Parse fantasytowngenerator.com JSON. Use ?action=apply to commit.",
        parameters: [{ name: "action", in: "query", schema: { type: "string", enum: ["preview", "apply"] } }],
        responses: ok("ImportResult"),
      },
    },

    "/api/openapi.json": {
      get: {
        tags: ["meta"], summary: "This OpenAPI document",
        security: [],
        responses: {
          "200": {
            description: "OpenAPI spec",
            content: { "application/json": { schema: { type: "object" } } },
          },
        },
      },
    },
  };
}
