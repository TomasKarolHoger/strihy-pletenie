/* the tests read the old page as plain text */
declare module '*.html' {
  const text: string;
  export default text;
}
