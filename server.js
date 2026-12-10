const http = require('node:http');

const defaultSkills = [
  {
    id: 'summarize-text',
    name: 'Text Summarizer',
    description: 'Summarizes long-form text into concise notes.',
    version: '1.0.0',
    tags: ['text', 'summarization'],
  },
  {
    id: 'translate-text',
    name: 'Text Translator',
    description: 'Translates text between supported languages.',
    version: '1.0.0',
    tags: ['text', 'translation'],
  },
];

function sendJson(response, statusCode, body) {
  response.writeHead(statusCode, { 'content-type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(body));
}

function createServer(skills = defaultSkills) {
  return http.createServer((request, response) => {
    // Use the raw request path: URL parsing normalizes encoded `.` and `..` segments.
    const requestPath = request.url.split('?', 1)[0];

    if (request.method === 'GET' && requestPath === '/skills') {
      return sendJson(response, 200, skills);
    }


    if (
      request.method === 'GET' &&
      requestPath.startsWith('/skills/') &&
      requestPath.endsWith('/versions')
    ) {
      const encodedId = requestPath.slice('/skills/'.length, -'/versions'.length);
      if (!encodedId || encodedId.includes('/')) {
        return sendJson(response, 404, { error: 'Skill not found' });
      }

      let id;
      try {
        id = decodeURIComponent(encodedId);
      } catch {
        return sendJson(response, 400, { error: 'Invalid skill ID' });
      }

      const skill = skills.find((item) => item.id === id);
      if (!skill) {
        return sendJson(response, 404, { error: 'Skill not found' });
      }
      return sendJson(response, 200, [skill.version]);
    }

    if (request.method === 'GET' && requestPath.startsWith('/skills/')) {
      const encodedId = requestPath.slice('/skills/'.length);
      if (!encodedId || encodedId.includes('/')) {
        return sendJson(response, 404, { error: 'Skill not found' });
      }

      let id;
      try {
        id = decodeURIComponent(encodedId);
      } catch {
        return sendJson(response, 400, { error: 'Invalid skill ID' });
      }

      const skill = skills.find((item) => item.id === id);
      if (!skill) {
        return sendJson(response, 404, { error: 'Skill not found' });
      }
      return sendJson(response, 200, skill);
    }

    return sendJson(response, 404, { error: 'Not found' });
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  createServer().listen(port, () => {
    console.log(`Skill Registry API listening on port ${port}`);
  });
}

module.exports = { createServer };
