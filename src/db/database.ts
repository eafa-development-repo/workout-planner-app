import type { SQLiteDatabase } from 'expo-sqlite';
import { del, get, post, put } from '../api/client';

const routes: Record<string,string> = { exercises:'exercise', foods:'food', meals:'meal', meal_foods:'meal-food', users:'user', weight_history:'weight-history', workouts:'workout', workout_exercises:'workout-exercise' };
const snake=(k:string)=>k.replace(/[A-Z]/g,c=>'_'+c.toLowerCase());
const map=(x:any)=>Object.fromEntries(Object.entries(x??{}).map(([k,v])=>[snake(k),v]));
const route=(sql:string)=>{const table=/\bFROM\s+workouts\s+w\b/i.test(sql)?'workouts':sql.match(/(?:FROM|INTO|UPDATE|DELETE FROM)\s+([a-z_]+)/i)?.[1]?.toLowerCase();if(!table||!routes[table])throw new Error('Unsupported remote query: '+sql);return {table,path:'api/v1/'+routes[table]};};
async function allFor(table:string,path:string,sql:string){
  const data:any[]=((await get<any[]>(path))??[]).map(map);
  if(table==='workouts'&&sql.includes('exercise_count')){const children=((await get<any[]>('api/v1/workout-exercise'))??[]);for(const x of data)x.exercise_count=children.filter(y=>y.workoutId===x.id).length;}
  if(table==='workout_exercises'&&sql.includes('JOIN exercises')){const exercises=((await get<any[]>('api/v1/exercise'))??[]);for(const x of data){const e=exercises.find(y=>y.id===x.exercise_id);x.exercise_name=e?.name??'';x.muscle_group=e?.muscleGroup??'';x.photo_uri=e?.photoUri??null;}}
  if(table==='meals'&&sql.includes('SUM(f.protein')){const foods=(await get<any[]>('api/v1/food'))??[];const links=(await get<any[]>('api/v1/meal-food'))??[];for(const m of data){const rows=links.filter(x=>x.mealId===m.id);m.protein=0;m.carbs=0;m.fat=0;m.calories=0;for(const link of rows){const f=foods.find(x=>x.id===link.foodId);if(!f)continue;const factor=link.quantity/(f.measureQuantity||1);m.protein+=f.protein*factor;m.carbs+=f.carbs*factor;m.fat+=f.fat*factor;m.calories+=f.calories*factor;}}}
  if(table==='meal_foods'&&sql.includes('JOIN foods')){const foods=(await get<any[]>('api/v1/food'))??[];for(const link of data){const f=foods.find(x=>x.id===link.food_id);link.food_name=f?.name??'';link.measurement_type=f?.measurementType??'';link.measure_quantity=f?.measureQuantity??0;link.photo_uri=f?.photoUri??null;for(const key of ['protein','carbs','fat','calories'])link[key]=f?.[key]??0;link.factor=link.quantity/(link.measure_quantity||1);}}
  if(/ORDER BY name/i.test(sql))data.sort((a,b)=>String(a.name).localeCompare(String(b.name)));
  if(/ORDER BY recorded_at DESC/i.test(sql))data.sort((a,b)=>String(b.recorded_at).localeCompare(String(a.recorded_at))||b.id-a.id);
  return data;
}
const params=(args:any[])=>args.length===1&&Array.isArray(args[0])?args[0]:args;
async function mutate(sql:string,...raw:any[]){
 const ps=params(raw);const {table,path}=route(sql);const verb=sql.trim().split(/\s+/)[0].toUpperCase();
 if(verb==='DELETE'){const where=sql.match(/WHERE\s+([a-z_]+)\s*=\s*\?/i)?.[1];const val=ps[0];if(where&&where!=='id'){const key=where.replace(/_([a-z])/g,(_,c)=>c.toUpperCase());const matches=((await get<any[]>(path))??[]).filter(x=>x[key]===val);for(const x of matches)await del(path+'/'+x.id);return {changes:matches.length};}const id=Number(ps[ps.length-1]);await del(path+'/'+id);return {changes:1,lastInsertRowId:id};}
 if(verb==='INSERT'){const cols=sql.match(/\(([^)]+)\)\s*VALUES/i)?.[1].split(',').map(x=>x.trim())??[];const body=Object.fromEntries(cols.map((c,i)=>[c.replace(/_([a-z])/g,(_,x)=>x.toUpperCase()),ps[i]]));const made=await post<any>(path,body);return {changes:1,lastInsertRowId:made?.id??0,row:made};}
 if(verb==='UPDATE'){const id=Number(ps[ps.length-1]);const current=((await get<any[]>(path))??[]).find(x=>x.id===id);if(!current)return {changes:0};const body:any={...current};const cols=sql.match(/SET\s+(.+?)\s+WHERE/i)?.[1].split(',').map(x=>x.trim().split(/\s*=/)[0])??[];cols.forEach((c,i)=>body[c.replace(/_([a-z])/g,(_,x)=>x.toUpperCase())]=ps[i]);const updated=await put<any>(path+'/'+id,{...body,id});return {changes:1,lastInsertRowId:id,row:updated};}
 throw new Error('Unsupported remote mutation: '+sql);
}
const adapter:any={
 async getAllAsync<T>(sql:string,...raw:any[]):Promise<T[]>{const ps=params(raw);const {table,path}=route(sql);let data=await allFor(table,path,sql);const test=sql.match(/(?:\\b|\\.)(id|user_id|workout_id|exercise_id|meal_id|food_id|category_id)\\s*=\\s*\\?/i);if(test){const key=test[1].replace(/_([a-z])/g,(_,c)=>c.toUpperCase());data=data.filter(x=>x[key]===Number(ps[0]));}if(/LIMIT\s+1/i.test(sql))data=data.slice(0,1);return data as T[];},
 async getFirstAsync<T>(sql:string,...raw:any[]):Promise<T|null>{const ps=params(raw);if(/COUNT\(\*\)/i.test(sql)){const {table,path}=route(sql);const data:any[]=await allFor(table,path,sql);const field=sql.match(/WHERE\s+([a-z_]+)\s*=\s*\?/i)?.[1];const key=field?.replace(/_([a-z])/g,(_,c)=>c.toUpperCase())??'';const filtered=field?data.filter(x=>x[key]===Number(ps[0])):data;const alias=sql.match(/AS\s+([a-z_]+)/i)?.[1]??'count';return {[alias]:filtered.length} as T;}return ((await adapter.getAllAsync(sql,...raw))[0]??null) as T|null;},
 runAsync:mutate,
 async withExclusiveTransactionAsync<T>(callback:(txn:any)=>Promise<T>):Promise<T>{return callback(adapter);},
 async withTransactionAsync<T>(callback:()=>Promise<T>):Promise<T>{return callback();},
 async execAsync(_sql:string):Promise<void>{}
};
export async function getDatabase():Promise<SQLiteDatabase>{return adapter as SQLiteDatabase;}
export async function withTransaction<T>(task:(txn:SQLiteDatabase)=>Promise<T>):Promise<T>{return task(adapter as SQLiteDatabase);}
export async function findIntegrityIssues():Promise<string[]>{return [];}


