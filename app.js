const alarms = [];
let ringingAlarmId = null;
let audioCtx = null;
let ringingNodes = [];

function getAudioContext() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  return audioCtx;
}

function playAlarmSound() {
  const ctx = getAudioContext();
  const pattern = [0, 300, 600, 900];
  ringingNodes = [];

  pattern.forEach(offset => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime + offset / 1000);
    osc.frequency.setValueAtTime(1100, ctx.currentTime + offset / 1000 + 0.1);
    gain.gain.setValueAtTime(0.4, ctx.currentTime + offset / 1000);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + offset / 1000 + 0.25);
    osc.start(ctx.currentTime + offset / 1000);
    osc.stop(ctx.currentTime + offset / 1000 + 0.3);
    ringingNodes.push(osc);
  });
}

function stopAlarmSound() {
  ringingNodes.forEach(n => { try { n.stop(); } catch (_) {} });
  ringingNodes = [];
}

function updateClock() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  document.getElementById('current-time').textContent = `${hh}:${mm}:${ss}`;

  const days = ['日', '月', '火', '水', '木', '金', '土'];
  const y = now.getFullYear();
  const mo = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const day = days[now.getDay()];
  document.getElementById('current-date').textContent = `${y}年${mo}月${d}日 (${day})`;

  checkAlarms(`${hh}:${mm}`);
}

function checkAlarms(currentHHMM) {
  if (ringingAlarmId !== null) return;

  alarms.forEach(alarm => {
    if (alarm.enabled && alarm.time === currentHHMM) {
      const now = new Date();
      const key = `${alarm.id}-${now.getFullYear()}${now.getMonth()}${now.getDate()}`;
      if (alarm.lastTriggered === key) return;
      alarm.lastTriggered = key;
      triggerAlarm(alarm);
    }
  });
}

function triggerAlarm(alarm) {
  ringingAlarmId = alarm.id;
  document.getElementById('ringing-time').textContent = alarm.time;
  document.getElementById('ringing-overlay').classList.remove('hidden');
  playAlarmSound();

  alarm.intervalId = setInterval(() => {
    if (ringingAlarmId === alarm.id) playAlarmSound();
  }, 1200);
}

function stopAlarm() {
  if (ringingAlarmId === null) return;
  const alarm = alarms.find(a => a.id === ringingAlarmId);
  if (alarm && alarm.intervalId) {
    clearInterval(alarm.intervalId);
    alarm.intervalId = null;
  }
  stopAlarmSound();
  ringingAlarmId = null;
  document.getElementById('ringing-overlay').classList.add('hidden');
}

function setAlarm() {
  const input = document.getElementById('alarm-input');
  const time = input.value;
  if (!time) return;

  const alarm = {
    id: Date.now(),
    time,
    enabled: true,
    lastTriggered: null,
    intervalId: null,
  };
  alarms.push(alarm);
  renderAlarms();
  input.value = '';
}

function toggleAlarm(id) {
  const alarm = alarms.find(a => a.id === id);
  if (alarm) alarm.enabled = !alarm.enabled;
}

function deleteAlarm(id) {
  const idx = alarms.findIndex(a => a.id === id);
  if (idx !== -1) {
    if (alarms[idx].intervalId) clearInterval(alarms[idx].intervalId);
    alarms.splice(idx, 1);
  }
  if (ringingAlarmId === id) stopAlarm();
  renderAlarms();
}

function renderAlarms() {
  const list = document.getElementById('alarm-list');
  list.innerHTML = '';

  const sorted = [...alarms].sort((a, b) => a.time.localeCompare(b.time));
  sorted.forEach(alarm => {
    const item = document.createElement('div');
    item.className = 'alarm-item';
    item.innerHTML = `
      <span class="alarm-item-time">${alarm.time}</span>
      <div class="alarm-item-right">
        <label class="alarm-toggle">
          <input type="checkbox" ${alarm.enabled ? 'checked' : ''}
            onchange="toggleAlarm(${alarm.id})" />
          <span class="toggle-slider"></span>
        </label>
        <button class="delete-btn" onclick="deleteAlarm(${alarm.id})">✕</button>
      </div>
    `;
    list.appendChild(item);
  });
}

document.getElementById('alarm-input').addEventListener('keydown', e => {
  if (e.key === 'Enter') setAlarm();
});

setInterval(updateClock, 1000);
updateClock();
