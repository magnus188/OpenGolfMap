import { corsJson, corsOptions } from "@/lib/api/cors";
import {
  GRAPHIC_FORMATS,
  GRAPHIC_SCOPES,
  graphicsCapabilities,
} from "@/lib/graphics/builder";
import { DISTANCE_UNITS } from "@/lib/renderer/RenderModel";
import { THEME_COLOR_KEYS } from "@/lib/renderer/themeOverrides";
import { themes } from "@/lib/renderer/themes";

export const runtime = "nodejs";

export const OPTIONS = corsOptions;

/** Machine-readable contract for client generation and API tooling. */
export async function GET(request: Request) {
  const origin = new URL(request.url).origin;
  const styleIds = Object.keys(themes);
  const capabilities = graphicsCapabilities();

  return corsJson(
    {
      openapi: "3.1.0",
      info: {
        title: "OpenGolfMap Graphics API",
        version: "1.0.0",
        description:
          "Build golf-course SVG, PNG, render-model JSON, and reusable asset bundles from OpenStreetMap data.",
      },
      servers: [{ url: origin }],
      paths: {
        "/api/v1/health": {
          get: {
            operationId: "getHealth",
            summary: "Check service and storage readiness",
            responses: {
              "200": {
                description: "Service is ready",
                content: {
                  "application/json": {
                    schema: { $ref: "#/components/schemas/Health" },
                  },
                },
              },
              "503": { description: "Storage is unavailable" },
            },
          },
        },
        "/api/v1/courses/search": {
          get: {
            operationId: "searchCourses",
            summary: "Search selectable OpenStreetMap golf-course candidates",
            parameters: [
              {
                name: "q",
                in: "query",
                required: true,
                schema: { type: "string", minLength: 2, maxLength: 160 },
              },
            ],
            responses: {
              "200": {
                description: "Candidates; no course is imported by this call",
                content: {
                  "application/json": {
                    schema: {
                      type: "object",
                      required: ["query", "results"],
                      properties: {
                        query: { type: "string" },
                        results: {
                          type: "array",
                          items: { $ref: "#/components/schemas/CourseCandidate" },
                        },
                      },
                    },
                  },
                },
              },
              "400": { description: "Invalid query" },
              "502": { description: "Search provider failed" },
            },
          },
        },
        "/api/v1/courses": {
          get: {
            operationId: "listCourses",
            summary: "List imported courses",
            responses: {
              "200": { description: "Imported course summaries" },
            },
          },
          post: {
            operationId: "importCourse",
            summary: "Import an exact candidate or preserve legacy query import",
            requestBody: {
              required: true,
              content: {
                "application/json": {
                  schema: {
                    oneOf: [
                      {
                        type: "object",
                        required: ["candidate"],
                        properties: {
                          candidate: {
                            $ref: "#/components/schemas/CourseCandidate",
                          },
                        },
                      },
                      {
                        type: "object",
                        required: ["query"],
                        properties: { query: { type: "string" } },
                      },
                    ],
                  },
                },
              },
            },
            responses: {
              "200": { description: "Existing candidate imported or refreshed" },
              "400": { description: "Invalid selection" },
              "404": { description: "No matching course" },
              "502": { description: "OSM import failed" },
            },
          },
        },
        "/api/v1/graphics": {
          get: {
            operationId: "getGraphicsCapabilities",
            summary: "List graphics-builder capabilities and defaults",
            responses: {
              "200": {
                description: "Builder capabilities",
                content: {
                  "application/json": {
                    example: capabilities,
                  },
                },
              },
            },
          },
          post: {
            operationId: "buildGraphic",
            summary: "Build a golf-course graphic or asset bundle",
            requestBody: {
              required: true,
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/GraphicBuildRequest",
                  },
                  examples: {
                    raspberryPiPng: {
                      summary: "One PNG for a Raspberry Pi display",
                      value: capabilities.requestExample,
                    },
                    svgBundle: {
                      summary: "All reusable SVG assets",
                      value: {
                        course: "Augusta National Golf Club",
                        style: "minimal",
                        fileType: "zip",
                        assetFormat: "svg",
                        transparent: true,
                      },
                    },
                  },
                },
              },
            },
            responses: {
              "200": {
                description:
                  "Requested SVG, PNG, JSON, or ZIP. Content-Type identifies the returned representation.",
                headers: {
                  "Content-Disposition": {
                    schema: { type: "string" },
                    description: "Suggested asset filename",
                  },
                  "X-OpenGolfMap-Course-Slug": {
                    schema: { type: "string" },
                  },
                  "X-OpenGolfMap-Distance-Unit": {
                    schema: {
                      type: "string",
                      enum: [...DISTANCE_UNITS],
                    },
                  },
                },
                content: {
                  "image/svg+xml": { schema: { type: "string" } },
                  "image/png": {
                    schema: { type: "string", contentEncoding: "binary" },
                  },
                  "application/json": {
                    schema: { type: "object", additionalProperties: true },
                  },
                  "application/zip": {
                    schema: { type: "string", contentEncoding: "binary" },
                  },
                },
              },
              "400": { description: "Invalid builder options" },
              "404": { description: "Course or hole not found" },
              "422": { description: "Course has no renderable holes" },
              "502": { description: "Course search or OSM import failed" },
            },
          },
        },
      },
      components: {
        schemas: {
          GraphicBuildRequest: {
            type: "object",
            required: ["course"],
            additionalProperties: false,
            properties: {
              course: {
                type: "string",
                minLength: 2,
                maxLength: 160,
                description: "Imported slug or human-readable course name",
              },
              style: { type: "string", enum: styleIds, default: "garmin" },
              fileType: {
                type: "string",
                enum: [...GRAPHIC_FORMATS, "zip"],
                default: "svg",
              },
              assetFormat: {
                type: "string",
                enum: ["svg", "png"],
                default: "svg",
                description: "Encoding inside a ZIP bundle",
              },
              scope: {
                type: "string",
                enum: [...GRAPHIC_SCOPES],
                default: "course",
              },
              hole: { type: "integer", minimum: 1, maximum: 99 },
              holes: {
                type: "array",
                uniqueItems: true,
                items: { type: "integer", minimum: 1, maximum: 99 },
              },
              width: { type: "integer", minimum: 16, maximum: 8192 },
              tee: { type: "string" },
              distanceUnit: {
                type: "string",
                enum: [...DISTANCE_UNITS],
                default: "yards",
                description:
                  "Controls rendered distance labels and arcs. JSON retains canonical metres and both arc sets.",
              },
              colors: {
                $ref: "#/components/schemas/ThemeColorOverrides",
              },
              includeLabels: {
                type: "boolean",
                default: true,
                description:
                  "Include hole, par, yardage, and distance-marker labels in SVG, PNG, and ZIP assets",
              },
              includeRenderModel: {
                type: "boolean",
                default: true,
                description:
                  "Include render-model.json in ZIP bundles",
              },
              includeNavigation: {
                type: "boolean",
                default: true,
                description:
                  "Include navigation.json with WGS84 and local transforms in ZIP bundles",
              },
              transparent: { type: "boolean", default: false },
              autoImport: {
                type: "boolean",
                default: true,
                description:
                  "Search and import from OpenStreetMap when the course is not stored",
              },
            },
          },
          ThemeColorOverrides: {
            type: "object",
            additionalProperties: false,
            description:
              "Semantic colors applied over a preset. Values are hex colors.",
            properties: Object.fromEntries(
              THEME_COLOR_KEYS.map((key) => [
                key,
                {
                  type: "string",
                  pattern:
                    "^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$",
                },
              ])
            ),
          },
          CourseCandidate: {
            type: "object",
            additionalProperties: false,
            required: [
              "id",
              "name",
              "displayName",
              "lat",
              "lng",
              "bbox",
              "osmType",
              "osmId",
            ],
            properties: {
              id: {
                type: "string",
                pattern: "^(node|way|relation)/[0-9]+$",
              },
              name: { type: "string" },
              displayName: { type: "string" },
              lat: { type: "number", minimum: -90, maximum: 90 },
              lng: { type: "number", minimum: -180, maximum: 180 },
              bbox: {
                type: "array",
                minItems: 4,
                maxItems: 4,
                items: { type: "number" },
                description: "[south, west, north, east]",
              },
              osmType: {
                type: "string",
                enum: ["node", "way", "relation"],
              },
              osmId: { type: "integer", minimum: 1 },
              country: { type: "string" },
            },
          },
          Health: {
            type: "object",
            required: ["status", "service", "apiVersion"],
            properties: {
              status: { type: "string", enum: ["ok", "unavailable"] },
              service: { type: "string" },
              apiVersion: { type: "string" },
              importedCourses: { type: "integer", minimum: 0 },
            },
          },
        },
      },
    },
    { headers: { "Cache-Control": "public, max-age=3600" } }
  );
}
