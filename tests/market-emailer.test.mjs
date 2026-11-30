import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'
import { generateScript, holdingSymbols, parseDraft } from '../src/features/market-emailer/emailer.ts'

const template = () => readFileSync(new URL('../src/features/market-emailer/Code.gs.template', import.meta.url), 'utf8')
const draft = { to: 'owner@example.com', cc: ['one@example.com', 'two@example.com'], schedules: ['19:30', '07:00'], alerts: false, facebookPages: [] }

test('exports validated extra Facebook pages and ignores mismatched timelines', () => {
  assert.throws(() => parseDraft({...draft, facebookPages:['https://facebook.com.evil.example/my.page']}), /Facebook/)
  assert.throws(() => parseDraft({...draft, facebookPages:['https://www.facebook.com/share/p/abc']}), /Facebook/)
  const url = 'https://www.facebook.com/profile.php?id=123456'
  assert.deepEqual(parseDraft({...draft, facebookPages:[url]}).facebookPages, [{name:null,url}])
  assert.throws(() => parseDraft({...draft, facebookPages:[{name:'   ',url}]}), /FB Page Name/)
  const settings = parseDraft({...draft, facebookPages:['https://facebook.com/profile.php?id=123456&ref=abc', {name:' Market Research ',url}]})
  assert.deepEqual(settings.facebookPages, [{name:'Market Research',url}])
  const context = vm.createContext({console})
  const code = generateScript(template(), settings, ['TTWO'])
  const post = {createdTime: 1700000000, message: 'Sa tingin ko maganda ang US stock market.', permalink: 'https://www.facebook.com/123456/posts/999'}
  context.fixture = JSON.stringify({pageID:'123456',pageName:'Example Page',timelinePosts:[post],pluginHeight:500})
  vm.runInContext(code, context)
  assert.equal(vm.runInContext('MARKETDESK.facebookPages[0].name', context), 'Market Research')
  assert.equal(vm.runInContext("extraFacebookPost_(fixture, new Date(1700000001000), '', MARKETDESK.facebookPages[0].url).name", context), 'Example Page')
  assert.equal(vm.runInContext("extraFacebookPost_(fixture.replace('123456', '654321'), new Date(1700000001000), '', MARKETDESK.facebookPages[0].url)", context), null)
})

test('fetches and renders only manually configured Facebook Pages', () => {
  for (const facebookPages of [[], [{name:'Market Research',url:'https://www.facebook.com/market.research'}]]) {
    const fetched = []
    const context = vm.createContext({console:{log(){},warn(){}}, fetched, UrlFetchApp:{fetch:()=>({getResponseCode:()=>503})}})
    const email = vm.runInContext(generateScript(template(), {...draft,facebookPages}, []) + `
      readQuotes_ = () => [];
      cachedCalendar_ = () => [];
      readFacebookPage_ = page => { fetched.push(page); return null; };
      const now = new Date('2026-11-30T00:00:00Z');
      buildDigest_(readFeeds_(now), now, true);`, context)
    assert.deepEqual(fetched, facebookPages.map(page=>page.url))
    for (const body of [email.body,email.htmlBody]) {
      assert.equal(body.includes('From Facebook'), facebookPages.length > 0)
      assert.doesNotMatch(body, /Nates|61586359682286/i)
      for (const page of facebookPages) assert.ok(body.includes(page.name) && body.includes(page.url))
    }
  }
})

test('uses unique open holdings, not sold symbols or quantities', () => {
  assert.deepEqual(holdingSymbols([{symbol:'VTI',shares:'0.2'}, {symbol:'TTWO',shares:'1'}, {symbol:'VTI',shares:'2'}, {symbol:'QQQM',shares:'0.1'}, {symbol:'SOLD',shares:'0'}]), ['QQQM','TTWO','VTI'])
})

test('validates addresses and schedule times, removes duplicates', () => {
  assert.deepEqual(parseDraft({...draft, cc:['OWNER@example.com','one@example.com','ONE@example.com'], schedules:['19:30','07:00','07:00']}), {...draft, cc:['one@example.com'], schedules:['07:00','19:30']})
  assert.throws(() => parseDraft({...draft, to:'a@example.com,b@example.com'}), /email/i)
  assert.throws(() => parseDraft({...draft, schedules:['24:00']}), /time/i)
})

test('generated script installs configured times and preserves unrelated triggers', () => {
  const installs = [], removed = []
  const old = ['sendDailyBriefing','checkImportantNews','marketDeskBrief_0800','unrelated']
  const context = vm.createContext({console, LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})}, ScriptApp:{
    getProjectTriggers:()=>old.map(name=>({getHandlerFunction:()=>name})), deleteTrigger:t=>removed.push(t.getHandlerFunction()),
    newTrigger(name){const row={name};return {timeBased(){return this},inTimezone(zone){row.zone=zone;return this},atHour(hour){row.hour=hour;return this},nearMinute(minute){row.minute=minute;return this},everyDays(){return this},create(){installs.push(row);return row}}},
  }})
  const code = generateScript(template(), parseDraft(draft), ['QQQM','TTWO','VTI'])
  vm.runInContext(code + '\ninstallMarketDeskTriggers();', context)
  assert.deepEqual(installs.filter(row=>row.name.startsWith('marketDeskBrief_')), [
    {name:'marketDeskBrief_0700',zone:'Asia/Manila',hour:7,minute:0}, {name:'marketDeskBrief_1930',zone:'Asia/Manila',hour:19,minute:30},
  ])
  assert.deepEqual(removed, old.slice(0,3))
  assert.equal(vm.runInContext("SERIES.filter(x=>x.kind==='core').map(x=>x.symbol).join(',')",context), 'QQQM,TTWO,VTI')
  assert.match(vm.runInContext("BRIEF.feeds.find(f=>f.group==='watch').url",context), /QQQM%2CTTWO%2CVTI/)
})

test('manual test goes to To only; schedule uses CC and suppresses repeat sends', () => {
  const sent=[], properties=new Map()
  const context=vm.createContext({console, MailApp:{sendEmail:message=>sent.push(message)},
    LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
    PropertiesService:{getScriptProperties:()=>({getProperty:key=>properties.get(key),setProperty:(key,value)=>properties.set(key,value)})}})
  vm.runInContext(generateScript(template(),parseDraft(draft),['TTWO']) + `
    readFeeds_ = () => ({market:[],watch:[],failed:[]});
    sendTestEmail(); marketDeskBrief_0700(); marketDeskBrief_0700(); marketDeskBrief_1930();`, context)
  assert.equal(sent.length,3)
  assert.equal(sent[0].to,draft.to)
  assert.equal(sent[0].cc,undefined)
  assert.equal(sent[1].cc,draft.cc.join(','))
  assert.match(sent[1].htmlBody,/TTWO/)
})
