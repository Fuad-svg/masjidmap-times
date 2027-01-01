const months='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')
const clock=/\b(\d{1,2}):(\d{2})\s*([ap])\.?m\.?/gi
function hm(h,m,p){
 if(+h<1||+h>12||+m>59)throw Error('Bad clock')
 return (+h%12+(p.toLowerCase()==='p'?12:0))*60+ +m
}
const clocks=t=>[...t.matchAll(clock)].map(m=>hm(...m.slice(1)))
export function parse(r,html,day){
 const t=html.replace(/&#0*39;|&rsquo;|&#8217;/g,"'").replace(/<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi,' ').replace(/<[^>]+>|&nbsp;|&#160;|\||\*|#/gi,' ').replace(/&amp;/gi,'&').replace(/\s+/g,' ').trim()
 const [year,month,date]=day.split('-').map(Number)
 let iq=[],adh=[],starts=[],fr=[]
 if(!t||/No prayer times data available/i.test(t)&&!t.match(/\d+:\d+\s*[ap]m/i))return
 const id=r.id
 if(id===7){
 const entries=[...t.split(/Off-Site Jumuah/i)[0].matchAll(/Jumuah\s+[12]\s*\(PIC\).{0,65}?(\d{1,2}):(\d\d)\s*\(Khutbah\)/gi)].map(m=>hm(m[1],m[2],'p'))
 if(entries.length!==2||entries[0]<720||entries[1]<=entries[0]||entries[1]>960)return
 const fri=new Date(day+'T12:00Z')
 fri.setUTCDate(fri.getUTCDate()+(12-fri.getUTCDay())%7)
 return {id,checked:day,fr:entries,frEnd:fri.toISOString().slice(0,10)}
 }
 if(id===8||id===10){
 const dateLabel=new Date(day+'T12:00Z').toLocaleDateString('en-US',{year:'numeric',day:'numeric',month:'long',timeZone:'UTC'})
 if(!t.includes(dateLabel)||!t.includes('Dhuhr/Jumah'))return
 const c=clocks(t.split(dateLabel).at(-1).split(new RegExp('(?:'+months.join('|')+')[a-z]* \\d+,','i'))[0].slice(0,200))
 const friday=new Date(day+'T12:00Z').getUTCDay()===5
 if(friday ? c.length<10||c.length>14 : c.length!==10)return
 // Multiple sessions occupy one cell on Friday. The five trailing fields never shift relative to the end.
 if(friday&&id===10)fr=c.slice(4,-5)
 iq=[c[1],friday?null:c[4],c.at(-4),null,c.at(-1)];starts=[c[0],c[3],c.at(-5),c.at(-3),c.at(-2)]
 }else if(id===5){
 if(!new RegExp('\\b'+months[month-1]+' '+date+'\\b').test(t)||!t.includes('Iqamah'))return
 const line=t.match(/Iqamah\s*((?:\d+:\d+\s*[ap]m\s*){5})/i)
 if(!line)return
 iq=clocks(line[1]);adh=clocks(t.match(/Adhan\s*((?:\d+:\d+\s*[ap]m\s*){5})/i)?.[1]||'')
 fr=[...t.matchAll(/Khutbah\s*(\d+:\d+\s*PM)/gi)].slice(0,2).map(m=>clocks(m[1])[0])
 }else if(id===0){
 if(!t.includes(String(year))||!t.includes('IQRA Masjid')||!t.toLowerCase().includes(new Date(day).toLocaleString('en-US',{month:'long',timeZone:'UTC'}).toLowerCase()))return
 const rows=[...t.split('IQAMAH TIMINGS').at(-1).matchAll(/([A-Z]{3}),\s*(\d+)\s+([\d:]+)\s+([\d:]+)\s+([\d:]+)\s+(Sunset|[\d:]+)\s+([\d:]+)/gi)].filter(m=>m[1].toLowerCase()===months[month-1].toLowerCase()&&+m[2]<=date)
 if(!rows.length)return
 iq=rows.at(-1).slice(3).map((x,i)=>x==='Sunset'?null:hm(...x.split(':'),i?'p':'a'))
 // Country Lane has a separate dated Friday announcement.
 }else if(id===15){
 const part=t.split(/Eid Prayer/i)[1]
 if(!part||!part.match(/after sunset/i))return
 const c=clocks(part.slice(0,165));if(c.length<8)return
 iq=[...c.slice(0,3),null,c[3]];fr=[c[5],c[7]]
 }else if(id===12){
 // Only the dated Ad-Din display identifies all three columns.
 const label=new Date(day+'T12:00Z').toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric',timeZone:'UTC'}).replace(',','')
 if(!t.replace(/,/g,'').includes(label)||!t.includes('Islamic Foundation of Toronto')||!t.includes('Begins Adhan Iqamah'))return
 const sections=t.split(/\b(Fajr|Sunrise|Dhuhr|Asr|Maghrib|Isha|Jumu'ah(?: 2)?)\b/i)
 for(const prayer of ['Fajr','Dhuhr','Asr','Maghrib','Isha',"Jumu'ah","Jumu'ah 2"]){
 const pos=sections.indexOf(prayer)
 if(pos<0)return
 const values=clocks(sections[pos+1].split(/From Tomorrow/i)[0])
 if(values.length!==3||values[0]>values[1]||values[1]>values[2])return
 if(prayer.startsWith('Jumu'))fr.push(values[2])
 else {starts.push(values[0]);adh.push(values[1]);iq.push(values[2])}
 }
 }else{
 const width=({1:1,2:1,3:3,4:2,11:2,14:1,16:2,17:2,18:1,19:2})[id]
 if(!width)return
 let part=t
 if([4,11,16,19].includes(id)){
 const marker=new RegExp(months[month-1]+'[a-z]* +0?'+date+'(?:,? '+year+'| +Rajab| +[A-Za-z]+ +\\d+, +14\\d\\d)','i')
 const pos=t.search(marker)
 if(pos<0)return
 part=t.slice(pos,pos+650)
 }
 if(id===3&&!new RegExp('\\b'+date+'(?:st|nd|rd|th)? '+months[month-1]+'[a-z]*,? '+year,'i').test(t))return
 if(id===14&&!/CURRENT PRAYER TIMINGS/i.test(t))return
 if(id===14&&day>'2027-01-10'&&/January-11th-2027/i.test(t))return
 if(id===14)part=t.split(/CURRENT PRAYER TIMINGS/i).at(-1).split(/NEXT TIME CHANGE/i)[0]
 const labels=['Fajr','(?:Zuhr|Dhuhr)','Asr','Magh?rib','Ishaa?']
 for(let j=0;j<5;j++){
 const pattern=new RegExp('\\b'+labels[j]+'\\s*:?\\s*((?:\\d{1,2}:\\d{2}\\s*[ap]m\\s*){1,'+width+'}|(?:after |\\d+ minuts after )?sunset)','i')
 const match=pattern.exec(part)
 if(!match)return
 const cols=clocks(match[1])
 if(cols.length!==width&&!(j===3&&/sunset/i.test(match[1])))return
 iq.push(cols.at(-1)??null)
 if(id===3||id===17)adh.push(cols.at(-2)??null)
 if([3,4,11,16,19].includes(id))starts.push(cols[0]??null)
 part=part.slice(match.index+match[0].length)
 }
 if(id===1)fr=[...part.matchAll(/Khutba:\s*(\d+:\d+\s*PM)/gi)].slice(0,3).map(m=>clocks(m[1])[0])
 if(id===2)fr=[...t.matchAll(/Khutbah & Salat.{0,10}?(\d+:\d+\s*PM)/gi)].slice(0,3).map(m=>clocks(m[1])[0])
 if(id===3||id===17)fr=[...part.matchAll(/(?:Jumah \d|\d(?:st|nd|rd) Jamat)\s*(\d+:\d+\s*PM)\s*(\d+:\d+\s*PM)/gi)].slice(0,3).map(m=>clocks(m[2])[0])
 if(id===14)fr=[...part.matchAll(/JUMU.AH \d:\s*(\d+:\d+\s*PM)/gi)].map(m=>clocks(m[1])[0])
 if(id===4||id===16)fr=[...part.matchAll(/(\d+:\d+\s*PM)\s*Jumu.ah/gi)].slice(0,3).map(m=>clocks(m[1])[0])
 if(id===18)fr=[...part.matchAll(/Jummah (\d+):(\d+)/gi)].slice(0,2).map(m=>hm(m[1],m[2],'p'))
 if(id===11){
 const session=t.match(/Jumuah is offered in-person and live online every Friday at (\d+:\d+\s*pm)/i)
 if(session)fr=clocks(session[1])
 if(new Date(day).getUTCDay()===5){
 const exception=t.match(/Friday Isha Iqamah is at (\d+:\d+\s*pm)/i)
 if(!exception)return
 iq[4]=clocks(exception[1])[0]
 }
 }
 }
 if(new Date(day).getUTCDay()===5)iq[1]=null
 for(const col of [starts,adh]){
 if(!col.length)continue
 const values=col.filter(Number.isInteger)
 if(col.length!==5||values.some((v,i)=>i&&v<=values[i-1]))return
 }
 if(iq.length!==5||iq.some((v,j)=>v===null?j!==3&&j!==1:v<[150,690,780,945,1050][j]||v>[550,900,1210,1350,1439][j]||v<(adh[j]||starts[j]||0)))return
 const numbers=iq.filter(x=>x!==null)
 if(numbers.some((v,i)=>i&&v<=numbers[i-1]))return
 if(fr.some((v,i)=>v<660||v>990||i&&v<=fr[i-1]))fr=[]
 const fri=new Date(day+'T12:00Z')
 fri.setUTCDate(fri.getUTCDate()+(12-fri.getUTCDay())%7)
 return {...r,iq,adh,starts,fr,frEnd:fri.toISOString().slice(0,10),kind:r.kind||'Jummah',note:id===11?'Check Friday Isha directly.':r.note||'',from:day,end:day,checked:day,status:'Published',automatic:true}
}
