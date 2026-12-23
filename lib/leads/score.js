// Brief: "Правила за оценка". Runs on the server only; the browser never sends a score.
const RULES = {
  rastezh: (a) => {
    if (a.budget_month === 'lt300') return 'red';
    const mature = ['s5', 's30', 's31'].includes(a.age_team);
    return mature && (a.format === 'consult' || ['800_2000', 'gt2000'].includes(a.budget_month)) ? 'green' : 'yellow';
  },
  start: (a) => {
    if (a.hours_week === 'lt2' && a.budget_6m === 'lt500') return 'red';
    const enough = a.stage !== 'searching' && a.hours_week !== 'lt2';
    const fits = a.format === 'consult' || (['monthly', 'project'].includes(a.format) && ['3000_10000', 'gt10000'].includes(a.budget_6m));
    return enough && fits ? 'green' : 'yellow';
  },
  kompanii: (a) => {
    if (a.role === 'research' && a.start_when === 'later' && a.budget === 'none') return 'red';
    return ['decide', 'propose'].includes(a.role) && ['1m', '1_3m'].includes(a.start_when) && ['approved', 'process'].includes(a.budget) ? 'green' : 'yellow';
  },
};

export const score = (page, answers) => RULES[page](answers);

/** What the browser is told: which thank-you screen to show, without rating words. */
export const screenFor = (s) => ({ green: 'call', yellow: 'review', red: 'resource' })[s];
