/* the tests read the script of the feedback sheet as plain text */
declare module '*.gs' {
  const text: string;
  export default text;
}
