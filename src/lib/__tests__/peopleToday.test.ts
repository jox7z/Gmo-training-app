import { peopleTodayText } from '@/lib/peopleToday';

const now = new Date(2026, 11, 23, 18);
const post = (userId: string, displayName: string, hoursAgo: number) => ({
  userId,
  createdAt: new Date(now.getTime() - hoursAgo * 3_600_000).toISOString(),
  user: { displayName },
});

describe('peopleTodayText', () => {
  it('nombra a quien publicó hoy, una vez y sin contarte a ti', () => {
    const posts = [post('me', 'Yo', 1), post('a', 'Andrea Solís', 2), post('a', 'Andrea Solís', 3)];
    expect(peopleTodayText(posts, 'me', now)).toBe('Andrea publicó hoy');
    expect(peopleTodayText([...posts, post('b', 'Diego', 4)], 'me', now)).toBe(
      'Andrea y Diego publicaron hoy',
    );
    expect(
      peopleTodayText([...posts, post('b', 'Diego', 4), post('c', 'Lu', 5), post('d', 'Jo', 5)], 'me', now),
    ).toBe('Andrea, Diego y 2 más publicaron hoy');
  });

  it('no afirma nada si nadie publicó hoy', () => {
    expect(peopleTodayText([post('a', 'Andrea', 30)], 'me', now)).toBe(
      'Lo que entrena la gente que sigues',
    );
  });
});
