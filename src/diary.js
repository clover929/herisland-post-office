import { DIARY_MOODS, localizeSavedDiaryReply, reflectDiary, summarizeDiary } from './diary-reflection.js';

const STORAGE_KEY = 'herisland-diary-preview-v1';
const MAX_LENGTH = 800;
const MAX_SUMMARY_LENGTH = 400;
const MOODS = new Map(DIARY_MOODS.map((mood) => [mood.id, mood]));
const SAMPLE = 'I brought a guest the wrong dish today. I made it again and fixed the mistake, but I kept thinking about it all evening. I’m worried I’ll get it wrong next time.';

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
  const { title, message, suggestion } = localizeSavedDiaryReply(reply);
  target.append(node(heading, 'diary-letter-title', title), node('p', 'diary-letter-text', message));
  if (typeof suggestion === 'string' && suggestion) {
    target.append(node('p', 'diary-letter-suggestion', suggestion));
  }
}

export function connectDiary({ dialog, getDay, getJournalContent }) {
  dialog.innerHTML = `
    <header class="diary-header">
      <div class="diary-mark" aria-hidden="true"><svg class="icon"><use href="#i-book"/></svg></div>
      <div class="diary-heading">
        <h2 id="diary-title">Her Thoughts Journal</h2>
        <p id="diary-storage">Your journal is saved in this browser.</p>
      </div>
      <button class="diary-close" id="diary-close" type="button" aria-label="Close Her Thoughts Journal"><svg class="icon" aria-hidden="true"><use href="#i-close"/></svg></button>
    </header>
    <nav class="diary-nav" aria-label="Journal pages">
      <button type="button" data-diary-view="write" aria-controls="diary-write" aria-pressed="true">Write</button>
      <button type="button" data-diary-view="summary" aria-controls="diary-summary-form" aria-pressed="false">My Reflection</button>
      <button type="button" data-diary-view="history" aria-controls="diary-history" aria-pressed="false">Past Entries</button>
      <button type="button" data-diary-view="journal" aria-controls="diary-journal" aria-pressed="false">Field Notes</button>
    </nav>
    <div class="diary-spread" id="diary-write">
      <form class="diary-form" id="diary-form">
        <p class="diary-day" id="diary-day"></p>
        <fieldset class="diary-mood-field">
          <legend>How are you feeling? <span>Optional</span></legend>
          <div class="diary-moods" id="diary-moods"></div>
        </fieldset>
        <div class="diary-note-field">
          <label for="diary-body">What would you like to remember today?</label>
          <textarea id="diary-body" maxlength="${MAX_LENGTH}" placeholder="Write about a moment that stayed with you, or how you feel right now." required></textarea>
          <div class="diary-note-tools">
            <button type="button" class="diary-quiet" id="diary-sample">Try a sample entry</button>
            <output id="diary-length" for="diary-body" aria-label="Character count"></output>
          </div>
        </div>
        <button type="submit" class="diary-submit" id="diary-save"><svg class="icon" aria-hidden="true"><use href="#i-mail"/></svg>Save and get a reply</button>
      </form>
      <section class="diary-letter" aria-labelledby="diary-letter-label">
        <div class="diary-letter-head">
          <h3 id="diary-letter-label">A letter from the island</h3>
          <span class="diary-letter-stamp" aria-hidden="true"><svg class="icon"><use href="#i-logo"/></svg></span>
        </div>
        <div class="diary-letter-content" id="diary-reply" aria-live="polite" aria-atomic="true"></div>
        <p class="diary-letter-caption">This browser writes a reply using your entry and mood.</p>
      </section>
    </div>
    <form class="diary-summary-form" id="diary-summary-form" aria-labelledby="diary-summary-label" hidden>
      <p class="diary-day" id="diary-summary-day"></p>
      <div class="diary-note-field">
        <label id="diary-summary-label" for="diary-summary">Leave a line for today</label>
        <p id="diary-summary-prompt">Think of something worth remembering, or write a note to your future self.</p>
        <textarea id="diary-summary" maxlength="${MAX_SUMMARY_LENGTH}" rows="4" aria-describedby="diary-summary-prompt"></textarea>
      </div>
      <div class="diary-summary-actions">
        <button type="submit" class="diary-submit" id="diary-summary-save">Save reflection</button>
        <output id="diary-summary-length" for="diary-summary" aria-label="Character count"></output>
      </div>
      <p class="diary-status" id="diary-summary-status" role="status" tabindex="-1"></p>
    </form>
    <section class="diary-history" id="diary-history" aria-label="Past Entries" hidden>
      <div class="diary-trend">
        <h3>The past seven island days</h3>
        <p id="diary-trend"></p>
      </div>
      <div id="diary-entries"></div>
    </section>
    <section class="diary-journal" id="diary-journal" aria-label="Field Notes" hidden>
      <nav class="tabbar" aria-label="Field note categories">
        <button type="button" data-journal-view="stories" aria-controls="diary-journal-content" aria-pressed="true" class="active">Stories</button>
        <button type="button" data-journal-view="ranch" aria-controls="diary-journal-content" aria-pressed="false">Pasture &amp; Coop</button>
        <button type="button" data-journal-view="training" aria-controls="diary-journal-content" aria-pressed="false">Outdoors &amp; Hobbies</button>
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
    storage.textContent = storageAvailable ? 'Your journal is saved in this browser.' : 'This browser cannot save your journal. Your changes will last for this session.';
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
    label.textContent = drafts.has(currentDay) && reply ? 'Reply from your last save' : 'A letter from the island';
    target.replaceChildren();
    if (reply) {
      replyText(target, reply, 'h4');
    } else {
      target.append(node('p', 'diary-letter-empty', 'Write about how you felt today, then save your entry to get a letter.'));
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
    recapSave.textContent = !value && saved ? 'Clear reflection' : 'Save reflection';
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
    label.textContent = drafts.has(currentDay) && saved?.reply ? 'Reply from your last save' : 'A letter from the island';
  }

  function removeEntry(day) {
    refreshEntries();
    commitEntries(entries.filter((entry) => entry.day !== day));
    drafts.delete(day);
    recapDrafts.delete(day);
    if (day === currentDay) restoreFields();
    renderHistory();
    status.textContent = storageAvailable ? `Day ${day} was deleted from your journal.` : `Day ${day} was removed from this session.`;
    status.focus({ preventScroll: true });
  }

  function historyEntry(entry) {
    const details = node('details', 'diary-entry');
    const summary = node('summary', 'diary-entry-summary');
    const mood = MOODS.get(entry.mood);
    summary.append(node('strong', '', `Day ${entry.day}`));
    if (mood) summary.append(node('span', 'diary-entry-mood', mood.label));
    const excerpt = (entry.body || entry.reflection).replace(/\s+/g, ' ');
    summary.append(node('span', 'diary-entry-excerpt', excerpt));
    const content = node('div', 'diary-entry-content');
    if (entry.body) content.append(node('p', 'diary-entry-note', entry.body));

    if (entry.reflection) {
      const reflection = node('div', 'diary-entry-reflection');
      reflection.append(node('h4', '', 'My Reflection'), node('p', '', entry.reflection));
      content.append(reflection);
    }

    if (entry.reply) {
      const letter = node('div', 'diary-entry-reply');
      letter.append(node('p', 'diary-entry-reply-label', 'Reply to this entry'));
      replyText(letter, entry.reply, 'h4');
      content.append(letter);
    }

    const remove = button('diary-quiet diary-remove', 'Delete this entry');
    const confirm = node('div', 'diary-confirm');
    confirm.hidden = true;
    const cancel = button('diary-quiet', 'Cancel');
    const apply = button('diary-quiet diary-remove', 'Delete entry');
    confirm.append(node('span', '', `Delete the entry for Day ${entry.day}?`), cancel, apply);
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
    const countLabel = count ? `${count} ${count === 1 ? 'day' : 'days'} with an entry.` : 'No entries in the past seven days.';
    find('trend').textContent = mood ? `${countLabel} Most common mood: ${mood.label}.` : countLabel;
    const sorted = [...entries].sort((a, b) => b.day - a.day);
    savedList.replaceChildren(...(sorted.length
      ? sorted.map(historyEntry)
      : [node('p', 'diary-history-empty', 'Your saved entries will appear here.')]));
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
      find('summary-day').textContent = `Day ${currentDay}`;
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
      ? (storageAvailable ? 'Your reflection was saved.' : 'Your reflection was saved for this session.')
      : (storageAvailable ? 'Your reflection was cleared.' : 'Your reflection was cleared from this session.');
    updateRecap();
    recapStatus.focus({ preventScroll: true });
  });
  sample.addEventListener('click', () => {
    body.value = SAMPLE;
    currentMood = 'anxious';
    body.setCustomValidity('');
    draft();
    status.textContent = 'A fictional sample was added. Save it if you want to keep it.';
    body.focus();
  });
  find('form').addEventListener('submit', (event) => {
    event.preventDefault();
    const note = body.value.trim().slice(0, MAX_LENGTH);
    if (!note) {
      body.setCustomValidity('Write a line before saving.');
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
    status.textContent = storageAvailable ? 'Your entry was saved and your letter has arrived.' : 'Your entry was saved for this session and your letter has arrived.';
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
      find('day').textContent = `Day ${currentDay}`;
      status.textContent = '';
      showView('write');
      dialog.showModal();
      dialog.scrollTop = 0;
      tabs[0].focus({ preventScroll: true });
    },
  };
}
