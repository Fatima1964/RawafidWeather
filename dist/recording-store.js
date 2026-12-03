// Keep audio binary in IndexedDB. The journal lists small metadata records only.
let opening;
function database() {
  if (!opening) {
    opening = new Promise((resolve,reject)=>{
      const request = indexedDB.open('rawafid-weather-voices',1);
      request.onupgradeneeded = ()=>{
        request.result.createObjectStore('reports',{keyPath:'id'});
        request.result.createObjectStore('audio');
      };
      request.onsuccess = ()=>{
        const db=request.result;
        db.onversionchange=()=>{ db.close(); opening=undefined; };
        resolve(db);
      };
      request.onerror = ()=>reject(request.error);
    }).catch(error=>{ opening=undefined; throw error; });
  }
  return opening;
}
export async function saveRecording(metadata,blob) {
  const db=await database();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(['reports','audio'],'readwrite');
    tx.oncomplete=resolve;
    tx.onabort=()=>reject(tx.error||new Error('Recording save interrupted'));
    try {
      tx.objectStore('reports').put(metadata);
      tx.objectStore('audio').put(blob,metadata.id);
    } catch(error) {tx.abort();reject(error);}
  });
}
async function read(store,query) {
  const db=await database();
  return new Promise((resolve,reject)=>{
    const request=query(db.transaction(store).objectStore(store));
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  });
}
export const listRecordings=()=>read('reports',s=>s.getAll());
export const readRecording=id=>read('audio',s=>s.get(id));
