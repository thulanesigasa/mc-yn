import {cp,mkdir,rm} from 'node:fs/promises';
await rm('dist',{recursive:true,force:true});await mkdir('dist',{recursive:true});
for(const path of ['index.html','src','LICENSE','CONTACT.md'])await cp(path,'dist/'+path,{recursive:true});
for(const path of ['node_modules/three/build','node_modules/three/examples/jsm','node_modules/three/LICENSE','node_modules/@mediapipe/face_detection','node_modules/@fontsource/outfit/files/outfit-latin-700-normal.woff2','node_modules/@fontsource/outfit/LICENSE'])await cp(path,'dist/'+path,{recursive:true});
console.log('Static site ready in dist/');
