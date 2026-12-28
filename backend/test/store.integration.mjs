import mysql from 'mysql2/promise'
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
const key=()=>randomBytes(24).toString('hex')
const name='qa_'+key().slice(0,10)
// Run from project root with a disposable local MySQL server and a user allowed to create test databases.
// Set QA_MYSQL_PORT, QA_MYSQL_USER, QA_MYSQL_PASSWORD and optionally DB_SERVER_PUBLIC_KEY_PATH.
assert.ok(process.env.QA_MYSQL_PORT && process.env.QA_MYSQL_USER)
const port=Number(process.env.QA_MYSQL_PORT)
const root=await mysql.createConnection({host:'127.0.0.1',port,user:process.env.QA_MYSQL_USER,password:process.env.QA_MYSQL_PASSWORD,
 ...(process.env.DB_SERVER_PUBLIC_KEY_PATH?{serverPublicKey:(await import('node:fs')).readFileSync(process.env.DB_SERVER_PUBLIC_KEY_PATH,'utf8')}:{})})
await root.query('CREATE DATABASE '+name)
try {
Object.assign(process.env,{NODE_ENV:'production',DB_HOST:'127.0.0.1',DB_PORT:String(port),DB_USER:process.env.QA_MYSQL_USER,DB_PASSWORD:process.env.QA_MYSQL_PASSWORD,DB_NAME:name,JWT_ACCESS_SECRET:key(),JWT_REFRESH_SECRET:key(),OTP_AUTH_ENABLED:'false',EMAIL_ENABLED:'false'})
// Keep migration inputs isolated from workspace uploads.
const fs = await import('node:fs')
const dir = fs.mkdtempSync((await import('node:path')).join((await import('node:os')).tmpdir(),'store-qa-'))
const cwd=process.cwd()
process.chdir(dir)
const {default:connect,query,closeDB}=await import('../src/config/db.js')
const {default:app}=await import('../src/app.js')
const {default:AdminUser}=await import('../src/models/AdminUser.js')
await connect()
await query("INSERT INTO products(id,name,sku,price,stock,category) VALUES ('qa','Test Cable','QA',100,50,'Cables')")
await query("REPLACE INTO admin_state(id,state) VALUES (1,?)",[JSON.stringify({storeSettings:{cashbackPerDeliveredOrder:10,gstRate:18}})])
const server=app.listen(0,'127.0.0.1')
await new Promise(r=>server.once('listening',r))
const base='http://127.0.0.1:'+server.address().port
let token=''
async function api(path,data,method=data?'POST':'GET'){
 const r=await fetch(base+'/api/'+path,{method,headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(data)})
 const json=await r.json()
 if(!r.ok)throw Error(path+' '+JSON.stringify(json))
 return json
}
try{
await api('health')
const user={name:'Test Customer',phone:'9000000000',email:'test@example.com',password:key(),role:'customer',address:'QA Street',state:'Delhi',city:'Delhi',area:'Delhi',pincode:'110001'}
const {default:nodemailer}=await import('nodemailer')
const originalFetch=globalThis.fetch
const originalTransport=nodemailer.createTransport
let otp,emailOtp
try {
 Object.assign(process.env,{WHATSAPP_OTP_ENABLED:'true',WHATSAPP_OTP_PROVIDER:'aisensy',AISENSY_API_KEY:'test',AISENSY_OTP_CAMPAIGN:'test',EMAIL_ENABLED:'true',SMTP_HOST:'smtp.gmail.com',SMTP_USER:'test',SMTP_PASS:'test'})
 globalThis.fetch=(url,opts)=>{
   if(String(url).startsWith(base+'/'))return originalFetch(url,opts)
   assert.equal(url,'https://backend.aisensy.com/campaign/t1/api/v2')
   otp=JSON.parse(opts.body).templateParams[0]
   return Response.json({success:true,submitted_message_id:'qa'})
 }
 nodemailer.createTransport=()=>({sendMail:async mail=>{
   emailOtp=mail.text.match(/\d{6}/)[0]
   return {accepted:[mail.to],messageId:'qa'}
 }})
 const {challengeId,accessToken}=await api('auth/register',user)
 assert.ok(challengeId && !accessToken)
 assert.notEqual(otp,emailOtp)
 const verify='auth/verify-registration-otp'
 await assert.rejects(api(verify,{challengeId,otp}))
 await assert.rejects(api(verify,{challengeId,otp,emailOtp:otp}))
 assert.ok((await api(verify,{challengeId,otp,emailOtp})).accessToken)
} finally {
 globalThis.fetch=originalFetch
 nodemailer.createTransport=originalTransport
 process.env.EMAIL_ENABLED='false'
}
token=(await api('auth/login',{email:user.email,password:user.password})).accessToken
assert.ok(token)
await api('auth/me')
const cart={customerName:user.name,customerEmail:user.email,customerPhone:user.phone,shippingAddress:'QA Street',shippingArea:'Delhi',shippingState:'Delhi',shippingPincode:'110001',items:[{productSlug:'qa',qty:2}],totalAmount:200,paymentMethod:'COD'}
const wallet=async()=> (await api('wallet')).wallet.balance
assert.equal(await wallet(),0)
const first=(await api('orders',cart)).order
assert.equal(first.payableAmount,200)
assert.equal(await wallet(),0)
await query("UPDATE orders SET status='Delivered' WHERE orderId=?",[first.orderId])
assert.equal(await wallet(),10)
assert.equal(await wallet(),10)
const second=(await api('orders',{...cart,useWallet:true})).order
assert.equal(second.walletUsed,10);assert.equal(second.payableAmount,190)
assert.equal(await wallet(),0)
assert.equal((await api('orders/my-orders')).orders.length,2)
process.env.ADMIN_OTP_AUTH_ENABLED='false'
const staff={name:'QA Admin',email:'admin@example.com',password:key(),role:'admin'}
await AdminUser.create(staff)
token=(await api('auth/admin-login',{email:staff.email,password:staff.password})).accessToken
assert.ok(token)
const customers=(await api('auth/users')).users
assert.equal(customers.filter(c=>c.email===user.email).length,1)
const customer=customers.find(c=>c.email===user.email)
assert.equal(customer.orderCount,2)
assert.equal(customer.totalSpent,200)
const orders=(await api('orders')).orders.filter(o=>o.customerEmail===user.email)
assert.deepEqual(orders.map(o=>o.orderId).sort(),[first.orderId,second.orderId].sort())
const save=state=>api('admin/state',{state},'PUT')
await Promise.all([
  save({storeSettings:{announcementText:'Store QA',codEnabled:false,showOutOfStock:false}}),
  save({brands:[{name:'QA Brand',status:'Active'},{name:'Hidden',status:'Inactive'}]}),
  save({categories:[{id:'qa-cat',name:'Cables',status:'Active'}]})
])
const {content}=await api('store/content')
assert.equal(content.settings.announcementText,'Store QA')
assert.equal(content.settings.gstRate,18)
assert.equal(content.settings.codEnabled,false)
assert.deepEqual(content.brands.map(b=>b.name),['QA Brand'])
assert.equal(content.categories[0].name,'Cables')
assert.equal((await query("SELECT name FROM categories WHERE id='qa-cat'"))[0][0].name,'Cables')
await query("INSERT INTO products(id,name,sku,stock,isActive) VALUES ('empty','Sold out','QA2',0,1),('hidden','Hidden','QA3',0,0)")
assert.equal((await api('products/admin')).products.length,3)
assert.equal((await api('products')).products.length,1)
await save({storeSettings:{showOutOfStock:true}})
assert.equal((await api('products')).products.length,2)
await api('stock-requirements',{name:user.name,email:user.email,phone:user.phone,productId:'empty',quantity:2})
assert.equal((await api('stock-requirements')).requests[0].productId,'empty')
assert.ok((await api('staff')).staff.some(row=>row.email===staff.email))
assert.ok((await api('wallet/admin/transactions')).transactions.length>=2)
assert.ok(Array.isArray((await api('invoices')).invoices))
token=(await api('auth/login',{email:user.email,password:user.password})).accessToken
await assert.rejects(api('orders',cart),/Cash on delivery is disabled/)
assert.equal((await api('orders/my-orders')).orders.length,2)
console.log('PASS')
}finally{
  server.close()
  await closeDB()
  process.chdir(cwd)
  const snapshot=dir+'/backend/uploads/admin_state.json'
  if(fs.existsSync(snapshot)){
    fs.unlinkSync(snapshot)
    fs.rmdirSync(dir+'/backend/uploads')
    fs.rmdirSync(dir+'/backend')
  }
  fs.rmdirSync(dir)
}
} finally {
  await root.query('DROP DATABASE '+name)
  await root.end()
}
