// The course categories come from HerIsland's interest wall. Lessons and islanders are original.
export const HOBBY_COURSES = [
  {
    id: 'watercolor', name: 'Coastal Watercolor', category: 'Painting & Art', artifact: 'Brush set and mini easel',
    teacher: 'Qingzi', visitor: 1, color: '#7799a7', icon: '✦', duration: 8500,
    intro: 'Take your time choosing a blue. Look first at the horizon, then at the water by your feet.',
    steps: ['Dip your brush in clean water and wet the paper.', 'Lay in the sea with turquoise and gray-green, from the horizon to the shore.', 'Let the edge dry a little, then add two strokes of white surf.'],
    story: 'Susanna left one of your paintings by the window. A few days later, a child who was afraid of water asked you to paint the sea with her. You sat on steps well above the tide line and painted until she wanted a fresh sheet and a bigger sea.',
    teaching: 'You use two strokes to show light and dark, then ask everyone to paint the sea as they see it. Someone paints it purple. You leave her picture by the window to dry.',
  },
  {
    id: 'crochet', name: 'Crochet', category: 'Crafts & Fiber Arts', artifact: 'Yarn and crochet hook',
    teacher: 'Guizhi', visitor: 0, color: '#c58b90', icon: '◌', duration: 9000,
    intro: 'My first coaster came out with six corners. Relax your shoulders and take your time picking up the yarn.',
    steps: ['Untangle the yarn and pinch the loose end.', 'Pass the hook through the loop and catch the working yarn.', 'Gently draw a new loop through.'],
    story: 'You tucked your coaster under the corner of the post office desk. During the first rain of winter, Lu Qing arrived with an old sweater. You put your leftover yarns together and crocheted a row of coasters, each a different color.',
    teaching: 'Someone is pulling the yarn too tight. You undo two stitches of your own and show her how to leave a little slack as you try again.',
  },
  {
    id: 'ukulele', name: 'Ukulele', category: 'Music', artifact: 'Ukulele',
    teacher: 'Kuiyin', visitor: 5, color: '#ba9869', icon: '♫', duration: 8500,
    intro: 'Ease up on your left hand. Keep to the beat on the first pass. I will count with you.',
    steps: ['Steady the neck with one hand.', 'Hold the chord and relax your wrist.', 'Brush across all four strings at a steady tempo.'],
    story: 'A quick shower came just before closing time. Lin Xian propped the door open, and you played half a song for the passersby. Both cats lay on the dry threshold and stayed until the last note.',
    teaching: 'You break the tune into four-beat phrases and let everyone take a turn strumming. Kuiyin taps out the beat by the window, and at the end you all play through it together.',
  },
  {
    id: 'photography', name: 'Film Photography', category: 'Photography', artifact: 'Film camera, photo clips, and prints',
    teacher: 'Xiaoting', visitor: 3, color: '#6a8c83', icon: '◉', duration: 8500,
    intro: 'You can spend all day waiting for the perfect moment through a viewfinder. See where the light falls and take a picture.',
    steps: ['Raise the camera and hold it steady.', 'Frame the shapes by the window.', 'Press the shutter, then advance the film.'],
    story: 'An unsigned parcel arrived at the post office. Inside was the film you and Zhou Lan had shot. One frame held an entire window. Another caught half a blurry cat tail. Zhou Lan marked the back of the print with a check to say it was a keeper.',
    teaching: 'You save the window seat for those who want to try shooting into the light and give each person one frame to catch something they usually miss.',
  },
  {
    id: 'baking', name: 'Cookie Baking', category: 'Baking', artifact: 'Rolling pin and cookie cutters',
    teacher: 'Auntie Lin', visitor: 0, color: '#d6a071', icon: '✿', duration: 9000,
    intro: 'When the dough softens, give it a rest. Today we will roll it out to an even thickness.',
    steps: ['Place the dough in the center of the board.', 'Roll gently with both hands, smoothing out the thicker spots.', 'Cut out a few cookies and leave room between them.'],
    story: 'Yan Nuan\'s old star cutter had lost a point. You baked a batch anyway. The children reached for the lopsided stars first and said they looked like they had tails.',
    teaching: 'You show how to apply even pressure with both hands and keep the crooked cookies for everyone to share.',
  },
  {
    id: 'electronics', name: 'Snap Circuits', category: 'Games & Technology', artifact: 'Snap-circuit kit and mini robot',
    teacher: 'Jiahe', visitor: 2, color: '#8184a4', icon: '▦', duration: 9000,
    intro: 'Nothing in this kit needs soldering. I will steady the board while you press the short connector into place.',
    steps: ['Seat the little blocks in the baseboard slots.', 'Press the connector between the switch and the lamp block.', 'Flip the switch and check that the lamp lights up.'],
    story: 'Qin Qiu invited the lighthouse keeper to sit in. When her little lamp lit up, the whole table went quiet. She said it felt like lighting the real beacon for the first time, and later drew a little lamp on every assignment.',
    teaching: 'You ask everyone to lay out a circuit, then look together for loose connections. By the end, little lamps glow all over the table.',
  },
  {
    id: 'gardening', name: 'Seaside Container Gardening', category: 'Plants & Gardening', artifact: 'Small houseplant and watering can',
    teacher: 'Huayin', visitor: 4, color: '#81986d', icon: '❧', duration: 8500,
    intro: 'Look at the soil first. This pot needs very little water today. Stop once the surface turns dark.',
    steps: ['Steady the pot and inspect the soil.', 'Bring the spout close to the soil and pour slowly.', 'Shake the drops from the leaves and turn the pot toward the window.'],
    story: 'When you divided the seedlings with Auntie Hua, you kept the shortest one. It was the first to put out a new leaf. Auntie Hua wrote the date on the bottom of the pot so visitors could turn it over and see.',
    teaching: 'You pass around three pots with different soil moisture levels, then show everyone with Huayin how to let the water soak in slowly.',
  },
  {
    id: 'collecting', name: 'Pin Collecting', category: 'Collections & Keepsakes', artifact: 'Pin display board and souvenir postcards',
    teacher: 'Taoli', visitor: 1, color: '#be826c', icon: '◇', duration: 8500,
    intro: 'I usually start with the afternoon I remember and write the date afterward. Which pin would you like to put first today?',
    steps: ['Pick a harbor pin from the wooden box.', 'Write where it came from on a card.', 'Fasten the pin to the board and straighten the card.'],
    story: 'While sorting the old collection, you found a pin with a penciled name on the back that would not rub off. Shen Yan left the story open and moved it somewhere people could see it better.',
    teaching: 'You show how to label each item with a date, its origin, and one line about what you remember. Small cards soon cover the table.',
  },
  {
    id: 'tennis', name: 'Tennis Strokes', category: 'Sports & Outdoors', artifact: 'Tennis racket',
    teacher: 'Mujin', visitor: 3, color: '#98a16e', icon: '◍', duration: 9000,
    intro: 'We will shadow swing indoors and leave the balls for the yard. Loosen your grip and turn your body through the swing.',
    steps: ['Hold the grip loosely in one hand and steady the racket with the other.', 'Turn your shoulders and bring the racket to one side.', 'Swing gently forward and let your hand follow through.'],
    story: 'It was windy the day the yard got new court lines. Li Huai asked everyone to put down their rackets and hold the curling court plan flat. After class, you weighed down one corner with an old shell.',
    teaching: 'You demonstrate a shadow swing in the clear area, wait for everyone to find a spot, and lead them through it together.',
  },
];

const byId = new Map(HOBBY_COURSES.map(course => [course.id, course]));
export const findHobby = (id) => byId.get(id);

const DAILY_LIMIT = 2;
const teacherSendoffs = [
  'You did great work today. Go get some rest. I look forward to seeing you tomorrow.',
  'That is enough for today. Remember how that last try felt and we will pick it up tomorrow.',
  'You have put in two good sessions. Take a walk by the sea and tell me what you saw tomorrow.',
  'Let\'s put today\'s work away. Give it a little time to sink in. See you tomorrow.',
  'Good work. Have a glass of water before you go. Tomorrow we will start with your favorite part.',
  'I saw how far you came today. Sleep well. Your workbench will be here tomorrow.',
];

const lessonPlans = {
  watercolor: [
    ['Wet-on-Wet Seascape'],
    ['Dry-Brush Rocks','Fine brush and coastal color swatches','Mix three stone colors with the fine brush.','Stipple the rocks with a nearly dry brush.','Leave the paper white along the crests of the waves.'],
    ['Coastal Painting Study','Easel, broad brush, and fine brush','Block in the sky, sea, and shore.','Switch to a fine brush to separate the nearby rocks from the sails in the distance.','Let the paint dry, then add warm strokes for the plants along the shore.'],
  ],
  crochet: [
    ['Starting a Chain'],
    ['Changing Colors for Stripes','Two colors of yarn and a crochet hook','Leave a tail at the end of the previous row.','Switch to the second color and crochet a full stripe.','Weave the tails through the stitches on the back.'],
    ['Edging a Coaster','Assorted yarn, coaster, and crochet hook','Lay the swatch flat and check the stitches on all four sides.','Crochet a border around the coaster.','Tighten the last stitch and tidy the corners.'],
  ],
  ukulele: [
    ['Four-Beat Strumming'],
    ['Switching Between Two Chords','Ukulele and chord notes','Hold the first chord firmly.','Move your fingers to the second chord before the next beat.','Play two bars in a row at the same tempo.'],
    ['Arpeggios and Playing Together','Ukulele and rhythm cards','Steady the neck and pluck the four strings separately.','Keep the beat while you change chords.','Follow the teacher\'s tempo through the final section.'],
  ],
  photography: [
    ['Framing and the Shutter'],
    ['Framing in Light and Shadow','Film camera and exposure reference card','Raise the camera and frame the bright area by the window.','Move to the still life in the shadows, change the angle, and shoot again.','Put down the camera and note the light in both shots on the reference card.'],
    ['Developing Film and Choosing a Print','Camera, contact sheets, and photo clip','Make several exposures of the light by the window.','Put the camera down and compare prints with different exposures.','Choose one to keep and clip it up to dry.'],
  ],
  baking: [
    ['Rolling Even Dough'],
    ['Cutting Shapes and Laying Out the Tray','Cookie cutters, board, and baking sheet','Roll the dough to an even thickness.','Take turns cutting shapes and moving them to the baking sheet.','Arrange the cookies in rows with room to spread.'],
    ['Baking a Batch of Cookies','Countertop oven, oven mitts, and baking sheet','Put on oven mitts and slide the baking sheet into the oven.','Close the door and wait for the cookie edges to turn golden.','Remove the sheet and set it on the board to cool.'],
  ],
  electronics: [
    ['Wiring One Lamp'],
    ['Wiring Two Lamps','Lamp blocks and branch connector','Connect the second lamp block to the branch.','Press both connectors into place.','Flip the switch and check that both lamps light up.'],
    ['Building a Windowsill Night-Light','Low-voltage blocks, lampshade, and two switches','Connect both lighting circuits inside the box.','Test the switches one at a time and check which lights come on.','Fit the shade and switch on the full set of windowsill lights.'],
  ],
  gardening: [
    ['Checking Soil and Watering'],
    ['Repotting a Seedling','Two pots and a hand trowel','Support the seedling below its leaves and gently lift it out.','Set the root ball in the new pot on a layer of soil.','Firm the soil around it and turn the pot toward the window.'],
    ['Pruning and Plant Care','Mature plant, pruning snips, and seedling pot','Start at the rim of the pot and look for crowded stems.','Trim two older leaves that block the light from new growth.','Tidy the plant and pot, keeping healthy stems for propagation.'],
  ],
  collecting: [
    ['Labeling Your First Pin'],
    ['Sorting by Place of Origin','Pin board, index cards, and archive stamp','Group the harbor pins together and do the same for the post office pins.','Add dates and places of origin to the index cards.','Stamp the record and pin it to the board.'],
    ['Setting Up a Small Island Exhibit','Standing display board, pins, and exhibit labels','Choose three pins that tell a story together.','Arrange them on the display board with their labels.','Check the display from the visitor\'s side and adjust the heights.'],
  ],
  tennis: [
    ['Forehand Shadow Swing'],
    ['Linking Forehand and Backhand','Tennis racket and footwork mat','Turn your shoulders and follow through on a forehand.','Return to your backhand stance with both hands steady on the racket.','Alternate between the two swings. Return to ready position after each follow-through.'],
    ['Tossing and Hitting a Foam Ball','Foam ball, tennis racket, and practice mat','Gently toss the foam ball with your free hand.','Let it drop to a comfortable height, then bring the racket face through.','Reset your feet and get ready for the next ball.'],
  ],
};

export function hobbyLesson(id, progress = 0) {
  const course = findHobby(id);
  if (!course) return null;
  const level = Math.max(0,Math.min(90,Math.floor(Number(progress) || 0)));
  const tier = level >= 60 ? 2 : level >= 30 ? 1 : 0;
  const [title, artifact = course.artifact, ...steps] = lessonPlans[id][tier];
  return { tier, title, artifact, steps: tier ? steps : course.steps, duration: course.duration + Math.floor(level / 10) * 1400 };
}

export function hobbyDailyCount(state) {
  const { day, completed } = state.hobbies?.daily ?? {};
  return day === state.day && Number.isInteger(completed) ? Math.max(0,Math.min(DAILY_LIMIT,completed)) : 0;
}

export function hobbyDailyRemaining(state) {
  return DAILY_LIMIT - hobbyDailyCount(state);
}

export function hobbyTeacherSendoff(state) {
  return teacherSendoffs[(Math.max(1,state.day || 1) - 1) % teacherSendoffs.length];
}

const professors = {
  watercolor: { name: 'Susanna', role: 'Coastal painting mentor', visitor: 5, trim: '#ad8292',
    activity: 'Low Tide Painting Meet', detail: 'Meet at the steps on West Beach after the tide goes out. Bring two sheets. On the first, paint the main colors you see right away. On the second, show how they change ten minutes later.' },
  crochet: { name: 'Lu Qing', role: 'Fiber arts mentor', visitor: 2, trim: '#927a96',
    activity: 'Scrap Yarn Night', detail: 'Bring leftover yarn in colors you have had trouble matching. We will spread it out, crochet a square each, and piece the squares into a workshop tablecloth.' },
  ukulele: { name: 'Lin Xian', role: 'Island string music organizer', visitor: 1, trim: '#bb9a62',
    activity: 'Four Beats at the Harbor', detail: 'Come to the harbor at dusk. We will use two chords and take turns playing four beats each. New players can keep time, and anyone passing by can stop to listen.' },
  photography: { name: 'Zhou Lan', role: 'Darkroom and photography mentor', visitor: 4, trim: '#717e9b',
    activity: 'One Roll Photo Walk', detail: 'Take just three frames each on the walk from the post office to the harbor. I want to see what each of us chose to keep from the same stretch of road.' },
  baking: { name: 'Yan Nuan', role: 'Community baking mentor', visitor: 5, trim: '#bf8b67',
    activity: 'Neighborhood Cookie Swap', detail: 'Divide one batch of dough among a few households and let each make a different shape. Bring your cookie tins to the long table in the afternoon and label each with its ingredients.' },
  electronics: { name: 'Qin Qiu', role: 'Interactive installation mentor', visitor: 0, trim: '#8781a5',
    activity: 'Light Up the Windowsill', detail: 'Build little light-up scenes for the windowsill with low-voltage circuit blocks. They only need to shine brightly enough for you to pick out your own from outside.' },
  gardening: { name: 'Auntie Hua', role: 'Island gardening mentor', visitor: 3, trim: '#729579',
    activity: 'Windowsill Seedling Swap', detail: 'Bring your crowded seedlings. We will choose suitable pots and match each seedling to a new windowsill with the right light. Remember to put your name on the pot you take home.' },
  collecting: { name: 'Shen Yan', role: 'Local collections mentor', visitor: 5, trim: '#b47a69',
    activity: 'One Small Thing from the Island', detail: 'Bring a small object connected to the island. Write three things on its label: where it came from, its date, and why it belongs here.' },
  tennis: { name: 'Li Huai', role: 'Outdoor sports mentor', visitor: 2, trim: '#879879',
    activity: 'Neighborhood Foam Ball Day', detail: 'When the wind dies down, we will play with foam balls in the yard. Each group will see how long they can keep a rally going. Checking the wind, warming up, and looking after your partners are all part of the session.' },
};
export const findHobbyProfessor = (id) => professors[id];

function hobbyBook(state) {
  if (!state.hobbies || typeof state.hobbies !== 'object' || Array.isArray(state.hobbies)) state.hobbies = {};
  const book = state.hobbies;
  if (!book.levels || typeof book.levels !== 'object' || Array.isArray(book.levels)) book.levels = {};
  if (!book.taught || typeof book.taught !== 'object' || Array.isArray(book.taught)) book.taught = {};
  if (!book.professors || typeof book.professors !== 'object' || Array.isArray(book.professors)) book.professors = {};
  return book;
}

export function hobbyProgress(state, id) {
  if (!byId.has(id)) return 0;
  const value = state.hobbies?.levels?.[id];
  return Number.isFinite(value) ? Math.max(0, Math.min(100, Math.floor(value))) : 0;
}

export function hobbySummary(state) {
  return HOBBY_COURSES.map(({ id, name, category, teacher }) => ({
    id, name, category, teacher, professor: professors[id].name,
    progress: hobbyProgress(state, id), metProfessor: hasMetHobbyProfessor(state,id),
    taught: Math.max(0, Math.floor(Number(state.hobbies?.taught?.[id]) || 0)),
  }));
}

export function hasMetHobbyProfessor(state, id) {
  return byId.has(id) && state.hobbies?.professors?.[id] === true;
}

export function meetHobbyProfessor(state,id) {
  const professor=byId.has(id) ? findHobbyProfessor(id) : null;
  if (!professor || hobbyProgress(state,id) < 100) {
    return { ok:false, message:'Reach 100 XP in this hobby to visit the professor.' };
  }
  const first=!hasMetHobbyProfessor(state,id);
  if (first) hobbyBook(state).professors[id] = true;
  return { ok:true, first, professor };
}

export function activeHobbyJob(state) {
  const job = state.hobbies?.job;
  const course = findHobby(job?.id);
  if (!course || (job.mode !== 'study' && job.mode !== 'teach') ||
      !Number.isFinite(job.startedAt) || !Number.isFinite(job.readyAt) ||
      job.readyAt <= job.startedAt) return null;
  return job;
}

export function startHobby(state, id, now = Date.now(), mode = 'study') {
  const course = findHobby(id);
  if (!course || !Number.isFinite(now) || (mode !== 'study' && mode !== 'teach')) {
    return { ok: false, message: 'This lesson is unavailable right now.' };
  }
  if (activeHobbyJob(state)) return { ok: false, message: 'Please finish your current lesson first.' };
  const progress = hobbyProgress(state, id);
  if (mode === 'study' && progress >= 100) return { ok: false, message: 'You have mastered this hobby and can teach a class.' };
  if (mode === 'teach' && progress < 100) return { ok: false, message: 'Reach 100 XP to teach this hobby.' };
  if (mode === 'study' && !hobbyDailyRemaining(state)) return { ok: false, message: hobbyTeacherSendoff(state) };
  const book = hobbyBook(state);
  const duration = mode === 'study' ? hobbyLesson(id,progress).duration : course.duration;
  book.job = { id, mode, lessonLevel: progress, startedAt: now, readyAt: now + duration };
  return { ok: true, job: book.job };
}

export function finishHobby(state, now = Date.now()) {
  const job = activeHobbyJob(state);
  if (!job || !Number.isFinite(now) || now < job.readyAt) return null;
  const course = findHobby(job.id);
  const book = hobbyBook(state);
  const previous = hobbyProgress(state, job.id);
  delete book.job;
  if (job.mode === 'teach') {
    if (previous < 100) return null;
    book.taught[job.id] = Math.max(0, Math.floor(Number(book.taught[job.id]) || 0)) + 1;
    return { ok: true, id: job.id, mode: job.mode, progress: previous, message: course.teaching };
  }
  if (!hobbyDailyRemaining(state)) return null;
  const progress = Math.min(100, previous + 10);
  book.daily = { day: state.day, completed: hobbyDailyCount(state) + 1 };
  book.levels[job.id] = progress;
  const sendoff = hobbyDailyRemaining(state) ? '' : hobbyTeacherSendoff(state);
  return {
    ok: true, id: job.id, mode: job.mode, previous, progress, sendoff, unlocked: previous < 100 && progress === 100,
    message: progress === 100 ? course.name + ' mastered. Visit the professor to unlock its story.' :
      progress >= 60 && previous < 60 ? course.name + ' has reached 60 XP. You can enter a contest at the Outdoor Stage in the Sports Fields.' :
        course.name + ' XP +' + (progress - previous) + '. Total: ' + progress + ' / 100.',
  };
}
