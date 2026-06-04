// ═══════════════════════════════════════════════
// SUPABASE CONFIG — แก้ค่านี้ถ้าเปลี่ยน project
// ═══════════════════════════════════════════════
const SUPA_URL = 'https://ynecjnwwckazvzrliyvx.supabase.co';
const SUPA_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InluZWNqbnd3Y2thenZ6cmxpeXZ4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA1NzM2NDQsImV4cCI6MjA5NjE0OTY0NH0.LyuPDSW0z8AkUtXy2T-86BCNfoAuZG6Tab49dnGFzSc';

// Device ID — สร้างครั้งเดียวต่อ browser แล้วเก็บไว้
function getDeviceId() {
  let id = localStorage.getItem('pharma_device_id');
  if (!id) {
    id = 'dev_' + Math.random().toString(36).substr(2,9) + '_' + Date.now();
    localStorage.setItem('pharma_device_id', id);
  }
  return id;
}

// ── SAVE to Supabase ──
async function saveProgressToCloud(quizId, quizName, quizIcon, answered, correct, total) {
  if (answered === 0) return;
  const pct = Math.round(correct / total * 100);
  const deviceId = getDeviceId();
  try {
    await fetch(`${SUPA_URL}/rest/v1/quiz_history`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': SUPA_KEY,
        'Authorization': 'Bearer ' + SUPA_KEY,
        'Prefer': 'return=minimal'
      },
      body: JSON.stringify({
        device_id: deviceId,
        quiz_id: quizId,
        quiz_name: quizName,
        quiz_icon: quizIcon,
        answered, correct, total, pct
      })
    });
  } catch(e) {
    // fallback to localStorage if offline
    console.warn('Supabase save failed, using localStorage', e);
  }
  // always save locally too
  saveProgressLocal(quizId, quizName, quizIcon, answered, correct, total, pct);
}

// ── LOAD from Supabase ──
async function loadHistoryFromCloud() {
  const deviceId = getDeviceId();
  try {
    const res = await fetch(
      `${SUPA_URL}/rest/v1/quiz_history?device_id=eq.${deviceId}&order=created_at.desc&limit=9`,
      { headers: { 'apikey': SUPA_KEY, 'Authorization': 'Bearer ' + SUPA_KEY } }
    );
    if (!res.ok) throw new Error('fetch failed');
    return await res.json();
  } catch(e) {
    // fallback to localStorage
    return JSON.parse(localStorage.getItem('pharma_quiz_history') || '[]');
  }
}

// ── DELETE history from Supabase ──
async function clearHistoryFromCloud() {
  const deviceId = getDeviceId();
  try {
    await fetch(
      `${SUPA_URL}/rest/v1/quiz_history?device_id=eq.${deviceId}`,
      {
        method: 'DELETE',
        headers: { 'apikey': SUPA_KEY, 'Authorization': 'Bearer ' + SUPA_KEY }
      }
    );
  } catch(e) {}
  localStorage.removeItem('pharma_quiz_history');
}

// ── LOCAL fallback ──
function saveProgressLocal(quizId, quizName, quizIcon, answered, correct, total, pct) {
  try {
    const h = JSON.parse(localStorage.getItem('pharma_quiz_history') || '[]');
    const entry = { quiz_id: quizId, quiz_name: quizName, quiz_icon: quizIcon,
      created_at: new Date().toISOString(), answered, correct, total, pct };
    const filtered = h.filter(x => x.quiz_id !== quizId);
    const same = h.filter(x => x.quiz_id === quizId).slice(0, 2);
    localStorage.setItem('pharma_quiz_history', JSON.stringify([entry, ...same, ...filtered].slice(0,12)));
  } catch(e) {}
}
