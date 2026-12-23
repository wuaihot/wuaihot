import { verifiedMatchOutcome, SWISS_RECORD_ROUTE, SWISS_SOURCE_DATES_2026, swissRoundByChicagoDate } from './worlds2026Bracket.js';

// Only Riot-verified match outcomes may increment a Swiss win/loss record.
const teamKey = side => {
  const name = String(side?.name || '').trim().toUpperCase();
  return name && name !== 'TBD' ? name : '';
};
const snapshot = (records, key) => [...(records.get(key) || [0, 0])];
const recordLabel = value => value ? value.join('–') : '';
const allowedGroup = (round, home, away) =>
  home && away && home[0] === away[0] && home[1] === away[1] &&
  home[0] + home[1] === Number(round) - 1 &&
  home[0] < 3 && home[1] < 3 ? recordLabel(home) : '';

export function projectWorldsSwissProgress(rounds = []) {
  const records = new Map(), before = new Map(), decisions = new Map(), groupedRounds = new Map();
  for (const round of rounds) {
    const matches = Array.isArray(round?.matches) ? round.matches : [];
    // Freeze each team's position before applying any fixture in the round.
    for (const match of matches) {
      const home = teamKey(match.home), away = teamKey(match.away);
      const homeBefore = home ? snapshot(records,home) : null;
      const awayBefore = away ? snapshot(records,away) : null;
      before.set(String(match.id), {
        key:allowedGroup(round.key,homeBefore,awayBefore),
        home:homeBefore,away:awayBefore,
      });
    }
    const resolvedThisRound = new Set();
    for (const match of matches) {
      const verified = match?.phase === 'swiss' ? verifiedMatchOutcome(match) : null;
      if (!verified || verified.winner === verified.loser ||
          resolvedThisRound.has(verified.winner) || resolvedThisRound.has(verified.loser)) continue;
      const win = snapshot(records,verified.winner);
      const loss = snapshot(records,verified.loser);
      // Terminal outcomes cannot be counted again, even if a stale feed
      // accidentally emits an extra match for a resolved participant.
      if(win[0]===3 || win[1]===3 || loss[0]===3 || loss[1]===3)continue;
      win[0] += 1;loss[1] += 1;
      resolvedThisRound.add(verified.winner);
      resolvedThisRound.add(verified.loser);
      records.set(verified.winner,win);
      records.set(verified.loser,loss);
      decisions.set(String(match.id),{
        ...(win[0]===3?{[verified.winner]:'qualified'}:{}),
        ...(loss[1]===3?{[verified.loser]:'eliminated'}:{}),
      });
    }
    const order=String(SWISS_RECORD_ROUTE[round.key]||'').split(' / ');
    const sorted=[...matches].sort((a,b)=>{
      const first=before.get(String(a.id))?.key || '';
      const second=before.get(String(b.id))?.key || '';
      const rank=key=>{const i=order.indexOf(key);return i<0?99:i;};
      return rank(first)-rank(second) || String(a.startAt||'').localeCompare(String(b.startAt||''));
    });
    groupedRounds.set(String(round.key),sorted);
  }
  const qualified=[...records].filter(([,r])=>r[0]===3).map(([team])=>team);
  const eliminated=[...records].filter(([,r])=>r[1]===3).map(([team])=>team);
  return {before,decisions,records,groupedRounds,qualified,eliminated};
}

const matchScore = value => {
  const text = String(value ?? '');
  return /^\d+$/.test(text) ? Number(text) : NaN;
};

// A Swiss stage is complete only when every published fixture is a unique,
// score-backed Riot result and all sixteen teams have reached a terminal
// 3-win or 3-loss record. A fresh/partial schedule must never show "Completed".
export function isWorldsSwissStageComplete(items, progress, localDateKey) {
  if (!Array.isArray(items) || !items.length || typeof localDateKey !== 'function') return false;
  const ids = new Set(), teams = new Set(), roundTeams = new Map();
  for (const match of items) {
    const id = String(match?.id || '');
    const home = teamKey(match?.home), away = teamKey(match?.away);
    const outcome = match?.phase === 'swiss' ? verifiedMatchOutcome(match) : null;
    const homeScore = matchScore(match?.home?.result);
    const awayScore = matchScore(match?.away?.result);
    const bestOf = /\bBO([13])\b/i.exec(String(match?.unitName || ''))?.[1];
    if (!/^\d{15,21}$/.test(id) || ids.has(id) ||
        !Number.isFinite(Date.parse(match?.startAt)) ||
        match?.showResults !== true || !outcome ||
        !home || !away || home === away ||
        !Number.isInteger(homeScore) || !Number.isInteger(awayScore) ||
        homeScore < 0 || awayScore < 0 || homeScore === awayScore ||
        homeScore > 3 || awayScore > 3 || !bestOf ||
        Math.max(homeScore, awayScore) !== (Number(bestOf) + 1) / 2 ||
        Math.min(homeScore, awayScore) >= Math.max(homeScore, awayScore) ||
        outcome.winner !== (homeScore > awayScore ? home : away) ||
        outcome.loser !== (homeScore > awayScore ? away : home)) return false;

    const date = localDateKey(match.startAt);
    if (!SWISS_SOURCE_DATES_2026.includes(date)) return false;
    const round = swissRoundByChicagoDate(date);
    const roundState = progress?.before?.get(id);
    const homeBefore = roundState?.home;
    const awayBefore = roundState?.away;
    if (!roundState || !Array.isArray(homeBefore) || !Array.isArray(awayBefore) ||
        homeBefore.length !== 2 || awayBefore.length !== 2 ||
        !homeBefore.every(Number.isInteger) || !awayBefore.every(Number.isInteger) ||
        homeBefore[0] !== awayBefore[0] || homeBefore[1] !== awayBefore[1] ||
        homeBefore[0] + homeBefore[1] !== Number(round) - 1 ||
        homeBefore[0] >= 3 || homeBefore[1] >= 3 ||
        roundState.key !== String(homeBefore[0]) + '–' + String(homeBefore[1])) return false;
    const participants = roundTeams.get(round) || new Set();
    if (participants.has(home) || participants.has(away)) return false;
    participants.add(home);
    participants.add(away);
    roundTeams.set(round, participants);
    ids.add(id);
    teams.add(home);
    teams.add(away);
  }

  const records = progress?.records;
  const qualified = progress?.qualified;
  const eliminated = progress?.eliminated;
  if (!(records instanceof Map) || !Array.isArray(qualified) || !Array.isArray(eliminated) ||
      teams.size !== 16 || records.size !== 16 ||
      qualified.length !== 8 || eliminated.length !== 8 ||
      new Set([...qualified, ...eliminated]).size !== 16) return false;

  for (const team of teams) {
    const record = records.get(team);
    const isQualified = record?.[0] === 3 && record?.[1] < 3;
    const isEliminated = record?.[1] === 3 && record?.[0] < 3;
    if ((!isQualified && !isEliminated) ||
        isQualified !== qualified.includes(team) ||
        isEliminated !== eliminated.includes(team)) return false;
  }
  return true;
}

export const swissMatchGroup = (progress,match) => progress.before.get(String(match.id))?.key || '';
export const swissMatchDecision = (progress,match,side) =>
  progress.decisions.get(String(match.id))?.[teamKey(side)] || '';
