// رشيقة (Slim) — phase 1: accounts, goal, themes, mood, home, daily checklist, meals, workout.
{
const D = window.SLIM_DATA;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const r0 = n => Math.round(n), r1 = n => Math.round(n * 10) / 10;
const fmt = n => r0(n).toLocaleString('en-US');
const todayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dateLine = (d = new Date()) => `${D.dayNames[d.getDay()]} ${d.getDate()} ${D.months[d.getMonth()]}`;
const period = (h = new Date().getHours()) => h < 12 ? 'الصبح' : h < 18 ? 'العصر' : 'الليل';
const greet = () => { const h = new Date().getHours(); return h < 12 ? 'صباح الخير' : h < 18 ? 'نهارك سعيد' : 'مسا الخير'; };
const foodById = Object.fromEntries(D.foods.map(f => [f.id, f]));
const myFoods = () => (st.profile && st.profile.customFoods) || [];
const findFood = it => foodById[it.id] || myFoods().find(f => f.id === it.id) || it.cf || null;
const foodName = it => it.x ? esc(it.n) : `${esc(findFood(it)?.n || '')}${it.q !== 1 ? ' ×' + r1(it.q) : ''}`;
const stepOf = f => (f.mine || ['carbs', 'dish'].includes(f.cat) || /نص|100غ/.test(f.u)) ? (f.mine ? 1 : 0.5) : 1;

let S = null;            // store backend
const st = { user: null, profile: null, day: null, key: todayKey(), view: 'home', setupStep: 0, draft: null, mealTab: null, msg: '' };
let saveT = null;

// ---------- targets ----------
function targets(p) {
  const w = +p.weight || 70, h = +p.height || 160, a = +p.age || 25, act = +p.activity || 1.375;
  const bmr = 10 * w + 6.25 * h - 5 * a - 161;
  const adj = { lose: -450, gain: 300, recomp: -200, maintain: 0 }[p.goal] ?? 0;
  const kcal = Math.max(1200, r0((bmr * act + adj) / 10) * 10);
  const prot = r0({ lose: 1.6 * (+p.target || w), gain: 1.5 * w, recomp: 1.8 * w, maintain: 1.2 * w }[p.goal] || 1.4 * w);
  const fat = r0(kcal * 0.3 / 9), carbs = Math.max(50, r0((kcal - prot * 4 - fat * 9) / 4));
  return { kcal, prot, fat, carbs, water: 8, steps: +p.stepsGoal || 8000 };
}
function emptyDay() { return { meals: { b: [], s: [], l: [], d: [] }, water: 0, steps: 0, workout: { done: [], extra: [] }, moods: [], checks: {} }; }
function itemNut(it) {
  if (it.x) return { k: +it.k || 0, p: +it.p || 0, c: 0, f: 0 };
  const f = findFood(it); if (!f) return { k: 0, p: 0, c: 0, f: 0 };
  return { k: (+f.k || 0) * it.q, p: (+f.p || 0) * it.q, c: (+f.c || 0) * it.q, f: (+f.f || 0) * it.q };
}
function mealTotals(list) { return list.reduce((a, it) => { const n = itemNut(it); a.k += n.k; a.p += n.p; a.c += n.c; a.f += n.f; return a; }, { k: 0, p: 0, c: 0, f: 0 }); }
function dayTotals(day) { return D.meals.reduce((a, m) => { const t = mealTotals(day.meals[m.id] || []); for (const k in a) a[k] += t[k]; return a; }, { k: 0, p: 0, c: 0, f: 0 }); }
const planToday = (p, d = new Date()) => D.workouts[(D.plans[p.goal] || D.plans.lose)[d.getDay()]];
const planKey = (p, d = new Date()) => (D.plans[p.goal] || D.plans.lose)[d.getDay()];
function exMinutes(p, day) {
  const w = planToday(p); const part = w.ex.length ? day.workout.done.length / w.ex.length : 0;
  return r0(w.min * part) + day.workout.extra.reduce((a, e) => a + (+e.min || 0), 0);
}

// ---------- checklist ----------
function checklist(p, day) {
  const t = targets(p), w = planToday(p), wk = planKey(p);
  const workoutDone = (w.ex.length && day.workout.done.length === w.ex.length) || day.workout.extra.length > 0;
  const items = [
    { g: 'food', k: 'meal-b', n: 'فطور غني بالبروتين', auto: day.meals.b.length > 0, go: 'meal-b' },
    { g: 'food', k: 'meal-s', n: 'سناك صحي (فاكهة أو مكسرات)', auto: day.meals.s.length > 0, go: 'meal-s' },
    { g: 'food', k: 'meal-l', n: 'الغدا', auto: day.meals.l.length > 0, go: 'meal-l' },
    { g: 'food', k: 'meal-d', n: 'عشا خفيف قبل الساعة 8', auto: day.meals.d.length > 0, go: 'meal-d' },
    wk === 'rest'
      ? { g: 'sport', k: 'stretch', n: 'يوم راحة: تمطيط خفيف 10 دقايق' }
      : { g: 'sport', k: 'workout', n: `تمرين ${w.n} · ${w.min} دقيقة`, auto: workoutDone, go: 'workout' },
    { g: 'sport', k: 'walk', n: 'مشي 10 دقايق بعد الأكل' },
    { g: 'water', k: 'water', n: `${t.water} كاسات مي (${day.water} لهلأ)`, auto: day.water >= t.water },
    { g: 'water', k: 'steps', n: `${fmt(t.steps)} خطوة (${fmt(day.steps)} لهلأ)`, auto: day.steps >= t.steps, go: 'workout' },
    { g: 'health', k: 'mood', n: 'سجلي مودك', auto: day.moods.length > 0, mood: 1 },
    { g: 'health', k: 'sleep', n: 'نوم قبل الساعة 12' },
    ...(p.customTasks || []).map(c => ({ g: 'mine', k: 'c-' + c.id, n: c.n, custom: c.id }))
  ];
  items.forEach(i => { i.done = i.auto === undefined ? !!day.checks[i.k] : (i.auto || !!day.checks[i.k]); });
  return items;
}
const GROUPS = [['food', 'الأكل', 'food', 'var(--a)'], ['sport', 'الرياضة', 'gym', '#FFD3B0'], ['water', 'المي والخطوات', 'drop', '#C9E3FF'], ['health', 'النوم والصحة', 'moon', '#DCCFFF'], ['mine', 'مهامي', 'check', '#E4F5C6']];

// ---------- saving ----------
function saveDay() { clearTimeout(saveT); saveT = setTimeout(() => S.saveDay(st.user.uid, st.key, st.day).catch(e => toast('ما انحفظ، جربي كمان مرة')), 400); }
async function saveProfile() { try { await S.saveProfile(st.user.uid, st.profile); } catch (e) { toast('ما انحفظ، جربي كمان مرة'); } }
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 2600); }
function applyTheme(id) {
  const th = D.themes.find(t => t.id === id) || D.themes[0], r = document.documentElement.style;
  r.setProperty('--a', th.a); r.setProperty('--b', th.b); r.setProperty('--d', th.d); r.setProperty('--bg', th.bg); r.setProperty('--s', th.s);
  document.documentElement.dataset.dark = th.dark ? '1' : '';
  const mt = document.querySelector('meta[name=theme-color]'); if (mt) mt.content = th.a;
}

// ---------- small UI pieces ----------
const face = (m, s = 40) => {
  const mouth = { 1: 'M8 16c1-1.5 2.4-2 4-2s3 .5 4 2', 2: 'M8.5 15.5h7', 3: 'M8 14.5c1 1.2 2.4 1.6 4 1.6s3-.4 4-1.6', 4: 'M7.5 13.5c1 2.2 2.6 3 4.5 3s3.5-.8 4.5-3', 5: 'M7 13h10c-.5 3-2.5 4.5-5 4.5S7.5 16 7 13z' }[m];
  const fill = ['#E9E4F2', '#E6EEF3', '#FFF3B0', '#E4F5C6', '#FFE45C'][m - 1];
  return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="${fill}" stroke="#1F2A16" stroke-width="1.3"/><circle cx="9" cy="10" r="1.1" fill="#1F2A16"/><circle cx="15" cy="10" r="1.1" fill="#1F2A16"/><path d="${mouth}" fill="${m === 5 ? '#1F2A16' : 'none'}" stroke="#1F2A16" stroke-width="1.3" stroke-linecap="round"/></svg>`;
};
const ring = (pct, color, icon, size = 62, sw = 7) => {
  const r = (size - sw) / 2, c = 2 * Math.PI * r, off = c * (1 - Math.max(0, Math.min(1, pct)));
  return `<div class="ring" style="width:${size}px;height:${size}px"><svg width="${size}" height="${size}" aria-hidden="true"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="var(--line)" stroke-width="${sw}" fill="none"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="${color}" stroke-width="${sw}" fill="none" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${off}" transform="rotate(-90 ${size / 2} ${size / 2})"/></svg><span>${ic(icon, 20, color)}</span></div>`;
};
const bar = (label, val, max, color, unit = '') => `<div class="bar"><div class="bl"><span>${label}</span><b>${fmt(val)}${unit} <small>/ ${fmt(max)}${unit}</small></b></div><div class="bt"><i style="width:${Math.min(100, max ? val / max * 100 : 0)}%;background:${color}"></i></div></div>`;
const chk = (i) => `<button class="ck${i.done ? ' done' : ''}" data-act="check" data-k="${i.k}" ${i.auto !== undefined && i.auto ? 'data-auto="1"' : ''}><span class="box">${i.done ? ic('check', 14, '#1F2A16') : ''}</span><span class="ckt">${esc(i.n)}</span>${i.go ? `<span class="go" data-act="nav" data-to="${i.go}">${ic('fwd', 16)}</span>` : ''}${i.mood ? `<span class="go" data-act="mood">${ic('fwd', 16)}</span>` : ''}</button>`;
const top = (title, sub = '', back = false) => `<header class="top">${back ? `<button class="ib" data-act="nav" data-to="${back}" aria-label="رجوع">${ic('back', 22)}</button>` : `<button class="ib" data-act="menu" aria-label="القائمة">${ic('menu', 22)}</button>`}<div class="tt"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</div><button class="av" data-act="nav" data-to="account" aria-label="حسابي">${esc((st.profile?.name || '؟').trim()[0] || '؟')}</button></header>`;
const tabs = on => `<nav class="tabs">${[['home', 'home', 'الرئيسية'], ['meals', 'food', 'الأكل'], ['workout', 'gym', 'الرياضة'], ['checklist', 'check', 'التشيك ليست'], ['account', 'user', 'حسابي']].map(([v, i, t]) => `<button class="${on === v ? 'on' : ''}" data-act="nav" data-to="${v}">${ic(i, 21)}<span>${t}</span></button>`).join('')}</nav>`;

// ---------- views ----------
function vAuth() {
  const local = S.mode === 'local';
  return `<div class="auth">
  <div class="logo">${mascot(120)}</div><h1>رشيقة</h1><p class="slim">Slim</p><p class="mut">رفيقتك اليومية للأكل والرياضة والصحة</p>
  <div class="card authc">
    <p>كل وحدة بتدخل بحساب جوجل تبعها، وبياناتها بتضل محفوظة بحسابها وبترجعلها من أي جهاز.</p>
    <button class="btn gg" data-act="google"><svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>الدخول بحساب جوجل</button>
    <p class="err" id="a-err">${esc(st.msg)}</p>
    ${local ? `<p class="trial">هون ما في اتصال بالحسابات، فبتقدري تجربي التطبيق بس، والبيانات بتنحفظ على هاد الجهاز.</p><button class="btn ghost" data-act="trial">جربي بدون حساب</button>` : ''}
  </div>
  <p class="mut small">أول مرة بتدخلي بيتعمل حسابك لحاله.</p>
  </div>`;
}

function vSetup() {
  const d = st.draft, s = st.setupStep;
  const steps = `<div class="steps4">${[0, 1, 2].map(i => `<i class="${i <= s ? 'on' : ''}"></i>`).join('')}</div>`;
  if (s === 0) return `<div class="pad">${steps}<h2>أهلا ${esc(d.name)}، شو هدفك؟</h2><p class="mut">اختاري هدف واحد، وبنرتبلك الخطة على أساسه. بتقدري تغيريه بأي وقت.</p>
    ${D.goals.map(g => `<button class="opt${d.goal === g.id ? ' on' : ''}" data-act="goal" data-g="${g.id}"><span class="oi">${ic(g.i, 22)}</span><span class="ot"><b>${g.n}</b><small>${g.d}</small></span><span class="radio"></span></button>`).join('')}
    <button class="btn" data-act="step" data-s="1" ${d.goal ? '' : 'disabled'}>التالي</button></div>`;
  if (s === 1) return `<div class="pad">${steps}<h2>شوية معلومات عنك</h2><p class="mut">بنحسب منها السعرات والبروتين المناسبين إلك.</p>
    <form id="bodyf" class="form"><div class="grid2">
    <label>العمر<input id="b-age" type="number" inputmode="numeric" min="12" max="90" value="${esc(d.age || '')}" required></label>
    <label>الطول (سم)<input id="b-h" type="number" inputmode="decimal" min="120" max="210" value="${esc(d.height || '')}" required></label>
    <label>الوزن الحالي (كغ)<input id="b-w" type="number" inputmode="decimal" step="0.1" min="30" max="250" value="${esc(d.weight || '')}" required></label>
    <label>الوزن الهدف (كغ)<input id="b-t" type="number" inputmode="decimal" step="0.1" min="30" max="250" value="${esc(d.target || '')}"></label></div>
    <label>نشاطك اليومي<select id="b-act">${D.activity.map(a => `<option value="${a.id}" ${+d.activity === a.id ? 'selected' : ''}>${a.n}</option>`).join('')}</select></label>
    <p class="err" id="b-err"></p>
    <div class="row2"><button type="button" class="btn ghost" data-act="step" data-s="0">رجوع</button><button class="btn" type="submit">التالي</button></div></form></div>`;
  return `<div class="pad">${steps}<h2>اختاري ثيمك</h2><p class="mut">كل حساب إله ثيمه، وبتقدري تغيريه من حسابي.</p>${themeGrid(d.theme)}
    <div class="row2"><button class="btn ghost" data-act="step" data-s="1">رجوع</button><button class="btn" data-act="finish">يلا نبلش</button></div></div>`;
}
const themeGrid = cur => `<div class="themes">${D.themes.map(t => `<button class="th${cur === t.id ? ' on' : ''}" data-act="theme" data-t="${t.id}" aria-label="ثيم ${t.n}"><span class="thp" style="background:${t.bg}"><i style="background:${t.a}"></i><i style="background:${t.b}"></i><s style="background:${t.a}"></s></span><span>${t.n}</span></button>`).join('')}</div>`;

function vHome() {
  const p = st.profile, day = st.day, t = targets(p), w = planToday(p), wk = planKey(p), tot = dayTotals(day), list = checklist(p, day);
  const done = list.filter(i => i.done).length, lastMood = day.moods[day.moods.length - 1];
  const tip = { lose: 'فطور فيه بروتين بيخليكي تجوعي أقل لآخر النهار', gain: 'زيدي سناك بين الوجبات، مثلا لبن مع تمر', recomp: 'خلي بكل وجبة مصدر بروتين', maintain: 'حافظي على المي والمشي اليومي' }[p.goal];
  return `${top(`${greet()} يا ${esc(p.name)}`, dateLine())}<main class="pad scroll">
  ${installBanner()}
  <div class="pills">${lastMood ? `<button class="pill" data-act="mood">${face(lastMood.v, 18)} مودك: ${D.moods[lastMood.v - 1].n}</button>` : `<button class="pill" data-act="mood">${ic('smile', 14)} سجلي مودك</button>`}<span class="pill">${ic('flame', 14)} ${fmt(tot.k)} من ${fmt(t.kcal)} سعرة</span>${(() => { const ci = p.cycle && cycleInfo(p.cycle); return ci ? `<button class="pill" data-act="nav" data-to="cycle">${ic('heart', 14)} ${ci.phase === 'period' ? 'يوم ' + ci.cd + ' من الدورة' : ci.toNext > 0 ? 'الدورة بعد ' + ci.toNext + ' يوم' : ci.toNext === 0 ? 'الدورة متوقعة اليوم' : 'الدورة متأخرة'}</button>` : ''; })()}</div>
  <section class="hero"><small>أهم إشي اليوم</small><h2>${wk === 'rest' ? 'يوم راحة' : 'يوم ' + w.n}</h2><p>${w.min ? `${w.min} دقيقة: ${w.d}` : w.d}</p><div class="hr">${wk === 'rest' ? '' : `<button class="btn sm dark" data-act="nav" data-to="workout">ابدئي التمرين</button>`}<span>${tip}</span></div></section>
  <div class="rings">
    <button class="rc" data-act="water">${ring(day.water / t.water, '#3FA9F5', 'drop')}<b>${day.water} / ${t.water}</b><small>كاسات مي · اكبسي لتزيدي</small></button>
    <button class="rc" data-act="nav" data-to="workout">${ring(day.steps / t.steps, 'var(--d)', 'steps')}<b>${fmt(day.steps)}</b><small>خطوة من ${fmt(t.steps)}</small></button>
    <button class="rc" data-act="nav" data-to="workout">${ring(w.min ? exMinutes(p, day) / w.min : (exMinutes(p, day) > 0 ? 1 : 0), '#F07A3A', 'gym')}<b>${exMinutes(p, day)}${w.min ? ' / ' + w.min : ''}</b><small>دقيقة رياضة</small></button>
    <button class="rc" data-act="nav" data-to="meals">${ring(tot.k / t.kcal, '#E0B400', 'food')}<b>${fmt(tot.k)}</b><small>سعرة من ${fmt(t.kcal)}</small></button>
  </div>
  <div class="sec"><b>تشيك ليست اليوم</b><button class="link" data-act="nav" data-to="checklist">${done} من ${list.length} · شوفي الكل</button></div>
  <div class="card list">${list.filter(i => !i.done).slice(0, 4).map(chk).join('') || `<p class="mut center">خلّصتي كل إشي اليوم، يعطيكي العافية</p>`}</div>
  <div class="quick">${[['nav', 'meals', 'food', 'سجلي أكل'], ['water', '', 'drop', 'كاسة مي'], ['mood', '', 'smile', 'مودي'], ['nav', 'workout', 'steps', 'خطواتي']].map(([a, to, i, l]) => `<button data-act="${a}" ${to ? `data-to="${to}"` : ''}>${ic(i, 20)}<small>${l}</small></button>`).join('')}</div>
  </main>${tabs('home')}`;
}

function vChecklist() {
  const list = checklist(st.profile, st.day), done = list.filter(i => i.done).length;
  return `${top('تشيك ليست اليوم', dateLine())}<main class="pad scroll">
  <div class="cprog"><div><b>${done} من ${list.length}</b><small>${done === list.length ? 'خلّصتي كل إشي، برافو' : done >= list.length / 2 ? 'خلّصتي أكثر من النص، كملي' : 'يلا خطوة خطوة'}</small></div><div class="bt big"><i style="width:${list.length ? done / list.length * 100 : 0}%;background:var(--d)"></i></div></div>
  ${GROUPS.map(([g, n, i, c]) => { const its = list.filter(x => x.g === g); if (!its.length && g !== 'mine') return ''; return `<section class="cg"><div class="cgh"><span class="cgi" style="background:${c}">${ic(i, 16, '#1F2A16')}</span><b>${n}</b><small>${its.filter(x => x.done).length} من ${its.length}</small></div>${its.map(x => chk(x) + (x.custom ? `<button class="del" data-act="deltask" data-id="${x.custom}" aria-label="احذفي المهمة">احذفي</button>` : '')).join('')}${g === 'mine' ? `<form id="taskf" class="addrow"><input id="t-n" placeholder="زيدي مهمة إلك، مثلا حبة فيتامين" maxlength="60"><button class="btn sm" type="submit">${ic('plus', 16)}</button></form>` : ''}</section>`; }).join('')}
  <p class="mut small center">الأشياء اللي إلها علاقة بالأكل والمي والخطوات والتمرين بتتأشر لحالها لما تسجليها.</p>
  </main>${tabs('checklist')}`;
}

function vMeals() {
  const p = st.profile, day = st.day, t = targets(p), tot = dayTotals(day);
  return `${top('وجبات اليوم', dateLine())}<main class="pad scroll">
  <div class="card tot"><div class="kbig"><b>${fmt(tot.k)}</b><small>سعرة من ${fmt(t.kcal)}</small></div><div class="macros">${bar('بروتين', tot.p, t.prot, 'var(--d)', 'غ')}${bar('كربوهيدرات', tot.c, t.carbs, '#E0B400', 'غ')}${bar('دهون', tot.f, t.fat, '#F07A3A', 'غ')}</div></div>
  ${D.meals.map(m => { const list = day.meals[m.id], mt = mealTotals(list); const names = list.map(foodName).join('، ');
    return `<section class="meal${list.length ? '' : ' empty'}"><div class="mh"><div><b>${m.n}</b><small>${m.t}</small></div><span class="kc">${list.length ? fmt(mt.k) + ' سعرة' : 'لسا ما سجلتي'}</span></div>${list.length ? `<p>${names}</p>` : ''}<div class="ma"><button class="btn sm ${list.length ? 'ghost' : ''}" data-act="nav" data-to="meal-${m.id}">${list.length ? 'تعديل' : 'اختاري شو أكلتي'}</button></div></section>`; }).join('')}
  <p class="mut small center">السعرات تقريبية، للمتابعة العامة.</p>
  </main>${tabs('meals')}`;
}

function vMeal(mid) {
  const m = D.meals.find(x => x.id === mid) || D.meals[0], list = st.day.meals[m.id], mt = mealTotals(list);
  const q = id => list.find(it => it.id === id)?.q || 0;
  const chip = f => { const n = q(f.id), st1 = stepOf(f), nm = esc(f.n), un = esc(f.u);
    if (n) return `<span class="fo on"><button data-act="qty" data-id="${f.id}" data-d="-${st1}" aria-label="قللي ${nm}">−</button><span>${nm}</span><b>${r1(n)} ${un}</b><button data-act="qty" data-id="${f.id}" data-d="${st1}" aria-label="زيدي ${nm}">+</button></span>`;
    return `<button class="fo" data-act="qty" data-id="${f.id}" data-d="1"><i>+</i><span>${nm}</span><small>${fmt(f.k)} · ${un}</small></button>${st.editMine && f.mine ? `<button class="fodel" data-act="delmine" data-id="${f.id}" aria-label="احذفي ${nm} من أكلاتي">×</button>` : ''}`; };
  const mine = myFoods().filter(f => (f.m || 'bsld').includes(m.id));
  const mineSec = mine.length ? `<section class="cat"><div class="cath"><span class="cdot" style="background:var(--d)"></span><b>أكلاتي</b><button class="lnk" data-act="editmine">${st.editMine ? 'خلصت' : 'تعديل'}</button></div><div class="fos">${mine.map(chip).join('')}</div></section>` : '';
  const cats = D.cats.map(c => { const fs = D.foods.filter(f => f.cat === c.id && f.m.includes(m.id)); if (!fs.length) return '';
    return `<section class="cat"><div class="cath"><span class="cdot" style="background:${c.c}"></span><b>${c.n}</b></div><div class="fos">${fs.map(chip).join('')}</div></section>`; }).join('');
  const custom = list.filter(it => it.x);
  const mealChecks = D.meals.map(x => `<label class="mc"><input type="checkbox" name="cm" value="${x.id}" ${x.id === m.id ? 'checked' : ''}><span>${x.n.replace('ال', '')}</span></label>`).join('');
  return `${top('شو أكلتي؟', 'اختاري من الخيارات', 'meals')}<main class="pad scroll nt">
  <div class="seg">${D.meals.map(x => `<button class="${x.id === m.id ? 'on' : ''}" data-act="nav" data-to="meal-${x.id}">${x.n.replace('ال', '')}</button>`).join('')}</div>
  <details class="other" id="addmine"${st.openAdd ? ' open' : ''}><summary>${ic('plus', 18)} ضيفي أكلة من عندك (مثلا كوب شاي)</summary>
  <form id="minef" class="form"><label>اسم الأكلة<input id="c-n" maxlength="40" required placeholder="مثلا كوب شاي بحليب"></label>
  <div class="grid2"><label>الوحدة<input id="c-u" maxlength="20" required placeholder="كوب، حبة، صحن" value="كوب"></label><label>سعرات الوحدة<input id="c-k" type="number" inputmode="numeric" min="0" max="3000" required placeholder="مثلا 60"></label></div>
  <label>بروتين بالوحدة (غ) اختياري<input id="c-p" type="number" inputmode="decimal" min="0" max="200"></label>
  <div class="lab">تطلع بأي وجبة؟</div><div class="mcs">${mealChecks}</div>
  <p class="mut small">بتنحفظ بـ «أكلاتي» وبتلاقيها كل يوم، وبتزيدي وبتقللي الكمية بـ + و −.</p>
  <button class="btn sm" type="submit">ضيفيها</button></form></details>
  ${mineSec}
  ${cats}
  ${custom.length ? `<section class="cat"><div class="cath"><span class="cdot" style="background:#6B7560"></span><b>إشي تاني</b></div>${custom.map(it => `<div class="cx"><span>${esc(it.n)}</span><small>${fmt(it.k)} سعرة${it.p ? ' · ' + r1(it.p) + 'غ بروتين' : ''}</small><button data-act="delx" data-i="${list.indexOf(it)}" aria-label="احذفي">×</button></div>`).join('')}</section>` : ''}
  <button class="addlow" data-act="openadd">${ic('plus', 18)} مش لاقية أكلتك؟ ضيفيها</button>
  ${(st.day.photos || []).filter(x => x.meal === m.id).length ? `<div class="thumbs mt">${st.day.photos.filter(x => x.meal === m.id).map(x => thumb(x.id) + `<button class="xb tdel" data-act="delphoto" data-id="${x.id}" aria-label="احذفي الصورة">×</button>`).join('')}</div>` : ''}
  ${photoBtn('meal', 'صوري أكلتك (بتنحفظ بالأرشيف)')}
  <div class="card sum"><div><small>مجموع ${m.n}</small><b>${fmt(mt.k)} سعرة</b></div><div><small>بروتين</small><b>${r1(mt.p)}غ</b></div><div><small>كربوهيدرات</small><b>${r0(mt.c)}غ</b></div></div>
  <button class="btn" data-act="nav" data-to="meals">خلصت، رجوع للوجبات</button>
  </main>`;
}

function vWorkout() {
  const p = st.profile, day = st.day, t = targets(p), now = new Date(), plan = D.plans[p.goal] || D.plans.lose, w = planToday(p), wk = planKey(p);
  const order = [6, 0, 1, 2, 3, 4, 5]; // السبت أول الأسبوع
  return `${top('الرياضة', 'خطة الأسبوع حسب هدفك')}<main class="pad scroll">
  <div class="week">${order.map(i => `<div class="wd ${i === now.getDay() ? 'today' : ''}"><small>${D.dayNames[i].replace('ال', '')}</small><b>${D.workouts[plan[i]].n}</b></div>`).join('')}</div>
  <section class="card"><div class="mh"><div><b>اليوم: ${w.n}</b><small>${w.min ? w.min + ' دقيقة · ' + w.d : w.d}</small></div>${w.kcal ? `<span class="kc">~ ${w.kcal} سعرة</span>` : ''}</div>
  <div class="list">${w.ex.map((e, i) => { const d = day.workout.done.includes(i); return `<button class="ck${d ? ' done' : ''}" data-act="ex" data-i="${i}"><span class="box">${d ? ic('check', 14, '#1F2A16') : ''}</span><span class="ckt">${e}</span></button>`; }).join('')}</div></section>
  <section class="card"><b>لعبتي إشي تاني؟</b><p class="mut small">مثلا مشي بدل التمرين، أو رياضة زيادة</p>
  ${day.workout.extra.map((e, i) => `<div class="cx"><span>${esc(e.n)}</span><small>${e.min} دقيقة</small><button data-act="delextra" data-i="${i}" aria-label="احذفي">×</button></div>`).join('')}
  <form id="extraf" class="addrow"><input id="e-n" placeholder="شو لعبتي؟" maxlength="40" required><input id="e-m" type="number" inputmode="numeric" min="1" max="300" placeholder="دقايق" required class="short"><button class="btn sm" type="submit">${ic('plus', 16)}</button></form></section>
  <section class="card steps">${ring(day.steps / t.steps, 'var(--d)', 'steps', 74, 8)}<div class="grow"><b>${fmt(day.steps)} خطوة</b><small>هدفك ${fmt(t.steps)}${day.steps < t.steps ? ` · ضايلك تقريبا ${r0((t.steps - day.steps) / 100)} دقيقة مشي` : ' · وصلتي هدفك'}</small>
  <form id="stepsf" class="addrow"><input id="s-n" type="number" inputmode="numeric" min="0" max="100000" placeholder="كم خطوة مشيتي اليوم؟ (من عداد الجوال)" required><button class="btn sm" type="submit">حفظ</button></form></div></section>
  <p class="mut small center">إذا عندك ألم أو حالة صحية، اسألي دكتورة أو مدربة قبل التمارين.</p>
  </main>${tabs('workout')}`;
}

function vSettings() {
  const p = st.profile, t = targets(p);
  return `${top('حسابي', esc(st.user.email?.endsWith('users.rashiqa.app') ? st.user.email.split('@')[0] : st.user.email || ''))}<main class="pad scroll">
  ${installCard()}
  <section class="card"><b>أهدافك اليومية</b><div class="grid3 mt"><div class="field"><small>سعرات</small><b>${fmt(t.kcal)}</b></div><div class="field"><small>بروتين</small><b>${t.prot}غ</b></div><div class="field"><small>خطوات</small><b>${fmt(t.steps)}</b></div></div><p class="mut small">محسوبة من وزنك وطولك وعمرك ونشاطك وهدفك. أرقام تقريبية.</p></section>
  <form id="profilef" class="card form"><b>معلوماتك</b>
    <label>اسمك<input id="p-name" value="${esc(p.name)}" maxlength="30" required></label>
    <label>هدفك<select id="p-goal">${D.goals.map(g => `<option value="${g.id}" ${p.goal === g.id ? 'selected' : ''}>${g.n}</option>`).join('')}</select></label>
    <div class="grid2"><label>العمر<input id="p-age" type="number" inputmode="numeric" value="${esc(p.age)}" min="12" max="90"></label><label>الطول (سم)<input id="p-h" type="number" inputmode="decimal" value="${esc(p.height)}" min="120" max="210"></label>
    <label>الوزن (كغ)<input id="p-w" type="number" inputmode="decimal" step="0.1" value="${esc(p.weight)}" min="30" max="250"></label><label>الوزن الهدف<input id="p-t" type="number" inputmode="decimal" step="0.1" value="${esc(p.target)}" min="30" max="250"></label></div>
    <label>نشاطك اليومي<select id="p-act">${D.activity.map(a => `<option value="${a.id}" ${+p.activity === a.id ? 'selected' : ''}>${a.n}</option>`).join('')}</select></label>
    <label>هدف الخطوات<input id="p-steps" type="number" inputmode="numeric" value="${esc(p.stepsGoal || 8000)}" min="1000" max="30000" step="500"></label>
    <button class="btn" type="submit">حفظ التعديلات</button></form>
  <section class="card"><b>الثيم والألوان</b>${themeGrid(p.theme)}</section>
  <button class="btn ghost" data-act="signout">${ic('logout', 18)} تسجيل الخروج</button>
  <p class="mut small center">${S.mode === 'local' ? 'نسخة تجربة: البيانات محفوظة على هاد الجهاز بس.' : 'بياناتك محفوظة بحسابك، وبترجعلك من أي جهاز.'}</p>
  </main>${tabs('account')}`;
}

function vSoon(name) {
  return `${top(name, 'جاي بالمرحلة الجاية')}<main class="pad scroll"><div class="soon">${mascot(110)}<h2>${name}</h2><p>هاد القسم جاي بالمرحلة الجاية من بناء رشيقة.</p><button class="btn" data-act="nav" data-to="home">رجوع للرئيسية</button></div></main>${tabs('')}`;
}


// ---------- cycle (الدورة الشهرية) ----------
const kd = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const dayDiff = (a, b) => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5);
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const shortDate = d => `${d.getDate()} ${D.months[d.getMonth()]}`;
const SYMS = ['تقلصات', 'انتفاخ', 'صداع', 'حب شباب', 'وجع ظهر', 'جوع زيادة', 'تعب', 'عصبية', 'طاقة عالية', 'عادي'];
function cycleInfo(c, today = new Date()) {
  const starts = [...(c.starts || [])].sort(); if (!starts.length) return null;
  const gaps = []; for (let i = 1; i < starts.length; i++) { const g = dayDiff(kd(starts[i - 1]), kd(starts[i])); if (g >= 18 && g <= 50) gaps.push(g); }
  const recent = gaps.slice(-6), len = recent.length ? r0(recent.reduce((a, b) => a + b, 0) / recent.length) : (+c.len || 28);
  const per = +c.per || 5, last = kd(starts[starts.length - 1]), cd = dayDiff(last, today) + 1;
  const next = addDays(last, len), toNext = dayDiff(today, next), ovu = len - 14;
  let phase = 'mid';
  if (cd <= per) phase = 'period'; else if (cd >= ovu - 4 && cd <= ovu + 1) phase = 'fertile'; else if (cd > len - 7 && cd <= len) phase = 'pms'; else if (cd > len) phase = 'late'; else if (cd < ovu - 4) phase = 'follicular'; else phase = 'luteal';
  return { starts, len, per, last, cd, next, toNext, ovu, phase, fromAvg: recent.length };
}
const PHASE = {
  period: ['أيام الدورة', 'ريحي حالك، المشي والتمطيط الخفيف بيساعدوا على التقلصات. اشربي مي ودفّي بطنك.'],
  follicular: ['بعد الدورة', 'الطاقة بترجع تعلى بهالأيام، وقت منيح للتمارين الأقوى.'],
  fertile: ['الإباضة المتوقعة', 'بهالأيام الطاقة غالبا عالية، وقت ممتاز لتمارين القوة.'],
  luteal: ['النص التاني من الدورة', 'ممكن يزيد الجوع شوي، خلي السناك بروتين أو فاكهة.'],
  pms: ['قبل الدورة', 'بأسبوع ما قبل الدورة ممكن يطلع الوزن 1 لـ 2 كغ مي، فما تقلقي. قللي الملح والسكر.'],
  late: ['الدورة متأخرة', 'التأخير البسيط بيصير من التوتر أو قلة النوم. إذا تأخرت كتير أو تكرر، استشيري دكتورة.']
};
function vCycle() {
  const c = st.profile.cycle || {}, info = cycleInfo(c), sym = st.day.cycleSym || [];
  const head = top('الدورة الشهرية', 'خاصة بحسابك وما حدا بيشوفها');
  const symSec = `<div class="sec"><b>شو حاسة اليوم؟</b></div><div class="chips">${SYMS.map(t => `<button class="chip${sym.includes(t) ? ' on' : ''}" data-act="csym" data-t="${t}">${t}</button>`).join('')}</div>`;
  const note = `<p class="mut small center">الحساب تقريبي للمتابعة بس، وما بينفع كوسيلة لمنع الحمل. إذا عندك ألم قوي أو الدورة متأخرة كتير، استشيري دكتورة.</p>`;
  if (!info || st.cycleEdit) {
    return `${head}<main class="pad scroll">
    <section class="card"><b>${info ? 'عدّلي معلومات دورتك' : 'خلينا نحسبلك دورتك'}</b><p class="mut small">حطي أول يوم من آخر دورة، وكم يوم عادة بين دورة ودورة.</p>
    <form id="cyclef" class="form"><label>أول يوم من آخر دورة<input id="cy-d" type="date" required max="${todayKey()}" value="${info ? info.starts[info.starts.length - 1] : ''}"></label>
    <div class="grid2"><label>طول الدورة (يوم)<input id="cy-l" type="number" inputmode="numeric" min="18" max="50" value="${c.len || 28}" required></label><label>كم يوم بتنزل<input id="cy-p" type="number" inputmode="numeric" min="1" max="10" value="${c.per || 5}" required></label></div>
    <p class="mut small">إذا مش متأكدة، خلي 28 و5، وبتتظبط لحالها كل ما تسجلي دورة جديدة.</p>
    <button class="btn" type="submit">احسبيلي</button>${info ? `<button class="btn ghost" type="button" data-act="cycleedit">إلغاء</button>` : ''}</form></section>
    ${note}</main>${tabs('')}`;
  }
  const { len, per, cd, next, toNext, ovu, phase } = info, n = Math.max(len, Math.min(cd, 50));
  const R = 112, cx = 140, cy = 140, dots = [];
  for (let i = 1; i <= n; i++) {
    const a = -Math.PI / 2 + (i - 1) / n * Math.PI * 2, x = cx + R * Math.cos(a), y = cy + R * Math.sin(a);
    const col = i <= per ? '#E8508A' : (i >= ovu - 4 && i <= ovu + 1) ? '#9BD33A' : (i > len - 7 && i <= len) ? '#FFC2D6' : i > len ? '#C9C2B0' : 'var(--line)';
    const isT = i === cd;
    dots.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${isT ? 14 : 9.5}" fill="${col}" ${isT ? 'stroke="#1F2A16" stroke-width="3"' : ''}/>`);
  }
  const ring = `<svg class="cring" viewBox="0 0 280 280" role="img" aria-label="اليوم ${cd} من ${len}">${dots.join('')}<text x="140" y="118" text-anchor="middle" class="cr1">اليوم</text><text x="140" y="160" text-anchor="middle" class="cr2">${cd}</text><text x="140" y="188" text-anchor="middle" class="cr3">من ${len}</text></svg>`;
  const nextTxt = toNext > 0 ? `بعد ${toNext} يوم · ${shortDate(next)}` : toNext === 0 ? `متوقعة اليوم · ${shortDate(next)}` : `متأخرة ${-toNext} يوم`;
  const ovD = addDays(info.last, ovu - 1);
  const hist = info.starts.slice(-6).reverse();
  const todayIsStart = info.starts.includes(todayKey());
  return `${head}<main class="pad scroll">
  <div class="cwrap">${ring}</div>
  <div class="cleg"><span><i style="background:#E8508A"></i>الدورة</span><span><i style="background:#9BD33A"></i>الإباضة المتوقعة</span><span><i style="background:#FFC2D6"></i>قبل الدورة</span></div>
  <div class="grid2 cst"><div class="card"><small>الدورة الجاية تقريبا</small><b>${nextTxt}</b></div><div class="card"><small>طول دورتك</small><b>${len} يوم${info.fromAvg ? ` · معدل آخر ${info.fromAvg + 1} دورات` : ''}</b></div></div>
  <div class="card"><small>الإباضة المتوقعة</small><b>${shortDate(addDays(ovD, -4))} لـ ${shortDate(addDays(ovD, 1))}</b></div>
  ${symSec}
  <div class="ctip">${ic('heart', 20)}<p><b>${PHASE[phase][0]}:</b> ${PHASE[phase][1]}</p></div>
  ${todayIsStart ? `<button class="btn ghost" data-act="cundo">بلشت اليوم؟ لا، ألغي</button>` : `<button class="btn" data-act="cstart">بلشت دورتي اليوم</button>`}
  <details class="other"><summary>${ic('cal', 18)} بلشت بيوم تاني؟ سجلي التاريخ</summary><form id="cpastf" class="addrow"><input id="cp-d" type="date" required max="${todayKey()}"><button class="btn sm" type="submit">حفظ</button></form></details>
  <section class="card"><div class="mh"><b>دوراتك المسجلة</b><button class="lnk" data-act="cycleedit">تعديل المعلومات</button></div>${hist.map(k => `<div class="cx"><span>${shortDate(kd(k))} ${kd(k).getFullYear()}</span><button data-act="cdel" data-k="${k}" aria-label="احذفي هاد التاريخ">×</button></div>`).join('')}</section>
  ${note}</main>${tabs('')}`;
}


// ---------- phase 2: shared helpers ----------
const D2 = window.SLIM_DATA2;
const C = {}, CL = {}, DC = {}, MC = {};
const sortRows = rows => rows.sort((a, b) => ((a.date || '') + (a.at || 0)).localeCompare((b.date || '') + (b.at || 0), 'en'));
function need(name) {
  if (C[name]) return C[name];
  if (!CL[name]) { CL[name] = 1; S.list(st.user.uid, name).then(x => { C[name] = sortRows(x); }).catch(() => { C[name] = []; }).finally(() => { CL[name] = 0; render(); }); }
  return null;
}
function resetCaches() { for (const o of [C, CL, DC, MC]) for (const k in o) delete o[k]; }
const loadingView = (t, sub) => `${top(t, sub)}<main class="pad scroll"><p class="mut center" style="margin-top:40px">لحظة، عم نجيب بياناتك…</p></main>${tabs('')}`;
const newId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const dLabel = k => { const d = kd(k); return `${d.getDate()} ${D.months[d.getMonth()]}`; };
function getDayCached(key) {
  if (key === todayKey()) return st.day;
  return key in DC ? DC[key] : undefined;
}
function needDays(keys) {
  const miss = keys.filter(k => k !== todayKey() && !(k in DC));
  if (!miss.length) return keys.map(getDayCached);
  if (!CL['days:' + miss[0]]) { CL['days:' + miss[0]] = 1; Promise.all(miss.map(k => S.getDay(st.user.uid, k).then(d => { DC[k] = d ? normDay(d) : null; }).catch(() => { DC[k] = null; }))).finally(() => { delete CL['days:' + miss[0]]; render(); }); }
  return null;
}
function normDay(d) { const x = Object.assign(emptyDay(), d || {}); x.meals = Object.assign(emptyDay().meals, x.meals || {}); x.workout = Object.assign({ done: [], extra: [] }, x.workout || {}); return x; }
async function putMedia(type, data) { const id = newId('m'); await S.put(st.user.uid, 'media', id, { type, data, at: Date.now() }); MC[id] = data; return id; }
function hydrateMedia() {
  document.querySelectorAll('[data-mid]').forEach(el => {
    const id = el.dataset.mid; if (!id || el.dataset.done) return; el.dataset.done = '1';
    const set = v => { if (!v) return; if (el.tagName === 'AUDIO') el.src = v; else el.src = v; };
    if (MC[id]) set(MC[id]); else S.get(st.user.uid, 'media', id).then(m => { if (m) { MC[id] = m.data; set(m.data); } }).catch(() => { });
  });
}
async function fileToJpeg(file, max = 1000, q = 0.72) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
    const sc = Math.min(1, max / Math.max(img.width, img.height)), cv = document.createElement('canvas');
    cv.width = Math.round(img.width * sc); cv.height = Math.round(img.height * sc);
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    let out = cv.toDataURL('image/jpeg', q); if (out.length > 700000) out = cv.toDataURL('image/jpeg', 0.5);
    return out;
  } finally { URL.revokeObjectURL(url); }
}
const photoBtn = (target, label) => `<label class="photob">${ic('cam', 18)}<span>${label}</span><input type="file" accept="image/*" data-photo="${target}" hidden></label>`;
const thumb = id => `<img class="thumb" data-mid="${id}" data-act="viewimg" data-id="${id}" alt="صورة">`;
function lineChart(pts, o = {}) {
  if (!pts.length) return '';
  const W = 320, H = o.h || 150, pl = 24, pr = 24, pt = 22, pb = 26;
  const vs = pts.map(p => p.v).concat(o.band ? o.band.filter(x => x != null) : []).concat(o.extra ? [o.extra.v] : []);
  let lo = Math.min(...vs), hi = Math.max(...vs); if (hi - lo < 1e-6) { hi += 1; lo -= 1; } const pad = (hi - lo) * 0.15; lo -= pad; hi += pad;
  const n = pts.length + (o.extra ? 1 : 0), X = i => n === 1 ? W / 2 : pl + i * (W - pl - pr) / (n - 1), Y = v => pt + (hi - v) / (hi - lo) * (H - pt - pb);
  const xs = i => W - X(i); // right to left for RTL
  const band = o.band && o.band[0] != null && o.band[1] != null ? `<rect x="0" y="${Y(o.band[1]).toFixed(1)}" width="${W}" height="${Math.max(2, Y(o.band[0]) - Y(o.band[1])).toFixed(1)}" fill="#DFF3C4" opacity=".7"/>` : '';
  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${xs(i).toFixed(1)} ${Y(p.v).toFixed(1)}`).join(' ');
  const dots = pts.map((p, i) => `<circle cx="${xs(i).toFixed(1)}" cy="${Y(p.v).toFixed(1)}" r="4.5" fill="var(--a)" stroke="#1F2A16" stroke-width="1.5"/><text x="${xs(i).toFixed(1)}" y="${(Y(p.v) - 9).toFixed(1)}" text-anchor="middle" class="chv">${r1(p.v)}</text>`).join('');
  const labs = pts.map((p, i) => (pts.length <= 6 || i === 0 || i === pts.length - 1 || i % Math.ceil(pts.length / 5) === 0) ? `<text x="${xs(i).toFixed(1)}" y="${H - 6}" text-anchor="middle" class="chl">${p.l}</text>` : '').join('');
  const ex = o.extra ? (() => { const i = pts.length, x0 = xs(i - 1), y0 = Y(pts[i - 1].v), x1 = xs(i), y1 = Y(o.extra.v); return `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)} L${x1.toFixed(1)} ${y1.toFixed(1)}" stroke="var(--d)" stroke-width="2.5" stroke-dasharray="5 5" fill="none"/><circle cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="5" fill="#fff" stroke="var(--d)" stroke-width="2"/><text x="${x1.toFixed(1)}" y="${H - 6}" text-anchor="middle" class="chl">${o.extra.l}</text>`; })() : '';
  return `<svg class="lchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${o.label || 'رسم'}">${band}<path d="${path}" stroke="var(--d)" stroke-width="2.5" fill="none" stroke-linejoin="round"/>${ex}${dots}${labs}</svg>`;
}
const spark = (vals, color = 'var(--d)') => { if (vals.length < 2) return ''; const lo = Math.min(...vals), hi = Math.max(...vals) || 1, rg = hi - lo || 1; const pts = vals.map((v, i) => `${(70 - i * 70 / (vals.length - 1)).toFixed(1)},${(22 - (v - lo) / rg * 18).toFixed(1)}`).join(' '); return `<svg width="72" height="26" viewBox="0 0 72 26" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round"/></svg>`; };
const delBtn = (act, id, label = 'احذفي') => `<button class="xb" data-act="${act}" data-id="${id}" aria-label="${label}">×</button>`;
const healthNote = t => `<p class="mut small center">${t}</p>`;

// ---------- اقترحيلي أكلة ----------
function vSuggest() {
  const p = st.profile, have = p.pantry || ['دجاج', 'كوسا', 'بندورة', 'لبن', 'بصل'], meal = st.sugMeal || (new Date().getHours() < 11 ? 'b' : new Date().getHours() < 17 ? 'l' : 'd');
  const t = targets(p), tot = dayTotals(st.day), left = Math.max(0, t.kcal - tot.k), protLeft = Math.max(0, t.prot - tot.p);
  const mealsLeft = D.meals.filter(m => !(st.day.meals[m.id] || []).length).length || 1;
  const aim = left / mealsLeft;
  let rs = D2.recipes.filter(r => r.m.includes(meal)).map(r => ({ r, sc: r.i.filter(x => have.includes(x)).length }));
  if (have.length) rs = rs.filter(x => x.sc > 0);
  rs.sort((a, b) => (b.sc / b.r.i.length) - (a.sc / a.r.i.length) || Math.abs(a.r.k - aim) - Math.abs(b.r.k - aim));
  const seed = (st.sugSeed || 0) * 3, shown = rs.length ? [0, 1, 2].map(i => rs[(seed + i) % rs.length]).filter((x, i, a) => a.indexOf(x) === i) : [];
  const mname = D.meals.find(m => m.id === meal).n;
  return `${top('اقترحيلي أكلة', 'من المكونات اللي عندك')}<main class="pad scroll">
  <div class="sec"><b>شو عندك بالبيت؟</b>${have.length ? `<button class="link" data-act="sugclear">امسحي الكل</button>` : ''}</div>
  <div class="chips">${have.map(x => `<button class="chip on" data-act="sugrm" data-t="${esc(x)}">${esc(x)} ×</button>`).join('')}<button class="chip dash" data-act="sugadd">${st.sugAdd ? 'خلصت' : '+ زيدي'}</button></div>
  ${st.sugAdd ? `<div class="chips ingall">${D2.ING.filter(x => !have.includes(x)).map(x => `<button class="chip" data-act="sugpick" data-t="${x}">${x}</button>`).join('')}</div>` : ''}
  <div class="seg mt">${D.meals.map(x => `<button class="${x.id === meal ? 'on' : ''}" data-act="sugmeal" data-m="${x.id}">${x.n.replace('ال', '')}</button>`).join('')}</div>
  <p class="mut small">ضايلك اليوم ${fmt(left)} سعرة و${r0(protLeft)}غ بروتين تقريبا</p>
  ${shown.length ? shown.map(({ r }) => { const miss = r.i.filter(x => !have.includes(x)); return `<section class="card sug"><div class="sugh"><span class="sugi">${ic('food', 22)}</span><div class="grow"><b>${r.n}</b><small class="kc">${r.k} سعرة · ${r.p}غ بروتين · ${r.t} دقيقة</small></div></div><p class="small">${r.h}</p>${miss.length ? `<p class="mut small">ناقصك: ${miss.join('، ')}</p>` : ''}<button class="btn sm ghost" data-act="sugeat" data-n="${esc(r.n)}" data-k="${r.k}" data-p="${r.p}">أكلتها، سجليها بوجبة ${mname}</button></section>`; }).join('') : `<div class="card"><p class="mut center">ما لقيت أكلة لـ${mname} من هالمكونات. زيدي مكونات تانية أو غيري الوجبة.</p></div>`}
  ${rs.length > 3 ? `<button class="btn ghost" data-act="sugmore">اقترحي غيرهم</button>` : ''}
  ${healthNote('السعرات تقريبية حسب حصة وحدة.')}
  </main>${tabs('meals')}`;
}

// ---------- القياسات والوزن ----------
function forecast(rows, p) {
  const ws = rows.filter(r => r.weight > 0); if (!ws.length) return null;
  const cur = ws[ws.length - 1].weight, target = +p.target || 0; if (!target || Math.abs(target - cur) < 0.3) return { cur, done: !!target };
  const dir = target < cur ? -1 : 1; let rate = null, src = 'plan';
  if (ws.length >= 2) { const x0 = kd(ws[0].date); const xs = ws.map(r => dayDiff(x0, kd(r.date))), ys = ws.map(r => r.weight); const span = xs[xs.length - 1] - xs[0];
    if (span >= 7) { const mx = xs.reduce((a, b) => a + b) / xs.length, my = ys.reduce((a, b) => a + b) / ys.length; let nu = 0, de = 0; xs.forEach((x, i) => { nu += (x - mx) * (ys[i] - my); de += (x - mx) ** 2; }); const sl = de ? nu / de : 0; if (sl * dir > 0.005) { rate = sl; src = 'real'; } } }
  if (rate === null) rate = dir * ({ lose: 0.4, gain: 0.25, recomp: 0.2, maintain: 0 }[p.goal] || 0.3) / 7;
  if (!rate) return { cur };
  const days = Math.min(730, Math.ceil((target - cur) / rate)), when = addDays(new Date(), days);
  const m1 = addDays(new Date(), 30), at1 = r1(cur + rate * 30);
  return { cur, target, days, when, rate, src, m1, at1 };
}
function vMeasures() {
  const rows = need('measures'); if (!rows) return loadingView('القياسات والوزن');
  const p = st.profile, ws = rows.filter(r => r.weight > 0), cur = ws.length ? ws[ws.length - 1].weight : +p.weight, first = ws.length ? ws[0].weight : +p.weight;
  const ch = r1(cur - first), fc = forecast(ws.length ? ws : [{ date: todayKey(), weight: +p.weight }], p);
  const pts = ws.slice(-10).map(r => ({ l: `${kd(r.date).getDate()}/${kd(r.date).getMonth() + 1}`, v: r.weight }));
  const mRows = rows.filter(r => D2.measureFields.some(f => r[f.k] > 0)), lastM = mRows[mRows.length - 1], prevM = mRows[mRows.length - 2];
  const last = rows[rows.length - 1];
  return `${top('القياسات والوزن', last ? 'آخر قياس: ' + dLabel(last.date) : 'سجلي أول قياس')}<main class="pad scroll">
  <section class="card"><div class="mh"><div><small class="mut">الوزن الحالي</small><b class="big">${r1(cur)} كغ</b></div>${ws.length > 1 && ch ? `<span class="tag ${ch < 0 ? 'g' : 'o'}">${ch < 0 ? 'نزلتي' : 'زدتي'} ${Math.abs(ch)} كغ</span>` : ''}</div>
  ${pts.length >= 2 ? lineChart(pts, { extra: fc && fc.days && fc.days < 400 ? { l: 'الهدف', v: fc.target } : null, label: 'الوزن مع الوقت' }) : `<p class="mut small">سجلي وزنك كل أسبوع، وبيطلعلك هون رسم لنزولك.</p>`}</section>
  ${fc && fc.days ? `<section class="card fc"><small>إذا كملتي هيك</small><b>بتوصلي تقريبا ${fc.at1} كغ بـ${shortDate(fc.m1)}</b><small>وبتوصلي هدفك ${r1(fc.target)} كغ بحدود ${D.months[fc.when.getMonth()]} ${fc.when.getFullYear()}</small><small class="mut">${fc.src === 'real' ? 'محسوبة من قياساتك.' : 'محسوبة من خطتك، وبتصير أدق لما تسجلي وزنك كم أسبوع.'} تقديرية بس.</small></section>` : fc && fc.done ? `<section class="card fc"><b>وصلتي هدفك، يعطيكي العافية</b></section>` : ''}
  ${lastM ? `<section class="card"><div class="mh"><b>القياسات</b><small class="mut">بالسنتيمتر · ${dLabel(lastM.date)}</small></div>${D2.measureFields.filter(f => lastM[f.k] > 0).map(f => { const d = prevM && prevM[f.k] > 0 ? r1(lastM[f.k] - prevM[f.k]) : null; return `<div class="mrow"><span>${f.n}</span><b>${r1(lastM[f.k])}</b>${d ? `<span class="tag ${d < 0 ? 'g' : 'o'}">${d > 0 ? '+' : ''}${d}</span>` : '<span></span>'}</div>`; }).join('')}</section>` : ''}
  <details class="other" ${rows.length ? '' : 'open'}><summary>${ic('plus', 18)} سجلي وزن أو قياسات جديدة</summary>
  <form id="measf" class="form"><div class="grid2"><label>التاريخ<input id="ms-d" type="date" value="${todayKey()}" max="${todayKey()}" required></label><label>الوزن (كغ)<input id="ms-w" type="number" inputmode="decimal" step="0.1" min="30" max="250"></label>
  ${D2.measureFields.map(f => `<label>${f.n} (سم)<input id="ms-${f.k}" type="number" inputmode="decimal" step="0.1" min="10" max="250"></label>`).join('')}</div>
  <p class="mut small">مش لازم تعبي الكل، حطي اللي قستيه بس. أحسن إشي تقيسي الصبح قبل الأكل.</p><button class="btn sm" type="submit">حفظ</button></form></details>
  ${rows.length ? `<section class="card"><b>السجل</b>${rows.slice().reverse().slice(0, 20).map(r => `<div class="cx"><span>${dLabel(r.date)}</span><small>${[r.weight ? r1(r.weight) + ' كغ' : '', ...D2.measureFields.filter(f => r[f.k] > 0).map(f => f.n + ' ' + r1(r[f.k]))].filter(Boolean).join(' · ')}</small>${delBtn('delrow', 'measures:' + r.id)}</div>`).join('')}</section>` : ''}
  </main>${tabs('')}`;
}

// ---------- الإنبادي ----------
function ibTag(f, d, goal) {
  if (!d) return '<span class="tag n">ثابت</span>';
  let better = f.better; if (better === 'goal') better = goal === 'gain' ? 'up' : goal === 'maintain' ? '' : 'down';
  if (!better) return `<span class="tag n">${d > 0 ? 'طلع' : 'نزل'}</span>`;
  const good = (better === 'up') === (d > 0);
  return `<span class="tag ${good ? 'g' : 'o'}">${good ? 'تحسن' : 'انتبهي'}</span>`;
}
function ibMeaning(a, b, goal) {
  if (!b) return ['هاد أول إنبادي، وبالمرة الجاية بنقارنه فيه.'];
  const out = [], dw = a.weight && b.weight ? a.weight - b.weight : null, dm = a.muscle && b.muscle ? a.muscle - b.muscle : null, df = a.fatKg && b.fatKg ? a.fatKg - b.fatKg : null, dp = a.fatPct && b.fatPct ? a.fatPct - b.fatPct : null;
  if (dw !== null && dw < -0.3 && df !== null && df < 0 && (dm === null || dm > -0.3)) out.push('معظم النزول كان دهون مش عضل، وهاد أحسن إشي.');
  else if (dw !== null && dw < -0.3 && dm !== null && dm <= -0.3) out.push('نزل شوي عضل مع الوزن. البروتين الكافي وتمارين المقاومة بيساعدوا تحافظي عليه.');
  if (dm !== null && dm > 0.2) out.push('العضل زاد شوي، غالبا من تمارين المقاومة.');
  if (dp !== null && dp > 0.5) out.push('نسبة الدهون طلعت شوي عن المرة الماضية. ارجعي للتشيك ليست والمشي اليومي.');
  if (a.water && b.water && a.water < b.water - 0.3) out.push('مي الجسم نزلت شوي: زيدي كاستين مي باليوم وخففي الملح.');
  if (!out.length) out.push('الأرقام قريبة من المرة الماضية، كملي على نفس الخطة.');
  return out;
}
function vInbody() {
  const rows = need('inbody'); if (!rows) return loadingView('الإنبادي');
  const a = rows[rows.length - 1], b = rows[rows.length - 2], goal = st.profile.goal, pend = st.pend?.inbody;
  const fp = rows.filter(r => r.fatPct > 0).slice(-6);
  return `${top('الإنبادي', a ? (b ? dLabel(b.date) + ' مقابل ' + dLabel(a.date) : dLabel(a.date)) : 'سجلي أول قراءة')}<main class="pad scroll">
  ${a ? `<section class="card"><b>آخر قراءة</b>${D2.inbodyFields.filter(f => a[f.k] > 0).map(f => { const d = b && b[f.k] > 0 ? r1(a[f.k] - b[f.k]) : null; return `<div class="mrow ibr"><span>${f.n}</span><b>${r1(a[f.k])} ${f.u}</b><small class="mut">${d !== null ? '← ' + r1(b[f.k]) + ' ' + f.u : ''}</small>${d !== null ? ibTag(f, d, goal) : '<span></span>'}</div>`; }).join('')}${a.photo ? `<div class="mt">${thumb(a.photo)}</div>` : ''}</section>
  <section class="card yel"><b>شو يعني هاد؟</b>${ibMeaning(a, b, goal).map(x => `<p class="small">${x}</p>`).join('')}<p class="mut small">هاد تفسير عام للأرقام، وما بيغني عن رأي أخصائية التغذية.</p></section>
  ${fp.length >= 2 ? `<section class="card"><b>نسبة الدهون آخر ${fp.length} قراءات</b><div class="bars">${fp.map(r => { const mx = Math.max(...fp.map(x => x.fatPct)), mn = Math.min(...fp.map(x => x.fatPct)) - 3; return `<div class="barc"><i style="height:${(18 + (r.fatPct - mn) / (mx - mn || 1) * 72).toFixed(0)}px"></i><b>${r1(r.fatPct)}</b><small>${D.months[kd(r.date).getMonth()]}</small></div>`; }).join('')}</div></section>` : ''}` : `<div class="card"><p class="mut">سجلي أرقام ورقة الإنبادي كل شهر، وبنقارنلك كل قراءة بالقراءة اللي قبلها.</p></div>`}
  <details class="other" ${rows.length ? '' : 'open'}><summary>${ic('plus', 18)} سجلي قراءة إنبادي جديدة</summary>
  <form id="ibf" class="form">${photoBtn('inbody', pend ? 'انضافت صورة الورقة' : 'صوري ورقة الإنبادي (اختياري)')}${pend ? thumb(pend) : ''}
  <div class="grid2"><label>التاريخ<input id="ib-date" type="date" value="${todayKey()}" max="${todayKey()}" required></label>${D2.inbodyFields.map(f => `<label>${f.n}${f.u ? ' (' + f.u + ')' : ''}<input id="ib-${f.k}" type="number" inputmode="decimal" step="0.1" min="0" max="5000"></label>`).join('')}</div>
  <p class="mut small">انسخي الأرقام من الورقة، وحطي اللي موجود بس.</p><button class="btn sm" type="submit">حفظ القراءة</button></form></details>
  ${rows.length > 1 ? `<section class="card"><b>القراءات السابقة</b>${rows.slice().reverse().map(r => `<div class="cx"><span>${dLabel(r.date)} ${kd(r.date).getFullYear()}</span><small>${r.weight ? r1(r.weight) + ' كغ' : ''}${r.fatPct ? ' · دهون ' + r1(r.fatPct) + '%' : ''}</small>${r.photo ? `<button class="xb" data-act="viewimg" data-id="${r.photo}" aria-label="شوفي الصورة">${ic('cam', 14)}</button>` : ''}${delBtn('delrow', 'inbody:' + r.id)}</div>`).join('')}</section>` : ''}
  </main>${tabs('')}`;
}

// ---------- الفحوصات ----------
const labStatus = r => (r.lo == null || r.lo === '') && (r.hi == null || r.hi === '') ? ['n', 'محفوظ'] : (r.hi !== '' && r.hi != null && +r.value > +r.hi) ? ['o', 'أعلى من المدى'] : (r.lo !== '' && r.lo != null && +r.value < +r.lo) ? ['o', 'أقل من المدى'] : ['g', 'ضمن المدى'];
function vLabs() {
  const rows = need('labs'); if (!rows) return loadingView('الفحوصات الطبية');
  const groups = {}; rows.forEach(r => (groups[r.test] ||= []).push(r));
  const names = Object.keys(groups).sort((x, y) => groups[y][groups[y].length - 1].date.localeCompare(groups[x][groups[x].length - 1].date));
  const sel = st.labSel && groups[st.labSel] ? st.labSel : null, pend = st.pend?.labs;
  const note = healthNote('التطبيق بيرتب نتائجك وبيقارنها بالمدى الطبيعي اللي مكتوب على ورقة المختبر بس. القرار والعلاج عند الدكتور.');
  if (sel) {
    const g = groups[sel], l = g[g.length - 1], [c, s] = labStatus(l);
    return `${top(esc(sel), g.length + ' فحوصات محفوظة', 'labs')}<main class="pad scroll">
    <section class="card"><div class="mh"><div><small class="mut">آخر نتيجة · ${dLabel(l.date)}</small><b class="big">${esc(l.value)} <small>${esc(l.unit || '')}</small></b></div><span class="tag ${c}">${s}</span></div>
    ${g.length >= 2 ? lineChart(g.slice(-8).map(r => ({ l: D.months[kd(r.date).getMonth()], v: +r.value })), { band: [l.lo === '' ? null : +l.lo, l.hi === '' ? null : +l.hi], label: 'النتائج مع الوقت' }) : ''}
    ${l.lo !== '' || l.hi !== '' ? `<p class="mut small">المدى اللي كتبتيه: ${l.lo !== '' ? esc(l.lo) : '…'} لـ ${l.hi !== '' ? esc(l.hi) : '…'} ${esc(l.unit || '')}</p>` : ''}</section>
    <section class="card"><b>كل النتائج</b>${g.slice().reverse().map(r => `<div class="cx"><span>${dLabel(r.date)} ${kd(r.date).getFullYear()}</span><small>${esc(r.value)} ${esc(r.unit || '')}${r.note ? ' · ' + esc(r.note) : ''}</small>${r.photo ? `<button class="xb" data-act="viewimg" data-id="${r.photo}" aria-label="شوفي الصورة">${ic('cam', 14)}</button>` : ''}${delBtn('delrow', 'labs:' + r.id)}</div>`).join('')}</section>
    ${note}</main>${tabs('')}`;
  }
  return `${top('الفحوصات الطبية', rows.length ? names.length + ' فحوصات محفوظة' : 'سجلي نتائج فحوصاتك')}<main class="pad scroll">
  <details class="other big" ${rows.length ? '' : 'open'}><summary>${ic('plus', 18)} أضيفي نتيجة فحص</summary>
  <form id="labf" class="form">${photoBtn('labs', pend ? 'انضافت صورة الورقة' : 'صوري ورقة الفحص (اختياري)')}${pend ? thumb(pend) : ''}
  <label>اسم الفحص<input id="lb-t" list="labnames" maxlength="40" required placeholder="مثلا فيتامين د"></label><datalist id="labnames">${D2.labTests.map(x => `<option value="${x.n}">`).join('')}${names.filter(n => !D2.labTests.some(x => x.n === n)).map(n => `<option value="${esc(n)}">`).join('')}</datalist>
  <div class="grid2"><label>النتيجة<input id="lb-v" type="number" inputmode="decimal" step="any" required></label><label>الوحدة<input id="lb-u" maxlength="20" placeholder="مثلا نانوغرام/مل"></label>
  <label>المدى الطبيعي من<input id="lb-lo" type="number" inputmode="decimal" step="any"></label><label>لـ<input id="lb-hi" type="number" inputmode="decimal" step="any"></label>
  <label>تاريخ الفحص<input id="lb-d" type="date" value="${todayKey()}" max="${todayKey()}" required></label><label>ملاحظة (اختياري)<input id="lb-n" maxlength="60"></label></div>
  <p class="mut small">المدى الطبيعي مكتوب على ورقة المختبر جنب النتيجة، انسخيه زي ما هو.</p><button class="btn sm" type="submit">حفظ</button></form></details>
  ${names.length ? `<section class="card">${names.map(n => { const g = groups[n], l = g[g.length - 1], [c, s] = labStatus(l); return `<button class="labrow" data-act="labsel" data-t="${esc(n)}"><div class="grow"><b>${esc(n)}</b><small class="mut">آخر فحص: ${esc(l.value)} ${esc(l.unit || '')} · ${dLabel(l.date)}</small></div>${spark(g.map(r => +r.value), c === 'o' ? '#F07A3A' : 'var(--d)')}<span class="tag ${c}">${s}</span></button>`; }).join('')}</section>` : ''}
  ${note}</main>${tabs('')}`;
}

// ---------- يومياتي ----------
let rec = null;
async function startRec() {
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { toast('التسجيل الصوتي مش مدعوم على هاد المتصفح'); return; }
  let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { toast('لازم تسمحي للمايك عشان تسجلي'); return; }
  const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'].find(t => MediaRecorder.isTypeSupported?.(t)) || '';
  const mr = new MediaRecorder(stream, type ? { mimeType: type, audioBitsPerSecond: 24000 } : { audioBitsPerSecond: 24000 });
  rec = { mr, chunks: [], t0: Date.now(), stream };
  mr.ondataavailable = e => e.data.size && rec.chunks.push(e.data);
  mr.onstop = () => { const blob = new Blob(rec.chunks, { type: mr.mimeType || 'audio/webm' }), dur = Math.round((Date.now() - rec.t0) / 1000); rec.stream.getTracks().forEach(t => t.stop()); clearInterval(rec.tick); clearTimeout(rec.cap);
    const fr = new FileReader(); fr.onload = () => { rec = null; if (fr.result.length > 950000) { toast('التسجيل طويل كتير، خليه أقل من 3 دقايق'); render(); return; } st.jVoice = { data: fr.result, dur }; render(); }; fr.readAsDataURL(blob); };
  mr.start(1000); rec.tick = setInterval(() => { const el = $('#rect'); if (el) el.textContent = mmss((Date.now() - rec.t0) / 1000); }, 500); rec.cap = setTimeout(() => rec && rec.mr.state === 'recording' && rec.mr.stop(), 180000);
  render();
}
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function vJournal() {
  const rows = need('journal'); if (!rows) return loadingView('يومياتي');
  const jm = st.jMood || 0, pend = st.pend?.journal, now = new Date();
  return `${top('يومياتي', 'خاصة فيكي لحالك')}<main class="pad scroll">
  <form id="jf" class="card jcard"><div class="mh"><div class="jfaces">${D.moods.map(m => `<button type="button" class="jf${jm === m.v ? ' on' : ''}" data-act="jmood" data-v="${m.v}" aria-label="${m.n}">${face(m.v, 26)}</button>`).join('')}</div><small class="mut">اليوم ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}</small></div>
  <textarea id="j-t" rows="4" maxlength="2000" placeholder="اكتبي اللي ببالك…">${esc(st.jText || '')}</textarea>
  ${rec ? `<div class="recbar"><span class="recdot"></span><span>عم يسجل</span><b id="rect">${mmss((Date.now() - rec.t0) / 1000)}</b><button type="button" class="btn sm dark" data-act="recstop">وقفي</button></div>` : st.jVoice ? `<div class="recbar done"><audio controls src="${st.jVoice.data}"></audio><button type="button" class="xb" data-act="recdel" aria-label="احذفي التسجيل">×</button></div>` : ''}
  ${pend ? thumb(pend) : ''}
  <div class="jact"><button type="button" class="mic" data-act="recstart" ${rec || st.jVoice ? 'disabled' : ''} aria-label="سجلي صوت">${ic('mic', 22)}</button>${photoBtn('journal', '')}<span class="grow"></span><button class="btn sm" type="submit">حفظ</button></div></form>
  ${rows.length ? `<div class="sec"><b>كتبتي قبل</b></div>${rows.slice().reverse().slice(0, 40).map(r => { const d = new Date(r.at); return `<section class="card jentry"><div class="mh"><div><b>${D.dayNames[d.getDay()]} ${d.getDate()} ${D.months[d.getMonth()]}، ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}</b>${r.mood ? `<small class="mut">${face(r.mood, 16)} ${D.moods[r.mood - 1].n}</small>` : ''}</div>${delBtn('delrow', 'journal:' + r.id)}</div>${r.text ? `<p class="small pre">${esc(r.text)}</p>` : ''}${r.voice ? `<audio controls data-mid="${r.voice}" preload="none"></audio>` : ''}${r.photo ? thumb(r.photo) : ''}</section>`; }).join('')}` : `<p class="mut center small">لسا ما كتبتي إشي. اكتبي أو سجلي صوت عن يومك.</p>`}
  </main>${tabs('')}`;
}

// ---------- الأرشيف ----------
function dayScore(d, date) {
  if (!d) return null; const p = st.profile, t = targets(p);
  const meals = D.meals.filter(m => (d.meals[m.id] || []).length).length, has = meals || d.water || d.steps || d.workout.done.length || d.workout.extra.length || (d.moods || []).length;
  if (!has) return null;
  const w = planToday(p, date), wk = planKey(p, date), wdone = wk === 'rest' || (w.ex.length && d.workout.done.length >= w.ex.length) || d.workout.extra.length > 0;
  return (meals >= 3 ? 1 : 0) + (d.water >= t.water ? 1 : 0) + (d.steps >= t.steps ? 1 : 0) + (wdone ? 1 : 0);
}
const scoreCol = s => s == null ? '' : s >= 3 ? '#4E9A1F' : s === 2 ? '#E0B400' : '#F07A3A';
function vArchive() {
  const now = new Date(), y = st.arY ?? now.getFullYear(), m = st.arM ?? now.getMonth();
  const n = new Date(y, m + 1, 0).getDate(), keys = []; for (let i = 1; i <= n; i++) { const k = todayKey(new Date(y, m, i)); if (k <= todayKey()) keys.push(k); }
  const days = needDays(keys), jr = need('journal');
  if (!days || !jr) return loadingView('الأرشيف');
  const map = Object.fromEntries(keys.map((k, i) => [k, days[i]]));
  const sel = st.arSel && st.arSel.startsWith(`${y}-${String(m + 1).padStart(2, '0')}`) ? st.arSel : (keys[keys.length - 1] || null);
  const first = new Date(y, m, 1).getDay(), lead = (first + 1) % 7; // السبت أول الأسبوع
  const hdr = ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'];
  const cells = []; for (let i = 0; i < lead; i++) cells.push('<span></span>');
  for (let i = 1; i <= n; i++) { const k = todayKey(new Date(y, m, i)), sc = k in map ? dayScore(map[k], kd(k)) : null, fut = k > todayKey();
    cells.push(`<button class="cday${k === sel ? ' on' : ''}${k === todayKey() ? ' tdy' : ''}" ${fut ? 'disabled' : `data-act="arsel" data-k="${k}"`}><b>${i}</b>${sc != null ? `<i style="background:${scoreCol(sc)}"></i>` : '<i></i>'}</button>`); }
  const d = sel ? map[sel] : null, sd = sel ? kd(sel) : null;
  let det = '';
  if (sel) {
    const dd = d || normDay({}), tot = dayTotals(dd), w = planToday(st.profile, sd), mins = (() => { const part = w.ex.length ? dd.workout.done.length / w.ex.length : 0; return r0(w.min * part) + dd.workout.extra.reduce((a, e) => a + (+e.min || 0), 0); })();
    const mood = (dd.moods || [])[dd.moods.length - 1], js = jr.filter(r => todayKey(new Date(r.at)) === sel), ph = dd.photos || [];
    const mealsTxt = D.meals.filter(x => (dd.meals[x.id] || []).length).length;
    det = `<section class="card arday"><b>${D.dayNames[sd.getDay()]} ${sd.getDate()} ${D.months[sd.getMonth()]}</b>
    ${ph.length ? `<div class="thumbs">${ph.map(x => thumb(x.id)).join('')}</div>` : ''}
    <div class="arl">${ic('food', 18)}<span>${mealsTxt ? `${fmt(tot.k)} سعرة · ${mealsTxt === 1 ? 'وجبة وحدة' : mealsTxt + ' وجبات'}` : 'ما في أكل مسجل'}</span></div>
    <div class="arl">${ic('gym', 18)}<span>${mins ? `${w.n} ${mins} دقيقة` : 'ما في رياضة مسجلة'}${dd.steps ? ' · ' + fmt(dd.steps) + ' خطوة' : ''}</span></div>
    <div class="arl">${ic('drop', 18)}<span>${dd.water} كاسات مي</span></div>
    ${mood ? `<div class="arl">${face(mood.v, 18)}<span>المود ${D.moods[mood.v - 1].n}</span></div>` : ''}
    ${js.length ? `<button class="arl lnkrow" data-act="nav" data-to="journal">${ic('book', 18)}<span>${js.length === 1 ? 'يومية وحدة' : js.length + ' يوميات'}${js.some(r => r.voice) ? ' فيها تسجيل صوتي' : ''}</span></button>` : ''}
    ${sel === todayKey() ? '' : `<p class="mut small">لتعدلي يوم قديم، سجلي من صفحات اليوم.</p>`}</section>`;
  }
  return `${top('الأرشيف', D.months[m] + ' ' + y)}<main class="pad scroll">
  <section class="card"><div class="calh"><button class="ib sm" data-act="armon" data-d="-1" aria-label="الشهر اللي قبل">${ic('fwd', 18)}</button><b>${D.months[m]} ${y}</b><button class="ib sm" data-act="armon" data-d="1" aria-label="الشهر اللي بعد" ${y === now.getFullYear() && m === now.getMonth() ? 'disabled' : ''}>${ic('back', 18)}</button></div>
  <div class="calg">${hdr.map(h => `<small>${h}</small>`).join('')}${cells.join('')}</div>
  <div class="cleg"><span><i style="background:#4E9A1F"></i>يوم ملتزم</span><span><i style="background:#E0B400"></i>نص نص</span><span><i style="background:#F07A3A"></i>يوم خفيف</span></div></section>
  ${det}</main>${tabs('')}`;
}

// ---------- التقرير الأسبوعي ----------
function vReport() {
  const today = new Date(), keys = []; for (let i = 6; i >= 0; i--) keys.push(todayKey(addDays(today, -i)));
  const days = needDays(keys), ms = need('measures'); if (!days || !ms) return loadingView('التقرير الأسبوعي');
  const p = st.profile, t = targets(p);
  const rows = keys.map((k, i) => ({ k, date: kd(k), d: days[i] ? normDay(days[i]) : null }));
  const food = rows.filter(r => r.d && D.meals.some(m => (r.d.meals[m.id] || []).length));
  const avgK = food.length ? food.reduce((a, r) => a + dayTotals(r.d).k, 0) / food.length : 0;
  const avgSteps = rows.reduce((a, r) => a + (r.d?.steps || 0), 0) / 7, avgWater = rows.reduce((a, r) => a + (r.d?.water || 0), 0) / 7;
  const planned = rows.filter(r => planKey(p, r.date) !== 'rest'), wDone = planned.filter(r => { const w = planToday(p, r.date); return r.d && ((w.ex.length && r.d.workout.done.length >= w.ex.length) || r.d.workout.extra.length); }).length;
  const kOk = food.filter(r => Math.abs(dayTotals(r.d).k - t.kcal) <= t.kcal * 0.15).length;
  const wOk = rows.filter(r => r.d && r.d.water >= t.water).length, sOk = rows.filter(r => r.d && r.d.steps >= t.steps).length;
  const score = Math.round((food.length / 7 * 2 + kOk / 7 * 2 + wOk / 7 * 2 + sOk / 7 * 2 + (planned.length ? wDone / planned.length : 1) * 2));
  const wIn = ms.filter(r => r.weight > 0 && r.date >= keys[0]), wBefore = ms.filter(r => r.weight > 0 && r.date < keys[0]);
  const wCh = wIn.length && (wBefore.length || wIn.length > 1) ? r1(wIn[wIn.length - 1].weight - (wBefore.length ? wBefore[wBefore.length - 1].weight : wIn[0].weight)) : null;
  const good = [], bad = [];
  if (wDone && planned.length && wDone >= planned.length - 1) good.push(`التزمتي بالتمارين ${wDone} من ${planned.length} أيام`);
  if (wOk >= 5) good.push(`شربتي مي كفاية ${wOk} أيام`);
  if (sOk >= 4) good.push(`وصلتي هدف الخطوات ${sOk} أيام`);
  if (kOk >= 4) good.push(`أكلك كان قريب من هدف السعرات ${kOk} أيام`);
  const bfP = food.filter(r => mealTotals(r.d.meals.b).p >= 15).length; if (bfP >= 4) good.push('الفطور كان فيه بروتين معظم الأيام');
  const over = food.filter(r => dayTotals(r.d).k > t.kcal * 1.2); if (over.length) bad.push(`${over.length === 1 ? 'يوم ' + D.dayNames[over[0].date.getDay()] : over.length + ' أيام'} أكلتي أكثر من هدفك بشوي`);
  if (wOk < 4) bad.push('المي كانت أقل من الهدف بمعظم الأيام');
  if (sOk < 3) bad.push('الخطوات كانت قليلة، جربي مشي 10 دقايق بعد الأكل');
  if (food.length < 5) bad.push(`سجلتي أكلك ${food.length} أيام بس من 7`);
  if (planned.length && wDone < planned.length - 1) bad.push(`فاتك ${planned.length - wDone} تمارين من الخطة`);
  const moods = rows.map(r => { const ms2 = r.d?.moods || []; return ms2.length ? Math.round(ms2.reduce((a, x) => a + x.v, 0) / ms2.length) : 0; });
  const lowMoodHighK = rows.filter((r, i) => moods[i] && moods[i] <= 2 && r.d && dayTotals(r.d).k > t.kcal * 1.1).length;
  return `${top('تقريرك الأسبوعي', `${dLabel(keys[0])} لـ ${dLabel(keys[6])}`)}<main class="pad scroll">
  <section class="hero rep"><small>علامة الأسبوع</small><h2>${score} من 10</h2><p>${wCh !== null ? (wCh < 0 ? `نزلتي ${Math.abs(wCh)} كغ و` : wCh > 0 ? `زدتي ${wCh} كغ و` : 'وزنك ثابت و') : ''}التزمتي ${rows.filter(r => r.d && dayScore(r.d, r.date) >= 3).length} أيام من 7</p></section>
  <div class="grid2"><div class="card"><small>معدل السعرات</small><b>${food.length ? fmt(avgK) : '—'} / يوم</b></div><div class="card"><small>التمارين</small><b>${wDone} من ${planned.length}</b></div><div class="card"><small>معدل الخطوات</small><b>${fmt(avgSteps)}</b></div><div class="card"><small>المي</small><b>${r1(avgWater)} كاسات</b></div></div>
  ${good.length ? `<section class="card goodc"><b>${ic('check', 16)} شو فاد معك</b><ul>${good.map(x => `<li>${x}</li>`).join('')}</ul></section>` : ''}
  ${bad.length ? `<section class="card badc"><b>${ic('bulb', 16)} شو ما فاد</b><ul>${bad.map(x => `<li>${x}</li>`).join('')}</ul></section>` : ''}
  <section class="card"><b>مودك وأكلك</b>${lowMoodHighK ? `<p class="small">بالأيام اللي كان مودك فيها تعبان، أكلتي أكثر. جربي سناك بروتين أو مشي قصير بهيك أيام.</p>` : `<p class="mut small">سجلي مودك كل يوم وبنشوف إذا في علاقة بينه وبين أكلك.</p>`}
  <div class="wkmood">${rows.map((r, i) => `<div>${moods[i] ? face(moods[i], 26) : '<span class="nomood"></span>'}<small>${['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'][r.date.getDay()]}</small></div>`).join('')}</div></section>
  ${healthNote('الأرقام من اللي سجلتيه بالتطبيق، وكل ما سجلتي أكثر بيصير التقرير أدق.')}
  </main>${tabs('')}`;
}

// ---------- drawer, mood sheet, install ----------
const SOON = { measures: 'القياسات والوزن', inbody: 'الإنبادي الشهري', labs: 'الفحوصات الطبية', cycle: 'الدورة الشهرية', journal: 'يومياتي', archive: 'الأرشيف والتقويم', report: 'التقرير الأسبوعي', suggest: 'اقترحيلي أكلة' };
function drawer() {
  const p = st.profile;
  return `<div class="dim" data-act="close"></div><aside class="drawer" role="dialog" aria-label="القائمة">
  <div class="dh"><span class="av lg">${esc((p.name || '؟')[0])}</span><div><b>${esc(p.name)}</b><small>هدفك: ${D.goals.find(g => g.id === p.goal)?.n || ''}${p.target ? ' · ' + esc(p.target) + ' كغ' : ''}</small></div></div>
  ${[['home', 'home', 'الرئيسية'], ['checklist', 'check', 'تشيك ليست اليوم'], ['meals', 'food', 'الوجبات والأكل'], ['workout', 'gym', 'الرياضة والخطوات'], ['suggest', 'bulb', 'اقترحيلي أكلة']].map(([v, i, t]) => `<button class="${st.view === v ? 'on' : ''}" data-act="nav" data-to="${v}">${ic(i, 20)}<span>${t}</span></button>`).join('')}
  <div class="dsep"></div><small class="dl">صحتك</small>
  ${[['measures', 'scale', 'القياسات والوزن'], ['inbody', 'chart', 'الإنبادي'], ['labs', 'flask', 'الفحوصات الطبية'], ['cycle', 'heart', 'الدورة الشهرية']].map(([v, i, t]) => `<button class="${st.view === v ? 'on' : ''}" data-act="nav" data-to="${v}">${ic(i, 20)}<span>${t}</span></button>`).join('')}
  <div class="dsep"></div><small class="dl">يومك وأرشيفك</small>
  ${[['journal', 'book', 'يومياتي'], ['archive', 'cal', 'الأرشيف والتقويم'], ['report', 'report', 'التقرير الأسبوعي']].map(([v, i, t]) => `<button class="${st.view === v ? 'on' : ''}" data-act="nav" data-to="${v}">${ic(i, 20)}<span>${t}</span></button>`).join('')}
  <div class="dsep"></div>
  <button data-act="nav" data-to="account">${ic('palette', 20)}<span>حسابي والثيم</span></button><button data-act="signout">${ic('logout', 20)}<span>تسجيل الخروج</span></button>
  </aside>`;
}
function moodSheet() {
  return `<div class="dim" data-act="close"></div><div class="sheet" role="dialog" aria-label="المود"><div class="grab"></div><h2>كيف مودك ${period() === 'الليل' ? 'هالليلة' : 'هال' + period().replace('ال', '')}؟</h2>
  <div class="faces">${D.moods.map(m => `<button class="fc" data-act="pickmood" data-v="${m.v}">${face(m.v, 44)}<span>${m.n}</span></button>`).join('')}</div>
  <p class="lbl">شو بتحسي كمان؟ (اختياري)</p><div class="chips">${D.moodTags.map(t => `<button class="chip" data-act="tag" data-t="${t}">${t}</button>`).join('')}</div>
  <input id="m-note" class="input" maxlength="120" placeholder="بدك تكتبي كلمتين؟ (اختياري)">
  <div class="row2"><button class="btn ghost" data-act="close">بعدين</button><button class="btn" data-act="savemood" disabled id="m-save">حفظ</button></div></div>`;
}
let deferredPrompt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPrompt = e; if (st.user && st.profile) render(); });
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const installBanner = () => (!standalone() && deferredPrompt && !st.profile?.hideInstall) ? `<div class="instb">${mascot(36)}<span>نزلي رشيقة على شاشتك زي التطبيق</span><button class="btn sm" data-act="install">إضافة</button><button class="x" data-act="hideinstall" aria-label="سكري">×</button></div>` : '';
const installCard = () => standalone() ? '' : `<section class="card inst"><div class="instl">${mascot(46)}</div><div class="grow"><b>ضيفي رشيقة على الشاشة الرئيسية</b><small>${deferredPrompt ? 'بتفتح زي التطبيق، بدون متصفح' : 'من كروم: اكبسي النقاط التلات فوق، بعدين «إضافة إلى الشاشة الرئيسية»'}</small></div>${deferredPrompt ? `<button class="btn sm" data-act="install">إضافة</button>` : ''}</section>`;

// ---------- render ----------
let overlay = '';
const VIEWS = { suggest: () => vSuggest(), measures: () => vMeasures(), inbody: () => vInbody(), labs: () => vLabs(), journal: () => vJournal(), archive: () => vArchive(), report: () => vReport() };
function render() {
  const app = $('#app');
  if (!st.user) { app.innerHTML = vAuth(); return; }
  if (!st.profile || !st.profile.setup) { app.innerHTML = vSetup(); return; }
  const v = st.view;
  app.innerHTML = (v === 'checklist' ? vChecklist() : v === 'meals' ? vMeals() : v.startsWith('meal-') ? vMeal(v.slice(5)) : v === 'workout' ? vWorkout() : v === 'account' ? vSettings() : v === 'cycle' ? vCycle() : VIEWS[v] ? VIEWS[v]() : v.startsWith('soon-') && VIEWS[v.slice(5)] ? VIEWS[v.slice(5)]() : vHome()) + overlay; hydrateMedia();
}
function go(v) { overlay = ''; st.view = v; if (location.hash.slice(1) !== v) history.replaceState(null, '', '#' + v); render(); const sc = document.querySelector('.scroll'); if (sc) sc.scrollTop = 0; }
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (h && h !== st.view && st.profile?.setup) { st.view = h; overlay = ''; render(); } });

// ---------- day loading ----------
async function loadDay() {
  st.key = todayKey();
  let d = null; try { d = await S.getDay(st.user.uid, st.key); } catch (e) { }
  st.day = Object.assign(emptyDay(), d || {}); st.day.meals = Object.assign(emptyDay().meals, st.day.meals || {}); st.day.workout = Object.assign({ done: [], extra: [] }, st.day.workout || {});
}
function maybeAskMood() {
  const per = period();
  let asked = false; try { asked = sessionStorage.getItem('slim:asked:' + st.key + per) === '1'; } catch (e) { }
  if (!st.day.moods.some(m => m.per === per) && !asked) {
    try { sessionStorage.setItem('slim:asked:' + st.key + per, '1'); } catch (e) { }
    openMood();
  }
}
let moodPick = { v: 0, tags: [] };
function openMood() { moodPick = { v: 0, tags: [] }; overlay = moodSheet(); render(); }

// ---------- events ----------
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act;
  if (a === 'nav') { e.stopPropagation(); go(b.dataset.to); return; }
  if (a === 'menu') { overlay = drawer(); render(); return; }
  if (a === 'close') { overlay = ''; render(); return; }
  if (a === 'trial') { try { await S.trial(); } catch (err) { st.msg = err.message; render(); } return; }
  if (a === 'google') { try { await S.google(); } catch (err) { st.msg = err.message; render(); } return; }
  if (a === 'goal') { st.draft.goal = b.dataset.g; render(); return; }
  if (a === 'step') { st.setupStep = +b.dataset.s; render(); return; }
  if (a === 'theme') {
    if (!st.profile?.setup) { st.draft.theme = b.dataset.t; applyTheme(b.dataset.t); render(); return; }
    st.profile.theme = b.dataset.t; applyTheme(b.dataset.t); render(); saveProfile(); return;
  }
  if (a === 'finish') { st.profile = Object.assign({}, st.draft, { setup: true, customTasks: [], createdAt: Date.now() }); await saveProfile(); await loadDay(); go('home'); maybeAskMood(); return; }
  if (a === 'signout') { overlay = ''; await S.signOut(); return; }
  if (a === 'water') { st.day.water = st.day.water >= 16 ? 0 : st.day.water + 1; saveDay(); render(); toast(`${st.day.water} كاسات مي اليوم`); return; }
  if (a === 'mood') { openMood(); return; }
  if (a === 'pickmood') { moodPick.v = +b.dataset.v; document.querySelectorAll('.fc').forEach(x => x.classList.toggle('on', x === b)); $('#m-save').disabled = false; return; }
  if (a === 'tag') { const t = b.dataset.t; moodPick.tags = moodPick.tags.includes(t) ? moodPick.tags.filter(x => x !== t) : [...moodPick.tags, t]; b.classList.toggle('on'); return; }
  if (a === 'savemood') { st.day.moods.push({ at: Date.now(), per: period(), v: moodPick.v, tags: moodPick.tags, note: ($('#m-note').value || '').slice(0, 120) }); overlay = ''; saveDay(); render(); toast('انحفظ مودك'); return; }
  if (a === 'check') {
    if (e.target.closest('.go')) return;
    const k = b.dataset.k; if (b.dataset.auto) { toast('هاي بتتأشر لحالها من التسجيل'); return; }
    st.day.checks[k] = !st.day.checks[k]; saveDay(); render(); return;
  }
  if (a === 'deltask') { st.profile.customTasks = (st.profile.customTasks || []).filter(t => String(t.id) !== b.dataset.id); saveProfile(); render(); return; }
  if (a === 'qty') {
    const mid = st.view.slice(5), list = st.day.meals[mid], id = b.dataset.id, d = +b.dataset.d;
    const it = list.find(x => x.id === id);
    if (it) { it.q = Math.max(0, r1(it.q + d)); if (it.q <= 0) list.splice(list.indexOf(it), 1); } else { const f = findFood({ id }); const row = { id, q: 1 }; if (f && f.mine) row.cf = { n: f.n, u: f.u, k: f.k, p: f.p || 0 }; list.push(row); }
    saveDay(); const y = document.querySelector('.scroll')?.scrollTop; render(); const sc = document.querySelector('.scroll'); if (sc) sc.scrollTop = y; return;
  }
  if (a === 'sugadd') { st.sugAdd = !st.sugAdd; render(); return; }
  if (a === 'sugpick' || a === 'sugrm') { const t = b.dataset.t, h = st.profile.pantry || ['دجاج', 'كوسا', 'بندورة', 'لبن', 'بصل']; st.profile.pantry = a === 'sugpick' ? [...h, t] : h.filter(x => x !== t); st.sugSeed = 0; render(); saveProfile(); return; }
  if (a === 'sugclear') { st.profile.pantry = []; st.sugAdd = true; render(); saveProfile(); return; }
  if (a === 'sugmeal') { st.sugMeal = b.dataset.m; st.sugSeed = 0; render(); return; }
  if (a === 'sugmore') { st.sugSeed = (st.sugSeed || 0) + 1; render(); return; }
  if (a === 'sugeat') { const mid = st.sugMeal || (new Date().getHours() < 11 ? 'b' : new Date().getHours() < 17 ? 'l' : 'd'); st.day.meals[mid].push({ x: 1, n: b.dataset.n, k: +b.dataset.k, p: +b.dataset.p }); saveDay(); render(); toast('انسجلت بوجباتك'); return; }
  if (a === 'labsel') { st.labSel = b.dataset.t; render(); document.querySelector('.scroll')?.scrollTo(0, 0); return; }
  if (a === 'delrow') { const [col, id] = b.dataset.id.split(':'); if (!confirmDel()) return; const row = (C[col] || []).find(r => r.id === id); try { await S.del(st.user.uid, col, id); for (const mid of [row?.photo, row?.voice]) if (mid) S.del(st.user.uid, 'media', mid).catch(() => { }); C[col] = (C[col] || []).filter(r => r.id !== id); if (col === 'labs' && st.labSel && !C.labs.some(r => r.test === st.labSel)) st.labSel = null; render(); toast('انحذف'); } catch (e) { toast('ما انحذف، جربي كمان مرة'); } return; }
  if (a === 'delphoto') { st.day.photos = (st.day.photos || []).filter(x => x.id !== b.dataset.id); saveDay(); S.del(st.user.uid, 'media', b.dataset.id).catch(() => { }); render(); return; }
  if (a === 'viewimg') { const id = b.dataset.id; overlay = `<div class="dim" data-act="close"></div><div class="imgv" data-act="close"><img data-mid="${id}" alt="صورة"><small>اكبسي لتسكري</small></div>`; render(); return; }
  if (a === 'jmood') { st.jText = $('#j-t')?.value || ''; st.jMood = st.jMood === +b.dataset.v ? 0 : +b.dataset.v; render(); return; }
  if (a === 'recstart') { st.jText = $('#j-t')?.value || ''; await startRec(); return; }
  if (a === 'recstop') { st.jText = $('#j-t')?.value || ''; if (rec && rec.mr.state === 'recording') rec.mr.stop(); return; }
  if (a === 'recdel') { st.jText = $('#j-t')?.value || ''; st.jVoice = null; render(); return; }
  if (a === 'arsel') { st.arSel = b.dataset.k; render(); return; }
  if (a === 'armon') { const now = new Date(); let y = st.arY ?? now.getFullYear(), m = (st.arM ?? now.getMonth()) + +b.dataset.d; if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; } if (y > now.getFullYear() || (y === now.getFullYear() && m > now.getMonth())) return; st.arY = y; st.arM = m; st.arSel = null; render(); return; }
  if (a === 'cycleedit') { st.cycleEdit = !st.cycleEdit; render(); return; }
  if (a === 'csym') { const t = b.dataset.t, x = st.day.cycleSym || []; st.day.cycleSym = x.includes(t) ? x.filter(y => y !== t) : [...x, t]; saveDay(); render(); return; }
  if (a === 'cstart') { const c = st.profile.cycle ||= {}; c.starts = [...new Set([...(c.starts || []), todayKey()])].sort(); await saveProfile(); render(); toast('انسجل أول يوم دورة'); return; }
  if (a === 'cundo') { const c = st.profile.cycle; c.starts = c.starts.filter(k => k !== todayKey()); await saveProfile(); render(); return; }
  if (a === 'cdel') { const c = st.profile.cycle; if (c.starts.length <= 1) { st.cycleEdit = true; render(); return; } c.starts = c.starts.filter(k => k !== b.dataset.k); await saveProfile(); render(); toast('انحذف التاريخ'); return; }
  if (a === 'openadd') { st.openAdd = true; render(); const d = $('#addmine'); if (d) { d.open = true; d.scrollIntoView({ behavior: 'smooth', block: 'start' }); setTimeout(() => $('#c-n')?.focus(), 350); } return; }
  if (a === 'editmine') { st.editMine = !st.editMine; render(); return; }
  if (a === 'delmine') { st.profile.customFoods = myFoods().filter(f => f.id !== b.dataset.id); await saveProfile(); render(); toast('انشالت من أكلاتي'); return; }
  if (a === 'delx') { st.day.meals[st.view.slice(5)].splice(+b.dataset.i, 1); saveDay(); render(); return; }
  if (a === 'ex') { const i = +b.dataset.i, d = st.day.workout.done; st.day.workout.done = d.includes(i) ? d.filter(x => x !== i) : [...d, i]; saveDay(); const y = document.querySelector('.scroll')?.scrollTop; render(); document.querySelector('.scroll').scrollTop = y; return; }
  if (a === 'delextra') { st.day.workout.extra.splice(+b.dataset.i, 1); saveDay(); render(); return; }
  if (a === 'install') { if (deferredPrompt) { deferredPrompt.prompt(); try { await deferredPrompt.userChoice; } catch (err) { } deferredPrompt = null; render(); } return; }
  if (a === 'hideinstall') { st.profile.hideInstall = true; saveProfile(); render(); return; }
});

const confirmDel = () => { const ok = confirmDel.armed === true; if (!ok) { confirmDel.armed = true; toast('اكبسي × كمان مرة لتحذفي'); clearTimeout(confirmDel.t); confirmDel.t = setTimeout(() => confirmDel.armed = false, 3000); } else confirmDel.armed = false; return ok; };
document.addEventListener('change', async e => {
  const inp = e.target; if (!inp.dataset || !inp.dataset.photo || !inp.files || !inp.files[0]) return;
  const tg = inp.dataset.photo; if (tg === 'journal') st.jText = $('#j-t')?.value || '';
  toast('عم تنحفظ الصورة…');
  try { const data = await fileToJpeg(inp.files[0]); const id = await putMedia('image', data);
    if (tg === 'meal') { const mid = st.view.slice(5); (st.day.photos ||= []).push({ id, meal: mid, at: Date.now() }); saveDay(); toast('انحفظت الصورة'); }
    else { (st.pend ||= {})[tg] = id; toast('انضافت الصورة'); }
    render();
  } catch (err) { toast('ما انحفظت الصورة، جربي وحدة أصغر'); }
});

document.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target;
  if (f.id === 'bodyf') {
    const age = +$('#b-age').value, h = +$('#b-h').value, w = +$('#b-w').value, t = +$('#b-t').value || 0;
    if (!(age >= 12 && age <= 90 && h >= 120 && h <= 210 && w >= 30 && w <= 250)) { $('#b-err').textContent = 'تأكدي من العمر والطول والوزن'; return; }
    Object.assign(st.draft, { age, height: h, weight: w, target: t || w, activity: +$('#b-act').value }); st.setupStep = 2; render(); return;
  }
  if (f.id === 'profilef') {
    Object.assign(st.profile, { name: $('#p-name').value.trim() || st.profile.name, goal: $('#p-goal').value, age: +$('#p-age').value || st.profile.age, height: +$('#p-h').value || st.profile.height, weight: +$('#p-w').value || st.profile.weight, target: +$('#p-t').value || st.profile.target, activity: +$('#p-act').value, stepsGoal: +$('#p-steps').value || 8000 });
    await saveProfile(); render(); toast('انحفظت التعديلات'); return;
  }
  if (f.id === 'taskf') { const n = $('#t-n').value.trim(); if (!n) return; (st.profile.customTasks ||= []).push({ id: Date.now(), n }); await saveProfile(); render(); return; }
  if (f.id === 'measf') {
    const r = { date: $('#ms-d').value, at: Date.now() }, w = +$('#ms-w').value; if (w >= 30 && w <= 250) r.weight = w;
    D2.measureFields.forEach(x => { const v = +$('#ms-' + x.k).value; if (v > 0) r[x.k] = v; });
    if (!r.date || Object.keys(r).length <= 2) { toast('حطي الوزن أو قياس واحد على الأقل'); return; }
    const id = newId('w'); try { await S.put(st.user.uid, 'measures', id, r); } catch (err) { toast(err.message || 'ما انحفظ'); return; }
    C.measures = sortRows([...(C.measures || []), Object.assign({ id }, r)]);
    const lw = C.measures.filter(x => x.weight > 0).pop(); if (lw && lw.weight !== st.profile.weight) { st.profile.weight = lw.weight; saveProfile(); }
    render(); toast('انحفظ القياس'); return;
  }
  if (f.id === 'ibf') {
    const r = { date: $('#ib-date').value, at: Date.now() }; D2.inbodyFields.forEach(x => { const v = +$('#ib-' + x.k).value; if (v > 0) r[x.k] = v; });
    if (st.pend?.inbody) r.photo = st.pend.inbody;
    if (Object.keys(r).length <= 2 && !r.photo) { toast('حطي رقم واحد على الأقل'); return; }
    const id = newId('i'); try { await S.put(st.user.uid, 'inbody', id, r); } catch (err) { toast(err.message || 'ما انحفظ'); return; }
    C.inbody = sortRows([...(C.inbody || []), Object.assign({ id }, r)]); st.pend.inbody = null; render(); toast('انحفظت القراءة'); return;
  }
  if (f.id === 'labf') {
    const r = { date: $('#lb-d').value, at: Date.now(), test: $('#lb-t').value.trim(), value: +$('#lb-v').value, unit: $('#lb-u').value.trim(), lo: $('#lb-lo').value === '' ? '' : +$('#lb-lo').value, hi: $('#lb-hi').value === '' ? '' : +$('#lb-hi').value, note: $('#lb-n').value.trim() };
    if (!r.test || $('#lb-v').value === '') return; if (!r.unit) r.unit = (D2.labTests.find(x => x.n === r.test) || {}).u || '';
    if (st.pend?.labs) r.photo = st.pend.labs;
    const id = newId('l'); try { await S.put(st.user.uid, 'labs', id, r); } catch (err) { toast(err.message || 'ما انحفظ'); return; }
    C.labs = sortRows([...(C.labs || []), Object.assign({ id }, r)]); st.pend.labs = null; render(); toast('انحفظت النتيجة'); return;
  }
  if (f.id === 'jf') {
    const text = $('#j-t').value.trim(); if (rec) { toast('وقفي التسجيل أول'); return; }
    if (!text && !st.jVoice && !st.pend?.journal) { toast('اكتبي إشي أو سجلي صوت'); return; }
    const r = { at: Date.now(), date: todayKey(), text, mood: st.jMood || 0 };
    try { if (st.jVoice) { r.voice = await putMedia('audio', st.jVoice.data); r.dur = st.jVoice.dur; } if (st.pend?.journal) r.photo = st.pend.journal;
      const id = newId('j'); await S.put(st.user.uid, 'journal', id, r); C.journal = sortRows([...(C.journal || []), Object.assign({ id }, r)]); }
    catch (err) { toast(err.message || 'ما انحفظ، جربي كمان مرة'); return; }
    st.jText = ''; st.jVoice = null; st.jMood = 0; st.pend.journal = null; render(); toast('انحفظت يومياتك'); return;
  }
  if (f.id === 'cyclef') {
    const d = $('#cy-d').value, l = +$('#cy-l').value, pr = +$('#cy-p').value; if (!d || !(l >= 18 && l <= 50) || !(pr >= 1 && pr <= 10)) return;
    const c = st.profile.cycle ||= {}; c.len = l; c.per = pr; const old = (c.starts || []).filter(k => k < d);
    c.starts = [...new Set([...(st.cycleEdit ? (c.starts || []).slice(0, -1).filter(k => k < d) : old), d])].sort();
    st.cycleEdit = false; await saveProfile(); render(); toast('انحسبت دورتك'); return;
  }
  if (f.id === 'cpastf') { const d = $('#cp-d').value; if (!d) return; const c = st.profile.cycle ||= {}; c.starts = [...new Set([...(c.starts || []), d])].sort(); await saveProfile(); render(); toast('انسجل التاريخ'); return; }
  if (f.id === 'minef') {
    const n = $('#c-n').value.trim(), u = $('#c-u').value.trim() || 'حصة', k = +$('#c-k').value, pr = +$('#c-p').value || 0;
    const ms = [...f.querySelectorAll('input[name=cm]:checked')].map(x => x.value).join('') || st.view.slice(5);
    if (!n || !(k >= 0)) return;
    const food = { id: 'c' + Date.now(), n, u, k, p: pr, c: 0, f: 0, m: ms, mine: true };
    (st.profile.customFoods ||= []).push(food); await saveProfile();
    const mid = st.view.slice(5); if (ms.includes(mid)) { st.day.meals[mid].push({ id: food.id, q: 1, cf: { n, u, k, p: pr } }); saveDay(); }
    st.openAdd = false; render(); toast('انضافت لأكلاتي'); return;
  }
  if (f.id === 'otherf') { const n = $('#o-n').value.trim(), k = +$('#o-k').value; if (!n || !(k >= 0)) return; st.day.meals[st.view.slice(5)].push({ x: 1, n, k, p: +$('#o-p').value || 0 }); saveDay(); render(); toast('انضافت'); return; }
  if (f.id === 'extraf') { const n = $('#e-n').value.trim(), m = +$('#e-m').value; if (!n || !m) return; st.day.workout.extra.push({ n, min: m }); saveDay(); render(); toast('انحفظت الرياضة'); return; }
  if (f.id === 'stepsf') { const n = +$('#s-n').value; if (!(n >= 0)) return; st.day.steps = n; saveDay(); render(); toast('انحفظت الخطوات'); return; }
});

// day changes at midnight while the app stays open
setInterval(async () => { if (st.user && st.profile?.setup && todayKey() !== st.key) { await loadDay(); render(); } }, 60000);
document.addEventListener('visibilitychange', async () => { if (!document.hidden && st.user && st.profile?.setup) { if (todayKey() !== st.key) await loadDay(); render(); maybeAskMood(); } });

// ---------- start ----------
(async function start() {
  $('#app').innerHTML = `<div class="boot">${mascot(110)}<p>رشيقة</p></div>`;
  S = await window.SlimStore();
  S.onAuth(async u => {
    st.user = u; overlay = ''; resetCaches(); st.pend = {};
    if (!u) { st.profile = null; applyTheme('lemon'); render(); return; }
    try { st.profile = await S.getProfile(u.uid); } catch (e) { st.profile = null; }
    if (!st.profile || !st.profile.setup) { st.draft = { name: u.name || st.pendingName || (u.email || '').split('@')[0], goal: '', theme: 'lemon', activity: 1.375 }; st.setupStep = 0; applyTheme('lemon'); render(); return; }
    applyTheme(st.profile.theme); await loadDay();
    const h = location.hash.slice(1); st.view = h || 'home'; render(); maybeAskMood();
  });
  if ('serviceWorker' in navigator && location.protocol === 'https:') { try { await navigator.serviceWorker.register('sw.js'); } catch (e) { } }
})();
}
