// Questions, validation and scoring rules for the three landing-page forms (brief: "Форми и оценка").
// Shared by the server and the browser, so there is one definition of every option.
const q = (key, title, options) => ({ key, title, options: options.map(([v, label]) => ({ v, label })) });

export const FORMS = {
  rastezh: {
    steps: [
      { key: 'blocker', questions: [q('blocker', 'Кое спира растежа най-много?', [['new_clients', 'нови клиенти'], ['retention', 'клиентите не се връщат'], ['owner', 'всичко зависи от мен'], ['margins', 'ниски маржове'], ['unknown', 'не знам']])] },
      { key: 'age_team', questions: [q('age_team', 'От колко време работи фирмата и колко души сте?', [['young', 'под 3 години'], ['s5', 'над 3 години, до 5 души'], ['s30', 'над 3 години, 6-30 души'], ['s31', 'над 30 души']])] },
      { key: 'format', questions: [q('format', 'Каква помощ търсиш?', [['consult', 'еднократна консултация'], ['monthly', 'месечна подкрепа'], ['project', 'проект с екип'], ['unsure', 'още не знам']])] },
      { key: 'budget_month', skipIf: (a) => a.format === 'consult', questions: [q('budget_month', 'Колко можеш да отделяш месечно за промяната?', [['lt300', 'под 300 €'], ['300_800', '300-800 €'], ['800_2000', '800-2 000 €'], ['gt2000', 'над 2 000 €']])] },
      { key: 'goal_6m', text: true, title: 'Какво трябва да е различно след 6 месеца?' },
      { key: 'contact', contact: true },
    ],
    fields: ['name', 'email', 'phone', 'company_or_site'],
  },
  start: {
    steps: [
      { key: 'stage', questions: [q('stage', 'Докъде си с идеята?', [['searching', 'търся идея'], ['idea', 'имам идея'], ['prototype', 'имам пробна версия'], ['clients', 'имам първи клиенти']])] },
      { key: 'hours_week', questions: [q('hours_week', 'Колко време седмично можеш да отделиш?', [['lt2', 'под 2 часа'], ['2_5', '2-5 часа'], ['gt5', 'над 5 часа']])] },
      { key: 'format', questions: [q('format', 'Какво търсиш?', [['consult', 'проверка на идеята в една консултация'], ['monthly', 'месечно менторство'], ['project', 'проект за изграждане и пускане'], ['unsure', 'още не знам']])] },
      { key: 'budget_6m', questions: [q('budget_6m', 'Какъв общ бюджет имаш за първите 6 месеца?', [['lt500', 'под 500 €'], ['500_3000', '500-3 000 €'], ['3000_10000', '3 000-10 000 €'], ['gt10000', 'над 10 000 €'], ['unknown', 'още не знам']])] },
      { key: 'idea', text: true, title: 'Опиши идеята в 2-3 изречения.' },
      { key: 'contact', contact: true },
    ],
    fields: ['name', 'email', 'phone'],
  },
  kompanii: {
    formal: true,
    steps: [
      { key: 'need', questions: [q('need', 'Какво предстои?', [['product', 'нов продукт'], ['growth', 'по-бърз растеж'], ['loyalty', 'лоялност и ангажираност'], ['other', 'друго']])] },
      { key: 'role', questions: [q('role', 'Каква е вашата роля?', [['decide', 'решавам'], ['propose', 'предлагам и защитавам'], ['research', 'проучвам']])] },
      { key: 'start_when', questions: [q('start_when', 'Кога искате да започнете?', [['1m', 'до 1 месец'], ['1_3m', '1-3 месеца'], ['later', 'по-късно']])] },
      {
        key: 'format_budget',
        questions: [
          q('format', 'Какво търсите?', [['workshop', 'диагностичен уъркшоп'], ['monthly', 'месечна подкрепа'], ['project', 'проект с външен екип']]),
          q('budget', 'Има ли бюджет?', [['approved', 'одобрен'], ['process', 'в процес'], ['none', 'още не']]),
        ],
      },
      { key: 'task', text: true, title: 'Опишете задачата накратко.' },
      { key: 'contact', contact: true },
    ],
    fields: ['name', 'company', 'job_title', 'work_email'],
  },
};

export const FIELDS = {
  name: { label: 'Име', type: 'text', autocomplete: 'name', required: true },
  email: { label: 'Имейл', type: 'email', autocomplete: 'email', required: true },
  work_email: { label: 'Служебен имейл', type: 'email', autocomplete: 'email', required: true },
  phone: { label: 'Телефон (по желание)', type: 'tel', autocomplete: 'tel' },
  company_or_site: { label: 'Фирма или сайт (по желание)', type: 'text', autocomplete: 'organization' },
  company: { label: 'Фирма (по желание)', type: 'text', autocomplete: 'organization' },
  job_title: { label: 'Длъжност (по желание)', type: 'text', autocomplete: 'organization-title' },
};

export const TEXT_MAX = 1500;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Steps that apply to these answers (LP2 skips the monthly budget for a single consultation). */
export const activeSteps = (page, answers = {}) => FORMS[page].steps.filter((s) => !s.skipIf?.(answers));

/** Keeps only known answers of the active steps. Returns { ok, answers, missing }. */
export function cleanAnswers(page, raw = {}) {
  const answers = {};
  const missing = [];
  for (const step of FORMS[page].steps) {
    if (step.skipIf?.(answers)) continue;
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
  const formal = FORMS[page].formal;
  for (const key of FORMS[page].fields) {
    const f = FIELDS[key];
    const v = typeof raw[key] === 'string' ? raw[key].replace(/[\r\n]+/g, ' ').trim().slice(0, 200) : '';
    if (f.required && !v) {
      const write = formal ? 'Напишете' : 'Напиши';
      errors[key] = key === 'name' ? `${write} името си.` : `${write} имейла си.`;
    } else if (v && f.type === 'email' && !EMAIL_RE.test(v)) {
      errors[key] = `Имейлът изглежда непълен. ${formal ? 'Проверете' : 'Провери'} го, например ime@firma.bg.`;
    }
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
