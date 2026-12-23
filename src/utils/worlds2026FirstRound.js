// One verified Riot schedule drives the bracket and the explanatory guide.
// Never infer a completed draw from today's date or from a separate bulletin.
import {swissRoundByChicagoDate} from './worlds2026Bracket.js';

const chicagoDay = iso => {
  const time = Date.parse(String(iso || ''));
  if (!Number.isFinite(time)) return '';
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'
  }).formatToParts(new Date(time));
  const value = kind => parts.find(part => part.type === kind)?.value || '';
  return [value('year'),value('month'),value('day')].join('-');
};
const teamCode = value => {
  const code = String(value || '').trim().toUpperCase();
  return /^[A-Z0-9]{1,8}$/.test(code) && code !== 'TBD' ? code : '';
};

export function verifiedWorlds2026SwissRoundOne(items) {
  if (!Array.isArray(items)) return [];
  const first = items.filter(item => {
    const matchDay = chicagoDay(item?.startAt);
    return item?.phase === 'swiss' && matchDay === '2026-10-23' &&
      swissRoundByChicagoDate(matchDay) === '1';
  });
  if (first.length !== 8) return [];
  const teams = new Set(), ids = new Set(), matches = [];
  for (const match of first) {
    const id = String(match?.id || '');
    const home = teamCode(match?.home?.name), away = teamCode(match?.away?.name);
    if (!/^\d{12,22}$/.test(id) || ids.has(id) ||
      !['SCHEDULED','LIVE','OFFICIAL'].includes(match?.status) ||
      !home || !away || home === away || teams.has(home) || teams.has(away)) return [];
    ids.add(id);teams.add(home);teams.add(away);
    matches.push({id,startAt:match.startAt,home,away});
  }
  return teams.size === 16
    ? matches.sort((a,b)=>Date.parse(a.startAt)-Date.parse(b.startAt)||a.id.localeCompare(b.id))
    : [];
}
