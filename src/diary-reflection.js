export const DIARY_MOODS = [
  { id: 'calm', label: '平静', symbol: '澄' },
  { id: 'happy', label: '开心', symbol: '晴' },
  { id: 'tired', label: '疲惫', symbol: '倦' },
  { id: 'anxious', label: '焦虑', symbol: '潮' },
  { id: 'sad', label: '低落', symbol: '雨' },
  { id: 'mixed', label: '五味杂陈', symbol: '云' },
];

const moodById = new Map(DIARY_MOODS.map((mood) => [mood.id, mood]));

const moods = {
  calm: {
    kind: 'reflective', title: '留住今天的平静',
    message: '今天有一段让你觉得平静的时间。那些寻常的小事，也可以是值得留住的岛上记忆。',
    suggestion: '挑一个当时的细节写下来，比如光线、声音，或你正在做的一件事。',
  },
  happy: {
    kind: 'encouragement', title: '把这点开心收好',
    message: '你记下了今天开心的一刻。可以多留一会儿，想想当时是什么让你忍不住笑。',
    suggestion: '补上一句「今天让我开心的是……」，把那一刻留给以后的自己。',
  },
  tired: {
    kind: 'comfort', title: '今天可以慢一点',
    message: '一天走到这里，累了就先停一会儿。你已经做过的事，休息时也依然算数。',
    suggestion: '挑一件能留到明天的小事，给自己腾出一点休息时间。',
  },
  anxious: {
    kind: 'perspective', title: '把眼前的事放小一点',
    message: '有些担心一起涌上来时，连下一步也会显得模糊。可以先照顾此刻，再慢慢看接下来的事。',
    suggestion: '试着只写下一件眼下做得到的事，让其他念头暂时留在纸上。',
  },
  sad: {
    kind: 'comfort', title: '给难过留个座位',
    message: '今天的难过可以先留在这一页。你可以按自己的节奏，把这一小段日子过完。',
    suggestion: '选一件此刻舒服一点的小事，比如靠窗坐一会儿，或给信任的人发一句话。',
  },
  mixed: {
    kind: 'reflective', title: '这一页容得下两种心情',
    message: '同一天有好几种心情很自然。你可以照原样记下来，等想回头看时，再慢慢分辨。',
    suggestion: '试试各写一句「当时我感觉……」和「此刻我希望……」。',
  },
  neutral: {
    kind: 'reflective', title: '今天的一页已留好',
    message: '有时把一段经历写下来，就已经给今天留出了一点安静的时间。可以先让这些字停在这里。',
    suggestion: '想接着写的话，可以试试「今天我最需要的是……」。',
  },
};

const signals = [
  {
    matches: /平静|安静下来|心里踏实|很放松|从容|很自在/u, mood: 'calm',
  },
  {
    matches: /开心|高兴|快乐|愉快|满意|惊喜|成就感|(?:居然|终于)做到了|学会了|被夸/u, mood: 'happy',
  },
  {
    matches: /疲惫|很累|太累|累坏|累了|累到|筋疲力尽|没力气|睡不够|熬夜|喘不过气/u, mood: 'tired',
    suggestion: '如果手边还有事，挑一件可以稍后再做的。先给自己一个坐下来喝水的空当。',
  },
  {
    matches: /焦虑|担心|慌|心里没底|紧张|来不及|忙不过来|事情太多|怕做不好|压得/u, mood: 'anxious',
    suggestion: '把最挂心的那件事写出来，圈一个今天还能做的小动作。可以做到那里就停。',
  },
  {
    matches: /难过|伤心|低落|委屈|失落|沮丧|想哭|空落落|失望|孤单|孤独/u, mood: 'sad',
  },
];

const situations = [
  {
    matches: /孤单|孤独|没人说话|一个人扛|没有人听|没人理解|很想念/u,
    suggestion: '如果此刻想找人说说，可以先发一句，「今天有点难过，你有空听我讲两句吗？」',
  },
  {
    matches: /吵架|争执|误会|被批评|被拒绝|被责怪|生闷气|不被理解/u,
    suggestion: '可以先写下那一刻你希望对方听见的话。等你准备好了，再决定要不要说出口。',
  },
  {
    matches: /重新做了一份|重做了一份|及时补救|已经补救|把错误改了/u,
    suggestion: '可以把你后来怎么补救的也记下来。下次回看这页时，你会同时看到出错的那一刻，和你处理它的办法。',
  },
  {
    matches: /失败|出错|搞砸|做错|没做好|做不好|没通过|觉得自己很差/u,
    suggestion: '选一处你明天想再试试的细节，记到纸上。今天先到这里也可以。',
  },
  {
    matches: /完成了|做到了|学会了|顺利完成|第一次成功|有进步|得到了表扬/u,
    suggestion: '记一记你是怎么做到的，哪怕只是一个小动作。下次需要勇气时，可以回来看看这一页。',
  },
];

const urgent = /不想活|活不下去|想(?:要)?(?:自杀|寻死|结束自己的生命|伤害自己)|打算(?:自杀|伤害自己)|准备(?:自杀|伤害自己)|想死/u;
const negatingPrefix = /(?:不|没|没有|未)(?:是|再|曾|感到|觉得|那么|太|怎么|很|会|有)*$/u;

function mentions(text, pattern) {
  return [...text.matchAll(new RegExp(pattern.source, 'gu'))].some((match) =>
    !negatingPrefix.test(text.slice(Math.max(0, match.index - 12), match.index)));
}

function recentDiaryPages(entries, day) {
  if (!Number.isInteger(day) || day < 1) return [];
  const pages = new Map();
  for (const entry of entries) {
    if (Number.isInteger(entry?.day) && entry.day >= Math.max(1, day - 6) && entry.day <= day) {
      pages.set(entry.day, entry);
    }
  }
  return [...pages.values()];
}

export function summarizeDiary(entries = [], day) {
  const pages = recentDiaryPages(entries, day);
  const counts = new Map();
  for (const { mood } of pages) {
    if (moodById.has(mood)) counts.set(mood, (counts.get(mood) ?? 0) + 1);
  }
  const [first, second] = [...counts].sort((a, b) => b[1] - a[1]);
  return { count: pages.length, commonMood: first && first[1] > (second?.[1] ?? 0) ? first[0] : null };
}

export function reflectDiary({ mood, body, day }, entries = []) {
  const words = String(body ?? '').replace(/\s+/gu, ' ').trim();
  if (mentions(words.replace(/想死我了/gu, ''), urgent)) {
    return {
      kind: 'immediate-support', title: '先让一个人陪你',
      message: '读到这里，我很在意你此刻的安全。如果这些话说的是你，可以现在联系一位信任的人，请对方陪着你。',
      suggestion: '如果你可能马上伤害自己，请联系当地急救，或请身边的人替你联系。你也可以发一句，「我现在可能不安全，能来陪我吗？」',
    };
  }

  const detected = signals.filter(({ matches }) => mentions(words, matches));
  const moodId = moodById.has(mood) ? mood : detected.length > 1 ? 'mixed' : detected[0]?.mood ?? 'neutral';
  const reply = moods[moodId];
  const theme = situations.find(({ matches }) => mentions(words, matches));
  const cue = detected.find((signal) => signal.mood === moodId);
  const latest = Number.isInteger(day) ? day : entries.reduce((max, entry) => Math.max(max, entry?.day ?? 0), 0);
  const recent = recentDiaryPages(entries, latest).filter((entry) => entry.day !== day);
  const recurring = ['tired', 'anxious', 'sad'].includes(moodId) &&
    recent.filter((entry) => entry.mood === moodId).length >= 2;
  const repeatedMood = recurring ? ` 这几天也有几页记下了「${moodById.get(moodId).label}」。愿你能给自己多留一点缓冲。` : '';

  return {
    ...reply,
    message: reply.message + repeatedMood,
    suggestion: moodId === 'mixed' ? reply.suggestion : theme?.suggestion ?? cue?.suggestion ?? reply.suggestion,
  };
}
