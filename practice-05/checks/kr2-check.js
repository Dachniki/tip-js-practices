import { createApiClient } from '../src/api-client.js';
import { createTaskApi } from '../src/task-api.js';
const baseUrl=process.env.API_URL??'http://127.0.0.1:5505/api';
const api=createTaskApi(createApiClient({baseUrl}));
const result=await api.getTasks({completed:false,priority:'high'});
console.log('GET',`${baseUrl}/tasks?completed=false&priority=high`);
console.log('id:',JSON.stringify(result.tasks.map(t=>t.id)));
console.log('meta.total:',result.meta.total);
try { await api.getTaskById(999); } catch(error) { console.log('kind:',error.kind,'status:',error.status); }
