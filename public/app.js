{
const E = window.Engine, $ = s => document.querySelector(s), app = $('#app'), tabs = $('#tabs');
const REMOTE = !!window.REMOTE, SEC = Math.ceil;
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const COL = [['#ff7a1a', '#17181c'], ['#7b2fbe', '#fff'], ['#17a35b', '#fff'], ['#ff5fa2', '#17181c'], ['#17b5d8', '#17181c'], ['#7a4a21', '#fff'], ['#17181c', '#fff'], ['#b9d331', '#17181c']];
const o = i => `--o:${COL[i][0]};--oi:${COL[i][1]}`, num = i => `<span class="num" style="${o(i)}">${i + 1}</span>`;
const CAMP = { cap: '자본주의', com: '공산주의', non: '비동맹' }, tag = c => `<span class="tag ${c || ''}">${CAMP[c] || '진영 미정'}</span>`;
const sg = n => (n > 0 ? '+' : '') + n, amt = n => n == null ? '' : `<b class="${n < 0 ? 'dn' : 'up'}">${sg(n)}</b>`;
const store = { get(k) { try { return JSON.parse(localStorage.getItem('cw-' + k)); } catch { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem('cw-' + k) : localStorage.setItem('cw-' + k, JSON.stringify(v)); } catch {} } };
const put = (sel, html) => { const e = typeof sel === 'string' ? $(sel) : sel; if (e && e._h !== html) { e._h = html; e.innerHTML = html; } };
const PIP = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const die = n => `<span class="die" role="img" aria-label="${n}">${PIP[n].map(p => `<u style="grid-area:${(p / 3 | 0) + 1}/${p % 3 + 1}"></u>`).join('')}</span>`;
// 굴러가는 입체 주사위. 화면에 나타날 때 한 번 구르고 결과 면에서 멈춘다
const FACE = { 1: '', 6: 'rotateY(180deg)', 3: 'rotateY(90deg)', 4: 'rotateY(-90deg)', 5: 'rotateX(90deg)', 2: 'rotateX(-90deg)' }, SHOW = { 1: [0, 0], 6: [0, 180], 3: [0, -90], 4: [0, 90], 5: [-90, 0], 2: [90, 0] };
const cube = (n, i) => `<span class="cube" role="img" aria-label="${n}"><span class="hop" style="animation-delay:${i * 90}ms"><span class="spin" style="--x:${SHOW[n][0]}deg;--y:${SHOW[n][1]}deg;animation-delay:${i * 90}ms">${[1, 2, 3, 4, 5, 6].map(f => `<span class="die" style="transform:${FACE[f]} translateZ(.95em)">${PIP[f].map(p => `<u style="grid-area:${(p / 3 | 0) + 1}/${p % 3 + 1}"></u>`).join('')}</span>`).join('')}</span></span></span>`;
const rolling = r => `<span class="cubes">${r.map(cube).join('')}</span>`;
const dice = r => `<span class="dice">${r.map(die).join('')}</span>`;

// ---------- 게임판 ----------
const xy = i => i < 9 ? [i, 0] : i < 17 ? [8, i - 8] : i < 25 ? [24 - i, 8] : [0, 32 - i];
const ICON = {
  key: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><circle cx="8" cy="8" r="5"/><path d="M12 12l9 9M17 17l3-3"/></svg>',
  start: '<svg viewBox="0 0 24 24" fill="#17181c"><path d="M3 10h11V4l8 8-8 8v-6H3z"/></svg>',
  wall: '<svg viewBox="0 0 24 24"><path fill="#17181c" d="M1 5h22v15H1z"/><path stroke="#ffcb1f" stroke-width="1.4" d="M1 10h22M1 15h22M8 5v5M16 5v5M4 10v5M12 10v5M20 10v5M8 15v5M16 15v5"/></svg>',
  conf: '<svg viewBox="0 0 24 24" fill="#0b7f6d"><circle cx="5" cy="7" r="3"/><circle cx="12" cy="5" r="3"/><circle cx="19" cy="7" r="3"/><path d="M1 13q11-6 22 0v4H1zM3 18h18v3H3z"/></svg>',
  nuke: '<svg viewBox="0 0 24 24" fill="#17181c"><path d="M12 1c4 4 4 9 3 14H9C8 10 8 5 12 1zM8 12l-4 6h4zM16 12l4 6h-4zM9 17h6l-1 5h-4z"/></svg>'
};
const GLOBE = `<svg class="globe" viewBox="0 0 700 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><clipPath id="l"><path d="M0 0h372l-44 150 60 90-72 120 50 120-46 220H0z"/></clipPath></defs><circle cx="350" cy="350" r="318" fill="#d0291f"/><g clip-path="url(#l)"><circle cx="350" cy="350" r="318" fill="#1f55b5"/></g><g fill="none" stroke="#fff" stroke-opacity=".34" stroke-width="3"><circle cx="350" cy="350" r="318"/><ellipse cx="350" cy="350" rx="210" ry="318"/><ellipse cx="350" cy="350" rx="90" ry="318"/><path d="M32 350h636M74 190h552M74 510h552"/></g><path d="M372 0l-44 150 60 90-72 120 50 120-46 220" fill="none" stroke="#ffcb1f" stroke-width="16"/></svg>`;
function boardHTML(tv) {
  return `<div class="board">${E.CELLS.map((c, i) => { const [x, y] = xy(i); return `<div class="cell" id="c${i}" style="grid-area:${y + 1}/${x + 1}"></div>`; }).join('')}<div class="mid">${GLOBE}${tv ? '<div class="tvmid"><div id="mh" class="hd"></div><div class="mids"><div id="mc"></div><div id="kc"></div><div id="mq"></div></div><ul id="ms" class="st"></ul></div>' : ''}</div><div id="toks"></div></div>`;
}
let shown = {};
function paintBoard(v, us) {
  E.CELLS.forEach((c, i) => {
    const e = $('#c' + i), w = v.own[i]; if (!e) return;
    const land = c.price; e.className = 'cell ' + (land ? c.k + (w === us ? ' mine' : '') + (v.step === 'draft' && w < 0 && c.k === v.joined.to ? ' free' : '') : c.k === 'key' ? 'key' : 'corner'); e.style.setProperty('--o', w >= 0 ? COL[w][0] : ''); e.style.setProperty('--oi', w >= 0 ? COL[w][1] : '');
    put(e, land ? `<i>${v.bld[i] ? '<span class="house"></span>' : ''}</i><b>${c.short}</b><small>${c.price}</small>${w >= 0 ? `<span class="own">${w + 1}조</span>` : ''}` : ICON[c.k] + (c.k === 'key' ? '' : `<span>${c.name}</span>`));
  });
  const box = $('#toks'); if (!box) return;
  v.teams.forEach(t => { if (!t.members.length) return; let e = $('#k' + t.id); if (!e) { e = document.createElement('div'); e.id = 'k' + t.id; e.className = 'tok' + (t.id === us ? ' us' : ''); e.style.cssText = o(t.id); e.textContent = t.id + 1; box.append(e); if (shown[t.id] == null) shown[t.id] = t.pos; place(t.id, v); } e.dataset.camp = t.camp || ''; });
}
function place(id, v) {
  const e = $('#k' + id); if (!e) return; const p = shown[id], [x, y] = xy(p), same = v.teams.filter(t => t.members.length && shown[t.id] === p).map(t => t.id), n = same.length, k = same.indexOf(id);
  const a = 2 * Math.PI * k / n, r = n > 4 ? 3.9 : n > 1 ? 2.7 : 0; e.style.left = (x + .5) * 100 / 9 + Math.cos(a) * r + '%'; e.style.top = (y + .62) * 100 / 9 + Math.sin(a) * r + '%';
}
setInterval(() => { // 말은 한 칸씩 걷는다
  if (!cur || !$('#toks') || performance.now() < hold) return; let ch = false;
  cur.teams.forEach(t => { const s = shown[t.id]; if (s == null || s === t.pos) return; const d = (t.pos - s + 32) % 32; shown[t.id] = t.moved && d <= 18 ? (s + 1) % 32 : t.pos; ch = true; });
  if (ch) cur.teams.forEach(t => place(t.id, cur));
}, 120);

// ---------- 돈과 카드 효과 ----------
let cash = null, cashTo = null, cardKey = '', logKey = '', logLen = [];
const layer = document.createElement('div'); layer.id = 'fx'; document.body.append(layer);
const CARD_MS = 1700;
function effects(old, v) {
  const t0 = performance.now(), ck = v.card ? [v.round, v.cur, v.card.name].join() : '';
  const fresh = !old || old.phase !== 'play' || v.phase !== 'play';
  if (ck && ck !== cardKey) { hold = Math.max(hold, t0 + CARD_MS); app.classList.add('flipping'); setTimeout(() => app.classList.remove('flipping'), CARD_MS); }
  cardKey = ck;
  const key = [v.round, v.cur, v.step === 'event'].join(), same = key === logKey, wait = Math.max(0, Math.min(CARD_MS, hold - t0)) + 60;
  const news = v.teams.map((t, i) => t.log.slice(same ? logLen[i] || 0 : 0).filter(l => l.amt)); logKey = key; logLen = v.teams.map(t => t.log.length);
  const mine = v.me && v.teams[v.me.team];
  if (mode === 'student' && mine) { if (cash == null || fresh) { cash = cashTo = mine.cash; } else if (mine.cash !== cashTo) { cashTo = mine.cash; setTimeout(() => count(cash, cashTo), wait); } }
  if (fresh || mode === 'teacher') return;
  news.forEach((list, i) => list.slice(-4).forEach((l, k) => setTimeout(() => { fly(i, l.amt, $('#k' + i)); if (mode === 'student' && mine && mine.id === i) coins(l.amt, $('#ca')); }, wait + k * 700)));
}
function count(a, b) { // 현금 숫자가 차르르 바뀐다
  const s = performance.now(), run = () => { if (cashTo !== b) return; const p = Math.min(1, (performance.now() - s) / 700); cash = Math.round(a + (b - a) * p); showCash(); if (p < 1) requestAnimationFrame(run); }; run();
}
const showCash = () => { const e = $('#ca'); if (e && cash != null) e.textContent = cash + '만 원'; };
const add = (cls, x, y, css, text, ms) => { const e = document.createElement('span'); e.className = cls; e.style.cssText = `left:${x}px;top:${y}px;${css}`; e.textContent = text; layer.append(e); setTimeout(() => e.remove(), ms); };
function fly(id, n, at) { // 말 위로 금액이 떠오르거나 떨어진다
  if (!at) return; const b = at.getBoundingClientRect(); if (!b.width) return; const size = Math.max(16, b.width * .8);
  add('fly ' + (n > 0 ? 'in' : 'out'), b.left + b.width / 2, b.top + b.height / 2, `font-size:${size}px`, sg(n), 1700);
}
function coins(n, at) {
  if (!at) return; const b = at.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, m = Math.min(12, 3 + Math.round(Math.abs(n) / 6));
  for (let i = 0; i < m; i++) add('coin ' + (n > 0 ? 'in' : 'out'), x + (Math.random() - .5) * b.width * .7, y, `--dx:${(Math.random() - .5) * 180}px;--dy:${120 + Math.random() * 90}px;animation-delay:${i * 45}ms`, '', 1700);
  at.classList.remove('gain', 'loss'); void at.offsetWidth; at.classList.add(n > 0 ? 'gain' : 'loss');
}
// 차례 순서: 끝난 조는 흐리게, 지금 차례인 조는 크게
function orderBar(v, us) {
  const at = v.order.indexOf(v.cur);
  return `<ol class="turns" aria-label="차례 순서">${v.order.map((i, j) => `<li class="${i === v.cur ? 'cur' : j < at ? 'past' : ''} ${i === us ? 'us' : ''}" ${i === v.cur ? 'aria-current="step"' : ''}>${num(i)}<b>${i + 1}조</b><small>${i === v.cur ? '진행 중' : i === us ? '우리 조' : j < at ? '끝남' : ''}</small></li>`).join('')}</ol>`;
}
// 진영 현황: 학생, TV, 교사 화면에 같은 모양으로 나온다
function campBox(v, us) {
  const ts = v.teams.filter(t => t.members.length || t.camp), none = ts.filter(t => !t.camp), chip = t => `<li class="${t.id === us ? 'us' : ''}">${num(t.id)}<span>${t.id + 1}조</span></li>`;
  return `<div class="camps">${['cap', 'com'].map(k => { const a = ts.filter(t => t.camp === k); return `<section class="${k}"><h3>${CAMP[k]} <span>${a.length}/${v.campMax}</span></h3><ul>${a.map(chip).join('')}</ul></section>`; }).join('')}${none.length ? `<section class="none"><h3>진영 미정</h3><ul>${none.map(chip).join('')}</ul></section>` : ''}</div>`;
}
const teamList = a => a.map(i => i + 1 + '조').join(', ');
const joinCard = (j, step) => step === 'drafted'
  ? EVT({ name: '진영이 모두 정해졌습니다', text: `${CAMP[j.to]} 진영에 들어간 조와 고른 땅입니다.`, fx: j.picks.map(p => `${p.team + 1}조 ${p.cell == null ? '땅 없이 가입' : E.CELLS[p.cell].name}`).join(', ') })
  : EVT({ name: `${CAMP[j.full]} 자리가 모두 찼습니다`, text: `진영이 없는 조는 ${CAMP[j.to]} 진영이 됩니다.`, fx: `${teamList(j.teams)}: ${step === 'draft' ? '지금' : '이제'} ${CAMP[j.to]} 땅을 하나씩 고릅니다` });
// 남은 라운드 예고
const leftN = v => v.rounds - v.round + 1, leftText = v => !v.round || leftN(v) > 5 ? '' : leftN(v) === 1 ? '마지막 라운드' : `이번 포함 ${leftN(v)}라운드 남음`;
const noticeCard = v => { const n = v.notice.n; return EVT({ name: n === 1 ? '마지막 라운드입니다' : `${n}라운드 남았습니다`, text: v.notice.cut ? `시간에 맞춰 ${v.rounds}라운드까지만 진행합니다.` : n === 1 ? '이번 라운드가 끝나면 우승 조가 정해집니다.' : `이번 라운드를 포함해 ${n}라운드가 남았고, ${v.rounds}라운드에서 끝납니다.`, fx: n === 1 ? '' : '마지막 자산에는 땅값의 80%만 들어갑니다' }); };
const flip = c => `<div class="flip"><div class="turnr"><div class="back">${ICON.key}<b class="big">황금열쇠</b></div>${EVT(c)}</div></div>`;

// ---------- 연결: 서버 방식과 체험판 방식 ----------
let hold = 0, rolled = '';
let cur = null, end = 0, mode = '', net, poll, lost = 0;
const post = (p, b) => fetch('/api/' + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }).then(r => r.json());
let me = store.get('me'), boss = store.get('boss'), tvRoom = store.get('tv');
function take(v) {
  const a = v.teams[v.cur], key = a && a.roll ? [v.round, v.cur, a.roll].join() : ''; // 주사위가 멈춘 뒤에 말이 움직인다
  if (key && key !== rolled && v.step === 'roll') hold = performance.now() + 1250; rolled = key;
  effects(cur, v); cur = v; end = performance.now() + v.left; paint(); }
function remote() {
  const who = () => mode === 'student' ? me && { room: me.room, token: me.token } : mode === 'teacher' ? boss && { room: boss.code } : tvRoom && { room: tvRoom };
  let busy = false;
  poll = async () => {
    const w = who(); if (!w || busy) return; busy = true;
    try {
      const m = mode, v = await post('state', { ...w, v: cur ? cur.v : 0 }); lost = 0; if (m !== mode) return;
      if (v.err) { cur = null; if (mode === 'student') { me = null; store.set('me', null); } else if (mode === 'teacher') { boss = null; store.set('boss', null); } else { tvRoom = null; store.set('tv', null); } route(v.err === 'gone' ? '방이 끝났거나 없습니다.' : '참여가 해제되었습니다. 다시 입장해 주세요.'); }
      else if (!v.same) take(v);
    } catch { if (++lost > 2) put('#net', '연결이 끊겼습니다. 다시 연결하는 중입니다.'); } finally { busy = false; }
    if (!lost) put('#net', '');
  };
  setInterval(poll, 1000);
  return { act: m => post('act', { ...me, msg: m }).then(poll, () => {}), ctl: (cmd, arg) => post('control', { room: boss.code, key: boss.key, cmd, arg }).then(poll, () => {}) };
}
function local() { // 체험판: 이 화면 안에서 다른 조와 조원을 컴퓨터가 맡는다
  let r; const NAMES = ['지우', '서준', '하은', '민재', '유나', '도윤', '수아', '시우', '예린', '건우', '채원', '태오', '나연', '현서', '준호', '소율', '지안', '은찬', '다인', '하준', '가온', '세아', '윤호', '아린', '재희', '로운', '해나', '주원', '선우'];
  const reset = () => {
    r = E.createRoom('4821', 6, 'quick', Date.now(), true); let k = 0; shown = {};
    [5, 5, 5, 5, 5, 4].forEach((n, i) => { for (let j = 0; j < n; j++) { const mine = !i && !j; E.join(r, i, mine ? '나' : NAMES[k++], mine ? 'me' : i + '-' + j); if (!mine) r.teams[i].members[j].bot = true; } });
    E.control(r, 'guide', Date.now(), { page: 0 });
  };
  reset(); let seen = -1;
  const tell = () => { if (r.v !== seen) { seen = r.v; take(E.view(r, Date.now(), 'me')); } };
  const bots = (now, sure) => { // 컴퓨터 조원의 행동
    if (r.phase !== 'play') return; const t = r.teams[r.cur], chance = p => sure || Math.random() < p;
    if (r.step === 'order') r.teams.forEach(x => x.members.forEach(m => { if (m.bot && chance(.2)) E.act(r, m.token, { t: 'roll' }, now); }));
    if ((r.step === 'roll' || r.step === 'pay') && t) t.members.forEach(m => { if (m.bot && chance(.45)) E.act(r, m.token, { t: 'roll' }, now); });
    if (r.step === 'draft') r.teams.forEach(x => { if (x.task && x.task.kind === 'draft') x.members.forEach(m => { const k = x.task; if (k && m.bot && k.done == null && k.votes[m.nick] == null && chance(.25)) E.act(r, m.token, { t: 'vote', v: k.opts[Math.random() * k.opts.length | 0].v }, now); }); });
    if (r.step !== 'act' || !t) return; const k = t.task;
    if (k) t.members.forEach(m => { if (m.bot && k.votes[m.nick] == null && chance(.4)) E.act(r, m.token, { t: 'vote', v: k.opts[k.kind === 'extra' || Math.random() < .85 && k.opts.length < 3 ? 0 : Math.random() * k.opts.length | 0].v }, now); });
    if (r.quiz) r.teams.forEach(x => x.members.forEach(m => { if (m.bot && chance(.16)) E.act(r, m.token, { t: 'quiz', v: Math.random() < .65 ? E.QUIZ[r.quiz.s][r.quiz.i].a : Math.random() * 4 | 0 }, now); }));
  };
  setInterval(() => { const now = Date.now(); bots(now); E.tick(r, now); tell(); }, 400);
  const skip = () => { // 우리 조 차례가 올 때까지 빠르게 넘긴다
    for (let i = 0; i < 400 && r.phase === 'play' && !(r.cur === 0 && r.step === 'roll') && !(r.step === 'draft' && r.teams[0].task && r.teams[0].task.done == null); i++) { bots(Date.now(), true); E.control(r, 'next', Date.now()); }
    r.teams.forEach(t => { t.moved = 0; });
  };
  poll = () => { seen = -1; tell(); };
  return { act: m => { E.act(r, 'me', m, Date.now()); tell(); }, ctl: (c, a) => { c === 'reset' ? reset() : c === 'skip' ? skip() : E.control(r, c, Date.now(), a); poll(); } };
}

// ---------- 화면 ----------
const EVT = (e) => `<div class="card"><b class="big">${e.name}</b>${e.year ? `${e.year}. ` : ''}${e.text}<em>${e.fx}</em></div>`;
const STEP = { order: '시작 순서 정하기', lineup: '시작 순서 발표', event: '새 시기', roll: '주사위 굴리기', pay: '한 바퀴 수입', act: '결정과 퀴즈', result: '결과 확인', draft: '진영 땅 고르기', drafted: '진영 결정' };
const doc = { frame: '' };
const frame = (k, html) => { if (doc.frame !== k) { doc.frame = k; app.innerHTML = html; app.classList.toggle('demo', !REMOTE); scrollTo(0, 0); } };

function paint() {
  if (!cur) return; const v = cur;
  if (mode === 'student') student(v); else if (mode === 'tv') tv(v); else teacher(v);
  const p = $('#pz'); if (p) p.innerHTML = v.phase === 'paused' && mode !== 'teacher' ? '<div class="pausd big">일시정지</div>' : '';
  helpBox(); clock();
}
function clock() {
  if (!cur) return; const paused = cur.phase === 'paused', ms = paused ? cur.left : Math.max(0, end - performance.now());
  document.querySelectorAll('.sec').forEach(e => { e.textContent = cur.total ? SEC(ms / 1000) : ''; });
  document.querySelectorAll('.bar span').forEach(e => { e.style.width = cur.total ? Math.min(100, ms / cur.total * 100) + '%' : 0; });
}
setInterval(clock, 200);

// ---------- 규칙 설명: TV와 학생 화면에 같은 장이 함께 나온다 ----------
const R = E.RULE, cellPic = (i, x) => { const c = E.CELLS[i]; return `<div class="gcell ${c.price ? c.k : c.k === 'key' ? 'key' : 'corner'}">${c.price ? `<i>${x === 'house' ? '<span class="house"></span>' : ''}</i><b>${c.name}</b><small>${c.price}</small>` : ICON[c.k] + (c.k === 'key' ? '' : `<b>${c.name}</b>`)}</div>`; };
const gbar = (c, n, l) => `<li><span>${l}</span><span class="gb ${c}"><i style="width:${Math.abs(n) / 120 * 100}%"></i></span><b>${sg(n)}</b></li>`;
const GUIDE = [
  ['한 조가 말 하나를 함께 움직입니다', v => `<div class="gfirst"><div>${GLOBE}</div><div><div class="gtoks">${v.teams.map(t => num(t.id)).join('')}</div><ul class="gl"><li>세계는 자본주의 진영과 공산주의 진영으로 나뉘어 있습니다.</li><li>조별로 돌아가며 세계를 돌고, 나라 땅을 사서 자산을 늘립니다.</li><li><b>${v.rounds}라운드</b>까지 하고 끝납니다. 끝날 때가 가까워지면 미리 알려 줍니다.</li><li>끝났을 때 <b>현금 + 땅값의 ${R.landValue * 100}% + 건물값</b>이 가장 큰 조가 이깁니다.</li></ul></div></div>`],
  ['우리 조 차례에는 이렇게 합니다', () => `<ol class="gs"><li><span class="dice">${[2, 5].map(die).join('')}</span><b>굴리기</b><p>담당 조원 한 명이 주사위 ${R.dice}개를 굴립니다. 담당은 차례마다 바뀝니다.</p></li><li><span class="gv"><i>산다</i><i>산다</i><i class="n">안 산다</i></span><b>투표하기</b><p>땅을 살지, 건물을 지을지 다수결로 정합니다. 동점이면 주사위를 굴린 조원의 표를 따릅니다.</p></li><li><span class="big gn">+20</span><b>결과 보기</b><p>돈의 변화를 확인하면 다음 조로 넘어갑니다.</p></li></ol><p class="gnote">시작할 때 모든 조가 주사위 ${R.dice}개를 굴려, 큰 수가 나온 조부터 차례로 돕니다. 첫 조의 시작 자금은 ${R.startCash}만 원이고, 순서가 하나 늦을 때마다 ${R.lateCash}만 원을 더 받습니다.</p>`],
  ['첫 땅이 우리 진영을 정합니다', v => `<div class="g3"><section class="cap">${tag('cap')}${cellPic(28)}<p>사면 자본주의 진영. 공산주의 땅은 살 수 없습니다.</p></section><section class="com">${tag('com')}${cellPic(30)}<p>사면 공산주의 진영. 자본주의 땅은 살 수 없습니다.</p></section><section class="non">${tag('non')}${cellPic(29)}<p>어느 진영이든 살 수 있습니다. 한 바퀴마다 ${R.neutralPay}만 원을 줍니다.</p></section></div><p class="gnote">한 진영에는 최대 ${v.campMax}개 조까지 들어갈 수 있습니다. 한쪽이 모두 차면, 진영이 없는 조는 그 자리에서 바로 다른 진영의 땅을 하나 골라 삽니다.</p>`],
  ['한 바퀴 돌 때마다 수입이 다릅니다', () => `<div class="g2"><section><h3>${tag('cap')} 땅의 수 × 주사위 운</h3><ul class="gbars">${[1, 2, 3, 4, 5, 6].map(d => gbar('cap', R.capitalPay[d] * 3, '주사위 ' + d)).join('')}</ul><p>출발 칸을 지날 때 직접 주사위를 굴립니다. 많이 벌 수도, 잃을 수도 있습니다.</p></section><section><h3>${tag('com')} 언제나 정해진 금액</h3><ul class="gbars">${gbar('com', R.comBase + R.comPer * 3, '항상')}</ul><p>안정적이지만 크게 벌지는 못합니다.</p><p>기본 ${R.comBase}에 땅 하나마다 ${R.comPer}만 원을 더합니다.</p></section></div><p class="gnote">땅 3개를 가졌을 때의 예입니다 (단위: 만 원). 건물은 땅 1개로 칩니다.</p>`],
  ['도착한 칸에 따라 일이 생깁니다', () => `<ul class="gc"><li>${cellPic(28)}<p><b>다른 조의 땅</b>땅값의 절반을 통행료로 냅니다. 같은 진영이면 다시 절반입니다.</p></li><li>${cellPic(21, 'house')}<p><b>우리 땅</b>${R.buildCost}만 원에 건물을 짓습니다. 정할 일이 없는 차례에도 지을 수 있습니다.</p></li><li>${cellPic(3)}<p><b>황금열쇠</b>냉전 사건 카드를 뽑고 퀴즈를 풉니다.</p></li><li>${cellPic(8)}<p><b>베를린 장벽</b>다음 차례를 쉽니다.</p></li><li>${cellPic(24)}<p><b>핵 위기</b>군비로 ${R.nuke}만 원을 냅니다.</p></li><li>${cellPic(16)}<p><b>비동맹 회의</b>원하는 비동맹국으로 이동합니다.</p></li></ul>`],
  ['퀴즈는 조원이 각자 풉니다', v => `<div class="gq"><div class="gans"><i>정답</i><i>정답</i><i>정답</i><i class="n">오답</i></div><p class="big">4명 중 3명 정답이면 +${R.quizBonus * 3 / 4}</p></div><ul class="gl"><li>차례인 조는 맞힌 비율만큼 최대 ${R.quizBonus}만 원을 받습니다.</li>${v.together ? `<li><b>기다리는 조도 함께 풉니다.</b> 최대 ${R.guestBonus}만 원을 받습니다.</li>` : ''}<li>돈이 떨어지면 구제금을 한 번 받아 ${R.rescue}만 원으로 다시 시작합니다.</li><li>연결이 끊기면 같은 코드와 닉네임으로 다시 들어오면 됩니다.</li></ul>`]
];
const page = (v, p) => `<h1>${GUIDE[p][0]}</h1><div class="gbody">${GUIDE[p][1](v)}</div>`;
const dots = p => `<span class="dots" aria-label="${p + 1}/${GUIDE.length}">${GUIDE.map((_, i) => `<i class="${i === p ? 'on' : ''}"></i>`).join('')}</span>`;
const guideCtl = v => `<button data-ctl="guide" data-page="${v.page - 1}" ${v.page ? '' : 'disabled'}>이전</button>${dots(v.page)}${v.page < GUIDE.length - 1 ? `<button class="go" data-ctl="guide" data-page="${v.page + 1}">다음</button>` : '<button class="go" data-ctl="start">게임 시작</button>'}`;
function guide(v) {
  frame('guide', `<div class="guide"><p id="net" class="err"></p><div id="gp"></div><div class="gfoot"><div id="gc"></div><div id="gf" class="gf"></div></div><div id="pz"></div></div>`);
  put('#gp', page(v, v.page)); put('#gc', mode === 'tv' ? codeStrip(v) : ''); put('#gf', REMOTE ? dots(v.page) + '<span class="note">선생님이 화면을 넘깁니다</span>' : guideCtl(v));
}
let help = -1, wasCur = -1;
function helpBox() {
  let e = $('#help'); if (help < 0 || !cur) { if (e) e.remove(); return; }
  if (!e) { e = document.createElement('div'); e.id = 'help'; app.append(e); }
  put(e, `<div class="guide">${page(cur, help)}<div class="gf"><button data-help="${help - 1}" ${help ? '' : 'disabled'}>이전</button>${dots(help)}${help < GUIDE.length - 1 ? `<button data-help="${help + 1}">다음</button>` : ''}<button class="go" data-help="-1">닫기</button></div></div>`);
}

const PAY = R.capitalPay;
function income(v, t) {
  const n = t.units, hit = t.pay && t.pay.die, non = t.neutral ? ` 비동맹국 수입 ${t.neutral * R.neutralPay}만 원은 따로 받습니다.` : '';
  if (t.camp === 'cap') return `<div class="pay">${[1, 2, 3, 4, 5, 6].map(d => `<div class="${hit === d ? 'hit' : ''}"><small>${d}</small>${sg(PAY[d] * n)}</div>`).join('')}</div><p class="note">땅과 건물 ${n}개. 한 바퀴를 돌면 주사위 눈에 따라 받습니다.${non}</p>`;
  if (t.camp === 'com') { const b = v.late ? R.comBaseLate : R.comBase; return `<p><b class="big" style="font-size:28px">+${b + n * R.comPer}</b> 고정</p><p class="note">기본 ${b} + 땅과 건물 ${n}개 × ${R.comPer}. 주사위와 상관없이 받습니다.${non}</p>`; }
  return `<p class="note">첫 자본주의 또는 공산주의 땅을 사면 진영과 수입 방식이 정해집니다.${non}</p>`;
}
// 몇 번 뒤가 우리 차례인지
function wait(v, id) {
  const i = v.order.indexOf(v.cur), j = v.order.indexOf(id), n = v.order.length;
  return (j - i + n) % n;
}
const waitText = (v, id) => v.step === 'event' ? '곧 라운드가 시작됩니다.' : v.round >= v.rounds && v.order.indexOf(id) <= v.order.indexOf(v.cur) ? '우리 조 차례는 모두 끝났습니다.' : wait(v, id) === 1 ? '다음이 우리 조 차례입니다. 준비하세요.' : `우리 조 차례까지 ${wait(v, id)}번 남았습니다.`;
function student(v) {
  const me = v.me; if (!me) return; const pick = v.step === 'draft' && v.joined.teams.includes(me.team); if (v.cur === me.team && wasCur !== v.cur || pick) help = -1; wasCur = v.cur; // 우리 차례가 되면 규칙 창을 닫는다
  const t = v.teams[me.team], k = t.task, a = v.teams[v.cur], camping = v.step === 'draft' || v.step === 'drafted', mine = v.cur === t.id && !camping;
  if (v.phase === 'lobby') {
    frame('slob', `<div class="login"><div><h1>${t.id + 1}조<br>입장 완료</h1></div><div class="box"><p id="net" class="err"></p><h2>조원이 모두 모이면 규칙을 함께 봅니다</h2><ul id="mt" class="mates"></ul></div></div>`);
    put('#mt', mates(t)); return;
  }
  if (v.phase === 'guide') return guide(v);
  if (v.phase === 'over') { frame('send', endHTML()); endPaint(v, t); return; }
  frame('stu', `<div class="stu"><header class="top" id="tp"></header><div id="od"></div><div class="brd">${boardHTML()}</div><div style="display:grid;gap:12px"><section class="panel" id="pn"><p id="net" class="err"></p><div id="who"></div><div class="clock"><span id="sp"></span><span class="bar"><span></span></span><span class="sec"></span></div><p id="rl"></p><div id="kc"></div><div id="ac" style="display:grid;gap:12px"></div><p id="vt" class="note"></p><ul id="mt" class="mates"></ul></section><div id="cp"></div><section class="panel" id="in"></section></div><div id="pz"></div></div>`);
  $('#pn').className = 'panel' + (mine || pick ? ' turn' : '');
  put('#tp', `${num(t.id)}<span class="big">${t.id + 1}조</span>${tag(t.camp)}${t.free ? `<span class="tag" style="--c:#17181c">통행료 면제 ${t.free}회</span>` : ''}<span class="big cash" id="ca"></span><button data-help="0">규칙</button>`);
  showCash();
  put('#who', v.cur < 0 ? '' : camping ? `<p class="big whose">${pick ? '우리 조가 고를 차례' : '진영 결정'}</p>` : mine ? '<p class="big whose">우리 조 차례</p>' : `<p class="big whose">${num(a.id)} ${a.id + 1}조 차례</p><p>${waitText(v, t.id)}</p>${REMOTE ? '' : '<button data-ctl="skip">우리 조 차례로 건너뛰기</button>'}`);
  put('#sp', now(v)); put('#rl', leftText(v) ? `<span class="tag" style="--c:#17181c">${leftText(v)}</span>` : ''); put('#mt', mates(t, mine && (v.step === 'roll' || v.step === 'pay' && v.lap.camp === 'cap' && v.lap.n) || v.step === 'order' && !t.first ? t.roller : ''));
  let h = '', vt = '';
  if (v.step === 'order') h = t.first ? `${rolling(t.first)}<h2 class="after">합 ${total(t.first)}</h2><p>다른 조가 굴리기를 기다립니다. 합이 큰 조부터 시작합니다.</p>` : t.roller === me.nick ? '<h2>우리 조의 시작 순서를 정합니다</h2><button class="roll go" data-act="roll">주사위 굴리기</button><p>합이 큰 조부터 시작합니다.</p>' : `<h2>${esc(t.roller || '조원')}의 차례입니다</h2><p>주사위를 굴려 시작 순서를 정합니다. 합이 큰 조부터 시작합니다.</p>`;
  else if (v.step === 'lineup') h = `<h2>우리 조는 ${v.order.indexOf(t.id) + 1}번째로 시작합니다</h2><p>시작 자금은 <b>${t.cash}만 원</b>입니다.</p>${lineupHTML(v)}`;
  else if (camping) {
    if (pick && k && k.done == null) { h = `<h2>${k.title}</h2><p>땅값을 내고 바로 삽니다. 먼저 정한 조가 가져갑니다.</p>${voteBtns(k, me)}`; vt = tally(k); }
    else if (v.step === 'draft') h = draftList(v);
    h += changes(t);
  }
  else if (v.step === 'event') h = (v.notice ? noticeCard(v) : '') + (v.event ? EVT(v.event) : '') + `<p>${v.order[0] === t.id ? '우리 조부터 시작합니다.' : `${v.order[0] + 1}조부터 시작합니다.`}</p>` + changes(t);
  else {
    const place = E.CELLS[a.pos];
    if (v.step === 'roll') h = a.roll ? `${rolling(a.roll)}<h2 class="after">${moveText(v, a)}</h2>` : mine ? (t.roller === me.nick ? '<h2>내가 굴릴 차례입니다</h2><button class="roll go" data-act="roll">주사위 굴리기</button>' : `<h2>${esc(t.roller || '조원')}의 차례입니다</h2><p>주사위를 굴리면 말이 움직입니다.</p>`) : '<p>주사위를 굴리는 중입니다.</p>';
    else if (v.step === 'pay') h = payHTML(v, a, mine && a.roller === me.nick);
    else {
      if (v.quiz && (mine || v.together)) { h += (mine || v.step !== 'act' ? '' : `<p><b>함께 풀기:</b> 맞힌 비율만큼 최대 +${R.guestBonus}</p>`) + quizHTML(v.quiz, me.ans, v.step === 'result'); if (v.step === 'act') vt = `반 전체 ${v.quiz.of}명 중 ${v.quiz.got}명이 답했습니다.`; }
      if (mine && k && v.step === 'act') {
        h += `<h2>${k.title}</h2>${k.kind === 'buy' && !t.camp && place.k !== 'non' ? `<p>이 땅을 사면 <b>${CAMP[place.k]} 진영</b>이 되고, 상대 진영 땅은 살 수 없습니다.</p>` : ''}${voteBtns(k, me)}`; vt = tally(k);
      }
      if (!mine && v.step === 'act' && a.task) h += `<p>${place.name}에 도착해 투표하고 있습니다.</p>`;
      if (v.step === 'result') h = (mine ? `<h2>${a.resting ? '이번 차례는 쉽니다' : place.name}</h2>${logs(a)}` : `<h2>${a.id + 1}조, ${place.name}</h2>${logs(a)}${changes(t)}`) + (v.quiz ? h : '');
    }
  }
  put('#kc', v.card ? flip({ ...v.card, fx: mine ? v.card.fx : other(v.card.fx, a) }) : v.joined && !(pick && k && k.done == null) ? joinCard(v.joined, v.step) : '');
  put('#ac', h); put('#vt', vt);
  const own = v.own.map((w, i) => w === t.id ? `<span class="tag ${E.CELLS[i].k}">${E.CELLS[i].name}${v.bld[i] ? ' + 건물' : ''}</span>` : '').join('');
  put('#od', v.step === 'order' ? '' : orderBar(v, t.id)); put('#cp', campBox(v, t.id));
  put('#in', `<h2>한 바퀴 수입</h2>${income(v, t)}<h2>우리 땅</h2><div class="lands">${own || '<span class="note">아직 없습니다.</span>'}</div>`);
  paintBoard(v, t.id);
}
const voteBtns = (k, me) => `<div class="opts ${k.opts.length < 3 || k.kind === 'draft' ? 'two' : ''}">${k.opts.map(x => `<button data-act="vote" data-v="${x.v}" class="${me.vote === x.v ? 'on' : ''}">${x.k ? `<span>${x.label}</span>${tag(x.k)}` : x.label}</button>`).join('')}</div>`;
const tally = k => { const b = Object.entries(k.votes); return b.length ? '투표: ' + b.map(([n, x]) => `${esc(n)} ${k.opts.find(y => y.v === x).label.replace(/ \(.*/, '')}`).join(', ') : '아직 투표한 사람이 없습니다.'; };
const draftList = v => `<ul class="log">${v.joined.teams.map(i => { const p = v.joined.picks.find(x => x.team === i); return `<li><span>${num(i)} ${i + 1}조</span><b>${p ? p.cell == null ? '가입 완료' : E.CELLS[p.cell].name : '고르는 중'}</b></li>`; }).join('')}</ul>`;
const total = a => a.reduce((x, y) => x + y, 0), now = v => (v.round ? `${v.round}/${v.rounds} ` : '') + STEP[v.step];
const lineupHTML = v => `<ol class="line">${v.order.map((i, k) => { const t = v.teams[i]; return `<li><b>${k + 1}</b>${num(i)}<span>${t.first ? `합 ${total(t.first)}${t.tie.length ? `, 동점 추가 ${t.tie.join(', ')}` : ''}` : ''}</span><b>${t.cash}만 원</b></li>`; }).join('')}</ol>`;
const other = (fx, a) => fx.replace('우리 조', (a.id + 1) + '조');
const changes = t => t.log.length ? `<div class="chg"><b>우리 조의 변화</b>${logs(t)}</div>` : '';
const moveText = (v, a) => `${a.moved}칸 이동, ${v.lap ? '출발 칸을 지나며 수입을 받습니다' : E.CELLS[a.pos].name}`;
const payTable = (n, hit) => `<div class="pay">${[1, 2, 3, 4, 5, 6].map(d => `<div class="${hit === d ? 'hit later' : ''}"><small>${d}</small>${sg(PAY[d] * n)}</div>`).join('')}</div>`;
function payHTML(v, a, me) { // 한 바퀴를 돌아 수입을 받는 화면
  const l = v.lap; if (l.camp === 'cap' && !l.n) return '<h2>한 바퀴를 돌았습니다</h2><p>아직 우리 진영의 땅이 없어 수입이 없습니다. 자본주의 진영은 땅이 있어야 돈을 벌 수 있습니다.</p>';
  const non = l.m ? `<p class="note">비동맹국 ${l.m}곳에서 ${l.m * R.neutralPay}만 원을 더 받습니다.</p>` : '';
  if (l.camp === 'com') return `<h2>한 바퀴를 돌았습니다</h2><p class="big sum up">+${l.base + l.n * R.comPer}만 원</p><p>공산주의 진영은 주사위 없이 정해진 금액을 받습니다. 기본 ${l.base} + 땅과 건물 ${l.n}개 × ${R.comPer}</p>${non}`;
  const n = l.die ? PAY[l.die] * l.n : 0;
  return `<h2>한 바퀴를 돌았습니다</h2><p>자본주의 진영은 수입 주사위를 굴립니다. 땅과 건물 ${l.n}개</p>${payTable(l.n, l.die)}` + (l.die ? `${rolling([l.die])}<p class="big sum after ${n < 0 ? 'dn' : n ? 'up' : ''}">${sg(n)}만 원</p>${non}` : me ? '<button class="roll go" data-act="roll">수입 주사위 굴리기</button>' : `<p><b>${esc(a.roller || '조원')}</b> 학생이 굴립니다.</p>`);
}
const logs = t => t.log.length ? `<ul class="log">${t.log.map(l => `<li><span>${l.text}</span>${amt(l.amt)}</li>`).join('')}</ul>` : '<p>이번 차례에는 돈의 변화가 없습니다.</p>';
const mates = (t, rol) => t.members.map(m => `<li class="${m.on ? '' : 'off'} ${rol && rol === m.nick ? 'rol' : ''}">${esc(m.nick)}${m.on ? '' : ' (연결 끊김)'}</li>`).join('');
const quizHTML = (q, mine, open) => `<h2>${q.q}</h2><div class="opts">${q.o.map((x, i) => `<button data-act="quiz" data-v="${i}" ${mine != null || open ? 'disabled' : ''} class="${open && i === q.a ? 'good' : open && i === mine ? 'bad' : mine === i ? 'on' : ''}">${x}<span>${open && i === q.a ? '정답' : mine === i ? '내 답' : ''}</span></button>`).join('')}</div>${open ? `<p>${q.why} <span class="note">교과서 ${q.p}쪽</span></p>` : ''}`;

// TV
const ranked = v => v.teams.filter(t => t.members.length || t.camp).slice().sort((a, b) => b.asset - a.asset);
const rankHTML = v => { const r = ranked(v), m = Math.max(1, ...r.map(t => t.asset)); return `<ul>${r.map(t => `<li>${num(t.id)}${tag(t.camp)}<span class="m ${t.camp || ''}" style="width:${Math.max(3, t.asset / m * 100)}%"></span><b>${t.asset}</b></li>`).join('')}</ul>`; };
const chartBox = '<section class="chart"><h3>한 바퀴 수입: 점 하나가 한 조의 수입</h3><div class="key2"><span class="cap">자본주의</span><span class="com">공산주의</span></div><svg id="ch" role="img" aria-label="라운드별 진영 수입"></svg></section>';
function chart(v) {
  const s = $('#ch'); if (!s) return; const W = s.clientWidth, H = s.clientHeight; if (!W || !H) return; const a = v.hist, hi = Math.max(80, ...a.map(p => p.amt)), lo = Math.min(-20, ...a.map(p => p.amt));
  const X = r => 40 + (r - .5) / v.rounds * (W - 50), Y = n => 10 + (hi - n) / (hi - lo) * (H - 38), fs = Math.max(13, W / 38);
  let h = [lo, 0, hi].map(n => `<line x1="40" x2="${W}" y1="${Y(n)}" y2="${Y(n)}" stroke="#17181c" stroke-opacity="${n ? .15 : .7}"/><text x="34" y="${Y(n) + 5}" text-anchor="end" font-size="${fs}">${n}</text>`).join('');
  [...new Set([1, Math.round(v.rounds / 2), v.rounds])].forEach(r => { h += `<text x="${X(r)}" y="${H - 4}" text-anchor="middle" font-size="${fs}">${r}</text>`; });
  if (!a.length) h += `<text x="${W / 2 + 20}" y="${Y(0) - 14}" text-anchor="middle" font-size="${fs + 1}">출발 칸을 지나면 점이 찍힙니다</text>`;
  a.forEach(p => { const d = p.camp === 'cap' ? -4 : 4; h += `<circle cx="${X(p.round) + d}" cy="${Y(p.amt)}" r="${Math.max(5, W / 85)}" fill="${p.camp === 'cap' ? '#1f55b5' : '#d0291f'}" fill-opacity=".78" stroke="#fff"/>`; });
  put(s, h);
}
function tv(v) {
  if (v.phase === 'lobby') {
    frame('tlob', `<div class="lob"><h1>냉전 브루마블</h1><p>우리 조 코드와 닉네임을 입력해 입장하세요.${REMOTE ? ` 접속 주소: <b>${esc(location.host)}</b>` : ''}</p><p id="net" class="err"></p><ul id="cd" class="codes"></ul></div>`);
    put('#cd', codes(v)); return;
  }
  if (v.phase === 'guide') return guide(v);
  if (v.phase === 'over') { frame('tend', endHTML()); endPaint(v); return; }
  frame('tv', `<div class="tv"><div class="bwrap">${boardHTML(true)}</div><div class="side"><p id="net" class="err"></p><section class="rank"><h3>조별 자산 (현금 + 땅값 ${R.landValue * 100}% + 건물)</h3><div id="rk"></div></section><div id="cp"></div>${chartBox}<div id="cs"></div></div><div id="pz"></div></div>`);
  put('#mh', `<div class="plate"><span class="big">${v.round ? v.stage : '시작 순서'}</span><p>${v.round ? `${v.round}/${v.rounds}라운드 · ${leftText(v) || STEP[v.step]}` : '합이 큰 조부터 시작합니다'}</p></div><span class="big sec"></span>`);
  const t = v.teams[v.cur]; let h = '', kc = '', mq = '';
  if (v.step === 'order') h = `<ul class="first">${v.order.map(i => `<li id="fo${i}"></li>`).join('')}</ul>`;
  else if (v.step === 'lineup') h = `<div class="now">${lineupHTML(v)}</div>`;
  else if (v.step === 'event') h = (v.notice ? noticeCard(v) : '') + (v.event ? EVT(v.event) : '');
  else if (v.step === 'draft' || v.step === 'drafted') { kc = joinCard(v.joined, v.step); if (v.step === 'draft') mq = `<div class="now">${draftList(v)}</div>`; }
  else if (t) {
    const c = E.CELLS[t.pos], k = t.task;
    h = `<div class="now"><p class="big">${num(t.id)} ${t.id + 1}조 차례</p>`;
    if (v.step === 'roll') h += t.roll ? `${rolling(t.roll)}<p class="after"><b>${moveText(v, t)}</b></p>` : `<p><b>${esc(t.roller || '조원')}</b>이(가) 주사위를 굴립니다</p>`.replace('이(가)', ' 학생이');
    else if (v.step === 'pay') h += payHTML(v, t);
    else if (v.step === 'act' && k) h += `<p><b>${k.title}</b></p><p>${Object.keys(k.votes).length}명 투표함</p>`;
    else if (v.step === 'result') h += logs(t);
    h += '</div>';
    if (v.card && !(v.quiz && v.step === 'result')) kc = flip({ ...v.card, fx: other(v.card.fx, t) });
    if (v.joined) kc = joinCard(v.joined, v.step);
    if (v.quiz) mq = `<div class="now"><p><b>${v.quiz.q}</b></p><div class="tq">${v.quiz.o.map((x, i) => `<span class="${i === v.quiz.a ? 'good' : ''}">${x}</span>`).join('')}</div><p>${v.step === 'act' ? `${v.quiz.of}명 중 ${v.quiz.got}명 답함` : v.quiz.why}</p></div>`;
  }
  put('#mc', h); put('#kc', kc); put('#mq', mq);
  if (v.step === 'order') v.order.forEach(i => { const x = v.teams[i]; put('#fo' + i, num(i) + (x.first ? `${rolling(x.first)}<b class="big after">${total(x.first)}</b>` : `<span>${esc(x.roller || '조원')} 학생이 굴립니다</span>`)); });
  put('#ms', v.step === 'order' ? '' : v.order.map(i => { const at = v.order.indexOf(v.cur), j = v.order.indexOf(i); return `<li class="${i === v.cur ? 'cur' : j < at ? 'past' : ''}">${num(i)}</li>`; }).join(''));
  put('#cp', campBox(v)); put('#cs', codeStrip(v)); put('#rk', rankHTML(v)); chart(v); paintBoard(v, v.cur);
}
const codeStrip = v => `<section class="strip"><h3>입장 코드${REMOTE ? ` <span>${esc(location.host)}</span>` : ''}</h3><ul>${v.teams.map(t => `<li>${num(t.id)}<b>${t.code}</b></li>`).join('')}</ul></section>`;
const codes = v => v.teams.map(t => `<li><div class="c">${num(t.id)}<span class="big">${t.code}</span></div><p>${t.members.map(m => esc(m.nick)).join(', ') || '기다리는 중'}</p></li>`).join('');
const endHTML = () => `<div class="end"><header><h1 id="wn"></h1><p id="wd"></p></header><section class="rank"><h2>최종 자산</h2><div id="rk"></div></section>${chartBox}<section class="rank" id="av"></section><section class="rank"><h2>함께 생각하기</h2><ol>${E.DISCUSS.map(d => `<li>${d}</li>`).join('')}</ol></section></div>`;
function endPaint(v, mine) {
  const r = ranked(v), top = r.filter(t => t.asset === r[0].asset);
  put('#wn', `1991년 소련 해체, ${top.map(t => t.id + 1 + '조').join('·')} 우승`);
  put('#wd', mine ? `우리 ${mine.id + 1}조는 자산 ${mine.asset}으로 ${r.filter(t => t.asset > mine.asset).length + 1}위입니다. 퀴즈는 ${mine.quizLog[1]}번 답해 ${mine.quizLog[0]}번 맞혔습니다.` : '소련이 여러 나라로 나뉘며 냉전 체제가 막을 내렸습니다.');
  put('#rk', rankHTML(v));
  put('#av', '<h2>진영별 한 바퀴 수입</h2>' + ['cap', 'com'].map(c => { const a = v.hist.filter(h => h.camp === c).map(h => h.amt); return `<p style="padding:.4em 0">${tag(c)} ${a.length ? `평균 <b>${Math.round(a.reduce((x, y) => x + y, 0) / a.length)}</b>, 가장 적을 때 <b>${Math.min(...a)}</b>, 가장 많을 때 <b>${Math.max(...a)}</b>` : '기록 없음'}</p>`; }).join('') + '<p class="note">이 게임은 실제 경제를 단순하게 만든 모형입니다.</p>');
  chart(v);
}
// 교사
let sure = 0;
const TALK = ['조마다 자기 번호와 색을 확인하게 해 주세요.', '차례가 짧으니 도착하면 바로 투표하도록 안내해 주세요.', '첫 땅을 사기 전에 조원끼리 진영을 상의하게 해 주세요.', '두 수입 방식 중 어느 쪽이 나을지 예상해 보게 해 주세요.', '통행료와 건물 칸을 짚어 주세요. 나머지는 하면서 익힐 수 있습니다.', '질문을 받은 뒤 게임을 시작하세요.'];
function teacher(v) {
  frame('tea', `<div class="tea"><h1>교사 조종</h1><p id="net" class="err" style="min-height:0"></p><div class="box"><div class="clock"><span id="sp"></span><span class="bar"><span></span></span><span class="sec"></span></div><p id="gt"></p><div id="ct" class="ctl"></div>${REMOTE ? `<p>TV에서 <b>${esc(location.host)}/tv</b>를 열고 방 번호 <b class="big" style="font-size:28px">${v.code}</b>번을 입력하세요.</p>` : '<p class="note">체험판에서는 위 탭의 학생·TV 화면이 함께 움직입니다. 실제 수업에서는 이 화면을 선생님 휴대폰에 따로 띄웁니다.</p>'}</div><div id="cp"></div><ul id="tm" class="tm"></ul></div>`);
  put('#sp', v.phase === 'lobby' ? '입장 대기 중' : v.phase === 'guide' ? `규칙 설명 ${v.page + 1}/${GUIDE.length}` : v.phase === 'over' ? '게임 종료' : `${now(v)}${v.phase === 'paused' ? ' (일시정지)' : ''}`);
  const b = (c, l, k) => `<button data-ctl="${c}" class="${k || ''}">${l}</button>`;
  put('#ct', v.phase === 'lobby' ? `<button class="go" data-ctl="guide" data-page="0">규칙 설명 시작</button>` + b('start', '설명 없이 바로 시작') + b('leave', '방 닫기') : v.phase === 'guide' ? guideCtl(v) : v.phase === 'over' ? (REMOTE ? b('leave', '새 방 만들기', 'go') : b('reset', '처음부터 다시', 'go')) : (v.phase === 'paused' ? b('resume', '계속하기', 'go') : b('pause', '일시정지', 'go') + b('next', '다음 단계로')) + b('end', sure ? '한 번 더 누르면 종료' : '게임 종료', 'danger'));
  $('#ct').className = v.phase === 'guide' ? 'gf' : 'ctl';
  put('#gt', v.phase === 'guide' ? `<b>${GUIDE[v.page][0]}</b><br>${TALK[v.page]}` : v.round && v.phase !== 'over' ? `남은 게임 시간 약 <b>${Math.max(0, Math.ceil(v.game / 60000))}분</b>, 지금 <b>${v.step === 'draft' || v.step === 'drafted' ? '진영 땅 고르기' : v.cur < 0 ? '라운드 안내' : v.cur + 1 + '조 차례'}</b>${leftText(v) ? `, <b>${leftText(v)}</b>` : ''}` : '');
  put('#cp', v.round || v.phase === 'over' ? campBox(v) : '');
  put('#tm', v.teams.map(t => `<li class="t"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px">${num(t.id)}<b>${t.code}</b>${v.round ? `${tag(t.camp)}<b style="margin-left:auto">${t.asset}</b>` : ''}</div><ul class="mates">${t.members.map(m => `<li class="${m.on ? '' : 'off'}">${esc(m.nick)}${REMOTE ? `<button data-ctl="kick" data-team="${t.id}" data-nick="${esc(m.nick)}">내보내기</button>` : ''}</li>`).join('') || '<span class="note">아직 없음</span>'}</ul></li>`).join(''));
}
// 입장 화면
function forms(msg) {
  const M = esc(msg || '');
  if (mode === 'student') { frame('login', `<div class="login"><div><h1>냉전<br>브루마블</h1><p style="margin-top:14px;font-size:18px">두 진영으로 나뉜 세계에서 조원과 함께 말 하나를 움직입니다.</p></div><form id="f"><label for="code">조 코드 (5자리)<input id="code" inputmode="numeric" maxlength="5" autocomplete="off" required></label><label for="nick">닉네임 (8자까지)<input id="nick" maxlength="8" autocomplete="off" required></label><p class="err" id="er"></p><button class="go">입장하기</button><p class="note">연결이 끊기면 같은 코드와 닉네임으로 다시 들어오세요.</p></form></div>`); }
  else if (mode === 'teacher') frame('mk', `<div class="login"><div><h1>교사<br>방 만들기</h1></div><form id="f"><label for="teams">조 수<select id="teams">${[2, 3, 4, 5, 6, 7, 8].map(n => `<option ${n === 6 ? 'selected' : ''} value="${n}">${n}조</option>`).join('')}</select></label><label for="speed">기다리는 조의 퀴즈<select id="together"><option value="1">퀴즈 함께 풀기 (최대 +${R.guestBonus})</option><option value="0">차례인 조만 풀기</option></select></label><p class="err" id="er"></p><button class="go">방 만들기</button></form></div>`);
  else frame('tvin', `<div class="login"><div><h1>TV 화면</h1></div><form id="f"><label for="room">방 번호 (4자리)<input id="room" inputmode="numeric" maxlength="4" autocomplete="off" required></label><p class="err" id="er"></p><button class="go">화면 열기</button></form></div>`);
  put('#er', M);
}
app.addEventListener('submit', async e => {
  e.preventDefault(); const val = i => $('#' + i).value.trim();
  try {
    if (mode === 'student') { const old = store.get('tok') || undefined, x = await post('join', { code: val('code'), nick: val('nick'), token: old }); if (x.err) return put('#er', x.err); me = { room: x.room, token: x.token }; store.set('me', me); store.set('tok', x.token); }
    else if (mode === 'teacher') { const x = await post('create', { teams: +val('teams'), together: val('together') === '1' }); if (x.err) return put('#er', x.err); boss = x; store.set('boss', x); }
    else { tvRoom = val('room'); store.set('tv', tvRoom); }
    cur = null; poll();
  } catch { put('#er', '서버에 연결하지 못했습니다. 와이파이를 확인해 주세요.'); }
});
app.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.help) { help = +d.help; return helpBox(); }
  if (d.act) { net.act({ t: d.act, v: d.act === 'quiz' ? +d.v : d.v }); if (d.act === 'roll') b.disabled = true; }
  if (d.ctl) {
    if (d.ctl === 'leave') { net.ctl('end'); boss = null; store.set('boss', null); cur = null; return route(); }
    if (d.ctl === 'end' && !sure) { sure = 1; paint(); setTimeout(() => { sure = 0; if (mode === 'teacher') paint(); }, 4000); return; }
    sure = 0; net.ctl(d.ctl, d.team ? { team: +d.team, nick: d.nick } : d.page ? { page: +d.page } : undefined);
  }
});
function route(msg) {
  const h = location.hash.slice(1); mode = h === 'tv' || h === 'teacher' ? h : 'student'; doc.frame = ''; shown = {}; help = -1; cash = null;
  if (!REMOTE) { tabs.hidden = false; put(tabs, [['student', '학생'], ['tv', 'TV'], ['teacher', '교사']].map(([k, l]) => `<button data-m="${k}" aria-pressed="${mode === k}">${l}</button>`).join('') + '<span>체험판: 나는 1조, 나머지는 컴퓨터</span>'); if (cur) paint(); poll && poll(); return; }
  cur = null; const has = mode === 'student' ? me : mode === 'teacher' ? boss : tvRoom; if (has) { app.innerHTML = '<p class="wait">방에 연결하는 중입니다.</p><p id="net" class="err" style="text-align:center"></p>'; poll(); } else forms(msg);
}
tabs.addEventListener('click', e => { const m = e.target.dataset.m; if (m) { location.hash = m; } });
addEventListener('hashchange', () => route()); addEventListener('resize', () => cur && paint());
net = REMOTE ? remote() : local(); route();
}
