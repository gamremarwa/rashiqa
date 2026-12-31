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

// ---------- drawer, mood sheet, install ----------
const SOON = { measures: 'القياسات والوزن', inbody: 'الإنبادي الشهري', labs: 'الفحوصات الطبية', cycle: 'الدورة الشهرية', journal: 'يومياتي', archive: 'الأرشيف والتقويم', report: 'التقرير الأسبوعي', suggest: 'اقترحيلي أكلة' };
function drawer() {
  const p = st.profile;
  return `<div class="dim" data-act="close"></div><aside class="drawer" role="dialog" aria-label="القائمة">
  <div class="dh"><span class="av lg">${esc((p.name || '؟')[0])}</span><div><b>${esc(p.name)}</b><small>هدفك: ${D.goals.find(g => g.id === p.goal)?.n || ''}${p.target ? ' · ' + esc(p.target) + ' كغ' : ''}</small></div></div>
  ${[['home', 'home', 'الرئيسية'], ['checklist', 'check', 'تشيك ليست اليوم'], ['meals', 'food', 'الوجبات والأكل'], ['workout', 'gym', 'الرياضة والخطوات'], ['cycle', 'heart', 'الدورة الشهرية']].map(([v, i, t]) => `<button class="${st.view === v ? 'on' : ''}" data-act="nav" data-to="${v}">${ic(i, 20)}<span>${t}</span></button>`).join('')}
  <div class="dsep"></div><small class="dl">جاي قريبا</small>
  ${[['suggest', 'bulb'], ['measures', 'scale'], ['inbody', 'chart'], ['labs', 'flask'], ['journal', 'book'], ['archive', 'cal'], ['report', 'report']].map(([v, i]) => `<button class="soonb" data-act="nav" data-to="soon-${v}">${ic(i, 20)}<span>${SOON[v]}</span></button>`).join('')}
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
function render() {
  const app = $('#app');
  if (!st.user) { app.innerHTML = vAuth(); return; }
  if (!st.profile || !st.profile.setup) { app.innerHTML = vSetup(); return; }
  const v = st.view;
  app.innerHTML = (v === 'checklist' ? vChecklist() : v === 'meals' ? vMeals() : v.startsWith('meal-') ? vMeal(v.slice(5)) : v === 'workout' ? vWorkout() : v === 'account' ? vSettings() : v === 'cycle' ? vCycle() : v.startsWith('soon-') ? vSoon(SOON[v.slice(5)] || '') : vHome()) + overlay;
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
    st.user = u; overlay = '';
    if (!u) { st.profile = null; applyTheme('lemon'); render(); return; }
    try { st.profile = await S.getProfile(u.uid); } catch (e) { st.profile = null; }
    if (!st.profile || !st.profile.setup) { st.draft = { name: u.name || st.pendingName || (u.email || '').split('@')[0], goal: '', theme: 'lemon', activity: 1.375 }; st.setupStep = 0; applyTheme('lemon'); render(); return; }
    applyTheme(st.profile.theme); await loadDay();
    const h = location.hash.slice(1); st.view = h || 'home'; render(); maybeAskMood();
  });
  if ('serviceWorker' in navigator && location.protocol === 'https:') { try { await navigator.serviceWorker.register('sw.js'); } catch (e) { } }
})();
}
