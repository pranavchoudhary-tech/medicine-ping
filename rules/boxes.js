import { refuse } from '../errors.js';

// Reads the five boxes of the form. The browser checks them too, but only to help sooner.
export function readBoxes(body) {
  const form = {};
  for (const box of ['name', 'ingredient', 'maker', 'batch', 'expiry']) {
    const typed = body?.[box];
    form[box] = typeof typed === 'string' ? typed.replace(/\p{Cc}/gu, ' ').trim() : '';
    if (form[box].length > 200) refuse(400, 'Please write less here.', box);
  }
  if (!form.name) refuse(400, 'Please write the name of the medicine.', 'name');
  return form;
}
