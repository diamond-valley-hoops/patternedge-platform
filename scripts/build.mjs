import {mkdirSync,copyFileSync,rmSync} from 'node:fs';
rmSync('dist',{recursive:true,force:true});mkdirSync('dist');
for(const f of ['index.html','landing.html','logo.png','icon.svg','manifest.json','sw.js','cloud.js','ai.js','readiness.js','deployment.js'])copyFileSync(f,'dist/'+f);
