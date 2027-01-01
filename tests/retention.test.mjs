import test from 'node:test';
import assert from 'node:assert/strict';
import { ModelHistory } from '../js/model-history.js';
import { inspector } from '../js/tlm.js';

const KEY='learn-ai-model-v1';
const FILE='learn-ai-examples-v1';
const RETRY='learn-ai-checkpoint-retry-v1';
const opaque=n=>n.toString(16).padStart(32,'0');
const storage=initial=>{
  const values=new Map(Object.entries(initial??{}));
  return {values,getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,String(value)),removeItem:key=>values.delete(key)};
};
const cache=(entries=[])=>{
  const data=new Map(entries);
  let fail=false;
  return {data,set fail(value){fail=value;},async put(bytes){const key=opaque(data.size+1);data.set(key,{bytes,used:Date.now()});return key;},
    async get(key){return data.get(key)?.bytes;},async tidy(keep,discard=[]){
      if(fail) throw Error('Storage denied');
      for(const key of discard) if(!keep.has(key)) data.delete(key);
      const cutoff=Date.now()-7*24*60*60*1000;
      for(const [key,row] of data) if(row.used<cutoff&&!keep.has(key)) data.delete(key);
    }};
};

test('ordinary visits remove expired numeric rows and preserve recent shared rows',async()=>{
  const old=opaque(1), otherTab=opaque(2), disk=cache([
    [old,{bytes:new Uint8Array([1]),used:Date.now()-8*24*60*60*1000}],
    [otherTab,{bytes:new Uint8Array([2]),used:Date.now()-1000}]
  ]);
  const book=new ModelHistory(storage(),disk);
  await book.ready;
  assert.equal(disk.data.has(old),false);
  assert.equal(disk.data.has(otherTab),true);
});

test('corrupt history and an unreadable examples file can be reset without deleting another tab rows',async()=>{
  const owned=opaque(3), shared=opaque(4), tab=storage({
    [KEY]:JSON.stringify([{chunk:owned}]),
    [FILE]:'{broken'
  });
  const disk=cache([
    [owned,{bytes:new Uint8Array([3]),used:Date.now()}],
    [shared,{bytes:new Uint8Array([4]),used:Date.now()}]
  ]);
  const book=new ModelHistory(tab,disk);
  await book.ready;
  assert.equal(book.invalid,true);
  assert.equal(book.invalidFile,true);
  assert.match(inspector(book,{}, {href:'#home',label:'Back'}),/data-erase/);
  const result=await book.clear();
  assert.equal(result.ok,true);
  assert.equal(book.invalid,false);
  assert.equal(book.invalidFile,false);
  assert.equal(disk.data.has(owned),false);
  assert.equal(disk.data.has(shared),true);
});

test('a rejected deletion queues only the owned handle and the next visit retries it',async()=>{
  const owned=opaque(5), shared=opaque(6), tab=storage({[KEY]:JSON.stringify([{chunk:owned}])});
  const disk=cache([
    [owned,{bytes:new Uint8Array([5]),used:Date.now()}],
    [shared,{bytes:new Uint8Array([6]),used:Date.now()}]
  ]);
  const book=new ModelHistory(tab,disk);
  await book.ready;
  disk.fail=true;
  const result=await book.clear();
  assert.equal(result.ok,false);
  assert.equal(result.retrySaved,true);
  assert.deepEqual(JSON.parse(tab.getItem(RETRY)),[owned]);
  disk.fail=false;
  const returned=new ModelHistory(tab,disk);
  await returned.ready;
  assert.equal(disk.data.has(owned),false);
  assert.equal(disk.data.has(shared),true);
  assert.equal(tab.getItem(RETRY),null);
});

test('a session storage denial does not claim that reset fully succeeded',async()=>{
  const owned=opaque(8), tab=storage({[KEY]:JSON.stringify([{chunk:owned}])});
  const disk=cache([[owned,{bytes:new Uint8Array([8]),used:Date.now()}]]);
  const book=new ModelHistory(tab,disk);
  await book.ready;
  tab.removeItem=()=>{throw Error('Storage denied');};
  const result=await book.clear();
  assert.equal(book.rounds.length,0);
  assert.equal(result.ok,false);
  assert.equal(result.storageOK,false);
  assert.equal(result.deleted,true);
});

test('clear waits for a checkpoint write already in flight',async()=>{
  const key=opaque(7), tab=storage(), disk=cache();
  let finish;
  disk.put=()=>new Promise(resolve=>{finish=()=>{disk.data.set(key,{bytes:new Uint8Array([7]),used:Date.now()});resolve(key);};});
  const book=new ModelHistory(tab,disk);
  await book.ready;
  const writing=book.putCheckpoint(new Uint8Array([7]));
  const clearing=book.clear();
  finish();
  await writing;
  const result=await clearing;
  assert.equal(result.ok,true);
  assert.equal(disk.data.has(key),false);
});

test('a quota failure keeps the round replayable without a checkpoint',async()=>{
  const tab=storage(), disk=cache();
  disk.put=async()=>{throw Error('QuotaExceededError');};
  const book=new ModelHistory(tab,disk), ticket={};
  const round={slug:'model',name:'Model',after:book.model,recipe:{id:'test'}};
  book.ticket=ticket;
  await book.archive(round,ticket);
  assert.equal(book.handles.get(round).chunk,'replay');
  assert.equal(disk.data.size,0);
});
