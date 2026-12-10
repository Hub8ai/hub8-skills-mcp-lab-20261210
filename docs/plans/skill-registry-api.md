# Skill Registry API Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Provide a small REST API for listing, retrieving, and searching Skill metadata.

**Architecture:** A dependency-free Node.js HTTP server exposes JSON endpoints over a small in-memory registry. Keep request handling in `server.js`; tests use Node's built-in test runner and real HTTP requests.

**Tech Stack:** Node.js 18+, built-in `node:http`, built-in `node:test`.

**Spec:** User request for the Skill Registry REST API; no separate spec document.

## Global Constraints

- Language: Node.js or Python (Node.js selected).
- API scope: list/get/search Skills metadata.
- Phase 1: minimal server, 1-2 endpoints, and a README section.
- Keep the first implementation small and dependency-free; registry data is in memory.

## Review Focus

- Empty registry: `GET /skills` returns `[]`; cover in Task 1 with an injected empty registry.
- Unknown Skill ID: `GET /skills/{id}` returns JSON `404`; cover in Task 1.
- URI-encoded ID: `GET /skills/{id}` resolves a registered ID containing reserved characters, including encoded `.` and `..` segments; cover in Task 1 using raw HTTP request targets to avoid client-side URL normalization.
- Missing or whitespace-only search query: search returns JSON `400`; cover in Task 2.
- Search matching case and metadata fields: search is case-insensitive across name, description, and tags; cover in Task 2.

---

## API Contract

Metadata fields are `id`, `name`, `description`, `version`, and `tags` (string array). List and search responses are JSON arrays of metadata objects; get returns one metadata object. The initial dataset is static and in memory.

### OpenAPI 3.1 sketch

```yaml
openapi: 3.1.0
info:
  title: Skill Registry API
  version: 1.0.0
paths:
  /skills:
    get:
      summary: List registered Skills
      responses:
        '200':
          description: Skill metadata array
          content:
            application/json:
              schema:
                type: array
                items: { $ref: '#/components/schemas/Skill' }
  /skills/{id}:
    get:
      summary: Get one Skill by ID
      parameters:
        - in: path
          name: id
          required: true
          schema: { type: string }
      responses:
        '200':
          description: Skill metadata
          content:
            application/json:
              schema: { $ref: '#/components/schemas/Skill' }
        '404': { description: Skill not found }
  /skills/search:
    get:
      summary: Search Skill metadata
      parameters:
        - in: query
          name: q
          required: true
          schema: { type: string, minLength: 1 }
      responses:
        '200':
          description: Matching Skill metadata array
          content:
            application/json:
              schema:
                type: array
                items: { $ref: '#/components/schemas/Skill' }
        '400': { description: Missing or blank query }
components:
  schemas:
    Skill:
      type: object
      required: [id, name, description, version, tags]
      properties:
        id: { type: string }
        name: { type: string }
        description: { type: string }
        version: { type: string }
        tags:
          type: array
          items: { type: string }
```

## Acceptance Criteria

- `GET /skills` returns all registered metadata as JSON with status `200`.
- `GET /skills/{id}` returns the matching metadata as JSON with status `200`, or a JSON `404` for an unknown ID.
- `GET /skills/search?q=...` matches case-insensitively against `name`, `description`, and `tags`; missing or blank `q` returns JSON `400`.
- Every returned record follows the documented metadata schema.
- The server starts with the documented command, and tests pass without third-party dependencies.

## Phase 1: Minimal list/get server

### Task 1: Add HTTP server, list/get endpoints, tests, and usage docs

**Files:**
- Create: `package.json`
- Create: `server.js`
- Create: `test/server.test.js`
- Modify: `README.md`

**Interfaces:**
- Produces: `createServer(skills = defaultSkills)` exported from `server.js`; `GET /skills` returns a JSON array and `GET /skills/:id` returns one object or a JSON `404`.
- Test command: `npm test`; run command: `npm start`.

- [x] **Step 1: Add `package.json`** with `start` (`node server.js`) and `test` (`node --test`) scripts and no runtime dependencies.
- [x] **Step 2: Write HTTP tests** in `test/server.test.js` for a non-empty list, empty list, matching ID, unknown ID (`404`), a slash ID, and encoded `.` / `..` IDs. Assert status codes, JSON content type, and response bodies.
- [x] **Step 3: Run `npm test` and verify the new endpoint tests fail** because the server implementation does not exist.
- [x] **Step 4: Add `server.js`** with a small in-memory sample registry, `createServer(skills = defaultSkills)`, JSON response helpers, list/get routing, URI-decoded path IDs without URL dot-segment normalization, and a direct-run listener on `PORT` or `3000`.
- [x] **Step 5: Run `npm test` and verify all list/get tests pass.**
- [x] **Step 6: Update `README.md`** with the API purpose, Node.js requirement, start/test commands, endpoints, and response behavior. Confirm the commands and endpoint descriptions match the implementation.

## Phase 2: Search endpoint

### Task 2: Add metadata search and tests

**Files:**
- Modify: `server.js`
- Modify: `test/server.test.js`

**Interfaces:**
- Consumes: `createServer(skills = defaultSkills)` and the metadata fields defined above.
- Produces: `GET /skills/search?q=<term>` returns matching Skill records as a JSON array; absent or whitespace-only `q` returns a JSON `400`.

- [ ] **Step 1: Add tests** for case-insensitive matches in `name`, `description`, and `tags`, no matches returning `[]`, and missing/blank `q` returning `400`.
- [ ] **Step 2: Run `npm test` and verify the search tests fail before the route is implemented.**
- [ ] **Step 3: Implement search** over `name`, `description`, and `tags`, trimming and lowercasing the query and candidate strings; route `/skills/search` before the dynamic ID route.
- [ ] **Step 4: Run `npm test` and verify all API tests pass.**


## External notes

- Parse `req.url` with WHATWG `URL` against a fixed trusted base, rather than trusting the incoming `Host` header as the origin. [Node.js URL API](https://nodejs.org/api/url.html#url_url_strings_and_url_objects)
- Match routes against `URL.pathname` and read query parameters separately via `URL.searchParams`; this avoids accidentally including a query string in route matching. [Node.js URL API](https://nodejs.org/api/url.html#class-url)
- Define a policy for encoded slashes. Splitting the encoded pathname before decoding segments avoids `%2F` silently changing segment boundaries. [WHATWG URL Standard, path state](https://url.spec.whatwg.org/#path-state)
- Account for literal and percent-encoded dot segments: WHATWG URL parsing normalizes dot segments, so parsing can change an ID containing `.` or `..` before route matching. [WHATWG URL Standard, path state](https://url.spec.whatwg.org/#path-state)
- Catch `URIError` when decoding segments with `decodeURIComponent()` and reject malformed percent escapes as a client error. [MDN: `decodeURIComponent()`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/decodeURIComponent)
