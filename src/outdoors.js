export const OUTDOORS = {
  'npc-hiker': {
    kind: 'climb', name: '攀岩', site: '西北丘陵',
    lessons: ['先看看岩壁上的裂隙和能踩稳的凸面。', '脚站稳后再移动另一只手。', '身体贴近岩面，膝盖留一点弯度。', '找一处宽踏点停下来换手。', '最后沿浅色岩脊登上平台，我会在上面等你。'],
    invite: '要不要和我学攀岩？',
  },
  'npc-swimmer': {
    kind: 'swim', name: '游泳', site: '静水湖',
    lessons: ['今天先找岸边可以站稳的浅水。', '放松肩膀，抬头时看看你要游到哪。', '试着有节奏地交替划水。', '找浮标做参照，到浮标边可以歇会儿。', '湖湾里这条短路线最平静，我们可以一起游一趟。'],
    invite: '要不要和我学游泳？',
  },
  'npc-paddler': {
    kind: 'row', name: '划船', site: '芦苇河',
    lessons: ['先把桨举平，看看两侧船舷还有多少空间。', '船头要转弯时，试试用另一侧的桨推水。', '过芦苇弯的时候沿浮标靠近河心。', '回到靠岸的浅水处，记得先把桨收回船里。', '我已经划过这一段，河道上的三个小浮标可以带路。'],
    invite: '要不要和我学划船？',
  },
};

export function outdoorProgress(state, id) {
  return state.outdoorTraining?.[id] || { streak: 0, day: null, lessons: 0, accepted: false, outings: 0 };
}

function updateProgress(state, id, progress) {
  state.outdoorTraining ??= {};
  state.outdoorTraining[id] = progress;
  return progress;
}

export function outdoorConversation(state, id) {
  const progress = outdoorProgress(state, id);
  if (progress.day === state.day) return progress;
  return updateProgress(state, id, { ...progress, day: state.day,
    streak: progress.day === state.day - 1 ? progress.streak + 1 : 1,
    invited: Boolean(progress.invited || progress.streak >= 2 && progress.day === state.day - 1) });
}

export function chooseTraining(state, id) {
  const progress = outdoorProgress(state, id);
  if (progress.invited && !progress.accepted) updateProgress(state, id, { ...progress, accepted: true });
}

export function takeLesson(state, id) {
  const course = OUTDOORS[id];
  const progress = outdoorProgress(state, id);
  if (!course || !progress.accepted || progress.lessons >= course.lessons.length) return null;
  updateProgress(state, id, { ...progress, lessons: progress.lessons + 1 });
  return course.lessons[progress.lessons];
}

export function recordOuting(state, id) {
  const progress = outdoorProgress(state, id);
  if (progress.lessons < OUTDOORS[id].lessons.length) return;
  updateProgress(state, id, { ...progress, outings: progress.outings + 1 });
}
