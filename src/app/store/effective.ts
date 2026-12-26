import type { Project } from '../pattern';

/** What the calculation gets: impossible options replaced and own measurements merged in. */
export function effective(st: Project): Project {
  const opt = { ...st.opt };
  if (st.g === 'kardigan' && opt.neck === 't') opt.neck = 'r';
  if (st.g !== 'saty' && opt.con === 'none') opt.con = 'set';
  return { ...st, opt, over: { ...st.over, ...(st.grp === 'v' ? st.own[st.vb] : {}) } };
}
