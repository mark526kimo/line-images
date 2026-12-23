// 健工小幫手「揪朋友」：把一堂課做成 FLEX 卡片，由會員自己選好友、用自己的名義送出。
// 課程資料全部從網址帶進來，這個網頁不存任何資料，也沒有金鑰。
(function () {
  const BOT = '@655nmvuz';
  const $ = (id) => document.getElementById(id);

  // LINE 第一次轉址會把參數包在 liff.state 裡
  function params() {
    const q = new URLSearchParams(location.search);
    const state = q.get('liff.state');
    return state ? new URLSearchParams(state.slice(state.indexOf('?') + 1)) : q;
  }

  function readClass(q) {
    const text = (k, n) => (q.get(k) || '').trim().slice(0, n);
    const c = { course: text('c', 40), teacher: text('t', 30), place: text('p', 20), date: text('d', 10), start: text('s', 5), end: text('e', 5) };
    const ok = c.course && c.place && /^\d{4}-\d{2}-\d{2}$/.test(c.date) && /^\d{2}:\d{2}$/.test(c.start) && /^\d{2}:\d{2}$/.test(c.end);
    if (!ok) return null;
    const d = new Date(c.date + 'T00:00:00Z');
    if (isNaN(d)) return null;
    c.day = (d.getUTCMonth() + 1) + '/' + d.getUTCDate() + ' (' + '日一二三四五六'[d.getUTCDay()] + ')';
    return c;
  }

  function calendarUrl(c) {
    const stamp = (t) => c.date.replace(/-/g, '') + 'T' + t.replace(':', '') + '00';
    const q = { action: 'TEMPLATE', text: c.course + (c.teacher ? ' ' + c.teacher : ''), dates: stamp(c.start) + '/' + stamp(c.end), ctz: 'Asia/Taipei', location: '健身工廠 ' + c.place, details: '出門前請再確認官方課表', openExternalBrowser: '1' };
    return 'https://calendar.google.com/calendar/render?' + Object.keys(q).map((k) => k + '=' + encodeURIComponent(q[k])).join('&');
  }

  function flex(c) {
    const line = (text) => ({ type: 'text', text: text, size: 'sm', color: '#334155', wrap: true, margin: 'sm' });
    const info = [
      { type: 'text', text: c.start + '–' + c.end, size: 'xl', weight: 'bold', color: '#0F172A' },
      { type: 'text', text: c.day, size: 'sm', color: '#64748B' },
      line('📍 健身工廠 ' + c.place)
    ];
    if (c.teacher) info.push(line('👤 ' + c.teacher));
    return {
      type: 'flex', altText: ('一起上課嗎？' + c.course + ' ' + c.day + ' ' + c.start + ' ' + c.place).slice(0, 400),
      contents: {
        type: 'bubble', size: 'kilo',
        header: { type: 'box', layout: 'vertical', backgroundColor: '#085041', paddingAll: '16px', contents: [
          { type: 'text', text: '一起上課嗎？', size: 'xs', color: '#9FE1CB' },
          { type: 'text', text: c.course, size: 'lg', weight: 'bold', color: '#FFFFFF', wrap: true, margin: 'xs' }
        ] },
        body: { type: 'box', layout: 'vertical', paddingAll: '16px', contents: info },
        footer: { type: 'box', layout: 'vertical', spacing: 'sm', paddingAll: '12px', contents: [
          { type: 'button', style: 'primary', height: 'sm', color: '#0F6E56', action: { type: 'uri', label: '加到 Google 日曆', uri: calendarUrl(c) } },
          { type: 'button', style: 'link', height: 'sm', action: { type: 'uri', label: '我也要查課表', uri: 'https://line.me/R/ti/p/' + encodeURIComponent(BOT) } }
        ] }
      }
    };
  }

  function plainUrl(c) {
    const text = ['一起上課嗎？', c.course + (c.teacher ? '（' + c.teacher + '）' : ''), c.day + ' ' + c.start + '–' + c.end, '健身工廠 ' + c.place, '查課表：LINE 搜尋 ' + BOT].join('\n');
    return 'https://line.me/R/share?text=' + encodeURIComponent(text);
  }

  function say(text, again) {
    $('status').textContent = text;
    $('again').hidden = !again;
    $('plain').hidden = false;
  }

  const q = params();
  const cls = readClass(q);
  if (!cls) { $('status').textContent = '這個連結不完整，請回到健工小幫手，再按一次「揪朋友一起上」。'; return; }
  $('course').textContent = cls.course;
  $('time').textContent = cls.start + '–' + cls.end;
  $('day').textContent = cls.day;
  $('place').textContent = '健身工廠 ' + cls.place;
  $('teacher').textContent = cls.teacher;
  $('card').hidden = false;
  $('plain').onclick = () => { location.href = plainUrl(cls); };

  async function pick() {
    say('正在打開好友清單…', false);
    try {
      const sent = await liff.shareTargetPicker([flex(cls)], { isMultiple: true });
      if (!sent) return say('還沒有送出。', true);
      say('已經送出！', false);
      $('plain').hidden = true;
      if (liff.isInClient()) liff.closeWindow();
    } catch (e) {
      console.error(e);
      say('好友清單打不開，可以再試一次，或改用文字分享。', true);
    }
  }
  $('again').onclick = pick;

  async function start() {
    const id = q.get('id') || '';
    if (typeof liff === 'undefined' || !/^\d+-[A-Za-z0-9]+$/.test(id)) return say('這裡不能傳卡片，請改用文字分享。', false);
    try {
      await liff.init({ liffId: id });
      if (!liff.isLoggedIn()) return liff.login({ redirectUri: location.href });
      if (!liff.isApiAvailable('shareTargetPicker')) return say('你的 LINE 不支援傳卡片，請改用文字分享。', false);
    } catch (e) {
      console.error(e);
      return say('LINE 沒有連上，請改用文字分享。', false);
    }
    pick();
  }
  start();
})();
