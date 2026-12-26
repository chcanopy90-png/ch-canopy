// Guna: node tools/build.js — semak fail dan tetapkan versi service worker.
const fs=require('fs'),path=require('path'),c=require('crypto');
const files=[];(function w(d){for(const f of fs.readdirSync(d)){if(/^(\.git|\.nojekyll|tools|README\.md)$/.test(f))continue;const p=path.join(d,f);fs.statSync(p).isDirectory()?w(p):files.push(p)}})('.');
const cat=fs.readFileSync('./catalog.json','utf8');
if(/"(d?cost\w*|tel)"/.test(cat))throw Error('data sulit dalam katalog');
const need=new Set();for(const p of JSON.parse(cat).products)[p.img,p.th,...Object.values(p.ci||{})].forEach(x=>need.add(x));
const miss=[...need].filter(x=>!fs.existsSync('./'+x));
const h=c.createHash('sha256');for(const f of files.sort())if(!/sw\.js$|(^|[\\/])img[\\/]/.test(f))h.update(fs.readFileSync(f));
const v=h.digest('hex').slice(0,10),g=c.createHash('sha256');for(const f of files)if(/(^|[\\/])img[\\/]/.test(f))g.update(f).update(fs.readFileSync(f));
fs.writeFileSync('./sw.js',fs.readFileSync('./sw.js','utf8').replace(/const V = '[^']*'/,`const V = '${v}'`).replace(/IMG = '[^']*'/,`IMG = 'img-${g.digest('hex').slice(0,8)}'`));
console.log({versi:v,gambar:need.size,hilang:miss.length});if(miss.length)process.exitCode=1;
