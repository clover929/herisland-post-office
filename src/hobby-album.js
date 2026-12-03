import { HOBBY_COURSES, findHobby, hobbyProgress } from './hobby-courses.js';

const milestones = [10, 30, 60, 80, 100];
const annotations = {
  watercolor: [
    '这一张从湿纸开始。你给远海留的那点空白，已经有光了。',
    '你等上一层干了才落下一笔，两层蓝终于分开了。',
    '这页的白浪只用了三笔。可以把画带去运动平原的露天舞台了。',
    '你试着让冷紫和暖灰同时留在云底。把这张色稿也夹起来吧。',
    '这次的海是你自己选的颜色。下一次，带一张新的纸去找苏珊娜。',
  ],
  crochet: [
    '第一排线圈松一点，下一排就有地方让钩针进去。',
    '换线的地方接得顺了。最初那个歪线圈也留在照片里吧。',
    '试织的小片能平整地摊开了。也可以给舞台观众看一看。',
    '收边没有把中心拉皱，这回换一张桌面拍整片花样。',
    '最后一针藏进背面。去找陆青时，可以把剩下的线头也带上。',
  ],
  ukulele: [
    '今天先练的是稳定的四拍。你松开手腕之后，声音就轻了。',
    '这次换和弦时拍子还在。愿意的话，下次试着让音量也有变化。',
    '两段已经能连起来。露天舞台的风里也听得见你的拍子。',
    '你在句尾停了一拍，听起来像有人刚刚把门打开。',
    '最后那段是你自己编的收尾，留给林弦听一听吧。',
  ],
  photography: [
    '第一格不用对着最漂亮的地方，把相机扶稳就可以按了。',
    '你给窗边留了些阴影，底片洗出来还能看见墙上的纹路。',
    '你挑照片时留住了背光的那格。可以把它带去舞台展示。',
    '这两格挨在一起，能看出窗上的光走了多远。',
    '整卷都洗完了。把底片条带去给周岚，她会陪你挑出第一张。',
  ],
  baking: [
    '面团擀到差不多厚就停。照片里最歪的那一枚也值得留下。',
    '曲奇放上烤盘后，四周记得留空，让它们能慢慢摊开。',
    '出炉时边缘已经上色。等它们稍凉，就能带去露天舞台。',
    '你开始会用颜色判断出炉的时机了，烤盘从炉里拿出来时很稳。',
    '同一盘烤出几种形状。把最想留的一枚带给颜暖。',
  ],
  electronics: [
    '把连接片压到底再开开关。这次请记住底座朝哪一边。',
    '线路有了自己的次序，你已经能顺着接点找出松掉的积木。',
    '小灯能稳定亮起来了。带着它去舞台时，先给大家看开关。',
    '你试了两个亮度，弱一点的灯放在窗边也看得见。',
    '按亮这套积木之前，你先把连接检查了一圈。秦秋会想看看你的布置。',
  ],
  gardening: [
    '土面刚变深就收壶。这盆苗喜欢少一点、慢一点的水。',
    '换盆时旧土还抱着根。给空隙补一点土就可以了。',
    '窗边的那株冒了新叶，你可以带它去露天舞台亮个相。',
    '分出来的苗扶正了，再转一下面朝窗的方向。',
    '两盆都长稳了。在盆底写下今天的日期，再带一盆去问花姨。',
  ],
  collecting: [
    '你先挑了记得来处的一枚。把那个下午写在卡片背面吧。',
    '你把旧港口的徽章放在一起，又留了个空位放下一枚。',
    '给这件藏品写一行展签，就能带它去露天舞台展示了。',
    '这两张纸卡的日期不一样，也可以记下你为什么把它们排在一处。',
    '这一页很完整了。请沈砚看看你给收藏排的顺序吧。',
  ],
  tennis: [
    '今天的空挥先练转肩。你握拍留了余量，手腕就能跟上。',
    '反手收拍时，重心已经回到两脚之间。先记住这个感觉。',
    '正手和反手都顺了。去露天舞台报名时，也可以看看旁边的新球场。',
    '刚才换方向那一下很稳。准备动作短一些，下一球就能接得上。',
    '你已经能一边回球一边调整站位。下次去看看李槐的练习安排。',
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
    value + '" aria-label="' + value + ' 点经验留影" aria-pressed="' + (value===milestone) + '"' +
    (value>progress ? ' disabled' : '') + '>' + value + '</button>').join('');
  let page = '<p>完成第一堂课后，这里会收录一张工坊留影。</p><div class="hobby-actions">' +
    action('查看课程','course',course.id) + '</div>';
  if (milestone) {
    const image = photoOf(course,milestone,photo);
    const print = image ? '<figure class="hobby-album-print"><img src="' + image + '" width="448" height="288" alt="' +
      course.name + '达到 ' + milestone + ' 点经验时的工坊留影"><figcaption>' + milestone + ' 点经验</figcaption></figure>' : '';
    const note = '<blockquote class="hobby-album-note"><p>「' + annotations[course.id][milestones.indexOf(milestone)] +
      '」</p><cite>' + course.teacher + ' 老师</cite></blockquote>';
    page = '<div class="hobby-album-page"><div class="' + (print ? 'hobby-album-spread' : 'hobby-album-text-only') +
      '">' + print + note + '</div></div>';
  }
  return '<section class="hobby-album" aria-label="成长相册"><h3>成长相册</h3>' +
    '<div class="hobby-album-choices" role="group" aria-label="按课程翻阅相册">' + choices + '</div>' +
    '<p class="hobby-album-progress"><strong>' + course.name + '</strong>　' + progress + ' / 100 经验</p>' +
    page + '<div class="hobby-album-milestones" role="group" aria-label="按经验阶段翻阅照片">' + leaves + '</div>' +
    (next ? '<p class="hobby-album-next">下一张留影在 ' + next + ' 点经验解锁。</p>' : '') + '</section>';
}
