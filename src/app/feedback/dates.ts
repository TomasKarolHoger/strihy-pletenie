const time = new Intl.DateTimeFormat('sk', { hour: 'numeric', minute: '2-digit' });
const day = new Intl.DateTimeFormat('sk', { day: 'numeric', month: 'long' });
const dayAndYear = new Intl.DateTimeFormat('sk', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

/** The day in words, with the time while it is recent. */
export function whenSent(at: number, now = new Date()) {
  const date = new Date(at);
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (date.toDateString() === now.toDateString()) return 'Dnes ' + time.format(date);
  if (date.toDateString() === yesterday.toDateString()) return 'Včera ' + time.format(date);
  return (date.getFullYear() === now.getFullYear() ? day : dayAndYear).format(date);
}
