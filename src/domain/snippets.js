export const SNIPPET_NAME = /^[A-Za-z_]\w{0,39}$/;
/** Remove the indentation shared by every non-blank line, so saved code re-indents cleanly. */
export function dedent(text) {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  const indents = lines.filter((line) => line.trim()).map((line) => /^[ \t]*/.exec(line)[0]);
  if (!indents.length) return text;
  const shared = indents.reduce((common, indent) => {
    let length = 0;
    while (length < common.length && common[length] === indent[length]) length++;
    return common.slice(0, length);
  });
  return lines.map((line) => (line.trim() ? line.slice(shared.length) : '')).join('\n');
}
/**
 * Convert saved code to CodeMirror's snippet syntax. Only numbered stops (`${1}`, `${1:name}`,
 * `${0}`) are special; every other brace sequence, such as a JavaScript `${value}`, stays literal.
 */
export function snippetTemplate(code) {
  const stop = /\$\{(\d+)(?::([^{}\n]*))?\}/g;
  const names = new Map();
  for (const [, number, name] of code.matchAll(stop))
    if (name && !names.has(number)) names.set(number, name);
  return code.replace(
    /\$\{(\d+)(?::([^{}\n]*))?\}|([#$\\])(?=[{}])/g,
    (match, number, name, literal) => {
      if (literal) return `${literal}\\`;
      const label = name || names.get(number);
      return label ? `\${${number}:${label}}` : `\${${number}}`;
    }
  );
}
