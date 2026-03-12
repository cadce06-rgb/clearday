/* ═══════════════════════════════════════
   CLEARDAY APP.JS
═══════════════════════════════════════ */

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAYS_SHORT = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const STORAGE_KEY = 'clearday_data';
const NOTION_KEY_STORE = 'clearday_notion_token';
const NOTION_DB_STORE = 'clearday_notion_db';

let currentMonth = new Date().getMonth();
let currentYear = new Date().getFullYear();
let activeView = 'daily';
const drawingState = {};

/* ══ DATE HELPERS ══ */
function getTodayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
function getWeekKey() {
  const d = new Date(), s = new Date(d);
  s.setDate(d.getDate() - d.getDay());
  return `week-${s.getFullYear()}-${String(s.getMonth()+1).padStart(2,'0')}-${String(s.getDate()).padStart(2,'0')}`;
}
function getMonthKey() {
  return `month-${currentYear}-${String(currentMonth+1).padStart(2,'0')}`;
}

/* ══ STORAGE ══ */
function loadAll() { try { return JSON.parse(localStorage.getItem(STORAGE_KEY)||'{}'); } catch(e){ return {}; } }
function saveAll(d) { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(d)); } catch(e){} }

/* ══ TAB SWITCHING ══ */
function showView(v) {
  activeView = v;
  document.querySelectorAll('.view').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active','active-weekly','active-monthly'));
  document.getElementById('view-'+v).classList.add('active');
  const tab = document.getElementById('tab-'+v);
  if (v==='daily') tab.classList.add('active');
  else if (v==='weekly') tab.classList.add('active','active-weekly');
  else if (v==='monthly') tab.classList.add('active','active-monthly');
  else if (v==='settings') tab.classList.add('active');
}

/* ══ MOOD ══ */
function selectMood(el) {
  document.querySelectorAll('.mood-btn').forEach(b => b.classList.remove('selected'));
  el.classList.add('selected');
}

/* ══ ENERGY ══ */
function selectEnergy(el) {
  document.querySelectorAll('.energy-seg').forEach(s => s.classList.remove('selected'));
  el.classList.add('selected');
}

/* ══ WATER ══ */
function toggleWater(el) {
  el.classList.toggle('filled');
  el.textContent = el.classList.contains('filled') ? '💧' : '';
}

/* ══ HABITS ══ */
function toggleHabit(el) {
  el.classList.toggle('checked');
  el.textContent = el.classList.contains('checked') ? '✓' : '';
}
function toggleHabitDay(el) {
  el.classList.toggle('checked');
  el.textContent = el.classList.contains('checked') ? '✓' : '';
}

/* ══════════════════════════════════════
   DRAWING ENGINE
══════════════════════════════════════ */
function initCanvas(id, opts={}) {
  const canvas = document.getElementById(id);
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio||1;

  function resize() {
    const w = canvas.offsetWidth;
    const h = parseInt(canvas.getAttribute('height')||120);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.height = h+'px';
    ctx.scale(dpr, dpr);
  }
  resize();

  const state = { drawing:false, color: opts.color||'#ffffff', size: opts.size||2.5, mode:'pen' };
  drawingState[id] = state;

  function pos(e) {
    const r = canvas.getBoundingClientRect();
    const s = e.touches ? e.touches[0] : e;
    return { x: s.clientX - r.left, y: s.clientY - r.top };
  }
  function start(e) {
    e.preventDefault();
    state.drawing = true;
    const p = pos(e);
    ctx.beginPath(); ctx.moveTo(p.x, p.y);
    const hint = document.getElementById(id+'-hint');
    if (hint) hint.style.opacity = '0';
  }
  function draw(e) {
    if (!state.drawing) return;
    e.preventDefault();
    const p = pos(e);
    ctx.lineWidth = state.mode==='eraser' ? state.size*7 : state.size;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.globalCompositeOperation = state.mode==='eraser' ? 'destination-out' : 'source-over';
    ctx.strokeStyle = state.mode==='eraser' ? 'rgba(0,0,0,1)' : state.color;
    ctx.lineTo(p.x, p.y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(p.x, p.y);
  }
  function end() {
    if (!state.drawing) return;
    state.drawing = false;
    ctx.globalCompositeOperation = 'source-over';
    ctx.beginPath();
  }
  canvas.addEventListener('mousedown', start);
  canvas.addEventListener('mousemove', draw);
  canvas.addEventListener('mouseup', end);
  canvas.addEventListener('touchstart', start, {passive:false});
  canvas.addEventListener('touchmove', draw, {passive:false});
  canvas.addEventListener('touchend', end);
}

function buildToolbar(barId, canvasId) {
  const bar = document.getElementById(barId);
  if (!bar) return;
  const colors = ['#ffffff','#FFD700','#5B8FD4','#5CAF77','#FF6B6B','#C84BFF','#FF8C42'];
  const sizes = [{l:'S',v:1.5},{l:'M',v:3},{l:'L',v:6}];
  let h = '';
  colors.forEach((c,i) => {
    h += `<div class="color-dot${i===0?' active':''}" style="background:${c}" onclick="setColor('${canvasId}','${c}',this)" data-cv="${canvasId}"></div>`;
  });
  sizes.forEach((s,i) => {
    h += `<button class="size-btn${i===1?' active':''}" onclick="setSize('${canvasId}',${s.v},this)">${s.l}</button>`;
  });
  h += `<button class="size-btn" onclick="setEraser('${canvasId}',this)">⌫</button>`;
  h += `<button class="tool-clear" onclick="clearCanvas('${canvasId}')">Clear</button>`;
  bar.innerHTML = h;
}

function setColor(id, color, el) {
  if (drawingState[id]) { drawingState[id].color = color; drawingState[id].mode = 'pen'; }
  document.querySelectorAll(`[data-cv="${id}"].color-dot`).forEach(d => d.classList.remove('active'));
  el.classList.add('active');
}
function setSize(id, size, el) {
  if (drawingState[id]) drawingState[id].size = size;
  el.closest('.tool-bar').querySelectorAll('.size-btn').forEach(b => b.classList.remove('active'));
  el.classList.add('active');
}
function setEraser(id, el) {
  if (drawingState[id]) drawingState[id].mode = 'eraser';
  el.closest('.tool-bar').querySelectorAll('.size-btn').forEach(b => b.classList.remove('active'));
  el.classList.add('active');
}
function clearCanvas(id) {
  const c = document.getElementById(id);
  if (!c) return;
  const ctx = c.getContext('2d');
  ctx.clearRect(0,0,c.width,c.height);
  const hint = document.getElementById(id+'-hint');
  if (hint) hint.style.opacity = '1';
}

/* ══════════════════════════════════════
   SAVE / LOAD
══════════════════════════════════════ */
function saveCurrentPage() {
  const data = loadAll();
  const tk = getTodayKey(), wk = getWeekKey(), mk = getMonthKey();
  if (!data[tk]) data[tk] = {};
  if (!data[wk]) data[wk] = {};
  if (!data[mk]) data[mk] = {};

  // Daily canvases
  ['p1','p2','p3','g1','g2','g3','brain-dump','win-canvas','ref-well','ref-improve','ref-tomorrow','h1','h2','h3'].forEach(id => {
    const c = document.getElementById(id);
    if (c) data[tk]['cv_'+id] = c.toDataURL();
  });

  const mood = document.querySelector('.mood-btn.selected');
  if (mood) data[tk].mood = mood.textContent;
  const energy = document.querySelector('.energy-seg.selected');
  if (energy) data[tk].energy = energy.textContent;
  data[tk].water = document.querySelectorAll('.w-circle.filled').length;
  data[tk].habits = Array.from(document.querySelectorAll('.h-check')).map(h => h.classList.contains('checked'));

  // Weekly
  ['wk-goals','wk-wins','wk-lessons','wk-next'].forEach(id => {
    const c = document.getElementById(id);
    if (c) data[wk]['cv_'+id] = c.toDataURL();
  });
  for (let i=0;i<7;i++) {
    const c = document.getElementById('wd-'+i);
    if (c) data[wk]['cv_wd_'+i] = c.toDataURL();
  }

  // Monthly
  ['mo-goals','mo-notes'].forEach(id => {
    const c = document.getElementById(id);
    if (c) data[mk]['cv_'+id] = c.toDataURL();
  });
  const dim = new Date(currentYear, currentMonth+1, 0).getDate();
  for (let d=1;d<=dim;d++) {
    const c = document.getElementById('mc-'+d);
    if (c) data[mk]['cv_mc_'+d] = c.toDataURL();
  }
  data[mk].habitTracker = Array.from(document.querySelectorAll('[data-habit]')).map(b => ({
    habit: b.dataset.habit, day: b.dataset.day, checked: b.classList.contains('checked')
  }));

  saveAll(data);
  showSaveBadge('✓ Saved');
}

function loadSavedData() {
  const data = loadAll();
  const tk = getTodayKey(), wk = getWeekKey(), mk = getMonthKey();

  function restore(id, url) {
    if (!url || url==='data:,') return;
    const c = document.getElementById(id);
    if (!c) return;
    const ctx = c.getContext('2d');
    const img = new Image();
    img.onload = () => ctx.drawImage(img, 0, 0, c.offsetWidth, parseInt(c.getAttribute('height')||120));
    img.src = url;
  }

  const today = data[tk]||{};
  ['p1','p2','p3','g1','g2','g3','brain-dump','win-canvas','ref-well','ref-improve','ref-tomorrow','h1','h2','h3'].forEach(id => {
    if (today['cv_'+id]) restore(id, today['cv_'+id]);
  });
  if (today.mood) document.querySelectorAll('.mood-btn').forEach(b => { if(b.textContent===today.mood) b.classList.add('selected'); });
  if (today.energy) document.querySelectorAll('.energy-seg').forEach(s => { if(s.textContent===today.energy) s.classList.add('selected'); });
  if (today.water) document.querySelectorAll('.w-circle').forEach((c,i) => { if(i<today.water){c.classList.add('filled');c.textContent='💧';} });
  if (today.habits) document.querySelectorAll('.h-check').forEach((c,i) => { if(today.habits[i]){c.classList.add('checked');c.textContent='✓';} });

  const week = data[wk]||{};
  ['wk-goals','wk-wins','wk-lessons','wk-next'].forEach(id => { if(week['cv_'+id]) restore(id,week['cv_'+id]); });
  for(let i=0;i<7;i++) { if(week['cv_wd_'+i]) restore('wd-'+i, week['cv_wd_'+i]); }

  const month = data[mk]||{};
  ['mo-goals','mo-notes'].forEach(id => { if(month['cv_'+id]) restore(id,month['cv_'+id]); });
  const dim = new Date(currentYear, currentMonth+1, 0).getDate();
  for(let d=1;d<=dim;d++) { if(month['cv_mc_'+d]) restore('mc-'+d, month['cv_mc_'+d]); }
  if(month.habitTracker) {
    month.habitTracker.forEach(item => {
      const el = document.querySelector(`[data-habit="${item.habit}"][data-day="${item.day}"]`);
      if(el && item.checked) { el.classList.add('checked'); el.textContent='✓'; }
    });
  }
}

/* ══════════════════════════════════════
   NOTION SYNC
══════════════════════════════════════ */
function openNotionModal() {
  const modal = document.getElementById('notion-modal');
  modal.classList.add('open');
  const stored = localStorage.getItem(NOTION_KEY_STORE)||'';
  if (stored) document.getElementById('notion-token').value = stored;
  const dbStored = localStorage.getItem(NOTION_DB_STORE)||'';
  if (dbStored) document.getElementById('notion-db').value = dbStored;
}
function closeNotionModal() {
  document.getElementById('notion-modal').classList.remove('open');
}

async function confirmNotionSave() {
  const token = document.getElementById('notion-token').value.trim();
  const dbId = document.getElementById('notion-db').value.trim().replace('https://www.notion.so/','').split('?')[0].split('-').pop();
  if (!token) { showToast('❌ Enter your Notion token'); return; }
  if (!dbId) { showToast('❌ Enter your Notion database ID'); return; }
  localStorage.setItem(NOTION_KEY_STORE, token);
  localStorage.setItem(NOTION_DB_STORE, dbId);
  closeNotionModal();
  saveCurrentPage();
  showToast('📝 Syncing to Notion...');
  try {
    await syncToNotion(token, dbId);
    showToast('✅ Saved to Notion!');
    showSaveBadge('✓ Saved to Notion');
  } catch(e) {
    console.error(e);
    showToast('❌ Notion sync failed. Check token & DB ID.');
  }
}

async function syncToNotion(token, dbId) {
  const data = loadAll();
  const tk = getTodayKey();
  const today = data[tk]||{};
  const now = new Date();
  const dateStr = now.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'});

  const mood = today.mood||'—';
  const energy = today.energy||'—';
  const water = today.water||0;

  const body = {
    parent: { database_id: dbId },
    properties: {
      Name: { title: [{ text: { content: `ClearDay — ${dateStr}` } }] },
      Date: { date: { start: tk } },
      Mood: { rich_text: [{ text: { content: mood } }] },
      Energy: { rich_text: [{ text: { content: energy } }] },
      Water: { rich_text: [{ text: { content: `${water}/8 glasses` } }] },
    },
    children: [
      { object:'block', type:'heading_2', heading_2:{ rich_text:[{text:{content:'☀️ ClearDay Entry'}}] } },
      { object:'block', type:'paragraph', paragraph:{ rich_text:[{text:{content:`Date: ${dateStr}`}}] } },
      { object:'block', type:'paragraph', paragraph:{ rich_text:[{text:{content:`Mood: ${mood} | Energy: ${energy} | Water: ${water}/8`}}] } },
      { object:'block', type:'heading_3', heading_3:{ rich_text:[{text:{content:'⭐ Top 3 Priorities'}}] } },
      { object:'block', type:'bulleted_list_item', bulleted_list_item:{ rich_text:[{text:{content:'Priority 1 (see scribble in app)'}}] } },
      { object:'block', type:'bulleted_list_item', bulleted_list_item:{ rich_text:[{text:{content:'Priority 2 (see scribble in app)'}}] } },
      { object:'block', type:'bulleted_list_item', bulleted_list_item:{ rich_text:[{text:{content:'Priority 3 (see scribble in app)'}}] } },
      { object:'block', type:'heading_3', heading_3:{ rich_text:[{text:{content:'✅ Habits'}}] } },
      { object:'block', type:'paragraph', paragraph:{ rich_text:[{text:{content: (today.habits||[]).map((h,i)=>`Habit ${i+1}: ${h?'✓':'○'}`).join(' | ')}}] } },
      { object:'block', type:'divider', divider:{} },
      { object:'block', type:'paragraph', paragraph:{ rich_text:[{text:{content:'Note: Scribble content lives in the ClearDay app. This entry tracks your daily check-in data.'}}] } },
    ]
  };

  const res = await fetch('https://api.notion.com/v1/pages', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
      'Notion-Version': '2022-06-28'
    },
    body: JSON.stringify(body)
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.message||'Notion API error');
  }
  return await res.json();
}

async function notionQuickSave() {
  const token = localStorage.getItem(NOTION_KEY_STORE);
  const dbId = localStorage.getItem(NOTION_DB_STORE);
  if (!token || !dbId) { openNotionModal(); return; }
  saveCurrentPage();
  showToast('📝 Syncing to Notion...');
  try {
    await syncToNotion(token, dbId);
    showToast('✅ Saved to Notion!');
    showSaveBadge('✓ Notion synced');
  } catch(e) {
    showToast('❌ Notion sync failed');
  }
}

/* ══════════════════════════════════════
   SEARCH
══════════════════════════════════════ */
function openSearch() {
  const overlay = document.getElementById('search-overlay');
  overlay.classList.add('open');
  document.getElementById('search-input').focus();
  renderSearchResults('');
}
function closeSearch() {
  document.getElementById('search-overlay').classList.remove('open');
}
function onSearchInput(val) {
  renderSearchResults(val.trim().toLowerCase());
}

function renderSearchResults(query) {
  const data = loadAll();
  const container = document.getElementById('search-results');
  const entries = Object.entries(data).filter(([k]) => k.match(/^\d{4}-\d{2}-\d{2}$/));

  if (entries.length === 0) {
    container.innerHTML = '<div style="color:var(--muted);font-size:14px;text-align:center;padding:40px 0;">No entries saved yet.<br>Start filling in your daily planner!</div>';
    return;
  }

  const sorted = entries.sort((a,b) => b[0].localeCompare(a[0]));
  let html = '';
  let count = 0;

  for (const [date, entry] of sorted) {
    const mood = entry.mood||'';
    const energy = entry.energy||'';
    const water = entry.water||0;
    const habits = (entry.habits||[]).filter(Boolean).length;
    const preview = [mood && `Mood: ${mood}`, energy && `Energy: ${energy}`, water && `💧 ${water}/8`, habits && `✓ ${habits} habits`].filter(Boolean).join(' · ');

    if (query && !date.includes(query) && !preview.toLowerCase().includes(query)) continue;

    const d = new Date(date+'T12:00:00');
    const label = d.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'});
    html += `<div class="search-result-item">
      <div class="sri-date">☀️ ${label}</div>
      <div class="sri-content">${preview||'Entry saved — scribbles in app'}</div>
    </div>`;
    count++;
    if (count >= 50) break;
  }

  if (!html) html = `<div style="color:var(--muted);font-size:14px;text-align:center;padding:40px 0;">No entries matching "${query}"</div>`;
  container.innerHTML = html;
}

/* ══════════════════════════════════════
   NOTIFICATIONS
══════════════════════════════════════ */
async function requestNotifications() {
  if (!('Notification' in window)) { showToast('❌ Notifications not supported'); return; }
  const perm = await Notification.requestPermission();
  if (perm === 'granted') {
    showToast('✅ Notifications enabled!');
    document.getElementById('notif-bar').classList.remove('show');
    scheduleReminders();
  } else {
    showToast('❌ Notifications blocked');
  }
}

function scheduleReminders() {
  const data = loadAll();
  const morning = (data.settings||{}).morningTime || '08:00';
  const evening = (data.settings||{}).eveningTime || '20:00';
  const morningOn = (data.settings||{}).morningOn !== false;
  const eveningOn = (data.settings||{}).eveningOn !== false;

  if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
    navigator.serviceWorker.controller.postMessage({
      type: 'SCHEDULE_REMINDERS',
      morning: morningOn ? morning : null,
      evening: eveningOn ? evening : null
    });
  }

  // Fallback: use setTimeout for current session
  function scheduleNext(timeStr, title, body) {
    if (!timeStr) return;
    const [h, m] = timeStr.split(':').map(Number);
    const now = new Date();
    const target = new Date();
    target.setHours(h, m, 0, 0);
    if (target <= now) target.setDate(target.getDate() + 1);
    const ms = target - now;
    setTimeout(() => {
      if (Notification.permission === 'granted') {
        new Notification(title, { body, icon: '/icon-192.png' });
      }
      scheduleNext(timeStr, title, body);
    }, ms);
  }

  if (morningOn) scheduleNext(morning, '☀️ Good morning, Phil!', 'Time to plan your ClearDay. What are your top 3 today?');
  if (eveningOn) scheduleNext(evening, '🌙 Evening check-in', 'How did your day go? Take 3 minutes to reflect.');
}

function saveReminderSettings() {
  const data = loadAll();
  if (!data.settings) data.settings = {};
  data.settings.morningOn = document.getElementById('morning-toggle').classList.contains('on');
  data.settings.eveningOn = document.getElementById('evening-toggle').classList.contains('on');
  data.settings.morningTime = document.getElementById('morning-time').value;
  data.settings.eveningTime = document.getElementById('evening-time').value;
  saveAll(data);
  scheduleReminders();
  showToast('✅ Reminders saved!');
}

function loadReminderSettings() {
  const data = loadAll();
  const s = data.settings||{};
  const mt = document.getElementById('morning-toggle');
  const et = document.getElementById('evening-toggle');
  if (mt && s.morningOn !== false) mt.classList.add('on');
  if (et && s.eveningOn !== false) et.classList.add('on');
  if (document.getElementById('morning-time')) document.getElementById('morning-time').value = s.morningTime||'08:00';
  if (document.getElementById('evening-time')) document.getElementById('evening-time').value = s.eveningTime||'20:00';
}

function toggleReminder(el) { el.classList.toggle('on'); }

/* ══════════════════════════════════════
   EXPORT
══════════════════════════════════════ */
function exportToPrint() {
  const data = loadAll();
  const tk = getTodayKey();
  const today = data[tk]||{};
  const now = new Date();
  const dateStr = now.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'});
  function img(key) { return today['cv_'+key]||''; }

  const win = window.open('','_blank');
  win.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>ClearDay — ${dateStr}</title>
  <style>*{margin:0;padding:0;box-sizing:border-box;}body{font-family:-apple-system,sans-serif;background:#FFF8EC;color:#1a1a1a;padding:24px;}
  @media print{body{padding:0;}@page{size:letter;margin:.5in;}.print-btn{display:none;}}
  h1{font-size:22px;font-weight:800;color:#D4880A;margin-bottom:4px;}.date{font-size:13px;color:#888;margin-bottom:18px;}
  .section{margin-bottom:16px;}.st{background:#FDE8B8;color:#D4880A;font-size:10px;font-weight:800;letter-spacing:.6px;text-transform:uppercase;padding:5px 10px;border-radius:5px;border-left:4px solid #D4880A;margin-bottom:8px;}
  .three{display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;}.gc{border-top:3px solid #D4880A;background:white;padding:8px;border-radius:6px;}
  .gl{font-size:9px;font-weight:800;color:#D4880A;margin-bottom:4px;}.rg{display:grid;grid-template-columns:1fr 1fr;gap:10px;}
  .rc{border-left:4px solid;padding:8px;border-radius:6px;}.rg1{background:#F0FBF0;border-color:#2E7D46;}.rg2{background:#FFF4E8;border-color:#D4880A;}
  .rb3{background:#EEF4FB;border-color:#2558A8;margin-top:8px;}.rl{font-size:9px;font-weight:800;text-transform:uppercase;margin-bottom:4px;}
  .rg1 .rl{color:#2E7D46;}.rg2 .rl{color:#D4880A;}.rb3 .rl{color:#2558A8;}
  .print-btn{position:fixed;top:16px;right:16px;background:#D4880A;color:white;border:none;padding:10px 24px;border-radius:20px;font-size:14px;font-weight:700;cursor:pointer;}
  img{max-width:100%;display:block;}</style></head><body>
  <button class="print-btn" onclick="window.print()">🖨️ Print / Save PDF</button>
  <h1>☀️ ClearDay</h1><div class="date">${dateStr}</div>
  <div style="display:flex;gap:20px;margin-bottom:16px;font-size:13px;color:#555;">
    <span>Mood: <strong>${today.mood||'—'}</strong></span>
    <span>Energy: <strong>${today.energy||'—'}</strong></span>
    <span>💧 <strong>${today.water||0}/8</strong></span>
  </div>
  <div class="section"><div class="st">⭐ Top 3 Priorities</div>
    ${['p1','p2','p3'].map((id,i)=>`<div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;">
      <div style="width:24px;height:24px;border-radius:50%;background:#D4880A;color:white;font-size:12px;font-weight:800;display:flex;align-items:center;justify-content:center;">${i+1}</div>
      ${img(id)?`<img src="${img(id)}" style="flex:1;max-height:30px;">` : '<div style="flex:1;border-bottom:1px solid #CCC;height:24px;"></div>'}
    </div>`).join('')}
  </div>
  <div class="section"><div class="st">🙏 Gratitude</div>
    <div class="three">${['g1','g2','g3'].map((id,i)=>`<div class="gc"><div class="gl">${['①','②','③'][i]} Grateful for...</div>${img(id)?`<img src="${img(id)}" style="max-height:50px;">`:'<div style="height:40px;"></div>'}</div>`).join('')}</div>
  </div>
  <div class="section"><div class="st">💭 Brain Dump</div>
    ${img('brain-dump')?`<img src="${img('brain-dump')}" style="border:1px dashed #CCC;border-radius:8px;min-height:100px;">`:'<div style="border:1px dashed #CCC;border-radius:8px;min-height:100px;"></div>'}
  </div>
  <div class="section"><div class="st">🔍 Evening Reflection</div>
    <div class="rg">
      <div class="rc rg1"><div class="rl">✅ Went well</div>${img('ref-well')?`<img src="${img('ref-well')}" style="max-height:60px;">`:'<div style="height:50px;"></div>'}</div>
      <div class="rc rg2"><div class="rl">🔄 Improve</div>${img('ref-improve')?`<img src="${img('ref-improve')}" style="max-height:60px;">`:'<div style="height:50px;"></div>'}</div>
    </div>
    <div class="rc rb3"><div class="rl">🎯 Tomorrow focus</div>${img('ref-tomorrow')?`<img src="${img('ref-tomorrow')}" style="max-height:40px;">`:'<div style="height:35px;"></div>'}</div>
  </div>
  <div class="section"><div class="st">🏆 Win of the Day</div>
    ${img('win-canvas')?`<img src="${img('win-canvas')}" style="max-height:36px;">`:'<div style="border-bottom:1px solid #CCC;height:30px;"></div>'}
  </div>
  </body></html>`);
  win.document.close();
}

function exportBackup() {
  const data = loadAll();
  const blob = new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `clearday_backup_${getTodayKey()}.json`; a.click();
  URL.revokeObjectURL(url);
}

/* ══════════════════════════════════════
   UI FEEDBACK
══════════════════════════════════════ */
function showSaveBadge(msg) {
  const b = document.getElementById('save-badge');
  if (!b) return;
  b.textContent = msg;
  b.style.opacity = '1';
  setTimeout(() => b.style.opacity='0', 2500);
}

let toastTimer;
function showToast(msg) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 3000);
}

/* ══════════════════════════════════════
   WEEKLY BUILDER
══════════════════════════════════════ */
function buildWeekDays() {
  const grid = document.getElementById('days-grid');
  if (!grid) return;
  const now = new Date(), s = new Date(now);
  s.setDate(now.getDate() - now.getDay());
  let html = '';
  for (let i=0;i<7;i++) {
    const d = new Date(s); d.setDate(s.getDate()+i);
    const isToday = d.toDateString()===now.toDateString();
    html += `<div class="day-col${isToday?' day-today':''}">
      <div class="day-header">${DAYS_SHORT[i]}</div>
      <div class="day-date">${d.getMonth()+1}/${d.getDate()}</div>
      <div class="day-body">
        <div class="day-sub">⭐ Top 3</div>
        <canvas id="wd-${i}" height="60" style="display:block;width:100%;touch-action:none;"></canvas>
      </div>
    </div>`;
  }
  grid.innerHTML = html;
  for (let i=0;i<7;i++) initCanvas('wd-'+i, {size:1.5,color:'#ffffff'});
}

/* ══════════════════════════════════════
   MONTHLY BUILDER
══════════════════════════════════════ */
function buildCalendar(month, year) {
  document.getElementById('month-title').textContent = `${MONTHS[month]} ${year}`;
  document.getElementById('cal-month-label').textContent = `${MONTHS[month]} ${year}`;

  const hdr = document.getElementById('cal-header');
  hdr.innerHTML = DAYS_SHORT.map(d=>`<div class="cal-dow">${d}</div>`).join('');

  const firstDay = new Date(year,month,1).getDay();
  const dim = new Date(year,month+1,0).getDate();
  const total = Math.ceil((firstDay+dim)/7)*7;
  const today = new Date();
  let html = '';

  for (let i=0;i<total;i++) {
    const day = i-firstDay+1;
    const col = i%7;
    const isWknd = col===0||col===6;
    if (day<1||day>dim) { html+=`<div class="cal-cell empty"></div>`; continue; }
    const isToday = day===today.getDate()&&month===today.getMonth()&&year===today.getFullYear();
    html+=`<div class="cal-cell${isWknd?' weekend':''}${isToday?' today':''}">
      <div class="day-num-badge">${day}</div>
      <canvas id="mc-${day}" height="26" style="display:block;width:100%;touch-action:none;"></canvas>
    </div>`;
  }
  document.getElementById('cal-grid').innerHTML = html;
  for (let d=1;d<=dim;d++) initCanvas('mc-'+d,{size:1.2,color:'#ffffff'});
  buildHabitTracker(dim);
}

function changeMonth(dir) {
  currentMonth+=dir;
  if(currentMonth>11){currentMonth=0;currentYear++;}
  if(currentMonth<0){currentMonth=11;currentYear--;}
  buildCalendar(currentMonth,currentYear);
}

function buildHabitTracker(days) {
  const body = document.getElementById('habit-tracker-body');
  if (!body) return;
  let html='';
  for(let h=1;h<=4;h++){
    html+=`<div class="ht-row"><span class="ht-label">Habit ${h}:</span><div class="ht-boxes">`;
    for(let d=1;d<=Math.min(days,28);d++){
      html+=`<div class="ht-box" onclick="toggleHabitDay(this)" data-habit="${h}" data-day="${d}"></div>`;
    }
    html+=`</div></div>`;
  }
  body.innerHTML=html;
}

/* ══════════════════════════════════════
   SERVICE WORKER REGISTRATION
══════════════════════════════════════ */
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').then(reg => {
    console.log('SW registered');
  }).catch(err => console.log('SW error:', err));
}

/* ══════════════════════════════════════
   INIT
══════════════════════════════════════ */
window.addEventListener('load', () => {
  const daily = ['p1','p2','p3','g1','g2','g3','win-canvas','ref-well','ref-improve','ref-tomorrow','h1','h2','h3',
                 'wk-goals','wk-wins','wk-lessons','wk-next','mo-goals','mo-notes'];
  daily.forEach(id => initCanvas(id,{size:2,color:'#ffffff'}));
  initCanvas('brain-dump',{size:2.5,color:'#ffffff'});
  buildToolbar('brain-tools','brain-dump');
  buildWeekDays();
  buildCalendar(currentMonth,currentYear);
  loadReminderSettings();

  // Check notification permission
  if ('Notification' in window && Notification.permission === 'default') {
    document.getElementById('notif-bar').classList.add('show');
  } else if (Notification.permission === 'granted') {
    scheduleReminders();
  }

  // Date label
  const now = new Date();
  const opts = {weekday:'long',month:'long',day:'numeric',year:'numeric'};
  document.getElementById('daily-date-label').textContent = now.toLocaleDateString('en-US',opts);
  const s = new Date(now); s.setDate(now.getDate()-now.getDay());
  const e = new Date(s); e.setDate(s.getDate()+6);
  document.getElementById('week-label').textContent =
    `Week of ${s.toLocaleDateString('en-US',{month:'short',day:'numeric'})} – ${e.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}`;

  setTimeout(loadSavedData, 350);

  // Auto-save every 60 seconds
  setInterval(saveCurrentPage, 60000);

  // Auto Notion sync every 10 min if configured
  setInterval(() => {
    const t = localStorage.getItem(NOTION_KEY_STORE);
    const db = localStorage.getItem(NOTION_DB_STORE);
    if (t && db) syncToNotion(t, db).catch(()=>{});
  }, 10*60*1000);
});
