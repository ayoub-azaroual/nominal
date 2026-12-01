import type { NameEntry } from '../lib/types';

export interface SearchBoxOptions {
  input: HTMLInputElement;
  listbox: HTMLUListElement;
  /** Resolves to the suggestions for a query, or null when the answer is stale and must be ignored. */
  getSuggestions: (query: string) => Promise<NameEntry[] | null>;
  onPick: (entry: NameEntry) => void;
  /** Enter without a highlighted suggestion. */
  onSubmit: (query: string) => void;
}

/** ARIA 1.2 combobox with a listbox popup: arrows to move, Enter to pick, Escape to close. */
export function createSearchBox(opts: SearchBoxOptions): { close: () => void } {
  const { input, listbox } = opts;
  let items: NameEntry[] = [];
  let active = -1;
  /** Bumped on every close, so suggestions that arrive after the list was closed are dropped. */
  let generation = 0;

  const setActive = (index: number): void => {
    active = index;
    [...listbox.children].forEach((li, i) => li.setAttribute('aria-selected', String(i === index)));
    const current = listbox.children[index];
    if (current) input.setAttribute('aria-activedescendant', current.id);
    else input.removeAttribute('aria-activedescendant');
  };

  const close = (): void => {
    generation += 1;
    items = [];
    listbox.replaceChildren();
    listbox.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    setActive(-1);
  };

  const pick = (entry: NameEntry): void => {
    input.value = entry.name;
    close();
    opts.onPick(entry);
  };

  const open = (entries: NameEntry[]): void => {
    items = entries;
    listbox.replaceChildren(
      ...entries.map((entry, i) => {
        const li = document.createElement('li');
        li.id = `suggestion-${i}`;
        li.setAttribute('role', 'option');
        li.textContent = entry.name;
        li.addEventListener('pointerdown', (e) => e.preventDefault()); // keep focus in the input
        li.addEventListener('click', () => pick(entry));
        return li;
      }),
    );
    listbox.hidden = entries.length === 0;
    input.setAttribute('aria-expanded', String(entries.length > 0));
    setActive(-1);
  };

  input.addEventListener('input', async () => {
    const asked = generation;
    const result = await opts.getSuggestions(input.value);
    if (result !== null && asked === generation) open(result);
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' && items.length > 0) {
      e.preventDefault();
      setActive((active + 1) % items.length);
    } else if (e.key === 'ArrowUp' && items.length > 0) {
      e.preventDefault();
      setActive(active <= 0 ? items.length - 1 : active - 1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const chosen = items[active];
      if (chosen) pick(chosen);
      else if (input.value.trim() !== '') {
        close();
        opts.onSubmit(input.value);
      }
    } else if (e.key === 'Escape') {
      close();
    }
  });

  // Never close on blur: iOS Safari moves focus away on a tap even when pointerdown is prevented,
  // then clicks whatever is under the finger (WebKit bug 312692). Closing on blur removed the
  // tapped suggestion before its click. Close on an interaction outside the search box instead.
  const container = input.parentElement ?? input;
  const isOutside = (target: EventTarget | null): boolean => !(target instanceof Node && container.contains(target));
  document.addEventListener('pointerdown', (e) => {
    if (!listbox.hidden && isOutside(e.target)) close();
  });
  input.addEventListener('focusout', (e) => {
    // Keyboard navigation to another control (Tab). On a tap, relatedTarget is null: the pointerdown rule decides.
    if (e.relatedTarget !== null && isOutside(e.relatedTarget)) close();
  });
  return { close };
}
