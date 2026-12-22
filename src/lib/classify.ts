import type { Quote } from '../types.ts';

/** Keyword rules, most specific first. Shared by the app and the GitHub Actions job. */
const RULES: [string, RegExp][] = [
  ['Teamwork', /\bteam(s|work|mates?)?\b|\btogether\b/],
  ['Collaboration', /\bcollaborat|\bco-?operat|\bpartners?hip/],
  ['Leadership', /\bleader|\blead(s|ing)?\b/],
  ['Accountability', /\baccountab|\bblam(e|ing)\b|\bexcuses?\b/],
  ['Ownership', /\bresponsib|\bown(er|ership)\b/],
  ['Innovation', /\binnovat|\binvent|\btechnolog|\bprogress\b/],
  ['Creativity', /\bcreat(e|ive|ivity|ing)\b|\bimaginat|\bartists?\b|\bart\b/],
  ['Problem Solving', /\bproblems?\b|\bsolutions?\b|\bsolv/],
  ['Decision Making', /\bdecisions?\b|\bdecid|\bchoos|\bchoices?\b/],
  ['Integrity', /\bintegrity\b|\bhonest|\btruth|\bcharacter\b/],
  ['Gratitude', /\bgrat(eful|itude)|\bthank|\bappreciat/],
  ['Patience', /\bpatien|\bwait(s|ing)?\b/],
  ['Courage', /\bcourag|\bbrave|\bfears?\b|\bafraid\b|\bdar(e|ing)\b/],
  ['Resilience', /\bpersever|\badversit|\bobstacle|\bfall(en|ing)?\b.*\b(rise|up)\b|\bstorms?\b|\bstruggl|\bdifficult/],
  ['Failure', /\bfail|\bmistakes?\b|\bdefeat/],
  ['Consistency', /\bhabits?\b|\bconsisten|\bpersist|\bconstan/],
  ['Discipline', /\bdisciplin|\bself-control|\bhard work\b|\beffort/],
  ['Focus', /\bfocus|\bconcentrat|\bsimplicity\b|\bone thing\b/],
  ['Continuous Learning', /\blearn|\beducat|\bknowledge\b|\bteach|\bstudy|\bcurio/],
  ['Self-Belief', /\bbeliev(e|ing) in\b|\bconfiden|\byourself\b|\bthyself\b/],
  ['Humility', /\bhumble|\bhumility|\bmodest|\bpride\b/],
  ['Mindfulness', /\bpresent moment|\bstillness\b|\bsilence\b|\bpeace\b|\bcalm\b|\bmeditat/],
  ['Time', /\btime\b|\btomorrow\b|\byesterday\b|\btoday\b/],
  ['Communication', /\blisten|\bspeak|\bspoken\b|\bwords?\b|\bconversation|\btalk/],
  ['Empathy', /\bkind(ness)?\b|\bcompassion|\bempath|\bunderstand (others|people)/],
  ['Relationships', /\bfriend|\blov(e|ing)\b/],
  ['Change', /\bchang/],
  ['Happiness', /\bhapp(y|iness)\b|\bjoy/],
  ['Optimism', /\bhopes?\b|\boptimis|\bopportunit|\bfuture\b/],
  ['Success', /\bsucce(ss|ed)|\bachiev|\bvictory\b|\bgoals?\b/],
  ['Quality', /\bquality\b|\bdetails?\b/],
  ['Excellence', /\bexcellen|\bbest\b|\bgreat(ness)?\b/],
  ['Motivation', /\bdreams?\b|\baction\b|\bbegin|\bstart|\bdo it\b|\bwork\b/],
  ['Positive Thinking', /\bpositiv|\bsmil|\blaugh|\bcheer|\battitude/],
  ['Perspective', /\bsee(s|ing)?\b|\blook|\bview|\bperspective|\bmind\b/],
  ['Wisdom', /\bwis(e|dom)\b|\bfools?\b/],
  ['Human Nature', /\bpeople\b|\bman\b|\bmen\b|\bhuman/],
  ['Life Philosophy', /\blife\b|\bliv(e|ing)\b/],
];

/** Returns up to `max` matching categories; the first is the primary one. */
export function classify(text: string, max = 3): string[] {
  const t = text.toLowerCase();
  const hits: string[] = [];
  for (const [name, re] of RULES) {
    if (re.test(t)) hits.push(name);
    if (hits.length === max) break;
  }
  return hits;
}

// Not a judgement on the topics, only on what belongs in a workplace status.
const UNSUITABLE =
  /\b(god|gods|jesus|christ|lord|bible|pray|prayers?|church|heaven|hell|devil|sin|sins|religio\w*|allah|buddha|war|wars|kill\w*|murder\w*|dead|die|dies|dying|death|suicid\w*|blood|guns?|weapons?|nazi|hitler|sex\w*|lust|naked|breasts?|whores?|bitch\w*|damn\w*|shit\w*|fuck\w*|ass|drunk\w*|alcohol|drugs?|president|republicans?|democrats?|democracy|politic\w*|communis\w*|socialis\w*|government\w*|slave\w*|negro\w*|women|woman|wife|wives|husbands?|marriage|marry|race|races|racis\w*|enem(y|ies)|hate\w*|stupid\w*|idiots?|abortion|terror\w*)\b/i;

export const MAX_LENGTH = 170;

export const isWorkSafe = (text: string): boolean => !UNSUITABLE.test(text);
export const fitsStatus = (text: string): boolean => text.length >= 18 && text.length <= MAX_LENGTH;

export function matches(q: Quote, query: string): boolean {
  const words = query.toLowerCase().replace(/[’]/g, "'").split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const hay = `${q.text} ${q.author ?? ''} ${q.category} ${q.tags.join(' ')} ${q.work ?? ''}`.toLowerCase().replace(/[’]/g, "'");
  return words.every((w) => hay.includes(w));
}
