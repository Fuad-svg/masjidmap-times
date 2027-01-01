import assert from 'node:assert/strict'
import {parse} from './parser.mjs'
const thu='2026-12-31',fri='2027-01-01'
const header='Dhuhr/Jumah '
const daily='December 31, 2026 Thursday 22 Rajab 1448 6:23 AM 6:45 AM 7:50 AM 12:18 PM 12:45 PM 2:29 PM 3:30 PM 4:47 PM 6:05 PM 8:00 PM'
const friday='January 1, 2027 Friday 23 Rajab 1448 6:23 AM 6:45 AM 7:50 AM 12:19 PM 1:00 PM 2:00 PM 2:31 PM 3:30 PM 4:49 PM 6:07 PM 8:00 PM'
const table=header+daily+' '+friday
const r=parse({id:8},table,thu)
assert.deepEqual(r.iq,[405,765,930,null,1200])
assert.deepEqual(r.starts,[383,738,869,1007,1085])
assert.equal(r.frEnd,fri)
assert.equal(parse({id:8},table,'2027-01-02'),undefined)
assert.equal(parse({id:8},table.replace('6:45 AM','6:15 AM'),thu),undefined)
assert.equal(parse({id:8},table.replace('7:50 AM',''),thu),undefined)
assert.deepEqual(parse({id:8},table,fri).fr,[])
const fridayRow=parse({id:10},table,fri)
assert.deepEqual(fridayRow.iq,[405,null,930,null,1200])
assert.deepEqual(fridayRow.fr,[780,840])
assert.deepEqual(fridayRow.starts,[383,739,871,1009,1087])
const local=d=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Toronto'}).format(new Date(d))
assert.equal(local('2027-01-01T04:59:59Z'),thu)
assert.equal(local('2027-01-01T05:00:00Z'),fri)
assert.equal(local('2027-07-01T03:59:59Z'),'2027-06-30')
assert.equal(local('2027-07-01T04:00:00Z'),'2027-07-01')
console.log('Date boundaries, multiple sessions and missing or malformed prayer times passed')
