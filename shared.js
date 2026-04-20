/* Shared JS for HACCP learning course */

const HACCP_STORAGE_KEY = 'haccp_progress_v2';

const HaccpProgress = {
  load() {
    try {
      return JSON.parse(localStorage.getItem(HACCP_STORAGE_KEY)) || { days: {}, quizzes: {} };
    } catch (_) { return { days: {}, quizzes: {} }; }
  },
  save(state) { localStorage.setItem(HACCP_STORAGE_KEY, JSON.stringify(state)); },
  markDayDone(day) {
    const s = this.load();
    s.days[day] = { done: true, ts: Date.now() };
    this.save(s);
  },
  isDayDone(day) {
    const s = this.load();
    return !!s.days[day]?.done;
  },
  saveQuiz(quizId, result) {
    const s = this.load();
    s.quizzes[quizId] = { ...result, ts: Date.now() };
    this.save(s);
  },
  getQuiz(quizId) {
    const s = this.load();
    return s.quizzes[quizId] || null;
  },
  totalDays: 7,
  overallPercent() {
    const s = this.load();
    const done = Object.values(s.days).filter(d => d.done).length;
    return Math.round(done / this.totalDays * 100);
  }
};

function renderTopNav(currentDay) {
  const percent = HaccpProgress.overallPercent();
  const html = `
    <div class="top-nav">
      <a href="index.html">← К оглавлению</a>
      <div class="progress-bar"><div class="progress-fill" style="width:${percent}%"></div></div>
      <span class="progress-label">${percent}% курса</span>
    </div>
  `;
  const host = document.getElementById('top-nav');
  if (host) host.innerHTML = html;
}

function buildQuiz(rootId, quizId, title, questions, opts = {}) {
  const root = document.getElementById(rootId);
  if (!root) return;
  const intro = opts.intro || 'Ответь на вопросы. Ошибки вернутся в следующих тестах — это нормально.';
  const state = { answers: new Array(questions.length).fill(null), checked: false };

  const qHtml = questions.map((q, qi) => `
    <div class="quiz-q" data-qi="${qi}">
      <p class="quiz-q-text">${qi + 1}. ${q.q}</p>
      <div class="quiz-opts">
        ${q.options.map((opt, oi) => `
          <label class="quiz-opt" data-oi="${oi}">
            <input type="radio" name="q${quizId}_${qi}" value="${oi}">
            <span>${opt}</span>
          </label>
        `).join('')}
      </div>
      <div class="quiz-explain hidden" data-role="explain"><strong>Почему:</strong> ${q.explain || ''}</div>
    </div>
  `).join('');

  root.innerHTML = `
    <div class="quiz">
      <h3 class="quiz-title">${title}</h3>
      <p class="quiz-intro">${intro}</p>
      ${qHtml}
      <div class="quiz-controls">
        <button class="btn" data-role="check">Проверить</button>
        <button class="btn btn-ghost hidden" data-role="retry">Пройти заново</button>
        <span class="quiz-score" data-role="score"></span>
      </div>
    </div>
  `;

  root.querySelectorAll('.quiz-q').forEach(qEl => {
    const qi = parseInt(qEl.dataset.qi, 10);
    qEl.querySelectorAll('input[type=radio]').forEach(inp => {
      inp.addEventListener('change', () => {
        state.answers[qi] = parseInt(inp.value, 10);
        qEl.querySelectorAll('.quiz-opt').forEach(el => el.classList.remove('selected'));
        inp.parentElement.classList.add('selected');
      });
    });
  });

  const checkBtn = root.querySelector('[data-role="check"]');
  const retryBtn = root.querySelector('[data-role="retry"]');
  const scoreEl = root.querySelector('[data-role="score"]');

  checkBtn.addEventListener('click', () => {
    if (state.answers.includes(null)) {
      scoreEl.textContent = 'Ответь на все вопросы';
      scoreEl.style.color = 'var(--danger)';
      return;
    }
    let correct = 0;
    questions.forEach((q, qi) => {
      const qEl = root.querySelectorAll('.quiz-q')[qi];
      qEl.querySelectorAll('.quiz-opt').forEach((optEl, oi) => {
        if (oi === q.correct) optEl.classList.add('correct');
        else if (oi === state.answers[qi]) optEl.classList.add('wrong');
      });
      qEl.querySelector('[data-role="explain"]').classList.remove('hidden');
      if (state.answers[qi] === q.correct) correct++;
    });
    const total = questions.length;
    scoreEl.textContent = `${correct}/${total} правильно (${Math.round(correct/total*100)}%)`;
    scoreEl.style.color = correct === total ? 'var(--success)' : 'var(--meat-700)';
    checkBtn.classList.add('hidden');
    retryBtn.classList.remove('hidden');
    state.checked = true;

    HaccpProgress.saveQuiz(quizId, { correct, total, answers: state.answers });
    if (opts.onDone) opts.onDone(correct, total);
  });

  retryBtn.addEventListener('click', () => {
    state.answers = new Array(questions.length).fill(null);
    state.checked = false;
    root.querySelectorAll('.quiz-opt').forEach(el => el.classList.remove('correct','wrong','selected'));
    root.querySelectorAll('input[type=radio]').forEach(inp => { inp.checked = false; });
    root.querySelectorAll('[data-role="explain"]').forEach(el => el.classList.add('hidden'));
    scoreEl.textContent = '';
    checkBtn.classList.remove('hidden');
    retryBtn.classList.add('hidden');
  });
}

function markDayComplete(day) {
  HaccpProgress.markDayDone(day);
  const btn = document.getElementById('complete-day');
  if (btn) {
    btn.disabled = true;
    btn.textContent = '✓ День отмечен как пройденный';
    btn.classList.remove('btn');
    btn.classList.add('btn-secondary');
  }
  renderTopNav(day);
}

function initDayCompleteButton(day) {
  const btn = document.getElementById('complete-day');
  if (!btn) return;
  if (HaccpProgress.isDayDone(day)) {
    btn.disabled = true;
    btn.textContent = '✓ День уже пройден';
    btn.classList.remove('btn');
    btn.classList.add('btn-secondary');
  }
  btn.addEventListener('click', () => markDayComplete(day));
}

window.HaccpProgress = HaccpProgress;
window.buildQuiz = buildQuiz;
window.renderTopNav = renderTopNav;
window.initDayCompleteButton = initDayCompleteButton;
