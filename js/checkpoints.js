// Weight arrays are too large for sessionStorage. Keep all words, drink
// names, choices and the list of checkpoints in the tab. Only numerical
// arrays go to IndexedDB. A fresh tab has no handles to older sessions.
const dbName='learn-ai-weights-1';
const table='weights';
const request = operation=>new Promise((resolve,reject)=>{
  operation.onsuccess=()=>resolve(operation.result);
  operation.onerror=()=>reject(operation.error);
});
async function open() {
  const opening=indexedDB.open(dbName,1);
  opening.onupgradeneeded=()=>{
    const store=opening.result.createObjectStore(table);
    store.createIndex('used','used');
  };
  return request(opening);
}
async function withStore(mode, use) {
  const db=await open();
  try {
    const tx=db.transaction(table,mode), store=tx.objectStore(table);
    const finished=new Promise((resolve,reject)=>{
      tx.oncomplete=resolve;
      tx.onabort=()=>reject(tx.error ?? Error('Interrupted save'));
    });
    const [result]=await Promise.all([use(store),finished]);
    return result;
  } finally { db.close(); }
}

export const checkpoints={
  put(bytes) {
    return withStore('readwrite',async store=>{
      const key=Array.from(crypto.getRandomValues(new Uint32Array(4)),x=>x.toString(16).padStart(8,'0')).join('');
      await request(store.add({bytes,used:Date.now()},key));
      return key;
    });
  },
  async get(key) {
    const record=await withStore('readonly',store=>request(store.get(key)));
    return record?.bytes;
  },
  // A browser can close a tab without telling the page. Drop old, unused
  // arrays on the next visit. A sleeping tab can replay its own recipes.
  tidy(keep,discard=[]) {
    return withStore('readwrite',store=>{
      for (const key of discard) store.delete(key);
      const old=IDBKeyRange.upperBound(Date.now()-7*24*60*60*1000);
      const scan=store.index('used').openKeyCursor(old);
      scan.onsuccess=()=>{
        const cursor=scan.result;
        if(!cursor) return;
        if(!keep.has(cursor.primaryKey)) store.delete(cursor.primaryKey);
        cursor.continue();
      };
    });
  }
};
