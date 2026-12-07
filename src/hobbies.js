import { createHobbyRoom } from './hobby-room.js';
import renderHobbyAlbum, { HOBBY_ALBUM_STYLE } from './hobby-album.js';
import {
  HOBBY_COURSES, findHobby, findHobbyProfessor, hobbyProgress, hobbySummary, hasMetHobbyProfessor,
  meetHobbyProfessor, activeHobbyJob, startHobby, finishHobby, hobbyLesson, hobbyDailyRemaining, hobbyTeacherSendoff,
} from './hobby-courses.js';

export { HOBBY_COURSES, hobbyProgress, hobbySummary };

const appearance = `
.hobby-community{--ink:#304942;--muted:#66654f;--paper:#f7eed8;--line:#d9c8a6;--soft:#ece1c7;
  position:fixed; width:min(1120px,calc(100vw - 38px)); height:min(697px,calc(100dvh - 52px)); max-width:none; max-height:none;
  padding:0; border:1px solid #e1d0a9; border-radius:19px; color:var(--ink); background:var(--paper);
  overflow:hidden; box-shadow:0 24px 82px #1b322c5c; font-family:inherit; color-scheme:light}
.hobby-community::backdrop{background:#30494194;backdrop-filter:blur(3px)}
.hobby-community *{box-sizing:border-box}
.hobby-community [hidden]{display:none!important}
.hobby-community header{height:67px;display:flex;align-items:center;justify-content:space-between;gap:1rem;padding:0 1.35rem;border-bottom:1px solid var(--line)}
.hobby-title{display:flex;gap:.85rem;align-items:center}
.hobby-title-mark{display:grid;place-items:center;font-size:1.51rem;font-family:Georgia,serif;width:2.65rem;height:2.65rem;background:#e6ddbd;border-radius:50%;color:#526951}
.hobby-community h2,.hobby-community h3,.hobby-community p{margin:0}
.hobby-community h2{font-size:1.3rem;letter-spacing:.035em}
.hobby-subtitle{font-size:.79rem;color:var(--muted);padding-top:.18rem}
.hobby-columns{height:calc(100% - 67px);display:grid;grid-template-columns:minmax(0,1fr) minmax(310px,37%);overflow:hidden}
.hobby-room-wrap{min-width:0;position:relative;isolation:isolate;background:#c7aa7f;height:100%;overflow:hidden}
.hobby-room-wrap canvas{position:absolute;inset:0;display:block;width:100%;height:100%;touch-action:none;cursor:grab}
.hobby-room-wrap canvas:active{cursor:grabbing}
.hobby-camera-hint{position:absolute;top:1rem;left:1rem;right:1rem;margin-right:auto;width:max-content;max-width:calc(100% - 2rem);
  font-size:.81rem;color:#3b5147;background:#fbf1d8ed;border:1px solid #f7ebd3;box-shadow:0 2px 10px #57442e29;
  border-radius:8px;padding:.42rem .69rem;pointer-events:none}
.hobby-room-status{position:absolute;bottom:1.1rem;left:1.1rem;right:1.1rem;max-width:25rem;border-radius:12px;
  border:1px solid #f7ebd3;background:#fcf2dced;padding:.82rem .97rem;box-shadow:0 6px 18px #57442e39}
.hobby-room-status .hobby-status-line{display:flex;align-items:center;justify-content:space-between;gap:.5rem}
.hobby-room-status strong{font-size:.98rem;letter-spacing:.03em}
.hobby-room-status output{font-size:.83rem;color:#625d47;font-variant-numeric:tabular-nums}
.hobby-room-status p{font-size:.87rem;color:#5d5841;line-height:1.55}
.hobby-room-status progress,.hobby-meter progress{appearance:none;background:#d9caab;border:0;border-radius:10px;overflow:hidden;width:100%;height:.42rem;margin:.57rem 0 .43rem}
.hobby-community progress::-webkit-progress-bar{background:#d9caab;border-radius:10px}
.hobby-community progress::-webkit-progress-value{background:#66806b;border-radius:10px}
.hobby-community progress::-moz-progress-bar{background:#66806b;border-radius:10px}
.hobby-sidebar{min-width:0;display:flex;flex-direction:column;overflow:hidden;box-shadow:-4px 0 24px #58462d18;z-index:1}
.hobby-nav{display:flex;flex-wrap:wrap;align-items:center;gap:.45rem;padding:.88rem 1.05rem .66rem;border-bottom:1px solid #e1d4b4}
.hobby-nav button{font-size:.83rem;padding:.38rem .67rem}
.hobby-view{overflow:auto;min-height:0;flex:1;padding:1.10rem 1.13rem;scrollbar-color:#c3ad8b transparent}
.hobby-view h3{font-size:1.07rem;margin-bottom:.54rem;letter-spacing:.035em}
.hobby-view p{font-size:.89rem;line-height:1.68;color:#5d5d4b}
.hobby-view .hobby-greeting{padding:.95rem 1rem;border-radius:11px;background:#eee2c7;border:1px solid #decfb0;color:#434d40;line-height:1.75}
.hobby-view .hobby-greeting + p{margin-top:.8rem}
.hobby-community button{font:inherit;color:var(--ink);cursor:pointer;padding:.48rem .74rem;border:1px solid #d8c5a4;border-radius:8px;background:#fbf1d9;text-align:center;line-height:1.25;white-space:normal}
.hobby-community button:hover:not(:disabled){background:#e9debf;border-color:#b6a57d}
.hobby-community button:focus-visible,.hobby-community canvas:focus-visible{outline:2px solid #4b7363;outline-offset:2px}
.hobby-community button:disabled{opacity:.55;cursor:default}
.hobby-community .hobby-primary,.hobby-community button[aria-current="page"]{background:#4d6a5b;color:#fff7df;border-color:#4d6a5b}
.hobby-community .hobby-primary:hover:not(:disabled),.hobby-community button[aria-current="page"]:hover{background:#435f51;color:#fff7df}
.hobby-actions{display:flex;flex-wrap:wrap;gap:.55rem;margin-top:.85rem}
.hobby-actions button{font-size:.87rem;min-height:2.15rem}
.hobby-courses{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.54rem;margin-top:.72rem}
.hobby-community button.hobby-course{display:grid;grid-template-columns:1.50rem 1fr;grid-template-rows:auto auto auto;gap:.22rem .46rem;text-align:left;min-height:5.06rem;padding:.59rem;background:#f9efda}
.hobby-community button.hobby-course:hover:not(:disabled){background:#eee2c7}
.hobby-course .hobby-chip,.hobby-course-title .hobby-chip{width:1.48rem;height:1.48rem;border-radius:50%;color:#1e342d;background:var(--course-tone);display:grid;place-items:center;font-size:.93rem;font-family:Georgia,serif}
.hobby-course .hobby-chip{grid-row:1 / 3;align-self:center}
.hobby-course b{font-size:.86rem;align-self:end}
.hobby-course small{font-size:.70rem;color:#66614d}
.hobby-course:hover small{color:#3e513e}
.hobby-course .hobby-card-level{font-size:.73rem;color:#4a6c55;grid-column:2;font-variant-numeric:tabular-nums}
.hobby-course-title{display:flex;align-items:center;gap:.58rem;margin-bottom:.48rem}
.hobby-course-title h3{margin:0}
.hobby-meter{margin:.7rem 0 .74rem}
.hobby-meter label{font-size:.85rem;display:flex;justify-content:space-between;gap:.7rem}
.hobby-meter progress{height:.53rem}
.hobby-detail-note{margin:.6rem 0;font-size:.79rem!important}
.hobby-story-text{background:#ede4cb;border-left:3px solid #b38a69;padding:.75rem .85rem;margin:.68rem 0!important}
.hobby-course-feedback{min-height:2.73rem;padding:.59rem 1.13rem;font-size:.82rem;line-height:1.55;color:#466553;border-top:1px solid #e2d5b8}
.hobby-course-feedback.warning{color:#95554b}
@media(max-width:740px){
  .hobby-community{width:calc(100vw - 18px);height:calc(100dvh - 22px);border-radius:12px}
  .hobby-community header{height:57px;padding:0 .9rem}
  .hobby-columns{height:calc(100% - 57px);grid-template-columns:1fr;grid-template-rows:minmax(145px,44%) minmax(0,1fr)}
  .hobby-sidebar{box-shadow:0 -4px 20px #58462d23}
  .hobby-nav{padding:.65rem .83rem .45rem}
  .hobby-view{padding:.62rem .82rem}
  .hobby-room-status{bottom:.7rem;left:.7rem;right:.7rem;padding:.59rem .70rem}
  .hobby-camera-hint{top:.62rem;left:.66rem}
  .hobby-course-feedback{padding:.40rem .85rem;min-height:2.07rem}
}
`;

function buildDialog() {
  const css = document.createElement('style');
  css.textContent = appearance + HOBBY_ALBUM_STYLE;
  document.head.append(css);
  const dialog = document.createElement('dialog');
  dialog.className = 'hobby-community';
  dialog.id = 'hobby-community';
  dialog.setAttribute('aria-labelledby', 'hobby-title');
  dialog.innerHTML = `
    <header>
      <div class="hobby-title"><span class="hobby-title-mark" aria-hidden="true">❧</span><div>
        <h2 id="hobby-title">Hobby Workshop</h2><p class="hobby-subtitle">Conch Town’s community workshop</p>
      </div></div>
      <button id="hobby-close" type="button" data-hobby-action="close">Return to the island</button>
    </header>
    <div class="hobby-columns">
      <section class="hobby-room-wrap" aria-label="First-person view of the workshop">
        <canvas id="hobby-world" aria-label="Workshop owner, teachers, and workbench" tabindex="0"></canvas>
        <p class="hobby-camera-hint" id="hobby-view-label">Drag to look around. Click the owner, teacher, or workbench.</p>
        <div class="hobby-room-status" id="hobby-job" hidden>
          <div class="hobby-status-line"><strong id="hobby-job-title"></strong><output id="hobby-job-time"></output></div>
          <progress id="hobby-job-progress" aria-label="Lesson progress" max="1" value="0"></progress>
          <p id="hobby-job-step" aria-live="polite"></p>
        </div>
      </section>
      <aside class="hobby-sidebar">
        <nav class="hobby-nav" aria-label="Hobby Workshop navigation">
          <button type="button" data-hobby-action="owner">Owner</button>
          <button type="button" data-hobby-action="courses">Classes</button>
          <button type="button" data-hobby-action="album">Progress Album</button>
          <button type="button" data-hobby-action="course" id="hobby-see-course" hidden>Current class</button>
        </nav>
        <div class="hobby-view" id="hobby-view"></div>
        <div class="hobby-course-feedback" id="hobby-feedback" role="status"></div>
      </aside>
    </div>`;
  document.body.append(dialog);
  return dialog;
}

export function connectHobbies(state, { sync, notify, text }) {
  const dialog = buildDialog();
  const $ = (id) => dialog.querySelector('#' + id);
  const canvas = $('hobby-world');
  const body = $('hobby-view');
  const closeButton = $('hobby-close');
  const feedback = $('hobby-feedback');
  const roomHint = $('hobby-view-label');
  const progressView = $('hobby-job');
  const progressBar = $('hobby-job-progress');
  const stageText = $('hobby-job-step');
  const jobTitle = $('hobby-job-title');
  const time = $('hobby-job-time');
  let scene;
  let origin;
  let course;
  let page = 'owner';
  let ownerLine = 0;
  let teacherLine = 0;
  let albumCourseId = '';
  let albumMilestone = 0;
  let activityDetail = false;
  let speaker = 'owner';
  let pointer;
  let attemptedRoom = false;
  let lastTick = -Infinity;

  const greetings = [
    'Welcome! I’m Aling. Feel free to try what’s on the workbench. If a class catches your eye, I’ll call today’s teacher.',
    'Our classes grew out of the island’s hobby wall. Once you’ve mastered a hobby, I’ll introduce you to a professor who teaches it.',
    'Some stories start when you make something with your hands. Pick one thing you’d enjoy coming back to practice.',
  ];
  const action = (label, verb, value = '', primary = false, disabled = false) =>
    '<button type="button" data-hobby-action="' + verb + '" data-value="' + text(value) + '"' +
    (primary ? ' class="hobby-primary"' : '') + (disabled ? ' disabled' : '') + '>' + text(label) + '</button>';
  const chip = ({ color, icon }) => '<span class="hobby-chip" style="--course-tone:' +
    text(color) + '" aria-hidden="true">' + text(icon) + '</span>';

  function setMessage(message = '', warning = false) {
    feedback.textContent = message;
    feedback.classList.toggle('warning', warning);
  }

  function ownerPage() {
    return '<h3>Aling · Owner</h3><p class="hobby-greeting">“' + text(greetings[ownerLine]) + '”</p>' +
      '<p>You can take two classes a day and earn 10 XP per class. At 60 XP in a hobby, you can enter a contest at the Outdoor Stage in the Sports Fields. At 100 XP, you can visit a professor, hear a story, and teach a class.</p>' +
      '<div class="hobby-actions">' + action('Browse classes', 'courses', '', true) +
      action('Chat with Aling', 'owner-chat') + '</div>';
  }

  function coursesPage() {
    return '<h3>Choose a class</h3><p>Classes left today: ' + hobbyDailyRemaining(state) + ' / 2. Each hobby tracks its XP separately.</p><div class="hobby-courses">' +
      HOBBY_COURSES.map((item) => '<button type="button" class="hobby-course" data-hobby-action="course" data-value="' +
        text(item.id) + '">' + chip(item) + '<b>' + text(item.name) + '</b><small>' +
        text(item.category) + '</small><span class="hobby-card-level">' + hobbyProgress(state,item.id) +
        ' / 100</span></button>').join('') + '</div>';
  }

  function coursePage() {
    const level = hobbyProgress(state,course.id);
    const lesson = hobbyLesson(course.id,level);
    const ready = level >= 100;
    const occupied = Boolean(activeHobbyJob(state));
    const remaining = hobbyDailyRemaining(state);
    const talk = remaining ? [lesson.tier ? lesson.steps[0] : course.intro,lesson.steps[1],lesson.steps[2]][teacherLine]
      : hobbyTeacherSendoff(state);
    const header = '<div class="hobby-course-title">' + chip(course) + '<h3>' + text(course.name) + '</h3></div>' +
      '<p>' + text(course.category) + ' · ' + text(course.teacher) + '</p>';
    const meter = '<div class="hobby-meter"><label for="hobby-level"><span>XP</span><strong>' + level +
      ' / 100</strong></label><progress id="hobby-level" max="100" value="' + level + '"></progress></div>';
    const controls = ready
      ? action(hasMetHobbyProfessor(state,course.id) ? 'Visit the professor again' : 'Meet the professor', 'professor', course.id, true, occupied) +
        action('Teach a class', 'teach', course.id, false, occupied)
      : action('Start lesson · ' + Math.ceil(lesson.duration / 1000) + 's', 'study', course.id, true, occupied || !remaining) +
        action('Chat with the teacher', 'teacher-chat', course.id);
    return header + meter + '<p class="hobby-greeting">“' + text(talk) + '”</p>' +
      '<p class="hobby-detail-note">Practice: ' + text(lesson.title) + '<br>Materials: ' + text(lesson.artifact) +
      '<br>Classes left today: ' + remaining + ' / 2</p>' +
      (level >= 60 ? '<p class="hobby-detail-note">You can now enter hobby contests at the Outdoor Stage in the Sports Fields, north of Pinecrest Mountain.</p>' : '') +
      '<div class="hobby-actions">' + controls +
      (ready ? action('Chat with the teacher','teacher-chat',course.id) : '') + '</div>';
  }

  function professorPage() {
    const senior = findHobbyProfessor(course.id);
    return '<h3>Professor ' + text(senior.name) + '</h3><p>' + text(senior.role) + ' · ' + text(course.name) + '</p>' +
      '<p class="hobby-story-text">' + text(course.story) + '</p><h3>' + text(senior.activity) + '</h3>' +
      '<p class="hobby-greeting">“' + text(activityDetail ? senior.detail : 'Tell me which part you would most like to try and I’ll explain how the event works.') + '”</p>' +
      '<div class="hobby-actions">' + (activityDetail ? '' : action('Ask about the event','activity',course.id,true)) +
      action('Back to class','course',course.id) + '</div>';
  }

  function draw() {
    const before = dialog.contains(document.activeElement) ? document.activeElement?.dataset : null;
    body.innerHTML = page === 'professor' && course ? professorPage() : page === 'course' && course ? coursePage() :
      page === 'courses' ? coursesPage() : page === 'album' ? renderHobbyAlbum(state,{
        action,chip,text,selectedId:albumCourseId,activeMilestone:albumMilestone,photo:scene?.snapshot,
      }) : ownerPage();
    const courseTab = $('hobby-see-course');
    courseTab.hidden = !course;
    courseTab.dataset.value = course?.id || '';
    for (const button of dialog.querySelectorAll('.hobby-nav button')) {
      const selected = button.dataset.hobbyAction === (page === 'professor' ? 'course' : page);
      button.setAttribute('aria-current', selected ? 'page' : 'false');
    }
    if (before?.hobbyAction) {
      const replacement = [...body.querySelectorAll('button')].find((button) =>
        button.dataset.hobbyAction === before.hobbyAction && button.dataset.value === before.value && !button.disabled);
      replacement?.focus({ preventScroll: true });
    }
  }

  function choose(id) {
    const selected = findHobby(id);
    if (!selected) return;
    if (course?.id !== id) teacherLine = 0;
    course = selected;
    speaker = 'teacher';
    page = 'course';
  }

  function operate(verb,value) {
    if (verb === 'close') { dialog.close(); return; }
    if (verb === 'owner' || verb === 'owner-chat') {
      page = 'owner';
      speaker = 'owner';
      if (verb === 'owner-chat') ownerLine = (ownerLine + 1) % greetings.length;
    }
    if (verb === 'courses') { page = 'courses'; speaker = ''; }
    if (verb === 'album' || verb === 'album-course' || verb === 'album-milestone') {
      if (verb === 'album-course' && findHobby(value)) {
        albumCourseId = value;
        albumMilestone = 0;
      }
      if (verb === 'album-milestone') albumMilestone = Number(value);
      page = 'album';
      speaker = '';
    }
    if (verb === 'course') choose(value);
    if (verb === 'teacher-chat') {
      choose(value);
      teacherLine = (teacherLine + 1) % 3;
    }
    if (verb === 'professor') {
      const result = meetHobbyProfessor(state,value);
      if (!result.ok) { setMessage(result.message,true); return; }
      choose(value);
      page = 'professor';
      speaker = 'professor';
      activityDetail = false;
      if (result.first) sync();
    }
    if (verb === 'activity' && page === 'professor') {
      activityDetail = true;
    }
    if (verb === 'study' || verb === 'teach') {
      const now = Date.now();
      tick(now);
      const result = startHobby(state,value,now,verb);
      if (!result.ok) { setMessage(result.message,true); return; }
      choose(value);
      speaker = '';
      setMessage(verb === 'study' ? 'Finish this lesson to earn 10 XP.' : 'You start demonstrating for the class.');
      sync();
      updateJob(now);
    } else setMessage();
    draw();
    body.scrollTop = 0;
  }

  function updateJob(now) {
    const job = activeHobbyJob(state);
    progressView.hidden = !job;
    if (!job) return null;
    const item = findHobby(job.id);
    const lesson = hobbyLesson(item.id,job.lessonLevel ?? hobbyProgress(state,item.id));
    const fraction = Math.max(0,Math.min(1,(now-job.startedAt)/(job.readyAt-job.startedAt)));
    const jobLabel = (job.mode === 'study' ? 'Practicing ' : 'Teaching ') + item.name;
    const remaining = Math.max(0,Math.ceil((job.readyAt-now)/1000)) + 's';
    const stage = lesson.steps[Math.min(lesson.steps.length - 1,Math.floor(fraction * lesson.steps.length))];
    if (jobTitle.textContent !== jobLabel) jobTitle.textContent = jobLabel;
    if (time.textContent !== remaining) time.textContent = remaining;
    if (stageText.textContent !== stage) stageText.textContent = stage;
    progressBar.value = fraction;
    return { item, fraction, tier:lesson.tier };
  }

  function tick(now) {
    const result = finishHobby(state,now);
    if (!result) return;
    sync();
    const message = result.sendoff ? result.message + ' ' + findHobby(result.id).teacher + ' says, “' + result.sendoff + '”' : result.message;
    if (dialog.open) {
      if (result.sendoff && page === 'course') speaker = 'teacher';
      setMessage(message);
      draw();
    } else notify(message);
  }

  function open(focusOrigin) {
    if (dialog.open) return;
    origin = focusOrigin;
    setMessage();
    page = 'owner';
    speaker = 'owner';
    const job = activeHobbyJob(state);
    if (job) choose(job.id);
    dialog.showModal();
    if (!attemptedRoom) {
      attemptedRoom = true;
      try {
        scene = createHobbyRoom(canvas);
      } catch (error) {
        console.error(error);
        roomHint.textContent = 'The 3D workshop could not load. You can still study from the Classes tab.';
      }
    }
    scene?.reset();
    scene?.resize();
    draw();
    tick(Date.now());
    closeButton.focus({ preventScroll: true });
  }

  function render(timestamp) {
    if (timestamp - lastTick >= 125) {
      tick(Date.now());
      lastTick = timestamp;
    }
    if (!dialog.open) return;
    const job = updateJob(Date.now());
    scene?.render(timestamp/1000,{
      course:job?.item ?? course,progress:job?.fraction,active:Boolean(job),
      tier:job?.tier ?? hobbyLesson(course?.id,hobbyProgress(state,course?.id))?.tier,
      professor:!job && page === 'professor' ? findHobbyProfessor(course?.id) : undefined,
      speaker:job ? '' : speaker,weather:state.forecast?.weather,phase:state.phase,
    });
  }

  dialog.addEventListener('click',(event) => {
    const control = event.target.closest('[data-hobby-action]');
    if (control && !control.disabled) operate(control.dataset.hobbyAction,control.dataset.value);
  });
  dialog.addEventListener('close',() => {
    pointer = null;
    if (origin?.isConnected && !origin.hidden) origin.focus({ preventScroll: true });
    origin = null;
  });
  canvas.addEventListener('pointerdown',(event) => {
    if (event.button !== 0 || !scene) return;
    pointer = { id:event.pointerId, x:event.clientX, y:event.clientY, travelled:0 };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove',(event) => {
    if (pointer?.id !== event.pointerId) return;
    const dx = event.clientX-pointer.x;
    const dy = event.clientY-pointer.y;
    pointer.travelled += Math.hypot(dx,dy);
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    if (pointer.travelled > 4) scene?.drag(dx,dy);
  });
  function stopDrag(event) {
    if (pointer?.id !== event.pointerId) return;
    if (event.type === 'pointerup' && pointer.travelled <= 4) {
      const selection = scene?.pick(event.clientX,event.clientY);
      if (selection === 'owner') operate('owner-chat');
      if (selection === 'teacher') operate('teacher-chat',course?.id);
      if (selection === 'professor') operate('activity',course?.id);
      if (selection === 'workspace' && course) operate('course',course.id);
    }
    pointer = null;
  }
  canvas.addEventListener('pointerup',stopDrag);
  canvas.addEventListener('pointercancel',stopDrag);
  canvas.addEventListener('keydown',(event) => {
    if (event.key === 'ArrowLeft') scene?.drag(18,0);
    else if (event.key === 'ArrowRight') scene?.drag(-18,0);
    else if (event.key === 'ArrowUp') scene?.drag(0,18);
    else if (event.key === 'ArrowDown') scene?.drag(0,-18);
    else return;
    event.preventDefault();
  });

  const resize = () => { if (dialog.open) scene?.resize(); };
  window.addEventListener('resize',resize);
  return { dialog, open, render, resize };
}
