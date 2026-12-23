/** Quién publicó hoy: la línea bajo "Tu gente.". Solo dice lo que hay en el feed. */
export interface PeopleTodayPost {
  userId: string;
  createdAt: string;
  user: { displayName: string };
}

const FALLBACK = 'Lo que entrena la gente que sigues';

export function peopleTodayText(
  posts: readonly PeopleTodayPost[],
  myId: string | undefined,
  now: Date,
): string {
  const names = new Map<string, string>();
  for (const post of posts) {
    const name = post.user.displayName.trim().split(/\s+/)[0];
    if (post.userId === myId || !name) continue;
    if (new Date(post.createdAt).toDateString() === now.toDateString()) names.set(post.userId, name);
  }
  const people = [...names.values()];
  if (people.length === 0) return FALLBACK;
  if (people.length === 1) return `${people[0]} publicó hoy`;
  if (people.length === 2) return `${people[0]} y ${people[1]} publicaron hoy`;
  return `${people[0]}, ${people[1]} y ${people.length - 2} más publicaron hoy`;
}
