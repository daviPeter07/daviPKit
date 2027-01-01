# Management components

What each piece does, whatever the framework. The versions for Next.js, Vue and Angular have to behave and look the same. A change starts here.

Common rules:

- Built on the component base of the framework. They add behavior, they do not redraw buttons or inputs.
- Colors only from the CSS variables of the theme, so that light, dark and brand themes work.
- Work with the keyboard and on a screen 360 px wide, with no horizontal scroll of the page.
- Text in Brazilian Portuguese, and every text that depends on the module comes from outside.
- They know nothing about a domain or about how the API is called.

## data-table

A list that lives in the URL: reloading, going back and sharing the link keep search, filters and page.

- Search waits 300 ms after the last key, and does not lose what is typed while results arrive.
- A filter applies as soon as it is chosen. "Limpar" appears only when there is something to clear.
- Changing the search or a filter goes back to page 1. Changing the page keeps both.
- Typing does not fill the browser history. Changing the page does.
- Invalid values in the URL fall back to the default instead of breaking the page.
- Columns marked as secondary disappear on narrow screens. Numbers align to the right.
- Shows the total and "página X de Y". A page beyond the last offers the way back to the last one.
- No result with a search or filter and an empty register are different messages.

## app-shell

- Side menu that can be collapsed on a wide screen. On a phone it opens over the page and closes when a link is chosen.
- Marks the current item, also inside its subpages (`aria-current="page"`).
- "Pular para o conteúdo" is the first stop of the keyboard.
- The user area is filled from outside and may arrive later than the page.

## record-form

Create and edit with one form.

- Validates with Zod before it sends. The same place shows the errors of the API, next to each field.
- After an error, the focus goes to the first invalid field, and nothing that was typed is lost.
- An error that belongs to no field appears above the buttons and is announced.
- While it saves, the button is disabled and a second Enter does nothing.
- Fixing a field removes its error.
- Leaving the page discards what was not saved. Coming back opens the form as new.

## confirm-delete

- The question names the record. The focus starts on "Cancelar".
- While it deletes, the dialog stays open and both buttons are disabled.
- If it fails, the dialog stays open with the reason.
- Esc and "Cancelar" close it, and the focus goes back to the button that opened it.

## states

- Loading: a skeleton with the shape of the list, announced once.
- Empty: title, explanation and, when the user can, the action that creates the first record.
- Error: what happened, without technical detail, and "Tentar de novo".
