export const OUTDOORS = {
  'npc-hiker': {
    kind: 'climb', name: 'Rock Climbing', site: 'Northwest Hills',
    lessons: ['Look for cracks in the wall and ledges where you can get a good foothold.', 'Set your feet before you move your other hand.', 'Stay close to the rock and keep your knees slightly bent.', 'Find a wide foothold where you can stop and switch hands.', 'Follow the pale ridge up to the platform. I will meet you at the top.'],
    invite: 'Want me to teach you how to rock climb?',
  },
  'npc-swimmer': {
    kind: 'swim', name: 'Swimming', site: 'Stillwater Lake',
    lessons: ['Let\'s start in the shallows by the shore, where you can stand comfortably.', 'Relax your shoulders, and when you lift your head, look where you want to go.', 'Try alternating your strokes at a steady pace.', 'Use a buoy as a landmark. You can rest when you get to it.', 'The water is calmest along this short route through the cove. We can swim it together.'],
    invite: 'Want me to teach you how to swim?',
  },
  'npc-paddler': {
    kind: 'row', name: 'Rowing', site: 'Reed River',
    lessons: ['Hold both oars level and check how much room you have on either side.', 'To turn the bow, push the water on the opposite side.', 'Follow the buoys toward midstream as you pass the bend in the reeds.', 'Once you are back in the shallows, pull the oars in before you step ashore.', 'I have rowed this stretch before. Three little buoys mark the route.'],
    invite: 'Want me to teach you how to row?',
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
