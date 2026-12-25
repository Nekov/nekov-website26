// Questions, validation and scoring rules for the three landing-page forms (brief: "Форми и оценка").
// Shared by the server and the browser, so there is one definition of every option.
const q = (key, title, options) => ({ key, title, options: options.map(([v, label]) => ({ v, label })) });

const EXECUTOR = q('executor', 'Кой ще изпълнява промените?', [['self', 'Аз'], ['team', 'Имам екип'], ['external', 'Трябва ми външен екип'], ['unsure', 'Още не знам']]);

export const FORMS = {
  rastezh: {
    formal: true,
    steps: [
      { key: 'blocker', questions: [q('blocker', 'Кое спира растежа най-много?', [['new_clients', 'Нови клиенти'], ['retention', 'Клиентите не се връщат'], ['owner', 'Всичко зависи от мен'], ['margins', 'Ниски маржове'], ['unknown', 'Не знам']])] },
      { key: 'age_team', questions: [q('age_team', 'От колко време работи фирмата и колко души сте?', [['young', 'Под 3 години'], ['s5', 'Над 3 години, до 5 души'], ['s30', 'Над 3 години, 6–30 души'], ['s31', 'Над 3 години, над 30 души']])] },
      { key: 'executor', questions: [EXECUTOR] },
      { key: 'budget_month', questions: [q('budget_month', 'Колко можете да отделяте месечно?', [['lt300', 'Под 300 €'], ['300_800', '300–800 €'], ['800_2000', '800–2 000 €'], ['gt2000', 'Над 2 000 €']])] },
      { key: 'goal_6m', text: true, title: 'Какво трябва да е различно след 6 месеца?' },
      { key: 'contact', contact: true, title: 'Как да се свържа с вас?' },
    ],
    fields: ['name', 'email', 'phone', 'company_or_site'],
    required: ['name', 'email'],
  },
  start: {
    steps: [
      { key: 'stage', questions: [q('stage', 'Докъде си с идеята?', [['searching', 'Още търся идея'], ['idea', 'Имам идея'], ['prototype', 'Имам пробна версия'], ['clients', 'Имам първи клиенти']])] },
      { key: 'hours_week', questions: [q('hours_week', 'Колко време седмично можеш да отделиш?', [['lt2', 'Под 2 ч'], ['2_5', '2–5 ч'], ['gt5', 'Над 5 ч']])] },
      { key: 'executor', questions: [EXECUTOR] },
      { key: 'budget_6m', questions: [q('budget_6m', 'Общ бюджет за 6 месеца?', [['lt500', 'Под 500 €'], ['500_3000', '500–3 000 €'], ['3000_10000', '3 000–10 000 €'], ['gt10000', 'Над 10 000 €'], ['unknown', 'Не знам']])] },
      { key: 'idea', text: true, title: 'Опиши идеята в 2–3 изречения.' },
      { key: 'contact', contact: true, title: 'Как да се свържа с теб?' },
    ],
    fields: ['name', 'email', 'phone'],
    required: ['name', 'email'],
  },
  kompanii: {
    formal: true,
    steps: [
      { key: 'need', questions: [q('need', 'Какво предстои?', [['product', 'Нов продукт'], ['growth', 'По-бърз растеж'], ['loyalty', 'Лоялност и ангажираност'], ['other', 'Друго']])] },
      { key: 'role', questions: [q('role', 'Каква е вашата роля?', [['decide', 'Решавам'], ['propose', 'Предлагам и защитавам'], ['research', 'Проучвам']])] },
      { key: 'start_when', questions: [q('start_when', 'Кога искате да започнете?', [['1m', 'До 1 месец'], ['1_3m', '1–3 месеца'], ['later', 'По-късно']])] },
      { key: 'budget', questions: [q('budget', 'Има ли бюджет?', [['approved', 'Одобрен'], ['process', 'В процес'], ['none', 'Още не']])] },
      { key: 'task', text: true, title: 'Опишете задачата накратко.' },
      { key: 'contact', contact: true, title: 'Как да се свържа с вас?' },
    ],
    fields: ['name', 'company', 'job_title', 'work_email'],
    required: ['name', 'company', 'job_title', 'work_email'],
  },
};

export const FIELDS = {
  name: { label: 'Име', type: 'text', autocomplete: 'name' },
  email: { label: 'Имейл', type: 'email', autocomplete: 'email' },
  work_email: { label: 'Служебен имейл', type: 'email', autocomplete: 'email' },
  phone: { label: 'Телефон', type: 'tel', autocomplete: 'tel' },
  company_or_site: { label: 'Фирма или сайт', type: 'text', autocomplete: 'organization' },
  company: { label: 'Фирма', type: 'text', autocomplete: 'organization' },
  job_title: { label: 'Длъжност', type: 'text', autocomplete: 'organization-title' },
};

export const consentError = (page) => `${FORMS[page].formal ? 'Отбележете' : 'Отбележи'} съгласието за поверителност.`;

export const TEXT_MAX = 1500;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Keeps only known answers of the active steps. Returns { ok, answers, missing }. */
export function cleanAnswers(page, raw = {}) {
  const answers = {};
  const missing = [];
  for (const step of FORMS[page].steps) {
    if (step.text) {
      const v = typeof raw[step.key] === 'string' ? raw[step.key].trim().slice(0, TEXT_MAX) : '';
      if (v) answers[step.key] = v;
    }
    for (const question of step.questions || []) {
      if (question.options.some((o) => o.v === raw[question.key])) answers[question.key] = raw[question.key];
      else missing.push(question.key);
    }
  }
  return { ok: missing.length === 0, answers, missing };
}

/** Returns { ok, contact, errors: { field: message } }. */
export function cleanContact(page, raw = {}) {
  const contact = {};
  const errors = {};
  const { formal, fields, required } = FORMS[page];
  const write = formal ? 'Напишете' : 'Напиши';
  const check = `${formal ? 'Проверете' : 'Провери'} имейла, например ime@firma.bg.`;
  const missing = { name: `${write} името си.`, company: `${write} фирмата.`, job_title: `${write} длъжността си.`, email: check, work_email: check };
  for (const key of fields) {
    const v = typeof raw[key] === 'string' ? raw[key].replace(/[\r\n]+/g, ' ').trim().slice(0, 200) : '';
    if (required.includes(key) && !v) errors[key] = missing[key];
    else if (v && FIELDS[key].type === 'email' && !EMAIL_RE.test(v)) errors[key] = check;
    if (v) contact[key] = v;
  }
  return { ok: Object.keys(errors).length === 0, contact, errors };
}

/** Answer keys and values as the owner reads them in the notification. */
export function readable(page, answers) {
  const out = {};
  for (const step of FORMS[page].steps) {
    if (step.text && answers[step.key]) out[step.title] = answers[step.key];
    for (const question of step.questions || []) {
      const o = question.options.find((x) => x.v === answers[question.key]);
      if (o) out[question.title] = o.label;
    }
  }
  return out;
}
