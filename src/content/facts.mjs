// Claims from the design that are not confirmed yet (brief §11). Previews show them with a visible mark;
// production shows the fallback. To confirm one, change `confirmed` to true. Nothing else.
import { isProduction } from '../../lib/env.js';

export const FACTS = {
  extraTrainings: { confirmed: true }, // the five further trainings on /about/ (owner, 30 Dec 2026)
  karavaniGrowth: { confirmed: true }, // 2,7x in a year (owner, 25 Dec 2026)
  fixedNet: { confirmed: true }, // -45%, +50%, +24%, +23% (owner, 25 Dec 2026)
  brands: { confirmed: true }, // UniCredit Bulbank, Telenor, SiteGround (owner, 25 Dec 2026); text only, no logos or links
  banking: { confirmed: true }, // "banks" in the industry answer; follows from UniCredit (brief §11)
  academyAlumni: { confirmed: true }, // 9 Academy: over 500 alumni (owner, 25 Dec 2026)
  unistart: { confirmed: true }, // 120+ people in UniStart and 120+ club events (owner, 25 Dec 2026)
  lloydTitle: { confirmed: true }, // former Senior Manager at PayPal (owner, 25 Dec 2026)
};

/** 'ok' = confirmed, 'marked' = preview of an unconfirmed claim, 'fallback' = production. */
export function factState(key, env = process.env) {
  if (FACTS[key].confirmed) return 'ok';
  return isProduction(env) ? 'fallback' : 'marked';
}

/** Picks the claim or its fallback. */
export const pick = (key, claim, fallback) => (factState(key) === 'fallback' ? fallback : claim);
