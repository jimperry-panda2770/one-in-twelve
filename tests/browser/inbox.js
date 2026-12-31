'use strict';
const http = require('node:http'), { test } = require('./site.js');

/* Turns feedback on in this test's own copy of the app, and answers it from a small server on this computer.
   A real server is closer to real life than having Playwright answer for it. */
async function withInbox(site, answer) {
  const got = [], server = http.createServer((request, response) => {
    let body = ''; request.on('data', part => { body += part; });
    request.on('end', () => {
      got.push(JSON.parse(body)); const reply = answer?.(got.length); if (reply === 'offline') { request.socket.destroy(); return; }
      response.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', Connection: 'close' }); response.end(JSON.stringify(reply ?? { ok: true }));
    });
  });
  await new Promise(done => server.listen(0, 'localhost', done)); servers.push(server); const inbox = `http://localhost:${server.address().port}`;
  site.allow(inbox); site.edit('version.js', /inbox: '[^']*'/, `inbox: '${inbox}/exec'`); site.edit('index.html', /connect-src 'self'[^;]*/, `connect-src 'self' ${inbox}`); return got;
}
const servers = [];
test.afterEach(() => { for (const s of servers.splice(0)) { s.closeAllConnections(); s.close(); } });

module.exports = { withInbox };
