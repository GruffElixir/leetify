import {
  acceptCompletion,
  closeCompletion,
  insertBracket,
  insertCompletionText,
  pickedCompletion,
  selectedCompletion,
  snippet,
} from '@codemirror/autocomplete';
import { syntaxTree } from '@codemirror/language';
import { snippetTemplate } from '../domain/snippets.js';
import {
  CPP_CONSTANTS,
  CPP_FUNCTIONS,
  CPP_KEYWORDS,
  CPP_MEMBERS,
  CPP_SNIPPETS,
  CPP_TYPES,
} from './cpp-library.js';

const WORD = /\w+/;
const SCAN = 100000;
const inText = (state, pos) => {
  const { name } = syntaxTree(state).resolveInner(pos, -1);
  return /Comment|String|CharLiteral/.test(name) && !/Interpolation/.test(name);
};
// Callables insert tracked brackets, so typing the closing one steps over it as usual.
function applyCall(takesArguments) {
  return (view, completion, from, to) => {
    const followed = view.state.sliceDoc(to, to + 1) === '(';
    view.dispatch({
      ...insertCompletionText(view.state, completion.label, from, to),
      annotations: pickedCompletion.of(completion),
    });
    if (followed) return;
    const brackets = insertBracket(view.state, '(');
    if (!brackets) return;
    view.dispatch(brackets);
    if (!takesArguments) {
      const closing = insertBracket(view.state, ')');
      if (closing) view.dispatch(closing);
    }
  };
}
function option(name, type, extra = {}) {
  const call = /\(\)?$/.exec(name)?.[0];
  return {
    label: call ? name.slice(0, -call.length) : name,
    type: call && type !== 'method' ? 'function' : type,
    ...(call && { apply: applyCall(call === '(') }),
    ...extra,
  };
}
const snippetOption = ({ name, code, detail = 'snippet' }, boost) => ({
  label: name,
  type: 'text',
  detail,
  boost,
  info: () => {
    const preview = document.createElement('pre');
    preview.className = 'lf-snippet-preview';
    preview.textContent = code.replace(/\$\{\d+(?::([^{}\n]*))?\}/g, '$1').slice(0, 600);
    return preview;
  },
  apply: snippet(snippetTemplate(code)),
  isSnippet: true,
});
const members = CPP_MEMBERS.map((name, index) =>
  option(name, 'method', { boost: Math.max(0, 70 - index) })
);
const memberNames = new Set(members.map((item) => item.label));
const library = [
  ...CPP_KEYWORDS.map((name) => option(name, 'keyword')),
  ...CPP_TYPES.map((name) => option(name, 'type', { boost: 5 })),
  ...CPP_CONSTANTS.map((name) => option(name, 'constant', { boost: 5 })),
  ...CPP_FUNCTIONS.map((name) => option(name, 'function')),
];
const libraryNames = new Set(library.map((item) => item.label));
const builtins = CPP_SNIPPETS.map((item) => snippetOption(item, 20));
function localNames(state, from, to) {
  const start = Math.max(0, from - SCAN);
  const text =
    state.sliceDoc(start, from) + ' ' + state.sliceDoc(to, Math.min(state.doc.length, to + SCAN));
  const code = text.replace(/\/\/.*|\/\*[^]*?\*\/|"(?:\\.|[^"\\\n])*"/g, ' ');
  return new Set(code.match(/\b[A-Za-z_]\w+/g));
}
// The editor's fuzzy filter also matches mid-word; keep only names where some word starts alike.
const startsLike = (word) => {
  const pattern = new RegExp(`(?:^|_)${word[0]}`, 'i');
  return (item) => pattern.test(item.label);
};
export function cppCompletions(getSnippets) {
  return (context) => {
    const { state, pos } = context;
    if (inText(state, pos)) return null;
    const match = context.matchBefore(WORD);
    const word = match?.text || '';
    const from = match?.from ?? pos;
    if (/^\d/.test(word)) return null;
    const before = state.sliceDoc(Math.max(0, from - 40), from);
    if (/(?:^|\W)\d\w*\.$/.test(before)) return null;
    const isMember = /(?:->|(?:^|[^.\d])\.|[A-Za-z_]\w*\.)$/.test(before);
    if (!isMember && word.length < 2 && !context.explicit) return null;
    const locals = (known) =>
      [...localNames(state, from, pos)]
        .filter((name) => !known.has(name))
        .map((label) => ({ label, type: 'variable', boost: 10 }));
    let options;
    if (isMember) options = [...members, ...(word ? locals(memberNames) : [])];
    else {
      const custom = new Set(getSnippets().map((item) => item.name));
      options = [
        ...locals(libraryNames),
        ...library,
        ...(before.endsWith('::') ? [] : builtins.filter((item) => !custom.has(item.label))),
      ];
    }
    return { from, options: word ? options.filter(startsLike(word)) : options };
  };
}
export function snippetCompletions(getSnippets) {
  return (context) => {
    const match = context.matchBefore(WORD);
    if (!match && !context.explicit) return null;
    const from = match?.from ?? context.pos;
    const snippets = getSnippets();
    if (
      !snippets.length ||
      inText(context.state, context.pos) ||
      /(?:\.|->|::)$/.test(context.state.sliceDoc(Math.max(0, from - 2), from))
    )
      return null;
    return { from, options: snippets.map((item) => snippetOption(item, 99)) };
  };
}
export function insertSnippet(view, code, { from, to } = view.state.selection.main) {
  snippet(snippetTemplate(code))(view, { label: 'snippet' }, from, to);
}
/** Tab takes the highlighted suggestion, or expands a snippet name typed before the list opened. */
export function tabCompletion(getSnippets, language) {
  return (view) => {
    if (acceptCompletion(view)) return true;
    const { main, ranges } = view.state.selection;
    if (!main.empty || ranges.length > 1 || inText(view.state, main.head)) return false;
    const line = view.state.doc.lineAt(main.head);
    const before = line.text.slice(0, main.head - line.from);
    const word = /(?:^|[^\w.>:]|[^-]>|[^:]:)([A-Za-z_]\w*)$/.exec(before)?.[1];
    if (!word || /^\w/.test(line.text.slice(main.head - line.from))) return false;
    const found =
      getSnippets().find((item) => item.name === word) ||
      (language === 'cpp' && CPP_SNIPPETS.find((item) => item.name === word));
    if (!found) return false;
    closeCompletion(view);
    insertSnippet(view, found.code, { from: main.head - word.length, to: main.head });
    return true;
  };
}
/** Enter after a fully typed word starts a new line instead of "completing" it to itself. */
export function enterCompletion(view) {
  const selected = selectedCompletion(view.state);
  const { head } = view.state.selection.main;
  if (
    selected &&
    !selected.isSnippet &&
    view.state.sliceDoc(Math.max(0, head - selected.label.length - 1), head).match(/\w*$/)[0] ===
      selected.label
  )
    closeCompletion(view);
  return false;
}
