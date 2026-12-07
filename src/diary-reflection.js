export const DIARY_MOODS = [
  { id: 'calm', label: 'Calm', symbol: '○' },
  { id: 'happy', label: 'Happy', symbol: '☀' },
  { id: 'tired', label: 'Tired', symbol: '☾' },
  { id: 'anxious', label: 'Anxious', symbol: '∿' },
  { id: 'sad', label: 'Sad', symbol: '☂' },
  { id: 'mixed', label: 'Mixed', symbol: '☁' },
];

const moodById = new Map(DIARY_MOODS.map((mood) => [mood.id, mood]));

const moods = {
  calm: {
    kind: 'reflective', title: 'A quiet moment to keep',
    message: 'There was a moment of calm in your day. Even the ordinary things can become island memories worth keeping.',
    suggestion: 'Write down one detail from that moment. What did you see or hear? What were you doing?',
  },
  happy: {
    kind: 'encouragement', title: 'Keep a little of that joy',
    message: 'You wrote about a happy moment today. Give yourself a minute to remember what made you smile.',
    suggestion: 'Try adding “What made me happy today was…” so you can come back to that moment.',
  },
  tired: {
    kind: 'comfort', title: 'You can slow down today',
    message: 'You’ve made it this far today. If you’re tired, take a moment to rest. Everything you’ve already done still counts.',
    suggestion: 'Set aside one thing that can wait until tomorrow and give yourself a little time to rest.',
  },
  anxious: {
    kind: 'perspective', title: 'Take one small step',
    message: 'When several worries come up at once, it can be hard to see the next step. Give yourself a moment before you decide what to do.',
    suggestion: 'Write down one thing you can do right now. Let everything else wait on the page for a while.',
  },
  sad: {
    kind: 'comfort', title: 'Make room for sadness',
    message: 'You can leave some of today’s sadness here on the page. Take the next little while at your own pace.',
    suggestion: 'Try something small that feels comforting right now, like sitting by the window or sending a message to someone you trust.',
  },
  mixed: {
    kind: 'reflective', title: 'There’s room for both feelings',
    message: 'A day can hold several feelings at once. Write them down as they are and come back to sort through them when you feel ready.',
    suggestion: 'Try finishing both sentences. “At the time, I felt…” and “Right now, I hope…”',
  },
  neutral: {
    kind: 'reflective', title: 'A page for today',
    message: 'Writing down what happened can make a little quiet space in your day. You can leave the words here for now.',
    suggestion: 'If you’d like to keep writing, try “What I need most today is…”',
  },
  urgent: {
    kind: 'immediate-support', title: 'Reach out to someone now',
    message: 'I’m concerned about your safety. If this is how you’re feeling right now, contact someone you trust and ask them to stay with you.',
    suggestion: 'If you might hurt yourself soon, call your local emergency services or ask someone nearby to call. You can send a message like “I might not be safe right now. Can you come stay with me?”',
  },
};

const signals = [
  {
    matches: /平静|安静下来|心里踏实|很放松|从容|很自在|\b(?:calm(?:ed down)?|peaceful|relaxed|at ease|felt grounded)\b/iu,
    mood: 'calm',
  },
  {
    matches: /开心|高兴|快乐|愉快|满意|惊喜|成就感|(?:居然|终于)做到了|学会了|被夸|\b(?:happy|glad|joyful|pleased|proud|delighted|excited|pleasantly surprised|finally did it|made me smile|felt accomplished)\b/iu,
    mood: 'happy',
  },
  {
    matches: /疲惫|很累|太累|累坏|累了|累到|筋疲力尽|没力气|睡不够|熬夜|喘不过气|\b(?:tired|exhausted|worn out|wiped out|drained|fatigued|burnt out|burned out|sleep deprived|no energy|barely slept)\b/iu,
    mood: 'tired',
    suggestion: 'If there’s still something to do, pick one thing that can wait. Give yourself time to sit down and have a glass of water.',
  },
  {
    matches: /焦虑|担心|慌|心里没底|紧张|来不及|忙不过来|事情太多|怕做不好|压得|\b(?:anxious|worr(?:y|ied|ying)|nervous|overwhelmed|stressed|panick?(?:ing|ed)?|too much to do|running out of time)\b/iu,
    mood: 'anxious',
    suggestion: 'Write down what’s worrying you most and circle one small thing you could do today. It’s okay to stop there.',
  },
  {
    matches: /难过|伤心|低落|委屈|失落|沮丧|想哭|空落落|失望|孤单|孤独|\b(?:sad|upset|heartbroken|disappointed|discouraged|lonely|feeling down|want(?:ed)? to cry|felt empty)\b/iu,
    mood: 'sad',
  },
];

const situations = [
  {
    matches: /孤单|孤独|没人说话|一个人扛|没有人听|没人理解|很想念|\b(?:lonely|no one to talk to|nobody listens|nobody understands|feel alone|miss you|miss them)\b/iu,
    suggestion: 'If you’d like someone to talk to, you can send a simple message. “I’ve had a rough day. Do you have a minute to listen?”',
  },
  {
    matches: /吵架|争执|误会|被批评|被拒绝|被责怪|生闷气|不被理解|\b(?:argu(?:ed|ment)|had a fight|misunderstood|misunderstanding|criticized|rejected|blamed)\b/iu,
    suggestion: 'Write down what you wish the other person had heard. When you’re ready, you can decide whether to say it out loud.',
  },
  {
    matches: /重新做了一份|重做了一份|及时补救|已经补救|把错误改了|\b(?:made it again|redid it|fixed (?:it|the mistake)|made things right)\b/iu,
    suggestion: 'Write down what you did to fix it. When you read this page again, you’ll see the mistake and how you handled it.',
  },
  {
    matches: /失败|出错|搞砸|做错|没做好|做不好|没通过|觉得自己很差|\b(?:failed|messed up|got it wrong|get it wrong|made a mistake|went wrong|screwed up)\b/iu,
    suggestion: 'Write down one detail you’d like to try again tomorrow. It’s okay to call it a day here.',
  },
  {
    matches: /完成了|做到了|学会了|顺利完成|第一次成功|有进步|得到了表扬|\b(?:finished|succeeded|did it|made progress|learned how|got praised|first success)\b/iu,
    suggestion: 'Make a note of how you did it, even if it was just one small step. You can come back to this page when you need some courage.',
  },
];

const urgent = /不想活|活不下去|想(?:要)?(?:自杀|寻死|结束自己的生命|伤害自己)|打算(?:自杀|伤害自己)|准备(?:自杀|伤害自己)|想死|\b(?:i (?:want|wish|plan|intend|am going) to (?:die|kill myself|end my life|hurt myself)|i wish i (?:were|was) dead|i (?:don't|do not) want to (?:live|be alive)|i (?:can't|cannot) go on living|i(?:'m| am) (?:suicidal|going to (?:kill myself|end my life|hurt myself))|i(?:'m| am) (?:thinking about|planning on) (?:killing myself|ending my life|hurting myself))\b/iu;
const negatingPrefix = /(?:不|没|没有|未)(?:是|再|曾|感到|觉得|那么|太|怎么|很|会|有)*$|\b(?:(?:not|never|no longer|ain't|isn't|wasn't|weren't|aren't|don't|didn't|can't) +)(?:(?:feel(?:ing)?|seem|be|been|really|very|that|especially|at all|so) +){0,3}$/iu;

function mentions(text, pattern) {
  return [...text.matchAll(new RegExp(pattern.source, pattern.flags + 'g'))].some((match) =>
    !negatingPrefix.test(text.slice(Math.max(0, match.index - 42), match.index)));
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

function recurringNote(moodId) {
  return ' You’ve felt ' + moodById.get(moodId).label.toLowerCase() +
    ' several times this week. Give yourself some room to take things slowly.';
}

const legacyTitles = new Map([
  ['留住今天的平静', 'calm'],
  ['把这点开心收好', 'happy'],
  ['今天可以慢一点', 'tired'],
  ['把眼前的事放小一点', 'anxious'],
  ['给难过留个座位', 'sad'],
  ['这一页容得下两种心情', 'mixed'],
  ['今天的一页已留好', 'neutral'],
  ['先让一个人陪你', 'urgent'],
]);

const legacySuggestions = new Map([
  ['如果手边还有事，挑一件可以稍后再做的。先给自己一个坐下来喝水的空当。', signals[2].suggestion],
  ['把最挂心的那件事写出来，圈一个今天还能做的小动作。可以做到那里就停。', signals[3].suggestion],
  ['如果此刻想找人说说，可以先发一句，「今天有点难过，你有空听我讲两句吗？」', situations[0].suggestion],
  ['可以先写下那一刻你希望对方听见的话。等你准备好了，再决定要不要说出口。', situations[1].suggestion],
  ['可以把你后来怎么补救的也记下来。下次回看这页时，你会同时看到出错的那一刻，和你处理它的办法。', situations[2].suggestion],
  ['选一处你明天想再试试的细节，记到纸上。今天先到这里也可以。', situations[3].suggestion],
  ['记一记你是怎么做到的，哪怕只是一个小动作。下次需要勇气时，可以回来看看这一页。', situations[4].suggestion],
]);

export function localizeSavedDiaryReply(reply) {
  const moodId = legacyTitles.get(reply?.title);
  if (!moodId) return reply;

  const translated = moods[moodId];
  const recurring = moodById.has(moodId) && reply.message.includes('这几天也有几页记下了');
  return {
    ...translated,
    message: translated.message + (recurring ? recurringNote(moodId) : ''),
    suggestion: legacySuggestions.get(reply.suggestion) ?? translated.suggestion,
  };
}

export function reflectDiary({ mood, body, day }, entries = []) {
  const words = String(body ?? '').replace(/\s+/gu, ' ').replaceAll('’', "'").trim();
  if (mentions(words.replace(/想死我了/gu, ''), urgent)) return { ...moods.urgent };

  const detected = signals.filter(({ matches }) => mentions(words, matches));
  const moodId = moodById.has(mood) ? mood : detected.length > 1 ? 'mixed' : detected[0]?.mood ?? 'neutral';
  const reply = moods[moodId];
  const theme = situations.find(({ matches }) => mentions(words, matches));
  const cue = detected.find((signal) => signal.mood === moodId);
  const latest = Number.isInteger(day) ? day : entries.reduce((max, entry) => Math.max(max, entry?.day ?? 0), 0);
  const recent = recentDiaryPages(entries, latest).filter((entry) => entry.day !== day);
  const recurring = ['tired', 'anxious', 'sad'].includes(moodId) &&
    recent.filter((entry) => entry.mood === moodId).length >= 2;

  return {
    ...reply,
    message: reply.message + (recurring ? recurringNote(moodId) : ''),
    suggestion: moodId === 'mixed' ? reply.suggestion : theme?.suggestion ?? cue?.suggestion ?? reply.suggestion,
  };
}
