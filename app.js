const $ = id => document.getElementById(id);
const TAX_RATE = 0.18;
const courses = [
  {id: 1, name: 'Software Development', category: 'Programming',
    price: 1500, lessons: 5, formats: 'Text, Video, Audio'},
  {id: 2, name: 'Database Systems', category: 'Databases',
    price: 1200, lessons: 5, formats: 'Text, Video, Audio'},
  {id: 3, name: 'HTML5 and CSS3 Basics', category: 'Web Design',
    price: 800, lessons: 4, formats: 'Text, Video'},
  {id: 4, name: 'Cyber Security Basics', category: 'Security',
    price: 1800, lessons: 6, formats: 'Text, Audio'}
];
const load = (key, fallback) => JSON.parse(sessionStorage.getItem(key)) ?? fallback;
const save = (key, value) => sessionStorage.setItem(key, JSON.stringify(value));
const money = value => `₹${value.toFixed(2)}`;
let cart = load('cart14', []);
let paid = load('paid14', []);
let done = load('done14', {});
let score = load('score14', null);
let loggedIn = load('login14', false);
let category = 'All';
const findCourse = id => courses.find(course => course.id === id);

// Search and category filtering
const renderCourses = () => {
  const query = $('search').value.trim().toLowerCase();
  const filtered = courses.filter(course =>
    (category === 'All' || course.category === category) &&
    course.name.toLowerCase().includes(query));
  $('courseGrid').innerHTML = filtered.map(course => `
    <article class="course-card">
      <div class="course-cover"><img src="assets/course-${course.id}.jpg" alt="${course.name} course illustration"><span>${course.category}</span></div>
      <div class="course-body">
        <h3>${course.name}</h3>
        <p class="muted">${course.lessons} lessons · ${course.formats}</p>
        <div class="course-footer">
          <strong>${money(course.price)}</strong>
          <button class="btn" data-enroll="${course.id}">Enroll</button>
        </div>
      </div>
    </article>`).join('') || '<p>No matching courses.</p>';
};
$('search').addEventListener('input', renderCourses);
$('filters').addEventListener('click', event => {
  const button = event.target.closest('button[data-category]');
  if (!button) return;
  category = button.dataset.category;
  document.querySelectorAll('#filters button').forEach(item =>
    item.classList.toggle('active', item === button));
  renderCourses();
});

// Cart operations and real-time billing
const subtotal = () => cart.reduce((sum, item) =>
  sum + findCourse(item.id).price * item.qty, 0);
const renderCart = () => {
  save('cart14', cart);
  $('count').textContent = cart.reduce((sum, item) => sum + item.qty, 0);
  $('cartItems').innerHTML = cart.map(({id, qty}) => `
    <div class="cart-item">
      <strong>${findCourse(id).name}</strong>
      <div>${money(findCourse(id).price)} × ${qty}</div>
      <div class="qty">
        <button data-id="${id}" data-delta="-1" aria-label="Remove one seat">−</button>
        <span>${qty}</span>
        <button data-id="${id}" data-delta="1" aria-label="Add one seat">+</button>
      </div>
    </div>`).join('') || '<p class="muted">No seats selected.</p>';
  const tax = subtotal() * TAX_RATE;
  $('subtotal').textContent = money(subtotal());
  $('tax').textContent = money(tax);
  $('grandTotal').textContent = money(subtotal() + tax);
  $('checkout').disabled = cart.length === 0;
};
$('courseGrid').addEventListener('click', event => {
  const button = event.target.closest('[data-enroll]');
  if (!button) return;
  const id = Number(button.dataset.enroll);
  const item = cart.find(entry => entry.id === id);
  if (item) item.qty++;
  else cart.push({id, qty: 1});
  renderCart();
  button.textContent = "Added ✓";
  setTimeout(() => { button.textContent = "Enroll"; }, 800);
});
$('cartItems').addEventListener('click', event => {
  const button = event.target.closest('[data-delta]');
  if (!button) return;
  const id = Number(button.dataset.id);
  const delta = Number(button.dataset.delta);
  cart = cart.map(item => item.id === id
    ? {...item, qty: item.qty + delta} : item).filter(item => item.qty > 0);
  renderCart();
});
$('checkout').addEventListener('click', () => {
  if (!loggedIn) {
    $('cartMessage').textContent = 'Please log in before checkout.';
    location.hash = 'account';
    return;
  }
  cart.forEach(item => {
    const previous = paid.find(entry => entry.id === item.id);
    if (previous) previous.qty += item.qty;
    else paid.push({...item});
  });
  save('paid14', paid);
  cart = [];
  renderCart();
  $('cartMessage').textContent = 'Demo enrollment completed.';
  renderDashboard();
  location.hash = 'dashboard';
});

// Demo login and registration validation
$('loginForm').addEventListener('submit', event => {
  event.preventDefault();
  loggedIn = $('username').value === 'student' && $('password').value === '1234';
  save('login14', loggedIn);
  $('loginMessage').textContent = loggedIn ? 'Login successful.' : 'Invalid username or password.';
  $('password').value = '';
  renderDashboard();
  if (loggedIn) location.hash = 'catalog';
});
$('registerForm').addEventListener('submit', event => {
  event.preventDefault();
  if (!$('fullname').value.trim()) {
    $('registerMessage').textContent = 'Enter a valid full name.';
    return;
  }
  $('registerMessage').textContent = 'Validation successful. Use the demo login.';
  event.target.reset();
});
$('logout').addEventListener('click', () => {
  ['cart14','paid14','done14','score14','login14'].forEach(key =>
    sessionStorage.removeItem(key));
  loggedIn = false;
  cart = []; paid = []; done = {}; score = null;
  renderCart(); renderDashboard();
  $('loginMessage').textContent = 'Logged out.';
  $('cartMessage').textContent = 'Demo payment only.';
  location.hash = 'account';
});

// Dashboard, lesson selection and progress tracking
const renderDashboard = () => {
  $('studentArea').hidden = !loggedIn;
  $('logout').hidden = !loggedIn;
  $('dashboardMessage').textContent = loggedIn ? 'Welcome back, Student.' : 'Sign in to view your dashboard.';
  if (!loggedIn) return;
  $('enrolled').textContent = paid.length;
  const total = paid.reduce((sum, item) =>
    sum + findCourse(item.id).price * item.qty, 0);
  $('paid').textContent = money(total * (1 + TAX_RATE));
  $('score').textContent = score === null ? 'Not attempted' : `${score}%`;
  $('enrolledList').innerHTML = paid.map(item =>
    `<li>${findCourse(item.id).name} × ${item.qty}</li>`).join('') || '<li>No courses yet.</li>';
  $('learningArea').hidden = paid.length === 0;
  $('courseSelect').innerHTML = paid.map(item =>
    `<option value="${item.id}">${findCourse(item.id).name}</option>`).join('');
  if (paid.length) renderLessons();
};
const renderLessons = () => {
  const course = findCourse(Number($('courseSelect').value));
  $('lessonSelect').innerHTML = Array.from({length: course.lessons}, (_, i) =>
    `<option value="${i + 1}">Lesson ${i + 1}</option>`).join('');
  renderProgress();
};
const renderProgress = () => {
  const course = findCourse(Number($('courseSelect').value));
  const lesson = Number($('lessonSelect').value);
  const completed = done[course.id] || [];
  const percentage = Math.round(completed.length * 100 / course.lessons);
  $('resourceNote').textContent = `${course.name} – Lesson ${lesson}. ` +
    `Planned formats: ${course.formats}. This demo tracks lesson completion; ` +
    'full lesson media is not included.';
  $('progress').value = percentage;
  $('progressText').textContent = `${completed.length}/${course.lessons} lessons · ${percentage}% complete`;
  $('complete').disabled = completed.includes(lesson);
};
$('courseSelect').addEventListener('change', renderLessons);
$('lessonSelect').addEventListener('change', renderProgress);
$('fontSize').addEventListener('input', () =>
  $('resourceNote').style.fontSize = `${$('fontSize').value}px`);
$('complete').addEventListener('click', () => {
  if (!loggedIn) return;
  const id = Number($('courseSelect').value);
  const lesson = Number($('lessonSelect').value);
  done[id] = [...new Set([...(done[id] || []), lesson])];
  save('done14', done);
  renderProgress();
});
$('quizForm').addEventListener('submit', event => {
  event.preventDefault();
  if (!loggedIn) return;
  score = new FormData(event.target).get('answer') === 'progress' ? 100 : 0;
  save('score14', score);
  $('score').textContent = `${score}%`;
  $('quizMessage').textContent = score === 100 ? 'Correct! Score recorded: 100%.' : 'Incorrect. Review and retry.';
});
renderCourses();
renderCart();
renderDashboard();

// Hash-based navigation keeps all views in one static HTML application.
const route = () => {
  const view = location.hash.slice(1) || 'home';
  const valid = ['home', 'catalog', 'cart', 'account', 'dashboard'];
  const current = valid.includes(view) ? view : 'home';
  valid.forEach(id => { $(id).hidden = id !== current && !(current === 'home' && id === 'catalog'); });
  document.querySelectorAll('nav a').forEach(link => {
    if (link.hash === '#' + current) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  window.scrollTo(0, 0);
};
window.addEventListener('hashchange', route);
route();
