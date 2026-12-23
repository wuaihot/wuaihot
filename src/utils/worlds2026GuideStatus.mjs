// Guide labels are derived from the verified official Play-In final.
// A fixture date, tournament stage, or an unconfirmed preview cannot award a berth.
export const WORLDS_2026_PLAYIN_ENTRANTS = Object.freeze(['KC','C9','FUR','MVK']);
const entrants=new Set(WORLDS_2026_PLAYIN_ENTRANTS);
export function worlds2026GuideTeamStatus(code, verifiedWinner=''){
  const team=String(code||'').trim().toUpperCase();
  if(!entrants.has(team))return 'swiss-qualified';
  const winner=String(verifiedWinner||'').trim().toUpperCase();
  if(!entrants.has(winner))return 'playin-pending';
  return team===winner?'playin-advanced':'playin-eliminated';
}
