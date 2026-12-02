const reviewTypes = [[], ['read', 'fill'], ['write'], ['write'], ['read', 'fill', 'write']];

export function buildSession(data, progress, weeklyIds, today, random) {
  const ordered = [...data].sort((a, b) => a.order - b.order);
  const weekly = new Set(weeklyIds);
  const fresh = ordered.filter(({ id }) => !progress[id]?.rank)
    .sort((a, b) => Number(weekly.has(b.id)) - Number(weekly.has(a.id)));
  const due = ordered.filter(({ id }) => progress[id]?.rank && progress[id].dueDate <= today)
    .sort((a, b) => progress[a.id].dueDate.localeCompare(progress[b.id].dueDate));
  return {
    items: [
      ...fresh.slice(0, 3).map(({ id }) => ({ id, type: 'craft' })),
      ...due.slice(0, 7).map(({ id }) => {
        const types = reviewTypes[progress[id].rank];
        return { id, type: types[Math.floor(random() * types.length)] };
      }),
    ],
    remainingReviews: Math.max(0, due.length - 7),
  };
}