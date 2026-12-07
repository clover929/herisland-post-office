import { HOBBY_COURSES, findHobby, hobbyProgress } from './hobby-courses.js';

const milestones = [10, 30, 60, 80, 100];
const annotations = {
  watercolor: [
    'You began this one on wet paper. The patch of white you left on the horizon already looks like light.',
    'You waited for the first wash to dry, and now the two layers of blue stay distinct.',
    'Three strokes were enough to paint the white surf. You can bring this to the Outdoor Stage in the Sports Fields.',
    'You let a cool violet and a warm gray meet under the clouds. Clip this color study into the album too.',
    'You picked your own colors for the sea this time. Bring a fresh sheet of paper when you visit Susanna.',
  ],
  crochet: [
    'Keep the loops in the first row loose enough for the hook to slip into them on the next.',
    'The color change is much smoother. Leave that first crooked loop in the photo too.',
    'Your swatch lies flat now. You can show it to the audience at the Outdoor Stage.',
    'The edging sits flat without puckering the center. Try photographing the whole pattern on another table.',
    'The final stitch tucks neatly into the back. Bring your yarn scraps when you visit Lu Qing.',
  ],
  ukulele: [
    'Today you worked on keeping four steady beats. Once you relaxed your wrist, the sound softened.',
    'You kept the beat while changing chords. Try varying how loud you play next time, if you feel like it.',
    'You can join the two passages now. Your rhythm will carry even in the wind at the Outdoor Stage.',
    'You left a beat of silence at the end of the phrase. It sounds like someone just opened the door.',
    'You made up that last ending yourself. Play it for Lin Xian when you see her.',
  ],
  photography: [
    'For your first frame, just hold the camera steady and press the shutter wherever you are.',
    'You kept some shadow by the window. The wall texture still shows in the developed frame.',
    'You kept the backlit frame in your selection. Bring it to the Outdoor Stage if you would like to show it.',
    'Set these two frames side by side and you can see how far the light moved across the window.',
    'The whole roll is developed. Bring the strips to Zhou Lan and she will help you choose the first print.',
  ],
  baking: [
    'Once the dough is roughly even, stop rolling. That crooked cookie in the photo is worth keeping too.',
    'Leave enough room between the cookies on the sheet so they can spread as they bake.',
    'The edges have picked up color in the oven. Let the cookies cool a little before taking them to the Outdoor Stage.',
    'You are starting to tell when the cookies are ready by their color. You held the tray steady as you took it out.',
    'Several shapes came out of one batch. Take the one you most want to keep to Yan Nuan.',
  ],
  electronics: [
    'Press the connectors all the way down before flipping the switch. Remember which way the board faced this time.',
    'Your circuit has a clear path now. You can trace it to find a loose connection.',
    'The little lamp stays lit now. When you take it to the Outdoor Stage, show everyone the switch first.',
    'You tried two brightness levels. Even the dimmer lamp is visible by the window.',
    'You checked the whole circuit before switching it on. Qin Qiu will want to see how you arranged it.',
  ],
  gardening: [
    'Tip the can back as soon as the soil darkens. This seedling likes a little water at a time, poured slowly.',
    'The old soil is still holding the roots together. You only need enough fresh soil to fill the gaps.',
    'The plant by the window has a new leaf. You can give it a little turn on the Outdoor Stage.',
    'You straightened the seedling after separating it. Now turn it a little so it faces the window.',
    'Both plants have settled in. Write today\'s date on the bottom and take one to Auntie Hua.',
  ],
  collecting: [
    'You chose a pin whose origin you remember. Write a little about that afternoon on the back of the card.',
    'You grouped the old harbor pins and left a space for the next one.',
    'Write a line for this item\'s label and you can take it to the Outdoor Stage.',
    'These two cards have different dates. You can record why you arranged them together.',
    'This page feels complete. Ask Shen Yan what she thinks of the order you chose.',
  ],
  tennis: [
    'You practiced turning your shoulders in today\'s shadow swings. A loose grip gave your wrist time to follow.',
    'Your weight came back between your feet as you finished the backhand. Remember that feeling.',
    'Both strokes are smoother now. When you sign up at the Outdoor Stage, have a look at the courts next to it.',
    'That change of direction was steady. Shorten the preparation a little and you will be ready for the next ball.',
    'You can adjust your position while keeping a rally going now. Ask Li Huai about her next practice.',
  ],
};

const photoCache = new Map();

export const HOBBY_ALBUM_STYLE = `
.hobby-album .hobby-album-progress{font-variant-numeric:tabular-nums;margin-bottom:.8rem}
.hobby-album .hobby-album-choices{display:flex;flex-wrap:wrap;gap:.28rem;margin:.6rem 0 .9rem}
.hobby-album .hobby-album-choices button,.hobby-album .hobby-album-milestones button{font-size:.74rem;padding:.31rem .48rem}
.hobby-album button[aria-pressed="true"]{background:#4d6a5b;color:#fff7df;border-color:#4d6a5b}
.hobby-album button[aria-pressed="true"]:hover{background:#435f51;color:#fff7df}
.hobby-album .hobby-album-page{padding:.65rem;background:#e9ddbc;border:1px solid #decba3;border-radius:5px 14px 14px 5px;box-shadow:inset 3px 0 #cbb58e}
.hobby-album .hobby-album-spread{display:grid;grid-template-columns:minmax(0,1.24fr) minmax(0,1fr);align-items:start;gap:.62rem}
.hobby-album .hobby-album-print{display:grid;gap:.38rem;margin:0;background:#fff1d0;padding:.28rem .28rem .39rem;box-shadow:0 2px 5px #886d4662;transform:rotate(-1.2deg)}
.hobby-album .hobby-album-print img{display:block;width:100%;height:auto;aspect-ratio:14/9;background:#b39b75;object-fit:cover}
.hobby-album .hobby-album-print figcaption{text-align:center;color:#5b5b43;font-size:.70rem;font-variant-numeric:tabular-nums;letter-spacing:.03em}
.hobby-album .hobby-album-note{padding:.15rem .05rem;margin:0;color:#4c5243;font-size:.81rem}
.hobby-album .hobby-album-note p{font-family:Georgia,"Songti SC",serif;color:#454c40;font-size:.82rem;line-height:1.65;padding-bottom:.28rem}
.hobby-album .hobby-album-note cite{display:block;text-align:right;font-size:.71rem;color:#6d6752;font-style:normal}
.hobby-album .hobby-album-milestones{display:flex;flex-wrap:wrap;gap:.35rem;margin-top:.8rem}
.hobby-album .hobby-album-next{font-size:.76rem;margin-top:.55rem;color:#61583f}
@media(max-width:387px){.hobby-album .hobby-album-spread{grid-template-columns:1fr}}
`;

function photoOf(course, milestone, photo) {
  const key = course.id + ':' + milestone;
  if (photoCache.has(key)) return photoCache.get(key);
  try {
    const picture = photo?.(course,milestone) || '';
    if (picture.startsWith('data:image/jpeg;base64,')) {
      photoCache.set(key,picture);
      return picture;
    }
  } catch {
    // The album and its annotations remain usable when the workshop renderer is unavailable.
  }
  return '';
}

export default function renderHobbyAlbum(state, { action, selectedId, activeMilestone, photo }) {
  const progressOf = ({id}) => hobbyProgress(state,id);
  const newestCourse = HOBBY_COURSES.reduce((a,b)=>progressOf(b)>progressOf(a) ? b : a);
  const course = findHobby(selectedId) ?? newestCourse;
  const progress = progressOf(course);
  const unlocked = milestones.filter(value=>value<=progress);
  const milestone = unlocked.includes(Number(activeMilestone)) ? Number(activeMilestone) : unlocked.at(-1);
  const next = milestones.find(value=>value>progress);
  const choices = HOBBY_COURSES.map(item=>'<button type="button" data-hobby-action="album-course" data-value="' +
    item.id + '" aria-pressed="' + (item.id===course.id) + '">' + item.name + '</button>').join('');
  const leaves = milestones.map(value=>'<button type="button" data-hobby-action="album-milestone" data-value="' +
    value + '" aria-label="' + value + ' XP photo" aria-pressed="' + (value===milestone) + '"' +
    (value>progress ? ' disabled' : '') + '>' + value + '</button>').join('');
  let page = '<p>Your first workshop photo will appear here after you finish a class.</p><div class="hobby-actions">' +
    action('View class','course',course.id) + '</div>';
  if (milestone) {
    const image = photoOf(course,milestone,photo);
    const print = image ? '<figure class="hobby-album-print"><img src="' + image + '" width="448" height="288" alt="' +
      course.name + ' at ' + milestone + ' XP in the workshop"><figcaption>' + milestone + ' XP</figcaption></figure>' : '';
    const note = '<blockquote class="hobby-album-note"><p>' + annotations[course.id][milestones.indexOf(milestone)] +
      '</p><cite>' + course.teacher + '</cite></blockquote>';
    page = '<div class="hobby-album-page"><div class="' + (print ? 'hobby-album-spread' : 'hobby-album-text-only') +
      '">' + print + note + '</div></div>';
  }
  return '<section class="hobby-album" aria-label="Progress Album"><h3>Progress Album</h3>' +
    '<div class="hobby-album-choices" role="group" aria-label="Browse the album by class">' + choices + '</div>' +
    '<p class="hobby-album-progress"><strong>' + course.name + '</strong> · ' + progress + ' / 100 XP</p>' +
    page + '<div class="hobby-album-milestones" role="group" aria-label="Browse photos by XP milestone">' + leaves + '</div>' +
    (next ? '<p class="hobby-album-next">The next photo unlocks at ' + next + ' XP.</p>' : '') + '</section>';
}
