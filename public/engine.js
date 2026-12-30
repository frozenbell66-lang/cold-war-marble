/* 냉전 브루마블 규칙 엔진. 서버(Node)와 체험판(브라우저)이 같은 파일을 씁니다. 금액 단위: 만 원 */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make();
  else root.Engine = make();
})(this, function () {
  // ---------- 규칙 값: 여기 숫자를 바꾸면 게임에 바로 반영됩니다 ----------
  const RULE = {
    maxRounds: 15, playSec: 1800, turnSec: 17, lateCash: 12, // 최대 15라운드, 게임 시간 30분. 시간이 모자라면 3라운드 전에 예고하고 줄임. lateCash: 첫 순서보다 늦을 때마다 더 받는 시작 자금
    dice: 2, startCash: 150, buildCost: 20,
    capitalPay: [0, -10, 0, 10, 10, 20, 40], // 주사위 1~6, 땅·건물 1개당
    comBase: 20, comBaseLate: 15, comPer: 5, neutralPay: 8,
    quizBonus: 20, guestBonus: 5, nuke: 10, crisis: 10, rescue: 30, maxMembers: 5,
    landValue: .8, // 자산을 셀 때 땅값을 쳐 주는 비율
    showRoll: 2.5, // 주사위가 구르고 말이 움직이는 것을 보여 주는 시간(초)
    notices: [5, 3, 1], // 몇 라운드 남았을 때 예고할지 (이번 라운드 포함)
    speeds: { standard: { notice: 5, draft: 20, drafted: 6, pay: 8, fixed: 3, order: 15, lineup: 9, event: 10, roll: 8, act: 20, vote: 20, result: 5, quizResult: 6 }, quick: { notice: 4, draft: 20, drafted: 5, pay: 8, fixed: 3, order: 12, lineup: 7, event: 6, roll: 8, act: 20, vote: 20, result: 5, quizResult: 7 } }
  };
  const GUIDE = 6; // 규칙 설명 화면 수
  const L = (k, name, price, short) => ({ k, name, price, short: short || name });
  const C = (k, name) => ({ k, name, short: name });
  const K = () => C('key', '황금열쇠');
  const CELLS = [
    C('start', '출발'), L('cap', '튀르키예', 20), L('com', '쿠바', 20), K(), L('cap', '이탈리아', 20), L('com', '북베트남', 20), L('non', '이집트', 20), L('cap', '영국', 30),
    C('wall', '베를린 장벽'), L('com', '북한', 20), L('cap', '대한민국', 20), K(), L('com', '헝가리', 30), L('com', '루마니아', 20), L('cap', '일본', 30), L('com', '폴란드', 30),
    C('conf', '비동맹 회의'), L('non', '인도네시아', 20, '인도네시아'), L('cap', '프랑스', 30), L('com', '체코슬로바키아', 30, '체코'), K(), L('cap', '캐나다', 30), L('com', '동독', 30), L('non', '유고슬라비아', 30, '유고'),
    C('nuke', '핵 위기'), L('cap', '서독', 40), L('com', '중국', 40), K(), L('cap', '미국', 40), L('non', '인도', 30), L('com', '소련', 40), L('cap', '그리스', 20)
  ];
  const WALL = 8, STAGE = ['형성', '격화', '완화·해체'];
  const EVENTS = [
    { name: '트루먼 독트린', year: '1947', text: '미국이 공산주의에 맞서는 나라를 돕겠다고 선언했습니다. 두 진영의 대립이 시작됩니다.', fx: '첫 땅을 사면 진영이 정해집니다' },
    { name: '쿠바 미사일 위기', year: '1962', text: '소련이 쿠바에 미사일 기지를 세우면서 핵전쟁의 위험이 커졌습니다.', fx: '모든 조 -10' },
    { name: '고르바초프의 개혁·개방', year: '1980년대 후반', text: '경제가 정체된 소련이 시장 원리를 받아들이고 정보를 공개하기 시작했습니다.', fx: '공산주의 기본 수입 20 → 15' }
  ];
  const CARDS = [
    [{ name: '마셜 계획', hide: 2, text: '미국이 서유럽의 경제 재건에 큰 자금을 지원합니다.', fx: '자본주의 조 +20', cap: 20 },
     { name: '중화 인민 공화국 수립', hide: 5, text: '국공 내전에서 공산당이 승리합니다(1949).', fx: '공산주의 조 +20', com: 20 },
     { name: '베를린 봉쇄', hide: 4, text: '소련이 서베를린으로 가는 길을 막습니다(1948).', fx: '우리 조 -10', self: -10 },
     { name: 'NATO 창설', hide: 3, text: '미국과 서유럽이 군사 동맹을 맺습니다(1949).', fx: '자본주의 조 통행료 1회 면제', free: 'cap' }],
    [{ name: '6·25 전쟁', hide: 0, text: '한반도에서 전쟁이 일어나 냉전이 더 심해집니다(1950).', fx: '두 진영 모두 -15', cap: -15, com: -15 },
     { name: '바르샤바 조약 기구', hide: 2, text: '소련이 동유럽 나라들과 군사 동맹을 맺습니다(1955).', fx: '공산주의 조 통행료 1회 면제', free: 'com' },
     { name: '스푸트니크호 발사', hide: 3, text: '소련이 최초의 인공위성을 쏘아 올립니다(1957).', fx: '공산주의 조 +15', com: 15 },
     { name: '베를린 장벽 설치', text: '동독이 베를린을 가르는 장벽을 세웁니다(1961).', fx: '베를린 장벽으로 이동, 다음 차례 쉼', wall: 1 },
     { name: '베트남 전쟁', text: '긴 전쟁이 많은 희생과 비용을 남깁니다.', fx: '두 진영 모두 -10', cap: -10, com: -10 }],
    [{ name: '닉슨 독트린', hide: 0, text: '미국이 아시아에 대한 군사 개입을 줄이겠다고 밝힙니다(1969).', fx: '자본주의 조 +10', cap: 10 },
     { name: '아폴로 11호 달 착륙', hide: 6, text: '미국 우주 비행사가 달에 첫발을 내딛습니다(1969).', fx: '자본주의 조 +15', cap: 15 },
     { name: '닉슨의 중국 방문', hide: 2, text: '적대하던 미국과 중국이 만납니다(1972).', fx: '우리 조 통행료 1회 면제', free: 'self' },
     { name: '전략 무기 제한 협정', hide: 7, text: '미국과 소련이 핵무기 경쟁을 늦추기로 합니다.', fx: '모든 조 +15', all: 15 },
     { name: '베를린 장벽 붕괴', hide: 4, text: '장벽이 무너지고 이듬해 독일이 통일됩니다(1989).', fx: '쉬는 조 해제, 모든 조 +10', all: 10, open: 1 }]
  ];
  const Q = (q, o, a, p, why) => ({ q, o, a, p, why });
  const QUIZ = [
    [Q('직접적인 무력 충돌보다 경제·외교·정보 등으로 대립한 긴장 상태는?', ['열전', '냉전', '내전', '총력전'], 1, 224, '차가운 전쟁이라는 뜻으로 냉전이라고 부릅니다.'),
     Q('공산주의에 맞서는 나라를 돕겠다고 한 미국 대통령의 선언은?', ['트루먼 독트린', '닉슨 독트린', '대서양 헌장', '평화 10원칙'], 0, 224, '트루먼이 발표했습니다. 닉슨 독트린은 1969년의 일입니다.'),
     Q('미국이 서유럽 경제를 되살리려고 대규모 자금을 지원한 정책은?', ['동방 정책', '아폴로 프로그램', '마셜 계획', '개혁·개방 정책'], 2, 224, '서유럽에 공산주의가 퍼지는 것을 막으려는 뜻도 있었습니다.'),
     Q('1949년 미국과 서유럽 국가들이 만든 군사 동맹은?', ['바르샤바 조약 기구', '유럽 연합', '국제 연맹', '북대서양 조약 기구'], 3, 224, '영어 약자로 NATO라고 합니다.'),
     Q('1948년 서방 점령 지역의 새 화폐 도입에 맞서 소련이 한 일은?', ['베를린 봉쇄', '베를린 장벽 철거', '쿠바 미사일 기지 설치', '스푸트니크호 발사'], 0, 224, '봉쇄는 이듬해 풀렸지만 독일은 동서로 나뉘었습니다.'),
     Q('국공 내전에서 공산당이 승리해 1949년에 세워진 나라는?', ['북베트남', '타이완', '중화 인민 공화국', '인도네시아'], 2, 225, '패배한 국민당은 타이완으로 옮겨 갔습니다.'),
     Q('1950년 미국에서 많은 사람을 공산주의자로 몰아 탄압한 움직임은?', ['즈다노비즘', '매카시즘', '글라스노스트', '페레스트로이카'], 1, 225, '상원 의원 매카시의 발언에서 시작됐습니다. 소련에서는 즈다노비즘으로 예술을 통제했습니다.'),
     Q('1947년 영국의 결정에 따라 인도와 분리되어 독립한 나라는?', ['파키스탄', '이스라엘', '베트남', '가나'], 0, 228, '두 나라의 갈등은 국제 분쟁으로 이어졌습니다.'),
     Q('1949년 소련이 개발에 성공해 미국의 위기감을 키운 무기는?', ['잠수함', '탱크', '레이더', '원자 폭탄'], 3, 226, '이때부터 미국만 핵무기를 가진 상황이 끝났습니다.')],
    [Q('1950년에 일어나 동아시아의 냉전 대립을 심화한 전쟁은?', ['베트남 전쟁', '6·25 전쟁', '국공 내전', '제2차 세계 대전'], 1, 225, '국제 연합군과 중국군까지 참전했습니다.'),
     Q('6·25 전쟁 때 미국의 군사 작전을 지원하며 경제 회복의 계기를 맞은 나라는?', ['중국', '인도', '서독', '일본'], 3, 225, '일본은 이때 경제 부흥의 기반을 마련했습니다.'),
     Q('1955년 소련이 동유럽 국가를 중심으로 만든 군사 동맹은?', ['바르샤바 조약 기구', '북대서양 조약 기구', '세계 무역 기구', '비동맹 회의'], 0, 224, 'NATO에 맞서는 공산주의 진영의 동맹입니다.'),
     Q('소련이 1957년에 발사한 최초의 인공위성은?', ['보스토크 1호', '아폴로 11호', '스푸트니크호', '창어 3호'], 2, 226, '미국은 큰 충격을 받고 과학 교육 예산을 늘렸습니다.'),
     Q('냉전 시기 두 진영 어디에도 속하기를 거부한 독립국들을 부르는 말은?', ['추축국', '제3 세계', '연합국', '유럽 연합'], 1, 229, '아시아, 아프리카, 라틴 아메리카의 독립국들입니다.'),
     Q('1955년 평화 10원칙을 발표한 아시아·아프리카 회의가 열린 곳은?', ['인도 델리', '이집트 카이로', '가나 아크라', '인도네시아 반둥'], 3, 229, '그래서 반둥 회의라고도 합니다.'),
     Q('1960년 17개국이 독립해 그해가 이 대륙의 해라고 불린 곳은?', ['유럽', '오세아니아', '아프리카', '북아메리카'], 2, 228, '독립한 뒤에도 내전과 빈곤을 겪은 나라가 많았습니다.'),
     Q('1961년 사람을 태우고 처음으로 지구를 한 바퀴 돈 소련의 우주선은?', ['보스토크 1호', '아폴로 11호', '스푸트니크호', '창어 3호'], 0, 226, '유리 가가린이 타고 있었습니다.'),
     Q('쿠바 혁명을 이끈 인물은?', ['네루다', '카스트로', '피노체트', '호찌민'], 1, 231, '체 게바라도 이 혁명을 도왔습니다. 네루다와 피노체트는 칠레 사람입니다.')],
    [Q('1969년 닉슨 독트린의 핵심 내용은?', ['서유럽에 자금 지원', '아시아에 대한 군사적 개입 회피', '달 착륙 추진', '언론 검열 폐지'], 1, 233, '베트남 전쟁이 길어지면서 나온 외교 원칙입니다.'),
     Q('소련·동유럽과의 관계를 개선하려 한 서독 총리 브란트의 정책은?', ['마셜 계획', '닉슨 독트린', '동방 정책', '글라스노스트'], 2, 233, '브란트는 폴란드를 찾아 전쟁의 잘못을 사죄했습니다.'),
     Q('1972년 중국을 방문해 마오쩌둥과 만난 미국 대통령은?', ['닉슨', '트루먼', '매카시', '브란트'], 0, 233, '냉전이 완화되고 있음을 보여 준 만남입니다.'),
     Q('1980년대 후반 소련의 개혁·개방 정책을 이끈 인물은?', ['즈다노프', '바웬사', '덩샤오핑', '고르바초프'], 3, 238, '개혁은 페레스트로이카, 개방은 글라스노스트라고 합니다.'),
     Q('1989년 독일에서 무너져 이듬해 통일로 이어진 것은?', ['북위 17도선', '베를린 장벽', '만리장성', '레닌 동상'], 1, 238, '독일은 1990년에 통일됐습니다.'),
     Q('1991년 여러 나라로 나뉘며 사회주의 진영의 붕괴를 보여 준 나라는?', ['중국', '폴란드', '소련', '쿠바'], 2, 238, '이후 미국이 주도하는 국제 질서가 자리 잡았습니다.'),
     Q('1969년 인류를 처음으로 달에 착륙시킨 미국의 우주선은?', ['보스토크 1호', '스푸트니크호', '창어 3호', '아폴로 11호'], 3, 227, '소련에 뒤졌던 미국은 이 일로 자존심을 회복했습니다.'),
     Q('미국과 소련이 핵무기가 퍼지는 것을 막으려고 맺은 협정은?', ['전략 무기 제한 협정', '평화 10원칙', '대서양 헌장', '마셜 계획'], 0, 233, '군비 경쟁이 누그러졌지만 핵무기 생산은 계속됐습니다.'),
     Q('1970년대 말 개혁·개방 정책으로 시장 경제 원리를 받아들인 아시아 국가는?', ['북한', '일본', '중국', '인도'], 2, 239, '덩샤오핑이 이끌었고, 이후 중국 경제가 크게 성장했습니다.')]
  ];
  const DISCUSS = ['자본주의 조의 수입은 왜 크게 달랐을까요? 자본과 운은 어떤 영향을 주었나요?', '공산주의 조의 안정적인 수입에는 어떤 장점과 한계가 있었나요?', '이 게임이 실제 냉전 시기의 경제와 다른 점은 무엇일까요?'];

  // 받침에 맞는 조사
  const fin = w => (w.charCodeAt(w.length - 1) - 0xAC00) % 28, eul = w => w + (fin(w) ? '을' : '를'), ro = w => w + (fin(w) && fin(w) !== 8 ? '으로' : '로');
  const rnd = n => Math.floor(Math.random() * n), die = () => rnd(6) + 1;
  const CAMP = { cap: '자본주의', com: '공산주의' };
  const isLand = c => c.k === 'cap' || c.k === 'com' || c.k === 'non';
  const online = t => t.members.filter(m => m.on);
  const signed = n => (n > 0 ? '+' : '') + n;

  function createRoom(code, n, speed, now, together) {
    n = Math.max(2, Math.min(8, n | 0));
    return {
      code, speed: RULE.speeds[speed] ? speed : 'standard', together: together !== false, phase: 'lobby', page: 0, round: 0, rounds: 0, plan: 0, stage: 0, fixed: false, notice: null, cur: -1, step: 'lobby', v: 1, made: now, deadline: 0, left: 0, endAt: 0, endLeft: 0,
      own: CELLS.map(() => -1), bld: CELLS.map(() => 0), used: [[], [], []], deck: [[], [], []], event: null, card: null, quiz: null, lap: null, joined: null, hist: [],
      teams: Array.from({ length: n }, (_, i) => ({ id: i, code: code + (i + 1), members: [], pos: 0, cash: RULE.startCash, camp: null, skip: false, free: 0, rescued: false, picked: false, roll: null, first: null, tie: [], moved: 0, turn: -1, roller: null, resting: false, pay: null, task: null, log: [], quizLog: [0, 0] }))
    };
  }
  const bump = r => { r.v++; };
  const cap = r => Math.ceil((r.phase === 'play' || r.phase === 'paused' || r.phase === 'over' ? Math.max(2, r.teams.filter(t => t.members.length || t.camp).length) : r.teams.length) / 2); // 참여한 조의 절반(올림)
  const stageOf = r => r.stage || 0;
  const target = r => Math.max(6, Math.min(RULE.maxRounds, Math.floor(RULE.playSec / (Math.max(1, r.teams.filter(t => t.members.length || r.phase === 'lobby' || r.phase === 'guide').length) * RULE.turnSec))));
  const active = r => r.teams[r.cur];
  const campCount = (r, c) => r.teams.filter(t => t.camp === c).length;
  const units = (r, t) => { let n = 0, m = 0; r.own.forEach((o, i) => { if (o === t.id) CELLS[i].k === 'non' ? m++ : n += 1 + r.bld[i]; }); return { n, m }; };
  const asset = (r, t) => r.own.reduce((s, o, i) => s + (o === t.id ? Math.round(CELLS[i].price * RULE.landValue) + r.bld[i] * RULE.buildCost : 0), t.cash);
  function money(t, amt, text) {
    t.cash += amt; t.log.push({ text, amt });
    if (t.cash < 0) {
      if (!t.rescued) { t.rescued = true; t.cash = RULE.rescue; t.log.push({ text: '구제금을 받아 현금 ' + RULE.rescue + '으로 다시 시작', amt: null }); }
      else t.cash = 0;
    }
  }
  const comBase = r => stageOf(r) === 2 ? RULE.comBaseLate : RULE.comBase;
  function toll(r, t, i) {
    let f = CELLS[i].price / 2 * (r.bld[i] ? 2 : 1);
    if (CELLS[i].k !== 'non' && CELLS[i].k === t.camp) f /= 2;
    return Math.floor(f);
  }

  function join(r, teamNo, nick, token) {
    const t = r.teams[teamNo]; nick = String(nick || '').trim().slice(0, 8);
    if (!t) return { err: '조 코드를 다시 확인해 주세요.' };
    if (!nick) return { err: '닉네임을 입력해 주세요.' };
    let m = t.members.find(x => x.nick === nick);
    if (m) {
      if (m.on && m.token !== token) return { err: '이미 접속 중인 닉네임입니다. 방금 끊겼다면 10초 뒤에 다시 시도해 주세요.' };
      m.token = token; m.on = true; m.seen = Date.now(); fixRoller(r); bump(r); return { ok: 1, nick, back: true };
    }
    if (r.phase === 'over') return { err: '이미 끝난 게임입니다.' };
    if (t.members.length >= RULE.maxMembers) return { err: '이 조는 이미 ' + RULE.maxMembers + '명이 참여했습니다.' };
    t.members.push({ nick, token, on: true, seen: Date.now() }); fixRoller(r); bump(r); return { ok: 1, nick };
  }
  function fixRoller(r) { // 담당 학생이 끊기면 다음 조원이 굴린다
    if (r.step === 'order') return r.teams.forEach(t => { if (!t.first) assign(t); });
    const t = active(r); if (t && (r.step === 'roll' && !t.roll || r.step === 'pay' && !r.lap.die)) assign(t);
  }
  function assign(t) {
    const m = t.members[t.turn];
    if (m && m.on) { t.roller = m.nick; return; }
    for (let k = 1; k <= t.members.length; k++) { const j = (Math.max(t.turn, 0) + k) % t.members.length; if (t.members[j].on) { t.turn = j; t.roller = t.members[j].nick; return; } }
    t.roller = null;
  }
  function setOnline(r, now, ttl) {
    let ch = false;
    r.teams.forEach(t => t.members.forEach(m => { if (!m.bot && m.on && now - m.seen > ttl) { m.on = false; ch = true; } }));
    if (ch) { fixRoller(r); bump(r); }
  }
  const find = (r, token) => { for (const t of r.teams) for (const m of t.members) if (m.token === token) return { t, m }; return null; };

  const go = (r, step, now, sec) => { r.step = step; r.total = (sec || RULE.speeds[r.speed][step]) * 1000; r.deadline = now + r.total; bump(r); };
  const clear = r => { r.lap = null; r.joined = null; r.card = null; r.quiz = null; r.teams.forEach(t => { t.roll = null; t.moved = 0; t.pay = null; t.task = null; t.log = []; t.resting = false; t.roller = null; }); };
  function begin(r, now) {
    r.phase = 'play'; r.rounds = r.plan = target(r); r.endAt = now + RULE.playSec * 1000;
    r.teams.forEach(t => { if (t.members.length) t.turn = 0; }); go(r, 'order', now); fixRoller(r);
    if (!r.teams.some(t => online(t).length)) r.deadline = now + 2000;
  }
  // 시작 순서: 조마다 주사위를 굴려 합이 큰 조부터. 동점인 조끼리는 주사위 1개를 자동으로 더 굴린다
  const throwDice = () => Array.from({ length: RULE.dice }, die), sum = a => a.reduce((x, y) => x + y, 0);
  function rank(ts, key) {
    const by = {}; ts.forEach(t => (by[key(t)] = by[key(t)] || []).push(t));
    return Object.keys(by).map(Number).sort((a, b) => b - a).flatMap(v => {
      const g = by[v]; if (g.length < 2) return g;
      g.forEach(t => t.tie.push(die())); return rank(g, t => t.tie[t.tie.length - 1]);
    });
  }
  function lineup(r, now) {
    const ts = r.teams.filter(t => t.members.length); ts.forEach(t => { if (!t.first) t.first = throwDice(); });
    r.line = rank(ts, t => sum(t.first)).map(t => t.id);
    r.line.forEach((id, k) => { r.teams[id].cash = RULE.startCash + RULE.lateCash * k; });
    go(r, 'lineup', now);
  }
  function startRound(r, now) {
    // plan: 실제 속도로 가능한 라운드 수. 시기는 plan에 맞춰 넘기고, 시간이 모자라면 3라운드 남았을 때 예고하고 끝을 정한다.
    const left = r.endAt - now; let cut = false;
    if (r.round > 2 && !r.fixed) {
      const pace = Math.max(5000, (RULE.playSec * 1000 - left) / r.round), can = Math.max(1, Math.floor(left / pace + .5));
      r.plan = Math.min(r.rounds, r.round + can);
      if (can <= 3 && r.plan < r.rounds) { r.rounds = r.plan; r.fixed = cut = true; }
    }
    if (r.round >= r.rounds) return finish(r);
    const first = !r.round; r.round++; r.cur = -1; r.went = []; clear(r);
    const s = Math.min(first ? 0 : r.stage + 1, Math.max(r.stage, Math.min(2, Math.floor((r.round - 1) / Math.max(r.round, r.plan) * 3)))), n = r.rounds - r.round + 1;
    r.event = null; r.notice = cut || RULE.notices.includes(n) ? { n, cut } : null;
    if (first || s !== r.stage) {
      r.stage = s; r.event = EVENTS[s];
      if (s === 1) r.teams.forEach(t => { if (t.members.length) money(t, -RULE.crisis, '쿠바 미사일 위기'); });
    }
    const sp = RULE.speeds[r.speed];
    if (r.event || r.notice) return go(r, 'event', now, (r.event ? sp.event : 0) + (r.notice ? sp.notice : 0));
    nextTurn(r, now);
  }
  const order = r => { const ids = r.teams.filter(t => t.members.length).map(t => t.id), l = r.line || []; return l.filter(i => ids.includes(i)).concat(ids.filter(i => !l.includes(i))); }; // 늦게 들어온 조는 맨 뒤
  function nextTurn(r, now) {
    const i = order(r).find(x => !r.went.includes(x)); if (i == null) return startRound(r, now);
    r.went.push(i);
    clear(r); r.cur = i; const t = r.teams[i];
    if (t.skip) { t.skip = false; t.resting = true; t.log.push({ text: '베를린 장벽에 막혀 이번 차례를 쉼', amt: null }); return go(r, 'result', now, 3); }
    t.turn = (t.turn + 1) % t.members.length; go(r, 'roll', now); fixRoller(r);
    if (!online(t).length) r.deadline = now + 2000;
  }
  function doRoll(r, t) {
    if (t.roll) return;
    t.roll = throwDice(); const d = sum(t.roll); t.moved = d; let p = t.pos + d;
    if (p >= CELLS.length) { // 출발 칸에 멈춰 수입을 받은 뒤 남은 칸을 간다
      p -= CELLS.length;
      if (t.camp) { const u = units(r, t); r.lap = { camp: t.camp, n: u.n, m: u.m, base: comBase(r), to: p, die: null }; p = 0; } else salary(r, t);
    }
    t.pos = p; bump(r);
  }
  const needRoll = r => r.lap.camp === 'cap' && r.lap.n > 0; // 땅이 없는 자본주의 조는 굴릴 것이 없다
  function startPay(r, now) { go(r, 'pay', now, RULE.speeds[r.speed][needRoll(r) ? 'pay' : 'fixed']); fixRoller(r); if (needRoll(r) && !online(active(r)).length) r.deadline = now + 1000; }
  function endPay(r, now) { const t = active(r); salary(r, t, r.lap.die); t.pos = r.lap.to; enterAct(r, now); }
  function salary(r, t, d = null) {
    const { n, m } = units(r, t); let amt = 0;
    if (t.camp === 'cap' && !n) t.log.push({ text: '아직 진영 땅이 없어 한 바퀴 수입이 없음', amt: null });
    else if (t.camp === 'cap') { amt = n * RULE.capitalPay[d]; money(t, amt, `한 바퀴 수입: 주사위 ${d}, 1개당 ${signed(RULE.capitalPay[d])} × ${n}개`); }
    if (t.camp === 'com') { amt = comBase(r) + RULE.comPer * n; money(t, amt, `한 바퀴 수입: 기본 ${comBase(r)} + ${RULE.comPer} × ${n}개`); }
    if (m) money(t, RULE.neutralPay * m, `비동맹국 수입: ${RULE.neutralPay} × ${m}곳`);
    if (t.camp && (n || t.camp === 'com')) { t.pay = { camp: t.camp, die: d, amt, n }; r.hist.push({ round: r.round, team: t.id, camp: t.camp, amt }); }
  }
  function pickQuiz(r, hide) { // hide: 방금 뽑은 카드가 답을 알려 주는 문제
    const s = stageOf(r), all = QUIZ[s].map((_, i) => i).filter(i => i !== hide); let rest = all.filter(i => !r.used[s].includes(i));
    if (!rest.length) { r.used[s] = []; rest = all; }
    const i = rest[rnd(rest.length)]; r.used[s].push(i); return { s, i };
  }
  const canBuy = (r, t, i) => { const c = CELLS[i]; return r.own[i] < 0 && t.cash >= c.price && (c.k === 'non' || (t.camp ? t.camp === c.k : campCount(r, c.k) < cap(r))); };
  function whyNot(r, t, i) {
    const c = CELLS[i];
    if (c.k !== 'non' && t.camp && t.camp !== c.k) return '상대 진영 땅이라 살 수 없음';
    if (c.k !== 'non' && !t.camp && campCount(r, c.k) >= cap(r)) return '이 진영의 자리가 모두 참';
    return '현금이 부족해 살 수 없음';
  }
  function payToll(r, t, i) {
    const o = r.teams[r.own[i]], f = toll(r, t, i);
    if (t.free) { t.free--; t.log.push({ text: `${CELLS[i].name} 통행료 면제권 사용`, amt: null }); return; }
    money(t, -f, `${CELLS[i].name} 통행료 → ${o.id + 1}조`); money(o, f, `${t.id + 1}조가 낸 ${CELLS[i].name} 통행료`);
  }
  function drawCard(r, t) {
    const s = stageOf(r);
    if (!r.deck[s].length) r.deck[s] = CARDS[s].map((_, i) => i);
    const c = CARDS[s][r.deck[s].splice(rnd(r.deck[s].length), 1)[0]];
    r.card = { name: c.name, text: c.text, fx: c.fx, hide: c.hide };
    r.teams.forEach(x => {
      if (!x.members.length) return;
      const a = (c.all || 0) + (x.camp && c[x.camp] || 0) + (x === t && c.self || 0);
      if (a) money(x, a, c.name);
      if (c.free && (c.free === 'self' ? x === t : x.camp === c.free)) { x.free++; x.log.push({ text: `${c.name}: 통행료 1회 면제권`, amt: null }); }
      if (c.open && x.skip) { x.skip = false; x.log.push({ text: '장벽 붕괴로 바로 다시 움직임', amt: null }); }
    });
    if (c.wall) { t.pos = WALL; t.moved = 0; t.skip = true; t.log.push({ text: '베를린 장벽으로 이동, 다음 차례 쉼', amt: null }); }
  }
  const vote = (kind, title, opts, cell) => ({ kind, title, opts, cell, votes: {}, done: null });
  function enterAct(r, now) {
    const t = active(r), i = t.pos, c = CELLS[i];
    if (isLand(c) && r.own[i] >= 0 && r.own[i] !== t.id) payToll(r, t, i);
    if (c.k === 'nuke') money(t, -RULE.nuke, '핵 위기: 군비 지출');
    if (c.k === 'wall') { t.skip = true; t.log.push({ text: '베를린 장벽 도착, 다음 차례 쉼', amt: null }); }
    if (c.k === 'key') { drawCard(r, t); r.quiz = { ...pickQuiz(r, r.card.hide), ans: {}, sc: null }; return go(r, 'act', now, RULE.speeds[r.speed].act + 2); } // 2초는 카드가 뒤집히는 시간
    if (isLand(c) && r.own[i] < 0) {
      if (canBuy(r, t, i)) t.task = vote('buy', `${eul(c.name)} 살까요?`, [{ v: 'yes', label: `산다 (${c.price})` }, { v: 'no', label: '사지 않는다' }], i);
      else t.log.push({ text: `${c.name}: ${whyNot(r, t, i)}`, amt: null });
    } else if (isLand(c) && r.own[i] === t.id && c.k !== 'non' && !r.bld[i] && t.cash >= RULE.buildCost)
      t.task = vote('build', `${c.name}에 건물을 지을까요?`, [{ v: 'yes', label: `짓는다 (${RULE.buildCost})` }, { v: 'no', label: '짓지 않는다' }], i);
    else if (c.k === 'conf')
      t.task = vote('conf', '어느 비동맹국으로 이동할까요?', CELLS.map((x, j) => x.k === 'non' ? { v: String(j), label: x.name + (r.own[j] === t.id ? ' (우리 땅)' : r.own[j] >= 0 ? ` (통행료 ${toll(r, t, j)})` : canBuy(r, t, j) ? ` (이동 후 구매 ${x.price})` : ' (이동만)') } : 0).filter(Boolean), i);
    if (!t.task && stageOf(r) > 0 && !units(r, t).n && !t.picked) { // 격화 시기부터 진영 땅이 없는 조는 하나를 골라 살 수 있다
      const o = CELLS.map((x, j) => (x.k === 'cap' || x.k === 'com') && canBuy(r, t, j) ? { v: String(j), label: `${x.name} (${x.price})`, k: x.k } : 0).filter(Boolean);
      if (o.length) t.task = vote('pick', t.camp ? '우리 진영의 땅을 하나 골라 사세요' : '진영을 정할 땅을 하나 고르세요', o, i);
    }
    if (!t.task) { // 정할 것이 없는 차례에는 우리 땅 한 곳에 건물을 지을 수 있다
      const o = CELLS.map((x, j) => r.own[j] === t.id && x.k !== 'non' && !r.bld[j] && t.cash >= RULE.buildCost ? { v: String(j), label: `${x.name} (${RULE.buildCost})` } : 0).filter(Boolean);
      if (o.length) t.task = vote('extra', '우리 땅 한 곳에 건물을 지을까요?', o.concat({ v: 'no', label: '짓지 않는다' }), i);
    }
    t.task ? go(r, 'act', now, RULE.speeds[r.speed].vote) : go(r, 'result', now); // 정할 것이 없으면 바로 결과로
    if (t.task && !online(t).length) r.deadline = now + 1000;
  }
  function decide(t) { // 다수결, 동점이면 주사위를 굴린 학생의 표
    const k = t.task, c = {}; Object.values(k.votes).forEach(v => { c[v] = (c[v] || 0) + 1; });
    const max = Math.max(0, ...Object.values(c)); if (!max) return null;
    const top = Object.keys(c).filter(v => c[v] === max), mine = k.votes[t.roller];
    return top.length > 1 && top.includes(mine) ? mine : top[0];
  }
  function fillCamp(r) { // 한쪽 진영의 자리가 모두 차면, 진영이 없는 조는 바로 다른 진영의 땅을 고른다
    if (r.joined) return; const full = ['cap', 'com'].find(k => campCount(r, k) >= cap(r)); if (!full) return;
    const ts = r.teams.filter(t => t.members.length && !t.camp);
    if (ts.length) r.joined = { full, to: full === 'cap' ? 'com' : 'cap', teams: order(r).filter(i => ts.some(t => t.id === i)), picks: [], done: false };
  }
  const drafting = r => r.joined.teams.map(i => r.teams[i]).filter(t => t.task && t.task.kind === 'draft' && t.task.done == null);
  const joinOnly = (r, t) => { t.task = null; t.camp = r.joined.to; t.log.push({ text: `살 수 있는 땅이 없어 ${CAMP[r.joined.to]} 진영에 가입만 함`, amt: null }); r.joined.picks.push({ team: t.id, cell: null }); };
  function startDraft(r, now) {
    const to = r.joined.to; r.quiz = null; r.card = null;
    r.joined.teams.forEach(i => {
      const t = r.teams[i], o = CELLS.map((x, j) => x.k === to && canBuy(r, t, j) ? { v: String(j), label: `${x.name} (${x.price})` } : 0).filter(Boolean);
      if (o.length) t.task = vote('draft', `${CAMP[to]} 땅을 하나 고르세요`, o); else joinOnly(r, t);
    });
    drafting(r).length ? go(r, 'draft', now) : endDraft(r, now);
  }
  function claim(r, t, v) { // 먼저 정한 조가 가져가고, 그 땅은 다른 조의 보기에서 사라진다
    buy(r, t, +v); t.task.done = v; r.joined.picks.push({ team: t.id, cell: +v });
    drafting(r).forEach(x => {
      x.task.opts = x.task.opts.filter(o => o.v !== v); Object.keys(x.task.votes).forEach(n => { if (x.task.votes[n] === v) delete x.task.votes[n]; });
      if (!x.task.opts.length) joinOnly(r, x);
    });
  }
  function endDraft(r, now) { // 시간 안에 고르지 못한 조는 표가 많은 땅, 표가 없으면 가장 싼 땅
    for (let t; (t = drafting(r)[0]);) claim(r, t, decide(t) || t.task.opts.slice().sort((a, b) => CELLS[+a.v].price - CELLS[+b.v].price)[0].v);
    r.joined.done = true; go(r, 'drafted', now);
  }
  function buy(r, t, i) {
    if (!canBuy(r, t, i)) return false;
    const c = CELLS[i]; r.own[i] = t.id; money(t, -c.price, `${c.name} 구매`);
    if (!t.camp && c.k !== 'non') { t.camp = c.k; t.log.push({ text: CAMP[c.k] + ' 진영이 됨', amt: null }); fillCamp(r); }
    return true;
  }
  function resolve(r, now) {
    const t = active(r), k = t.task;
    if (r.quiz) {
      const q = QUIZ[r.quiz.s][r.quiz.i]; r.quiz.sc = {};
      r.teams.forEach(x => {
        const a = r.quiz.ans[x.id] || {}, own = x === t; if (!x.members.length || (!own && !r.together)) return;
        const n = Math.max(1, x.members.filter(m => m.on || a[m.nick] != null).length), ok = Object.values(a).filter(v => v === q.a).length, max = own ? RULE.quizBonus : RULE.guestBonus;
        x.quizLog[0] += ok; x.quizLog[1] += Object.keys(a).length; r.quiz.sc[x.id] = { ok, n };
        const b = Math.round(max * ok / n); if (b || own) money(x, b, `퀴즈 보너스: ${n}명 중 ${ok}명 정답`);
      });
    }
    if (k) {
      const v = k.done = decide(t), i = k.cell;
      if (k.kind === 'buy' && v === 'yes') buy(r, t, i);
      if (k.kind === 'build' && v === 'yes') { r.bld[i] = 1; money(t, -RULE.buildCost, `${CELLS[i].name}에 건물 건설`); }
      if (k.kind === 'extra' && v != null && v !== 'no') { r.bld[+v] = 1; money(t, -RULE.buildCost, `${CELLS[+v].name}에 건물 건설`); }
      if (k.kind === 'pick' && v != null) t.picked = buy(r, t, +v);
      if (k.kind === 'conf') {
        const j = +(v == null ? k.opts[rnd(k.opts.length)].v : v); t.pos = j; t.moved = 0; t.log.push({ text: `${ro(CELLS[j].name)} 이동`, amt: null });
        if (r.own[j] < 0) buy(r, t, j); else if (r.own[j] !== t.id) payToll(r, t, j);
      }
    }
    go(r, 'result', now, r.quiz ? RULE.speeds[r.speed].quizResult : r.joined ? 6 : 0);
  }
  function finish(r) { r.phase = 'over'; r.step = 'over'; r.deadline = 0; clear(r); bump(r); }
  function next(r, now) {
    const show = now + RULE.showRoll * 1000, t = active(r); // 시간이 다 되면 자동으로 굴리되, 구르는 모습은 보여 준다
    if (r.step === 'order' && r.teams.some(x => x.members.length && !x.first)) { r.teams.forEach(x => { if (x.members.length && !x.first) x.first = throwDice(); }); r.deadline = show; return bump(r); }
    if (r.step === 'roll' && !t.roll) { doRoll(r, t); r.deadline = show; return bump(r); }
    if (r.step === 'pay' && needRoll(r) && !r.lap.die) { r.lap.die = die(); r.deadline = show; return bump(r); }
    if (r.step === 'order') lineup(r, now); else if (r.step === 'lineup') { r.endAt = now + RULE.playSec * 1000; startRound(r, now); }
    else if (r.step === 'event') nextTurn(r, now); else if (r.step === 'roll') r.lap ? startPay(r, now) : enterAct(r, now); else if (r.step === 'pay') endPay(r, now); else if (r.step === 'act') resolve(r, now);
    else if (r.step === 'result') r.joined ? startDraft(r, now) : nextTurn(r, now); else if (r.step === 'draft') endDraft(r, now); else if (r.step === 'drafted') nextTurn(r, now);
  }
  const answering = r => r.teams.filter(x => x.id === r.cur || r.together);
  function allDone(r) {
    const t = active(r), k = t.task;
    if (r.quiz) return answering(r).every(x => online(x).every(m => (r.quiz.ans[x.id] || {})[m.nick] != null));
    return !k || online(t).every(m => k.votes[m.nick] != null);
  }
  function tick(r, now) { if (r.phase === 'play' && now >= r.deadline) next(r, now); }
  function act(r, token, msg, now) {
    const f = find(r, token); if (!f || r.phase !== 'play') return; const { t, m } = f, mine = t.id === r.cur, k = t.task;
    if (msg.t === 'roll' && r.step === 'order' && t.roller === m.nick && !t.first) {
      t.first = throwDice(); bump(r); if (r.teams.every(x => x.first || !online(x).length)) r.deadline = Math.min(r.deadline, now + 2500);
    }
    if (msg.t === 'roll' && r.step === 'roll' && mine && t.roller === m.nick && !t.roll) { doRoll(r, t); r.deadline = now + RULE.showRoll * 1000; }
    if (msg.t === 'roll' && r.step === 'pay' && mine && t.roller === m.nick && needRoll(r) && !r.lap.die) { r.lap.die = die(); r.deadline = now + RULE.showRoll * 1000; bump(r); }
    if (r.step === 'draft' && msg.t === 'vote' && k && k.kind === 'draft' && k.done == null && k.opts.some(o => o.v === msg.v)) {
      k.votes[m.nick] = msg.v; const on = online(t), n = Object.values(k.votes).filter(v => v === msg.v).length;
      if (n * 2 > on.length) claim(r, t, msg.v); else if (on.every(x => k.votes[x.nick] != null)) claim(r, t, decide(t));
      if (!drafting(r).length) r.deadline = Math.min(r.deadline, now + 800);
      return bump(r);
    }
    if (r.step !== 'act') return;
    if (msg.t === 'vote' && mine && k && k.opts.some(o => o.v === msg.v)) { k.votes[m.nick] = msg.v; bump(r); }
    else if (msg.t === 'quiz' && r.quiz && (mine || r.together) && [0, 1, 2, 3].includes(msg.v)) {
      const a = r.quiz.ans[t.id] = r.quiz.ans[t.id] || {}; if (a[m.nick] != null) return; a[m.nick] = msg.v; bump(r);
    } else return;
    if (allDone(r)) r.deadline = Math.min(r.deadline, now + 1000);
  }
  function control(r, cmd, now, arg) {
    if (cmd === 'guide' && (r.phase === 'lobby' || r.phase === 'guide')) { r.phase = 'guide'; r.page = Math.max(0, Math.min(GUIDE - 1, arg && arg.page | 0)); }
    if (cmd === 'start' && (r.phase === 'lobby' || r.phase === 'guide')) begin(r, now);
    if (cmd === 'pause' && r.phase === 'play') { r.phase = 'paused'; r.left = Math.max(1000, r.deadline - now); r.endLeft = r.endAt - now; }
    else if (cmd === 'resume' && r.phase === 'paused') { r.phase = 'play'; r.deadline = now + r.left; r.endAt = now + r.endLeft; }
    if (cmd === 'next' && r.phase === 'play') next(r, now);
    if (cmd === 'end' && r.phase !== 'over') finish(r);
    if (cmd === 'kick' && arg) { const t = r.teams[arg.team]; if (t && (t.id !== r.cur || t.members.length > 1)) { t.members = t.members.filter(m => m.nick !== arg.nick); fixRoller(r); } }
    bump(r);
  }
  // 화면에 보낼 정보만 추린다. 정답은 결과 단계에서만 보낸다.
  function view(r, now, token) {
    const f = token ? find(r, token) : null, open = r.step === 'result', q = r.quiz && QUIZ[r.quiz.s][r.quiz.i];
    const who = r.quiz ? answering(r) : [];
    return {
      v: r.v, code: r.code, phase: r.phase, page: r.page, step: r.step, round: r.round, rounds: r.rounds || target(r), notice: r.notice, cur: r.cur, order: order(r), stage: STAGE[stageOf(r)], late: stageOf(r) === 2, together: r.together, event: r.event, card: r.card && { name: r.card.name, text: r.card.text, fx: r.card.fx }, lap: r.lap, joined: r.joined, own: r.own, bld: r.bld, hist: r.hist,
      left: r.phase === 'paused' ? r.left : Math.max(0, r.deadline - now), total: r.total || 0, game: r.phase === 'paused' ? r.endLeft : r.endAt - now, campMax: cap(r), 
      quiz: q && { q: q.q, o: q.o, p: q.p, a: open ? q.a : null, why: open ? q.why : null, got: who.reduce((s, x) => s + Object.keys(r.quiz.ans[x.id] || {}).length, 0), of: who.reduce((s, x) => s + online(x).length, 0), sc: r.quiz.sc },
      teams: r.teams.map(t => {
        const k = t.task, u = units(r, t);
        return { id: t.id, code: t.code, members: t.members.map(m => ({ nick: m.nick, on: m.on })), pos: t.pos, moved: t.moved, cash: t.cash, camp: t.camp, asset: asset(r, t), skip: t.skip, free: t.free, first: t.first, tie: t.tie, roll: t.roll, roller: t.roller, resting: t.resting, pay: t.pay, log: t.log, units: u.n, neutral: u.m, quizLog: t.quizLog, task: k && { kind: k.kind, title: k.title, opts: k.opts, cell: k.cell, done: k.done, votes: k.votes } };
      }),
      me: f && { team: f.t.id, nick: f.m.nick, ans: r.quiz && r.quiz.ans[f.t.id] && r.quiz.ans[f.t.id][f.m.nick] != null ? r.quiz.ans[f.t.id][f.m.nick] : null, vote: f.t.task && f.t.task.votes[f.m.nick] != null ? f.t.task.votes[f.m.nick] : null }
    };
  }
  return { RULE, GUIDE, CELLS, EVENTS, CARDS, QUIZ, DISCUSS, createRoom, join, act, control, tick, view, setOnline, find };
});
