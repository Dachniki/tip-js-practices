import { saveTasks, loadTasks } from '../src/task-storage.js';
const values = new Map();
const storage = { getItem:k=>values.has(k)?values.get(k):null, setItem:(k,v)=>values.set(k,v), removeItem:k=>values.delete(k) };
const initial = [
  {id:1,title:'Изучить функции',completed:true,priority:'medium'},
  {id:4,title:'Подготовить модель задач',completed:false,priority:'high'},
  {id:7,title:'Проверить методы массивов',completed:false,priority:'low'},
  {id:10,title:'Оформить README',completed:true,priority:'medium'},
  {id:20,title:'Изучить localStorage',completed:false,priority:'high'},
];
console.log('saveTasks:', saveTasks(storage,'tip-js-practice-04:demo',initial));
console.log('JSON:', storage.getItem('tip-js-practice-04:demo'));
console.log('loadTasks:', loadTasks(storage,'tip-js-practice-04:demo',[]));
