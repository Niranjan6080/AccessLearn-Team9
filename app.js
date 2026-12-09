const $ = id => document.getElementById(id);
const TAX_RATE = 0.18;

const courses = [
  {id:1,name:'Software Development',category:'Programming',difficulty:'Beginner',price:1500,formats:'Text, Audio',
   description:'Learn a practical software development process, from requirements to testing and delivery.',
   objectives:['Define requirements','Write readable functions','Use a basic development workflow','Test and document software'],
   prerequisites:['Basic computer skills','Curiosity about problem solving'],duration:'5-7 hours',image:'assets/course-1.jpg',
   topics:['Requirements and problem solving','Programming fundamentals','Versioned development','Testing software','Delivery and maintenance']},
  {id:2,name:'Database Systems',category:'Databases',difficulty:'Beginner',price:1200,formats:'Text, Audio',
   description:'Understand relational database design and use SQL to retrieve and manage useful data.',
   objectives:['Model entities and relationships','Write SELECT queries','Join and filter data','Protect data with constraints'],
   prerequisites:['Basic computer skills','Familiarity with tables'],duration:'5-7 hours',image:'assets/course-2.jpg',
   topics:['Relational data models','Tables and data types','Querying data','Joining tables','Indexes and integrity']},
  {id:3,name:'HTML5 and CSS3 Basics',category:'Web Design',difficulty:'Beginner',price:800,formats:'Text, Audio',
   description:'Build responsive, accessible web pages with semantic HTML and modern CSS.',
   objectives:['Structure pages semantically','Style layouts with CSS','Create responsive components','Improve keyboard accessibility'],
   prerequisites:['No prior coding required'],duration:'4-6 hours',image:'assets/course-3.jpg',
   topics:['Semantic HTML','CSS foundations','Page layout','Responsive design','Accessible interfaces']},
  {id:4,name:'Cyber Security Basics',category:'Security',difficulty:'Intermediate',price:1800,formats:'Text, Audio',
   description:'Recognize common threats and apply practical habits that protect people and systems.',
   objectives:['Recognize common threats','Practice safer authentication','Apply secure network habits','Respond to incidents'],
   prerequisites:['Basic internet experience'],duration:'6-8 hours',image:'assets/course-4.jpg',
   topics:['Security principles','Passwords and authentication','Network safety','Malware and social engineering','Incident response']}
];

const money = value => `₹${value.toFixed(2)}`;
const findCourse = id => courses.find(course => course.id === Number(id));
const safeParse = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const save = (key, value) => localStorage.setItem(key, JSON.stringify(value));

const profiles = safeParse('accesslearn_profiles', {});
let activeProfile = localStorage.getItem('accesslearn_active_profile') || null;
if (!activeProfile || !profiles[activeProfile]) activeProfile = null;
let cart = safeParse('accesslearn_cart', []);
let category = 'All';

const stateKey = username => `accesslearn_state_${username}`;
const defaultState = () => ({
  name:'', enrolled:[], completed:{}, timestamps:{}, visited:{}, bookmarks:[], attempts:{},
  bestScores:{}, studySessions:{}, dailyActivity:{}, activeStart:null, dailyMinutes:{}, paid:0
});
const getState = () => activeProfile ? safeParse(stateKey(activeProfile), {...defaultState(),name:profiles[activeProfile]?.name || 'Student'}) : defaultState();
const setState = state => { if (activeProfile) save(stateKey(activeProfile), state); };
const ensureState = () => {
  let state = getState();
  ['enrolled','timestamps','completed','visited','bookmarks','attempts','bestScores','studySessions','dailyActivity','dailyMinutes'].forEach(key => {
    if (!state[key] || typeof state[key] !== 'object') state[key] = Array.isArray(state[key]) ? state[key] : {};
  });
  if (!Array.isArray(state.enrolled)) state.enrolled = [];
  if (!Array.isArray(state.bookmarks)) state.bookmarks = [];
  return state;
};

const getLessonCount = course => course.topics.length;
const completedLessons = (state, courseId) => Array.isArray(state.completed[courseId]) ? state.completed[courseId] : [];
const progressFor = (state, courseId) => {
  const course = findCourse(courseId);
  return course ? Math.round(completedLessons(state,courseId).length * 100 / getLessonCount(course)) : 0;
};

function migrateOldCart() {
  const old = safeParse('cart14', null);
  if (Array.isArray(old) && old.length && !cart.length) cart = old.filter(item => findCourse(item.id));
  localStorage.removeItem('cart14');
  save('accesslearn_cart',cart);
}
migrateOldCart();

function setNav() {
  $('authLink').textContent = activeProfile ? 'Dashboard' : 'Sign in';
  $('authLink').href = activeProfile ? '#dashboard' : '#account';
  $('cartCount').textContent = cart.reduce((sum,item)=>sum+item.qty,0);
  document.querySelectorAll('#mainNav a').forEach(link => {
    if (link.hash === '#' + (location.hash.slice(1) || 'home')) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  });
}

function renderCourseCards(containerId, limit) {
  const selected = limit ? courses.slice(0,limit) : courses;
  $(containerId).innerHTML = selected.map(course => `
    <article class="course-card">
      <a href="#course/${course.id}" aria-label="View ${course.name}">
        <div class="course-cover"><img src="${course.image}" alt="${course.name} course"><span>${course.category}</span></div>
      </a>
      <div class="course-body">
        <h3><a href="#course/${course.id}">${course.name}</a></h3>
        <p class="muted">${course.description}</p>
        <p class="tag">${course.difficulty} · ${getLessonCount(course)} lessons</p>
        <div class="course-footer"><strong>${money(course.price)}</strong><a class="btn" href="#course/${course.id}">${activeProfile && ensureState().enrolled.includes(course.id) ? 'Continue' : 'View course'}</a></div>
      </div>
    </article>`).join('');
}

function renderCatalog() {
  const query = ($('search')?.value || '').trim().toLowerCase();
  const difficulty = $('difficultyFilter')?.value || 'All';
  const sort = $('sortFilter')?.value || 'featured';
  let filtered = courses.filter(course =>
    (category === 'All' || course.category === category) &&
    (difficulty === 'All' || course.difficulty === difficulty) &&
    (course.name.toLowerCase().includes(query) || course.description.toLowerCase().includes(query)));
  if (sort === 'price-low') filtered.sort((a,b)=>a.price-b.price);
  if (sort === 'price-high') filtered.sort((a,b)=>b.price-a.price);
  if (sort === 'name') filtered.sort((a,b)=>a.name.localeCompare(b.name));
  $('catalogSummary').textContent = `${filtered.length} course${filtered.length === 1?'':'s'} found`;
  $('courseGrid').innerHTML = filtered.map(course => `
    <article class="course-card">
      <a href="#course/${course.id}"><div class="course-cover"><img src="${course.image}" alt="${course.name} course"><span>${course.category}</span></div></a>
      <div class="course-body">
        <h3><a href="#course/${course.id}">${course.name}</a></h3>
        <p class="muted">${course.description}</p>
        <p class="tag">${course.difficulty} · ${getLessonCount(course)} lessons · ${course.formats}</p>
        <div class="course-footer"><strong>${money(course.price)}</strong><a class="btn" href="#course/${course.id}">${activeProfile && ensureState().enrolled.includes(course.id) ? 'Continue' : 'View details'}</a></div>
      </div>
    </article>`).join('') || '<p class="muted">No courses match these filters.</p>';
}

function renderCourseDetail(id) {
  const course = findCourse(id);
  if (!course) { location.hash='catalog'; return; }
  const state = ensureState();
  const enrolled = state.enrolled.includes(course.id);
  const progress = progressFor(state,course.id);
  $('courseDetail').innerHTML = `
    <div class="section-heading"><div><p class="eyebrow dark">${course.category}</p><h1>${course.name}</h1></div><a class="text-link" href="#catalog">← Back to courses</a></div>
    <div class="detail-layout">
      <div>
        <div class="detail-hero"><img src="${course.image}" alt="${course.name} course"></div>
        <div class="detail-copy">
          <h2>About this course</h2><p>${course.description}</p>
          <h2>Learning objectives</h2><ul>${course.objectives.map(item=>`<li>${item}</li>`).join('')}</ul>
          <h2>Curriculum</h2><ol class="curriculum">${course.topics.map((topic,i)=>`<li><span>${i+1}. ${topic}</span><span>Lesson ${i+1}</span></li>`).join('')}</ol>
        </div>
      </div>
      <aside class="panel detail-aside">
        <h2>${money(course.price)}</h2>
        <div class="detail-tags"><span class="tag">${course.difficulty}</span><span class="tag">${getLessonCount(course)} lessons</span><span class="tag">${course.duration}</span></div>
        <h3>Prerequisites</h3><p class="muted">${course.prerequisites.join('. ')}</p>
        ${enrolled ? `<p><strong>${progress}% complete</strong></p><button class="btn full" id="continueCourse">Continue learning</button>` : `<button class="btn full" id="enrollCourse">${activeProfile ? 'Enroll in course' : 'Sign in to enroll'}</button><button class="btn full outline-btn" id="addCourseToCart" style="margin-top:8px">Add to cart</button>`}
      </aside>
    </div>`;
  $('enrollCourse')?.addEventListener('click',()=> {
    if (!activeProfile) { location.hash='account'; return; }
    const current=ensureState();
    if (!current.enrolled.includes(course.id)) current.enrolled.push(course.id);
    setState(current);
    renderCourseDetail(course.id);
  });
  $('continueCourse')?.addEventListener('click',()=>openLearning(course.id));
  $('addCourseToCart')?.addEventListener('click',()=>{
    const existing=cart.find(item=>item.id===course.id);
    if (existing) existing.qty=1;
    else cart.push({id:course.id,qty:1});
    renderCart();location.hash='cart';
  });
}

function openLearning(courseId) {
  if (!activeProfile) { location.hash='account'; return; }
  const state=ensureState();
  const course=findCourse(courseId);
  if (!course || !state.enrolled.includes(courseId)) { location.hash=`course/${courseId}`; return; }
  const last=Number(state.visited[courseId] || 1);
  location.hash=`learn/${courseId}/${last}`;
}

function lessonContent(course, lessonIndex) {
  const topic=course.topics[lessonIndex-1];
  const code = course.id===1 ? '// Read a small input and calculate a result\nfunction double(number) {\n  return number * 2;\n}\n\nconsole.log(double(6));' :
    course.id===2 ? 'SELECT name, price\nFROM products\nWHERE price >= 500\nORDER BY price;' :
    course.id===3 ? '<main>\n  <h1>My learning page</h1>\n  <p>Clear content for every reader.</p>\n</main>\n\nmain { max-width: 70ch; margin: auto; }' :
    'Before clicking a link: verify the sender,\nconfirm the destination, and never share\npasswords or one-time codes.';
  return {
    objectives:[`Explain ${topic.toLowerCase()}`,`Apply one practical ${course.category.toLowerCase()} example`,`Recognize a common beginner mistake`],
    text:`${topic} is a core part of ${course.name}. Start with the purpose of the concept, then connect it to a small real-world task. Build the idea step by step rather than trying to remember every detail at once.`,
    example:`A useful practice is to describe the result you want, choose the smallest relevant action, and check that the result is correct. For ${topic.toLowerCase()}, separate the basic idea from any formatting or configuration details.`,
    code,
    takeaway:[`Use the core idea before memorizing syntax or tools`,`Test one small change at a time`,`Explain the result in your own words`]
  };
}

function renderLearning(courseId, lessonIndex=1) {
  if (!activeProfile) { location.hash='account'; return; }
  const course=findCourse(courseId);
  if (!course) { location.hash='catalog'; return; }
  const state=ensureState();
  if (!state.enrolled.includes(courseId)) { location.hash=`course/${courseId}`; return; }
  lessonIndex=Math.max(1,Math.min(getLessonCount(course),Number(lessonIndex)||1));
  state.visited[courseId]=lessonIndex;
  setState(state);
  const content=lessonContent(course,lessonIndex);
  const completed=completedLessons(state,courseId).includes(lessonIndex);
  const isBookmarked=(state.bookmarks||[]).includes(`${courseId}:${lessonIndex}`);
  $('learningWorkspace').innerHTML=`
    <div class="learning-layout">
      <aside class="lesson-sidebar"><p class="eyebrow">COURSE WORKSPACE</p><h2>${course.name}</h2>
        <nav aria-label="Course curriculum">${course.topics.map((topic,i)=>`<button data-lesson="${i+1}" class="${i+1===lessonIndex?'active':''} ${completedLessons(state,courseId).includes(i+1)?'completed':''}">${i+1}. ${topic}</button>`).join('')}</nav>
      </aside>
      <article class="lesson-main" id="lessonMain">
        <div class="lesson-toolbar"><div><p class="eyebrow dark">LESSON ${lessonIndex} OF ${getLessonCount(course)}</p><h1>${course.topics[lessonIndex-1]}</h1></div>
          <div class="lesson-toolbar-controls">
            <button id="fontDown" type="button" aria-label="Decrease text size">A−</button><button id="fontUp" type="button" aria-label="Increase text size">A+</button>
            <button id="contrastToggle" type="button" aria-pressed="false">High contrast</button><button id="readAloud" type="button">Read aloud</button><button id="bookmarkLesson" type="button">${isBookmarked?'Bookmarked':'Bookmark'}</button>
          </div>
        </div>
        <div class="lesson-content" id="lessonContent">
          <h2>Learning objectives</h2><ul>${content.objectives.map(item=>`<li>${item}</li>`).join('')}</ul>
          <h2>Explanation</h2><p>${content.text}</p>
          <h2>Practical example</h2><p>${content.example}</p>
          <pre><code>${content.code.replace(/</g,'&lt;')}</code></pre>
          <h2>Summary</h2><ul>${content.takeaway.map(item=>`<li>${item}</li>`).join('')}</ul>
        </div>
        <div class="lesson-nav">
          <button class="btn outline-btn" id="previousLesson" ${lessonIndex===1?'disabled':''}>← Previous</button>
          <button class="btn" id="completeLesson">${completed?'Completed':'Mark as complete'}</button>
          <button class="btn" id="nextLesson">${lessonIndex===getLessonCount(course)?'Take assessment':'Next →'}</button>
        </div>
      </article>
    </div>`;
  document.querySelectorAll('[data-lesson]').forEach(button=>button.addEventListener('click',()=>location.hash=`learn/${courseId}/${button.dataset.lesson}`));
  let fontSize=16;
  $('fontDown').addEventListener('click',()=>{$('lessonContent').style.fontSize=`${fontSize=Math.max(14,fontSize-1)}px`});
  $('fontUp').addEventListener('click',()=>{$('lessonContent').style.fontSize=`${fontSize=Math.min(24,fontSize+1)}px`});
  $('contrastToggle').addEventListener('click',event=>{const on=$('lessonMain').classList.toggle('high-contrast');event.target.setAttribute('aria-pressed',String(on))});
  $('readAloud').addEventListener('click',()=>{
    if (!('speechSynthesis' in window)) { alert('Read aloud is not supported by this browser.'); return; }
    speechSynthesis.cancel();
    speechSynthesis.speak(new SpeechSynthesisUtterance($('lessonContent').innerText));
  });
  $('bookmarkLesson').addEventListener('click',()=>{
    const latest=ensureState(); const key=`${courseId}:${lessonIndex}`;
    latest.bookmarks=latest.bookmarks.includes(key)?latest.bookmarks.filter(item=>item!==key):[...latest.bookmarks,key];
    setState(latest); renderLearning(courseId,lessonIndex);
  });
  $('completeLesson').addEventListener('click',()=>{
    const latest=ensureState();
    latest.completed[courseId]=[...new Set([...(latest.completed[courseId]||[]),lessonIndex])];
    latest.timestamps[`${courseId}:${lessonIndex}`]=new Date().toISOString();
    setState(latest); renderLearning(courseId,lessonIndex);
  });
  $('previousLesson').addEventListener('click',()=>{if(lessonIndex>1)location.hash=`learn/${courseId}/${lessonIndex-1}`});
  $('nextLesson').addEventListener('click',()=>lessonIndex===getLessonCount(course)?openQuiz(courseId,'final'):location.hash=`learn/${courseId}/${lessonIndex+1}`);
  startStudyTracking();
}

function question(courseId, lesson, number, stem, choices, answer, explanation) {
  return {id:`${courseId}-${lesson}-${number}`,lesson,stem,choices,answer,explanation};
}
function practiceQuestions(courseId, lesson) {
  const course=findCourse(courseId);
  const topic=course.topics[lesson-1];
  if (courseId===1) return [
    question(courseId,lesson,1,`Which action best defines the first step in ${topic}?`,['Understand the result needed','Skip testing','Choose a random tool','Publish immediately'],0,'Begin by clarifying the desired result.'),
    question(courseId,lesson,2,'A small function should usually do what?',['One clearly named task','Every system task','No validation','Only display text'],0,'Small focused functions are easier to understand and test.'),
    question(courseId,lesson,3,'Which check helps verify software behavior?',['Testing a representative example','Deleting the requirements','Ignoring edge cases','Changing names randomly'],0,'Representative tests reveal whether behavior matches requirements.')
  ];
  if (courseId===2) return [
    question(courseId,lesson,1,`A relational table represents what?`,['A structured collection of records','A random document','A network cable','An image filter'],0,'Relational tables organize records into consistent rows and columns.'),
    question(courseId,lesson,2,'Which SQL clause filters rows?',['WHERE','COLOR','PRINT','UPLOAD'],0,'WHERE applies conditions to rows.'),
    question(courseId,lesson,3,'Why use constraints?',['To protect data validity','To remove all indexes','To stop backups','To create duplicate keys'],0,'Constraints enforce valid and consistent data.')
  ];
  if (courseId===3) return [
    question(courseId,lesson,1,`Which HTML element gives a page region meaningful structure?`,['main','blink','random','font'],0,'main identifies the primary page content.'),
    question(courseId,lesson,2,'Which CSS concept helps adapt layout to screen size?',['Media queries','File compression','Password hashing','DNS'],0,'Media queries apply styles based on viewport conditions.'),
    question(courseId,lesson,3,'A keyboard-accessible control must do what?',['Be reachable and operable by keyboard','Depend only on hover','Be invisible','Prevent focus'],0,'Keyboard users need visible focus and operable controls.')
  ];
  return [
    question(courseId,lesson,1,`What is the primary goal of ${topic}?`,['Reduce risk to people and systems','Make systems slower','Share every credential','Disable every control'],0,'Security practices reduce risk while preserving needed access.'),
    question(courseId,lesson,2,'Which action is safest before opening an unexpected link?',['Verify the sender and destination','Share it immediately','Disable antivirus','Enter credentials'],0,'Verification helps avoid phishing and malicious destinations.'),
    question(courseId,lesson,3,'Which response is appropriate after a suspected incident?',['Report, contain and preserve evidence','Delete every log','Ignore it','Share credentials'],0,'A safe response reports and contains the incident while preserving useful evidence.')
  ];
}

function allQuestions(courseId) {
  const course=findCourse(courseId);
  const practice=[];
  course.topics.forEach((_,i)=>practice.push(...practiceQuestions(courseId,i+1)));
  const final=[];
  for(let i=0;i<15;i++){
    const source=practice[i % practice.length];
    final.push({...source,id:`${courseId}-final-${i+1}`,lesson:null,stem:`Final assessment: ${source.stem}`});
  }
  return final;
}

let quizRuntime=null;
function openQuiz(courseId, type='lesson') {
  if (!activeProfile) { location.hash='account'; return; }
  location.hash=`quiz/${courseId}/${type}`;
}

function renderQuiz(courseId,type) {
  if (!activeProfile) { location.hash='account'; return; }
  const state=ensureState();
  const course=findCourse(courseId);
  if (!course || !state.enrolled.includes(courseId)) { location.hash=`course/${courseId}`; return; }
  const questions=type==='final'?allQuestions(courseId):practiceQuestions(courseId,Number(state.visited[courseId]||1));
  const attemptKey=`${courseId}:${type}`;
  const saved=state.attempts[attemptKey];
  quizRuntime=saved && !saved.submitted ? {...saved,questions} : {answers:{},flagged:[],current:0,submitted:false,startedAt:new Date().toISOString(),questions};
  if (!saved || saved.submitted) { state.attempts[attemptKey]=quizRuntime; setState(state); }
  renderQuizQuestion(courseId,type);
}

function saveQuizRuntime(courseId,type) {
  if (!activeProfile||!quizRuntime) return;
  const state=ensureState(); state.attempts[`${courseId}:${type}`]=quizRuntime; setState(state);
}
function renderQuizQuestion(courseId,type) {
  const course=findCourse(courseId);
  const q=quizRuntime.questions[quizRuntime.current];
  $('quizWorkspace').innerHTML=`
    <div class="quiz-shell panel">
      <p class="eyebrow dark">${course.name} · ${type==='final'?'Final assessment':'Lesson practice'}</p>
      <h1>${quizRuntime.submitted?'Assessment result':'Question '+(quizRuntime.current+1)+' of '+quizRuntime.questions.length}</h1>
      ${quizRuntime.submitted?renderQuizResults(courseId,type):`
        <div class="quiz-nav" aria-label="Question navigator">${quizRuntime.questions.map((_,i)=>`<button class="${i===quizRuntime.current?'current':''} ${quizRuntime.answers[i]!==undefined?'answered':''}" data-question="${i}" aria-label="Question ${i+1}${quizRuntime.flagged.includes(i)?', flagged for review':''}">${i+1}</button>`).join('')}</div>
        <h2>${q.stem}</h2>
        <div class="quiz-options">${q.choices.map((choice,i)=>`<label><input type="radio" name="answer" value="${i}" ${quizRuntime.answers[quizRuntime.current]===i?'checked':''}> ${choice}</label>`).join('')}</div>
        <button class="outline-btn btn" id="flagQuestion">${quizRuntime.flagged.includes(quizRuntime.current)?'Remove review flag':'Flag for review'}</button>
        <div class="quiz-actions"><button class="btn outline-btn" id="quizPrev" ${quizRuntime.current===0?'disabled':''}>Previous</button><button class="btn" id="quizNext">${quizRuntime.current===quizRuntime.questions.length-1?'Submit assessment':'Next'}</button></div>`}
    </div>`;
  document.querySelectorAll('[data-question]').forEach(button=>button.addEventListener('click',()=>{quizRuntime.current=Number(button.dataset.question);saveQuizRuntime(courseId,type);renderQuizQuestion(courseId,type)}));
  if (quizRuntime.submitted) return;
  document.querySelectorAll('input[name="answer"]').forEach(input=>input.addEventListener('change',()=>{quizRuntime.answers[quizRuntime.current]=Number(input.value);saveQuizRuntime(courseId,type);renderQuizQuestion(courseId,type)}));
  $('flagQuestion').addEventListener('click',()=>{const i=quizRuntime.current;quizRuntime.flagged=quizRuntime.flagged.includes(i)?quizRuntime.flagged.filter(v=>v!==i):[...quizRuntime.flagged,i];saveQuizRuntime(courseId,type);renderQuizQuestion(courseId,type)});
  $('quizPrev').addEventListener('click',()=>{if(quizRuntime.current>0){quizRuntime.current--;saveQuizRuntime(courseId,type);renderQuizQuestion(courseId,type)}});
  $('quizNext').addEventListener('click',()=>{
    if (quizRuntime.current<quizRuntime.questions.length-1){quizRuntime.current++;saveQuizRuntime(courseId,type);renderQuizQuestion(courseId,type);return;}
    if (!window.confirm('Submit this assessment now?')) return;
    submitQuiz(courseId,type);
  });
}

function submitQuiz(courseId,type) {
  quizRuntime.submitted=true;
  let correct=0;
  quizRuntime.questions.forEach((q,i)=>{if(quizRuntime.answers[i]===q.answer)correct++});
  const score=Math.round(correct*100/quizRuntime.questions.length);
  const pass=score>=70;
  quizRuntime.score=score; quizRuntime.pass=pass; quizRuntime.submittedAt=new Date().toISOString();
  const state=ensureState();
  const key=`${courseId}:${type}`;
  state.attempts[key]=quizRuntime;
  state.attempts[`${courseId}:history`]=[...(state.attempts[`${courseId}:history`]||[]),{type,score,pass,submittedAt:quizRuntime.submittedAt,id:Date.now()}];
  state.bestScores[key]=Math.max(state.bestScores[key]||0,score);
  setState(state); renderQuizQuestion(courseId,type);
}

function renderQuizResults(courseId,type) {
  const course=findCourse(courseId);
  let correct=0;
  const rows=quizRuntime.questions.map((q,i)=>{
    const right=quizRuntime.answers[i]===q.answer;if(right)correct++;
    return `<div class="result-row ${right?'correct':'incorrect'}"><strong>${right?'Correct':'Incorrect'}</strong><p>${q.stem}</p><p><strong>Answer:</strong> ${q.choices[q.answer]}</p><p>${q.explanation}</p></div>`;
  }).join('');
  return `<p><strong>${quizRuntime.score}%</strong> · ${quizRuntime.pass?'Pass':'Not yet passed'}</p><p>${quizRuntime.pass?'You met the 70% passing threshold.':'Review the explanations and try again.'}</p><div>${rows}</div><div class="quiz-actions"><a class="btn outline-btn" href="#dashboard">Return to dashboard</a><button class="btn" id="retakeQuiz">Retake assessment</button></div>`;
}

function renderDashboard(section='overview') {
  if (!activeProfile) { location.hash='account'; return; }
  const state=ensureState();
  const name=profiles[activeProfile]?.name || 'Student';
  const courseCount=state.enrolled.length;
  const lessonTotal=courseCount ? state.enrolled.reduce((sum,id)=>sum+getLessonCount(findCourse(id)),0):0;
  const lessonDone=courseCount ? state.enrolled.reduce((sum,id)=>sum+completedLessons(state,id).length,0):0;
  const history=Object.values(state.attempts).filter(v=>Array.isArray(v)).flat().filter(v=>v&&typeof v.score==='number');
  const scores=[];
  Object.entries(state.attempts).forEach(([key,v])=>{if(v&&typeof v.score==='number'&&v.submitted)scores.push(v.score)});
  const average=scores.length?Math.round(scores.reduce((a,b)=>a+b,0)/scores.length):0;
  const completedCourses=state.enrolled.filter(id=>{
    const course=findCourse(id); if(!course)return false;
    const final=state.attempts[`${id}:final`];
    return completedLessons(state,id).length===getLessonCount(course)&&final?.submitted&&final.pass;
  }).length;
  const studyMinutes=Object.values(state.dailyMinutes||{}).reduce((sum,v)=>sum+(Number(v)||0),0);
  const cards=`
    <div class="stats">
      <div><span>Enrolled courses</span><strong>${courseCount}</strong></div>
      <div><span>Lessons completed</span><strong>${lessonDone}/${lessonTotal}</strong></div>
      <div><span>Courses completed</span><strong>${completedCourses}</strong></div>
      <div><span>Average quiz score</span><strong>${average}%</strong></div>
    </div>
    <div class="section-heading"><div><p class="eyebrow dark">YOUR WORK</p><h2>Continue learning</h2></div><a class="text-link" href="#catalog">Explore courses</a></div>
    <div class="learning-cards">${state.enrolled.length?state.enrolled.map(id=>{
      const course=findCourse(id);const progress=progressFor(state,id);return `<article class="learning-card"><h3>${course.name}</h3><p class="muted">${progress}% lesson progress</p><div class="progress-bar"><span style="width:${progress}%"></span></div><button class="btn" data-open-course="${id}">Continue</button></article>`;
    }).join(''):'<article class="learning-card"><h3>No enrolled courses</h3><p class="muted">Explore the course library to begin.</p><a class="btn" href="#catalog">Explore courses</a></article>'}</div>
    <div class="analytics-grid" style="margin-top:18px">
      <section class="analytics-card"><h2>Study time</h2><strong>${studyMinutes} minutes recorded</strong><p class="muted">Tracked only while this page is visible and active.</p></section>
      <section class="analytics-card"><h2>Recent activity</h2>${renderRecentActivity(state)}</section>
    </div>`;
  $('dashboardMain').innerHTML=`<p class="eyebrow dark">STUDENT WORKSPACE</p><h1>Welcome, ${name}</h1>${cards}`;
  document.querySelectorAll('[data-open-course]').forEach(button=>button.addEventListener('click',()=>openLearning(Number(button.dataset.openCourse))));
  document.querySelectorAll('[data-dashboard]').forEach(link=>link.classList.toggle('active',link.dataset.dashboard===section));
}

function renderRecentActivity(state) {
  const entries=Object.entries(state.timestamps||{}).sort((a,b)=>b[1].localeCompare(a[1])).slice(0,5);
  return entries.length?`<ul>${entries.map(([key,stamp])=>{const [courseId,lesson]=key.split(':');return `<li>${findCourse(courseId)?.name || 'Course'} · Lesson ${lesson} · ${new Date(stamp).toLocaleDateString()}</li>`}).join('')}</ul>`:'<p class="muted">Complete a lesson to see recent activity.</p>';
}

function renderProgress() {
  if (!activeProfile) { location.hash='account'; return; }
  const state=ensureState();
  const dates=[];
  for(let i=6;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);dates.push(d.toISOString().slice(0,10))}
  const values=dates.map(date=>Number(state.dailyMinutes[date]||0));
  const max=Math.max(10,...values);
  const attempts=[];
  Object.entries(state.attempts).forEach(([key,v])=>{if(v?.submitted&&typeof v.score==='number')attempts.push({key,...v})});
  attempts.sort((a,b)=>b.submittedAt.localeCompare(a.submittedAt));
  const lessonDone=state.enrolled.reduce((sum,id)=>sum+completedLessons(state,id).length,0);
  const lessonRemaining=state.enrolled.reduce((sum,id)=>sum+Math.max(0,getLessonCount(findCourse(id))-completedLessons(state,id).length),0);
  const attemptHtml=attempts.length?attempts.map(a=>{
    const type=a.type==='final'?'Final assessment':'Practice';
    return `<p>${type} · ${a.score}% · ${a.pass?'Pass':'Fail'}</p>`;
  }).join(''):'<p class="muted">No assessments have been completed.</p>';
  $('progressWorkspace').innerHTML=`
    <p class="eyebrow dark">LEARNING ANALYTICS</p><h1>Progress overview</h1>
    ${state.enrolled.length?`<div class="analytics-grid">
      <section class="analytics-card"><h2>Weekly study minutes</h2><div class="activity-chart">${values.map((value,i)=>`<div title="${value} minutes" style="height:${Math.round(value/max*130)}px"><span>${dates[i].slice(5)}</span></div>`).join('')}</div></section>
      <section class="analytics-card"><h2>Lesson completion</h2><p><strong>${lessonDone}</strong> completed · <strong>${lessonRemaining}</strong> remaining</p><div class="progress-bar"><span style="width:${lessonDone+lessonRemaining?lessonDone*100/(lessonDone+lessonRemaining):0}%"></span></div></section>
      <section class="analytics-card"><h2>Assessment performance</h2>${attemptHtml}</section>
      <section class="analytics-card"><h2>Course completion</h2>${state.enrolled.map(id=>{const course=findCourse(id);const final=state.attempts[`${id}:final`];const complete=completedLessons(state,id).length===getLessonCount(course)&&final?.submitted&&final.pass;return `<p>${course.name}: ${complete?'Complete':'In progress'}</p>`}).join('')}</section>
    </div>`:'<div class="panel"><h2>No progress data yet</h2><p class="muted">Enroll in a course and complete a lesson to begin analytics.</p></div>'}`;
}

function renderCertificates() {
  if (!activeProfile) { location.hash='account'; return; }
  const state=ensureState();
  const eligible=state.enrolled.filter(id=>{
    const course=findCourse(id);const final=state.attempts[`${id}:final`];
    return completedLessons(state,id).length===getLessonCount(course)&&final?.submitted&&final.pass;
  });
  $('certificateWorkspace').innerHTML=`<p class="eyebrow dark">COMPLETION RECORDS</p><h1>Certificates</h1>${eligible.length?eligible.map(id=>{
    const course=findCourse(id);const final=state.attempts[`${id}:final`];const date=new Date(final.submittedAt).toLocaleDateString();
    const identifier=`AL-${activeProfile.slice(0,3).toUpperCase()}-${course.id}-${new Date(final.submittedAt).getFullYear()}-${String(Math.abs(date.hashCode||course.id)).padStart(4,'0')}`;
    return `<div class="certificate" id="certificate-${id}"><p class="eyebrow dark">ACCESSLEARN PROJECT COMPLETION RECORD</p><h1>Certificate of completion</h1><p>This record confirms that</p><h2>${profiles[activeProfile]?.name || 'Student'}</h2><p>completed</p><h2>${course.name}</h2><p>on ${date}</p><p class="certificate-id">Identifier: ${identifier}</p><p class="certificate-id">Not an accredited professional qualification.</p><button class="btn" onclick="window.print()">Print certificate</button></div>`;
  }).join(''):'<div class="panel"><h2>No certificate available yet</h2><p class="muted">Complete every lesson and pass the 70% final assessment for a course.</p></div>'}`;
}

function renderProfile() {
  if (!activeProfile) { location.hash='account'; return; }
  const profile=profiles[activeProfile]||{};
  $('profileWorkspace').innerHTML=`<div class="panel" style="max-width:760px;margin:auto"><p class="eyebrow dark">PROFILE SETTINGS</p><h1>Student settings</h1><form id="profileForm"><label for="profileName">Display name</label><input id="profileName" value="${profile.name||''}" required><label for="profileEmail">Email</label><input id="profileEmail" type="email" value="${profile.email||''}" required><button class="btn">Save profile</button></form><p id="profileMessage" role="status"></p><h2>Data controls</h2><button class="btn outline-btn" id="resetProgress">Reset learning progress</button><button class="btn" id="logoutProfile">Log out</button></div>`;
  $('profileForm').addEventListener('submit',event=>{
    event.preventDefault();profiles[activeProfile]={...profiles[activeProfile],name:$('profileName').value.trim(),email:$('profileEmail').value.trim()};
    save('accesslearn_profiles',profiles);const state=ensureState();state.name=profiles[activeProfile].name;setState(state);$('profileMessage').textContent='Profile saved.';
  });
  $('resetProgress').addEventListener('click',()=>{
    if (!window.confirm('Reset all learning progress for this profile? This cannot be undone.')) return;
    const state=defaultState();state.name=profiles[activeProfile].name;save(stateKey(activeProfile),state);$('profileMessage').textContent='Learning progress reset.';
  });
  $('logoutProfile').addEventListener('click',()=>{
    activeProfile=null;localStorage.removeItem('accesslearn_active_profile');setNav();location.hash='account';
  });
}

function renderCart() {
  save('accesslearn_cart',cart);
  $('cartCount').textContent=cart.reduce((sum,item)=>sum+item.qty,0);
  $('cartItems').innerHTML=cart.length?cart.map(item=>{
    const course=findCourse(item.id);
    return `<div class="cart-item"><strong>${course.name}</strong><span>${money(course.price)} × ${item.qty}</span><div class="qty"><button data-delta="-1" data-id="${item.id}" aria-label="Remove one">−</button><span>${item.qty}</span><button data-delta="1" data-id="${item.id}" aria-label="Add one">+</button></div></div>`;
  }).join(''):'<p class="muted">No courses selected.</p>';
  const subtotal=cart.reduce((sum,item)=>sum+findCourse(item.id).price*item.qty,0);const tax=subtotal*TAX_RATE;
  $('subtotal').textContent=money(subtotal);$('tax').textContent=money(tax);$('grandTotal').textContent=money(subtotal+tax);
  $('checkout').disabled=!cart.length;
}

function setupEvents() {
  $('menuToggle').addEventListener('click',()=>{
    const open=$('mainNav').classList.toggle('open');$('menuToggle').setAttribute('aria-expanded',String(open));
  });
  $('search')?.addEventListener('input',renderCatalog);
  $('categoryFilter').innerHTML='<option>All</option>'+[...new Set(courses.map(c=>c.category))].map(v=>`<option>${v}</option>`).join('');
  $('categoryFilter').addEventListener('change',event=>{category=event.target.value;renderCatalog});
  $('difficultyFilter').addEventListener('change',renderCatalog);$('sortFilter').addEventListener('change',renderCatalog);
  $('cartItems').addEventListener('click',event=>{
    const button=event.target.closest('[data-delta]');if(!button)return;
    const id=Number(button.dataset.id);const delta=Number(button.dataset.delta);
    cart=cart.map(item=>item.id===id?{...item,qty:item.qty+delta}:item).filter(item=>item.qty>0);
    if (!cart.length) $('cartMessage').textContent='No courses selected.';
    renderCart();
  });
  $('checkout').addEventListener('click',()=>{
    if (!activeProfile){$('cartMessage').textContent='Please sign in before checkout.';location.hash='account';return;}
    const state=ensureState();
    cart.forEach(item=>{if(!state.enrolled.includes(item.id))state.enrolled.push(item.id);state.paid=(state.paid||0)+findCourse(item.id).price*item.qty*(1+TAX_RATE)});
    setState(state);cart=[];renderCart();$('cartMessage').textContent='Demo enrollment completed. No real payment was processed.';location.hash='dashboard';
  });
  $('togglePassword').addEventListener('click',()=>{
    const input=$('password');const show=input.type==='password';input.type=show?'text':'password';$('togglePassword').textContent=show?'Hide':'Show';
  });
  // Login handler is set directly here to avoid browser-only submit defaults.
  $('loginForm').onsubmit=event=>{
    event.preventDefault();
    const username=$('username').value.trim();const password=$('password').value;
    if(username==='student'&&password==='1234'){
      activeProfile=username;profiles.student=profiles.student||{name:'Student',email:''};save('accesslearn_profiles',profiles);localStorage.setItem('accesslearn_active_profile',username);
      let state=ensureState();state.name='Student';setState(state);$('loginMessage').textContent='Signed in to demo mode.';setNav();location.hash='dashboard';
    }else if(profiles[username] && password==='1234'){
      activeProfile=username;localStorage.setItem('accesslearn_active_profile',username);$('loginMessage').textContent='Profile signed in.';setNav();location.hash='dashboard';
    }else $('loginMessage').textContent='Invalid demo account or profile.';
  };
  $('registerForm').addEventListener('submit',event=>{
    event.preventDefault();const name=$('fullname').value.trim();const email=$('email').value.trim();const username=$('profileUsername').value.trim();
    if(!name||username.length<3){$('registerMessage').textContent='Enter a name and a username of at least 3 characters.';return;}
    if(profiles[username]){$('registerMessage').textContent='That username already has a local profile.';return;}
    profiles[username]={name,email};save('accesslearn_profiles',profiles);save(stateKey(username),{...defaultState(),name});
    $('registerMessage').textContent='Local profile created. Use the demo sign-in form with this profile name.';
    event.target.reset();
  });
  $('sidebarToggle').addEventListener('click',()=>{
    const open=$('dashboardSidebar').classList.toggle('open');$('sidebarToggle').setAttribute('aria-expanded',String(open));
  });
  document.querySelectorAll('[data-dashboard]').forEach(link=>link.addEventListener('click',()=>{
    if(link.dataset.dashboard==='learning')renderDashboard('learning');
  }));
}

let studyTimer=null, studyActive=true, lastTick=null;
function startStudyTracking(){
  stopStudyTracking();
  studyActive=!document.hidden;lastTick=Date.now();
  document.onvisibilitychange=()=>{
    if(document.hidden){stopStudyTracking()}else{startStudyTracking()}
  };
  if(!studyActive)return;
  studyTimer=setInterval(()=>{
    if(document.hidden||!studyActive||!activeProfile)return;
    const now=Date.now();
    if(now-lastTick>=60000){
      lastTick=now;const state=ensureState();const today=new Date().toISOString().slice(0,10);
      state.dailyMinutes[today]=(state.dailyMinutes[today]||0)+1;setState(state);
    }
  },10000);
}
function stopStudyTracking(){if(studyTimer)clearInterval(studyTimer);studyTimer=null}

function route() {
  stopStudyTracking();
  const hash=location.hash.slice(1)||'home';
  const parts=hash.split('/');
  const view=parts[0];
  document.querySelectorAll('.view').forEach(section=>section.hidden=true);
  const section=$(view)||$('home');section.hidden=false;
  if(view==='home'){renderCourseCards('featuredGrid',4)}
  if(view==='catalog')renderCatalog();
  if(view==='course')renderCourseDetail(parts[1]);
  if(view==='dashboard')renderDashboard();
  if(view==='learn')renderLearning(Number(parts[1]),Number(parts[2]||1));
  if(view==='quiz')renderQuiz(Number(parts[1]),parts[2]||'lesson');
  if(view==='progress')renderProgress();
  if(view==='certificates')renderCertificates();
  if(view==='profile')renderProfile();
  if(view==='cart')renderCart();
  setNav();window.scrollTo(0,0);
}

setupEvents();
window.addEventListener('hashchange',route);
renderCourseCards('featuredGrid',4);
renderCart();
route();
