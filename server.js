/* 냉전 브루마블 접속 서버. 추가 설치 없이 "node server.js"로 실행합니다. */
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const E = require('./public/engine.js');
const PORT = process.env.PORT || 3000, SAVE = path.join(__dirname, 'rooms.json'), PUB = path.join(__dirname, 'public');
let rooms = {}; try { rooms = JSON.parse(fs.readFileSync(SAVE, 'utf8')); } catch {}
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const id = () => crypto.randomBytes(16).toString('hex');
const now = () => Date.now();
function newCode() { let c; do c = String(1000 + crypto.randomInt(9000)); while (rooms[c]); return c; }
const send = (res, code, obj) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(obj)); };

const API = {
  create(b) {
    if (Object.keys(rooms).length >= 200) return { err: '열린 방이 너무 많습니다. 잠시 뒤 다시 시도해 주세요.' };
    const c = newCode(), r = rooms[c] = E.createRoom(c, b.teams, b.speed, now(), b.together); r.key = id(); return { code: c, key: r.key };
  },
  join(b) {
    const s = String(b.code || '').replace(/\D/g, ''), r = s.length === 5 && rooms[s.slice(0, 4)];
    if (!r) return { err: '조 코드를 다시 확인해 주세요.' };
    const token = /^[0-9a-f]{32}$/.test(b.token) ? b.token : id(), x = E.join(r, +s[4] - 1, b.nick, token);
    return x.err ? x : { ...x, room: r.code, token };
  },
  // 화면이 1초마다 부른다. 바뀐 것이 없으면 same만 돌려준다.
  state(b) {
    const r = rooms[b.room]; if (!r) return { err: 'gone' };
    if (b.token) { const f = E.find(r, b.token); if (!f) return { err: 'kicked' }; f.m.seen = now(); if (!f.m.on) E.join(r, f.t.id, f.m.nick, b.token); }
    return b.v === r.v ? { same: 1 } : E.view(r, now(), b.token);
  },
  act(b) { const r = rooms[b.room]; if (r && b.msg) E.act(r, b.token, b.msg, now()); return { ok: 1 }; },
  control(b) { const r = rooms[b.room]; if (!r || r.key !== b.key) return { err: '교사 권한이 없습니다.' }; E.control(r, b.cmd, now(), b.arg); return { ok: 1 }; }
};
http.createServer((req, res) => {
  const p = req.url.split('?')[0];
  if (req.method === 'POST' && p.startsWith('/api/')) {
    let s = ''; req.on('data', d => { s += d; if (s.length > 4000) req.destroy(); });
    req.on('end', () => { try { const n = p.slice(5); if (!Object.hasOwn(API, n)) return send(res, 404, { err: '없는 주소' }); send(res, 200, API[n](JSON.parse(s || '{}') || {})); } catch (e) { send(res, 400, { err: '잘못된 요청' }); } });
    return;
  }
  if (p === '/tv' || p === '/teacher') { res.writeHead(302, { location: '/#' + p.slice(1) }); return res.end(); }
  const f = p === '/' ? 'index.html' : path.basename(p), full = path.join(PUB, f);
  if (!TYPE[path.extname(f)] || !fs.existsSync(full)) { res.writeHead(404); return res.end(); }
  let body = fs.readFileSync(full, 'utf8'); if (f === 'index.html') body = body.replace('<!--SERVER-->', '<script>window.REMOTE=true</script>');
  res.writeHead(200, { 'content-type': TYPE[path.extname(f)] + '; charset=utf-8', 'cache-control': 'no-cache' }); res.end(body);
}).listen(PORT, () => {
  console.log('학생: http://localhost:' + PORT + '   교사: /teacher   TV: /tv');
  Object.values(os.networkInterfaces()).flat().filter(a => a.family === 'IPv4' && !a.internal).forEach(a => console.log('같은 와이파이에서: http://' + a.address + ':' + PORT));
});
let last = '';
setInterval(() => { const t = now(); for (const c in rooms) { const r = rooms[c]; E.setOnline(r, t, 9000); E.tick(r, t); if (t - r.made > 6 * 3600e3) delete rooms[c]; } }, 250);
setInterval(() => { const s = JSON.stringify(rooms); if (s !== last) { last = s; fs.writeFile(SAVE, s, () => {}); } }, 3000);
