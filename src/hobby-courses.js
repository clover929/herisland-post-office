// The course categories come from HerIsland's interest wall. Lessons and islanders are original.
export const HOBBY_COURSES = [
  {
    id: 'watercolor', name: '海岸水彩', category: '绘画与艺术', artifact: '画笔套装、迷你画板',
    teacher: '晴子', visitor: 1, color: '#7799a7', icon: '✦', duration: 8500,
    intro: '看海时别急着找一个蓝色。先看最远那条线，再看靠脚边这一层。',
    steps: ['蘸一点清水，把画纸刷湿。', '用青蓝和灰绿铺出海的远近。', '等边缘干些，补两笔白浪。'],
    story: '苏珊娜把你练习时画的那一张留在窗边。几天后，一位怕水的小朋友请你陪她画海。你们在离潮线很远的石阶坐下，画到她愿意换一张纸，把海画大一些。',
    teaching: '你用两笔示范深浅，请大家先画自己看见的那片海。有人画成了紫色，你把她的画放在窗边晾干。',
  },
  {
    id: 'crochet', name: '毛线钩织', category: '手工与编织', artifact: '毛线球与钩针',
    teacher: '桂枝', visitor: 0, color: '#c58b90', icon: '◌', duration: 9000,
    intro: '我第一次钩的杯垫有六个角，你先松开肩膀，慢一点勾线。',
    steps: ['理好毛线，捏住线头。', '把钩针穿进线圈，勾住另一端。', '把新的线圈轻轻绕出来。'],
    story: '你把做好的杯垫压在邮局桌角。冬天第一场雨里，陆青带着旧毛衣来。你们把剩下的线拼在一起，钩出了一整排颜色不重复的杯垫。',
    teaching: '有人把线拉得太紧。你拆开自己的两针，边重来边让她看怎么留出余量。',
  },
  {
    id: 'ukulele', name: '尤克里里', category: '音乐', artifact: '尤克里里',
    teacher: '葵音', visitor: 5, color: '#ba9869', icon: '♫', duration: 8500,
    intro: '把左手放轻一点。第一遍只找节拍，我会跟你一起数。',
    steps: ['一只手扶住琴颈。', '按住和弦，把手腕放松。', '照着同一个节拍轻扫四根弦。'],
    story: '社区关门前，下了一阵很短的雨。林弦把门撑开，你们给路过的人弹了半首歌。两只猫趴在干燥的门槛上，一直听到最后一个音。',
    teaching: '你把曲子拆成四拍，让大家轮流扫一小段。葵音在窗边敲拍子，最后大家试着合了一遍。',
  },
  {
    id: 'photography', name: '胶片摄影', category: '摄影', artifact: '胶片相机、照片夹与照片',
    teacher: '小汀', visitor: 3, color: '#6a8c83', icon: '◉', duration: 8500,
    intro: '别隔着取景框等完美的一刻。先找光落在哪里，拍一张就好。',
    steps: ['举起相机，扶稳机身。', '把窗边的轮廓收进取景框。', '按下快门，拨一下过片杆。'],
    story: '邮局收到一个没有署名的纸包。里面是你和周岚试拍的底片，有满一整张的窗，也有半张模糊的猫尾巴。周岚在背后画了一个小勾，意思是这张留下。',
    teaching: '你把窗边留给想练习逆光的人，让每人用一格胶片拍下自己原本容易错过的东西。',
  },
  {
    id: 'baking', name: '曲奇烘焙', category: '烘焙', artifact: '擀面杖、曲奇模具',
    teacher: '林婶', visitor: 0, color: '#d6a071', icon: '✿', duration: 9000,
    intro: '面团软了就停一下，不必一直揉。今天我们先学怎么把它擀得一样厚。',
    steps: ['把面团放到案板中央。', '双手轻推擀面杖，把厚的地方擀薄。', '压出几枚曲奇，给它们留些距离。'],
    story: '颜暖收了很久的旧星星模具少了一个角。你们照样烤了一盘，孩子们偏要挑那个不完整的星星，说它看起来像带着尾巴。',
    teaching: '你示范怎样用两手均匀施力，把第一盘歪歪的曲奇也留给大家分吃。',
  },
  {
    id: 'electronics', name: '电子积木', category: '游戏与科技', artifact: '电子积木、迷你机器人',
    teacher: '嘉禾', visitor: 2, color: '#8184a4', icon: '▦', duration: 9000,
    intro: '这是不用焊接的积木套件。我会先把底座扶稳，你试试把短连接片按进去。',
    steps: ['把小积木放进底板的槽里。', '按下开关和灯积木之间的连接片。', '轻拨开关，确认小灯亮起。'],
    story: '秦秋请灯塔守望人来试听，她的积木灯亮起来时，全桌都安静了一秒。她说这和第一次点亮真正的灯很像，后来给每份作业画了一颗小灯。',
    teaching: '你请大家先各自摆一条路线，再一起找哪一块积木没有扣紧。最后桌上亮了好几盏小灯。',
  },
  {
    id: 'gardening', name: '海边盆栽', category: '植物与园艺', artifact: '迷你绿植、浇水壶',
    teacher: '花音', visitor: 4, color: '#81986d', icon: '❧', duration: 8500,
    intro: '先看看土。今天这盆还不需要很多水，浇到土面变深就够了。',
    steps: ['扶住盆沿，看看土面。', '把壶嘴靠近盆土，慢慢倒水。', '抖掉叶尖的水珠，把小盆朝向窗。'],
    story: '你在跟花姨分盆时留了一株最矮的苗。过了一阵，最矮的苗反倒先长新叶。花姨把那天的日期写在盆底，谁来都可以把它翻过来看。',
    teaching: '你把三盆湿度不同的土传给大家看，和花音一起示范怎样让水慢慢渗下去。',
  },
  {
    id: 'collecting', name: '徽章收藏', category: '收藏与纪念', artifact: '徽章收藏板、纪念明信片',
    teacher: '桃梨', visitor: 1, color: '#be826c', icon: '◇', duration: 8500,
    intro: '我常从记得的那个下午开始整理，再写它的日期。你今天想把哪一枚放在最前面？',
    steps: ['从木盒里选一枚海港徽章。', '在纸卡上写下它的来处。', '把徽章安在收藏板上，理好纸卡。'],
    story: '整理完社区的旧收藏，你们发现一枚徽章背面有个永远擦不掉的铅笔名字。沈砚没有替它补结局，只给它换了个看得更清楚的位置。',
    teaching: '你示范用日期、来处和一行记得的事情给收藏做标签，桌上很快排满了各自的小卡。',
  },
  {
    id: 'tennis', name: '网球挥拍', category: '运动与户外', artifact: '网球拍',
    teacher: '木槿', visitor: 3, color: '#98a16e', icon: '◍', duration: 9000,
    intro: '在这里先空挥，真球留给院子。把球拍放松一些，转身体，不用只靠手。',
    steps: ['用一只手轻握拍柄，另一只手扶拍。', '转肩，把拍子带到身体一侧。', '轻轻向前挥拍，让手自然收回来。'],
    story: '院子铺完新球线那天风很大。李槐让大家先把球拍放下，一起扶住卷起来的场地图。上完课，你把地图角用一枚旧贝壳压住。',
    teaching: '你站在留出的安全空地演示一次空挥，等每个人都找到位置，再带大家一起试。',
  },
];

const byId = new Map(HOBBY_COURSES.map(course => [course.id, course]));
export const findHobby = (id) => byId.get(id);

const DAILY_LIMIT = 2;
const teacherSendoffs = [
  '今天练得很棒，回去好好休息。期待明天见到你。',
  '今天就练到这里吧。把刚刚找到的手感带回去，明天我们接着来。',
  '你已经认真练了两次。去海边走走，明天来告诉我你看到了什么。',
  '收好今天的练习吧。留一点时间让它慢慢沉下来，明天再见。',
  '辛苦啦，喝杯水再走。明天我们从你最喜欢的那一步开始。',
  '今天的进步我都看到了。晚上好好睡一觉，工作台明天还给你留着。',
];

const lessonPlans = {
  watercolor: [
    ['湿画法铺海面'],
    ['干笔画礁石','细画笔、海岸色卡','用细画笔调出三种石色。','用半干的画笔点出礁石的纹理。','沿浪尖留下透亮的纸白。'],
    ['海岸写生小稿','画板、宽刷与细画笔','铺出天空、海面和岸边三个大色块。','换细笔，把近处礁石与远帆分开。','等颜料干，添上岸边暖色花草。'],
  ],
  crochet: [
    ['起针和拉圈'],
    ['换线织条纹','双色毛线与钩针','留好上一行的线头。','换第二种颜色，勾一整行条纹。','把线头从背面收进针脚。'],
    ['给杯垫钩边','拼色毛线、杯垫与钩针','把小片平铺，检查四边的针脚。','沿杯垫边缘勾一圈锁边。','把最后一针收紧，整理转角。'],
  ],
  ukulele: [
    ['四拍扫弦'],
    ['两种和弦转换','尤克里里、和弦笔记','先按稳第一个和弦。','在下一拍到来之前，把手指换到第二个和弦。','连起来弹两小节，尽量保持同一个速度。'],
    ['分解和弦与合奏','尤克里里、节拍卡','按稳琴颈，把四根弦分开弹。','换和弦时把节拍保持住。','跟着老师的节拍，把最后一段完整弹出来。'],
  ],
  photography: [
    ['取景与快门'],
    ['明暗两次取景','胶片相机、曝光对照卡','抬起相机，先对着窗边的亮处取景。','换到阴影里的静物，调整角度再拍一次。','放下相机，在对照卡上记下两张的光线。'],
    ['冲印与挑片','相机、接触印样与照片夹','用一组取景记录窗边的光。','放下相机，对照一组不同曝光的印样。','挑一张保存，用照片夹晾好。'],
  ],
  baking: [
    ['擀匀面团'],
    ['压模与摆盘','曲奇模具、案板与烤盘','把面团擀到差不多一样厚。','轮流压下模具，把曲奇坯移到烤盘。','按行排开，让曲奇之间留出空隙。'],
    ['烤一盘曲奇','台式烤炉、隔热手套与曲奇烤盘','戴好隔热手套，把烤盘送进烤炉。','关上炉门，等曲奇边缘烤成金黄色。','取出烤盘，放在案板上晾凉。'],
  ],
  electronics: [
    ['接通一盏灯'],
    ['两盏灯的线路','灯积木、分叉连接片','把第二个灯积木接到分叉线上。','压紧两段连接片。','拨一下开关，检查两盏灯都能亮。'],
    ['组装窗台夜灯','低压积木、灯罩与双开关','把两路灯组接到盒里。','轮流试两个开关，检查亮灯顺序。','装上灯罩，让一整组窗台灯亮起来。'],
  ],
  gardening: [
    ['观察土壤与浇水'],
    ['给幼苗换盆','两只花盆、园艺铲','先扶住叶片下方，把幼苗从小盆轻轻托出。','把根团放进有底土的新盆。','填实周围的土，把盆子转向窗边。'],
    ['修枝与养护','成株、园艺剪与育苗盆','从盆沿开始检查过密的枝条。','剪掉两片挡光的老叶，给新叶留些空间。','整理枝叶和花盆，留下可继续养的健康枝条。'],
  ],
  collecting: [
    ['给第一枚徽章做标签'],
    ['按来处归档','徽章板、索引卡与归档章','把港口与邮局的徽章各排成一组。','给索引卡补上日期和来处。','盖好归档章，把今天的记录安在板上。'],
    ['布置海岛小展','立式展示板、徽章与展签','选三枚能讲成一个故事的徽章。','把它们连同展签排到展示板上。','从参观者一侧看一遍，再调整高低。'],
  ],
  tennis: [
    ['正手空挥'],
    ['正手与反手连贯练习','网球拍、步点垫','先转肩，完成一次正手收拍。','换到反手准备姿势，双手扶稳球拍。','交替两种挥拍，收拍后回到准备位置。'],
    ['软球抛接与挥拍','软球、网球拍与练习垫','另一只手轻抛软球。','等球落到合适高度，再把拍面带过去。','把步子收回来，准备接下一个球。'],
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
  watercolor: { name: '苏珊娜', role: '海岸写生指导', visitor: 5, trim: '#ad8292',
    activity: '低潮写生会', detail: '退潮后我们在西滩台阶集合。每人带两张纸，一张画最先看到的色块，另一张画十分钟后颜色怎么变。' },
  crochet: { name: '陆青', role: '纤维工艺导师', visitor: 2, trim: '#927a96',
    activity: '旧线拼色夜', detail: '把家里不好配色的剩毛线带来。我们把颜色摆开，各钩一小块，最后一起拼成社区桌布。' },
  ukulele: { name: '林弦', role: '岛上弦乐策划人', visitor: 1, trim: '#bb9a62',
    activity: '港口四拍合奏', detail: '黄昏来港口，只用两个和弦，轮流弹四拍。刚学的人可以只跟节拍，走过的人也可以停下来听一会儿。' },
  photography: { name: '周岚', role: '暗房与影像导师', visitor: 4, trim: '#717e9b',
    activity: '一卷胶片散步', detail: '我们每人只拍三格。走邮局到港口这条路，比起找新景色，更想看看同一路上每个人留住了什么。' },
  baking: { name: '颜暖', role: '社区烘焙导师', visitor: 5, trim: '#bf8b67',
    activity: '邻里曲奇交换', detail: '同一份面团分给几户，每家做一种形状。下午把装饼干的罐子放到长桌上，给每份写清食材。' },
  electronics: { name: '秦秋', role: '互动装置导师', visitor: 0, trim: '#8781a5',
    activity: '点亮窗台', detail: '用低压电子积木做会亮的小窗台景物。灯光不用很强，只要在窗外能找到自己的那一颗。' },
  gardening: { name: '花姨', role: '岛上园艺导师', visitor: 3, trim: '#729579',
    activity: '窗台分苗会', detail: '把长密的小苗带来，我们会挑适合的盆，再按窗台的朝向给它们找新家。别忘了给带走的小盆写名字。' },
  collecting: { name: '沈砚', role: '地方藏品整理导师', visitor: 5, trim: '#b47a69',
    activity: '岛上一物小展', detail: '带一件与岛有关的小东西来。展签只写三个信息，来处、日期和它为什么值得在这里留一个位置。' },
  tennis: { name: '李槐', role: '户外运动导师', visitor: 2, trim: '#879879',
    activity: '街坊轻球日', detail: '风小时去院子试软球，每组以连续回拍次数为目标。挑风向、热身和照顾队友，都是练习的一部分。' },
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
    return { ok:false, message:'这门课达到 100 点熟练度后，才能拜访教授。' };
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
    return { ok: false, message: '这堂课目前无法开始。' };
  }
  if (activeHobbyJob(state)) return { ok: false, message: '请等正在进行的课程结束。' };
  const progress = hobbyProgress(state, id);
  if (mode === 'study' && progress >= 100) return { ok: false, message: '你已经学会这门兴趣，可以教课了。' };
  if (mode === 'teach' && progress < 100) return { ok: false, message: '熟练度达到 100 后可以教课。' };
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
    message: progress === 100 ? course.name + '已学会，可以拜访教授，解锁专属故事。' :
      progress >= 60 && previous < 60 ? course.name + '已达到 60 点，可以到运动平原的露天舞台参赛。' :
        course.name + '熟练度 +' + (progress - previous) + '，当前 ' + progress + ' / 100。',
  };
}
