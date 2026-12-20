import { openDialog, confirmDialog } from './dialog.js';
import { button } from './icons.js';
import { createEditor } from './editor.js';
import { LANGUAGES } from '../domain/languages.js';

export function openSnippets({
  snippets,
  language,
  selection = '',
  settings,
  onSave = () => {},
  onDelete = () => {},
  onInsert = () => {},
  document: doc = document,
}) {
  let items = [...snippets];
  let editing = null;
  const content = doc.createElement('div');
  const intro = doc.createElement('p');
  intro.className = 'lf-muted';
  intro.textContent = `Type a snippet's name in the ${LANGUAGES[language].label} editor and press Tab to insert its code.`;
  const list = doc.createElement('div');
  list.className = 'lf-template-list';
  const form = doc.createElement('form');
  form.className = 'lf-snippet-form';
  const heading = doc.createElement('h3');
  const name = doc.createElement('input');
  name.setAttribute('aria-label', 'Snippet name');
  name.placeholder = 'Name, such as dsu';
  name.required = true;
  name.maxLength = 40;
  name.autocomplete = 'off';
  name.spellcheck = false;
  const host = doc.createElement('div');
  host.className = 'lf-snippet-editor';
  const hint = doc.createElement('p');
  hint.className = 'lf-muted';
  hint.textContent =
    'Optional: ${1:name} marks a value to fill in (Tab jumps to the next one) and ${0} is where the cursor ends up.';
  const actions = doc.createElement('div');
  actions.className = 'lf-dialog-actions';
  const reset = button(doc, { label: 'Cancel edit', text: true });
  const save = button(doc, { label: 'Save snippet', text: true, variant: 'lf-submit' });
  save.type = 'submit';
  actions.append(reset, save);
  const message = doc.createElement('p');
  message.setAttribute('role', 'status');
  form.append(heading, name, host, hint, message, actions);
  content.append(intro, list, form);
  const editor = createEditor({
    parent: host,
    language,
    code: selection,
    settings,
    label: 'Snippet code',
  });
  const dialog = openDialog({
    title: 'Snippets',
    content,
    onClose: () => editor.dispose(),
    document: doc,
  });
  function edit(item, code = item?.code || '') {
    editing = item;
    heading.textContent = item ? `Edit ${item.name}` : 'New snippet';
    name.value = item?.name || '';
    editor.setDocument({ key: `snippet-${item?.id || Date.now()}`, language, code });
    reset.hidden = !item;
  }
  function render() {
    list.replaceChildren();
    if (!items.length) {
      const empty = doc.createElement('p');
      empty.textContent =
        'No snippets yet. Add one below, or select code in the editor before opening this.';
      list.append(empty);
    }
    for (const item of [...items].sort((a, b) => a.name.localeCompare(b.name))) {
      const row = doc.createElement('div');
      row.className = 'lf-template-row';
      const label = doc.createElement('span');
      const trigger = doc.createElement('code');
      trigger.textContent = item.name;
      const preview = doc.createElement('span');
      preview.className = 'lf-muted lf-snippet-line';
      preview.textContent = item.code.trim().split('\n')[0];
      label.className = 'lf-snippet-label';
      label.append(trigger, preview);
      const named = (text, action) => {
        const control = button(doc, { label: `${text} ${item.name}`, text: true });
        control.textContent = text;
        control.addEventListener('click', action);
        return control;
      };
      const remove = button(doc, { label: `Delete ${item.name}`, name: 'close' });
      remove.addEventListener('click', () =>
        confirmDialog({
          title: 'Delete snippet?',
          message: `Delete “${item.name}”? Code you already inserted is kept.`,
          confirmLabel: 'Delete snippet',
          onConfirm: async () => {
            await onDelete(item);
            items = items.filter((entry) => entry.id !== item.id);
            if (editing?.id === item.id) edit(null);
            render();
          },
        })
      );
      row.append(
        label,
        named('Insert', () => {
          dialog.close();
          onInsert(item);
        }),
        named('Edit', () => {
          message.textContent = '';
          edit(item);
          editor.focus();
        }),
        remove
      );
      list.append(row);
    }
  }
  reset.addEventListener('click', () => {
    message.textContent = '';
    edit(null);
    name.focus();
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    save.disabled = true;
    try {
      const entry = await onSave({
        ...(editing && { id: editing.id }),
        name: name.value.trim(),
        code: editor.getCode(),
      });
      items = [...items.filter((item) => item.id !== entry.id), entry];
      edit(null);
      render();
      message.textContent = `Saved. Type ${entry.name} and press Tab to insert it.`;
    } catch (error) {
      message.textContent = error.message;
    } finally {
      save.disabled = false;
    }
  });
  edit(null, selection);
  render();
  name.focus();
  return dialog;
}
