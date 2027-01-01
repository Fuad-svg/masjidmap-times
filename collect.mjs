import {chromium} from 'playwright'
import {parse} from './parser.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const sources=JSON.parse(readFileSync('sources.json','utf8'))
const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Toronto'}).format(new Date())
const tomorrow=new Date(Date.parse(day+'T12:00Z')+86400000).toISOString().slice(0,10)
const browser=await chromium.launch()
const results=[]
async function scan(source){
 const context=await browser.newContext({timezoneId:'America/Toronto',locale:'en-CA',acceptDownloads:false,serviceWorkers:'block'})
 try{
 const page=await context.newPage()
 await page.route('**/*',route=>['image','font','media'].includes(route.request().resourceType())?route.abort():route.continue())
 const res=await page.goto(source.url,{waitUntil:'domcontentloaded',timeout:25000})
 const host=url=>new URL(url).hostname.replace(/^www\./,'')
 if(!res?.ok())throw Error('Page unavailable')
 for(let i=0;i<8;i++){
 await page.waitForTimeout(1500)
 if(host(page.url())!==host(source.url)||!page.url().startsWith('https:'))throw Error('Unexpected redirect')
 const text=await page.locator('body').innerText({timeout:4000})
 const row=parse({id:source.id},text,day) || (i===7 && parse({id:source.id},await page.content(),day))
 if(!row)continue
 if([8,10].includes(source.id)){
 const next=parse({id:source.id},text,tomorrow)
 if(source.id===10&&next?.fr?.length)row.fr=next.fr
 if(next)row.next={day:tomorrow,iq:next.iq,starts:next.starts,fr:next.fr}
 }
 results.push({...row,at:Date.now()})
 console.log(source.id,'matched')
 return
 }
 throw Error('No matching timetable')
 }catch(e){console.warn(source.id,e.message.split('\n')[0])}
 finally{await context.close()}
}
async function worker(){while(sources.length)await scan(sources.shift())}
try{await Promise.all([worker(),worker(),worker()])}finally{await browser.close()}
if(!results.length)throw Error('No schedules confirmed')
let old=[]
try{old=JSON.parse(readFileSync('times.json','utf8'))}catch{}
const rows=new Map(old.filter(r=>r.checked===day).map(r=>[r.id,r]))
for(const r of results)rows.set(r.id,r)
writeFileSync('times.json',JSON.stringify([...rows.values()].sort((a,b)=>a.id-b.id),null,2))
