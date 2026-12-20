import { test, expect } from '@playwright/test';
import { components, extension, replaceCode, saved } from './helpers.js';
const code = (page) => page.evaluate(() => testApp.editor.getCode());
const popup = (page) => page.locator('.cm-tooltip-autocomplete');

test('VS Code line shortcuts copy, move, delete and select lines', async ({ page }) => {
  await components(page);
  await replaceCode(page, 'one\ntwo\nthree');
  await page.keyboard.press('Control+Home');
  await page.keyboard.press('Control+ArrowDown');
  expect(await code(page)).toBe('one\none\ntwo\nthree');
  await page.keyboard.insertText('X');
  expect(await code(page)).toBe('one\nXone\ntwo\nthree');
  await page.keyboard.press('Alt+ArrowDown');
  expect(await code(page)).toBe('one\ntwo\nXone\nthree');
  await page.keyboard.press('Alt+ArrowUp');
  await page.keyboard.press('Control+ArrowUp');
  expect(await code(page)).toBe('one\nXone\nXone\ntwo\nthree');
  await page.keyboard.press('Control+Shift+K');
  expect(await code(page)).toBe('one\nXone\ntwo\nthree');
  await page.keyboard.press('Control+L');
  await page.keyboard.press('Delete');
  expect(await code(page)).toBe('one\ntwo\nthree');
});
test('C++ suggestions insert calls and never swallow Enter after a finished word', async ({
  page,
}) => {
  await components(page);
  await replaceCode(page, 'vector<int> v;\n');
  await page.keyboard.type('v.push_b');
  await expect(popup(page)).toContainText('push_back');
  await page.waitForTimeout(150);
  await page.screenshot({ path: `test-results/completion-${test.info().project.name}.png` });
  await page.keyboard.press('Tab');
  await page.keyboard.type('1);');
  expect(await code(page)).toBe('vector<int> v;\nv.push_back(1);');
  await page.keyboard.press('Enter');
  await page.keyboard.type('v.pop_b');
  await expect(popup(page)).toContainText('pop_back');
  await page.waitForTimeout(150);
  await page.keyboard.press('Enter');
  await page.keyboard.type(';');
  expect(await code(page)).toContain('\nv.pop_back();');
  await page.keyboard.press('Enter');
  await page.keyboard.type('else');
  await expect(popup(page)).toBeVisible();
  await page.waitForTimeout(150);
  await page.keyboard.press('Enter');
  expect((await code(page)).endsWith('else\n')).toBe(true);
});
test('Tab expands a custom snippet with stops, even before suggestions open', async ({ page }) => {
  await components(page);
  await page.evaluate(() => {
    window.testSnippets = [
      { id: '1', name: 'rd', code: 'int ${1:n};\ncin >> ${1};\n${0}' },
      { id: '2', name: 'dsu', code: 'struct DSU {\n    int x{};\n};' },
    ];
  });
  await replaceCode(page, '    ');
  await page.keyboard.type('rd');
  await page.keyboard.press('Tab');
  expect(await code(page)).toBe('    int n;\n    cin >> n;\n    ');
  await page.keyboard.type('m');
  await page.keyboard.press('Escape');
  expect(await code(page)).toBe('    int m;\n    cin >> m;\n    ');
  await clear(page);
  await page.keyboard.type('ds');
  await expect(popup(page)).toContainText('dsu');
  await page.waitForTimeout(150);
  await page.keyboard.press('Enter');
  expect(await code(page)).toBe('struct DSU {\n    int x{};\n};');
  await replaceCode(page, '// dsu');
  await page.keyboard.press('Tab');
  expect(await code(page)).not.toContain('struct');
  await replaceCode(page, 'abc');
  await page.keyboard.press('Home');
  await page.keyboard.press('Tab');
  expect(await code(page)).toBe('    abc');
});
test('selected code becomes a saved snippet that can be used, edited and deleted', async ({
  page,
}) => {
  await extension(page);
  await replaceCode(page, '    if (x) {\n        y();\n    }');
  await page.keyboard.press('ControlOrMeta+A');
  await page.getByRole('button', { name: 'Snippets', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Snippets' });
  await expect(dialog.locator('.cm-content')).toContainText('if (x) {');
  await dialog.getByRole('textbox', { name: 'Snippet name' }).fill('chk');
  await dialog.getByRole('button', { name: 'Save snippet' }).click();
  await expect(dialog).toContainText('Saved. Type chk and press Tab');
  await page.screenshot({ path: `test-results/snippets-${test.info().project.name}.png` });
  await dialog.getByRole('textbox', { name: 'Snippet name' }).fill('chk');
  await dialog.locator('.cm-content').click();
  await page.keyboard.type('so');
  await expect(popup(page)).toBeVisible();
  await page.waitForTimeout(150);
  await page.keyboard.press('Escape');
  await expect(popup(page)).toHaveCount(0);
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Save snippet' }).click();
  await expect(dialog).toContainText('already have a snippet named');
  await page.getByRole('button', { name: 'Close dialog' }).click();
  await clear(page);
  await page.keyboard.type('chk');
  await page.keyboard.press('Tab');
  await saved(page, 'if (x) {\n    y();\n}');
  await page.getByRole('button', { name: 'Snippets', exact: true }).click();
  await dialog.getByRole('button', { name: 'Edit chk' }).click();
  await replaceCodeIn(dialog, page, 'edited();');
  await dialog.getByRole('button', { name: 'Save snippet' }).click();
  await expect(dialog).toContainText('Saved.');
  await dialog.getByRole('button', { name: 'Insert chk' }).click();
  await expect(page.locator('.lf-editor .cm-content')).toContainText('edited();');
  await page.getByRole('button', { name: 'Snippets', exact: true }).click();
  await dialog.getByRole('button', { name: 'Delete chk' }).click();
  await page.getByRole('button', { name: 'Delete snippet', exact: true }).click();
  await expect(dialog).toContainText('No snippets yet');
  const state = await page.evaluate(() => __leetifyTest.snapshot());
  expect(state.snippets.cpp).toEqual([]);
});
async function replaceCodeIn(scope, page, text) {
  await scope.locator('.cm-content').click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.insertText(text);
}
async function clear(page) {
  await page.locator('.lf-editor .cm-content').click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.press('Delete');
}
