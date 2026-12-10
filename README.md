# Hub8 Skills/Plugins/MCP Lab

This repo is for live skills/plugins/MCP tests.

## Skill Registry API

A minimal, dependency-free Node.js REST API serves Skill metadata from an in-memory sample registry. Node.js 18 or newer is required.

Start the server on port `3000` (or set `PORT`):

```sh
npm start
```

Run the HTTP tests:

```sh
npm test
```

### Endpoints

- `GET /skills` returns all Skill metadata as a JSON array.
- `GET /skills/{id}` returns one Skill as JSON, or `404` with `{"error":"Skill not found"}` when the ID is unknown. Percent-encode IDs containing slashes or dot-segment IDs.
- `GET /skills/{id}/versions` returns the registered Skill version as a JSON array (currently one version per Skill), or the same JSON `404` for an unknown ID.

Each record contains `id`, `name`, `description`, `version`, and `tags`. The registry currently uses sample data in memory and resets when the process restarts. Search is included in the API plan and is not part of this initial Phase 1 server.
