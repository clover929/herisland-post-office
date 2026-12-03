import { findHobby, HOBBY_COURSES, hobbyProgress } from './hobby-courses.js';

export const CONTEST_MIN_XP = 60;
export const CONTEST_TIERS = [
  { id: 'starter', name: '初阶', opponentRating: 57, detail: '展示一项熟悉的基本功。' },
  { id: 'intermediate', name: '中阶', opponentRating: 75, detail: '将几个技巧连成一次完整展示。' },
  { id: 'advanced', name: '高阶', opponentRating: 93, detail: '在规定主题下完成有个人特色的展示。' },
];

const showcases = {
  watercolor: '给海岸小景补上最后一层薄色',
  crochet: '收好线头，向评委展示成品的针脚',
  ukulele: '用稳定的节拍弹完选定的小曲',
  photography: '翻开展板，讲解两个取景决定',
  baking: '端出曲奇，请评委查看烤色和断面',
  electronics: '按下开关，演示电子积木的机关',
  gardening: '展示盆栽，说明土壤和光照的选择',
  collecting: '按顺序摆出徽章，讲讲展签上的来历',
  tennis: '在台上用泡沫球完成挥拍和落点演示',
};

const PERFORMANCE_MS = 4200;
const REACTION_MS = 2200;

export function contestOdds(experience, tierId) {
  const tier = CONTEST_TIERS.find(({ id }) => id === tierId);
  if (!tier || !Number.isFinite(experience)) return null;
  const rating = Math.max(0, Math.min(100, experience));
  // Bradley–Terry model with one fixed opponent rating per competition tier.
  return 1 / (1 + Math.exp((tier.opponentRating - rating) / 14));
}

export function enterContest(state, courseId, tierId, now = Date.now(), random = Math.random) {
  if (contestsJob(state)) return { ok: false, message: '先看完上一场的评审结果。' };
  const xp = hobbyProgress(state, courseId);
  const probability = contestOdds(xp, tierId);
  if (!findHobby(courseId) || xp < CONTEST_MIN_XP || probability === null) {
    return { ok: false, message: '这项兴趣达到 60 点经验后，就可以报名。' };
  }
  const job = { courseId, tierId, xp, won: random() < probability, startedAt: now };
  state.hobbyContest = job;
  return { ok: true, job };
}

export function contestsJob(state) {
  const job = state.hobbyContest;
  return job && findHobby(job.courseId) && Number.isFinite(job.startedAt) && typeof job.won === 'boolean' &&
    contestOdds(job.xp, job.tierId) !== null ? job : null;
}

function phaseAt(job, now) {
  const elapsed = Math.max(0, now - job.startedAt);
  if (elapsed < PERFORMANCE_MS) return { phase:'performance', elapsed, seconds:(PERFORMANCE_MS - elapsed) / 1000 };
  const reaction = elapsed - PERFORMANCE_MS;
  return { phase: reaction < REACTION_MS ? 'reaction' : 'done', elapsed: Math.min(REACTION_MS, reaction) };
}

const style = `
  .contest-dialog{width:min(420px,calc(100% - 22px));max-height:calc(100dvh - 28px);margin:auto 18px 18px auto;
    border:1px solid #c7b999;border-radius:14px;background:#f7efdb;color:#304940;padding:1.05rem 1.15rem;
    box-shadow:0 10px 40px #354c4160;overflow:auto;font:inherit}
  .contest-dialog::backdrop{background:#273d3970}
  .contest-dialog[data-phase="performance"]::backdrop,.contest-dialog[data-phase="reaction"]::backdrop,
  .contest-dialog[data-phase="done"]::backdrop{background:#273d3925}
  .contest-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:.55rem}
  .contest-dialog h2,.contest-dialog p{margin:0}
  .contest-dialog h2{font-size:1.15rem}
  .contest-dialog p{line-height:1.65;font-size:.89rem}
  .contest-dialog button,.contest-dialog select{font:inherit;color:#304940;background:#fff5df;
    border:1px solid #d0c2a6;border-radius:8px;padding:.46rem .70rem}
  .contest-dialog button:enabled{cursor:pointer}
  .contest-dialog button:enabled:hover{background:#ebdfbf}
  .contest-dialog button:disabled{opacity:.54}
  .contest-dialog label{display:block;margin:.75rem 0 .28rem;font-weight:650;font-size:.86rem}
  .contest-dialog select{width:100%;box-sizing:border-box}
  .contest-tier{display:grid;text-align:left;grid-template-columns:1fr auto;gap:.16rem .65rem;width:100%;margin:.46rem 0}
  .contest-tier small{grid-column:1/-1;color:#596458;font-size:.77rem}
  .contest-rate{color:#416758;font-weight:750}
  .contest-meter{width:100%;margin:.55rem 0;accent-color:#5d846f}
  .contest-result{position:relative;overflow:hidden;border-radius:10px;background:#e7ebd2;padding:.82rem}
  .contest-result[data-won="false"]{background:#e7e5df}
  .contest-result b{display:block;margin-bottom:.25rem;letter-spacing:.04em;font-size:1.07rem}
  .contest-result[data-won="true"] b{animation:contest-cheer .68s cubic-bezier(.19,1.5,.51,1) both;transform-origin:left}
  .contest-result[data-won="false"] b{animation:contest-bow .9s ease-in-out both;transform-origin:left}
  .contest-return{margin-top:.65rem}
  @keyframes contest-cheer{0%{opacity:0;transform:translateY(11px) scale(.87)}100%{opacity:1;transform:none}}
  @keyframes contest-bow{0%{opacity:0;transform:translateY(-5px)}55%{opacity:1;transform:translateY(3px)}100%{transform:none}}
  @media(prefers-reduced-motion:reduce){.contest-result b{animation:none!important}}
`;

export function connectHobbyContests(state, { sync, text }) {
  const css = document.createElement('style');
  css.textContent = style;
  document.head.append(css);
  const dialog = document.createElement('dialog');
  dialog.id = 'hobby-contest';
  dialog.className = 'contest-dialog';
  dialog.setAttribute('aria-labelledby', 'contest-title');
  dialog.innerHTML = '<header class="contest-head"><h2 id="contest-title">露天舞台 · 兴趣比赛</h2>' +
    '<button type="button" data-contest-close>离开</button></header><section id="contest-body"></section>';
  document.body.append(dialog);
  const body = dialog.querySelector('#contest-body');
  const close = dialog.querySelector('[data-contest-close]');
  let selected = '';
  let view;

  function signup() {
    const courses = HOBBY_COURSES.filter(({ id }) => hobbyProgress(state, id) >= CONTEST_MIN_XP);
    if (!courses.length) return '<p>在兴趣社区将任意一门兴趣练到 60 点，就可以在这里报名。</p>';
    if (!courses.some(({ id }) => id === selected)) selected = courses[0].id;
    const xp = hobbyProgress(state, selected);
    return '<label for="contest-course">参赛兴趣</label><select id="contest-course">' +
      courses.map(({ id, name }) => '<option value="' + id + '"' + (id === selected ? ' selected' : '') + '>' +
        text(name) + ' · ' + hobbyProgress(state, id) + ' 点</option>').join('') + '</select>' +
      '<label>比赛难度及预计胜率</label>' + CONTEST_TIERS.map(({ id, name, detail }) =>
        '<button type="button" class="contest-tier" data-contest-tier="' + id + '"><b>' + name +
        '</b><span class="contest-rate">' + Math.round(contestOdds(xp, id) * 100) +
        '%</span><small>' + detail + '</small></button>').join('');
  }

  function render(now = Date.now()) {
    if (!dialog.open) return;
    const job = contestsJob(state);
    const score = job ? phaseAt(job, now) : null;
    const phase = score?.phase ?? 'signup';
    if (view !== phase) {
      view = phase;
      dialog.dataset.phase = phase;
      close.hidden = phase !== 'signup';
      if (!job) {
        body.innerHTML = signup();
        return;
      }
      const course = findHobby(job.courseId);
      const tier = CONTEST_TIERS.find(({ id }) => job.tierId === id);
      const name = text(course.name) + ' · ' + tier.name;
      if (phase === 'performance') {
        body.innerHTML = '<p><b>' + name + '</b>　正在展示</p><progress class="contest-meter" aria-label="展示进度" max="1"></progress>' +
          '<p>' + showcases[job.courseId] + '。</p>';
      } else if (phase === 'reaction' || !body.querySelector('.contest-result')) {
        body.innerHTML = '<div class="contest-result" role="status" data-won="' + job.won + '"><b>' +
          (job.won ? '获胜了！' : '本场未获胜') + '</b><p>' + name + (job.won ?
            '。评委送上缎带，你向观众挥手致谢。' :
            '。你向评委和观众鞠躬。评委请你再多练几遍难度最高的那一段。') +
          '</p></div><button class="contest-return" type="button" data-contest-return disabled>回到观众席</button>';
      }
      if (phase === 'done') body.querySelector('[data-contest-return]').disabled = false;
    }
    if (phase === 'performance') body.querySelector('progress').value = 1 - score.seconds / (PERFORMANCE_MS / 1000);
  }

  dialog.addEventListener('change', (event) => {
    if (event.target.id !== 'contest-course') return;
    selected = event.target.value;
    body.innerHTML = signup();
    body.querySelector('select').focus();
  });
  dialog.addEventListener('click', (event) => {
    if (event.target.closest('[data-contest-close]')) dialog.close();
    const tier = event.target.closest('[data-contest-tier]')?.dataset.contestTier;
    if (tier) {
      const result = enterContest(state, selected, tier);
      if (result.ok) { sync(); render(); }
    }
    if (event.target.closest('[data-contest-return]:enabled')) {
      delete state.hobbyContest;
      sync();
      dialog.close();
    }
  });
  dialog.addEventListener('cancel', (event) => {
    if (contestsJob(state)) event.preventDefault();
  });
  function open() {
    if (dialog.open) return;
    view = undefined;
    dialog.showModal();
    render();
  }
  function stageFrame(now = Date.now()) {
    const job = dialog.open && contestsJob(state);
    if (!job) return null;
    return { ...phaseAt(job, now), won:job.won };
  }
  return { dialog, open, render, stageFrame };
}
