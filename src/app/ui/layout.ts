/** True on a narrow screen, where the parts of a project are separate screens. */
export const isPhone = () => !!globalThis.matchMedia?.('(max-width:780px)').matches;
