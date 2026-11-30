import { createApiServer } from '../api/server.mjs';
import { createApiClient } from '../src/api-client.js';
import { createTaskApi } from '../src/task-api.js';
const server=createApiServer();
await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
const port=server.address().port;
try {
 const api=createTaskApi(createApiClient({baseUrl:`http://127.0.0.1:${port}/api`}));
 await api.resetDemoData();
 const before=await api.getTasks({completed:false});
 console.log('До PATCH, фильтр completed=false:',before.tasks.map(t=>t.id));
 const updated=await api.setTaskCompleted(4,true);
 console.log('PATCH /api/tasks/4 -> completed:',updated.completed);
 const after=await api.getTasks({completed:false});
 console.log('Следующий GET /api/tasks?completed=false -> id:',after.tasks.map(t=>t.id));
 console.log('Задача 4 отсутствует:',!after.tasks.some(t=>t.id===4));
 if(updated.completed!==true || after.tasks.some(t=>t.id===4)) process.exitCode=1;
} finally { await new Promise(resolve=>server.close(resolve)); }
