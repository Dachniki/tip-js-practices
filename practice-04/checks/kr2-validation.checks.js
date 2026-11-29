import { validateTaskDraft } from '../src/form-validation.js';
const tasks = [];
const valid = validateTaskDraft({ id: '20', title: ' Изучить localStorage ', priority: 'high' }, tasks);
const invalid = validateTaskDraft({ id: '20', title: ' ', priority: 'high' }, tasks);
console.log('Корректное название:', JSON.stringify(valid));
console.log('Название из пробелов:', JSON.stringify(invalid));
if (!valid.ok || valid.value.title !== 'Изучить localStorage' || invalid.ok || !invalid.errors.title) process.exitCode = 1;
