import fs from 'node:fs'
import { createHash } from 'node:crypto'
const dir='frontend/public/cart-photos'
fs.mkdirSync(dir,{recursive:true})
const products=[]
let pages=1
for(let page=1;page<=pages;page++){
 const data=await (await fetch('https://orangered-dolphin-249645.hostingersite.com/api/products?limit=200&page='+page)).json()
 if (!data.success || !data.pages) throw Error("Catalog request failed")
 pages=data.pages
 products.push(...data.products)
}
const hosts=new Set(['res.cloudinary.com','d15i11igqd4zm.cloudfront.net','encrypted-tbn0.gstatic.com','5.imimg.com','rukminim2.flixcart.com','vyapar-catalog.vypcdn.in'])
const manifest='frontend/src/data/cartPhotos.json'
const previous=fs.existsSync(manifest)?JSON.parse(fs.readFileSync(manifest)): {}
const files={},failed=[]
async function worker(){
 while(products.length){
 const {slug,image}=products.pop()
 try{
 let data
 if (image?.startsWith("data:image/jpeg;base64,")) data=Buffer.from(image.split(",")[1],"base64")
 else {
 const url=new URL(image)
 if(url.protocol!=='https:'||!hosts.has(url.hostname))throw Error('unknown host '+url.hostname)
 const res=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(15000)})
 if(!res.ok)throw Error(res.status)
 data=Buffer.from(await res.arrayBuffer())
 }
 const ext=data[0]===255&&data[1]===216?'jpg':data.toString('ascii',1,4)==='PNG'?'png':data.toString('ascii',8,12)==='WEBP'?'webp':null
 if(!ext)throw Error('format')
 const file=createHash('sha256').update(data).digest('hex').slice(0,20)+'.'+ext
 fs.writeFileSync(dir+'/'+file,data)
 files[slug]=file
 }catch(e){if(previous[slug]) files[slug]=previous[slug]; failed.push([slug,e.message])}
 }
}
await Promise.all(Array.from({length:8},worker))
fs.writeFileSync('frontend/src/data/cartPhotos.json',JSON.stringify(Object.fromEntries(Object.entries(files).sort()),null,2))
console.log(Object.keys(files).length,failed.length,failed.slice(0,6))
