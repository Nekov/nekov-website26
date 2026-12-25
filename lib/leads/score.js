// Brief: "Предварително предложение" and "Вътрешна оценка". Server only; rules are read top down.
const BUDGET_800 = ['800_2000', 'gt2000'];
const BUDGET_3000 = ['3000_10000', 'gt10000'];
const BUILT = ['idea', 'prototype', 'clients'];

const RATING = {
  rastezh: (a) => {
    if (['s5', 's30', 's31'].includes(a.age_team) && BUDGET_800.includes(a.budget_month)) return 'green';
    return a.budget_month === 'lt300' ? 'red' : 'yellow';
  },
  start: (a) => {
    if (BUILT.includes(a.stage) && a.hours_week !== 'lt2' && BUDGET_3000.includes(a.budget_6m)) return 'green';
    return a.hours_week === 'lt2' && a.budget_6m === 'lt500' ? 'red' : 'yellow';
  },
  kompanii: (a) => {
    if (['decide', 'propose'].includes(a.role) && ['1m', '1_3m'].includes(a.start_when) && ['approved', 'process'].includes(a.budget)) return 'green';
    return a.role === 'research' && a.start_when === 'later' && a.budget === 'none' ? 'red' : 'yellow';
  },
};

const PROPOSAL = {
  rastezh: (a) => {
    if (a.executor === 'external' && BUDGET_800.includes(a.budget_month)) return 'project';
    return a.budget_month && a.budget_month !== 'lt300' ? 'monthly' : 'consult';
  },
  start: (a) => {
    if (a.executor === 'external' && BUDGET_3000.includes(a.budget_6m)) return 'project';
    return a.hours_week !== 'lt2' && BUDGET_3000.includes(a.budget_6m) ? 'monthly' : 'consult';
  },
  kompanii: () => null, // companies get a written offer after the call
};

export const score = (page, answers) => RATING[page](answers);
export const recommend = (page, answers) => PROPOSAL[page](answers);

/** What the browser is told: which thank-you screen to show, without rating words. */
export const screenFor = (s) => ({ green: 'call', yellow: 'review', red: 'resource' })[s];
