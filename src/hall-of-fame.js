import { HALL_DATA } from './hall-of-fame-data.js';

export const HALL_PROFILES = HALL_DATA;

const recurringCorrespondents = [
  'Ayao', 'Aunt Lin', 'Momo', 'Xiaohe', 'Xiaoti', 'Yingxue', 'Alu', 'Zhizhi',
  'Xiaorong', 'Yanzhi', 'Nianzhu', 'Xiaoji', 'Yutang', 'Qiaomai', 'Cencen', 'Shanshan',
];

const earlierLetters = {
  'jane-goodall': { id: 'gombe', sender: 'Xiaorong' },
  'wang-zhenyi': { id: 'moon-shadow', sender: 'Yanzhi' },
  'tu-youyou': { id: 'leaf-study', sender: 'Nianzhu' },
  'marie-curie': { id: 'radioactive', sender: 'Xiaoji' },
};

function stableNumber(text) {
  let value = 2166136261;
  for (const unit of text) value = Math.imul(value ^ unit.charCodeAt(0), 16777619);
  return value >>> 0;
}

const profilesByField = new Map();
for (const profile of HALL_PROFILES) {
  if (!profilesByField.has(profile.field)) profilesByField.set(profile.field, []);
  profilesByField.get(profile.field).push(profile);
}

export function fameLetter(profile, index = 0) {
  const seed = stableNumber(profile.slug);
  const earlier = earlierLetters[profile.slug];
  const sender = earlier?.sender ?? recurringCorrespondents[seed % recurringCorrespondents.length];
  const alternatives = profilesByField.get(profile.field).filter(({ slug }) => slug !== profile.slug);
  const order = (seed + index) >>> 0;
  const first = order % alternatives.length;
  const second = (first + 1 + ((seed >>> 8) % (alternatives.length - 1))) % alternatives.length;
  const choices = [alternatives[first].name, alternatives[second].name];
  choices.splice(order % 3, 0, profile.name);
  const article = /^[aeiou]/i.test(profile.occupation) ? 'an' : 'a';
  return {
    id: earlier?.id ?? 'hall-' + profile.slug,
    slug: profile.slug,
    sender,
    title: 'To ' + profile.title,
    body: profile.clue,
    question: 'Who does ' + sender + ' want to write to?',
    choices,
    answer: profile.name,
    hints: [
      sender + ' describes her as ' + article + ' ' + profile.occupation + '.',
      sender + ' adds, “' + profile.hint + '”',
    ],
    fact: sender + ' says the letter is for ' + profile.name + '. ' + profile.fact,
    source: profile.source,
    sourceLabel: profile.sourceLabel,
    sources: profile.sources ?? [{ label: profile.sourceLabel, url: profile.source }],
  };
}
