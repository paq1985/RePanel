(() => {
  const SERVICE_UUID = '7b5c0001-9e3d-4a2b-8f1c-6a2d4e8f1000';
  const METRICS_UUID = '7b5c0002-9e3d-4a2b-8f1c-6a2d4e8f1000';
  const ALERTS_UUID = '7b5c0003-9e3d-4a2b-8f1c-6a2d4e8f1000';
  const AUTH_UUID = '7b5c0004-9e3d-4a2b-8f1c-6a2d4e8f1000';
  const AI_SOURCES = new Set(['ChatGPT', 'Claude', 'Gemini', 'Codex', 'Antigravity', 'AgenteV6']);

  function isValidPin(pin) {
    return typeof pin === 'string' && /^\d{8}$/.test(pin.trim());
  }

  function formatUptime(seconds) {
    const s = Math.max(0, Math.floor(Number(seconds) || 0));
    const d = Math.floor(s / 86400);
    const h = Math.floor((s % 86400) / 3600);
    const m = Math.floor((s % 3600) / 60);
    if (d > 0) return `${d}d ${h}h`;
    if (h > 0) return `${h}h ${m}m`;
    return `${m}m`;
  }

  function formatAiTitle(source, title, lang) {
    const match = /^RP:(running|done|lost|error):[a-f0-9]{12}$/.exec(title || '');
    if (!match || !AI_SOURCES.has(source)) return title || '';
    const it = lang === 'it';
    return ({
      running: it ? 'In esecuzione' : 'Running',
      done: it ? 'Terminata' : 'Ended',
      lost: it ? 'Finestra non visibile' : 'Window not visible',
      error: it ? 'Errore' : 'Error'
    })[match[1]];
  }

  function parseMetrics(text) {
    try {
      const data = JSON.parse(text);
      if (!data || typeof data !== 'object') return null;
      if (data.locked) return { locked: true };
      return {
        locked: false,
        host: typeof data.h === 'string' ? data.h : 'PC',
        cpu: typeof data.c === 'number' ? data.c : null,
        memory: typeof data.m === 'number' ? data.m : null,
        memUsed: typeof data.mu === 'number' ? data.mu : null,
        memTotal: typeof data.mt === 'number' ? data.mt : null,
        disk: typeof data.d === 'number' ? data.d : null,
        uptime: typeof data.u === 'number' ? data.u : 0
      };
    } catch { return null; }
  }

  function parseAlert(text) {
    try {
      const data = JSON.parse(text);
      if (!data || typeof data !== 'object' || data.locked || !data.id) return null;
      return {
        id: Number(data.id),
        source: typeof data.s === 'string' ? data.s : 'RePanel',
        title: typeof data.t === 'string' ? data.t : '',
        message: typeof data.m === 'string' ? data.m : ''
      };
    } catch { return null; }
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { SERVICE_UUID, METRICS_UUID, ALERTS_UUID, AUTH_UUID, isValidPin, formatUptime, formatAiTitle, parseMetrics, parseAlert };
    return;
  }

  const $ = (id) => document.getElementById(id);
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let lang = (new URLSearchParams(location.search).get('lang') || navigator.language || 'it').startsWith('it') ? 'it' : 'en';
  const tr = (it, en) => (lang === 'it' ? it : en);

  let device = null, server = null, metricsChar = null, alertsChar = null, authChar = null;
  let toastTimer = null;
  const seenAlerts = new Set();
  const alerts = [];

  function applyLang() {
    document.documentElement.lang = lang;
    $('langBtn').textContent = lang === 'it' ? 'EN' : 'IT';
    $('title').textContent = tr('Bluetooth diretto (BLE)', 'Direct Bluetooth (BLE)');
    $('subtitle').textContent = tr(
      'Collega lo smartphone direttamente al PC via Bluetooth Low Energy — senza Wi-Fi, senza certificati e senza app.',
      'Connect your phone directly to your PC over Bluetooth Low Energy — no Wi-Fi, no certificates, no mobile app.'
    );
    $('connectBtn').textContent = tr('Connetti via Bluetooth', 'Connect via Bluetooth');
    $('pinTitle').textContent = tr('Inserisci il PIN a 8 cifre mostrato sul PC', 'Enter the 8-digit PIN shown on your PC');
    $('pinHint').textContent = tr('Il PIN è monouso e protegge metriche e notifiche sul canale Bluetooth locale.', 'The one-time PIN protects metrics and notifications over local Bluetooth.');
    $('unlockBtn').textContent = tr('Sblocca dashboard', 'Unlock dashboard');
    $('disconnectBtn').textContent = tr('Disconnetti', 'Disconnect');
    $('diskLbl').textContent = tr('Disco', 'Disk');
    $('mediaLbl').textContent = tr('Controlli musica PC', 'PC media controls');
    $('alertsLbl').textContent = tr('Notifiche e attività IA', 'Notifications & AI activity');
    if (!alerts.length) $('emptyAlerts').textContent = tr('Nessun avviso ricevuto in questa sessione.', 'No alerts received in this session.');
    if (!navigator.bluetooth) {
      $('unsupported').hidden = false;
      $('unsupported').textContent = tr(
        'Questo browser non supporta Web Bluetooth (es. Safari su iOS o Firefox). Usa Chrome o Edge su Android/PC, oppure collega RePanel via Wi-Fi HTTPS.',
        'This browser does not support Web Bluetooth (e.g. Safari on iOS or Firefox). Use Chrome or Edge on Android/desktop, or connect over Wi-Fi HTTPS.'
      );
      $('connectBtn').disabled = true;
    }
    setPill(server && server.connected ? ($('dash').hidden ? 'pin' : 'ok') : 'off');
  }

  function setPill(state) {
    const el = $('statusPill');
    el.className = 'pill' + (state === 'ok' ? ' ok' : '');
    el.textContent = state === 'ok' ? tr('Connesso BLE', 'BLE Connected')
      : state === 'pin' ? tr('PIN richiesto', 'PIN required')
      : tr('Disconnesso', 'Disconnected');
  }

  function showToast(text) {
    const t = $('toast');
    t.textContent = text;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 5000);
  }

  function renderMetrics(m) {
    if (!m || m.locked) return;
    $('hostName').textContent = m.host || 'PC';
    $('updated').textContent = tr('Aggiornato ', 'Updated ') + new Date().toLocaleTimeString();
    $('cpuVal').textContent = m.cpu === null ? '—' : `${Math.round(m.cpu)}%`;
    $('cpuBar').style.width = m.cpu === null ? '0%' : `${Math.min(100, Math.max(0, m.cpu))}%`;
    $('ramVal').textContent = m.memory === null ? '—' : `${Math.round(m.memory)}%`;
    $('ramBar').style.width = m.memory === null ? '0%' : `${Math.min(100, Math.max(0, m.memory))}%`;
    $('ramSub').textContent = (m.memUsed !== null && m.memTotal !== null) ? `${m.memUsed} / ${m.memTotal} GB` : '—';
    $('diskVal').textContent = m.disk === null ? '—' : `${Math.round(m.disk)}%`;
    $('diskBar').style.width = m.disk === null ? '0%' : `${Math.min(100, Math.max(0, m.disk))}%`;
    $('upVal').textContent = formatUptime(m.uptime);
  }

  function renderAlerts() {
    const list = $('alertList');
    list.textContent = '';
    if (!alerts.length) {
      const p = document.createElement('p');
      p.id = 'emptyAlerts';
      p.textContent = tr('Nessun avviso ricevuto in questa sessione.', 'No alerts received in this session.');
      list.appendChild(p);
      return;
    }
    for (const a of alerts.slice(0, 20)) {
      const div = document.createElement('div');
      div.className = 'alert-item';
      const meta = document.createElement('div');
      meta.className = 'meta';
      const src = document.createElement('b');
      src.textContent = a.source;
      const tm = document.createElement('span');
      tm.textContent = a.time;
      meta.append(src, tm);
      const st = document.createElement('strong');
      st.textContent = formatAiTitle(a.source, a.title, lang);
      div.append(meta, st);
      if (a.message) {
        const msg = document.createElement('p');
        msg.textContent = a.message;
        div.appendChild(msg);
      }
      list.appendChild(div);
    }
  }

  function onAlertValue(text) {
    const a = parseAlert(text);
    if (!a || seenAlerts.has(a.id)) return;
    seenAlerts.add(a.id);
    a.time = new Date().toLocaleTimeString();
    alerts.unshift(a);
    renderAlerts();
    showToast(`${a.source} · ${formatAiTitle(a.source, a.title, lang)}`);
  }

  function resetUi() {
    server = null; metricsChar = null; alertsChar = null; authChar = null;
    $('connectCard').hidden = false;
    $('pinCard').hidden = true;
    $('dash').hidden = true;
    setPill('off');
  }

  $('connectBtn').onclick = async () => {
    try {
      device = await navigator.bluetooth.requestDevice({ filters: [{ services: [SERVICE_UUID] }] });
      device.addEventListener('gattserverdisconnected', resetUi);
      server = await device.gatt.connect();
      const service = await server.getPrimaryService(SERVICE_UUID);
      metricsChar = await service.getCharacteristic(METRICS_UUID);
      alertsChar = await service.getCharacteristic(ALERTS_UUID);
      authChar = await service.getCharacteristic(AUTH_UUID);

      const state = JSON.parse(decoder.decode(await authChar.readValue()));
      $('connectCard').hidden = true;
      if (state.paired) {
        await startStreaming();
      } else {
        $('pinCard').hidden = false;
        $('pinError').hidden = true;
        $('pinInput').value = '';
        $('pinInput').focus();
        setPill('pin');
      }
    } catch (err) {
      if (err && err.name !== 'NotFoundError') showToast(tr('Connessione Bluetooth non riuscita.', 'Bluetooth connection failed.'));
    }
  };

  async function startStreaming() {
    $('pinCard').hidden = true;
    $('dash').hidden = false;
    setPill('ok');
    metricsChar.addEventListener('characteristicvaluechanged', (e) => {
      renderMetrics(parseMetrics(decoder.decode(e.target.value)));
    });
    alertsChar.addEventListener('characteristicvaluechanged', (e) => {
      onAlertValue(decoder.decode(e.target.value));
    });
    await metricsChar.startNotifications();
    await alertsChar.startNotifications();
    renderMetrics(parseMetrics(decoder.decode(await metricsChar.readValue())));
    onAlertValue(decoder.decode(await alertsChar.readValue()));
  }

  $('unlockBtn').onclick = async () => {
    const pin = $('pinInput').value.trim();
    if (!isValidPin(pin)) {
      $('pinError').hidden = false;
      $('pinError').textContent = tr('Inserisci esattamente 8 cifre.', 'Enter exactly 8 digits.');
      return;
    }
    try {
      await authChar.writeValue(encoder.encode('PIN:' + pin));
      const state = JSON.parse(decoder.decode(await authChar.readValue()));
      if (state.paired) {
        $('pinError').hidden = true;
        await startStreaming();
      } else {
        $('pinError').hidden = false;
        $('pinError').textContent = state.error === 'locked'
          ? tr('Troppi tentativi errati. Genera un nuovo PIN sul PC.', 'Too many failed attempts. Generate a new PIN on your PC.')
          : tr('PIN non valido o scaduto.', 'Invalid or expired PIN.');
      }
    } catch {
      $('pinError').hidden = false;
      $('pinError').textContent = tr('Errore di comunicazione Bluetooth.', 'Bluetooth communication error.');
    }
  };

  $('disconnectBtn').onclick = () => {
    if (device && device.gatt.connected) device.gatt.disconnect();
    resetUi();
  };

  document.querySelectorAll('[data-cmd]').forEach((btn) => {
    btn.onclick = async () => {
      if (!authChar) return;
      try { await authChar.writeValue(encoder.encode('CMD:' + btn.dataset.cmd)); } catch {}
    };
  });

  $('langBtn').onclick = () => {
    lang = lang === 'it' ? 'en' : 'it';
    applyLang();
    renderAlerts();
  };

  applyLang();
})();
