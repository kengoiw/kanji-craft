const allowed = [['craft'], ['read', 'fill'], ['write'], ['write'], ['read', 'fill', 'write']];
const intervals = [1, 1, 3, 7, 14];

export function localDate(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part, index) => String(part).padStart(index ? 2 : 4, '0')).join('-');
}

export function addDays(day, days) {
  const date = new Date(day + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function nextState(state = {}, { type, ok }, today) {
  const previous = state.rank ?? 0;
  const eligible = previous !== 3 || today >= addDays(state.rankUpDate, 7);
  const rank = ok && allowed[previous].includes(type) && eligible ? Math.min(4, previous + 1) : previous;
  return {
    rank,
    dueDate: addDays(today, ok ? intervals[rank] : 1),
    rankUpDate: rank > previous ? today : state.rankUpDate ?? null,
    wrongCount: (state.wrongCount ?? 0) + Number(!ok),
    history: [...(state.history ?? []), { d: today, type, ok }].slice(-30),
  };
}