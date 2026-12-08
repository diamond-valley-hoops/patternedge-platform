(()=>{
const key='courtiq-v1', recovery='patternedge-recovery-v1';
const q=id=>document.getElementById(id);
function status(s){q('readinessStatus').textContent=s}
function checkpoint(){try{const raw=localStorage.getItem(key);if(!raw)throw Error('No saved records');localStorage.setItem(recovery,raw);status('Recovery checkpoint saved on this device. Export an external backup too.')}catch(e){status(e.message)}}
function restore(){try{const raw=localStorage.getItem(recovery);if(!raw)throw Error('No checkpoint');const d=JSON.parse(raw);if(d.version!==1||!Array.isArray(d.teams)||!Array.isArray(d.games)||!Array.isArray(d.patterns))throw Error('Invalid checkpoint');if(!confirm('Replace current records with checkpoint? Export current records first.'))return;db=d;save();status('Checkpoint restored. Video files are not included.')}catch(e){status(e.message)}}
q('checkpoint').onclick=checkpoint;q('recover').onclick=restore;
q('eraseDevice').onclick=async()=>{if(q('eraseConfirm').value!=='ERASE')return status('Type ERASE to confirm.');if(!confirm('Delete local coaching records, recovery checkpoint and local video files? This does not delete cloud records or accounts.'))return;try{await new Promise((resolve,reject)=>{const r=indexedDB.deleteDatabase('patternedge-film');r.onsuccess=resolve;r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Close other PatternEdge tabs and reload before retrying.'))});localStorage.removeItem(key);localStorage.removeItem(recovery);location.reload()}catch(e){status('Erase incomplete: '+e.message)}};
})();
