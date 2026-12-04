import { DIARY_MOODS, reflectDiary, summarizeDiary } from './diary-reflection.js';

const STORAGE_KEY = 'herisland-diary-preview-v1';
const MAX_LENGTH = 800;
const MAX_SUMMARY_LENGTH = 400;
const MOODS = new Map(DIARY_MOODS.map((mood) => [mood.id, mood]));
const SAMPLE = '今天给客人上错了菜。虽然后来重新做了一份，晚上还是一直在想，担心下次又做不好。';

function node(tag, className, value) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (value) element.textContent = value;
  return element;
}

function button(className, label) {
  const element = node('button', className, label);
  element.type = 'button';
  return element;
}

function loadEntries() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw === null) return [];
  const saved = JSON.parse(raw);
  if (!Array.isArray(saved)) throw new TypeError('Invalid diary');

  const byDay = new Map();
  for (const entry of saved) {
    if (!Number.isSafeInteger(entry?.day) || entry.day < 1) continue;
    const body = typeof entry.body === 'string' ? entry.body.slice(0, MAX_LENGTH).trim() : '';
    const reflection = typeof entry.reflection === 'string' ? entry.reflection.slice(0, MAX_SUMMARY_LENGTH).trim() : '';
    if (!body && !reflection) continue;
    const reply = entry.reply;
    byDay.set(entry.day, {
      day: entry.day,
      body,
      reflection,
      mood: MOODS.has(entry.mood) ? entry.mood : '',
      reply: typeof reply?.title === 'string' && typeof reply.message === 'string' ? reply : null,
      updatedAt: entry.updatedAt,
    });
  }
  return [...byDay.values()];
}

function replyText(target, reply, heading = 'h3') {
  if (!reply) return;
  target.append(node(heading, 'diary-letter-title', reply.title), node('p', 'diary-letter-text', reply.message));
  if (typeof reply.suggestion === 'string' && reply.suggestion) {
    target.append(node('p', 'diary-letter-suggestion', reply.suggestion));
  }
}

export function connectDiary({ dialog, getDay, getJournalContent }) {
  dialog.innerHTML = `
    <header class="diary-header">
      <div class="diary-mark" aria-hidden="true"><svg class="icon"><use href="#i-book"/></svg></div>
      <div class="diary-heading">
        <h2 id="diary-title">她想日记</h2>
        <p id="diary-storage">日记保存在此浏览器。</p>
      </div>
      <button class="diary-close" id="diary-close" type="button" aria-label="关闭她想日记"><svg class="icon" aria-hidden="true"><use href="#i-close"/></svg></button>
    </header>
    <nav class="diary-nav" aria-label="日记页面">
      <button type="button" data-diary-view="write" aria-controls="diary-write" aria-pressed="true">写日记</button>
      <button type="button" data-diary-view="summary" aria-controls="diary-summary-form" aria-pressed="false">我的小结</button>
      <button type="button" data-diary-view="history" aria-controls="diary-history" aria-pressed="false">往日记录</button>
      <button type="button" data-diary-view="journal" aria-controls="diary-journal" aria-pressed="false">手记</button>
    </nav>
    <div class="diary-spread" id="diary-write">
      <form class="diary-form" id="diary-form">
        <p class="diary-day" id="diary-day"></p>
        <fieldset class="diary-mood-field">
          <legend>此刻的心情 <span>选填</span></legend>
          <div class="diary-moods" id="diary-moods"></div>
        </fieldset>
        <div class="diary-note-field">
          <label for="diary-body">今天想记下什么？</label>
          <textarea id="diary-body" maxlength="${MAX_LENGTH}" placeholder="一件让你印象深刻的事，或只是此刻的感受。" required></textarea>
          <div class="diary-note-tools">
            <button type="button" class="diary-quiet" id="diary-sample">试写示例</button>
            <output id="diary-length" for="diary-body" aria-label="字数"></output>
          </div>
        </div>
        <button type="submit" class="diary-submit" id="diary-save"><svg class="icon" aria-hidden="true"><use href="#i-mail"/></svg>保存并收回信</button>
      </form>
      <section class="diary-letter" aria-labelledby="diary-letter-label">
        <div class="diary-letter-head">
          <h3 id="diary-letter-label">岛上的回信</h3>
          <span class="diary-letter-stamp" aria-hidden="true"><svg class="icon"><use href="#i-logo"/></svg></span>
        </div>
        <div class="diary-letter-content" id="diary-reply" aria-live="polite" aria-atomic="true"></div>
        <p class="diary-letter-caption">浏览器根据文字和心情记录，用本地规则生成回信。</p>
      </section>
    </div>
    <form class="diary-summary-form" id="diary-summary-form" aria-labelledby="diary-summary-label" hidden>
      <p class="diary-day" id="diary-summary-day"></p>
      <div class="diary-note-field">
        <label id="diary-summary-label" for="diary-summary">给今天留一句话</label>
        <p id="diary-summary-prompt">想一件值得记住的事，或写下想对明天的自己说的话。</p>
        <textarea id="diary-summary" maxlength="${MAX_SUMMARY_LENGTH}" rows="4" aria-describedby="diary-summary-prompt"></textarea>
      </div>
      <div class="diary-summary-actions">
        <button type="submit" class="diary-submit" id="diary-summary-save">保存小结</button>
        <output id="diary-summary-length" for="diary-summary" aria-label="字数"></output>
      </div>
      <p class="diary-status" id="diary-summary-status" role="status" tabindex="-1"></p>
    </form>
    <section class="diary-history" id="diary-history" aria-label="往日记录" hidden>
      <div class="diary-trend">
        <h3>近七个岛上日</h3>
        <p id="diary-trend"></p>
      </div>
      <div id="diary-entries"></div>
    </section>
    <section class="diary-journal" id="diary-journal" aria-label="手记" hidden>
      <nav class="tabbar" aria-label="手记分类">
        <button type="button" data-journal-view="stories" aria-controls="diary-journal-content" aria-pressed="true" class="active">见闻</button>
        <button type="button" data-journal-view="ranch" aria-controls="diary-journal-content" aria-pressed="false">牧场与鸡舍</button>
        <button type="button" data-journal-view="training" aria-controls="diary-journal-content" aria-pressed="false">户外与兴趣</button>
      </nav>
      <div class="diary-journal-content" id="diary-journal-content"></div>
    </section>
    <p class="diary-status" id="diary-status" role="status" tabindex="-1"></p>`;

  const find = (id) => dialog.querySelector('#diary-' + id);
  const moods = find('moods');
  const body = find('body');
  const recap = find('summary');
  const recapSave = find('summary-save');
  const recapStatus = find('summary-status');
  const sample = find('sample');
  const status = find('status');
  const storage = find('storage');
  const savedList = find('entries');
  const tabs = [...dialog.querySelectorAll('[data-diary-view]')];
  const journalTabs = [...dialog.querySelectorAll('[data-journal-view]')];
  const drafts = new Map();
  const recapDrafts = new Map();
  let entries = [];
  let storageAvailable = true;
  let previousFocus;
  let currentDay = 1;
  let currentMood = '';
  let journalView = 'stories';

  function showStorage() {
    storage.textContent = storageAvailable ? '日记保存在此浏览器。' : '此浏览器无法保存日记，改动仅在当前页面保留。';
  }

  function refreshEntries() {
    if (storageAvailable) {
      try { entries = loadEntries(); } catch { storageAvailable = false; }
    }
    showStorage();
  }

  function commitEntries(next) {
    entries = next;
    if (storageAvailable) {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { storageAvailable = false; }
    }
    showStorage();
  }

  function selectedEntry() {
    return entries.find((entry) => entry.day === currentDay);
  }

  function saveDay(changes) {
    const entry = {
      day: currentDay, mood: '', body: '', reply: null, reflection: '',
      ...selectedEntry(), ...changes, updatedAt: Date.now(),
    };
    const otherDays = entries.filter((saved) => saved.day !== currentDay);
    commitEntries(entry.body || entry.reflection ? [...otherDays, entry] : otherDays);
  }

  function showReply() {
    const target = find('reply');
    const reply = selectedEntry()?.reply;
    const label = find('letter-label');
    label.textContent = drafts.has(currentDay) && reply ? '上次保存的回信' : '岛上的回信';
    target.replaceChildren();
    if (reply) {
      replyText(target, reply, 'h4');
    } else {
      target.append(node('p', 'diary-letter-empty', '写下今天的感受，保存后就会收到一封回信。'));
    }
  }

  function updateFields() {
    find('length').textContent = `${body.value.length}/${MAX_LENGTH}`;
    sample.hidden = Boolean(body.value.trim());
    for (const option of moods.children) option.setAttribute('aria-pressed', String(option.dataset.mood === currentMood));
  }

  function restoreFields() {
    const entry = drafts.get(currentDay) ?? selectedEntry();
    currentMood = entry?.mood ?? '';
    body.value = entry?.body ?? '';
    updateFields();
    showReply();
  }

  function updateRecap() {
    const saved = selectedEntry()?.reflection ?? '';
    const value = recap.value.trim();
    find('summary-length').textContent = `${recap.value.length}/${MAX_SUMMARY_LENGTH}`;
    recapSave.disabled = value === saved;
    recapSave.textContent = !value && saved ? '清除小结' : '保存小结';
  }

  function draft() {
    const saved = selectedEntry();
    if (body.value === (saved?.body ?? '') && currentMood === (saved?.mood ?? '')) {
      drafts.delete(currentDay);
    } else {
      drafts.set(currentDay, { mood: currentMood, body: body.value });
    }
    status.textContent = '';
    updateFields();
    const label = find('letter-label');
    label.textContent = drafts.has(currentDay) && saved?.reply ? '上次保存的回信' : '岛上的回信';
  }

  function removeEntry(day) {
    refreshEntries();
    commitEntries(entries.filter((entry) => entry.day !== day));
    drafts.delete(day);
    recapDrafts.delete(day);
    if (day === currentDay) restoreFields();
    renderHistory();
    status.textContent = storageAvailable ? `第 ${day} 天的日记已删除。` : `已从当前页面移除第 ${day} 天的日记。`;
    status.focus({ preventScroll: true });
  }

  function historyEntry(entry) {
    const details = node('details', 'diary-entry');
    const summary = node('summary', 'diary-entry-summary');
    const mood = MOODS.get(entry.mood);
    summary.append(node('strong', '', `第 ${entry.day} 天`));
    if (mood) summary.append(node('span', 'diary-entry-mood', mood.label));
    const excerpt = (entry.body || entry.reflection).replace(/\s+/g, ' ');
    summary.append(node('span', 'diary-entry-excerpt', excerpt));
    const content = node('div', 'diary-entry-content');
    if (entry.body) content.append(node('p', 'diary-entry-note', entry.body));

    if (entry.reflection) {
      const reflection = node('div', 'diary-entry-reflection');
      reflection.append(node('h4', '', '我的小结'), node('p', '', entry.reflection));
      content.append(reflection);
    }

    if (entry.reply) {
      const letter = node('div', 'diary-entry-reply');
      letter.append(node('p', 'diary-entry-reply-label', '当时的回信'));
      replyText(letter, entry.reply, 'h4');
      content.append(letter);
    }

    const remove = button('diary-quiet diary-remove', '删除这篇日记');
    const confirm = node('div', 'diary-confirm');
    confirm.hidden = true;
    const cancel = button('diary-quiet', '取消');
    const apply = button('diary-quiet diary-remove', '确认删除');
    confirm.append(node('span', '', `删除第 ${entry.day} 天的日记？`), cancel, apply);
    remove.addEventListener('click', () => { remove.hidden = true; confirm.hidden = false; cancel.focus(); });
    cancel.addEventListener('click', () => { confirm.hidden = true; remove.hidden = false; remove.focus(); });
    apply.addEventListener('click', () => removeEntry(entry.day));
    content.append(remove, confirm);
    details.append(summary, content);
    return details;
  }

  function renderHistory() {
    const { count, commonMood } = summarizeDiary(entries, currentDay);
    const mood = MOODS.get(commonMood);
    const countLabel = count ? `有 ${count} 天留下了记录` : '这七天还没有记录';
    find('trend').textContent = mood ? `${countLabel}，最常选「${mood.label}」。` : `${countLabel}。`;
    const sorted = [...entries].sort((a, b) => b.day - a.day);
    savedList.replaceChildren(...(sorted.length
      ? sorted.map(historyEntry)
      : [node('p', 'diary-history-empty', '保存第一篇日记后，就能来这里翻阅。')]));
  }

  function renderJournal() {
    for (const tab of journalTabs) {
      const active = tab.dataset.journalView === journalView;
      tab.setAttribute('aria-pressed', String(active));
      tab.classList.toggle('active', active);
    }
    find('journal-content').innerHTML = getJournalContent(journalView);
  }

  function showView(name) {
    find('write').hidden = name !== 'write';
    find('summary-form').hidden = name !== 'summary';
    find('history').hidden = name !== 'history';
    find('journal').hidden = name !== 'journal';
    for (const tab of tabs) tab.setAttribute('aria-pressed', String(tab.dataset.diaryView === name));
    refreshEntries();
    if (name === 'history') {
      renderHistory();
    } else if (name === 'summary') {
      find('summary-day').textContent = `第 ${currentDay} 天`;
      recap.value = recapDrafts.get(currentDay) ?? selectedEntry()?.reflection ?? '';
      recapStatus.textContent = '';
      updateRecap();
    } else if (name === 'journal') {
      renderJournal();
    } else {
      body.setCustomValidity('');
      restoreFields();
    }
    dialog.scrollTop = 0;
  }

  for (const mood of DIARY_MOODS) {
    const option = button('diary-mood', '');
    const mark = node('span', 'diary-mood-mark', mood.symbol);
    mark.setAttribute('aria-hidden', 'true');
    option.append(mark, node('span', '', mood.label));
    option.dataset.mood = mood.id;
    option.addEventListener('click', () => { currentMood = currentMood === mood.id ? '' : mood.id; draft(); });
    moods.append(option);
  }

  for (const tab of tabs) {
    tab.addEventListener('click', () => { status.textContent = ''; showView(tab.dataset.diaryView); });
  }
  for (const tab of journalTabs) {
    tab.addEventListener('click', () => {
      journalView = tab.dataset.journalView;
      renderJournal();
    });
  }
  body.addEventListener('input', () => { body.setCustomValidity(''); draft(); });
  recap.addEventListener('input', () => {
    const saved = selectedEntry()?.reflection ?? '';
    if (recap.value === saved) recapDrafts.delete(currentDay);
    else recapDrafts.set(currentDay, recap.value);
    recapStatus.textContent = '';
    updateRecap();
  });
  find('summary-form').addEventListener('submit', (event) => {
    event.preventDefault();
    refreshEntries();
    const reflection = recap.value.trim().slice(0, MAX_SUMMARY_LENGTH);
    if (reflection !== (selectedEntry()?.reflection ?? '')) {
      saveDay({ reflection });
    }
    recapDrafts.delete(currentDay);
    recap.value = reflection;
    recapStatus.textContent = reflection
      ? (storageAvailable ? '今天的小结已保存。' : '小结已暂存在当前页面。')
      : (storageAvailable ? '今天的小结已清除。' : '已从当前页面移除小结。');
    updateRecap();
    recapStatus.focus({ preventScroll: true });
  });
  sample.addEventListener('click', () => {
    body.value = SAMPLE;
    currentMood = 'anxious';
    body.setCustomValidity('');
    draft();
    status.textContent = '已填入虚构示例，尚未保存。';
    body.focus();
  });
  find('form').addEventListener('submit', (event) => {
    event.preventDefault();
    const note = body.value.trim().slice(0, MAX_LENGTH);
    if (!note) {
      body.setCustomValidity('请写下一句话再保存。');
      body.reportValidity();
      return;
    }

    refreshEntries();
    saveDay({
      mood: currentMood,
      body: note,
      reply: reflectDiary({ day: currentDay, mood: currentMood, body: note }, entries),
    });
    drafts.delete(currentDay);
    restoreFields();
    status.textContent = storageAvailable ? '今天的日记已保存，回信到了。' : '日记已暂存在当前页面，回信到了。';
    find('reply').scrollIntoView({ block: 'nearest' });
  });

  find('close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
  });

  return {
    open(trigger) {
      if (dialog.open) return;
      previousFocus = trigger ?? document.activeElement;
      const day = getDay();
      currentDay = Number.isSafeInteger(day) && day > 0 ? day : 1;
      find('day').textContent = `第 ${currentDay} 天`;
      status.textContent = '';
      showView('write');
      dialog.showModal();
      dialog.scrollTop = 0;
      tabs[0].focus({ preventScroll: true });
    },
  };
}
