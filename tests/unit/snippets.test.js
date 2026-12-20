import test from 'node:test';
import assert from 'node:assert/strict';
import { EditorState } from '@codemirror/state';
import { cpp } from '@codemirror/lang-cpp';
import { CompletionContext, snippet } from '@codemirror/autocomplete';
import { dedent, snippetTemplate } from '../../src/domain/snippets.js';
import { cppCompletions, snippetCompletions } from '../../src/ui/completions.js';

const expand = (code) => {
  let state = EditorState.create({ doc: '' });
  const view = {
    get state() {
      return state;
    },
    dispatch: (tr) => (state = tr.state),
  };
  snippet(snippetTemplate(code))(view, null, 0, 0);
  return state.doc.toString();
};
const labels = (source, doc, explicit = false) => {
  const state = EditorState.create({ doc, extensions: [cpp()] });
  return source(new CompletionContext(state, doc.length, explicit))?.options.map((o) => o.label);
};
test('only numbered stops are special; other braces survive literally', () => {
  for (const code of [
    'const s = `${value} #{x}`;',
    'regex r("\\\\{a\\\\}\\{b\\}");',
    'struct A {\n    int x{};\n};',
    '#define F(x) #x\n${name}',
  ])
    assert.equal(expand(code), code);
  assert.equal(
    expand('for (int ${1:i} = 0; ${1} < ${2:n}; ${1}++) {${0}}'),
    'for (int i = 0; i < n; i++) {}'
  );
});
test('dedent removes shared indentation and keeps relative indentation', () => {
  assert.equal(dedent('    if (x) {\n        y();\n\n    }'), 'if (x) {\n    y();\n\n}');
  assert.equal(dedent('a\n  b'), 'a\n  b');
});
test('C++ suggestions follow context', () => {
  const source = cppCompletions(() => []);
  assert.ok(labels(source, 'lower').includes('lower_bound'));
  assert.ok(labels(source, 'int answer = 0;\nan').includes('answer'));
  const members = labels(source, 'v.pu');
  assert.ok(members.includes('push_back') && !members.includes('public'));
  assert.ok(labels(source, 'p->fi').includes('first'));
  assert.ok(labels(source, 'v.').includes('size'));
  assert.ok(labels(source, 'std::so').includes('sort'));
  for (const quiet of ['// so', '"so', '/* so', 'n', '3.', '1e9', 'x = 2.so'])
    assert.equal(labels(source, quiet), undefined, quiet);
  assert.ok(!labels(source, 'ans').includes('transform'));
});
test('custom snippets are offered, and replace a built-in with the same name', () => {
  const mine = () => [{ id: '1', name: 'fori', code: 'mine' }];
  assert.deepEqual(labels(snippetCompletions(mine), 'fo'), ['fori']);
  assert.equal(labels(snippetCompletions(mine), 'v.fo'), undefined);
  assert.equal(labels(snippetCompletions(mine), '// fo'), undefined);
  assert.ok(
    labels(
      cppCompletions(() => []),
      'fo'
    ).includes('fori')
  );
  assert.ok(!labels(cppCompletions(mine), 'fo').includes('fori'));
});
