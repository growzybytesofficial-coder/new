import mysql from 'mysql2/promise';
import express from 'express';
import {mock} from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import {randomUUID} from 'node:crypto';

// Run explicitly with Node 24 and a test MySQL database after schema initialization.
// node --env-file=.env --experimental-test-module-mocks backend/test/recovery.integration.mjs
const env=process.env;
if (!env.DB_NAME || !env.DB_HOST) throw new Error('Provide a test database with the initialized application schema');
const db=await mysql.createConnection({host:env.DB_HOST,user:env.DB_USER,password:env.DB_PASSWORD,database:env.DB_NAME,port:env.DB_PORT||3306});
let server;
try {
  await db.query('CREATE TEMPORARY TABLE test_recoveries LIKE password_recoveries');
  await db.query('CREATE TEMPORARY TABLE test_customers LIKE users');
  const query=(sql,args)=>db.execute(sql.replace(/\busers\b/g,'test_customers').replace(/\bpassword_recoveries\b/g,'test_recoveries'),args);
  const tx={execute:query,beginTransaction:()=>db.beginTransaction(),commit:()=>db.commit(),rollback:()=>db.rollback(),release(){}};
  mock.module('../src/config/db.js',{namedExports:{query,getPool:()=>({getConnection:async()=>tx})}});
  let message, whatsappCode;
  const {normalizeOtpPhone}=await import('../src/services/msg91OtpService.js');
  mock.module('../src/services/msg91OtpService.js',{namedExports:{
    normalizeOtpPhone,
    sendSmsOtp:async(m,otp)=>{message={m,otp,via:'sms'}}
  }});
  mock.module('../src/services/whatsappOtp.js',{namedExports:{
    whatsappEnabled:()=>true,sendWhatsAppOtp:async(m,otp)=>{whatsappCode=otp;message={m,otp,via:'whatsapp'}}
  }});
  mock.module('../src/services/emailService.js',{namedExports:{sendEmail:async({to,text})=>{
    message={to,text,via:'email'};return {messageId:'test'};
  }}});
  Object.assign(env,{JWT_REFRESH_SECRET:randomUUID(),CLIENT_URL:'https://example.test',EMAIL_ENABLED:'true',SMTP_HOST:'test',SMTP_USER:'test',SMTP_PASS:'test',MSG91_AUTH_KEY:'test',MSG91_OTP_TEMPLATE_ID:'test'});
  Object.assign(env,{WHATSAPP_OTP_PROVIDER:'aisensy',AISENSY_API_KEY:'test',AISENSY_OTP_CAMPAIGN:'test'});
  const router=(await import('../src/routes/recoveryRoutes.js')).default;
  const app=express();app.use(express.json());app.use('/api/auth',router);
  server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));
  const post=async(path,body,status=200)=>{
    const res=await fetch('http://127.0.0.1:'+server.address().port+'/api/auth/'+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
    assert.equal(res.status,status,path+' HTTP '+res.status);
    return res.json();
  };
  for(const [i,method] of ['whatsapp','sms','email','link'].entries()){
    const id='test'+i,phone='900000000'+i,email=id+'@example.com';
    await db.execute("INSERT INTO test_customers (id,name,phone,email,password,addresses) VALUES (?,'Test',?,?,'old','[]')",[id,'+91 '+phone,email]);
    message=null;
    const {requestId}=await post('forgot-password',{method,...(i<2?{phone:i===0?'0091 '+phone:phone}:{email})},202);
    const [[row]]=await db.execute("SELECT * FROM test_recoveries WHERE id=?",[requestId]);
    assert.equal(row.state,'sent');
    let grant;
    if(method==='link'){
      assert(message.text.includes('/#/forgot-password/'+requestId+'/'));
      grant=message.text.split(requestId+'/')[1].split('\n')[0];
    }else{
      if(i<2){assert.equal(message.via,method);assert.equal(message.m,'91'+phone)}
      const otp=message.otp||message.text.match(/\d{6}/)[0];
      assert.notEqual(row.secretHash,otp);
      if(!i)await post('verify-password-otp',{requestId,otp:'000000'},400);
      grant=(await post('verify-password-otp',{requestId,otp})).grant;
      if (!i) await post('verify-password-otp',{requestId,otp},400);
    }
    const password=randomUUID();
    await post('reset-password',{requestId,grant,password});
    if (!i || method === 'link') await post('reset-password',{requestId,grant,password},400);
    const [[updated]]=await db.execute('SELECT password, sessionVersion FROM test_customers WHERE id=?',[id]);
    assert(await bcrypt.compare(password,updated.password));assert.equal(updated.sessionVersion,1);
    const [[record]]=await db.execute('SELECT * FROM test_recoveries WHERE id=?',[requestId]);
    assert(record.usedMs && record.verifiedMs && record.secretHash===null && record.state==='used');
    console.log(method,'verified');
  }
  message=null;
  await post('forgot-password',{method:'email',email:'unknown@example.com'},202);
  assert.equal(message,null);
  console.log('Unknown account check passed');
  await db.execute("INSERT INTO test_customers (id,name,phone,email,password,addresses) VALUES ('attempt','Test','9000000099','attempt@example.com','old','[]')");
  await post('forgot-password',{method:'sms',phone:'9000000099'},202);
  assert.equal(message.via,'sms');
  message=null;
  await post('forgot-password',{method:'sms',phone:'9000000099'},202);
  assert.equal(message,null);
  const {requestId}=await post('forgot-password',{method:'email',email:' attempt@example.com '},202);
  assert.equal(message.via,'email');
  console.log('Same-method cooldown and immediate fallback passed');
  const validCode=message.text.match(/\d{6}/)[0];
  for(let i=0;i<5;i++) await post('verify-password-otp',{requestId,otp:'000000'},400);
  await post('verify-password-otp',{requestId,otp:validCode},400);
  const [[locked]]=await db.execute('SELECT state,secretHash FROM test_recoveries WHERE id=?',[requestId]);
  assert(locked.state==='locked' && locked.secretHash===null);
  console.log('Five-attempt limit passed');
  const freshRouter=(await import('../src/routes/recoveryRoutes.js?shared')).default;
  app.use('/shared',freshRouter);
  const sharedPost=async(path,body,status)=>{
    const response=await fetch('http://127.0.0.1:'+server.address().port+'/shared/'+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
    assert.equal(response.status,status);
    return response.json();
  };
  await db.execute("INSERT INTO test_customers (id,name,phone,email,password,addresses) VALUES ('shared','Test','09000000099','shared@example.com','old','[]')");
  const details={method:'whatsapp',phone:'9000000099'};
  whatsappCode=null;
  await sharedPost('forgot-password',details,202);
  await sharedPost('forgot-password',{...details,email:'test1@example.com'},202);
  assert.equal(whatsappCode,null);
  const shared=await sharedPost('forgot-password',{...details,email:'shared@example.com'},202);
  await db.query('SELECT 1');
  assert(whatsappCode && message.via==='email');
  const proof={requestId:shared.requestId,otp:whatsappCode};
  await sharedPost('verify-password-otp',proof,400);
  const {grant}=await sharedPost('verify-password-otp',{...proof,emailCode:message.text.match(/\d{6}/)[0]},200);
  await sharedPost('reset-password',{requestId:shared.requestId,grant,password:randomUUID()},200);
  const [accounts]=await db.query("SELECT id,password FROM test_customers WHERE id IN ('shared','attempt') ORDER BY id");
  assert.equal(accounts[0].password,'old');
  assert.notEqual(accounts[1].password,'old');
  console.log('Shared number and two-code verification passed');
} finally {server?.close();await db.end()}

