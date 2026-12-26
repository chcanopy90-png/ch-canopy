// Guna: node tools/extract.js <index.html asal> -> catalog.json + tools/assets.json
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
(async()=>{
 const src=path.resolve(process.argv[2]),b=await chromium.launch(),pg=await b.newPage();
 await pg.route('**/*',r=>r.request().url()==='http://shop.local/'?r.fulfill({contentType:'text/html; charset=utf-8',body:fs.readFileSync(src)}):r.abort());
 pg.on('pageerror',e=>console.log('pageerror',e.message.slice(0,150)));
 await pg.goto('http://shop.local/',{waitUntil:'domcontentloaded'});
 const o=await pg.evaluate(()=>{
  const now=Date.now();
  const promoOf=id=>{for(const l of [STATE.xm.it,...STATE.xp.map(z=>z.it||[])]){const x=l.find(a=>+a.p===+id);if(x)return x}return null};
  // Senarai putih: hanya medan ini keluar. Jangan tambah cost/dcost/cost0.
  const P=PRODUCTS.filter(p=>!HD[p.id]&&!HD[RB[p.id]]).map(p=>{
   const x=promoOf(p.id),base=p.xb!=null?p.xb:(p.fb!=null?p.fb:p.price);
   const o={id:p.id,n:p.name,d:p.desc||'',p:base,img:p.img,th:thumb(p.img),cat:catOf(p)};
   if(p.code)o.c=p.code;
   if(p.colors&&p.colors.length)o.col=p.colors;
   if(p.soldout&&p.soldout.length)o.so=p.soldout;
   if(p.cimg)o.ci=Object.fromEntries(Object.entries(p.cimg).filter(([k])=>(p.colors||[]).concat(p.soldout||[]).includes(k)));
   if(p.sold)o.sold=1;if(p.turun)o.tr=1;if(p.lelong)o.ll=1;if(p.combo)o.cb=1;
   if(isBrg(p))o.br=1;if(HID[p.id])o.hid=1;
   if(BULK[p.id]&&find(BULK[p.id]))o.bulk=BULK[p.id];
   if(x&&(x.pr>0||x.g))o.pm={...(x.pr>0?{p:x.pr}:{}),...(x.s?{s:x.s}:{}),...(x.e?{e:x.e}:{}),...(x.g?{g:x.g}:{})};
   return o});
  return {P,flash:PRODUCTS.filter(p=>p.flash).length,DTIER,wa:WA_NUMBER,cats:CATS.map(c=>c[0]).concat('Lain-lain'),ship:STATE.tx.ship,ptc:STATE.hp,logo:LOGO,all:PRODUCTS.length,HD:Object.keys(HD).length,
   gal:PRODUCTS.filter(p=>p.gal||p.imgs||p.dimg).length,keys:[...new Set(PRODUCTS.flatMap(p=>Object.keys(p)))]}});
 await b.close();
 const {P,logo,...rest}=o;console.log({...rest,ptc:Object.keys(rest.ptc).length});
 fs.writeFileSync('tools/logo.jpg',Buffer.from(logo.split(',')[1],'base64'));
 const cat={updated:new Date().toISOString().slice(0,10),wa:o.wa,ship:o.ship,cats:o.cats,tiers:o.DTIER,ptc:o.ptc,products:P};
 const s=new Set();P.forEach(p=>{s.add(p.img);s.add(p.th);Object.values(p.ci||{}).forEach(v=>s.add(v))});
 fs.writeFileSync('tools/assets.json',JSON.stringify([...s]));
 const map=u=>u&&u.replace(/^\/_blob\/(\w+)$/,'img/b/$1.jpg');
 P.forEach(p=>{p.img=map(p.img);p.th=map(p.th);for(const k in p.ci)p.ci[k]=map(p.ci[k])});
 const js=JSON.stringify(cat);if(/"(d?cost\w*|tel)"/.test(js))throw Error('data sulit dalam katalog');
 fs.writeFileSync('./catalog.json',js);
 console.log('produk',P.length,'aset',s.size,'blob',[...s].filter(x=>x.startsWith('/_blob')).length,'bait',js.length);
 console.log(P.filter(p=>p.p==null).length,'tanpa harga',P.filter(p=>p.pm).length,'promo',P.filter(p=>/kos\b|modal|untung/i.test(p.d)).map(p=>p.d));
 console.log([...new Set([...s].filter(x=>!/^(\/_blob\/|img\/)/.test(x)).map(x=>x.slice(0,60)))]);
})();
