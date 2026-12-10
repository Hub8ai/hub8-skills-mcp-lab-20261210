const assert = require('node:assert/strict');
const http = require('node:http');
const { after, before, test } = require('node:test');
const { createServer } = require('../server.js');

const skills = [
  {
    id: 'summarize',
    name: 'Text Summarizer',
    description: 'Summarizes long documents.',
    version: '1.0.0',
    tags: ['text', 'writing'],
  },
  {
    id: 'slash/id',
    name: 'Slash ID Skill',
    description: 'Tests encoded IDs.',
    version: '2.1.0',
    tags: ['test'],
  },
  {
    id: '..',
    name: 'Dot Segment Skill',
    description: 'Tests dot-segment IDs.',
    version: '1.0.0',
    tags: ['test'],
  },
  {
    id: '.',
    name: 'Single Dot Skill',
    description: 'Tests single-dot IDs.',
    version: '1.0.0',
    tags: ['test'],
  },
];

let server;
let baseUrl;

function requestRawPath(path) {
  return new Promise((resolve, reject) => {
    const request = http.request(
      { hostname: '127.0.0.1', port: server.address().port, method: 'GET', path },
      (response) => {
        let body = '';
        response.setEncoding('utf8');
        response.on('data', (chunk) => { body += chunk; });
        response.on('end', () => resolve({ status: response.statusCode, body: JSON.parse(body) }));
      },
    );
    request.on('error', reject);
    request.end();
  });
}

before(async () => {
  server = createServer(skills);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve())),
  );
});

test('GET /skills returns all metadata as JSON', async () => {
  const response = await fetch(`${baseUrl}/skills`);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /application\/json/);
  assert.deepEqual(await response.json(), skills);
});

test('GET /skills returns an empty array for an empty registry', async () => {
  const emptyServer = createServer([]);
  await new Promise((resolve) => emptyServer.listen(0, '127.0.0.1', resolve));
  try {
    const response = await fetch(`http://127.0.0.1:${emptyServer.address().port}/skills`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), []);
  } finally {
    await new Promise((resolve, reject) =>
      emptyServer.close((error) => (error ? reject(error) : resolve())),
    );
  }
});

test('GET /skills/:id returns the matching metadata', async () => {
  const response = await fetch(`${baseUrl}/skills/summarize`);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /application\/json/);
  assert.deepEqual(await response.json(), skills[0]);
});

test('GET /skills/:id decodes an encoded slash in the ID', async () => {
  const response = await fetch(`${baseUrl}/skills/${encodeURIComponent('slash/id')}`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), skills[1]);
});

test('GET /skills/:id resolves encoded dot-segment IDs', async () => {
  for (const [path, skill] of [
    ['/skills/%2E%2E', skills[2]],
    ['/skills/%2E', skills[3]],
  ]) {
    const response = await requestRawPath(path);
    assert.equal(response.status, 200);
    assert.deepEqual(response.body, skill);
  }
});


test('GET /skills/:id returns JSON 404 for an unknown ID', async () => {
  const response = await fetch(`${baseUrl}/skills/missing`);
  assert.equal(response.status, 404);
  assert.match(response.headers.get('content-type'), /application\/json/);
  assert.deepEqual(await response.json(), { error: 'Skill not found' });
});

test('GET /skills/:id/versions returns the registered versions', async () => {
  const response = await fetch(`${baseUrl}/skills/summarize/versions`);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /application\/json/);
  assert.deepEqual(await response.json(), [skills[0].version]);
});

test('GET /skills/:id/versions decodes an encoded slash in the ID', async () => {
  const response = await fetch(`${baseUrl}/skills/${encodeURIComponent('slash/id')}/versions`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), [skills[1].version]);
});

test('GET /skills/:id/versions returns JSON 404 for an unknown ID', async () => {
  const response = await fetch(`${baseUrl}/skills/missing/versions`);
  assert.equal(response.status, 404);
  assert.match(response.headers.get('content-type'), /application\/json/);
  assert.deepEqual(await response.json(), { error: 'Skill not found' });
});
