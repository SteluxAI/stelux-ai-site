import * as R from './recon.js'
// Keep live requests on the same origin. Public demo sessions cannot request live data.
const cloud=location.origin==='https://gpu.stelux.ai'
const local=location.hostname==='127.0.0.1'&&new URLSearchParams(location.search).has('local')
const privateView=cloud||local
let viewer=''
if(local){
 const match=/^#viewer=(\d{1,5})\.([a-zA-Z0-9_-]{43})$/.exec(location.hash)
 if(match&&match[1]===location.port)viewer=match[2]
 try{
  if(viewer)sessionStorage.setItem('viewer',viewer)
  else viewer=sessionStorage.getItem('viewer')||''
 }catch{}
}
if(location.hash)history.replaceState(null,'',location.pathname+location.search)
// Languages (owner, 2026-12-18): the seventeen of the stelux.ai home page, with the same menu, and one choice for both: the
// cookie stelux_lang on .stelux.ai and localStorage "stelux-lang", which the home page writes and reads too. ?lang= picks the
// language for one visit. English and Simplified Chinese are written in the code, T(en, zh). Every other language is a file
// fetched only when chosen (/i18n/fleet/<code>.json), keyed by the English: "t" holds whole texts, "p" the texts the code builds
// from parts, as patterns ("{0} GPUs"), matched when the page runs. Whatever a file lacks is shown in English.
const LANGS=[['en','English','English','EN'],['zh-CN','简体中文','Chinese (Simplified)','简中'],['zh-TW','繁體中文','Chinese (Traditional)','繁中'],
 ['ja','日本語','Japanese','日本語'],['ko','한국어','Korean','한국어'],['es','Español','Spanish','ES'],['pt-BR','Português (Brasil)','Portuguese','PT'],
 ['fr','Français','French','FR'],['de','Deutsch','German','DE'],['it','Italiano','Italian','IT'],['ru','Русский','Russian','RU'],['tr','Türkçe','Turkish','TR'],
 ['id','Bahasa Indonesia','Indonesian','ID'],['vi','Tiếng Việt','Vietnamese','VI'],['th','ไทย','Thai','ไทย'],['hi','हिन्दी','Hindi','हिन्दी'],['ar','العربية','Arabic','عربي']]
function normLang(v){
 v=String(v||'').trim().toLowerCase().replace('_','-')
 if(!v)return ''
 if(['zh','zh-cn','zh-hans','zh-sg'].includes(v)||v.startsWith('zh-hans'))return 'zh-CN'
 if(['zh-tw','zh-hk','zh-mo','zh-hant'].includes(v)||v.startsWith('zh-hant'))return 'zh-TW'
 if(v==='pt'||v.startsWith('pt-'))return 'pt-BR'
 if(v==='in')return 'id'
 return LANGS.find(l=>l[0].toLowerCase()===v)?.[0]||LANGS.find(l=>l[0].toLowerCase()===v.split('-')[0])?.[0]||''
}
const langAsked=()=>{
 const q=new URLSearchParams(location.search).get('lang')
 if(q!==null)return normLang(q)||'en'
 let saved=''
 try{saved=normLang(decodeURIComponent((document.cookie.match(/(?:^|;\s*)stelux_lang=([^;]*)/)||[])[1]||''))||normLang(localStorage.getItem('stelux-lang'))}catch{}
 return saved||(privateView?normLang(navigator.language):'')||'en'
}
let lng=langAsked(),zh=lng==='zh-CN',phrases=null,patterns=[]
const spoken=new Map()
const T=(en,cn)=>lng==='en'?en:zh?cn:say(en)
function say(en){
 if(!phrases)return en
 let v=phrases.get(en)
 if(v!==undefined)return v
 v=spoken.get(en)
 if(v!==undefined)return v
 v=en
 for(const [re,out] of patterns){const m=re.exec(en);if(m){v=out.replace(/\{(\d+)\}/g,(_,k)=>m[+k+1]??'');break}}
 if(spoken.size>3000)spoken.clear()
 spoken.set(en,v)
 return v
}
// A pattern's parts in order: its words exactly, each {n} any text. "{{" and "}}" are a brace of the text itself.
const pattern=key=>new RegExp('^'+key.split(/(\{\d+\}|\{\{|\}\})/).map(x=>/^\{\d+\}$/.test(x)?'([\\s\\S]*?)':(x==='{{'?'{':x==='}}'?'}':x).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('')+'$')
// Full-width punctuation where the language writes it so.
const cjk=()=>/^(zh|ja)/.test(lng)
async function useLang(code){
 if(code==='en'||code==='zh-CN'){phrases=null;patterns=[]}
 else{
  const r=await fetch('/i18n/fleet/'+code+'.json',{signal:within(15000)})
  if(!r.ok)throw Error('language '+r.status)
  const j=await r.json()
  phrases=new Map(Object.entries(j.t||{}))
  // The most specific pattern first: "{0} offline hosts hidden" before "{0} hidden".
  patterns=Object.entries(j.p||{}).map(([k,v])=>[pattern(k),v,k.replace(/\{\d+\}/g,'').length]).sort((a,b)=>b[2]-a[2])
 }
 spoken.clear();lng=code;zh=code==='zh-CN'
}
const $=s=>document.querySelector(s)
const icons={sortby:'M3 6h11M3 12h8M3 18h5M18 5v14m-3-3 3 3 3-3',tag:'M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8ZM7.5 7.5h.01',frost:'M12 2v20M4.9 5.9l14.2 12.2M19.1 5.9 4.9 18.1M2 12h20',disk:'M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3',updown:'M7 20V6M3 10l4-4 4 4M17 4v14M13 14l4 4 4-4',steps:'M3 17h5v-7h6v4h4V6h3',curve:'M3 15c4 0 4-8 8-8s4 9 7 9c1.5 0 2-1 3-2',therm:'M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0z',ram:'M3 8h18v8H3zM8 8v8M12 8v8M16 8v8M6 16v3M18 16v3',
 overview:'M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z',
 calendar:'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5',
 earn:'M3 19V5m0 14h18M6 14l5-5 4 3 6-7m-5 0h5v5',
 tune:'M4 6h9m4 0h3M4 18h3m4 0h9M13 4h4v4h-4zM7 16h4v4H7z',
 pulse:'M2 12h5l3-9 4 18 3-9h5',
 refresh:'M20 11a8 8 0 1 0-2 6m2-12v6h-6',
 help:'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0M9 9a3 3 0 1 1 5 2c-1 1-2 1-2 3m0 3v.1',
 bolt:'M13 2 4 14h7l-1 8L20 9h-8z',
 gear:'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
 next:'M5 12h14m-6-6 6 6-6 6', expand:'M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7', back:'M19 12H5m6-6-6 6 6 6', chev:'M9 6l6 6-6 6',
 globe:'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20',
 cpu:'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
 clock:'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0M12 6v6l4 2',
 close:'M5 5l14 14M5 19 19 5', tick:'M4 12l5 5L20 6',
 line:'M2 17l7-7 5 4 8-9', bars:'M5 20v-5m7 5V5m7 15V9',
 vtiles:'M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z', vgrid:'M3 3h4v4H3zM10 3h4v4h-4zM17 3h4v4h-4zM3 10h4v4H3zM10 10h4v4h-4zM17 10h4v4h-4zM3 17h4v4H3zM10 17h4v4h-4zM17 17h4v4h-4z', vlist:'M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01',
 arrow:'M6 18 18 6M7 6h11v11', edit:'M4 20l4-1L21 6l-3-3L5 16zM15 6l3 3',
 funnel:'M3 5h18l-7 8v6l-4 2v-8z',
 info:'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0M12 11v6m0-9.1v.1',
 shield:'M12 2l8 3v6q0 7-8 11-8-4-8-11V5zM8 12l3 3 5-6',
 download:'M12 3v12m-5-5 5 5 5-5M5 21h14',
 wrench:'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z',
 lock:'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3', copy:'M9 9h11v11H9zM5 15V4h11', tick:'m5 12.5 4.5 4.5L19 7',
 alert:'M12 3 2 20h20zM12 10v4m0 3v.1', bell:'M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0', copy:'M9 9h11v11H9zM5 15H4V4h11v1', list:'M8 6h13M8 12h13M8 18h13M3 6h.1M3 12h.1M3 18h.1', plus:'M12 5v14M5 12h14'}
const I=(id,w=17)=>`<svg width="${w}" height="${w}" viewBox="0 0 24 24" stroke-width="1.7" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[id]}"/></svg>`
const N=Number.isFinite
const num=(x,places=0,suffix='')=>N(x)?x.toFixed(places)+suffix:'—'
const cents=x=>Math.round(x*100)/100
// Money reads in two decimals everywhere. An amount under half a cent that is not zero reads "< $0.01" (a loss that small "> −$0.01"),
// never $0.00 as if it were nothing. Other places are for chart axes and for the per-hour prices, which keep their own rule (price()).
const usd=(x,p=2)=>{if(!N(x))return '—';if(p===2&&x&&Math.abs(x)<.005)return x<0?'> −$0.01':'< $0.01';const v=Math.abs(x).toFixed(p);return (x<0&&+v?'−':'')+'$'+v}
const pct=x=>N(x)?num(x*100,1,'%'):'—'
const sum=(rows,fn)=>rows.reduce((a,r)=>a+(N(fn(r))?fn(r):0),0)
const day=t=>new Date(t*1000).toISOString().slice(0,10)
const dateLabel=d=>d.slice(5).replace('-','/')
const pad=n=>String(n).padStart(2,'0')
// Times show in the viewer's own zone. The UTC value stays on hover. Ledger days remain UTC days.
// A time is a count of seconds a date can hold. Anything else in a reading shows as a dash rather than stopping the page.
const timed=t=>N(t)&&t!==0&&Math.abs(t)<8.64e12
// Hours and minutes on screen (UX-10). The hover title of stamp() keeps the UTC time to the second.
const clock=(t,full=false)=>{
 if(!timed(t))return '—'
 const d=new Date(t*1000)
 return (full?pad(d.getMonth()+1)+'-'+pad(d.getDate())+' ':'')+pad(d.getHours())+':'+pad(d.getMinutes())
}
const stamp=(t,full=false)=>timed(t)?`<time datetime="${new Date(t*1000).toISOString()}" title="${new Date(t*1000).toISOString().slice(0,19).replace('T',' ')} UTC">${clock(t,full)}</time>`:'—'
// The viewer's zone as an offset from UTC (see viewZone below).
const zone=()=>zoneName()
// The pricing review runs at 13:00 New York time. Returns that moment on the viewer's clock.
function review(){
 const next=nextReview()
 if(!next)return ''
 const at=new Date(next*1000)
 return pad(at.getHours())+':'+pad(at.getMinutes())
}
const e=s=>String(s??'—').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]))
const point=(color='green')=>`<i class="dot ${color}"></i>`
const badge=(name,color='green')=>`<span class="badge ${color}">${point(color)}${name}</span>`
const button=(action,name,body,cls='',more='')=>{
 const seen=body.replace(/<[^>]*>/g,'').trim()
 return `<button type="button" data-act="${action}" class="${cls}" title="${name}"${seen&&!name.includes(seen)?'':` aria-label="${name}"`}${more}>${body}</button>`
}
// Older Safari has no AbortSignal.timeout. The request then runs without a limit.
const within=ms=>AbortSignal.timeout?.(ms)
// One form for every hourly price and rate: two decimals, three when the third is not zero (0.16, 0.125).
const price=v=>usd(v,Math.round(v*1000)%10?3:2)
// A price per kWh as the bill gives it: up to four decimals ($0.1875), no trailing zeros past the cents.
const perKwh=v=>usd(v,Math.round(v*1e4)%10?4:Math.round(v*1000)%10?3:2)
const pressed=on=>` aria-pressed="${on}"`
// Lium's own words (docs.lium.io, read 2026-12-21): with no renter a node runs the "Lium Default Job" and earns "idle pay". Owner, the
// same day: a card on that job is not to be called Pearl mining, and its pay reads 空闲补助 alone.
const modes=()=>({pearl:T('Lium default job','Lium 默认任务'),rented:T('AI rental','AI 出租'),standby:T('Standby','待机'),unknown:T('Unverified','未核实')})
const tones={pearl:'green',rented:'violet',standby:'gray',unknown:'orange'}
// A host whose idle GPUs mine Pearl for its owner's own pool account (it reports ownPearl): its pool pays for those hours, Lium
// pays no idle subsidy. Its Pearl cards are named apart from the ones on Lium's paid default job, everywhere a card's job shows.
const ownJob=h=>h?.ownPearl===true
const ownName=()=>T('Pearl · own pool','Pearl 自有矿池')
const modeName=(h,c)=>powerOff(h)&&c.mode!=='rented'?T('Offline','离线'):c.mode==='pearl'&&ownJob(h)?ownName():modes()[c.mode]||modes().unknown
// The name of a kind of work over several hosts (the filter): both names where some of its cards mine for the owner's own pool.
const modesName=(m,cards)=>{const own=m==='pearl'?new Set(cards.filter(({c})=>c.mode==='pearl').map(({h})=>ownJob(h))):new Set();return [...own.has(false)||!own.size?[modes()[m]]:[],...own.has(true)?[ownName()]:[]].join(' / ')}
// What the host's own pool says one of its mining cards earns an hour: the pool's day estimate (from its last 30 minutes of
// hashrate, at the current coin price) split evenly over the cards mining now. Only a fresh, online, priced reading counts.
function poolRate(h){
 const p=h.pool,n=h.cards.filter(c=>c.mode==='pearl').length
 if(!ownJob(h)||!p||!n||!p.online||silent(h)||!N(p.at)||data.time-p.at>900||!N(p.last)||p.last<data.time-1800||!N(p.usd)||!N(p.quote)||data.time-p.quote>=10800)return null
 return p.usd/24/n
}
// One name per page: the tab label is also the page heading.
const labels=()=>({overview:T('Overview','总览'),earn:T('Earnings','收益'),tune:T('Auto pricing','自动调价'),pulse:T('GPU monitor','显卡监控')})
// The host page is a fifth view. It has no tab of its own: it opens from a host.
const tabs={overview:'overview',earn:'earnings',tune:'pricing',pulse:'gpus',manage:'host'}
// Hosts of one model are numbered, so two hosts never share a name.
const hostText=h=>{const same=data.hosts.filter(x=>x.model===h.model);return h.model+(same.length>1?' #'+(same.indexOf(h)+1):'')}
const hostName=h=>e(hostText(h))
// A card's maker label, unless it only repeats the model (a card with no maker name reports its model as the label).
const sameModel=(a,b)=>{const f=x=>String(x||'').toLowerCase().replace(/nvidia|geforce|[\s·-]+/g,'');return !!f(a)&&!!f(b)&&(f(b).includes(f(a))||f(a).includes(f(b)))}
const brand=(c,model)=>c?.label&&!/^GPU\s*#?\d+$/i.test(c.label)&&!sameModel(c.label,model||c.name)?c.label:''
const cardName=c=>'GPU '+num(c.index)+(brand(c)?' · '+e(brand(c)):'')
const gpuCount=n=>T(n+' GPU'+(n===1?'':'s'),n+' 张显卡')
// Lium's own idle-pay states, in words.
const paidName=v=>({paid:T('Eligible','合格'),not_paid:T('Not paid','未计空闲补助'),held:T('Held','暂缓发放'),unpaid:T('Unpaid','未发放'),pending:T('Pending','待定'),pending_first_check:T('Waiting for first check','等待首次检查'),blocked:T('Blocked','被限制'),ineligible:T('Not eligible','不符合条件')})[v]||e(v)
const issueName=v=>({stale:T('No update for 150s','超过 150 秒未更新'),waiting:T('Waiting for first upload','等待首次上报'),sync:T('Lium is syncing rentals','Lium 正在同步订单'),
 split:T('Per-GPU split unavailable','按卡分摊暂不可用'),allocation:T('Lium lists different rented GPUs than this host has','平台登记的出租显卡与本机不一致'),platform:T('Node status unavailable','读不到节点状态'),
 pods:T('Current rentals unavailable','读不到当前租约'),clocks:T('Clock lock does not match the workload','锁频状态与实际任务不符'),sensor:T('GPU readings failed','显卡读数失败'),
 observer:T('Handoff log unavailable','读不到租约切换记录'),ledger:T('Ledger unavailable','账单暂时读不到'),pricing:T('Pricing review missing or late','调价检查缺失或延迟')})[v]||e(v)
// How long settling usually takes (P4: measured 26–34 h), said in the hints of the amounts that wait for it.
const settleDelay=()=>[' Lium usually settles a UTC day 26–34 hours after it ends and pays it at 17:00 UTC two days later; a day still open 48 hours after it ended is marked overdue.','Lium 通常在 UTC 日结束后 26–34 小时内结算，两天后的 UTC 17:00 发放；结束 48 小时后仍未结算的一天标为「逾期未结算」。']
const heads=()=>[T('Rental fees','租金'),T('Idle pay','空闲补助'),T('Rented extra','出租奖励'),T('Adjustments','调整项')]
// Plain-language notes: shown beside each term and listed in the help dialog.
const noteCache={}
const notes=()=>noteCache[lng]??=({
 idle:[T('Idle pay','空闲补助'),T('Lium pays it for the hours a GPU is online with no renter and runs its default job (Pearl). The rate is set per GPU model and tier: every model in Secure; Spot at most 80% of Secure; FLEX about halfway. None while the price is above the model\'s limit, or the node is offline or fails validation. Not settled yet: idle hours × the card\'s pay per idle hour on settled days (≈).'+T(...settleDelay()),'显卡在线、没有租客、运行 Lium 默认任务（Pearl）时，Lium 按小时发的补助。单价由显卡型号和档位决定：Secure 每种型号都有；Spot 最多是 Secure 的 80%；FLEX 约在两者之间。挂牌价高于该型号的上限、离线或没通过验证时没有。未结算时按 空闲小时 × 这张卡已结算日的每空闲小时 估算（≈）。'+settleDelay()[1])],
 extra:[T('Rented extra','出租奖励'),T('A reward on top of rent while a GPU is rented: Lium shares a rented pool out by GPU model to the rented GPUs. Secure in full, FLEX 75% of it, Spot none; not paid for hours a penalty covers. Most days have none. Not settled yet: from the card\'s settled days (≈).'+T(...settleDelay()),'显卡出租期间在租金之外的奖励：Lium 把一份出租奖励按显卡型号分给正在出租的显卡。Secure 全额，FLEX 为 75%，Spot 没有；被罚款的时段不发。大多数日子没有。未结算时按这张卡已结算日估算（≈）。'+settleDelay()[1])],
 adj:[T('Adjustments','调整项'),T('Additions or deductions Lium makes on the node ledger, for example a penalty: a rental that ends on a node offline for over 45 minutes costs 24 hours of its price, taken from later rent. Idle pay is never touched.','Lium 对节点账单的加减，例如罚款：租约在离线超过 45 分钟的节点上结束，扣 24 小时的租金，从之后的租金里扣。空闲补助不受影响。')],
 income:[T('Income','收入'),T('Rental fees, idle pay, rented extra and adjustments over the days you chose, on your own clock. What Lium has booked counts as it is; what it has not settled yet (today, and the days it is still settling) is estimated from the leases and the idle time and marked ≈, and Lium\'s own figure replaces the estimate once the day settles.','所选日子（按你的本地时间）里的租金、空闲补助、出租奖励和调整项。Lium 已记账的部分按账单计；尚未结算的部分（今天，以及 Lium 还在结算的日子）按租约和空闲时长估算，标 ≈，结算后换成 Lium 的实际金额。')],
 recorded:[T('Booked by Lium','Lium 已记账'),T('What Lium\'s ledger has booked so far: rental fees, settled rewards and adjustments. Estimates for what is not settled yet are not in it. This is the ledger, not a payout balance.','Lium 账单目前已记下的金额：租金、已结算的奖励和调整项，不含尚未结算部分的估算。这是账单记录，不等于已到账金额。')],
 net:[T('Net (est.)','净收益（估算）'),T('The income (what Lium recorded, plus an estimate for what it has not settled yet, marked ≈) minus the electricity for the same days: metered where the service meters each host, otherwise estimated from the GPUs\' current draw. The cost beside it says which.','收入（Lium 已记录的部分，加上尚未结算部分的估算，标 ≈）减去同一段时间的电费：服务有每台主机的实测电量时用实测，否则按显卡当前功耗估算。旁边的电费会标明是哪一种。')],
 split:[T('Per-GPU split','按卡分摊'),T('Lium settles per host and day, never per GPU. On a host with several GPUs each figure is that card\'s share: rent in proportion to its own lease time × lease rate, rewards in proportion to its rented or free time, adjustments equally. The cards always add up to the host ledger. A single-GPU host needs no split. History starts the day per-GPU tracking began.','Lium 按主机、按天结算，没有每张卡的数字。多卡主机上，每张卡的金额是分摊出来的：租金按它自己的租约时长 × 单价的比例分，奖励按它出租或空闲的时长分，调整项平分。各卡相加始终等于主机账单。单卡主机不需要分摊。历史从开始按卡追踪那天算起。')],
 even:[T('Equal split','均分'),T('Part of this day had no matching lease record, so that part was divided equally between the host\'s cards.','这一天有金额找不到对应的租约记录，这部分在主机的各张卡之间平均分配。')],
 hours:[T('Rented time','出租时长'),T('How long this card was under a lease, from lease samples taken every 5 minutes. Time with no valid sample is left out.','这张卡处于出租状态的时间，来自每 5 分钟一次的租约采样。没有有效采样的时间不计入。')],
 kwh:[T('Energy','耗电'),T('Where the service meters the host: the card\'s share of the host\'s energy at the wall (see Per-GPU electricity). Otherwise the card\'s own power reading, added up once a minute; where readings are missing, the gap is filled at the metered average and the figure is marked ≈.','服务有这台主机的实测电量时：这张卡分到的整机耗电（见「每卡电费分摊」）。否则是这张卡自己的功耗读数，每分钟累计一次；缺少读数的时间按已计量部分的平均功耗补足，数字前标 ≈。')],
 wall:[T('Power at the wall','整机功耗'),T('What a host takes from the socket: its GPUs and CPU, read from the hardware\'s own counters, the rest of the host from the settings, and the power supply\'s loss on all of it.','主机从插座取的总功率：显卡和 CPU 来自硬件自带的计数器，主机其他部分按电价设置里填的瓦数，再加上电源在这些用电上的损耗。')],
 rest:[T('Rest of host','其他部分'),T('Board, memory, fans and drives. They have no counter, so their draw is the figure in the settings.','主板、内存、风扇、硬盘等。它们没有计数器，功耗按电价设置里填的数字估算。')],
 loss:[T('PSU loss','电源损耗'),T('Power lost as heat in the power supply: host power × (1/efficiency − 1).','电源转换时变成热量损失的电：主机用电 × (1/效率 − 1)。')],
 avg:[T('Monthly average price','月平均电价'),T('Every hour is priced at one price: the electricity bill\'s energy charges divided by the kWh it billed. Fixed monthly fees are left out. Enter a new bill in the settings and the average follows.','每个小时都按同一个电价：电费账单的电费金额 ÷ 账单用电量（kWh），不含每月固定费用。在电价设置里填入新账单，平均价会自动更新。')],
 tou:[T('Time-of-use price','分时电价'),T('Each hour is priced at the period in force at its start, on the tariff\'s own clock. Hours outside every period use the default price.','每个小时按它开始时（按电价时区的钟点）所在的时段计价，不在任何时段内的小时按默认电价。')],
 power:[T('Power cost (metered)','电费（实测）'),T('Each host\'s energy at the wall, hour by hour, each hour at its own price. The service adds it up by UTC day, as Lium\'s ledger; on this page each UTC day goes into your own days by the hours it covers. Where a counter reading is missing, that part is estimated from the power reading.','每台主机每小时的整机耗电，各按那一小时的电价计价。服务按 UTC 日相加，与 Lium 账单一致；本页再把每个 UTC 日按它覆盖的时段计入你的本地日子。计数器读数缺失的部分，按功耗读数估算。')],
 cardpower:[T('Per-GPU electricity','每卡电费分摊'),T('Each card carries its own GPU energy plus 1/N of the host\'s CPU, rest and power-supply loss (N: the host\'s cards). The host\'s cost for the day, priced hour by hour, is shared in that proportion, so the cards add up to the host.','每张卡计入自己的显卡耗电，加上主机 CPU、其他部分和电源损耗的 1/N（N 为这台主机的显卡数）。主机当天逐小时计价的电费按这个比例分给各卡，所以各卡相加等于主机电费。')],
 leasepower:[T('Electricity of a rental','每单电费'),T('From the start of a rental to its latest reading: the card\'s own energy, 1/N of the CPU\'s and of the rest of the host, and the power-supply loss, each hour at its own price. Rent is the lease rate × the time × 95% (Lium keeps 5% of rent): a guide, not the ledger.','从租约开始到最近一次读数：这张卡自己的耗电、CPU 和主机其他部分的 1/N，再加电源损耗，每小时按当时电价计价。租金 = 租约单价 × 时长 × 95%（Lium 收取租金的 5%），仅供参考，不是账单。')],
 est:[T('Earned so far (est.)','本次已赚（估算）'),T('Your share of this lease\'s rent up to the latest reading: elapsed time × the lease rate × 95% (Lium keeps 5% of rent). It is a guide only and is never added to the ledger totals, so nothing is counted twice.','这笔租约到最近一次读数为止你分到的租金：已运行时长 × 租约单价 × 95%（Lium 收取租金的 5%）。只作参考，不加进账单合计，所以不会重复计算。')],
 pearl:[T('Lium default job','Lium 默认任务'),T('With no renter, Lium runs its own default job on the GPU (here: Pearl) and pays idle pay for those hours. The idle pay is your income, not what the job mines. A rental stops the job at once.','没有租客时，Lium 在显卡上运行它自己的默认任务（这里是 Pearl），并按空闲小时发空闲补助。你的收入是这笔补助，不是任务挖出的币。一有租客，任务马上停止。')],
 standby:[T('Standby','待机'),T('Neither rented nor mining Pearl.','既没有出租，也没有在挖 Pearl。')],
 mining:[T('Mining','挖矿'),T('The time a GPU had no renter and was mining: Lium\'s default Pearl job (with idle pay) and a job on your own pool alike. Any other project mined later counts here too.','显卡没有租客、在挖矿的时间：Lium 默认的 Pearl 任务（有空闲补助）和你自己矿池的任务都算在这里。以后挖别的项目也归到这一类。')],
 nojob:[T('Standby','待机'),T('The time a GPU had no renter and no job running, from the reading each minute. Recorded since 2026-12-21: earlier time without a renter all counts as mining.','显卡没有租客、也没有任务在跑的时间，按每分钟的读数记录。从 2026-12-21 起记录：更早的无租客时间都算在挖矿里。')],
 norecord:[T('No record','无记录'),T('Time with no readings from a card after its first one: the machine was off, offline, or its monitoring was not running. The hours before a newly added machine\'s first reading are not counted.','显卡有了第一次读数之后、没有读数的时间：机器关机、断网，或监控没有运行。新加入的机器在第一次读数之前的时间不算在内。')],
 lock:[T('Idle clock lock','空闲锁频'),T('While a GPU mines Pearl, the guard locks its memory to 810 MHz and caps the core clock to cut power. Both locks are released when a rental order arrives.','显卡挖 Pearl 时，锁频服务把显存锁在 810 MHz 并限制核心频率，以降低功耗。接到租约时会解除这两种锁。')],
 clock:[T('Memory clock','显存频率'),T('810 MHz means the idle clock lock is on: the card is mining Pearl at reduced power. Wide screens add a shield beside it. A rented card runs unlocked at its normal clock.','显示 810 MHz 时，空闲锁频正在生效：这张卡在低功耗挖 Pearl（宽屏上旁边有盾牌图标）。出租中的卡不上锁，按正常频率运行。')],
 nowrate:[T('Net per hour now','现在每小时净赚'),T('What the fleet earns this hour: each rented card at 95% of its lease rate (Lium keeps 5% of rent), each other card at its Pearl idle pay (its average per idle hour on settled days), less the electricity the hosts draw now. "≈" marks a lease whose rate is not known yet, counted at the asking price, or a card with no settled idle hour of its own yet, counted at its host\'s (or its model\'s) average idle pay, or a rate from days whose idle time was not all on record. When the hour comes out below zero it says "Losing per hour now": the income this hour is below what the hosts draw in electricity. With nothing rented the only income is Pearl idle pay, so a small loss then is normal; the days with rentals are what the earnings panel adds up.','这一小时整个机队赚多少：在租的卡按租约单价的 95%（Lium 收取租金的 5%），其余的卡按 空闲补助（已结算日每空闲小时的平均值），再减去主机现在的电费。「≈」表示有租约单价暂时未知，按挂牌价计；或有显卡还没有自己已结算的空闲小时，按这台主机（或同型号）的平均补助计，或单价来自空闲时间记录不完整的日子。结果低于零时显示「现在每小时亏损」：这一小时的收入低于主机此刻的电费。没有出租时收入只有 空闲补助，这时小亏属于正常；有出租的日子赚多少，看收益面板的合计。')],
 pearlday:[T('Idle pay','空闲补助'),T('Lium\'s pay for the card\'s idle hours while it ran the Pearl default job, at a rate set by GPU model and tier. Under it: that day\'s pay per idle hour. On a multi-GPU host each card gets the host\'s pay in proportion to its idle hours.','显卡空闲、跑 Pearl 默认任务时 Lium 发的补助，单价由显卡型号和档位决定。下方小字是当天每个空闲小时的金额。多卡主机按每张卡的空闲小时分摊。')],
 pearlcard:[T('Idle pay','空闲补助'),T('Lium\'s subsidy this card received per idle hour (while it ran the limited Pearl default job) on its last 3 settled days. "After fee and power" takes off Lium\'s 5% payout fee and this card\'s electricity now: its own draw plus an equal share of the rest of the host. Lium settles a node as a whole, so cards in one host usually show the same rate. A card with no settled idle hour of its own yet shows its host\'s average (or, where the host has none, the same model\'s on your other hosts), marked ≈, as is a rate from days whose idle time was not all on record.','这张卡最近 3 个已结算日、每个空闲小时（跑限频的 Pearl 默认任务时）实际拿到的 Lium 补助。「扣费后」再减去 Lium 的 5% 付款手续费和这张卡现在的电费：它自己的功耗加上主机其余部分平均分摊的一份。Lium 按节点整体结算，所以同一台主机的几张卡通常是同一个单价。还没有自己已结算空闲小时的显卡显示这台主机的平均值（主机也没有时，用你其他主机上同型号显卡的平均），前面标「≈」；按不完整的空闲时间算出的单价也标「≈」。')],
 ownjob:[T('Own pool estimate','矿池预估'),T('With no renter, this host mines Pearl for your own pool account, not Lium\'s paid default job, so Lium pays no idle subsidy for these hours. The figure is your pool\'s day estimate from its last 30 minutes of hashrate, split evenly over the cards mining now: an estimate, not a payment.','没有租客时，这台主机挖的 Pearl 进你自己的矿池账户，不是 Lium 付补助的默认任务，所以这段时间 Lium 不付空闲补助。数字是矿池按近 30 分钟算力估的日收益，平均分到正在挖矿的显卡上，是预估，不是到账。')],
 pearlpay:[T('Idle pay','空闲补助'),T('With no renter, Lium runs its default job on the card (Pearl mining at limited clocks) and pays a subsidy for the idle hours: that idle pay is the income, not the mined Pearl. A host\'s card shows it as a rate: what one of its GPUs actually received per idle hour on the host\'s last 3 settled days. A new host shows "Settling" until its first day settles; a GPU without settled idle hours of its own is counted at its host\'s average.','没有租客时，Lium 让显卡跑限频的 Pearl 默认任务，并按空闲小时给补助——收入来自这笔平台补助，不是挖出的 Pearl。主机卡片上显示为单价：这台主机最近 3 个已结算日里，每张显卡每个空闲小时实际拿到的补助。新主机在第一天结算前显示「待结算」；还没有自己已结算空闲小时的显卡，按这台主机的平均值计。')],
 ask:[T('Asking price','当前挂牌'),T('The hourly price per GPU a new renter pays now. Leases already running keep their own rate.','新租客现在租用时，每张显卡每小时的价格。已在运行的租约仍按各自的单价。')],
 eligible:[T('Idle pay status','空闲补助资格'),T('Whether this host currently qualifies for idle pay. While every card is rented it earns rent instead, so no idle pay is the normal state then.','这台主机目前是否符合领取空闲补助的条件。显卡全部出租时赚的是租金，这时不计空闲补助属于正常。')],
 guard:[T('Guard service','锁频服务'),T('The program on the host that sets and releases the clock locks.','主机上负责设锁和解锁的程序。')],
 marker:[T('Memory lock marker','显存锁定标记'),T('A marker the guard leaves while a card is locked. Expect Present while mining Pearl and Absent on a rented card.','锁频服务设锁时留下的标记。挖 Pearl 时应为「有锁」，出租中的卡应为「无锁」。')],
 created:[T('Order created','平台创建'),T('When the platform created this rental order.','平台创建这笔租约的时间。')],
 release:[T('Release after order','接单后解除锁定'),T('Seconds from order creation until this card\'s clock locks were released.','从平台创建租约，到这张卡解除频率锁所用的秒数。')],
 pod:[T('Pod after order','接单后容器启动'),T('Seconds from order creation until the renter\'s container started.','从平台创建租约，到租客容器启动所用的秒数。')],
 handoff:[T('Rental handoff','租约切换'),T('A log of lock, release and platform-check events. Platform checks are included, so a release on its own does not confirm a rental.','设锁、解锁和平台检查的记录。其中也包含平台自检，所以单独一条解锁记录不能证明发生了出租。')],
 range:[T('New lease range','新租约区间'),T('The lowest and highest price auto pricing may set. Only new leases are affected.','自动调价可以设定的最低价和最高价。只影响新租约。')],
 replay:[T('Replay matched','重算一致'),T('The decision was recomputed from the saved inputs and came out the same.','用保存的数据把这次决定重新算了一遍，结果相同。')],
 market:[T('Market price','市场价格'),T('What the other listings of this model ask, in this host\'s own tier (Secure or Spot), your own left out. Comparable: the minimum GPUs per rental, memory, disk, network and reliability all meet the bar, in every region (a host whose pricing program is older: North America alone when it has enough of them). Green is their median ask, blue the cheapest one free to rent at the time, the violet dashes your ask now. The curve shows the median as one smooth line with its highest and lowest point marked. Point at the chart (on a phone: tap it or slide along it) to read the prices of that time; click for each reading. The kind of chart is chosen at the top of the page. Under the chart: where your ask stands among the listings now, the suggested price and why, and the Spot prices Secure hosts offer on the side.','这台主机所在档位（Secure 或 Spot）同型号其他挂牌的报价，不含你自己的挂牌。可比 = 每单最少显卡数、内存、硬盘、网络、可靠性都达标，不分地区（定价程序还没更新的主机：北美够多时只看北美）。绿色是它们的中位价，蓝色是当时最便宜的空闲挂牌，紫色虚线是你现在的挂牌价。曲线图把中位价画成一条平滑的线，并标出最高和最低点。鼠标移到图上（手机上点一下或左右滑动）可以看当时的各个价格；点击查看每次采样。图表类型在页面上方选择。图下：你的挂牌在现在这些挂牌里的位置、建议价和理由、Secure 主机附带的 Spot 价。')],
 yesterday:[T('Prior day median','昨日中位数'),T('The median of market readings from the full day before the pricing reference. 6/6 means all 6 expected readings arrived.','调价基准的前一个完整日里，市场报价的中位数。「6/6」表示应有的 6 次读数都已取得。')],
 morning:[T('Morning median','今日调价前中位数'),T('The median of readings taken on the reference day before the 13:00 ET review. 4 are expected.','基准日当天、美东 13:00 评估之前的市场报价中位数，应有 4 次读数。')],
 available:[T('Available median at review','调价时可租中位数'),T('The median asking price of comparable hosts that were available to rent at review time, and how many there were.','评估时市场上可租的同类主机报价的中位数，以及这些主机的数量。')],
 share:[T('Rental share lower bound','出租率下限'),T('The share of the last 7 days this host was confirmed rented. Unsampled time counts as not rented, so the true figure may be higher.','近 7 天里确认处于出租状态的时间占比。没有采样到的时间按未出租计算，所以实际可能更高。')],
 coverage:[T('Observation coverage','有效采样覆盖'),T('The share of the last 7 days with valid readings.','近 7 天里取得有效读数的时间占比。')],
 wait:[T('Median rebooking wait','再出租等待中位数'),T('The typical gap between one rental ending and the next one starting.','一笔租约结束到下一笔开始，中间等待时间的中位数。')],
 alltime:[T('Lium all-time settled','Lium 累计已结算'),T('Lium\'s own running total of rental fees and idle pay for the whole account. It only counts days Lium has finished settling, so it is usually a day or two behind the day-by-day figures on this page. Payouts do not reduce it, and it is not a balance.','Lium 自己统计的整个账户的租金和空闲补助累计。只包含 Lium 已经结算完的日子，所以通常比本页按天的数字晚一两天。它不会因为提现而减少，也不是账户余额。')],
 waits:[T('Completed waits','再出租次数'),T('How many times the host was rented again after a rental ended, within the window.','这段时间内，退租后再次租出的次数。')]})
const hint=(name,text)=>`<button type="button" class="hint" data-hint="${e(text)}" data-name="${e(name)}" aria-label="${e(name+(cjk()?'：':': ')+text)}">${I('info',14)}</button>`
const tipFor=k=>hint(...notes()[k].map(s=>k==='pearlcard'?feeWords(s):s))
// A term's note with today's figures on its first lines (the tip keeps line breaks): what a card would otherwise say in small print.
const tipWith=(k,lines)=>{const [name,text]=notes()[k],top=lines.filter(Boolean).map(x=>x[0].toUpperCase()+x.slice(1));return hint(name,(top.length?top.join('\n')+'\n\n':'')+text)}
const fields=['rent','idle','extra','adj']
const amount=r=>sum(fields,k=>r.pending&&['idle','extra'].includes(k)?0:r[k])
const total=(rows,k)=>sum(rows,r=>r.pending&&['idle','extra'].includes(k)?0:r[k])
// One ledger day of the fictional fleet: host i, k days ago. Today's rent grows with the part of the UTC day gone by, as Lium's does,
// so just after UTC midnight a few minutes do not carry most of a day's rent (the 1-day chart put about $6 on its first hour).
const demoDay=(time,i,k)=>({date:day(time-86400*k),
 rent:((i?2:4)+[.9,3.2,1.8,2.65,.55,1.34,.24,2.1][(k+i)%8])*(k===0?(((time%86400)+86400)%86400)/86400:1),
 adj:0,idle:k===0?null:.52+.15*((k+i)%4),extra:k===0?null:.13,pending:k<2||k===4||k===5,...((k===4||k===5)&&{node:false})})
// Fictional per-card history in the shape the private service returns: a month by day, and every month in total.
function demoCards(time,hosts){
 const days=[],months=new Map()
 hosts.forEach((h,host)=>h.cards.forEach((c,index)=>{
  const n=h.cards.length
  for(let k=0;k<140;k++){
   const line=demoDay(time,host,k),span=k?86400:time%86400
   // The share of the day each card spent rented. The host's rent and rewards follow those hours.
   const busy=h.cards.map((_,j)=>.3+.3*Math.sin(k*.9+j*2+host)**2+(j?0:.22))
   const rented=Math.round(span*busy[index]),even=n>1&&k%23===9
   const part=(v,w,all)=>!N(v)?null:n===1?v:even?v/n:v*w/all
   const r={host,id:c.id,name:c.name,label:c.label,date:line.date,rent:part(line.rent,busy[index],sum(busy,x=>x)),
    idle:part(line.idle,1-busy[index],sum(busy,x=>1-x)),extra:part(line.extra,busy[index],sum(busy,x=>x)),adj:0,
    rented,free:span-rented,basis:n===1?'sole':even?'even':'time',pending:line.pending,
    wh:(rented*(host?232:288)+(span-rented)*(host?151:174))/3600,metered:span,span}
   if(k<32)days.push(r)
   const key=host+c.id+line.date.slice(0,7)
   const m=months.get(key)||{host,id:c.id,name:c.name,label:c.label,month:line.date.slice(0,7),days:0,rent:0,idle:0,extra:0,adj:0,pending:0,even:0,rented:0,free:0,wh:0,metered:0,span:0}
   for(const f of ['rent','adj','rented','free','wh','metered','span'])m[f]+=r[f]||0
   for(const f of ['idle','extra'])m[f]+=r.pending?0:r[f]||0
   m.days++;m.pending+=r.pending?1:0;m.even+=even?1:0
   months.set(key,m)
  }
 }))
 const order=(a,b)=>a.host-b.host||a.id.localeCompare(b.id)
 return {days:days.sort((a,b)=>b.date.localeCompare(a.date)||order(a,b)),months:[...months.values()].sort((a,b)=>b.month.localeCompare(a.month)||order(a,b))}
}
// ---- Electricity: what each host draws and what it costs ----
// The service meters the GPUs and the CPU from the hardware's own counters, takes the rest of each host (board, memory,
// fans, drives) from the owner's settings, adds the power supply's loss, and prices every hour at the time-of-use price
// in force at its start. The page adds its figures up and shares a host's cost out between its cards. It never sets a price.
// The service names the two hosts by tag in its energy rows: 'a' is the first host, 'b' the second.
// The service's host slots, in its order: a and b, then the hosts added from the dashboard (owner, 2026-12-19).
let TAGS=['a','b','c','d','e','f']
// With more than two hosts the answer names each one's slot (tags), in the order of its hosts: a slot handed out and never used
// leaves a gap.
const tagsOf=next=>Array.isArray(next.tags)&&next.tags.length>=next.hosts.length&&next.tags.every(t=>typeof t==='string'&&/^[a-f]$/.test(t))&&new Set(next.tags).size===next.tags.length?next.tags:['a','b','c','d','e','f']
const minuteOf=v=>+v.slice(0,2)*60+ +v.slice(3)
const tariffs=new WeakMap()
// The price of a moment (epoch seconds) under a tariff, worked out as the service does: the first band that holds at the
// moment's local weekday, month and time of day in the tariff's own zone gives it, otherwise the default. A band whose end
// is before its start runs past midnight.
// The bill's average: its energy charges over its kWh, to a hundredth of a cent, as the service works it out.
const billRate=b=>Math.round(b.usd/b.kwh*1e4)/1e4
function tariff(s){
 let f=tariffs.get(s)
 if(f)return f
 if(s.bill){const r={band:null,rate:billRate(s.bill)};f=()=>r;tariffs.set(s,f);return f}
 // A zone this browser does not know, or price periods it cannot read, leave every hour at the default price rather than
 // stopping the page.
 let fmt,bands
 try{
  fmt=new Intl.DateTimeFormat('en-US',{timeZone:s.tz,weekday:'short',month:'numeric',hour:'numeric',minute:'numeric',hourCycle:'h23'})
  bands=s.rates.bands.map(b=>({...b,low:minuteOf(b.from),high:minuteOf(b.to)}))
 }catch{const r={band:null,rate:s.rates?.default};f=()=>r;tariffs.set(s,f);return f}
 const known=new Map()
 f=t=>{
  let r=known.get(t)
  if(r)return r
  const p=Object.fromEntries(fmt.formatToParts(new Date(t*1000)).map(x=>[x.type,x.value]))
  const weekend=p.weekday==='Sat'||p.weekday==='Sun',m=(+p.hour%24)*60+ +p.minute,month=+p.month
  const i=bands.findIndex(b=>(b.days==='all'||(b.days==='weekends')===weekend)&&(!b.months||b.months.includes(month))&&(b.low<b.high?m>=b.low&&m<b.high:m>=b.low||m<b.high))
  r=i<0?{band:null,rate:s.rates.default}:{band:i,rate:bands[i].rate}
  if(known.size<4000)known.set(t,r)
  return r
 }
 tariffs.set(s,f)
 return f
}
const monthName=m=>zh?m+' 月':lng==='en'?['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][m-1]:new Intl.DateTimeFormat(lng,{month:'short',timeZone:'UTC'}).format(Date.UTC(2026,m-1,15))
// Months as runs, one over the new year included: 6–9 月, 10 月–5 月. Every month, or none named, says nothing.
function monthsText(list){
 if(!list?.length||list.length>=12)return ''
 const has=new Set(list),next=m=>m%12+1,runs=[]
 for(const m of list){
  if(has.has((m+10)%12+1))continue
  let end=m
  while(has.has(next(end)))end=next(end)
  runs.push(m===end?monthName(m):zh&&m<end?m+'–'+end+' 月':monthName(m)+'–'+monthName(end))
 }
 return runs.join(T(', ','、'))
}
const dayKinds=()=>({all:T('Every day','每天'),weekdays:T('Weekdays','工作日'),weekends:T('Weekends','周末')})
// A period of the tariff, named by its price against the default price: peak above it, off-peak below it, standard at it.
function periodName(s,band){
 if(s.bill)return T('Monthly average','月平均')
 const b=band===null||band===undefined?null:s.rates.bands[band]
 if(!b)return T('Standard','平段')
 const months=monthsText(b.months)
 return (b.rate>s.rates.default?T('Peak','高峰'):b.rate<s.rates.default?T('Off-peak','低谷'):T('Standard','平段'))+(months?' · '+months:'')
}
// The bill an average comes from, in one line: amounts, the price they give and the bill's dates when known.
const billDate=d=>typeof d==='string'?d.slice(5).replace('-','/'):''
const billLine=b=>T(`Electricity bill${b.from&&b.to?' '+billDate(b.from)+'–'+billDate(b.to):''}: ${usd(b.usd)} ÷ ${num(b.kwh,2,' kWh')} = <b>${perKwh(billRate(b))}/kWh</b>. Every hour is priced at this average, so the cost does not jump between hours.`,
 `电费账单${b.from&&b.to?' '+billDate(b.from)+'–'+billDate(b.to):''}：${usd(b.usd)} ÷ ${num(b.kwh,2,' kWh')} = <b>${perKwh(billRate(b))}/kWh</b>。每小时都按这个平均电价计价，电费不会随时段跳动。`)
const bandHours=b=>b?dayKinds()[b.days]+' '+b.from+'–'+b.to:T('All other hours','其余时间')
// When the period in force at t next changes, looking a quarter of an hour at a time up to eight days ahead. null: never.
let until={}
function nextChange(s,t){
 const at=Math.floor(t/900)
 if(until.s===s&&until.at===at)return until.v
 const f=tariff(s),now=f(t).band
 let v=null
 for(let q=(at+1)*900;q<=t+8*86400;q+=900)if(f(q).band!==now){v=q;break}
 until={s,at,v}
 return v
}
// A moment on the reader's clock: the time, with the date when it is not today.
const hm=t=>{const d=new Date(t*1000),n=new Date(data.time*1000);return (d.toDateString()===n.toDateString()?'':pad(d.getMonth()+1)+'-'+pad(d.getDate())+' ')+pad(d.getHours())+':'+pad(d.getMinutes())}
// What the given hosts draw at the wall now, by part, from the service's power_now. null when no host says.
function drawNow(list){
 const now=list.map(h=>h.power_now).filter(p=>N(p?.wall_w))
 if(!now.length)return null
 const add=k=>sum(now,p=>p[k]),cpu=now.some(p=>N(p.cpu_w))
 return {gpu:add('gpu_w'),cpu:cpu?add('cpu_w'):null,rest:add('rest_w'),loss:add('loss_w'),wall:add('wall_w'),hourly:sum(now,p=>p.wall_w/1000*p.rate),rate:now[0].rate,missing:list.length-now.length}
}
// One host's metered UTC day from the full answer, or null.
const dayIndex=new WeakMap()
function powerDay(i,date){
 const p=data.power
 if(!p||!N(i))return null
 let m=dayIndex.get(p)
 if(!m){m=new Map();for(const d of p.days||[])if(d&&Array.isArray(d.parts))m.set(d.tag+' '+d.day,d);dayIndex.set(p,m)}
 return m.get(TAGS[i]+' '+date)||null
}
const insideWh=d=>sum(d.parts,p=>p.wh)+d.rest_wh
const wallWh=d=>insideWh(d)+d.loss_wh
// Lium pays out in USDT less a 5% conversion fee (its payout rules; the owner's received amounts match it to the cent). Every net
// on this page is after it: income − fee − electricity. The fee is taken from what is paid out, so an amount below zero has none.
let FEE=.05,feeKnown=true
const feeTag=()=>feeKnown?+(FEE*100).toFixed(2)+'%':T('not known','未知'),feeOf=c=>c>0?Math.round(c*FEE):0,afterFee=v=>v*(1-FEE)
// The fee comes off a payout, not off each card's day: every total's fee is 5% of its own income (half up, tot()). Rows shown
// under a total take the total's fee shared out by the largest remainder of each one's own 5% (fitFees), so they add up to it to
// the cent and each is within a cent of its own 5% (owner, 2026-12-19: the numbers must be right under every filter; before,
// each card's day was rounded on its own and a week's fee could come out a cent or two off 5% of the week's income).
// rows: {income, cost, fee, net} in cents (changed in place: fee, and net where the cost is known). want: the total's fee.
// Own-pool mining (pool, part of idle income) is paid by the pool, not by Lium: no Lium fee is taken from it.
function fitFees(rows,want){
 const x=rows.map(r=>N(r.income)&&r.income-(r.pool||0)>0?(r.income-(r.pool||0))*FEE:0),f=x.map(v=>Math.floor(v+1e-9))
 let left=want-f.reduce((a,b)=>a+b,0)
 const by=x.map((v,j)=>j).sort((a,b)=>(x[b]-f[b])-(x[a]-f[a])||x[b]-x[a])
 for(let k=0;left>0&&rows.length;k=(k+1)%rows.length){f[by[k]]++;left--}
 for(let k=by.length-1;left<0&&k>=0;k--)if(f[by[k]]>0){f[by[k]]--;left++}
 rows.forEach((r,j)=>{r.fee=f[j];if(N(r.cost)&&N(r.net))r.net=r.income-r.fee-r.cost})
 return rows
}
// Lium keeps 5% of each rental payment (docs.lium.io/providers/rewards/rental-fees): its rent figures are already the provider's
// 95%, so a lease's rate (what the renter pays) is worth SHARE of it to the owner wherever rent is worked out from a lease.
const SHARE=.95
// A card its host no longer has (swapped out or taken out): it has day rows, while the host reports other cards now.
const pastCard=(i,id)=>{const h=data.hosts[i];return !!id&&!!h?.cards?.length&&!h.cards.some(c=>c.id===id)}
const pastOn=(i,date)=>(data.gpus?.days||[]).filter(r=>r.host===i&&r.date===date&&pastCard(i,r.id))
// A host's metered days, averaged per second: its GPUs' energy, everything inside the case, at the wall, and the cost.
const splits=new WeakMap()
function avgSplit(i){
 const p=data.power
 if(!p||!N(i))return null
 let m=splits.get(p)
 if(!m){m=new Map();splits.set(p,m)}
 if(!m.has(i)){
  let gpu=0,inside=0,wall=0,cost=0,secs=0
  for(const d of p.days){
   if(d.tag!==TAGS[i])continue
   const s=meteredSecs(d)
   if(s<600)continue
   gpu+=sum(d.parts.filter(x=>x.part!=='cpu'),x=>x.wh);inside+=insideWh(d);wall+=wallWh(d);cost+=d.cost;secs+=s
  }
  m.set(i,secs>=3600&&wall>0&&inside>0?{gpu:gpu/secs,inside:inside/secs,wall:wall/secs,cost:cost/secs}:null)
 }
 return m.get(i)
}
// What a host drew per second while it still had cards it has no longer, with no wall meter on it then (owner, 2026-12-18: the
// RTX 5070 Ti's days were filled in at the PRO 4500's average): those cards' own GPU readings (that day's, else their average)
// in place of the present GPUs' metered average; the CPU and the rest of the host at their metered average; the power supply's loss
// at the metered ratio; priced at the metered average. An estimate. null with nothing to go by.
function oldRate(i,old){
 const a=avgSplit(i)
 if(!a)return null
 let gpu=0
 for(const r of old){
  const rows=(data.gpus?.days||[]).filter(x=>x.host===i&&x.id===r.id&&N(x.metered)&&x.metered>0&&N(x.wh)),s=sum(rows,x=>x.metered)
  const v=N(r.metered)&&r.metered>=3600&&N(r.wh)?r.wh/r.metered:s>=3600?sum(rows,x=>x.wh)/s:null
  if(!N(v))return null
  gpu+=v
 }
 const wall=Math.max(0,a.inside-a.gpu+gpu)*a.wall/a.inside
 return {wh:wall,cost:wall*a.cost/a.wall}
}
// When a host's present cards took over from the ones it had: the end of its old cards' last day with readings (the whole day
// without). null: the host has had no other card.
function eraStart(i){
 const old=(data.gpus?.days||[]).filter(r=>r.host===i&&pastCard(i,r.id))
 if(!old.length)return null
 const last=old.reduce((m,r)=>r.date>m?r.date:m,''),t=Math.max(0,...old.filter(r=>r.date===last).map(r=>N(r.metered)?r.metered:0))
 return Date.parse(last+'T00:00:00Z')/1000+(t>0?Math.min(86400,t):86400)
}
// A card swap (owner, 2026-12-18): a host that changes to another model gets a new Lium node, and the host adds the old node's
// ledger to the new one's by date. Its split of those days then gives the new card all of them, even those before it was fitted,
// and leaves the old card's days with no money. This puts each day back on the card that was in the host: a day the present
// cards have no time on (no lease sample, no reading) goes to the old card; the day of the swap is shared by each card's time in
// the host that day, its rent to the one that was rented (basis 'swap': shared, marked ≈ where shown). A day whose old card has
// money already (a split that knows the nodes) is left as it is. The month rows of those days move with them.
const MONEY=['rent','idle','extra','adj']
function swapDays(g,hs){
 if(!g||g.swapped||!Array.isArray(g.days)||!Array.isArray(hs))return
 g.swapped=true
 const has=r=>MONEY.some(k=>N(r[k])&&r[k]!==0),time=r=>Math.max(N(r.metered)?r.metered:0,(N(r.rented)?r.rented:0)+(N(r.free)?r.free:0))
 hs.forEach((h,i)=>{
  const now=new Set((h?.cards||[]).map(c=>c.id).filter(Boolean))
  if(!now.size)return
  const mine=g.days.filter(r=>r.host===i)
  for(const date of new Set(mine.map(r=>r.date))){
   const day=mine.filter(r=>r.date===date),cur=day.filter(r=>now.has(r.id)),old=day.filter(r=>r.id&&!now.has(r.id))
   if(!cur.length||!old.length||old.some(has)||!cur.some(has))continue
   const ct=sum(cur,time),ot=sum(old,time)
   if(ct>0&&!(ot>0))continue
   // The share each field keeps on the present cards: none on a day they were not there; on the day of the swap, by time in the host
   // (rent by rented time, all to the old card when the present one was not rented).
   const crent=sum(cur,r=>N(r.rented)?r.rented:0),keep={}
   for(const k of MONEY)keep[k]=ct<=0?0:(k==='rent'||k==='extra')&&crent<=0?0:ct/(ct+ot)
   const w=old.map(r=>time(r)),ws=sum(w,x=>x),moved={}
   for(const k of MONEY){
    // A figure none of the present cards has yet (rewards still settling) stays unknown on the old card too.
    if(!cur.some(r=>N(r[k]))){moved[k]=0;continue}
    const total=sum(cur,r=>N(r[k])?r[k]:0)
    moved[k]=total*(1-keep[k])
    for(const r of cur)if(N(r[k]))r[k]=keep[k]?r[k]*keep[k]:0
    old.forEach((r,j)=>{r[k]=moved[k]*(ws>0?w[j]/ws:1/old.length)})
   }
   const pending=cur.some(r=>r.pending)
   for(const r of old){r.pending=pending;r.basis=ct>0?'swap':cur[0].basis||'sole'}
   if(ct>0)for(const r of cur)r.basis='swap'
   // A day the present cards were not there at all: their rows carry no money, so the book has no day for them.
   else for(const r of cur)for(const k of MONEY)r[k]=null
   // The month rows: what moved, out of the present cards' month and into the old card's (rewards settling are not in month rows).
   const month=date.slice(0,7),open=pending,rows=g.months||[],mo=id=>rows.find(m=>m.host===i&&m.id===id&&m.month===month)
   const part=k=>(k==='idle'||k==='extra')&&open?0:moved[k]
   const fw=cur.map(r=>sum(MONEY,k=>Math.abs(N(r[k])?r[k]:0))+1),fs=sum(fw,x=>x)
   for(const k of MONEY){
    const v=part(k)
    if(!v)continue
    cur.forEach((r,j)=>{const m=mo(r.id);if(m&&N(m[k]))m[k]-=v*fw[j]/fs})
    old.forEach((r,j)=>{
     let m=mo(r.id)
     if(!m&&Array.isArray(g.months)){m={id:r.id,host:i,month,name:r.name,label:r.label,days:g.days.filter(x=>x.host===i&&x.id===r.id&&x.date.startsWith(month)).length,rent:0,idle:0,extra:0,adj:0,pending:0,even:0,rented:0,free:0,wh:0,metered:0,span:0};g.months.push(m)}
     if(m)m[k]=(N(m[k])?m[k]:0)+v*(ws>0?w[j]/ws:1/old.length)
    })
   }
  }
 })
}
// One card's share of its host's metered day: its own GPU energy and 1/N of the CPU's, the rest's and the loss, N being the
// cards metered that day. The day's cost, priced hour by hour, is shared the same way, so the cards add up to the host.
function cardShare(i,id,date){
 const d=powerDay(i,date)
 if(!d)return null
 const cards=d.parts.filter(p=>p.part!=='cpu'),mine=cards.find(p=>p.part===id)
 if(!mine)return null
 const cpu=d.parts.find(p=>p.part==='cpu'),inside=insideWh(d)
 const f=inside>0?(mine.wh+((cpu?.wh||0)+d.rest_wh)/cards.length)/inside:1/cards.length
 return {wh:wallWh(d)*f,cost:d.cost*f}
}
// The demo's electricity: a fictional tariff with a zone, hours and prices of its own, kept for the visit only.
let demoSettings=null
const demoTariff=()=>({tz:'America/Chicago',rates:{default:.135,bands:[{days:'weekdays',from:'14:00',to:'20:00',months:[6,7,8,9],rate:.228},
 {days:'weekdays',from:'14:00',to:'20:00',months:[1,2,3,4,5,10,11,12],rate:.181}]},base:[70,55],eff:.92,saved:false})
// Fills in the demo's energy under settings s, in the shape the service sends: each day of the fictional cards and a CPU,
// priced hour by hour, the month's rentals (one started and stayed idle, so it cost next to nothing) and what each host draws now.
function demoPower(d,s){
 const price=tariff(s),loss=1/s.eff-1,time=d.time,midnight=time-time%86400,days=[]
 d.hosts.forEach((h,i)=>{
  for(let k=0;k<31;k++){
   const start=midnight-k*86400,span=k?86400:time-start,date=day(start),rows=d.gpus.days.filter(r=>r.host===i&&r.date===date)
   if(!rows.length||span<60)continue
   const parts=[...rows.map(r=>({part:r.id,wh:r.wh,est:k%11===3?r.wh*.04:0,seconds:span})),{part:'cpu',wh:h.cpu.watts*(.9+.1*Math.cos(k))*span/3600,est:0,seconds:span}]
   const inside=sum(parts,p=>p.wh),bands=new Map()
   let cost=0
   for(let t=start;t<start+span;t+=3600){
    const o=Math.min(3600,start+span-t),wall=(inside*o/span+s.base[i]*o/3600)/s.eff,{band,rate}=price(t),b=bands.get(band)||{band,rate,wh:0,cost:0}
    b.wh+=wall;b.cost+=wall*rate/1000;cost+=wall*rate/1000;bands.set(band,b)
   }
   const rest=s.base[i]*span/3600
   days.push({tag:TAGS[i],day:date,parts,rest_wh:rest,loss_wh:(inside+rest)*loss,cost,by_band:[...bands.values()].sort((a,b)=>(a.band??-1)-(b.band??-1))})
  }
  const inside=sum(h.cards,c=>c.watts)+h.cpu.watts+s.base[i]
  // The machine itself, made up like the rest: memory and node disk in GB, what the network carries now in Mbit/s.
  {const mt=[64,128,64,32][i%4],dt=[512,960,480,240][i%4],busy=h.cards.some(c=>c.mode==='rented'),wave=Math.sin(time/420+i*1.7)
   h.sys={mem_used:Math.round(mt*(busy?.42:.18)*(1+.08*wave)*10)/10,mem_total:mt,disk_free:Math.round(dt*(busy?.58:.71)*10)/10,disk_total:dt,up:Math.round((busy?38:1.4)*(1+.35*wave)*100)/100,down:Math.round((busy?12:.6)*(1+.3*Math.cos(time/300+i))*100)/100}}
  h.power_now={gpu_w:sum(h.cards,c=>c.watts),cpu_w:h.cpu.watts,rest_w:s.base[i],loss_w:Math.round(inside*loss*10)/10,wall_w:Math.round(inside/s.eff*10)/10,rate:price(time).rate}
 })
 days.sort((a,b)=>b.day.localeCompare(a.day)||a.tag.localeCompare(b.tag))
 // [host, card, hours since it started, hours, the card's average watts, rate]. The first is the rental running now.
 const leases=[[0,0,4250/3600,4250/3600,286,.31],[1,0,27,13.1,224,.24],[0,0,52,9.5,281,.31],[0,1,98,6.2,27,.31],[0,1,196,22.4,268,.3],[1,0,262,.9,193,.24],[0,0,370,30.2,290,.29]]
 const list=leases.map(([i,j,ago,hours,w,rate])=>{
  const h=d.hosts[i],n=h.cards.length,start=Math.round(time-ago*3600),last=Math.min(time,Math.round(start+hours*3600)),secs=last-start
  const wh=w*secs/3600,share=h.cpu.watts*secs/3600/n,rest=s.base[i]/n
  let cost=0
  for(let t=start;t<last;){const hour=t-t%3600,end=Math.min(last,hour+3600),o=end-t;cost+=((wh+share)*o/secs+rest*o/3600)/s.eff*price(hour).rate/1000;t=end}
  return {tag:TAGS[i],gpu:h.cards[j].id,start,last,wh,share,rest_wh:rest*secs/3600,loss_wh:(wh+share+rest*secs/3600)*loss,cost,rate,earned:rate*secs/3600}
 })
 d.power={settings:s,days,leases:list}
}
// Fictional market readings for the demo (owner, 2026-12-19): seven days by the hour, then six hours to a row, as a newer host
// sends them; the newest review's asks; Spot offers of Secure hosts on the first model; the pricing review's suggestion. The
// first host asks at its floor, a cent under the market, the second a cent under the suggestion.
function demoMarket(time,i,floor){
 const now=Math.floor(time/3600)*3600,base=i?floor+.02:floor
 const hour=t=>{const x=t/3600,w=Math.sin(x/4.5+i)*.008+Math.sin(x/1.6+i*2)*.003+Math.sin(x/31)*.004,mid=+(base+.016+w).toFixed(3)
  const lo=Math.max(floor,+(mid-.012-Math.abs(w)*.5).toFixed(2)),hi=+(mid+.016+Math.abs(w)).toFixed(2)
  return [t,1,lo,hi,Math.min(Math.max(mid,lo),hi),lo,i?6:7,20]}
 const mf=[],f0=Math.floor(time/1200)*1200
 for(let t=f0-86400+1200;t<f0;t+=1200){const r=hour(t);mf.push([t,20,...r.slice(2,7),7])}
 const mh=[]
 for(let t=now-30*86400;t<now;t+=3600){
  if(t>=now-7*86400){mh.push(hour(t));continue}
  if(t%21600===0){const g=Array.from({length:6},(_,j)=>hour(t+j*3600));mh.push([t,6,Math.min(...g.map(x=>x[2])),Math.max(...g.map(x=>x[3])),g[3][4],Math.min(...g.map(x=>x[5])),g[0][6],120])}
 }
 const a=i?[[.26,2,2],[.27,1,1],[.28,2,1],[.3,1,1]]:[[.31,1,1],[.32,2,1],[.33,3,2],[.35,1,1]]
 mh.push([now,1,a[0][0],a.at(-1)[0],i?.27:.33,a[0][0],sum(a,x=>x[1]),7])
 mf.push([f0,20,a[0][0],a.at(-1)[0],i?.27:.33,a[0][0],sum(a,x=>x[1]),3])
 return {mh,mf,mnow:{at:time-150,a,sat:time-1300,s:i?[]:[[.29,1],[.3,2]],north:true},
  loop:{cheapest:a[0][0],comparable:sum(a,x=>x[2]),paid:i?.27:.32,target:i?.25:.31,spread:.01,source:time-150,cutoff:null,share:i?.45:.38,north:true,recent:[]}}
}
function demo(){
 const time=Math.floor(Date.now()/1000)
 const hosts=['RTX 4090','RTX 5080'].map((model,i)=>{
   const floor=i?.24:.31
   const ledger=Array.from({length:30},(_,k)=>demoDay(time,i,k))
   // The second host's card mines Pearl without its lock for a moment: Lium updated its executor and the guard is checking it.
   const cards=Array.from({length:i?1:2},(_,index)=>{
     const ai=!i&&!index
     return {index,label:['NVIDIA','MSI'][index],id:[['7c41e9a2','b03f58d6'],['2e9d07c4']][i][index],name:model,temp:ai?67:i?58:56,mem:ai?10501:i?14001:810,core:ai?2520:i?2617:1785,
       watts:ai?286:i?196:174,cap:ai?450:250,fan:ai?71:i?62:57,load:ai?96:99,used:ai?18562:321,vram:i?16384:24576,
       locked:!ai&&!i,guard:true,guard_note:i?'executor':null,mode:ai?'rented':'pearl',lease:ai?{start:time-4250,rate:floor,running:true,end:time+9*3600+1260}:null}
   })
   // Fictional idle clock settings: the first host's model locks its memory low under a core cap, and its second card has an
   // eco cap of its own; the second host's model picks its memory clock itself. The supported clocks are made up too.
   const sup=i?[[15001,180,3090],[14001,180,3090],[810,180,3090],[405,180,885]]:[[10501,210,3105],[10251,210,3105],[5001,210,3105],[810,210,2520],[405,210,420]]
   for(const c of cards){
    const base=i?{mem:'auto',cap:2400,eco:null,off:0,temp:78}:{mem:810,cap:1800,eco:null,off:0,temp:76},own=!i&&c.index===1,set=own?{...base,cap:1785,eco:1650}:base
    c.clk={n:'gpu'+c.index,set,base,own,eco:false,sup,offr:i?[-1000,1000]:[-500,1000],held:c.locked?{memory:set.mem,core:set.cap,offset:set.off}:null}
   }
   const fanCtl={at:time-2,on:!!i,min:i?60:null,target:i?70:null,gpus:cards.map(c=>({i:c.index,want:i?62:null,by:i?'min':'driver'}))}
   const history=Array.from({length:7},(_,k)=>({at:time-86400*k-2160,action:'hold',reason:'collecting_seven_days_at_current_price',price:floor,ok:true}))
   return {at:time,model,floor,ceiling:floor+.01,price:floor,auto:true,sampling:!i,paid:'paid',online:true,issues:i?[]:['observer'],since:i?{'lock:0':time-140}:{observer:time-95},cpu:{watts:i?38:62,meter:i?412873.2:688102.5},
     ledger,cards,fanCtl,fanSet:true,history,last:history[0],replay:true,reference:{yesterday_samples:6,yesterday_median:floor+.01,morning_samples:4,morning_median:floor+.02},
     peers:8,available:floor+.02,window:{coverage:.96,occupancy_lower_bound:i?.61:.73,median:34,completed_waits:6,longest_open_minutes:32,fresh:true},
     market:Array.from({length:180},(_,k)=>({at:time-(180-k)*14400,price:floor+Math.sin((k-158)/2)*.017,...k>=120&&{secure:{median:+(floor+.04+Math.sin((k-158)/3)*.008).toFixed(3),cheapest:floor+.02,count:i?5:11}}})),
     ...demoMarket(time,i,floor),
     // Fictional listings of the same model in the other tier, Secure: more of them, asking a few cents more.
     tiers:{own:'spot',listed:i?2:6,cross:false,basis:'spot',other:{secure:{listed:i?8:23,count:i?5:11,available:i?4:7,median:floor+.04,cheapest:floor+.02,low:floor+.01,high:floor+(i?.06:.1),north:true}}},
     platform:{tier:'spot',effective:'spot',at:time-40},switch:i?{pricer:true,key:true,at:time-200,spot:{ok:true,why:[]},secure:{ok:true,why:[]}}:{pricer:false,key:false},
     lium:{at:time-40,pause:null,notice:i?{start:time+2*86400+5*3600,end:time+2*86400+6*3600,late:false,removal:false,finished:false}:null},
     observer:i?'running':'off',order:null,events:i?[{at:time-140,event:'reset',label:cards[0].label,id:cards[0].id},{at:time-141,event:'probe'}]:[{at:time-83,event:'lock',label:cards.at(-1).label,id:cards.at(-1).id},{at:time-101,event:'reset',label:cards.at(-1).label,id:cards.at(-1).id},{at:time-102,event:'probe'}]}
 })
 // One fictional problem, one condition still putting itself right (seen 95 s ago, so not raised yet), and a short repair log,
 // so a visitor sees how a fix is ordered and followed.
 const orders=[{id:3,host:0,action:'observer',state:'sent',created:time-95,done:null,note:null},
  {id:2,host:0,action:'relock',state:'failed',created:time-17400,done:time-17352,note:'rented'},
  {id:1,host:1,action:'telemetry',state:'done',created:time-33100,done:time-33046,note:'done'}]
 // Fictional all-time totals, as Lium would give them for the account: everything through yesterday.
 // Like Lium's own: only days that have finished settling.
 const done=hosts.flatMap(h=>h.ledger.filter(r=>!r.pending)),alltime={rent:sum(done,r=>r.rent),idle:sum(done,r=>r.idle)}
 for(const h of hosts)h.alltime=alltime
 // Fictional 48 hours: the first host's first card was rented twice and is rented now, the others mined Pearl locked,
 // with brief unlocks for checks; the second host's card is unlocked right now while its guard checks an executor update.
 // The rental now running starts where the card's lease starts.
 const at=Math.floor(time/60)*60-48*3600,checks=from=>Array.from({length:64},(_,k)=>from+k*45).filter(m=>m<2860),leased=Math.floor((time-4250-at)/60)
 hosts[0].timeline={at,cards:[{id:'7c41e9a2',seg:[[0,610,'l'],[610,1490,'r'],[1490,1880,'l'],[1880,1960,'o'],[1960,leased,'l'],[leased,2880,'r']],blips:checks(20).filter(m=>m<610||m>1490&&m<1880||m>1960&&m<leased-5)},
  {id:'b03f58d6',seg:[[0,2880,'l']],blips:checks(32)}]}
 // The second card had no job for two hours half a day ago: standby, as the service records it.
 hosts[0].sb={at,from:at,cards:[{id:'b03f58d6',runs:[[2040,2160]]}]}
 // The second host's card was rented earlier today too (from a quarter to three fifths of the day so far), as its ledger and
 // per-card rows say, so the 1-day chart finds its rent in today's hours. Just after midnight there is no room for it.
 // Minutes count from the start of the 48 hours: today began at minute dawn.
 const dawn=2880-Math.round((Math.floor(time/60)*60-Math.floor(time/86400)*86400)/60),went=dawn+Math.round((2880-dawn)*.25),ended=dawn+Math.round((2880-dawn)*.6),today=ended-went>=2&&ended<2877
 hosts[1].timeline={at,cards:[{id:'2e9d07c4',seg:today?[[0,1200,'l'],[1200,1730,'r'],[1730,went,'l'],[went,ended,'r'],[ended,2877,'l'],[2877,2880,'o']]:[[0,1200,'l'],[1200,1730,'r'],[1730,2877,'l'],[2877,2880,'o']],
  blips:checks(12).filter(m=>(m<1200||m>1730&&m<2860)&&!(today&&m>=went-5&&m<ended))}]}
 // Fictional kept days before the 48 hours, for the 7- and 30-day views: four weeks, locked for Pearl with a rental most days.
 const first=Math.floor(at/86400)*86400
 for(const h of hosts)h.tl_days=h.timeline.cards.flatMap((c,j)=>Array.from({length:29},(_,k)=>{
  const base=first-(28-k)*86400,r0=((k*7+j*5)%13)*60+120,r1=Math.min(1440,r0+180+((k*11+j*3)%9)*60)
  return {card:c.id,day:new Date(base*1000).toISOString().slice(0,10),seg:(k+j)%4===3?[[0,1440,'l']]:[[0,r0,'l'],[r0,r1,'r'],[r1,1440,'l']],blips:[]}
 }))
 const d={time,hosts,rate:.12,version:1,gpus:demoCards(time,hosts),control:[true,true],orders,
  // A fictional machine just registered on Lium, not on the dashboard yet: it shows as new, and can be added on this page.
  account:{at:time-75,nodes:[{h:'5be0c3d19a7e4f26',model:'RTX 4080 SUPER',n:2,tier:'spot',eff:'spot',price:.26,state:'validating',why:['NOT_ACTIVE'],online:null,rented:0,label:null,
   created:time-2400,seen:time-50,paid:'pending_first_check',rel:null,st:null,since:null}]}}
 demoPower(d,demoSettings??=demoTariff())
 return d
}
// Notices the reader closed, by key: p:<host>:<problem>, n:<kind>. A key says which notice, nothing else:
// no reading and no host name. The private view keeps the list in this browser. The demo keeps it for the visit.
// A problem about one UTC billing day carries that day (late20261215, low20261215: P4), so closing it closes that day only.
// q:<host>:<issue> is no notice of its own: it marks a problem the "totals may be partial" banner listed when it was closed,
// so a problem the banner did not list brings it back. n:pay is the settlement notice on Earnings and Overview, and m:<hash> marks in
// the same way what it told when it was closed: another day or another payout brings it back, one that settles does not.
// With nothing wrong there is no notice at all (P11), so there is no "all good" key: one stored by an older page is dropped.
const noteKey=/^([pq]:\d{1,3}:[a-z]{1,12}(\d{0,2}|\d{8})|n:[a-z]{1,12}|f:[0-9a-f]{16}|m:[0-9a-f]{8})$/
// The list as this browser keeps it: keys of those shapes only.
function storedNotes(){
 try{const v=JSON.parse(localStorage.getItem('stelux-closed')||'[]');return Array.isArray(v)?v.filter(k=>typeof k==='string'&&noteKey.test(k)).slice(0,200):[]}catch{return []}
}
const closed=new Set(privateView?storedNotes():[])
// leaving: closed a moment ago and still folding away on the page. dropped: keys this page let go of since it last wrote the list.
// learned: keys another tab closed, each with when this tab heard of it. That tab may hold a newer answer than this one (a hidden tab
// does not ask), so this tab keeps such a key until an answer it asked for after that time says the notice's matter is over.
const leaving=new Set(),dropped=new Set(),learned=new Map()
const letGo=k=>{learned.delete(k);if(closed.delete(k))dropped.add(k)}
// Another tab of this page may have closed a notice since this one read the list. What is stored stays, less what this page let go of.
function keep(){
 if(!privateView)return
 for(const k of storedNotes())if(!closed.has(k)&&!dropped.has(k)){closed.add(k);learned.set(k,Date.now())}
 dropped.clear()
 try{closed.size?localStorage.setItem('stelux-closed',JSON.stringify([...closed])):localStorage.removeItem('stelux-closed')}catch{}
}
// What the "totals may be partial" banner listed: one key per host and issue code. A code of another shape shares one key.
const listedKey=(i,x)=>'q:'+i+':'+(/^[a-z]{1,12}\d{0,2}$/.test(x)?x:'other')
// How many notices are closed: the banner's own marks are not counted, nor the banner while a new problem shows it again.
const DAYNOTE=/^p:(\d{1,3}):(?:late|low)(\d{8})$/
const closedCount=()=>{
 const now=data?new Set(data.hosts.flatMap((h,i)=>problems(h).map(p=>'p:'+i+':'+p.key))):null
 return [...closed].filter(k=>!/^[qm]:/.test(k)&&!(DAYNOTE.test(k)&&now&&!now.has(k))&&!(k==='n:partial'&&data&&unlisted(partialHosts()))&&!(k==='n:pay'&&data&&!payShut())).length
}
const away=k=>closed.has(k)&&!leaving.has(k)
const going=k=>leaving.has(k)?' out':''
const shutButton=k=>button('shut '+k,T('Dismiss','关闭'),I('close',13),'x')
// The price this browser once kept for itself, before prices came from the service. The settings offer it once, then it is gone.
const savedRate=()=>{try{const s=localStorage.getItem('stelux-rate'),v=s===null?NaN:+s;return v>=0&&v<=10?v:null}catch{return null}}
let data=privateView?null:demo(), busy=false,failed=false,screen='overview',host=-1,period=7,style='area',by='day',tlSpan=48,rate=data?.rate,reach=1,dayHrs=0,reachHrs=24
// fetched: this device's clock at the last good reply. asked: when the request for that reply was sent. tries, retry: back-off after
// a failed one. late: a redraw is owed. shown: the time of the readings now on screen. quiet: until when a scroll is the page's own doing.
let fetched=data?Date.now():0,asked=0,tries=0,retry=0,late=false,shown=0,quiet=0,cardsAt=0,drawn='',painted='',styled=''
// odd: the last refresh got an answer, but not one this page can read (not JSON, or not in the shape it expects). The service is
// up then, so the page says so rather than calling it a lost connection. It changes only when a refresh ends: a retry still on its
// way leaves what the page says as it was. signedOut: the reader pressed Sign out. The page is leaving, and nothing on it may ask,
// draw or report any more (its parts are gone).
let odd=false,signedOut=false
// resting: the step that draws readings held back while the page was moving (afterMotion()). Any draw ends it (render()): it draws
// the latest readings.
let resting=0
// ---- The page's pace (P5) ----
// It asks every 60 s while the reader uses it (a press, key, wheel, touch or focus in the last 5 minutes), every 120 s while it
// is only on screen, and nothing while it is hidden. Every wait is drawn ±10 % at random, so pages opened in the same second
// drift apart and do not all ask at the same moment of each minute. An input after a quiet spell returns to 60 s, and asks at
// once when the last answer is over 60 s old. A failed ask is retried after 5, 15, 30, 60, 120, then every 300 s (each ±10 %),
// never sooner than the service's Retry-After (429 and 503); a retry and a poll are never both armed. lastTry: when the page
// last asked. notBefore: no ask before this (Retry-After). kept: the last answer, still known while an outage has taken the
// readings off the screen, so the page keeps asking for the light answer (?live=1) and adds the card history it already has.
const PACE_USED=60,PACE_IDLE=120,USED_FOR=300000,FRESH=45000,BACKOFF=[5,15,30,60,120,300]
let touched=Date.now(),lastTry=0,notBefore=0,kept=null,hiddenOnce=false,lost=0,soonly=0
// An order on its way is asked after every 5 s: its host answers a minute after it took it, and the page must not add its own.
const orderWatch=()=>canFix()&&data.orders.some(underway)
const pace=()=>installWatch()||proWatch()||orderWatch()?5:Date.now()-touched<USED_FOR?PACE_USED:PACE_IDLE
const jitter=s=>s*1000*(.9+.2*Math.random())
// The readings are too old to show at the pace plus 90 s: one poll missed, and a moment for the next one to come back.
const tooOld=()=>(pace()+90)*1000
// Seconds the service asked the page to wait (a number, or an HTTP date), at most an hour; 0 when it said nothing usable.
function waitAsked(r){
 const v=r.headers.get('Retry-After')
 if(!v)return 0
 const s=/^\d+$/.test(v.trim())?+v:(Date.parse(v)-Date.now())/1000
 return N(s)&&s>0?Math.min(s,3600):0
}
// The page, host filter, period and the other choices of what to show live in the address, so reload, Back and bookmarks keep them.
// The language is the reader's choice and stays through Back.
const sample=new URLSearchParams(location.search).has('demo')
// ---- Custom date ranges (owner, 2026-12-18: 「在所有类似的这个filter30天后面都加一个custom选项，这里点开后有日历的pop up,可以任意选择start
// date and end date 来filter range」) ----
// The three choices of days take a range of whole days on the reader's clock beside their fixed ones: the day filter (earnings, the
// ledger, per-GPU earnings and the market samples), the host page's electricity, and the activity timeline. A range is {a,b}, dates
// YYYY-MM-DD with a ≤ b. The page holds 30 days of readings (the ledger, the timeline's kept days, the metered energy, the market
// samples), so a range is picked inside them, from 29 days before today to today; one read from an address is held to 30 days.
const KEPT=30
let dayRange=null,reachRange=null,tlRange=null,rangeDraft=null
const isDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!isNaN(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s
const dayCount=r=>Math.round((Date.parse(r.b+'T00:00:00Z')-Date.parse(r.a+'T00:00:00Z'))/864e5)+1
const rangeOf=(a,b)=>isDate(a)&&isDate(b)&&a<=b&&dayCount({a,b})<=KEPT?{a,b}:null
const mmdd=d=>d.slice(5)
const rangeText=r=>r.a===r.b?mmdd(r.a):mmdd(r.a)+' – '+mmdd(r.b)
// The hour choices of the day filters, as the address writes them.
const HOURS={'8h':8,'24h':24}
// The GPU monitor's filter (pickCard() below): read from the address, so declared before it is read.
const pick={mode:new Set(),model:new Set(),host:new Set(),warn:false}
// The earnings page's part, its day filter and whether all its figures show: read from the address too, so declared before it is read.
let dayPick='all',payMore=false
// The daily table's days with their hosts shown: all of them or none, and the days that are the other way round. For this visit.
// The daily table's host rows: open by themselves for a period of hours or under a week, closed for a week and more, until the reader
// opens or closes them: that choice then stays, whatever period is chosen, until the page is loaded again.
let hostsOut=false,hostsSet=false
const outBase=()=>hostsSet?hostsOut:dayHrs>0||period<7
const dayTurned=new Set()
const PICK_MODES=['rented','pearl','standby','unknown']
// The GPU monitor's views (owner, 2026-12-20: with many GPUs the big tiles take too much room): big tiles, small tiles, a list.
// Kept in this browser; none chosen, big tiles up to 8 GPUs and small tiles above. The order the cards are shown in (each view,
// and the activity rows under them) is kept likewise: as the hosts report them, or by what a card earns an hour, earns after
// fee and power, its temperature, its draw or its name.
const GVIEWS=['tiles','compact','list'],GSORTS=['','earn','net','today','temp','watts','name']
// The order of the per-GPU earnings tiles (owner, 2026-12-22): as reported, or by one of their own figures. Kept in this browser.
const CSORTS=['','income','net','rent','idle','time','cost','name']
let csort=(()=>{try{const [k,d]=(localStorage.getItem('stelux-csort')||'').split(':');return CSORTS.includes(k)&&k?{k,d:d==='1'?1:-1}:{k:'',d:-1}}catch{return {k:'',d:-1}}})()
let gview=(()=>{try{const v=localStorage.getItem('stelux-gview');return GVIEWS.includes(v)?v:''}catch{return ''}})()
let gsort=(()=>{try{const [k,d]=(localStorage.getItem('stelux-gsort')||'').split(':');return GSORTS.includes(k)?{k,d:d==='1'?1:-1}:{k:'',d:-1}}catch{return {k:'',d:-1}}})()
function readAddress(){
 const q=new URLSearchParams(location.search)
 screen=Object.keys(tabs).find(k=>tabs[k]===q.get('tab'))||'overview'
 host=/^\d{1,3}$/.test(q.get('host')||'')?+q.get('host'):-1
 dayRange=q.get('days')==='range'?rangeOf(q.get('from'),q.get('to')):null
 // 2026-12-19 (owner): 24 hours took the place of 「今天」 in every filter; an old days=1 address opens as 24 hours.
 const dq=q.get('days')==='1'?'24h':q.get('days')
 dayHrs=dayRange?0:Object.hasOwn(HOURS,dq)?HOURS[dq]:0
 period=dayRange?dayCount(dayRange):dayHrs?1:[7,14,30].includes(+dq)?+dq:7
 style=q.get('chart')==='bar'?'bar':'area'
 by=q.get('by')==='month'?'month':'day'
 tlRange=q.get('tl')==='range'?rangeOf(q.get('tfrom'),q.get('tto')):null
 tlSpan=[8,24,48,168,720].includes(+q.get('tl'))?+q.get('tl'):48
 reachRange=q.get('energy')==='range'?rangeOf(q.get('efrom'),q.get('eto')):null
 // The electricity filter likewise: 24 hours by default (it was today), energy=1 opens as 24 hours.
 const eq=q.get('energy')
 reachHrs=reachRange?0:Object.hasOwn(HOURS,eq)?HOURS[eq]:[7,30].includes(+eq)?0:24
 reach=reachRange?dayCount(reachRange):reachHrs?1:+eq
 if(screen==='manage'&&host<0)screen='overview'
 pick.mode=new Set((q.get('show')||'').split('.').filter(m=>PICK_MODES.includes(m)))
 pick.model=new Set((q.get('model')||'').split('|').filter(Boolean).slice(0,40))
 pick.host=new Set((q.get('gpuhost')||'').split('|').filter(Boolean).slice(0,200))
 pick.warn=q.get('warn')==='1'
}
function address(){
 const q=new URLSearchParams()
 if(sample)q.set('demo','1')
 q.set('lang',lang())
 if(local)q.set('local','1')
 if(screen!=='overview')q.set('tab',tabs[screen])
 if(host>-1)q.set('host',host)
 if(dayRange){q.set('days','range');q.set('from',dayRange.a);q.set('to',dayRange.b)}
 else if(dayHrs)q.set('days',dayHrs+'h')
 else if(period!==7)q.set('days',period)
 if(style!=='area')q.set('chart',style)
 if(by!=='day')q.set('by',by)
 if(tlRange){q.set('tl','range');q.set('tfrom',tlRange.a);q.set('tto',tlRange.b)}
 else if(tlSpan!==48)q.set('tl',tlSpan)
 if(reachRange){q.set('energy','range');q.set('efrom',reachRange.a);q.set('eto',reachRange.b)}
 else if(reachHrs!==24)q.set('energy',reachHrs?reachHrs+'h':reach)
 if(screen==='pulse'){if(pick.mode.size)q.set('show',[...pick.mode].join('.'));if(pick.model.size)q.set('model',[...pick.model].join('|'));if(pick.host.size)q.set('gpuhost',[...pick.host].join('|'));if(pick.warn)q.set('warn','1')}
 return location.pathname+'?'+q
}
readAddress()
const hosts=()=>data.hosts.filter((_,i)=>host===-1||i===host)
// Hosts and cards that are gone. A host that has not reported for longer than the setting, and a card no host reports any more
// whose last per-GPU day is older than that, are left off the overview, the GPU monitor, the pricing page and the per-GPU cards.
// Money is never hidden: the ledger, the totals and the net keep every host. Hours: -1 never, 0 as soon as it is gone.
const HIDE=[-1,0,1,24,168]
let hideAfter=(()=>{try{const s=localStorage.getItem('stelux-hide'),v=s===null?24:+s;return HIDE.includes(v)?v:24}catch{return 24}})()
let showAll=false
// Whether the per-GPU earnings list the cards no host reports any more (a swapped-out card): off unless chosen (owner,
// 2026-12-18), kept in this browser. Off, their days are left out of the cards, the table and its file, and a line says how many
// and what they earned; the host totals always keep their money.
let withGone=(()=>{try{return localStorage.getItem('stelux-past')==='1'}catch{return false}})()
const hidden=h=>hideAfter>=0&&host===-1&&!showAll&&silent(h)&&N(h.at)&&h.at>0&&data.time-h.at>=hideAfter*3600
const visible=()=>hosts().filter(h=>!hidden(h))
// A line where hosts were left out, with a button to show them for this visit.
function hiddenNote(){
 const gone=hosts().filter(hidden).length
 if(showAll&&hosts().some(h=>hideAfter>=0&&silent(h)))return `<p class="hidden-note">${T('Showing offline hosts','正在显示不在线的主机')} ${button('showhidden',T('Hide offline hosts again','重新隐藏不在线的主机'),T('Hide them','重新隐藏'),'link')}</p>`
 return gone?`<p class="hidden-note">${T(gone+(gone>1?' offline hosts':' offline host')+' hidden',' 已隐藏 '+gone+' 台不在线的主机')} · ${button('showhidden',T('Show hidden hosts','显示已隐藏的主机'),T('Show','显示'),'link')} ${button('settings',T('Settings','设置'),T('Change in settings','在设置里修改'),'link')}</p>`:''
}
const hideName=v=>({'-1':T('Never','不隐藏'),0:T('At once','立即'),1:T('1 hour','1 小时'),24:T('1 day (default)','1 天（默认）'),168:T('7 days','7 天')})[v]
// The dashboard's own read-only connection to Lium (the private site alone has one): whether it is there and when it last answered.
// The key is a secret of the service, stored by the owner outside this page: nothing here takes or shows it.
function liumLink(){
 if(!cloud||!data)return ''
 const l=data.lium,st=l?.state??'off',at=timed(l?.at)?clock(l.at):'—'
 const say=st==='ok'?T('Connected · last read ','已连接 · 上次读取 ')+at:st==='wait'?T('Connected · first reading under way','已连接 · 正在第一次读取')
  :st==='refused'?T('Key refused or expired','密钥被拒绝或已过期'):st==='down'?T('Lium not reachable · last read ','暂时连不上 Lium · 上次读取 ')+at:T('Not connected','未连接')
 const tone=st==='ok'||st==='wait'?'green':st==='off'?'gray':'orange'
 return `<h3>${T('Lium connection (read-only)','Lium 直连（只读）')}</h3>
 <div class="row liumrow"><span class="mode ${tone}">${point(tone)} ${say}</span></div>
 <p class="muted">${T('The dashboard reads from Lium itself when each rental ends, with a key that can only read. Nothing is installed on a host for it, and nothing at Lium is changed.','看板用一把只能读取的密钥，直接向 Lium 读取每一单的退租时间。不用在主机上安装任何东西，也不会改动 Lium 上的任何设置。')}</p>
 ${st==='off'||st==='refused'?`<p class="muted">${T('To connect: make an API token with only the "read" scope at Lium, then store it as this service\'s secret LIUM_KEY. The key is never typed into this page.','连接方法：在 Lium 创建一个只勾选 read 权限的 API 密钥，再把它存成这个服务的密钥 LIUM_KEY。密钥不会输入到这个页面里。')}</p>`:''}`
}
// Settings open with or without readings: the language and the help are wanted most while the service cannot be reached.
// Only the electricity row needs the readings, so it is left out until they come.
function openSettings(){
 const n=closedCount()
 // Only what has no other place (owner, 2026-12-18: nothing twice, as in common apps): the electricity price, offline hosts,
 // closed notices. The language is the top bar's menu on every screen; help and the guide are in the top bar and the footer.
 // Sign out is in the top bar on wider screens; a phone's top bar leaves it to the end of Settings (one place on each screen).
 modal(T('Settings','设置'),`<div class="settings">
 ${data?`<h3>${T('Electricity','电价')}</h3>
 <div class="row">${button('rate',T('Electricity price settings','电价设置'),I('bolt',15)+T('Electricity price','电价设置')+' · '+perKwh(drawNow(data.hosts)?.rate??rate)+'/kWh','doc')}</div>`:''}
 ${liumLink()}
 <h3>${T('Offline hosts and GPUs','不在线的主机和显卡')}</h3>
 <label class="hiderow"><span>${T('Hide them after','离线多久后隐藏')}</span><select name="s-hide">${HIDE.map(v=>`<option value="${v}"${v===hideAfter?' selected':''}>${hideName(v)}</option>`).join('')}</select></label>
 <p class="muted">${T('They leave the overview and the GPU monitor; earnings and totals keep them. Kept in this browser.','它们不再出现在总览和显卡监控里，收益和合计不受影响。只保存在这个浏览器里。')}</p>
 <h3>${T('Notices','提醒')}</h3>
 <div class="row">${n?button('reopen',T('Show the notices you closed again','重新显示已关闭的提醒'),T('Show '+n+' closed '+(n>1?'notices':'notice')+' again','重新显示已关闭的 '+n+' 条提醒'),'doc'):`<span class="muted">${T('No closed notices','没有已关闭的提醒')}</span>`}</div>
 ${cloud?`<div class="account"><h3>${T('Account','账户')}</h3><div class="row">${button('logout',T('Sign out','退出'),T('Sign out','退出'),'doc')}</div></div>`:''}
 </div>`)
}
// ---- The account menu (account batch 1, 2026-12-20; LOCAL ONLY until the owner says otherwise) ----
// Who is signed in, the workspace open, the role there and its plan come from the service (/api/me) before the first drawing, so
// the page never shows a button the role does not allow and then takes it back. Only the private page has it; the demo and the
// local viewer keep their bar as it was. An older service without /api/me (a rolled-back Worker) leaves the page as before.
// me: the answer, or null. meState: 'wait' (asking), 'ok', 'old' (no /api/me there) or 'error' (not read; the service decides).
icons.user='M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0'
let me=null,meState=cloud?'wait':'old',meAt=0
const can=cap=>!cloud||(me?me.caps.includes(cap):!looker)
const ROLE_TAG={owner:'Owner',admin:'Admin',operator:'Operator',viewer:'Viewer'}
const roleSay=r=>({owner:T('Owner: members, billing, hosts and automation','所有者：管理成员、账单、主机和自动化'),
 admin:T('Admin: day-to-day management, invites, settings; no billing','管理员：日常管理、邀请成员、修改工作区设置；不含账单'),
 operator:T('Operator: sees this workspace and runs repairs; no settings, pricing or clocks','运维：查看本工作区并执行修复；不能改设置、改价或改频'),
 viewer:T('Viewer: sees all monitoring and history; changes nothing shared','查看者：可查看全部监控和历史，不能修改共享设置或操作主机')})[r]||T('No role in this workspace','在这个工作区没有角色')
// A plan as its tag and its words: the plan is the workspace's, never the person's role.
function planOf(p){
 if(!p)return null
 const tag=p.internal?'PRO':p.tier==='pro'?'PRO':p.tier==='trial'?'PRO Trial':'Free'
 const state=p.internal?T('Internal allowance','内部额度'):p.tier!=='free'&&p.state==='expired'?T('Expired','已过期'):p.state==='past_due'?T('Payment pending','付款待处理'):
  p.state==='canceled'?T('Renewal off','已取消续费'):p.tier==='trial'&&N(p.until)?T('Trial until '+dayText(p.until),'试用至 '+dayText(p.until)):''
 return {tag,state,live:!!p.live,tone:p.tier==='free'?'gray':p.live?'green':'orange'}
}
const dayText=t=>new Date(t*1000).toLocaleDateString(lng,{year:'numeric',month:'short',day:'numeric'})
const SWATCH=['#80f4d0','#b7acff','#f2b976','#7cc4ff','#ff9fb2','#c8e27a']
// The name shown: the nickname, else the masked address; an old owner session and a test key have their own words.
const meName=()=>me?.user?me.user.name||me.user.email:me?.kind==='reader'?T('Test viewer','测试查看'):T('Fleet owner','看板所有者')
// The picture: the initials of the name (owner, 2026-12-21: JW for John Wu), else the first letter
// of the e-mail address (all the service sends of it). A sign-in without an account
// has neither, so it shows a person.
const meInitials=()=>{
 const name=(me?.user?.name||'').trim(),words=name.split(/\s+/).filter(Boolean),first=w=>[...w][0]
 // John Wu: JW. One word: its first two letters. A name in Chinese, Japanese or Korean: its last two characters.
 if(/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(name))return [...name.replace(/\s+/g,'')].slice(-2).join('')
 if(name)return (words.length>1?first(words[0])+first(words.at(-1)):[...name].slice(0,2).join('')).toUpperCase()
 return first((me?.user?.email||'').trim())?.toUpperCase()||''
}
const meFace=size=>meInitials()?e(meInitials()):I('user',size)
const wsName=w=>w?.name||T('My GPU fleet','我的 GPU 主机')
const ptagOf=(text,tone,say)=>`<span class="ptag ${tone}"${say?` title="${e(say)}"`:''}>${e(text)}</span>`
function roleTags(){
 const r=me?.workspace?.role,p=planOf(me?.workspace?.plan)
 return (r?ptagOf(ROLE_TAG[r],'role',roleSay(r)):ptagOf(T('No role','无角色'),'gray'))+(p?ptagOf(p.tag,p.tone,p.state||null):'')
}
async function loadMe(){
 if(!cloud)return
 try{
  const r=await fetch('/api/me',{cache:'no-store',credentials:'same-origin',redirect:'error',signal:within(8000)})
  if(r.status===401){signedOut||signedOutHere(null);return}
  if(r.status===404){meState='old';return}
  if(!r.ok)throw Error()
  const v=await r.json()
  if(v?.v!==1||!Array.isArray(v.caps))throw Error()
  me=v;meState='ok';meAt=Date.now()
  await usePrefs()
 }catch{if(meState!=='ok')meState='error'}
 finally{if(!signedOut){bar();profileRedraw()}}
}
// The person's own settings: the account's copy wins; one this browser kept before there was an account is taken up once.
const storedLang=()=>{try{return normLang(decodeURIComponent((document.cookie.match(/(?:^|;\s*)stelux_lang=([^;]*)/)||[])[1]||''))||normLang(localStorage.getItem('stelux-lang'))}catch{return ''}}
async function usePrefs(){
 if(me?.kind!=='user'||!me.prefs)return
 const p=me.prefs,up={}
 if(p.lang){if(p.lang!==lng&&!new URLSearchParams(location.search).has('lang')){try{await useLang(p.lang);keepLang(p.lang)}catch{}}}
 else if(storedLang())up.lang=storedLang()
 let localHide=null
 try{const s=localStorage.getItem('stelux-hide');if(s!==null&&HIDE.includes(+s))localHide=+s}catch{}
 if(N(p.hide)&&HIDE.includes(p.hide)){if(p.hide!==hideAfter){hideAfter=p.hide;try{localStorage.setItem('stelux-hide',String(p.hide))}catch{}}}
 else if(localHide!==null)up.hide=localHide
 if(Object.keys(up).length)savePref(up,true)
}
// Kept for the home page too, as the language menu does.
function keepLang(c){
 try{localStorage.setItem('stelux-lang',c);localStorage.setItem('cb-lang-choice',c)}catch{}
 const host=location.hostname,domain=host==='stelux.ai'||host.endsWith('.stelux.ai')?'; Domain=stelux.ai':'',secure=location.protocol==='https:'?'; Secure':''
 try{document.cookie=`stelux_lang=${encodeURIComponent(c)}${domain}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`}catch{}
}
async function savePref(v,quiet=false){
 if(me?.kind!=='user')return
 try{
  const r=await fetch('/api/me/prefs',{method:'POST',headers:{'X-Stelux':'1','Content-Type':'application/json'},body:JSON.stringify(v),signal:within(12000)})
  if(r.status===401)return signedOutHere(null)
  if(!r.ok)throw Error()
  me.prefs=await r.json()
 }catch{if(!quiet)toast(T('Not saved to your account. Kept in this browser.','没有同步到账户，只保存在这个浏览器。'),'orange')}
}
// A change the service refused (403): the role, the plan or the workspace, as it says. The page asks who it is again, so every
// button follows at once; one refusal never turns the whole page look-only. Without /api/me (an older service) the old rule.
function refusedNow(){if(me)loadMe().then(()=>{if(data)answer(false)});else looker=true}
// ---- the button and the menu ----
// The button is the person's picture alone (owner, 2026-12-21); its title says the name, the role and the plan. The menu is one
// short line an entry: what an entry holds is told on its own panel.
function profileButton(){
 if(!cloud)return ''
 if(meState==='wait')return `<span class="pfbtn wait" aria-hidden="true"><span class="ava"></span></span>`
 if(!me)return button('profile',T('Account','账户'),`<span class="ava">${I('user',16)}</span>`,'pfbtn',` aria-haspopup="menu" aria-expanded="${!!profileOpen()}"`)
 const r=me.workspace?.role,p=planOf(me.workspace?.plan),name=meName()
 const label=T('Account','账户')+': '+name+' · '+(r?ROLE_TAG[r]:T('No role','无角色'))+(p?' · '+p.tag:'')
 return button('profile',e(label),`<span class="ava" style="--ava:${SWATCH[me.user?.color|0]||SWATCH[0]}">${meFace(17)}</span>`,'pfbtn',` aria-haspopup="menu" aria-expanded="${!!profileOpen()}"`)
}
const profileOpen=()=>{const m=$('#acctmenu');return m&&!m.hidden?m:null}
const pitemOf=(act,name,hint='',cls='')=>`<button type="button" role="menuitem" data-act="${act}" class="pitem ${cls}"><b>${name}</b>${hint?`<small>${hint}</small>`:''}</button>`
function profileMenu(){
 if(!me)return `<div class="phead"><p>${meState==='error'?T('Your account could not be read just now. The service still checks every change.','暂时没读到账户信息。每一次修改仍由服务检查。'):T('Loading your account…','正在读取账户…')}</p>
  ${meState==='error'?pitemOf('meretry',T('Try again','重试')):''}</div><div class="psep"></div>${pitemOf('help',T('Help and feedback','帮助与反馈'))}${pitemOf('logout',T('Sign out','退出登录'),'','signoff')}`
 const u=me.user,w=me.workspace,many=me.workspaces.length>1,p=planOf(w.plan)
 const mail=u?`${u.name?`<span dir="ltr">${e(u.email)}</span> · `:''}${u.verified?T('Verified','已验证'):T('Not verified','未验证')}`:me.kind==='reader'?T('Test sign-in · view only','测试登录 · 只读'):T('Signed in with the owner key · no account yet','用所有者密钥登录 · 尚未建立账户')
 const seats=data?.hosts?data.hosts.filter(proRuns).length:null
 return `<div class="phead"><div class="pwho"><span class="ava big" style="--ava:${SWATCH[u?.color|0]||SWATCH[0]}">${meFace(19)}</span><div><div class="pname"><strong dir="auto">${e(meName())}</strong>${roleTags()}</div><span class="pmail">${mail}</span></div></div>
 ${many?`<button type="button" role="menuitem" class="pws" data-act="pws"><span><small>${T('Workspace','工作区')}</small><b dir="auto">${e(wsName(w))}</b></span><span class="pswitch">${T('Switch','切换')}</span></button>`:''}</div>
 <div class="psep"></div>
 ${pitemOf('pme',T('My profile','我的资料'))}
 ${pitemOf('pprefs',T('Preferences and notices','偏好与通知'))}
 ${pitemOf('psec',T('Sign-in and security','登录与安全'))}
 <div class="psep"></div>
 ${pitemOf('pws-set',T('Workspace settings','工作区设置'))}
 ${pitemOf('pteam',T('Team and permissions','团队与权限'))}
 ${pitemOf('pbill',T('Plan and billing','订阅与账单'),p?(p.tag+(seats!=null&&p.live?' · '+T(seats+(seats===1?' host':' hosts'),seats+' 台'):'')):'')}
 ${me.platform?`<div class="psep"></div>${pitemOf('padmin',T('Platform admin','平台管理中心'),'Platform Admin','plat')}`:''}
 <div class="psep"></div>
 ${pitemOf('help',T('Help and feedback','帮助与反馈'))}
 ${pitemOf('logout',T('Sign out','退出登录'),'','signoff')}`
}
function openProfile(focus){
 const b=$('#bar [data-act="profile"]'),head=$('header')
 if(!b||!head)return
 closeLangs(false)
 let m=$('#acctmenu')
 if(!m){
  m=head.appendChild(Object.assign(document.createElement('div'),{id:'acctmenu',hidden:true}))
  m.setAttribute('role','menu');m.setAttribute('aria-label',T('Account','账户'))
  head.appendChild(Object.assign(document.createElement('div'),{id:'acctshade',hidden:true}))
 }
 m.innerHTML=profileMenu()
 m.hidden=false;$('#acctshade').hidden=false
 placeMenu(m,b,head)
 b.setAttribute('aria-expanded','true')
 if(focus)m.querySelector('button')?.focus()
}
// Under its button on a wide screen; a sheet from the bottom on a phone (the style sheet), which needs no place.
function placeMenu(m,b,head){
 m.style.top=m.style.left=m.style.right=''
 if(matchMedia('(max-width:699px)').matches)return
 const r=b.getBoundingClientRect(),h=head.getBoundingClientRect()
 m.style.top=(r.bottom-h.top+10)+'px'
 if(lng==='ar')m.style.left=Math.max(16,r.left-h.left)+'px';else m.style.right=Math.max(16,h.right-r.right)+'px'
}
function closeProfile(refocus){
 const m=profileOpen()
 if(!m)return
 m.hidden=true;$('#acctshade').hidden=true
 const b=$('#bar [data-act="profile"]')
 b?.setAttribute('aria-expanded','false')
 if(refocus)b?.focus()
}
// A new answer redraws the open menu's words in place (the plan's host count) and leaves the focus where it was.
function profileRedraw(){
 const m=profileOpen()
 if(!m)return
 const at=document.activeElement,act=m.contains(at)?at.dataset.act:null
 m.innerHTML=profileMenu()
 if(act)m.querySelector(`[data-act="${act}"]`)?.focus()
}
document.addEventListener('keydown',event=>{
 const m=profileOpen()
 if(!m)return
 if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeProfile(true);return}
 if(!m.contains(event.target))return
 const items=[...m.querySelectorAll('button')],i=items.indexOf(event.target)
 let j=-1
 if(event.key==='ArrowDown')j=(i+1)%items.length
 else if(event.key==='ArrowUp')j=(i-1+items.length)%items.length
 else if(event.key==='Home')j=0
 else if(event.key==='End')j=items.length-1
 else if(event.key==='Tab'){closeProfile(false);return}
 else return
 event.preventDefault();items[j]?.focus()
},true)
document.addEventListener('pointerdown',event=>{if(profileOpen()&&!event.target.closest('#acctmenu,[data-act="profile"]'))closeProfile(false)})
addEventListener('resize',()=>{const m=profileOpen();if(m)placeMenu(m,$('#bar [data-act="profile"]'),$('header'))})
// ---- the panels ----
// A host's PRO state, as far as this dashboard knows it: first-day sampling, running, not installed, or paused with the plan over.
const proRuns=h=>!watchOnly(h)||h.auto===true||h.sampling===true
const proState=h=>{const p=me?.workspace?.plan
 if(proRuns(h)&&p&&!p.live)return [T('Paused: plan run out','已暂停：套餐已过期'),'orange']
 return h.sampling===true?[T('First-day sampling','首日采样'),'violet']:proRuns(h)?[T('Running','运行中'),'green']:[T('Not installed','未安装'),'gray']}
function panelMe(){
 const u=me?.user
 if(!u)return modal(T('My profile','我的资料'),`<div class="pp"><p>${me?.kind==='reader'?T('A test sign-in has no profile.','测试登录没有个人资料。'):T('You are signed in with the owner key, which has no account. Sign out, then sign in with your e-mail code once: your account is set up from it, and this dashboard stays yours.','你是用所有者密钥登录的，这种登录没有账户。退出后用邮箱验证码登录一次即可建立账户，看板仍归你所有。')}</p></div>`)
 modal(T('My profile','我的资料'),`<form class="pp" id="pmeform">
 <label class="pfield"><span>${T('Name','昵称')}</span><input name="pname" maxlength="40" dir="auto" value="${e(u.name||'')}" placeholder="${e(u.email)}" autocomplete="nickname"></label>
 <p class="muted">${T('Shown in the top bar and to your team. Empty: your masked e-mail is shown.','显示在顶栏和团队里。留空则显示脱敏邮箱。')}</p>
 <fieldset class="pcolors"><legend>${T('Picture','头像')}</legend>${SWATCH.map((c,i)=>`<label><input type="radio" name="pcolor" value="${i}"${(u.color|0)===i?' checked':''}><span class="ava" style="--ava:${c}" aria-label="${T('Colour','颜色')} ${i+1}">${e(meInitials())}</span></label>`).join('')}</fieldset>
 <p class="muted">${T('Your initial on a colour. Uploading a photo is not offered yet.','用首字母加颜色表示。暂不支持上传照片。')}</p>
 <h3>${T('Sign-in e-mail','登录邮箱')}</h3>
 <p><span dir="ltr">${e(u.email)}</span> ${badge(u.verified?T('Verified','已验证'):T('Not verified','未验证'),u.verified?'green':'orange')}</p>
 <p class="muted">${T('Changing it needs your identity confirmed again and the new address verified, and keeps this one until then. It is not offered in this version.','更改需要重新验证身份并验证新地址，验证成功前保留原地址。此版本暂不提供。')}</p>
 <div class="row"><button type="submit" class="doc green">${T('Save','保存')}</button><span id="pmsaid" class="muted" role="status"></span></div></form>`)
}
async function saveMe(f){
 const name=f.pname.value.trim(),color=+(f.querySelector('[name=pcolor]:checked')?.value??0),say=$('#pmsaid')
 say.textContent=T('Saving…','正在保存…')
 try{
  const r=await fetch('/api/me/profile',{method:'POST',headers:{'X-Stelux':'1','Content-Type':'application/json'},body:JSON.stringify({name:name||null,color}),signal:within(12000)})
  if(r.status===401)return signedOutHere(null)
  if(r.status===422){say.textContent=T('Use 1 to 40 characters.','请使用 1–40 个字符。');return}
  if(!r.ok)throw Error()
  me.user.name=name||null;me.user.color=color;say.textContent=T('Saved','已保存');bar()
 }catch{say.textContent=T('Not saved. Try again.','没有保存，请重试。')}
}
function panelPrefs(){
 const acct=me?.kind==='user',where=s=>`<span class="pwhere">${s?T('On every device','跨设备同步'):T('This browser only','仅此浏览器')}</span>`,n=closedCount()
 modal(T('Preferences and notices','偏好与通知'),`<div class="pp settings">
 <h3>${T('Language','语言')} ${where(acct)}</h3>
 <label class="hiderow"><span>${T('Language','语言')}</span><select name="p-lang">${LANGS.map(([c,name])=>`<option value="${c}" lang="${c}"${c===lng?' selected':''}>${name}</option>`).join('')}</select></label>
 <h3>${T('Time zone and formats','时区与格式')} ${where(false)}</h3>
 <p class="muted">${T('Times follow this device: '+zone()+'. Numbers and dates follow the language. Ledger days stay in UTC.','时间跟随此设备：'+zone()+'。数字和日期格式跟随语言。账单日仍按 UTC。')}</p>
 <h3>${T('Offline hosts and GPUs','不在线的主机和显卡')} ${where(acct)}</h3>
 <label class="hiderow"><span>${T('Hide them after','离线多久后隐藏')}</span><select name="s-hide">${HIDE.map(v=>`<option value="${v}"${v===hideAfter?' selected':''}>${hideName(v)}</option>`).join('')}</select></label>
 <h3>${T('Notices','提醒')} ${where(false)}</h3>
 <div class="row">${n?button('reopen',T('Show the notices you closed again','重新显示已关闭的提醒'),T('Show '+n+' closed '+(n>1?'notices':'notice')+' again','重新显示已关闭的 '+n+' 条提醒'),'doc'):`<span class="muted">${T('No closed notices','没有已关闭的提醒')}</span>`}</div>
 <p class="muted">${T('Notices show on the bell in this dashboard. E-mail and push are not connected yet.','提醒显示在看板的铃铛里。邮件和推送渠道尚未接入。')}</p>
 ${acct?'':`<p class="pnote">${T('Without an account these are kept in this browser. Sign in once with your e-mail code to keep them on every device.','没有账户时只保存在这个浏览器。用邮箱验证码登录一次后可跨设备同步。')}</p>`}</div>`)
}
async function panelSec(){
 modal(T('Sign-in and security','登录与安全'),`<div class="pp" id="psecbody"><p class="muted">${T('Loading…','正在读取…')}</p></div>`)
 let v=null
 try{const r=await fetch('/api/me/sessions',{cache:'no-store',signal:within(12000)});if(r.status===401)return signedOutHere(null);if(!r.ok)throw Error();v=await r.json()}catch{}
 const box=$('#psecbody')
 if(!box)return
 const when=t=>N(t)?stamp(t,true):'—'
 const rows=v?.account?[...v.sessions].sort((a,b)=>b.current-a.current).map(s=>`<li class="psess"><div><b>${e(s.agent)}</b>${s.current?' '+badge(T('This device','当前设备')):''}<small>${T('Signed in','登录于')} ${when(s.created)} · ${T('last seen','最近活动')} ${when(s.seen)}</small></div>${s.current?'':button('revoke '+s.id,T('Sign this session out','退出这个会话'),T('Sign out','退出'),'doc')}</li>`).join(''):''
 fill(box,`${v?v.account?`<ul class="psessions">${rows}</ul>`:`<p>${me?.kind==='reader'?T('A test sign-in lasts five minutes and has no other sessions.','测试登录 5 分钟后失效，没有其他会话。'):T('Signed in with the owner key. Other owner-key and older sessions: '+v.others+'. They are counted, not listed: they carry no device name.','用所有者密钥登录。其他用密钥或旧方式登录的会话：'+v.others+' 个。它们没有设备名，只能计数。')}</p>`:`<p class="orange">${T('The sessions could not be read. Try again.','没有读到会话列表，请重试。')}</p>`}
 <h3>${T('Sign out','退出登录')}</h3>
 <div class="row">${button('logout',T('Sign out of this device','退出当前设备'),T('Sign out of this device','退出当前设备'),'doc')}${me?.kind!=='reader'?button('logoutall',T('Sign out everywhere','退出全部设备'),T('Sign out everywhere','退出全部设备'),'doc orange'):''}</div>
 <p class="muted">${T('Signing out stops this page, clears what it kept here and closes the dashboard in your other tabs.','退出会停止刷新、清除本页保存的私有数据，并关闭其他标签页中的看板。')}</p>`)
}
function panelWs(){
 const set=can('settings'),hosts=data?.hosts?.length??0
 modal(T('Workspace settings','工作区设置'),`<div class="pp settings">
 <p class="muted">${T('Shared by everyone in '+wsName(me?.workspace)+': a change here changes the earnings and costs your whole team sees.','由「'+wsName(me?.workspace)+'」所有成员共用：这里的修改会改变整个团队看到的收益和成本。')}</p>
 <h3>${T('Electricity and metering','电价与计量')}</h3>
 ${data?`<div class="row">${button('rate',T('Electricity price settings','电价设置'),I('bolt',15)+T('Electricity price','电价设置')+' · '+perKwh(drawNow(data.hosts)?.rate??rate)+'/kWh','doc')}</div>`:`<p class="muted">${T('Shown once the readings are in.','读数到达后显示。')}</p>`}
 <p class="muted">${T('Time-of-use rates, the power supply\'s efficiency and each host\'s base draw are set there.','分时电价、电源效率和每台主机的基础功耗都在这里设置。')}</p>
 <h3>${T('Hosts','主机')}</h3>
 <p>${T(hosts+(hosts===1?' host reports':' hosts report')+' to this workspace.',hosts+' 台主机在这个工作区上报。')}</p>
 ${can('hosts')?`<div class="row">${button('addhost',T('Add a host','添加主机'),I('plus',15)+T('Add a host','添加主机'),'doc')}</div>`:''}
 ${liumLink()}
 ${set?'':`<p class="orange">${T('Your role ('+(ROLE_TAG[me?.workspace?.role]||'—')+') can view these settings but not change them. Ask the workspace owner.','你的角色（'+(ROLE_TAG[me?.workspace?.role]||'—')+'）可以查看但不能修改这些设置，请联系工作区所有者。')}</p>`}</div>`)
}
function panelTeam(){
 const r=me?.workspace?.role,caps=me?.caps||[]
 const line=(ok,text)=>`<li class="${ok?'yes':'no'}"><span aria-hidden="true">${ok?'✓':'—'}</span>${text}<span class="sr">${ok?T(' (allowed)','（允许）'):T(' (not allowed)','（不允许）')}</span></li>`
 modal(T('Team and permissions','团队与权限'),`<div class="pp">
 <h3>${T('Your role','你的角色')} ${r?ptagOf(ROLE_TAG[r],'role'):''}</h3><p>${roleSay(r)}</p>
 <ul class="pcaps">${line(true,T('See the hosts, earnings, GPUs and history','查看主机、收益、显卡和历史'))}
 ${line(caps.includes('orders'),T('Run repairs on hosts','对主机执行修复'))}
 ${line(caps.includes('settings'),T('Change the electricity price and shared settings','修改电价等共享设置'))}
 ${line(caps.includes('hosts'),T('Add hosts','添加主机'))}
 ${line(caps.includes('pro'),T('Turn on auto pricing and the clock lock (PRO)','开启自动调价和锁频（PRO）'))}
 ${line(caps.includes('pro_off'),T('Turn automation off and restore defaults, also with the plan run out','关闭自动化、恢复默认（套餐过期后也可以）'))}
 ${line(caps.includes('billing'),T('See and change the plan and billing','查看和更改订阅与账单'))}
 ${line(caps.includes('members'),T('Invite and manage members','邀请和管理成员'))}</ul>
 <p class="muted">${T('A renter\'s rental always unlocks its GPUs at once, whatever the plan or who is online.','租客接单时显卡会立即解锁，与套餐和是否有人在线无关。')}</p>
 ${caps.includes('members')?`<p class="pnote">${T('Inviting and managing members comes in a later version. Until then this dashboard has one owner.','邀请和管理成员将在后续版本提供。在此之前这个看板只有一位所有者。')}</p>`:`<p class="pnote">${T('Need more? Ask the owner of this workspace.','需要更多权限请联系这个工作区的所有者。')}</p>`}</div>`)
}
function panelBill(){
 const p=planOf(me?.workspace?.plan),own=can('billing'),hosts=data?.hosts||[]
 modal(T('Plan and billing','订阅与账单'),`<div class="pp">
 <h3>${T('Plan','套餐')} ${p?ptagOf(p.tag,p.tone):''}${p?.state?`<span class="pstate">${e(p.state)}</span>`:''}</h3>
 <p>${!p?T('The plan is not known on this service yet.','服务上还没有套餐信息。'):me.workspace.plan.internal?T('PRO on an internal allowance: written down, can be withdrawn, and never counted as paid.','PRO 内部额度：有记录、可撤销，不计入付费。'):p.live?T('PRO runs on the hosts it is assigned to.','PRO 在分配到的主机上运行。'):T('PRO is off: monitoring and suggestions stay. Turning automation off and restoring defaults still works.','PRO 未生效：监控和建议照常。关闭自动化和恢复默认仍然可用。')}</p>
 ${hosts.length?`<h3>${T('PRO on each host','各主机的 PRO 状态')}</h3><ul class="pcaps phosts">${hosts.map(h=>{const [s,tone]=proState(h);return `<li><span dir="auto">${e(hostText(h))}</span> ${badge(s,tone)}</li>`}).join('')}</ul>`:''}
 <h3>${T('Payments','付款')}</h3>
 <p>${own?T('Paying for Stelux is not connected to this dashboard yet: nothing is charged here.','Stelux 订阅付款尚未接入此看板：这里不会扣任何费用。'):T('Only the workspace owner sees billing.','账单仅工作区所有者可见。')}</p>
 <p class="muted">${T('Lium rent is the renters\' payment to you, on the Earnings page. A Stelux plan is a separate payment, kept here.','Lium 租金是租客付给你的收入，在「收益」页；Stelux 订阅是另一笔付款，在这里。')}</p></div>`)
}
function panelAdmin(){
 modal(T('Platform admin','平台管理中心'),`<div class="pp"><p>${T('The platform overview (sign-ups, plans, automation quality, system health) is not available yet. It will be read-only and show totals only. Nothing of another customer is shown here.','平台汇总（注册、套餐、自动化质量、系统健康）尚未开放。开放后只读，只显示汇总。这里不显示任何客户的数据。')}</p>
 <p class="muted">${T('Being a platform admin gives no control of other people\'s hosts, payments or private data.','平台管理员身份不包含对其他用户主机、付款或私有数据的控制权。')}</p></div>`)
}
function panelWsPick(){
 modal(T('Switch workspace','切换工作区'),`<div class="pp"><ul class="pwslist">${me.workspaces.map(w=>{const p=planOf(w.plan);return `<li>${button('wspick '+w.id,e(wsName(w)),`<span><b dir="auto">${e(wsName(w))}</b><small>${ptagOf(ROLE_TAG[w.role]||'—','role')}${p?ptagOf(p.tag,p.tone):''}${p?.state?`<span class="pstate">${e(p.state)}</span>`:''}</small></span>${w.current?badge(T('Open','当前')):''}`,'pwsrow'+(w.current?' on':''))}</li>`}).join('')}</ul>
 <p class="muted">${T('Each workspace has its own hosts, roles and plan. Switching reloads the page.','每个工作区的主机、角色和套餐各自独立。切换后页面会重新加载。')}</p></div>`)
}
async function pickWs(id){
 if(id===me?.workspace?.id)return $('#modal').close()
 try{
  const r=await fetch('/api/me/workspace',{method:'POST',headers:{'X-Stelux':'1','Content-Type':'application/json'},body:JSON.stringify({ws:id}),signal:within(12000)})
  if(r.status===401)return signedOutHere(null)
  if(!r.ok)throw Error()
  signedOutHere(T('Opening the workspace…','正在打开工作区…'),false);location.reload()
 }catch{toast(T('Could not switch. Try again.','没有切换成功，请重试。'),'orange')}
}
async function revoke(id){
 try{
  const r=await fetch('/api/me/sessions/revoke',{method:'POST',headers:{'X-Stelux':'1','Content-Type':'application/json'},body:JSON.stringify({id}),signal:within(12000)})
  if(r.status===401)return signedOutHere(null)
  if(!r.ok&&r.status!==404)throw Error()
  toast(T('That session is signed out','该会话已退出'),'green');panelSec()
 }catch{toast(T('Not signed out. Try again.','没有退出成功，请重试。'),'orange')}
}
// ---- signing out: this tab, the others, and Back ----
// The page stops asking, forgets the readings and the person, closes what is open and clears what it kept of the fleet here.
const SIGNAL='stelux-fleet-session'
const channel=cloud&&'BroadcastChannel' in window?new BroadcastChannel(SIGNAL):null
function signedOutHere(text,go=true){
 data=null;kept=null;me=null;signedOut=true;cash=null;payDraft=null
 clearTimeout(poll);clearTimeout(retry)
 closeProfile(false);closeLangs(false);$('#modal')?.close()
 try{localStorage.removeItem('stelux-notes-log');sessionStorage.removeItem('viewer')}catch{}
 document.body.textContent=text??T('Signed out','已退出')
 if(go)location.replace(signin())
}
function signOut(all){
 if(signedOut)return
 const text=T('Signing out…','正在退出…')
 signedOutHere(text,false)
 try{channel?.postMessage('out')}catch{}
 try{localStorage.setItem('stelux-out',String(Date.now()))}catch{}
 settleGaps();Promise.race([feelSend(),new Promise(r=>setTimeout(r,1000))])
  .then(()=>fetch('/api/logout'+(all?'?all=1':''),{method:'POST',headers:{'X-Stelux':'1'},signal:within(15000)})).then(r=>{if(!r.ok)throw Error();location.replace(signin())})
  .catch(()=>{document.body.textContent=T('Sign out failed. Reload and try again.','退出失败，请刷新后重试。')})
}
if(cloud){
 channel?.addEventListener('message',m=>{if(m.data==='out'&&!signedOut)signedOutHere(T('Signed out in another tab','已在其他标签页退出'))})
 addEventListener('storage',event=>{if(event.key==='stelux-out'&&!signedOut)signedOutHere(T('Signed out in another tab','已在其他标签页退出'))})
 // A page brought back by Back after signing out (the browser's page cache) asks who it is before it shows anything again.
 addEventListener('pageshow',event=>{if(event.persisted&&!signedOut)loadMe()})
 // Permissions follow role and plan changes: asked again every five minutes, and when the tab is shown again after that.
 setInterval(()=>{if(!document.hidden&&!signedOut)loadMe()},300000)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!signedOut&&Date.now()-meAt>300000)loadMe()})
}

const cost=watts=>N(watts)&&N(rate)?price(watts/1000*rate):'—'
// The price of electricity now, per kWh: the service's, at this moment's time of use. Without one, the answer's single rate.
function priceNow(){
 const p=data.hosts.find(h=>N(h.power_now?.rate))?.power_now.rate
 if(N(p))return p
 const s=data.power?.settings
 if(s)try{return tariff(s)(data.time).rate}catch{}
 return data.rate
}
// Total GPU draw for the given hosts, or null when any reading is missing.
function power(list=hosts()){
 const cards=list.flatMap(h=>h.cards)
 return cards.length&&list.every(h=>h.cards.length)&&cards.every(g=>N(g.watts))?sum(cards,c=>c.watts):null
}
const href=()=>`https://stelux.ai/gpu-rental/${lng==='en'?'':'?lang='+lng}`
const lang=()=>lng
// The languages, each in its own name and in English, the one in use ticked: the menu under the top bar's button.
const langGrid=cls=>`<div class="${cls}" role="menu" aria-label="${T('Language','语言')}">${LANGS.map(([c,name,en])=>`<button type="button" role="menuitemradio" aria-checked="${c===lng}" tabindex="${c===lng?0:-1}" lang="${c}" data-act="lang=${c}">${name}<small lang="en" dir="ltr">${en}</small></button>`).join('')}</div>`
const signin=()=>'/sign-in?lang='+lang()
// The dashboard's home: the overview of all hosts, in the reader's language (the demo stays the demo, a local page local). The
// logo links there, as a real link: a new tab or a copied address opens it; a plain click goes there in place (the click handler).
const home=()=>{const q=new URLSearchParams();if(sample)q.set('demo','1');q.set('lang',lang());if(local)q.set('local','1');return location.pathname+'?'+q}
const loginLink=()=>'<a class="doc green" href="https://gpu.stelux.ai/?lang='+lang()+'">'+T('Sign in','登录')+'</a>'
// The bell: the notices open now (not closed) of the hosts in view, counted on it.
// ---- Machines of the Lium account that are not on the dashboard (owner, 2026-12-19: 「当用户安装了新机器了以后可以直接在dashboard上
// 添加机器信息或者能够根据我的lium账户自动检测到新的机器」) ----
// The hosts read the account's list from Lium every three minutes with the key already on them; the service hands the page the
// machines that are no host of the dashboard, each under a digest of its Lium id, with the owner's choice: added, hidden, or none (new).
const acctNodes=()=>Array.isArray(data?.account?.nodes)?data.account.nodes:[]
const newNodes=()=>acctNodes().filter(n=>n.st==null)
const addedNodes=()=>acctNodes().filter(n=>n.st==='added')
const nodeName=n=>(N(n.n)&&n.n>1?n.n+'× ':'')+(typeof n.model==='string'&&n.model?n.model:T('Unknown GPU','未知显卡'))
const nodeState=n=>N(n.rented)&&n.rented>0?T(`Rented · ${n.rented} of ${n.n} GPUs`,`出租中 · ${n.rented}/${n.n} 张卡`):n.state==='listed'?T('Listed for rent','已上架可出租'):
 n.state==='validating'?T('Lium is validating it','Lium 验证中'):typeof n.state==='string'?e(n.state):T('Not listed yet','尚未上架')
const nodeTone=n=>N(n.rented)&&n.rented>0?'violet':n.state==='listed'&&n.online!==false?'green':n.online===false?'red':'orange'
const nodeWhy=n=>(Array.isArray(n.why)?n.why:[]).map(c=>c==='NOT_ACTIVE'?T('Lium has not seen it active yet','Lium 还没看到它上线'):e(String(c))).join(' · ')
const nodeLine=n=>[n.tier?tierText(n.tier):null,N(n.price)?price(n.price)+T(' / GPU·h',' / 卡·小时'):null,nodeState(n)].filter(Boolean).join(' · ')
function addHostButton(){
 if(!cloud&&!sample)return ''
 if(cloud&&me&&!can('hosts'))return ''
 const n=newNodes().length,name=T('Add a host','添加主机')+(n?T(` · ${n} new in your Lium account`,` · Lium 账户里有 ${n} 台新机器`):'')
 return button('addhost',name,I('plus',19)+(n?`<span class="bellcount" aria-hidden="true">${n>9?'9+':n}</span>`:''),'square bell addhost',` aria-label="${e(name)}" aria-haspopup="dialog"`)
}
function bellButton(){
 const n=data?.hosts?openNotes().length+newNodes().filter(x=>!closed.has('f:'+x.h)).length:0,name=T('Notifications','通知')+(n?T(` · ${n} open`,` · ${n} 条待处理`):'')
 return button('bell',name,I('bell',19)+(n?`<span class="bellcount" aria-hidden="true">${n>9?'9+':n}</span>`:''),'square bell',` aria-label="${e(name)}" aria-haspopup="dialog"`)
}
// The top bar is redrawn only when its content changed, so a tab marker still gliding is left alone and an unchanged bar costs nothing.
let barred=''
function bar(){
 const l=lng,title=privateView?T('My GPU fleet · Stelux AI','我的 GPU 主机 · Stelux AI'):T('GPU Dashboard · AI Rentals | Stelux AI','GPU 看板 · AI 出租 | Stelux AI')
 if(document.documentElement.lang!==l)document.documentElement.lang=l
 const dir=lng==='ar'?'rtl':'ltr'
 if(document.documentElement.dir!==dir)document.documentElement.dir=dir
 if(document.title!==title)document.title=title
 const html=`<a class="brand" href="${e(home())}"><span></span>Stelux AI <small>${T('GPU Dashboard','GPU 看板')}</small></a><nav aria-label="${T('Pages','页面')}">${Object.entries(labels()).map(([k,s])=>button(k,s,I(k)+s,k===screen?'chosen':'',k===screen?' aria-current="page"':'')).join('')}</nav>
 <div class="row tools">${button('language',T('Language','语言')+': '+(LANGS.find(x=>x[0]===lng)||LANGS[0])[1],I('globe')+`<span class="short">${(LANGS.find(x=>x[0]===lng)||LANGS[0])[3]}</span><svg class="caret" width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 3.5l3 3 3-3"/></svg>`,'langbtn',` aria-haspopup="menu" aria-expanded="${!!langsOpen()}"`)}
 ${addHostButton()}${bellButton()}
 ${cloud?profileButton():`${button('help',T('About this dashboard','看板说明'),I('help',19),'square')}
 ${button('settings',T('Settings','设置'),I('gear',19),'square')}
 ${cloud?button('logout',T('Sign out','退出'),T('Sign out','退出'),'doc'):!privateView?loginLink():''}`}</div>`
 if(html===barred&&$('#bar nav'))return
 barred=html
 fill($('#bar'),html)
 fitBrand()
}
// The language menu lives in the header beside the bar, so a redrawn bar leaves it alone.
const langsOpen=()=>{const m=$('#langs');return m&&!m.hidden?m:null}
function openLangs(focus){
 const b=$('#bar [data-act="language"]'),head=$('header')
 if(!b||!head)return
 let m=$('#langs')
 if(!m){m=head.appendChild(Object.assign(document.createElement('div'),{id:'langs',hidden:true}))}
 m.innerHTML=langGrid('langgrid')
 const r=b.getBoundingClientRect(),h=head.getBoundingClientRect()
 m.style.top=(r.bottom-h.top+10)+'px'
 if(lng==='ar'){m.style.left=Math.max(16,r.left-h.left)+'px';m.style.right=''}else{m.style.right=Math.max(16,h.right-r.right)+'px';m.style.left=''}
 m.hidden=false
 // A narrow window: the menu, wider than the room beside its button, is moved back inside with 16 px to spare on each side.
 const at=m.getBoundingClientRect()
 if(at.left<16){m.style.right='';m.style.left=(16-h.left)+'px'}
 else if(at.right>innerWidth-16){m.style.left='';m.style.right=(h.right-innerWidth+16)+'px'}
 b.setAttribute('aria-expanded','true')
 if(focus)(m.querySelector('[aria-checked="true"]')||m.querySelector('button'))?.focus()
}
function closeLangs(refocus){
 const m=langsOpen()
 if(!m)return
 m.hidden=true
 const b=$('#bar [data-act="language"]')
 b?.setAttribute('aria-expanded','false')
 if(refocus)b?.focus()
}
// A language picked: kept for this site and the home page, its words fetched, the page drawn again in it. When the file cannot be
// fetched the page stays in the language it was in.
async function pickLang(code){
 const c=normLang(code)
 closeLangs(true)
 if(!c)return
 try{localStorage.setItem('stelux-lang',c);localStorage.setItem('cb-lang-choice',c)}catch{}
 if(c!==me?.prefs?.lang)savePref({lang:c})
 const host=location.hostname,domain=host==='stelux.ai'||host.endsWith('.stelux.ai')?'; Domain=stelux.ai':'',secure=location.protocol==='https:'?'; Secure':''
 try{document.cookie=`stelux_lang=${encodeURIComponent(c)}${domain}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`}catch{}
 if(c===lng)return
 try{await useLang(c)}catch{return}
 history.replaceState(null,'',address())
 answer(false)
}
// Arrow keys move through the grid as in the home page's menu (right is left in Arabic); Escape and Tab close the menu.
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&langsOpen()){event.preventDefault();event.stopPropagation();closeLangs(true);return}
 const grid=event.target.closest?.('.langgrid')
 if(!grid)return
 const items=[...grid.querySelectorAll('button')],i=items.indexOf(event.target),cols=getComputedStyle(grid).gridTemplateColumns.split(' ').length||1,inMenu=grid.parentNode.id==='langs'
 let j=-1
 if(event.key==='ArrowDown')j=i+cols
 else if(event.key==='ArrowUp')j=i-cols
 else if(event.key==='ArrowRight')j=i+(lng==='ar'?-1:1)
 else if(event.key==='ArrowLeft')j=i+(lng==='ar'?1:-1)
 else if(event.key==='Home')j=0
 else if(event.key==='End')j=items.length-1
 else if(event.key==='Tab'&&inMenu){closeLangs(false);return}
 else return
 event.preventDefault()
 items[Math.max(0,Math.min(items.length-1,j))].focus()
},true)
document.addEventListener('pointerdown',event=>{if(langsOpen()&&!event.target.closest('#langs,[data-act="language"]'))closeLangs(false)})
addEventListener('resize',()=>closeLangs(false))
// The product's name after the wordmark shows only where all of it fits in the bar's row beside the tabs and the tools, with room
// to spare: measured in the bar itself (its own width, whatever the window, the language or the tools shown), never guessed from
// the window. Else it is kept for screen readers only (.tight), so the link is read "Stelux AI GPU Dashboard", once, and
// nothing in the bar wraps or is cut. (Where the bar shows the mark alone, the style sheet keeps it so already.)
function fitBrand(){
 const name=$('#bar .brand small')
 if(!name)return
 const brand=name.parentElement,row=brand.parentElement
 name.classList.remove('tight')
 if(getComputedStyle(name).position==='absolute')return
 const need=name.scrollWidth+(parseFloat(getComputedStyle(brand).columnGap)||0)
 name.classList.add('tight')
 const at=brand.getBoundingClientRect(),gap=parseFloat(getComputedStyle(row).columnGap)||0
 const same=[...row.children].filter(n=>getComputedStyle(n).position!=='fixed').map(n=>n.getBoundingClientRect())
  .filter(r=>r.width&&r.top<at.bottom&&r.bottom>at.top).sort((a,b)=>a.left-b.left)
 let free=0
 for(let i=1;i<same.length;i++)free+=same[i].left-same[i-1].right-gap
 name.classList.toggle('tight',free<need+24)
}
addEventListener('resize',fitBrand)
document.fonts?.ready?.then(fitBrand)
// Where the data comes from and when the readings on screen were taken. Redrawn on its own while a refresh runs.
function status(){
 const old=privateView&&!failed&&fetched&&Date.now()-fetched>tooOld()
 const name=privateView?(failed?odd?T('Answer unreadable','回复无法读取'):T('Disconnected','连接中断'):old?T('Older readings, updating','读数较旧，正在更新'):busy?T('Refreshing','更新中'):cloud?T('Cloud','云端连接'):T('Local connection','本机连接')):T('Demo data','示例数据')
 return `<span class="state">${point(privateView&&!failed&&!old?'green':'orange')}${name}${shown?' · '+T('updated ','更新于 ')+stamp(shown):''}</span>`
}
function showStatus(){
 const s=$('.state')
 if(s)s.outerHTML=status()
 $('[data-act="refresh"]')?.classList.toggle('spin',busy)
}
// With all hosts shown, the two chips of one host are there hidden and empty: the title keeps its outline, so choosing a host
// changes it in place (the heading glides, the chips come in from the left) instead of putting a new heading in.
const heading=()=>screen==='manage'?`<h1 tabindex="-1">${hostName(data.hosts[host])}</h1>${button('home',T('Back to the overview of all hosts','返回全部主机的总览'),I('back',14)+labels().overview,'chip quiet')}`:
 `<h1 tabindex="-1" class="tabname">${labels()[screen]}</h1>${host>-1?button('all',T('Show all hosts','显示全部主机'),T('Only ','仅看 ')+hostName(data.hosts[host])+I('close',12),'chip')+button('manage'+host,T('Manage this host','管理这台主机'),I('wrench',13)+T('Manage','管理'),'chip quiet'):
 '<button type="button" class="chip" hidden></button><button type="button" class="chip quiet" hidden></button>'}`
// The hosts the "totals may be partial" banner names on this view. The overview and the host page list every problem with its fix,
// so the banner is for the other pages.
const partialHosts=()=>screen==='overview'||screen==='manage'?[]:visible().filter(h=>flagged(h).length)
// A closed banner shows again while it would list a problem it did not list when it was closed. That is decided for the view on
// screen and kept nowhere, so a tab that shows other hosts cannot undo a close made in another.
const unlisted=bad=>bad.some(h=>flagged(h).some(x=>!closed.has(listedKey(data.hosts.indexOf(h),x))))
function notices(){
 const bad=partialHosts()
 return `${newNodes().filter(n=>!away('f:'+n.h)).map(n=>`<p class="notice found${going('f:'+n.h)}" data-note="f:${n.h}"><span>${I('plus',15)} <b>${T('New machine in your Lium account','Lium 账户里有新机器')}</b>${T(': ','：')}${e(nodeName(n))} · ${nodeLine(n)}
 <span class="acts">${button('addn '+n.h,T('Add this machine to the dashboard','把这台机器加入看板'),T('Add to dashboard','加入看板'),'link')}${button('hiden '+n.h,T('Do not offer this machine again','不再提示这台机器'),T('Not now','不再提示'),'link')}</span></span>${shutButton('f:'+n.h)}</p>`).join('')}${failed&&!away('n:lost')?banner('n:lost',(odd?T('The service answered, but this page could not read the answer. These are the readings from ','服务有回复，但这个页面读不懂。下面是 '):T('Connection lost. These are the readings from ','连接中断。下面是 '))+stamp(shown)+T('. Retrying.',' 的读数，正在重试。'),' role="alert"'):''}
 ${bad.length&&(!away('n:partial')||unlisted(bad))?banner('n:partial',T('Some readings are unavailable or need review. Totals may be partial.','部分读数不可用或需核查，合计可能不完整。')+' '+bad.map(h=>hostName(h)+' · '+flagged(h).map(issueName).join(T(', ','、'))).join(' / ')):''}`
}
// A banner: one thing to tell, and a control to close it.
const banner=(k,text,more='')=>`<p class="notice${going(k)}" data-note="${k}"${more}><span>${text}</span>${shutButton(k)}</p>`
// The per-GPU history is written as each host's readings arrive. When it falls behind them, its figures are older than the rest of the page.
const lagging=g=>!!g&&N(g.updated)&&data.hosts.some(h=>h.online)&&data.time-g.updated>900
// A closed notice stays closed while what it told lasts. Once that is over its key is dropped, so the next time shows again:
// a problem that came back, the next loss of connection.
function forget(){
 const live=new Set(newNodes().map(n=>'f:'+n.h))
 // While the service has no list of the account's machines (a host not reporting), the closed ones stay closed.
 if(!data.account)for(const k of closed)if(k.startsWith('f:'))live.add(k)
 data.hosts.forEach((h,i)=>{
  for(const p of problems(h))live.add('p:'+i+':'+p.key)
  for(const x of flagged(h))live.add(listedKey(i,x))
 })
 if(failed)live.add('n:lost')
 if(data.hosts.some(h=>flagged(h).length))live.add('n:partial')
 if(lagging(cardHistory()))live.add('n:behind')
 // A notice about one billing day is over with that day and never comes back as another: closed, it stays closed.
 for(const k of closed)if(DAYNOTE.exec(k)?.[2]>=day(data.time-LOGDAYS*86400).replaceAll('-',''))live.add(k)
 // The settlement notice and what it listed, over every host. Without the account's records at hand nobody can say it is over.
 if(payBook().ok||payless){for(const k of payMatters())live.add(k).add('n:pay')}
 else for(const k of closed)if(k==='n:pay'||k.startsWith('m:'))live.add(k)
 if(!closed.has('n:pay'))for(const k of live)if(k.startsWith('m:'))live.delete(k)
 // The marks of what the partial banner listed go with its close. Whether a problem brings it back depends on the view (see
 // unlisted()), so nothing here does: what is let go of depends on the answer alone.
 if(!closed.has('n:partial'))for(const k of live)if(k.startsWith('q:'))live.delete(k)
 // A key another tab closed waits for an answer this tab asked for after hearing of it: an older one may not show its matter yet.
 for(const [k,t] of learned)if(asked>t)learned.delete(k)
 let changed=false
 for(const k of closed)if(!live.has(k)&&!leaving.has(k)&&!learned.has(k)){letGo(k);changed=true}
 if(changed)keep()
}
// The host menu is drawn once for a host list and a language. A refresh leaves it alone, so it cannot close while open.
const menu=()=>lng+'|'+data.hosts.map(hostText).join('|')
function top(){
 return `<div class="title"><div><div class="eyebrow"><i class="lium"></i>LIUM <span>/</span> ${T('AI RENTALS','AI 出租')}</div>
 <div class="row heading">${heading()}</div></div><div class="row controls">
 ${status()}<div class="pmslot${wideSlot()?' wide':''}">${pmSlot()}</div>
 <select aria-label="${T('Filter hosts','筛选主机')}" id="filter" data-menu="${e(menu())}" class="${host>-1?'on':''}"${screen==='pulse'?' hidden':''}><option value="-1">${T('All hosts','全部主机')}</option>${data.hosts.map((h,i)=>`<option value="${i}" ${i===host?'selected':''}>${hostName(h)}</option>`).join('')}</select>
 ${privateView?button('refresh',T('Refresh data','刷新数据'),I('refresh'),'square '+(busy?'spin':'')):''}</div></div>
 <div id="notices">${notices()}</div>`
}
// The days the income panel shows, on the viewer's clock (P9): the last n local days, each with its lines (each card's money and
// electricity in that day, see lines()) and their totals. value: the day's income in full, estimates included (P3); rec: what the
// ledger recorded of it; utc: the UTC billing days it takes money from. An open day is unfinished (today) or takes money from a
// day Lium is still settling, so it is drawn apart from closed days.
// With no count: the day filter's days (its range where one is chosen). With a count: the last n days, whatever is chosen.
// On Earnings they are Lium's UTC billing days, for the figures on top, the table and the GPUs alike, so all of them add up to one
// another (owner, 2026-12-21); its 8 and 24 hour windows stay hours up to now.
const byBill=()=>screen==='earn'&&!dayHrs
function utcDays(n,r){
 const today=day(data.time),last=r&&r.b<today?r.b:today,k=!r?n:r.a<=last?dayCount({a:r.a,b:last}):1
 return Array.from({length:k},(_,i)=>{const date=nextDate(last,i-(k-1)),from=Date.parse(date+'T00:00:00Z')/1000;return {date,from,end:from+86400,to:Math.min(from+86400,data.time),today:date===today}})
}
function series(n,r=null,h=0){
 let bill=false
 if(n===undefined){n=period;r=dayRange;h=dayHrs;bill=byBill()}
 const b=book(),k='s'+(bill?'u':'')+n+'|'+(r?r.a+'~'+r.b:'')+'|'+h+'|'+host+'|'+rate
 if(b.memo.has(k))return b.memo.get(k)
 const wins=bill?utcDays(n,r):localDays(n,r,h),all=lines(wins)
 const out=wins.map(w=>{
  const mine=all.filter(l=>l.win===w&&l.touched),t=tot(mine),utc=utcDates(w.from,w.to)
  const rows=hosts().flatMap(h=>(h.ledger||[]).filter(r=>utc.includes(r.date)))
  const has=mine.length>0
  return {...w,lines:mine,t,utc,rows,value:has?t.income/100:null,rec:has?t.rec/100:null,est:has?t.est/100:null,pending:mine.some(l=>l.pending),
   open:mine.some(l=>l.open)||w.today,late:has&&Object.values(lateOf(mine)).some(v=>v>0),approx:has&&(t.soft||mine.some(l=>l.how.norate))}
 })
 b.memo.set(k,out)
 return out
}
// The UTC days a stretch of time touches.
function utcDates(a,b){const out=[];for(let d=Math.floor(a/86400)*86400;d<b;d+=86400)out.push(day(d));return out}
// The UTC billing days of Lium's ledger the chosen days take money from, oldest first, each as a window of its own: the whole UTC
// day (today's up to now). Lium's tables list these.
function billDays(days){
 const dates=[...new Set(days.flatMap(d=>d.utc))].sort(),now=day(data.time)
 return dates.map(date=>{const from=Date.parse(date+'T00:00:00Z')/1000;return {date,from,end:from+86400,to:Math.min(from+86400,data.time),today:date===now,utc:true}})
}
// The lines of those billing days, as series() gives them for local days: one per card and UTC day.
function billLines(days){
 const wins=billDays(days),b=book(),k='u'+wins.map(w=>w.date).join()+'|'+host+'|'+rate
 if(b.memo.has(k))return b.memo.get(k)
 const all=lines(wins).filter(l=>l.touched),out=wins.map(w=>({...w,lines:all.filter(l=>l.win===w)}))
 b.memo.set(k,out)
 return out
}
// Per-card history. The private service keeps a row per card and day. A local viewer only has each host's own last week.
function cardHistory(){
 if(data.gpus?.days.length||data.gpus?.months?.length)return data.gpus
 const days=data.hosts.flatMap((h,i)=>(h.split||[]).map(r=>{const c=h.cards.find(c=>c.id===r.id);return {...r,host:i,name:c?.name,label:c?.label}}))
 return days.length?{days,months:null}:null
}
// ---- Days on the viewer's own clock (P9) ----
// A day on this page runs from the viewer's midnight to the next: "today" is today where they are, not the UTC day. The zone is
// read in one place only, viewZone(): the browser's zone now; the product can later return the zone saved with the account. It is
// not the tariff's zone (where a rig is, for its time-of-use prices), which never moves with the viewer. Lium settles by UTC day:
// its ledger tables keep those days and say so.
// Asking the browser costs a formatter each time and the page asks thousands of times a draw, so the answer is kept for a minute
// (a change of the computer's zone shows within one).
let zoneKept=null,zoneAt=-1e9
const viewZone=()=>{
 const now=Date.now()
 if(zoneKept&&now-zoneAt<60000)return zoneKept
 try{zoneKept=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'}catch{zoneKept='UTC'}
 zoneAt=now
 return zoneKept
}
const wallFmts=new Map(),walls=new Map()
// A moment's date and time of day in the viewer's zone. A zone this browser does not know reads as UTC.
function wall(t){
 const z=viewZone(),k=z+' '+t
 let w=walls.get(k)
 if(w)return w
 let f=wallFmts.get(z)
 if(!f){
  const o={year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',second:'numeric',hourCycle:'h23'}
  try{f=new Intl.DateTimeFormat('en-US',{...o,timeZone:z})}catch{f=new Intl.DateTimeFormat('en-US',{...o,timeZone:'UTC'})}
  wallFmts.set(z,f)
 }
 const p={}
 for(const x of f.formatToParts(new Date(t*1000)))p[x.type]=x.value
 w={y:+p.year,m:+p.month,d:+p.day,h:+p.hour%24,mi:+p.minute,s:+p.second}
 w.date=String(w.y).padStart(4,'0')+'-'+pad(w.m)+'-'+pad(w.d)
 if(walls.size>4000)walls.clear()
 walls.set(k,w)
 return w
}
// Seconds the viewer's clock is ahead of UTC at a moment (a half or three quarters of an hour too), and a moment's local date.
const zoneOffset=t=>{const w=wall(t);return Date.UTC(w.y,w.m-1,w.d,w.h,w.mi,w.s)/1000-t}
const localDate=t=>wall(t).date
// (Written as wall() writes a date: toISOString() writes a year past 9999 as +033658-…, which no later step could read.)
const nextDate=(date,k=1)=>{const [y,m,d]=date.split('-').map(Number),t=new Date(Date.UTC(y,m-1,d+k));return String(t.getUTCFullYear()).padStart(4,'0')+'-'+pad(t.getUTCMonth()+1)+'-'+pad(t.getUTCDate())}
// The first moment of a local date: its midnight, or the first moment of it where a change of the clocks skipped midnight. A day the
// clocks go forward has 23 hours, one they go back 25.
const dayStarts=new Map()
function dayStart(date){
 const k=viewZone()+' '+date
 let t=dayStarts.get(k)
 if(t!==undefined)return t
 const [y,m,d]=date.split('-').map(Number),base=Date.UTC(y,m-1,d)/1000
 t=base-zoneOffset(base)
 t=base-zoneOffset(t)
 if(localDate(t)!==date||localDate(t-1)===date){
  let lo=t-8*3600,hi=t+8*3600
  while(hi-lo>1){const mid=Math.floor((lo+hi)/2);if(localDate(mid)<date)lo=mid;else hi=mid}
  t=hi
 }
 if(dayStarts.size>2000)dayStarts.clear()
 dayStarts.set(k,t)
 return t
}
// The last n days on the viewer's clock, oldest first: [from, end) each, today ending now (to). With a range r: its days (a day
// after today is not counted).
// With hours h (8 or 24): one window instead, the hour now on the viewer's clock and the h−1 before it, unfinished (hrs: h).
function localDays(n=period,r=null,h=0){
 if(h>0){const now=data.time,w=wall(now),cur=now-w.mi*60-w.s,from=cur-(h-1)*3600;return [{date:localDate(now),from,end:cur+3600,to:now,today:true,hrs:h}]}
 const today=localDate(data.time)
 let last=today
 if(r){last=r.b<today?r.b:today;n=r.a<=last?dayCount({a:r.a,b:last}):1}
 return Array.from({length:n},(_,k)=>{
  const date=nextDate(last,k-(n-1)),from=dayStart(date),end=dayStart(nextDate(date))
  return {date,from,end,to:Math.min(end,data.time),today:date===today}
 })
}
// Whole cents, half up (away from zero). Every money figure of a row is rounded this way, and every total on the page is the sum of
// the rows' figures as shown, so a day adds up to its rows and the head to its days, to the cent.
const cent=x=>N(x)&&x?Math.sign(x)*Math.round(Math.abs(x)*100+1e-7):0
// Money itself is kept exact, in whole micro-dollars, and is never rounded before it is added up: a figure is the exact sum of what it
// covers, rounded to cents once (half up, away from zero), as Lium's own pages do. So the head, the bars, the tables, a sheet and a
// file show one amount for one thing, whichever way they got to it.
const microOf=x=>N(x)&&x?Math.round(x*1e6):0
const centOf=m=>N(m)&&m?Math.sign(m)*Math.floor((Math.abs(m)+5000)/1e4):0
// A line's or a sum's exact money: rent, idle, extra, adj in full (estimates included); r…: what is final of each; pool: the own
// pool's estimate inside idle; l…: what of each waits past Lium's usual time; u…: what of each is off Lium's list with no booked line.
const MKEYS=['rent','idle','extra','adj','pool','rrent','ridle','rextra','radj','lrent','lidle','lextra','ladj','urent','uidle','uextra','uadj']
const zeroM=()=>Object.fromEntries(MKEYS.map(k=>[k,0]))
// Its cents: every figure from its own exact amount. soft: some of it is not final. wait: what still waits at Lium (pending, the late
// part included); late, odd: those two parts of what is not final, in all and by source.
// What still waits, in cents: the whole less what is booked and what is unverified, each rounded once, so that the sums shown beside
// one another add up (booked + pending = total). Never below nothing while something waits.
const restCents=(total,booked,open,pending)=>total-booked-open===pending&&pending>0?Math.max(0,centOf(total)-centOf(booked)-centOf(open)):centOf(pending)
// The kinds of a period's income as they stand beside its total: each rounded once from its exact amount, and where that leaves them
// a cent or two off the rounded total, a cent goes to (or from) the kinds the rounding moved furthest the other way (the largest
// remainder), in a fixed order, so that the kinds add up to the total as shown. A kind that earned something is never shown as nothing.
function fitCents(parts,whole){
 const c=parts.map(centOf),d=centOf(whole)-c.reduce((a,b)=>a+b,0),s=Math.sign(d)
 if(!d||Math.abs(d)>parts.length||parts.reduce((a,b)=>a+b,0)!==whole)return c
 const order=parts.map((v,i)=>[(v/1e4-c[i])*s,i]).filter(([,i])=>!(parts[i]>0&&c[i]+s<=0)&&parts[i]!==0).sort((a,b)=>b[0]-a[0]||a[1]-b[1])
 if(order.length<Math.abs(d))return c
 for(let k=0;k<Math.abs(d);k++)c[order[k][1]]+=s
 return c
}
const fitKinds=t=>{const m=t.m,[rent,idle,extra,adj]=fitCents([m.rent,m.idle,m.extra,m.adj],m.rent+m.idle+m.extra+m.adj);return {...t,rent,idle,extra,adj}}
// The same for the payments section's exact sums: the text of each kind.
const umKinds=(t,ks=['rent','idle','extra','adj'])=>{const c=fitCents(ks.map(k=>t[k]||0),ks.reduce((a,k)=>a+(t[k]||0),0));return Object.fromEntries(ks.map((k,i)=>[k,usd(c[i]===0&&t[k]?t[k]/1e6:c[i]/100)]))}
function centsOf(m){
 const rec=m.rrent+m.ridle+m.rextra+m.radj,income=m.rent+m.idle+m.extra+m.adj,late=m.lrent+m.lidle+m.lextra+m.ladj,odd=m.urent+m.uidle+m.uextra+m.uadj
 return {rent:centOf(m.rent),idle:centOf(m.idle),extra:centOf(m.extra),adj:centOf(m.adj),pool:centOf(m.pool),rrent:centOf(m.rrent),ridle:centOf(m.ridle),rextra:centOf(m.rextra),radj:centOf(m.radj),
  rec:centOf(rec),income:centOf(income),est:centOf(income-rec),erent:centOf(m.rent-m.rrent),eidle:centOf(m.idle-m.ridle),eextra:centOf(m.extra-m.rextra),eadj:centOf(m.adj-m.radj),
  settled:centOf(rec),pend:centOf(income-rec),wait:restCents(income-m.pool,rec,odd,income-rec-m.pool-odd),lateAll:centOf(late),odd:centOf(odd),soft:income!==rec,
  late:{rent:centOf(m.lrent),idle:centOf(m.lidle),extra:centOf(m.lextra),adj:centOf(m.ladj)},unsure:{rent:centOf(m.urent),idle:centOf(m.uidle),extra:centOf(m.uextra),adj:centOf(m.uadj)}}
}
// ---- Money by the minute: each card's UTC ledger day placed in the time it belongs to (P3, P9) ----
// Lium settles per host and UTC day. A host's day is shared out between its cards as the service splits it (the per-GPU history),
// and each card's day is placed in time by what the card did: rent over its rented minutes × the lease's rate, the rented extra with
// it, idle pay over its idle minutes (locked for Pearl, or unlocked without a renter), adjustments evenly over the day. A local day,
// an hour of the 1-day chart or any other stretch takes each card day's share of it, so local days add up exactly to the UTC days
// they cover. A day with no minute-by-minute record (from before the hosts sent one) is spread evenly over its hours, marked.
// What is not settled yet (today, and the days Lium is still settling) carries an estimate (P3), never counted as recorded: rent at
// least the leases' rate × their time in the day; idle pay as Lium's preliminary figure, or the idle minutes × the card's settled pay
// per idle hour (its host's, or its model's, when it has none of its own); the rented extra at the card's settled extra per rented
// hour. Once Lium settles the day, its own figures replace every estimate.
// One card's runs [from, to, state] in seconds, kept days and the 48 hours joined (the newest 48 hours win where they overlap).
const runsMemo=new WeakMap()
function cardRuns(h,id){
 let m=runsMemo.get(h)
 if(!m)runsMemo.set(h,m=new Map())
 if(m.has(id))return m.get(id)
 const tl=h.timeline,t=(tl?.cards||[]).find(x=>x.id===id),start=t&&N(tl.at)?tl.at:Infinity,seg=[]
 for(const d of h.tl_days||[]){
  if(d.card!==id)continue
  const base=Date.parse(d.day+'T00:00:00Z')/1000
  if(!N(base))continue
  for(const [a,b,s] of d.seg){const x=base+a*60,y=Math.min(base+b*60,start);if(N(x)&&N(y)&&y>x&&TL_STATES.includes(s))seg.push([x,y,s])}
 }
 if(N(start))for(const [a,b,s] of t.seg){const x=start+a*60,y=start+b*60;if(N(x)&&N(y)&&y>x&&TL_STATES.includes(s))seg.push([x,y,s])}
 seg.sort((p,q)=>p[0]-q[0])
 const runs=[]
 for(const r of seg){const p=runs.at(-1);if(p&&r[0]<p[1]){if(r[1]>p[1])runs.push([p[1],r[1],r[2]])}else runs.push(r)}
 m.set(id,runs)
 return runs
}
// The stretches a card was on standby (no renter and no job running), in seconds: the service keeps each card's standby minutes
// from the mode in every reading (owner, 2026-12-20: 「分出来」: the timeline's three states cannot tell a card that mines from one
// with no job). The last 48 hours come with the answer (h.sb), older days as runs of state 's' in the kept days; both joined,
// and only where the card's own runs say it had no renter.
const sbMemo=new WeakMap()
function standbyRuns(h,id){
 let m=sbMemo.get(h)
 if(!m)sbMemo.set(h,m=new Map())
 if(m.has(id))return m.get(id)
 const raw=[]
 for(const d of h.tl_days||[]){
  if(d.card!==id)continue
  const base=Date.parse(d.day+'T00:00:00Z')/1000
  if(!N(base))continue
  for(const [a,b,k] of d.seg)if(k==='s'&&N(a)&&N(b)&&b>a)raw.push([base+a*60,base+b*60])
 }
 const sb=h.sb,t=N(sb?.at)?(sb.cards||[]).find(x=>x.id===id):null
 for(const r of t?.runs||[])if(N(r[0])&&N(r[1])&&r[1]>r[0])raw.push([sb.at+r[0]*60,sb.at+r[1]*60])
 raw.sort((x,y)=>x[0]-y[0])
 const joined=[],out=[],free=cardRuns(h,id).filter(r=>r[2]!=='r')
 for(const r of raw){const q=joined.at(-1);if(q&&r[0]<=q[1])q[1]=Math.max(q[1],r[1]);else joined.push([...r])}
 let k=0
 for(const [a,b] of joined){
  while(k<free.length&&free[k][1]<=a)k++
  for(let j=k;j<free.length&&free[j][0]<b;j++){const x=Math.max(a,free[j][0]),y=Math.min(b,free[j][1]);if(y>x)out.push([x,y])}
 }
 m.set(id,out)
 return out
}
// The rentals the answer knows on one card (or every card of a host: id null), each with its rate (null: not known yet). The service
// lists the last 30 days' (its newest 60); a rental running now is known from the card itself, up to the host's latest report.
function leasesOf(i,id){
 const h=data.hosts[i],out=[]
 for(const l of data.power?.leases||[])if(l.tag===TAGS[i]&&(id===null||l.gpu===id)&&N(l.start)&&N(l.last)&&l.last>l.start)out.push({gpu:l.gpu,start:l.start,end:l.last,rate:N(l.rate)&&l.rate>=0?l.rate:null})
 for(const c of h.cards){
  const p=c.lease
  if((id!==null&&c.id!==id)||!p?.running||!N(p.start))continue
  const end=Math.max(p.start,N(h.at)&&h.at>0?h.at:data.time),same=out.find(l=>l.gpu===c.id&&Math.abs(l.start-p.start)<300)
  if(same){same.end=Math.max(same.end,end);if(same.rate===null&&N(p.rate))same.rate=p.rate}
  else out.push({gpu:c.id,start:p.start,end,rate:N(p.rate)?p.rate:null})
 }
 return out
}
// The hours of a settled card day that were idle. A day whose time was not all on record (the card was not sampled all day: its
// free and rented time fall well short of the day, as before a host's first readings) counts 24 h less its rented hours (its rent
// at the asking price, or the rented time on record, whichever is more): more hours than it may have had, so a lower rate, never a
// higher one. guess: counted that way.
function idleHours(r,ask){
 const span=N(r.span)&&r.span>0?r.span:86400,free=Math.max(0,N(r.free)?r.free:0),rented=Math.max(0,N(r.rented)?r.rented:0)
 if(free+rented>=span*.9)return {h:free/3600,guess:false}
 // Lium's rent is the owner's 95% of the price: its rented hours are rent ÷ (asking price × 95%).
 const out=Math.max(rented/3600,N(ask)&&ask>0&&N(r.rent)&&r.rent>0?r.rent/(ask*SHARE):0)
 return {h:Math.max(free/3600,span/3600-out),guess:true}
}
// Lium's announcement of 17 December 2026 (its Discord): through a calculation error, incentives paid from 9 to 15 December 2026
// were about 20% too high, and from then some models' idle pay is lower. Those days are marked where a day's figures show, and
// left out of the estimates while other settled days remain.
const OVERPAID={from:'2026-12-09',to:'2026-12-15'}
const overpaid=date=>typeof date==='string'&&date>=OVERPAID.from&&date<=OVERPAID.to
const overpaidTag=()=>badge(T('Overpaid ~20%','多发约 20%'),'gray')+hint(T('Lium overpaid ~20%','Lium 多发约 20%'),T('Lium announced on 17 December 2026 that, through a calculation error, the incentives it paid from 9 to 15 December were about 20% too high (it did not say it would take them back), and that it lowered some models\' idle pay. These days are left out of the idle pay estimates.','Lium 在 2026-12-17 的公告里说：12-09 到 12-15 因计算错误，激励奖励多发了约 20%（没有说要追回），并下调了部分型号的空闲补助。这几天不用来估算空闲补助。'))
// The settled days an idle pay estimate goes by: the newest RECENT (owner, 2026-12-18: Lium changes its rates, and an average
// of two weeks would lag behind them for two weeks).
const RECENT=3
// Pearl idle pay per idle hour over the newest RECENT settled days (of the last 14) of the given cards of a host, the days Lium
// overpaid left out while others remain. null: under an hour to go by. guess: some of those hours were counted by idleHours' rule.
// skip: a UTC day left out (P4 compares a settled day with what the other days predict for it).
function idleStats(h,ids,skip=null,any=false){
 const i=data.hosts.indexOf(h),from=day(data.time-14*86400),today=day(data.time),first=any?null:tierFrom(h),rows=[],gaps=gapsOf(payBook())
 for(const r of cardHistory()?.days||[]){
  if(r.host!==i||!ids.has(r.id)||r.pending||r.date===today||r.date===skip||!N(r.idle)||r.idle<0||r.date<from||first&&r.date<first)continue
  const x=idleHours(r,h.price)
  if(x.h>0)rows.push({date:r.date,pay:r.idle,h:x.h,guess:x.guess,blind:gaps.length>0&&R.gapIn(r.date,gaps)>0})
 }
 const newest=list=>{const dates=[...new Set(list.map(r=>r.date))].sort().slice(-RECENT);return list.filter(r=>dates.includes(r.date))}
 // A day with hours Lium got no reports for pays less than the rate, so it is left out as well.
 let use=newest(rows.filter(r=>!overpaid(r.date)&&!r.blind))
 if(sum(use,r=>r.h)<1)use=newest(rows)
 const pay=sum(use,r=>r.pay),hours=sum(use,r=>r.h),guess=use.some(r=>r.guess)
 // A host that changed mode is paid by other rules from then on (Spot's idle pay is at most 80% of Secure's): its idle pay is
 // estimated from its whole days in the present mode only. Until one has settled, from its earlier days, and marked estimated.
 if(hours<1)return first?idleStats(h,ids,skip,true):null
 return {pay:pay/hours,guess:guess||any&&!!tierFrom(h),older:any&&!!tierFrom(h),got:pay,hours}
}
// The rate a card's idle minutes are estimated at: its own; else its host's; else the average of cards of the same model on the
// other hosts. how: 'own', 'host' or 'model'. null: nothing settled to go by yet.
function idleRateOf(h,id,skip=null){
 const own=id?idleStats(h,new Set([id]),skip):null
 if(own)return {...own,how:'own'}
 const host=idleStats(h,new Set(h.cards.map(c=>c.id).concat(id?[id]:[])),skip)
 if(host)return {...host,how:'host'}
 const like=data.hosts.filter(x=>x!==h&&sameModel(x.model,h.model)).map(x=>idleStats(x,new Set(x.cards.map(c=>c.id)),skip)).filter(Boolean)
 return like.length?{pay:sum(like,x=>x.pay)/like.length,guess:like.some(x=>x.guess),how:'model'}:null
}
// A card's rented extra per rented hour over its settled days (the last 14). 0 without any.
function extraRateOf(i,id,any=false){
 const from=day(data.time-14*86400),today=day(data.time),first=any?null:tierFrom(data.hosts[i])
 let x=0,hours=0
 for(const r of cardHistory()?.days||[])if(r.host===i&&(id===null||r.id===id)&&!r.pending&&r.date!==today&&r.date>=from&&!(first&&r.date<first)&&N(r.extra)&&N(r.rented)&&r.rented>0){x+=r.extra;hours+=r.rented/3600}
 // Rented extra is a Secure and FLEX reward: a host that changed mode counts its rentals in the present mode only, as idle pay.
 return hours>=1?x/hours:first?extraRateOf(i,id,true):0
}
// Every card day of the answer, built once per answer and zone.
const books=new WeakMap()
function book(){
 const z=viewZone()
 let b=books.get(data)
 if(!b||b.zone!==z){b={zone:z,units:cardDays(),memo:new Map()};books.set(data,b)}
 return b
}
function cardDays(){
 const g=cardHistory(),today=day(data.time),out=[]
 data.hosts.forEach((h,i)=>{
  const mine=new Map()
  for(const r of g?.days||[])if(r.host===i&&typeof r.date==='string'&&[r.rent,r.idle,r.extra,r.adj,r.pool].some(N))(mine.get(r.date)||mine.set(r.date,[]).get(r.date)).push(r)
  // A host's day is counted when its ledger has it (a host without a ledger list: from its cards' rows).
  const led=Array.isArray(h.ledger)?new Map():null
  if(led)for(const r of h.ledger){
   if(typeof r.date!=='string')continue
   const was=led.get(r.date)
   led.set(r.date,was?{...was,...Object.fromEntries(fields.map(k=>[k,N(was[k])||N(r[k])?(N(was[k])?was[k]:0)+(N(r[k])?r[k]:0):null])),pending:was.pending||r.pending}:r)
  }
  // Today before Lium has written its line: a day with nothing recorded yet, so its estimates (rent from the leases, idle pay from
  // the idle time) count from the first minute after UTC midnight.
  if(led&&!led.has(today)&&!silent(h)&&h.cards.length){
   led.set(today,{date:today,rent:null,idle:null,extra:null,adj:null,pending:true})
   if(!mine.has(today))mine.set(today,h.cards.filter(c=>c.id).map(c=>({host:i,id:c.id,date:today,name:c.name||h.model,label:c.label||null,pending:true})))
  }
  for(const date of led?led.keys():mine.keys()){
   const L=led?led.get(date):null,cs=mine.get(date)||[],n=cs.length
   // The cards' shares of each of the host's figures: as the service split them, else by rented or idle time, else evenly.
   const shares=(k,time)=>{
    if(!n)return []
    const v=cs.map(r=>r[k]),s=sum(cs,r=>r[k])
    if(v.every(N)&&Math.abs(s)>1e-9&&(k==='adj'||v.every(x=>x>=0)))return v.map(x=>x/s)
    const w=cs.map(r=>time&&N(r[time])&&r[time]>0?r[time]:0),sw=sum(w,x=>x)
    return sw>0&&k!=='adj'?w.map(x=>x/sw):cs.map(()=>1/n)
   }
   const sh={rent:shares('rent','rented'),idle:shares('idle','free'),extra:shares('extra','rented'),adj:shares('adj')}
   const isToday=date===today,start=Date.parse(date+'T00:00:00Z')/1000
   // What of the day is final and what still waits, part by part: the one word on it, which the daily table goes by as well. A host
   // without a ledger list has its cards' flags alone.
   const flag=k=>isToday?'today':['idle','extra'].includes(k)&&cs.some(r=>r.pending)?R.levelOf(date,data.time,payBook().rules)==='normal'?'pending':'delayed':'settled'
   const S=L?dayStates(h,date):null,word={}
   for(const k of fields)word[k]=S?{key:S.parts[k].key,final:S.parts[k].final,why:S.parts[k].why}:{key:flag(k),final:flag(k)==='settled',why:''}
   const waits=k=>['today','pending','delayed'].includes(word[k].key)
   // A host that stopped reporting: its day ends at its last report. A day it was silent all through keeps the money the ledger
   // has for it (spread over the day so far) and its metered cost, with nothing estimated for it.
   let len=isToday||silent(h)?hostSecs(i,date):86400
   const dark=len<=0
   if(dark)len=isToday?data.time-start:86400
   const end=start+len
   if(!N(start)||end<=start)continue
   const each=n?cs.map((r,j)=>({id:r.id,r,j})):[{id:null,r:null,j:0}]
   for(const {id,r,j} of each){
    const val=k=>L?(N(L[k])?(n?L[k]*sh[k][j]:L[k]):null):(N(r?.[k])?r[k]:null)
    const u={i,h,id,key:i+'/'+(id??''),r,date,start,end,today:isToday,word,pending:waits('idle')||waits('extra'),rentOpen:waits('rent'),open:isToday||fields.some(k=>!word[k].final),
     name:r?.name||h.model,label:r?.label??null,rent:val('rent'),idle:val('idle'),extra:val('extra'),adj:val('adj'),pool:N(r?.pool)&&r.pool>0?r.pool:0,
     // Whether Lium has a figure for the host's day: then a card without a share of it has none to come.
     lium:{idle:L?.idle>0,extra:L?.extra>0}}
    placeDay(u)
    // What is not final counts as an estimate, Lium's own figure for it first; what Lium has no figure for yet is worked out (guess()).
    u.est=Object.fromEntries(fields.map(k=>[k,!word[k].final&&N(u[k])?u[k]:0]))
    if(u.open&&!dark)guess(u)
    else u.how={prelim:u.est.idle>0}
    // Own-pool mining counts as idle income (owner, 2026-12-20). The service adds the pool's estimate up per card and day (pool):
    // an estimate on every day, settled or not, so it goes with the estimated idle pay.
    u.est.idle+=u.pool
    out.push(u)
   }
  }
 })
 return out
}
// Where a card day's money goes in time: its runs inside the day, rented ones weighted by the lease's rate, and the time with no
// readings (gaps: before a host's first readings, or while it was away).
function placeDay(u){
 const {h,i,id,start,end}=u,ask=N(h.price)?h.price:null
 const ids=id===null?[...new Set([...(h.timeline?.cards||[]).map(t=>t.id),...(h.tl_days||[]).map(d=>d.card)])]:[id]
 const leases=leasesOf(i,id),runs=[]
 for(const c of ids)for(const [a,b,s] of cardRuns(h,c)){
  const x=Math.max(a,start),y=Math.min(b,end)
  if(y<=x)continue
  if(s!=='r'){runs.push([x,y,'i',1]);continue}
  const mine=l=>id!==null||l.gpu===c,mid=(x+y)/2,l=leases.find(l=>mine(l)&&l.start<=mid&&l.end>=mid)||leases.find(l=>mine(l)&&l.start<y&&l.end>x)
  runs.push([x,y,'r',(l&&N(l.rate)?l.rate:ask)||1])
 }
 runs.sort((p,q)=>p[0]-q[0])
 const W={r:0,i:0,s:0},cover=[]
 let rented=0,idle=0
 for(const [x,y,k,w] of runs){
  if(k==='r'){W.r+=(y-x)*w;rented+=y-x}else{W.i+=y-x;idle+=y-x}
  W.s+=y-x
  const p=cover.at(-1)
  if(p&&x<=p[1])p[1]=Math.max(p[1],y);else cover.push([x,y])
 }
 // The open day's last minutes after its latest reading are only not uploaded yet: they take none of the day's money (else the part
 // of the day's rent its readings do not account for would land in those seconds, a spike at "now" on the hour charts).
 const tail=u.today&&cover.length?Math.max(0,end-cover.at(-1)[1]):0
 u.tail=tail<=900?tail:0
 u.runs=runs;u.W=W;u.cover=cover;u.G=Math.max(0,end-start-sum(cover,c=>c[1]-c[0])-u.tail)
 // Without a record of its minutes, the card's own rented and idle time from the lease samples.
 const r=u.r
 u.rentedSecs=runs.length?rented:Math.max(0,N(r?.rented)?r.rented:0)
 u.idleSecs=runs.length?idle:Math.max(0,N(r?.free)?r.free:0)
 u.recorded=!!runs.length
 u.leases=leases
}
// The idle seconds of a card day in hours for which Lium got no reports: it pays nothing for them, now or later.
function blindIdle(u,idle=u.idleSecs){
 const gaps=gapsOf(payBook())
 if(!gaps.length)return 0
 return Math.min(idle,u.recorded?sum(u.runs,([a,b,k])=>k==='i'?sum(gaps,g=>Math.max(0,Math.min(b,g.to)-Math.max(a,g.from))):0):R.gapIn(u.date,gaps))
}
// The estimates of a card day that is not settled, where Lium has no figure yet. Only a part that still waits is estimated: never one
// that is final, nor one that is off Lium's list of open days without a booked line (that keeps Lium's figure, marked unverified).
function guess(u){
 const {h,i,id,start,end,est}=u,ask=N(h.price)?h.price:null,how={},waits=k=>['today','pending','delayed'].includes(u.word[k].key)&&(k==='rent'||u.word[k].why!=='unknown')
 // Rent: Lium books it as a rental runs, at the owner's 95%, and only idle pay settles later (idle_settling). So a past day
 // Lium has booked rent on keeps Lium's figure; today, and a day with none booked yet, add what the leases say is still to
 // come: 95% of their rate × their time in the day so far.
 let byLease=0,asked=false,leased=0
 for(const l of u.leases){
  const o=Math.min(l.end,end)-Math.max(l.start,start)
  if(o<=0)continue
  leased+=o
  const rate=N(l.rate)?l.rate:ask
  if(!N(rate))continue
  if(!N(l.rate))asked=true
  byLease+=o/3600*rate*SHARE
 }
 // A day with no minute-by-minute record takes its rented time from the leases where the samples have none.
 if(!u.recorded&&!(u.rentedSecs>0))u.rentedSecs=Math.min(leased,end-start)
 const rent=N(u.rent)?u.rent:0
 if(waits('rent')&&(u.today||!(rent>0))&&byLease>rent+.0005){est.rent=byLease;how.lease=true;how.asked=asked}
 // Idle pay: Lium's preliminary figure (a zero for a card that idled is Lium not having worked it out yet), else the idle time ×
 // the card's rate.
 const idleSecs=u.recorded?u.idleSecs:u.r&&N(u.r.free)?u.idleSecs:Math.max(0,end-start-u.rentedSecs)
 if(!waits('idle')||N(u.idle)&&(u.idle>0||u.lium.idle||idleSecs<1800))how.prelim=est.idle>0
 else if(idleSecs>0){
  const rate=idleRateOf(h,id)
  if(rate){est.idle=Math.max(0,idleSecs-blindIdle(u,idleSecs))/3600*rate.pay;how.rate=rate}
  else how.norate=true
 }
 if(waits('extra')&&!(N(u.extra)&&(u.extra>0||u.lium.extra||u.rentedSecs<1800))&&u.rentedSecs>0)est.extra=u.rentedSecs/3600*extraRateOf(i,id)
 u.idleSecs=idleSecs
 u.how=how
}
// What is booked of a card day: each part once it is final.
const recOf=u=>Object.fromEntries(fields.map(k=>[k,u.word[k].final&&N(u[k])?u[k]:0]))
// The shares of a card day's rented, idle and even parts that fall in [a, b). Rent goes over the rented minutes as far as their
// leases' rate × time accounts for it, and the rest over the time with no readings (a rental before the first readings); idle pay goes
// over the idle minutes and the time with no readings alike; adjustments evenly. Money with no minute of its kind and no gap (rent
// booked on a day the readings show no rental) goes over every minute on record. A day with no readings at all is spread evenly.
// rs, is: the rented and idle seconds on record in [a, b).
function weigh(u,a,b){
 const x0=Math.max(a,u.start),y0=Math.min(b,u.end),len=u.end-u.start
 if(y0<=x0||len<=0)return {r:0,i:0,e:0,rs:0,is:0}
 let r=0,i=0,s=0,rs=0,is=0,cov=0
 for(const [x,y,k,w] of u.runs){const o=Math.min(y,y0)-Math.max(x,x0);if(o>0){if(k==='r'){r+=o*w;rs+=o}else{i+=o;is+=o};s+=o}}
 for(const [x,y] of u.cover){const o=Math.min(y,y0)-Math.max(x,x0);if(o>0)cov+=o}
 const tl=u.tail?Math.max(0,Math.min(y0,u.end)-Math.max(x0,u.end-u.tail)):0
 const e=(y0-x0)/len,gap=Math.max(0,y0-x0-cov-tl),G=u.G,seen=u.W.s>0?s/u.W.s:e
 if(!u.recorded){rs=u.rentedSecs*e;is=u.idleSecs*e}
 const R=recOf(u).rent+(u.est?.rent||0)
 let fr
 if(u.W.r>0){const alpha=G>0&&R>0?Math.min(1,u.W.r/3600/R):1;fr=alpha*r/u.W.r+(1-alpha)*(G>0?gap/G:0)}
 else fr=G>0?gap/G:seen
 const I=u.W.i+G
 return {r:fr,i:I>0?(i+gap)/I:seen,e,rs,is}
}
// A card day's money in [a, b): what is recorded and what is estimated, each by its kind.
function piece(u,a,b){
 const f=weigh(u,a,b),rec=recOf(u)
 return {rent:rec.rent*f.r,idle:rec.idle*f.i,extra:rec.extra*f.r,adj:rec.adj*f.e,erent:u.est.rent*f.r,eidle:u.est.idle*f.i,eextra:u.est.extra*f.r,eadj:u.est.adj*f.e,
  f,rs:f.rs,is:f.is,spread:u.G>(u.end-u.start)*.1&&f.e>1e-9&&f.e<1-1e-9}
}
// The electricity of a host's UTC day, counted as the income head counts it (hostSpend), and shared between its card days: by each
// card's metered share of the day, else its GPU's own energy, else evenly. null cost: no price or no reading to go by.
function dayCost(i,date){
 const b=book(),k='c'+i+' '+date+' '+rate
 if(b.memo.has(k))return b.memo.get(k)
 const h=data.hosts[i],x=hostSpend(h,new Set([date]),pastRate())
 const v={cost:x.out||!N(x.spend)?null:x.spend,wh:x.kwh*1000,whole:x.n>0&&x.full===x.n&&!x.own,own:x.own,out:x.out,missing:!x.out&&!N(x.spend)&&x.n>0,n:x.n,full:x.full,gpu:x.gpu,est:x.est,met:x.met||0,past:x.past||0,pastWh:x.pastWh||0}
 b.memo.set(k,v)
 return v
}
function unitCost(u){
 const b=book(),k='u'+u.key+' '+u.date+' '+rate
 if(b.memo.has(k))return b.memo.get(k)
 const d=dayCost(u.i,u.date),all=b.units.filter(x=>x.i===u.i&&x.date===u.date)
 // The day a host changed cards: the old cards share the estimate for their hours (past), the present cards the rest.
 const old=pastCard(u.i,u.id),split=d.past>0&&all.some(x=>pastCard(x.i,x.id))&&all.some(x=>!pastCard(x.i,x.id))
 const mates=split?all.filter(x=>pastCard(x.i,x.id)===old):all
 let f=1
 if(mates.length>1){
  // The cards' shares of the host's day: as metered that day; a day not metered, by each card's own metered average (the day filled
  // in at the cards' averages, scaled to the host's); else by their own energy readings; else evenly.
  const metered=mates.map(x=>x.id?cardShare(x.i,x.id,x.date)?.cost:null),avg=mates.map(x=>x.id?average(x.i,x.id)?.cost:null),own=mates.map(x=>N(x.r?.wh)&&x.r.wh>0?x.r.wh:null)
  const w=metered.every(N)&&sum(metered,v=>v)>0?metered:avg.every(N)&&sum(avg,v=>v)>0?avg:own.every(N)?own:mates.map(()=>1),all=sum(w,v=>v)
  f=all>0?w[mates.indexOf(u)]/all:1/mates.length
 }
 const pool=split?(old?d.past:d.cost-d.past):d.cost,poolWh=split?(old?d.pastWh:d.wh-d.pastWh):d.wh,met=split&&old?0:d.met||0
 // costMet: the part of the cost from hours metered; costEst: the rest, estimated (owner: keep the two apart).
 const v={...d,cost:N(pool)?pool*f:null,wh:N(poolWh)?poolWh*f:null}
 v.costMet=N(v.cost)?Math.min(v.cost,met*f):0
 v.costEst=N(v.cost)?Math.max(0,v.cost-v.costMet):0
 b.memo.set(k,v)
 return v
}
// The share of a host day's electricity in [a, b): by the hours the answer carries for it (power.hours), else by time over the part
// of the day the host is charged for.
function costShare(u,a,b){
 const len=u.end-u.start,x=Math.max(a,u.start),y=Math.min(b,u.end)
 if(y<=x||len<=0)return 0
 const hrs=hourCosts(u.i,u.date)
 if(hrs){let s=0;for(const [t,c] of hrs){const o=Math.min(t+3600,y)-Math.max(t,x);if(o>0)s+=c*o/3600};return s/hrs.total}
 return (y-x)/len
}
// A host's metered cost by UTC hour of one day, when the answer carries hours ({tag, hour, cost} each); null otherwise.
function hourCosts(i,date){
 const p=data.power,list=Array.isArray(p?.hours)?p.hours:null
 if(!list)return null
 const b=book(),k='h'+i+' '+date
 if(b.memo.has(k))return b.memo.get(k)
 const start=Date.parse(date+'T00:00:00Z')/1000,m=list.filter(x=>x&&x.tag===TAGS[i]&&N(x.hour)&&N(x.cost)&&x.cost>=0&&x.hour>=start&&x.hour<start+86400).map(x=>[x.hour,x.cost])
 const total=sum(m,x=>x[1]),v=total>0?Object.assign(m,{total}):null
 b.memo.set(k,v)
 return v
}
// One card's UTC day in the book, if its host's ledger has the day.
const unitAt=(i,id,date)=>book().units.find(u=>u.i===i&&u.id===id&&u.date===date)
// The card days of the chosen hosts (all hosts: every=true) that touch [a, b).
const unitsIn=(a,b,every=false)=>{const keep=new Set(every?data.hosts:hosts());return book().units.filter(u=>keep.has(u.h)&&u.start<b&&u.end>a)}
// A card day's figures in whole cents. Each of its host's day figures is rounded half up once (what the ledger recorded, and the
// whole with the estimates), and those cents are shared out over the host's cards by their amounts, so a settled host day shows
// Lium's own figure to the cent and its cards add up to it exactly. rent, idle, extra, adj: in full, estimates included; r…: what
// the ledger recorded of each; cost: null without a price.
function unitCents(u){
 const b=book(),k='c'+u.key+' '+u.date+' '+rate
 if(b.memo.has(k))return b.memo.get(k)
 const mates=b.units.filter(x=>x.i===u.i&&x.date===u.date),recs=mates.map(recOf),out=mates.map(()=>({}))
 const share=(c,ws)=>spread(c,ws.map(Math.abs))
 for(const f of ['rent','idle','extra']){
  const r=recs.map(x=>x[f]),e=mates.map(x=>x.est?.[f]||0),R=cent(sum(r,x=>x)),A=share(R,r),E=share(cent(sum(r,x=>x)+sum(e,x=>x))-R,e)
  // The same in exact micro-dollars (m): the host day's own figure, shared out to the micro-dollar.
  const Rm=microOf(sum(r,x=>x)),Am=share(Rm,r),Em=share(Math.max(0,microOf(sum(r,x=>x)+sum(e,x=>x))-Rm),e)
  out.forEach((v,j)=>{v['r'+f]=A[j];v[f]=A[j]+E[j];(v.m??={})['r'+f]=Am[j];v.m[f]=Am[j]+Em[j]})
 }
 // A host day's adjustments are final or not as one.
 const adjs=mates.map((x,j)=>recs[j].adj+x.est.adj),adj=share(cent(sum(adjs,x=>x)),adjs),pool=share(cent(sum(mates,x=>x.pool||0)),mates.map(x=>x.pool||0))
 const adjm=share(microOf(sum(adjs,x=>x)),adjs),poolm=share(microOf(sum(mates,x=>x.pool||0)),mates.map(x=>x.pool||0))
 mates.forEach((x,j)=>{
  Object.assign(out[j].m,{adj:adjm[j],radj:x.word.adj.final?adjm[j]:0,pool:Math.max(0,Math.min(poolm[j],out[j].m.idle-out[j].m.ridle))})
  const c=unitCost(x),v=Object.assign(out[j],{adj:adj[j],radj:x.word.adj.final?adj[j]:0,pool:Math.min(pool[j],out[j].idle),cost:c.out?0:N(c.cost)?hostCents(x):null})
  v.costEst=N(v.cost)&&c.cost>0?Math.min(v.cost,Math.max(0,Math.round(v.cost*c.costEst/c.cost))):0
  b.memo.set('c'+x.key+' '+x.date+' '+rate,v)
 })
 return b.memo.get(k)
}
// A card's cents of its host day's electricity: the host day's cost rounded once and shared out over its cards by their shares, so
// the cards of a host day add up to the host's own figure to the cent.
function hostCents(u){
 const mates=book().units.filter(x=>x.i===u.i&&x.date===u.date),cs=mates.map(x=>unitCost(x)),own=unitCost(u)
 if(mates.length<2||cs.some(c=>c.out||!N(c.cost)))return cent(own.cost)
 return spread(cent(sum(cs,c=>c.cost)),cs.map(c=>c.cost))[mates.indexOf(u)]
}
// Whole cents shared out in proportion to weights, adding up to the whole exactly (largest remainders). Without any weight, evenly.
function spread(c,ws){
 if(ws.length===1||!c)return ws.map((_,j)=>j?0:c)
 const w=ws.map(x=>N(x)&&x>0?x:0),even=!(sum(w,x=>x)>0)
 return apportion(even?ws.map(()=>1):w,Math.abs(c)).map(x=>x*Math.sign(c))
}
// A card day cut at the viewer's midnights: one slice per local date it touches (two at most, but on a day the clocks change), each
// with its share of the day's money and electricity, exact (p, cs) and in cents (c). The cents of each figure are shared out over the
// slices so they add up to the day's: a local day and a UTC day both take whole slices, so they add up to each other to the cent.
// at: more moments to cut at, the edges of an hour window (last 8 or 24 hours), so it takes exactly the part of each day inside it.
function slices(u,at=[]){
 const more=at.filter(t=>t>u.start&&t<u.end),b=book(),k='p'+u.key+' '+u.date+' '+rate+(more.length?' '+more.join():'')
 if(b.memo.has(k))return b.memo.get(k)
 let cuts=[u.start]
 for(let d=localDate(u.start),n=0;n<4;n++){const t=dayStart(d=nextDate(d));if(t>=u.end)break;if(t>cuts.at(-1))cuts.push(t)}
 cuts.push(u.end)
 if(more.length)cuts=[...new Set([...cuts,...more])].sort((x,y)=>x-y)
 const ps=[]
 for(let j=0;j+1<cuts.length;j++)if(cuts[j+1]>cuts[j])ps.push({u,date:localDate(cuts[j]),from:cuts[j],to:cuts[j+1],p:piece(u,cuts[j],cuts[j+1]),cs:costShare(u,cuts[j],cuts[j+1])})
 const C=unitCents(u),fr=x=>x.p.f.r,fi=x=>x.p.f.i,fe=x=>x.p.f.e
 const cols={rent:[C.rent,fr],idle:[C.idle,fi],pool:[C.pool,fi],extra:[C.extra,fr],adj:[C.adj,fe],rrent:[C.rrent,fr],ridle:[C.ridle,fi],rextra:[C.rextra,fr],radj:[C.radj,fe],cost:[C.cost,x=>x.cs],costEst:[C.costEst,x=>x.cs]}
 for(const x of ps)x.c={}
 for(const [name,[c,w]] of Object.entries(cols)){const v=N(c)?spread(c,ps.map(w)):null;ps.forEach((x,j)=>x.c[name]=v?v[j]:null)}
 // The exact money of each slice: what is final, what is estimated and the own pool's part are shared out one by one, so each slice's
 // whole is the sum of its parts to the micro-dollar.
 const M=C.m,mc={rrent:[M.rrent,fr],erent:[M.rent-M.rrent,fr],ridle:[M.ridle,fi],eidle:[M.idle-M.ridle-M.pool,fi],pool:[M.pool,fi],rextra:[M.rextra,fr],eextra:[M.extra-M.rextra,fr],radj:[M.radj,fe],eadj:[M.adj-M.radj,fe]}
 const ms=Object.fromEntries(Object.entries(mc).map(([name,[c,w]])=>[name,spread(c,ps.map(w))]))
 ps.forEach((x,j)=>{const g=k=>ms[k][j];x.m={rent:g('rrent')+g('erent'),idle:g('ridle')+g('eidle')+g('pool'),extra:g('rextra')+g('eextra'),adj:g('radj')+g('eadj'),pool:g('pool'),rrent:g('rrent'),ridle:g('ridle'),rextra:g('rextra'),radj:g('radj')}})
 // Settled: the income of a day Lium has settled (owner: keep settled and still settling apart).
 for(const x of ps)x.c.settled=u.open?0:(x.c.rent||0)+(x.c.idle||0)+(x.c.extra||0)+(x.c.adj||0)
 b.memo.set(k,ps)
 return ps
}
// One line per card (or host, where the service has no split) and window: its money and electricity in it, in cents (c) and exact.
// A window takes the slices of card days inside it: a day on the viewer's clock (wins from localDays) or a UTC billing day
// (billDays). A line's figures are the sums of its slices' cents; its net is its income less its electricity as shown.
function lines(wins,every=false){
 const out=[]
 for(const w of wins){
  const by=new Map()
  for(const u of unitsIn(w.from,w.end??w.to,every)){
   const cost=unitCost(u)
   for(const x of slices(u,w.hrs?[w.from,w.end]:[])){
    if(x.from<w.from-1||x.to>(w.end??w.to)+1)continue
    let l=by.get(u.key)
    if(!l)by.set(u.key,l={key:u.key,i:u.i,h:u.h,id:u.id,name:u.name,label:u.label,date:w.date,win:w,units:[],slices:[],rent:0,idle:0,extra:0,adj:0,erent:0,eidle:0,eextra:0,eadj:0,
     cost:0,wh:0,costKnown:true,costWhole:true,costOut:false,costMissing:false,costOwn:false,rs:0,is:0,span:0,open:false,pending:false,today:false,spread:false,how:{},touched:true,
     c:{rent:0,idle:0,extra:0,adj:0,pool:0,rrent:0,ridle:0,rextra:0,radj:0,cost:0,costEst:0,settled:0},m:zeroM()})
    if(!l.units.includes(u))l.units.push(u)
    l.slices.push(x)
    const p=x.p
    for(const k of ['rent','idle','extra','adj','erent','eidle','eextra','eadj','rs','is'])l[k]+=p[k]
    l.span+=x.to-x.from
    l.open||=u.open;l.pending||=u.pending||u.rentOpen&&(u.rent>0||u.est.rent>0);l.today||=u.today;l.spread||=p.spread
    for(const [k,v] of Object.entries(u.how||{}))if(v)l.how[k]=v
    for(const k of Object.keys(l.c))if(N(l.c[k]))l.c[k]=N(x.c[k])?l.c[k]+x.c[k]:null
    for(const k of Object.keys(x.m))l.m[k]+=x.m[k]
    // What of it is not final, by the word on its part: late, or off Lium's list with no booked line.
    for(const k of fields){const w=u.word[k],open=x.m[k]-x.m['r'+k]-(k==='idle'?x.m.pool:0);if(w.key==='delayed')l.m['l'+k]+=open;else if(w.key==='unverified'&&!w.final)l.m['u'+k]+=open}
    if(N(cost.cost)){l.cost+=cost.cost*x.cs;l.wh+=cost.wh*x.cs;if(!cost.whole)l.costWhole=false;if(cost.own)l.costOwn=true}
    else if(cost.out)l.costOut=true
    else if(cost.missing||cost.n>0){l.costKnown=false;if(cost.missing)l.costMissing=true}
   }
  }
  for(const l of by.values())out.push(round(l))
 }
 return out
}
// A line's totals from its cents. rec: what the ledger recorded (the 已记录 figure, P3); est: the rest of its income, estimated.
function round(l){
 const c=l.c
 Object.assign(c,centsOf(l.m))
 if(!l.costKnown||!N(c.cost))c.cost=c.costEst=null
 // Net: income less Lium's 5% payout fee (not on own-pool mining) and the electricity.
 c.fee=feeOf(c.income-(c.pool||0))
 c.net=N(c.cost)?c.income-c.fee-c.cost:null
 // A host with no power reading at all: its electricity is left out of the sums (counted 0), and its lines show none.
 l.noCost=l.costOut&&!c.cost&&!l.wh
 l.rc={rent:c.rrent,idle:c.ridle,extra:c.rextra,adj:c.radj}
 return l
}
// The sum of lines' cents, field by field (a field any line lacks stays null).
// Its fee is 5% of its own income (fitFees() above) and its net its income less that fee and the electricity, to the cent.
function tot(list){
 const t={cost:0,costEst:0,net:0,wh:0,rs:0,is:0},m=zeroM()
 for(const l of list){for(const k of Object.keys(t))if(k==='wh'||k==='rs'||k==='is')t[k]+=l[k];else if(N(t[k]))t[k]=N(l.c[k])?t[k]+l.c[k]:null;for(const k of MKEYS)m[k]+=l.m[k]}
 // The money: the exact sum of the lines, rounded once. Never the sum of the lines' own cents.
 Object.assign(t,centsOf(m),{m})
 t.fee=feeOf(t.income-(t.pool||0));t.net=N(t.net)&&N(t.cost)?t.income-t.fee-t.cost:null
 return t
}
// ---- Electricity over past days: metered where the service metered, filled in where it did not ----
// The service meters each host hour by hour, writes a day per host and UTC day, and the page shares a host's day out between
// its cards. A ledger day it metered in full is taken as metered. One it metered only in part (metering began that day, or the
// readings stopped for a while) is filled to the whole day (hostSecs) at that day's own average. One it did not meter at all is filled at
// the host's (or the card's) average over the days it did. Only where there is nothing metered at all do the GPUs' own readings
// stand in, which leaves out the CPU, the rest of the host and the power supply. Each figure says which of these it is.
// The seconds a metered day covers: its longest-metered part (the energy rows end at the host's last report).
const meteredSecs=d=>Math.max(0,...d.parts.map(p=>p.seconds||0))
// The seconds of a UTC day one host is charged electricity for: the whole day, today only as far as it has gone, and a host that
// stopped reporting only up to its last report. Its energy rows end there and what it did after is not known, so its day is not
// filled past that moment (it might be off, and its ledger is frozen there too).
// What the page cannot tell apart: a host switched off for part of a day and one whose readings were lost. Both leave the day
// metered in part, and both are filled to the day. The odometers bridge a gap in the reports of up to 6 hours, so in practice a
// day metered in part is the day metering began, or a host down for longer than that; the basis line says so.
function hostSecs(i,date){
 const h=data.hosts[i],start=Date.parse(date+'T00:00:00Z')/1000,last=h&&silent(h)&&N(h.at)&&h.at>0?h.at:data.time
 return Math.max(0,Math.min(start+86400,data.time,last)-start)
}
// A metered day counts as whole when it covers the day bar a few minutes (a live answer moves the clock past the last energy row).
// So does a day with no energy rows yet that has hardly begun: the first minutes after UTC midnight, before the service writes it.
const wholeDay=(secs,want)=>secs>=want*.95-900
// What one host, or one card, cost per second on average over the days the service metered it: cost and energy at the wall.
// Kept for one set of power data. null: under an hour metered.
const averages=new WeakMap()
function average(i,id=null){
 const p=data.power
 if(!p||!N(i))return null
 let m=averages.get(p)
 if(!m){m=new Map();averages.set(p,m)}
 const k=i+' '+id
 if(!m.has(k)){
  let cost=0,wh=0,secs=0
  for(const d of p.days){
   if(d.tag!==TAGS[i])continue
   const s=meteredSecs(d),c=id?cardShare(i,id,d.day):{cost:d.cost,wh:wallWh(d)}
   if(c&&s>=600){cost+=c.cost;wh+=c.wh;secs+=s}
  }
  m.set(k,secs>=3600?{cost:cost/secs,wh:wh/secs}:null)
 }
 return m.get(k)
}
// The price an estimate of past days uses: what the metered days cost per kWh at the wall on average, so a past month is not
// priced at the time-of-use period of this moment. Without metered days, the price now.
const pastRates=new WeakMap()
function pastRate(){
 const p=data.power
 if(p&&!pastRates.has(p)){const wh=sum(p.days,wallWh);pastRates.set(p,wh>0?sum(p.days,d=>d.cost)/wh*1000:null)}
 return (p&&pastRates.get(p))??rate
}
// How one host's UTC day is to be counted. Every figure of a host-day goes through here, so the income head, the 1-day host table
// and the cards agree: metered when the service metered (about) all of it; filled to the day at that day's own average when it
// metered part of it (f: the metered figures times this); at the host's metered average (or the card's) when it metered none.
// whole: metered, nothing filled in. null: the host has under an hour metered in all, so its GPUs' own readings stand in.
function hostDay(i,date){
 if(!average(i))return null
 const want=hostSecs(i,date),d=powerDay(i,date),s=d?meteredSecs(d):0
 if(wholeDay(s,want))return {d,want,f:d?1:0,whole:true}
 return s>=600?{d,want,f:want/s,whole:false}:{d:null,want,f:0,whole:false}
}
// One host's electricity for one UTC day, by hostDay: cost and energy at the wall.
function hostCost(i,date){
 const x=hostDay(i,date)
 if(!x)return null
 // Part of the day on cards the host has no longer (a card swap), with no wall meter on them: the hours metered stay as metered and
 // the rest is that hardware's own estimate (oldRate), kept apart (past) so it goes to those cards and not to the present ones.
 // met: the cost of the hours metered; the rest of cost is estimated.
 const old=x.whole?[]:pastOn(i,date),r=old.length?oldRate(i,old):null
 if(r){
  const s=x.d?meteredSecs(x.d):0,left=Math.max(0,x.want-s),m=x.d?{cost:x.d.cost,wh:wallWh(x.d)}:{cost:0,wh:0}
  return {cost:m.cost+r.cost*left,wh:m.wh+r.wh*left,whole:false,d:x.d,met:m.cost,past:{cost:r.cost*left,wh:r.wh*left}}
 }
 if(x.d||x.whole)return {cost:x.d?x.d.cost*x.f:0,wh:x.d?wallWh(x.d)*x.f:0,whole:x.whole,d:x.d,met:x.d?x.d.cost:0}
 const a=average(i)
 return {cost:a.cost*x.want,wh:a.wh*x.want,whole:false,d:null,met:0}
}
// One card day's electricity: its share of its host's day, counted as hostDay counts the host (so the cards add up to it), or for
// a day the service did not meter, the card's metered average over the days it did.
// whole: metered over the whole day. null: the host has no metered day to go by.
function dayPower(r){
 const x=hostDay(r.host,r.date)
 if(!x)return null
 const c=x.d?cardShare(r.host,r.id,r.date):null
 // The day of a card swap: the present card was in the host only for the hours metered, so they are not filled to the whole day.
 if(c&&!x.whole&&!pastCard(r.host,r.id)&&pastOn(r.host,r.date).length)return {cost:c.cost,wh:c.wh,whole:false}
 if(c)return {cost:c.cost*x.f,wh:c.wh*x.f,whole:x.whole}
 if(x.whole&&!x.d)return {cost:0,wh:0,whole:true}
 const a=average(r.host,r.id)
 return a?{cost:a.cost*x.want,wh:a.wh*x.want,whole:false}:null
}
// The day rows of one card's month, when the answer holds every one of them (the current month, and any month the 32 days of
// day rows reach back over in full). null for an older month: only its month total is kept.
function monthDays(m){
 const list=(data.gpus?.days||[]).filter(r=>r.host===m.host&&r.id===m.id&&r.date.startsWith(m.month))
 return list.length&&list.length>=(m.days||0)?list:null
}
// Adds up day rows or month rows for one card or several. Month rows arrive with pending rewards already left out.
function tally(rows,monthly=false){
 const t={rent:0,idle:0,extra:0,adj:0,pool:0,rented:0,free:0,wh:0,metered:0,span:0,pending:0,even:0,days:0}
 let money=false
 for(const r of rows){
  const open=!monthly&&r.pending
  t.rent+=r.rent||0;t.adj+=r.adj||0;t.idle+=(open?0:r.idle||0)+(r.pool>0?r.pool:0);t.extra+=open?0:r.extra||0;t.pool+=r.pool>0?r.pool:0
  for(const f of ['rented','free','wh','metered','span'])t[f]+=r[f]||0
  t.pending+=monthly?r.pending||0:r.pending?1:0
  t.even+=monthly?r.even||0:r.basis==='even'?1:0
  t.days+=monthly?r.days||0:1
  money||=[r.rent,r.idle,r.extra,r.adj,r.pool].some(N)
 }
 t.recorded=money?t.rent+t.idle+t.extra+t.adj:null
 // The GPU's own energy for the whole span. Time with no power reading is filled at the average of the metered time.
 const span=Math.max(t.span,t.metered)
 t.kwh=t.metered>=600&&t.metered>=span/4?t.wh/1000*span/t.metered:null
 t.partial=N(t.kwh)&&t.metered<span*.95
 // Electricity, day by day: each day's share of the host's metered cost (a month is taken from its day rows where the answer
 // holds them all). What has nothing metered behind it, an older month or a card the service never metered, is its GPU's own
 // energy at the average metered price: an estimate that leaves out the rest of the host.
 let cost=0,wall=0,days=0,full=0,gw=0,gm=0,gs=0,guessed=0
 const guess=x=>{guessed++;gw+=x.wh||0;gm+=x.metered||0;gs+=Math.max(x.span||0,x.metered||0)}
 for(const r of rows){
  const list=monthly?monthDays(r):[r]
  if(!list){guess(r);continue}
  // A day the daily view has: its cost in the cents the daily view shows (the host day rounded once and shared out), so the month
  // is the sum of its days to the cent.
  for(const x of list){const p=dayPower(x);if(!p){
   // An old card's day on a host metered since (a card swap): the book's estimate for that hardware (oldRate), as the daily view.
   const u=pastCard(x.host,x.id)&&hostDay(x.host,x.date)?unitAt(x.host,x.id,x.date):null,uc=u?unitCost(u):null
   if(uc&&N(uc.cost)&&!uc.out){days++;cost+=unitCents(u).cost/100;wall+=uc.wh||0;continue}
   guess(x);continue};const u=unitAt(x.host,x.id,x.date),c=u?unitCents(u).cost:null;days++;cost+=N(c)?c/100:p.cost;wall+=p.wh;if(p.whole)full++}
 }
 const own=gm>=600&&gm>=gs/4?gw/1000*gs/gm:null,price=pastRate()
 if(rows.length&&!guessed){t.kwh=wall/1000;t.cost=cost;t.measured=full===days;t.partial=!t.measured;t.basis=t.measured?'metered':'partly'}
 else if(days){t.kwh=N(own)?wall/1000+own:null;t.cost=N(own)&&N(price)?cost+own*price:null;t.partial=true;t.basis='partly';t.gpuOnly=true}
 else{t.cost=N(t.kwh)&&N(price)?t.kwh*price:null;t.basis=N(t.cost)?'estimate':null;t.gpuOnly=N(t.cost)}
 t.fee=N(t.recorded)?feeOf(Math.round((t.recorded-t.pool)*100))/100:null
 t.net=N(t.recorded)&&N(t.cost)?cents(cents(t.recorded)-t.fee-cents(t.cost)):null
 return t
}
// What a card's electricity figure is, by name: metered in full, partly estimated, or its GPU's own estimate.
const powerName=t=>t.basis==='metered'?T('Power (metered)','电费（实测）'):t.basis==='partly'?T('Power (partly est.)','电费（部分估算）'):T('Est. power cost','电费估算')
// The hours each selected host has ledger days for among the given dates. A host is charged for power only on the
// days its own ledger covers, so one that joined later does not pull the fleet's net below the sum of its cards.
// Each day counts as hostSecs counts it: today so far, and a silent host's day up to its last report.
const ledgerHours=dates=>new Map(hosts().map(h=>{const i=data.hosts.indexOf(h);return [h,sum((h.ledger||[]).filter(r=>dates.has(r.date)),r=>hostSecs(i,r.date)/3600)]}))
// A host that reports no cards now: the energy of the cards its GPU history has on those dates, each card's metered average
// over the host's hours, or null when none of them has an hour of readings.
function pastCards(i,dates,hours){
 const rows=(data.gpus?.days||[]).filter(r=>r.host===i&&dates.has(r.date)),ids=[...new Set(rows.map(r=>r.id))]
 let kwh=0,any=false
 for(const id of ids){const x=rows.filter(r=>r.id===id),secs=sum(x,r=>r.metered);if(secs>=3600){kwh+=sum(x,r=>r.wh)/secs*hours*3.6;any=true}}
 return any?kwh:null
}
// Metered energy of every selected GPU over its host's ledger hours, or null when any card lacks enough readings.
function metered(dates,span){
 const g=data.gpus,cards=hosts().flatMap(h=>h.cards.map(c=>({host:data.hosts.indexOf(h),id:c.id,hours:span.get(h)}))).filter(c=>c.hours)
 if(!g||!cards.length||cards.some(c=>!c.id))return null
 let kwh=0,seen=0,all=0
 for(const c of cards){
  const rows=g.days.filter(r=>r.host===c.host&&r.id===c.id&&dates.has(r.date)),wh=sum(rows,r=>r.wh),secs=sum(rows,r=>r.metered)
  if(secs<3600)return null
  kwh+=wh/secs*c.hours*3.6
  seen+=Math.min(secs,c.hours*3600)
  all+=c.hours*3600
 }
 return {kwh,cover:seen/all,partial:seen/all<.95}
}
// One host's electricity over those of the given dates its ledger has, each day by hostCost. The income head and the 1-day host
// table both take it, so the table's rows add up to the head. own: the service never metered this host, so its GPUs' own
// readings (or its present draw) over its ledger hours stand in, at the average metered price: GPUs only. A host that reports
// no cards now (one that stopped reporting) is taken from its cards' rows in the GPU history. out: none of that either, so the
// host is left out of the cost (spend 0) and the caller says so; it no longer blanks the fleet's cost and net. spend null: no
// metered price to go by.
function hostSpend(h,dates,price){
 const i=data.hosts.indexOf(h),list=(h.ledger||[]).filter(r=>dates.has(r.date)).map(r=>r.date)
 const out={spend:0,kwh:0,n:list.length,full:0,gpu:0,est:0,own:false,out:false,met:0,past:0,pastWh:0}
 if(!list.length)return out
 if(!average(i)){
  const hours=sum(list,date=>hostSecs(i,date))/3600,m=metered(new Set(list),new Map([[h,hours]])),w=power([h])
  const k=m?m.kwh:N(w)?w/1000*hours:h.cards.length?null:pastCards(i,new Set(list),hours)
  return !N(price)?{...out,spend:null,own:true}:N(k)?{...out,spend:k*price,kwh:k,own:true}:{...out,own:true,out:true}
 }
 for(const date of list){
  const c=hostCost(i,date)
  out.spend+=c.cost;out.kwh+=c.wh/1000;out.met+=c.met||0
  if(c.past){out.past+=c.past.cost;out.pastWh+=c.past.wh}
  if(c.whole){out.full++;if(c.d){out.gpu+=sum(c.d.parts,p=>p.wh);out.est+=sum(c.d.parts,p=>p.est)}}
 }
 return out
}
// Earnings minus the power cost for the same days: metered where the service meters the hosts, otherwise from the GPUs' readings.
// Each host's UTC day is counted as hostSpend counts it (dayCost), its cards' shares of it are placed in time with their days (the
// service sends energy by UTC day: evenly over the part of the day the host is charged for, by the hour where the answer has
// hours), and the figures are the sums of the lines' cents, so income − cost = net to the cent on every line and in the head.
function net(days){
 const L=days.flatMap(d=>d.lines),live=days.filter(d=>N(d.value)),t=tot(L)
 const hours=sum(live,d=>(d.to-d.from)/3600)
 const waiting=live.filter(d=>d.pending).length
 const price=pastRate()
 // The host days these figures take electricity from, each counted once.
 const hd=new Map()
 for(const l of L)for(const u of l.units)hd.set(u.i+' '+u.date,dayCost(u.i,u.date))
 const n=sum([...hd.values()],x=>x.n),full=sum([...hd.values()],x=>x.full)
 const own=[...new Set([...hd].filter(([,x])=>x.own&&!x.out).map(([k])=>data.hosts[+k.split(' ')[0]]))]
 // A host whose GPUs' history stands in on some days and that has nothing on others is named once, as the first.
 const out=[...new Set([...hd].filter(([,x])=>x.out).map(([k])=>data.hosts[+k.split(' ')[0]]))].filter(h=>!own.includes(h))
 const missing=[...hd.values()].some(x=>x.missing),none=hd.size&&[...hd.values()].every(x=>x.out)
 // No host with a power reading at all: no cost, so no net either (not "$0.00").
 const spend=!L.length||missing||none||!N(t.cost)?null:t.cost/100,left=N(spend)&&N(t.net)?t.net/100:null,kwh=t.wh/1000
 const gpu=sum([...hd.values()],x=>x.gpu||0),est=sum([...hd.values()],x=>x.est||0),ratio=gpu>0?est/gpu:0
 const daily=N(left)&&hours?left/hours*24:null
 const metering=[...hd.keys()].some(k=>average(+k.split(' ')[0]))
 if(metering){
  const wallText=T(`${num(kwh,1)} kWh at the wall: GPUs and CPU from their counters, the rest of each host from the settings, plus the power supply's loss. Each hour is priced at its own time-of-use price; a UTC day's cost is placed in the hours it covers.${ratio>.02?` ${pct(ratio)} of the GPU and CPU energy had no counter reading and was estimated from the power reading.`:''}`,
   `整机耗电 ${num(kwh,1)} kWh：显卡和 CPU 来自硬件计数器，主机其他部分按设置估算，再加电源损耗。每小时按当时的分时电价计价，每个 UTC 日的电费按它覆盖的时段计入。${ratio>.02?`其中 ${pct(ratio)} 的显卡和 CPU 耗电没有计数器读数，按功耗读数估算。`:''}`)
  if(full===n&&!own.length&&!out.length)return {spend,left,kwh,name:T('Power cost (metered)','电费（实测）'),label:T('Net','净收益'),basis:wallText,waiting,daily,metered:true}
  const names=own.map(hostText).join(T(', ','、'))
  const basis=!N(spend)?T('Needs a power reading from every host.','需要每台主机的耗电读数。'):T(`Metered in full on ${full} of ${n} host-days. A day metered only in part is filled to the whole day (for a host that stopped reporting, to its last report) at that day's average, and a day not metered at the host's metered average. Hours a host was switched off cannot be told from hours without readings, so they are filled in too. `,`${n} 个主机日中有 ${full} 个全天实测。只测到部分时段的日子按当天平均补足全天（停止上报的主机只补到最后一次上报），没有实测的日子按这台主机的实测日平均估算。主机关机的时段与缺读数的时段无法区分，也会被补足。`)+wallText
   +(own.length?T(` ${names}: no metered days, so its GPUs' own power readings × ${perKwh(price)}/kWh, GPUs only.`,`${names} 没有实测日，按显卡自身功耗读数 × ${perKwh(price)}/kWh 估算，只算显卡。`):'')
   +(out.length?T(` ${out.map(hostText).join(', ')}: no power reading at all, so its electricity is left out.`,`${out.map(hostText).join('、')} 没有任何耗电读数，电费未计入。`):'')
  return {spend,left,kwh,name:T('Power cost (partly est.)','电费（部分估算）'),basis,waiting,daily}
 }
 // No host is metered: each host's GPUs' own readings, or their present draw, over its ledger hours, at the average metered price.
 const name=T('Est. power cost','电费估算')
 const basis=N(spend)?T(`Each host's GPU readings (their power over the time on record, or their present draw) × its hours on the ledger, ${num(kwh,1)} kWh × ${perKwh(price)}/kWh. GPUs only: read it as a guide, not a meter reading.`,`按每台主机的显卡读数（有记录时的平均功耗，或当前功耗）× 它有账单的小时数估算，共 ${num(kwh,1)} kWh × ${perKwh(price)}/kWh。只算显卡，仅供参考，不等于电表读数。`):T('Needs a current power reading from every GPU.','需要每张显卡的当前功耗读数。')
 return {spend,left,kwh,name,basis,waiting,daily}
}
// Opens the electricity rate. It shows the rate in use, so the estimate beside it explains itself.
const rateButton=()=>button('rate',T('Electricity price settings','电价设置'),(N(rate)?perKwh(rate)+'/kWh ':'')+I('edit',12),'mini')
// The head of an earnings panel. The large figure is the income: what Lium recorded (rent, settled rewards, adjustments),
// the figure to hold against Lium's own. Its caption says so and names the days it covers.
// Beside it, smaller and quieter: the electricity estimate and what is left after it. Without an estimate only the income is shown.
// The income and the net are the figures that count to a new value.
// A host that stopped reporting keeps its last ledger in the answer, so its money stays in every total; but what it earned since
// is missing until it reports again. While a host that reported in the last 30 days (the ledger's reach) is silent, the caption
// says the totals may be partial, and which host. The place is always there (hidden when not needed), so the caption updates where it is.
// On a narrow screen the note wraps only before its separator or between two hosts, never inside a host's name: each piece is
// kept whole (the first with the separator and the lead, the last with the tail), and the line may break between pieces.
const quietHosts=()=>hosts().filter(h=>silent(h)&&N(h.at)&&h.at>0&&data.time-h.at<30*86400)
function partialNote(){
 const quiet=quietHosts(),names=quiet.map(hostName),last=names.length-1
 const pieces=names.map((n,k)=>(k?'':T('Totals may be partial: ','合计可能不完整：'))+n+(k<last?T(',','、'):T(' not reporting',' 未上报')))
 return `<span class="orange"${quiet.length?'':' hidden'}>${pieces.map((p,k)=>(k?T(' ',''):' ')+'<span class="nb">'+p+'</span>').join('')}</span>`
}
// The income is what Lium recorded plus, for what it has not settled yet, the estimate (P3): marked ≈, with the two parts on a line
// of their own under it. The net takes the same estimate.
function income(n,gross,days,stack='',view='all'){
 const t=tot(days.flatMap(d=>d.lines)),approx=N(gross)&&(view==='pool'||(view==='lium'?(M=>M.rent+M.idle+M.extra+M.adj-M.pool!==M.rrent+M.ridle+M.rextra+M.radj)(t.m)||days.some(d=>d.lines.some(l=>l.how?.norate)):days.some(d=>d.approx))),late=N(gross)?lateOn([...new Set(days.flatMap(d=>d.utc||[]))]):0
 // Under the income: what Lium has settled and what is still settling (recorded but not settled, and the estimates), and the
 // electricity's metered and estimated parts (owner, 2026-12-18: keep them apart).
 // What is late is a part of what is pending: it is named inside it, never beside it as a sum of its own.
 const none=!N(gross),due=none?0:t.lateAll,odd=none?0:t.odd,pool=t.pool||0,open=t.wait,cest=N(t.costEst)&&N(n.left)?t.costEst:0
 const p=screen==='earn'&&!payless&&payBook().ok?paySums(payDays(days)).p:null
 // Lium's part is an estimate only where Lium's own money has estimates in it: the mining beside it always is one.
 const M=t.m,liumSoft=M.rent+M.idle+M.extra+M.adj-M.pool!==M.rrent+M.ridle+M.rextra+M.radj
 const whole=view==='all',lium=whole&&pool>0?`${T('Lium income','Lium 收入')} <b>${liumSoft?'≈ ':''}${usd((t.income-pool)/100)}</b>`:''
 const split=view==='pool'?miningRule():[open||odd||pool?[lium,t.settled?`${T('Booked by Lium','Lium 已记账')} <b>${usd(t.settled/100)}</b>`:'',
   open?`<span class="bit">${T('settling ','待结算 ')}<b>≈ ${usd(open/100)}</b>${hint(T('Settling','待结算'),estNote(days))}</span>${due?` <span class="bit orange">${T('of it delayed','其中延迟')} <b>≈ ${usd(due/100)}</b>${hint(T('Delayed','延迟'),(late?lateWhy(late):'')+T(...settleDelay()))}</span>`:''}`:'',
   odd?`${T('Unverified','未核实')} <b>≈ ${usd(odd/100)}</b>${hint(T('Unverified','未核实'),oddNote())}`:'',
   pool&&whole?`${miningName()} <b>≈ ${usd(pool/100)}</b>${hint(miningName(),miningRule())}`:'',
   p?`${T('Confirmed received, whole account','整个账户确认到账')} <b>${p.evidence&&!(p.waits&&!p.received)?um(p.received):T('Unverified','未核实')}</b>${hint(T('Confirmed received, whole account','整个账户确认到账'),T('Only what you confirmed as arrived, or imported from a statement. Lium\'s ledger alone never counts as received.','只算你确认到账、或从账单导入的金额。仅凭 Lium 的账本，绝不算到账。')+gapSp()+scopeWhy())}`:''].filter(Boolean).map(x=>x.startsWith('<span class="bit">')?x:`<span class="bit">${x}</span>`).join(' · '):'',
  cest&&whole?`${T('Power: metered ','电费：实测 ')}<b>${usd((t.cost-cest)/100)}</b> · ${T('estimated ','估算 ')}<b>≈ ${usd(cest/100)}</b>${hint(T('Estimated power','估算电费'),costNote())}`:''].filter(Boolean).join('<span class="gap"></span>')
 // Electricity is the whole machine's, whatever it earned with: a net is given for all income only.
 const apart=whole?'':`<div class="side"><span class="cost">${T('Net income is shown under All income: electricity is for the whole machine.','净收益见「全部收入」：电费按整机计算。')}</span></div>`
 const fee=N(n.left)&&(t.fee||!feeKnown)?`<span class="fee">${T('Lium fee '+feeTag(),'手续费 '+feeTag())} <b>${feeKnown?usd(-t.fee/100):'—'}</b>${hint(T('Lium fee '+feeTag(),'手续费 '+feeTag()),feeNote())}</span>`:''
 return `<div class="sum${stack}"><strong data-n>${approx?'≈ ':''}${usd(gross)}</strong><small class="hasest"${approx&&screen==='earn'?'':' hidden'}>${T('incl. estimates','含估算')}</small>${apart}${N(n.left)&&whole?`<div class="side"><span class="cost">${n.name} <b>${usd(-n.spend)}</b>${hint(n.name,n.basis)}${rateButton()}</span>${fee}<span class="left">${n.label||notes().net[0]} <b data-n${n.left<0?' class="orange"':''}>${approx||cest?'≈ ':''}${usd(n.left)}</b>${tipFor('net')}</span></div>`:''}
 <small class="cap"${quietHosts().length?'':' hidden'}>${partialNote()}</small><small class="recsplit"${split?'':' hidden'}>${split}</small></div>`
}
// The fee, in words, for its ⓘ.
const noFee=()=>T('Lium\'s fee is not known for your payout method, so none is taken off.','你的付款方式没有已知的手续费，所以没有扣除。')
const feeWords=s=>FEE===.05&&feeKnown?s:s.replace(/(^|[^\d])(?:5[\s\u00a0\u202f]?%|%\s?5(?!\d))/g,(m,x)=>x+(feeKnown?feeTag():'0%'))+(feeKnown?'':(cjk()?'':' ')+noFee())
const feeNote=()=>!feeKnown?noFee():FEE!==.05?T(`Payout fee: ${feeTag()} of the income shown, by your payout settings and records. Every net here is after it: income − fee − electricity.`,`付款手续费：显示收入的 ${feeTag()}，按你的付款设置和记录。这里的净收益都已扣除：收入 − 手续费 − 电费。`):T('Lium pays out in USDT less a 5% conversion fee on each payout, so it is 5% of the income shown. Every net here is after it: income − fee − electricity.','Lium 以 USDT 付款时，每笔付款收 5% 转换手续费，即显示收入的 5%。这里的净收益都已扣除：收入 − 手续费 − 电费。')
// The estimated part of the electricity, in words.
const costNote=()=>T('Hours with no meter reading: before metering began, or on cards a host has had since swapped out (from those cards\' own GPU readings, with the rest of the host at its metered average). Metered hours: GPU and CPU from their counters, the rest of the host from the settings.','没有电表读数的时段：开始计量之前，或主机换卡之前的旧显卡（按旧卡自己的显卡读数，主机其他部分按实测平均）。实测时段：显卡和 CPU 来自计数器，主机其他部分按设置。')
// What "unverified" means beside an amount, and whose payments the payouts are.
const oddNote=()=>T('No longer on Lium\'s list of open days, but no booked line for it has been seen either. It is counted neither as booked nor as pending.','已不在 Lium 的待结算清单里，但也没有看到入账记录，所以既不算已记账，也不算待结算。')
const scopeWhy=()=>T('Lium pays an account, not a host or a GPU, so payouts are always those of the whole account, whichever host is chosen.','Lium 按账户付款，不按主机或显卡付款，所以无论筛选哪台主机，付款都是整个账户的。')
// What the estimate in these days is made of, in words, for its ⓘ.
function estNote(days){
 const L=days.flatMap(d=>d.lines),how=k=>L.some(l=>l.how[k]),t=tot(L)
 const by=[t.erent?T(`rent ≈ ${usd(t.erent/100)} from the leases' rate × their time, beyond what the ledger has recorded so far`,`租金 ≈ ${usd(t.erent/100)}：租约单价 × 时长，超出账单目前已记的部分`):'',
  t.eidle?T(`idle pay ≈ ${usd(t.eidle/100)}${how('prelim')?', Lium\'s preliminary figure where it has one,':''} from the idle time × the card's settled pay per idle hour`,`空闲补助 ≈ ${usd(t.eidle/100)}${how('prelim')?'：有 Lium 预估数的用预估数，':'：'}其余按空闲时长 × 这张卡已结算日的每空闲小时平均`):'',
  t.eextra?T(`rented extra ≈ ${usd(t.eextra/100)}`,`出租奖励 ≈ ${usd(t.eextra/100)}`):''].filter(Boolean)
 return T('Days Lium has not settled yet are estimated: ','Lium 还没结算的日子先按估算计入：')+(by.length?by.join(T('; ','；')):T('nothing to add so far','目前没有要补的'))+T('. Once a day settles, Lium\'s own figures replace the estimate.','。结算后换成 Lium 的实际金额。')
  +(how('norate')?T(' A card with no settled idle pay to go by yet has its idle time left out.',' 还没有已结算补助可参照的显卡，空闲时间暂不计入。'):'')
  +(data.hosts.some(h=>tierFrom(h)&&tierFrom(h)>day(data.time-14*86400))?T(' A host that changed its rental mode has its idle pay estimated from its settled days in the new mode; until one has settled, from the days before, so the figure is only a guide.',' 切换过租赁模式的主机，空闲补助只按新模式下已结算的日子估算；新模式还没有结算日时先按切换前的日子估算，仅供参考。'):'')
}
// One bar for a total split into parts, each a button in its colour, with its legend under it (batch 2, the owner: concise,
// nothing said twice). Inside a part: only its share, in small figures, when the part is wide enough for it (fitBars()). The
// legend names every part drawn with its amount (≈ for an estimate; a late part's swatch is hollow like its part), and carries the share
// of a part too narrow to show it: every figure is shown once. A screen reader reads each part once, by its button (name, amount,
// share); the legend is for the eye and the pointer (a click on an entry opens what its part opens). Pointing at a part tells
// all of it and what it means; a part with an act opens a sheet with more on a click or a tap. Parts of zero or less are not
// drawn (the caller lists those), but keep a hidden place of the same shape, in the bar and in the legend, so a change of days
// updates them where they are. p.key: the part's name in the legend, when shorter than its full name (an estimate's, beside ≈).
// Drawn solid, estimates too (their amounts carry ≈); hollow only what Lium has not settled in its usual time (owner, 2026-12-21).
// openOf: what of some lines is not final, by source, in cents: late (still pending past that time) and unsure (off Lium's list of open
// days, with no booked line seen). The rest of what is not final waits as usual. Each part of a day by its own state.
function openOf(ls){
 const t=tot(ls)
 return {late:t.late,unsure:t.unsure}
}
const lateOf=ls=>openOf(ls).late
// The parts of an income bar: each source in one piece, and beside it, hollow, what of it is late. all: a source's cents; guessed: the
// part of them that is estimated and not late.
function sourceParts(k,name,all,guessed,late,note,act){
 const more=guessed>0?(cjk()?'':' ')+T('incl. est. ','含估算 ')+'≈ '+usd(guessed/100)+(cjk()?'。':'. ')+T('Once the day settles, Lium\'s own figures replace the estimates.','结算后换成 Lium 的实际金额。'):''
 return [{cls:'src-'+k,name,key:'',v:N(all)?(all-late)/100:null,text:N(all)?(guessed>0?'≈ ':'')+usd((all-late)/100):'',note:(note||'')+more,act},
  {cls:'src-'+k+' est',name:name+T(' (delayed)','（延迟）'),key:'',v:late>0?late/100:null,text:'≈ '+usd(late/100),note:T(...settleDelay()).trim(),act}]
}
function splitBar(parts,label,cls='',slot=''){
 const drawn=p=>N(p.v)&&p.v>0,shown=parts.filter(drawn),whole=sum(shown,p=>p.v)
 if(!(whole>0))return ''
 // The shares are rounded together, so the parts of one bar add up to 100%. The widths stay exact.
 const pcs=shares(shown.map(p=>p.v)),share=p=>pcs[shown.indexOf(p)]+'%'
 return `<div class="sbar${cls?' '+cls:''}" role="group" aria-label="${e(label)}">${parts.map(p=>{
  if(!drawn(p))return `<button type="button" class="seg ${p.cls}" hidden><span class="in"><small></small></span></button>`
  const say=p.text+' · '+share(p)
  return `<button type="button" class="seg ${p.cls}" style="flex-grow:${(p.v/whole*100).toFixed(2)}" data-name="${e(p.name)}" data-hint="${e(say+(p.note?(cjk()?'。':'. ')+p.note:'')+(p.act?T(' Click for details.',' 点击查看明细。'):''))}"${p.act?` data-act="${e(p.act)}"`:''} aria-label="${e(p.name+' '+p.text+' '+share(p))}"><span class="in"><small>${share(p)}</small></span></button>`
 }).join('')}</div><div class="key sbarkey${/\bwatts\b/.test(cls)?' watts':''}"${slot?` data-slot="${slot}"`:''} aria-hidden="true">${parts.map(p=>drawn(p)?`<span class="keyitem"${p.act?` data-act="${e(p.act)}"`:''}><i class="${p.cls}"></i>${e(p.key||p.name)} <b>${p.text}</b><small class="pc">${share(p)}</small></span>`:'<span class="keyitem" hidden></span>').join('')}</div>`
}
// Whether each part's share fits inside it: a part too narrow shows its share in its legend entry instead (splitBar()). Read
// once a view is laid out, before any motion reads where things are, and again when the window changes its width.
function fitBars(root=$('#app')){
 if(!root)return
 // A view going in piece by piece may put a legend in after its bar: then it is fitted with that bar.
 if(root.matches?.('.sbarkey'))root=root.previousElementSibling
 if(!root?.matches)return
 for(const bar of root.matches('.sbar')?[root]:root.querySelectorAll('.sbar')){
  const key=bar.nextElementSibling?.classList.contains('sbarkey')?bar.nextElementSibling.children:[]
  ;[...bar.children].forEach((seg,i)=>{
   if(seg.hidden)return
   const box=seg.firstElementChild,tight=!!box&&box.scrollWidth>box.clientWidth+.5
   seg.classList.toggle('tight',tight)
   key[i]?.classList.toggle('pc',tight)
  })
 }
}
addEventListener('resize',()=>fitBars())
const rentNote=()=>T('The renter\'s hourly price × the hours rented; you get 95% (Lium keeps 5%). Lium pays a UTC day at 17:00 UTC two days later.','租客的小时单价 × 出租时长，你得 95%（Lium 收 5%）。Lium 在两天后的 UTC 17:00 发放每个 UTC 日的租金。')
// Where the income is from (owner, 2026-12-22): Lium's money and what a machine mined for the owner's own pool are two sources,
// never one figure without saying so. On Earnings, where a period has both, the reader chooses: all of it (each source named),
// Lium's alone, or the mining alone. The mining figure is the pool's own rate added up minute by minute: an estimate, no pool
// payout. It is in no Lium figure (booked, pending, delayed), takes no Lium fee and is no part of the idle-reward analysis.
let incSrc='all'
const miningName=()=>T('External mining','外部挖矿')
const miningRule=()=>T('Your pool\'s own rate, added up minute by minute while the cards mined for it. An estimate, not a pool payout and not Lium\'s money: no Lium fee is taken from it, and it is in no booked, pending or delayed figure.','按矿池自己的速率、在显卡为它挖矿的时间里逐分钟累计。这是估算，不是矿池付款，也不是 Lium 的钱：不扣 Lium 手续费，也不计入已记账、待结算或延迟的任何数字。')
// Under the head: only what it does not already say.
function headline(days){
 const n=net(days),L=days.flatMap(d=>d.lines),t=fitKinds(tot(L)),has=days.some(d=>N(d.value)),mined=has?t.pool||0:0,pick=screen==='earn'&&has&&(mined>0||incSrc!=='all'),view=pick?incSrc:'all'
 const gross=!has?null:view==='lium'?(t.income-mined)/100:view==='pool'?mined/100:t.income/100,top=N(n.left)&&view==='all',today=days.length===1&&days[0].today
 // Where the income came from: one bar, each source in its colour (rent violet like a rented card, idle pay mint like Pearl), with
 // its share. What Lium is late with is a part of its own beside it, drawn hollow (sourceParts()).
 const late=lateOf(L),guessed={rent:t.erent,idle:t.eidle,extra:t.eextra}
 const named=k=>k==='idle'?T('Idle pay','空闲补助'):heads()[fields.indexOf(k)]
 // The mining for the owner's own pool is held inside the idle sum (tot()): here it is a source of its own, beside Lium's idle pay.
 const mine={cls:'src-pool',name:miningName(),key:'',v:mined>0&&view!=='lium'?mined/100:null,text:'≈ '+usd(mined/100),note:miningRule(),act:'srcidle'}
 const every=view==='pool'?[mine]:fields.flatMap(k=>k==='adj'?[{cls:'src-adj',name:named(k),v:has?t.adj/100:null,text:(t.eadj?'≈ ':'')+usd(t.adj/100),note:notes().adj[1],act:'srcadj'}]:
  [...sourceParts(k,named(k),has?t[k]-(k==='idle'?mined:0):null,Math.max(0,guessed[k]-late[k]-(k==='idle'?mined:0)),late[k],k==='rent'?rentNote():notes()[k]?.[1],'src'+k),...k==='idle'?[mine]:[]])
 const srcs=[['all',T('All income','全部收入')],['lium',T('Lium only','仅 Lium')],['pool',T('External mining only','仅外部挖矿')]]
 const chooser=`<div class="toggle srcpick" role="group" aria-label="${T('Income shown','显示的收入')}"${pick?'':' hidden'}>${pick?srcs.map(([k,name])=>button('incsrc-'+k,name,name,view===k?'on':'',pressed(view===k))).join(''):''}</div>`
 const bar=splitBar(every,T('Where the income came from','收入来源'),'','inckey')
 const below=every.filter(p=>N(p.v)&&p.v<0)
 const key=`<div class="key mixkey"${below.length?'':' hidden'}>${below.map(p=>`<span><i class="${p.cls}"></i>${p.name} <b>${p.text}</b></span>`).join('')}</div>`
 const cut=top&&N(gross)&&gross>0?`<span>${T('Electricity takes','电费占收入')} <b${n.spend/gross>.5?' class="orange"':''}>${Math.round(n.spend/gross*100)}%</b></span>`:''
 // The same parts for every choice of days (one that does not apply is hidden), so a change of days updates them where they are.
 return `${chooser}${income(n,gross,days,'',view)}${bar||'<div class="sbar" hidden></div>'}${key}
 <div class="net"${view==='all'?'':' hidden'}>${slot(top?today?perHour(n,days[0]):`<span>${T('Net per day','日均净收益')} <b>${days.some(d=>d.approx)?'≈ ':''}${usd(n.daily)}</b></span>`:`<span>${n.name}${hint(n.name,n.basis)}${rateButton()} <b>—</b></span>`)}${slot(cut)}</div>`
}
// Today's net per hour so far: the net over the hours since local midnight (none in the first half hour, too few to say).
function perHour(n,d){
 const h=(d.to-d.from)/3600
 return `<span>${T('Net per hour','每小时净收益')} <b${n.left<0?' class="orange"':''}>${h<.5?'—':(d.approx?'≈ ':'')+usd(n.left/h)}</b></span>`
}
// A place in a line of parts that keeps its spot when empty (hidden), so the line updates where it is.
const slot=html=>html||'<span hidden></span>'
// The chart's style, line or bars, beside the days (batch 2a: back on the owner's word after 7114601 took it off). Icons only,
// each named for screen readers and its tip; the choice is kept in the address (?chart=bar), as before.
function graphs(){
 return `<div class="toggle graph" role="group" aria-label="${T('Chart style','图表样式')}">${['area','bar'].map((k,i)=>button(k,i?T('Bar chart','柱状图'):T('Line chart','折线图'),I(i?'bars':'line',16),style===k?'on':'',pressed(style===k))).join('')}</div>`
}
function periods(where){
 return dayFit(where)
}
// The overview's day filter: the choices in a row where the row fits on the title's line, else the one button and its menu (a
// narrow window, a phone, a long language). Which fits is measured in the page (fitDays()) and kept for the next draw, so the
// page is drawn the right way at once; before the first measure a window under 700 px gets the button.
const daysNarrow=new Map()
function dayFit(where='income'){
 const narrow=daysNarrow.get(where)??innerWidth<700,r=dayRange,name=T('Custom date range','自定义日期范围')+(r?' · '+rangeText(r):'')
 const on=p=>!r&&!dayHrs&&period===p,hon=h=>!r&&dayHrs===h
 const row=[8,24].map(h=>button('days'+h+'h',hrsName(h),h+T('H',' 小时'),hon(h)?'on':'',pressed(hon(h)))).join('')
  +[7,14,30].map(p=>button('days'+p,p+T(' days',' 天'),p+T('D',' 天'),on(p)?'on':'',pressed(on(p)))).join('')
  +button('daysrange',name,I('calendar',15)+(r?'<span>'+rangeText(r)+'</span>':''),'range'+(r?' on':' icon'),pressed(!!r)+` aria-label="${e(name)}" aria-haspopup="dialog"`)
 return `<div class="dayfit${narrow?' narrow':''}" data-fit="${where}"><div class="toggle dayrow">${row}</div>${pmButton('days')}</div>`
}
// Whether a row fits: its own width (laid out apart for a moment) and what shares its line, against the line's room beside the
// panel's title. Under 600 px it is always the button. Returns false while no panel with a day filter is in the page yet.
function fitOne(f){
 const sp=f.closest('.spread'),row=f.parentElement,t=f.querySelector('.dayrow')
 if(!sp||!row||!t)return
 const head=[...sp.children].find(x=>!x.contains(f)),gap=el=>parseFloat(getComputedStyle(el).columnGap)||0
 f.classList.add('measure')
 const need=t.offsetWidth+[...row.children].filter(x=>x!==f).reduce((a,x)=>a+x.offsetWidth+gap(row),0)
 const room=sp.clientWidth-(head?head.offsetWidth+gap(sp):0)
 f.classList.remove('measure')
 const narrow=innerWidth<600||need>room-2
 daysNarrow.set(f.dataset.fit,narrow)
 if(f.classList.contains('narrow')!==narrow){
  // The focus stays on the filter: on the button when the row goes, on the chosen day when the row comes back.
  const had=f.contains(document.activeElement)
  f.classList.toggle('narrow',narrow)
  if(had)(narrow?f.querySelector('.pmbtn'):f.querySelector('.dayrow .on')||f.querySelector('.dayrow button'))?.focus({preventScroll:true})
  if(narrow===false&&pmAt?.kind==='days'&&f.contains(pmAnchor()))closePm(false)
 }
}
function fitDays(){
 const all=[...document.querySelectorAll('#app .dayfit')]
 all.forEach(fitOne)
 return all.length>0
}
// After a draw, once a panel with a day filter is in the page (a page can go in piece by piece over a few frames).
function fitDaysSoon(){let n=0;const go=()=>{if(!fitDays()&&n++<40)requestAnimationFrame(go)};go()}
let fitFrame=0
addEventListener('resize',()=>{cancelAnimationFrame(fitFrame);fitFrame=requestAnimationFrame(()=>fitDays())})
// ---- Day choices as one button and a menu ----
// The button names what is shown (today, the last 7 days, a range); the menu lists the choices, the one in use ticked, and the
// custom range last (it opens the calendar). The menu lives outside the page's panels, so a refresh redrawing them leaves it open.
const cap=v=>{try{return v.charAt(0).toLocaleUpperCase(lng)+v.slice(1)}catch{return v.charAt(0).toUpperCase()+v.slice(1)}}
const dayName=n=>cap(n===1?T('today','今天'):T(`last ${n} days`,`近 ${n} 天`))
const hrsName=h=>cap(T(`last ${h} hours`,`近 ${h} 小时`))
function pmChoices(kind){
 const hours=(k,h)=>[8,24].map(x=>[k+x+'h',hrsName(x),h===x])
 if(kind==='chart')return {now:mvName(mview),list:MVIEWS.map(k=>['mv'+k,mvName(k),mview===k])}
 if(kind==='days')return {now:dayRange?rangeText(dayRange):dayHrs?hrsName(dayHrs):dayName(period),range:dayRange,list:[...hours('days',dayHrs),...[7,14,30].map(n=>['days'+n,dayName(n),!dayRange&&!dayHrs&&period===n])]}
 if(kind==='reach')return {now:reachRange?rangeText(reachRange):reachHrs?hrsName(reachHrs):dayName(reach),range:reachRange,list:[...hours('reach',reachHrs),...[7,30].map(n=>['reach'+n,dayName(n),!reachRange&&!reachHrs&&reach===n])]}
 return {now:tlRange?rangeText(tlRange):cap(spanName(tlSpan)),range:tlRange,list:SPANS.map(h=>['span'+h,cap(spanName(h)),!tlRange&&tlSpan===h])}
}
const CARET='<svg class="caret" width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 3.5l3 3 3-3"/></svg>'
const pmButton=kind=>{const c=pmChoices(kind),name=(kind==='chart'?T('Kind of chart','图表类型'):T('Time shown','显示的时间'))+': '+c.now
 return button('pm'+kind,name,I(kind==='chart'?mvIcon[mview]:'calendar',14)+`<span>${c.now}</span>`+CARET,'pmbtn'+(c.range?' ranged':''),` aria-label="${e(name)}" aria-haspopup="menu" aria-expanded="${pmAt?.kind===kind}"`)}
// The pricing header's slot: the day filter on the auto-pricing page, nothing elsewhere (drawn again on every choice).
// 2026-12-20 (owner): the overview's days and the GPU monitor's activity time are chosen here too, at the top of the page (the
// latter in place of the time menu in the activity panel's header). The earnings panel keeps its own row of days beside it (owner,
// the same evening: 「收益的这个 timing filter 失踪了请加回来」): both set the same days.
// With two buttons or a long one the slot takes a row of its own on a phone (the auto-pricing page since it also chooses the chart).
const wideSlot=()=>screen==='pulse'||screen==='overview'||screen==='tune'
const pmSlot=()=>!data?.hosts?.length?'':screen==='tune'?pmButton('days')+pmButton('chart'):screen==='overview'?pmButton('days'):screen==='pulse'?pmButton('tl')+pickButton():''
// ---- The GPU monitor's filter (owner, 2026-12-19: several choices at once, in place of the host menu on that page) ----
// What a card is doing now (AI rental, Pearl mining, standby, not verified) and its model, each model of the fleet listed by itself.
// Any chosen one of a group shows a card; with both groups chosen a card matches one of each. Nothing chosen: every card.
// The address keeps it (show=rented.pearl, model=RTX 3090|…).
const doing=c=>c.mode in tones?c.mode:'unknown'
// 2026-12-20 (owner: many GPUs need filters of their own): also by host, and the cards that need a look: those with something
// that needs a person, by the same judgment as the alerts (cardWatch(): heat, a lock that needs checking). A card whose guard is
// putting things right on its own schedule is not one of them, nor is one that is merely not verified (it has its own choice). The groups combine: a card shows when it matches one choice of every group in use.
const needsLook=(h,c)=>cardWatch(h,c).tags.length>0
const picked=()=>pick.mode.size+pick.model.size+pick.host.size+(pick.warn?1:0)
const pickCard=(h,c)=>screen!=='pulse'||(!pick.mode.size||pick.mode.has(doing(c)))&&(!pick.model.size||pick.model.has(h.model))&&(!pick.host.size||pick.host.has(hostText(h)))&&(!pick.warn||needsLook(h,c))
const pickHosts=()=>visible().filter(h=>h.cards.length).map(hostText)
const pickModels=()=>[...new Set(visible().map(h=>h.model))]
function pickName(){
 if(!picked())return T('All GPUs','全部显卡')
 const names=[...PICK_MODES.filter(m=>pick.mode.has(m)).map(m=>modesName(m,visible().flatMap(h=>h.cards.map(c=>({h,c}))))),...pick.model,...pick.host,...pick.warn?[T('Needs a look','需要注意')]:[]]
 return names.length<=2?names.map(e).join(' · '):T(`${names.length} filters`,`${names.length} 项筛选`)
}
const pickButton=()=>{const name=T('GPUs shown','显示的显卡')+': '+pickName()
 return button('pmgpus',name,`<span>${pickName()}</span>`+CARET,'pmbtn pick'+(picked()?' ranged':''),` aria-label="${e(name)}" aria-haspopup="menu" aria-expanded="${pmAt?.kind==='gpus'}"`)}
// The whole filter (the button at the top of the page), or one part of it for the panel's own small menus (gfButtons()).
function pickMenu(part=''){
 const cards=visible().flatMap(h=>h.cards.map(c=>({h,c}))),count=f=>cards.filter(f).length
 const ms=PICK_MODES.filter(m=>pick.mode.has(m)||count(({c})=>doing(c)===m)),hs=pickHosts(),warn=count(({h,c})=>needsLook(h,c))
 const box=(act,on,body,n)=>`<button type="button" role="menuitemcheckbox" aria-checked="${on}" tabindex="-1" data-act="${act}"><span>${body}</span><small>${num(n)}</small></button>`
 const all=(act,name,on)=>`<button type="button" role="menuitemradio" aria-checked="${on}" tabindex="0" data-act="${act}"><span>${name}</span><small>${num(cards.length)}</small></button>`
 const sep='<i class="pmsep" aria-hidden="true"></i>',group=(id,name,items)=>`<div role="group" aria-labelledby="${id}"><small class="pmhead" id="${id}">${name}</small>${items}</div>`
 const frame=(name,body)=>`<div class="pmlist pick" role="menu" aria-label="${e(name)}">${body}</div>`
 const modes=ms.map(m=>box('pickm'+m,pick.mode.has(m),`<i class="dot ${tones[m]||'orange'}" aria-hidden="true"></i>${modesName(m,cards)}`,count(({c})=>doing(c)===m))).join('')
 const models=pickModels().map((md,j)=>box('pickg'+j,pick.model.has(md),e(md),count(({h})=>h.model===md))).join('')
 const look=warn||pick.warn?box('pickw',pick.warn,`<i class="dot orange" aria-hidden="true"></i>${T('Needs a look','需要注意')}`,warn):''
 // The order in use says which way it runs; choosing it again turns it round (setSort()).
 const sorts=GSORTS.map(k=>`<button type="button" role="menuitemradio" aria-checked="${gsort.k===k}" tabindex="-1" data-act="gs${k||'none'}"><span>${sortName(k)}</span>${gsort.k===k&&k?`<small aria-hidden="true">${gsort.d>0?'↑':'↓'}</small>`:''}</button>`).join('')
 if(part==='mode')return frame(T('Status','状态'),all('pickxm',T('Every status','全部状态'),!pick.mode.size&&!pick.warn)+sep+modes+(look?sep+look:''))
 if(part==='model')return frame(T('Model','型号'),all('pickxg',T('Every model','全部型号'),!pick.model.size)+sep+models)
 if(part==='sort')return frame(T('Sort','排序'),sorts+`<small class="pmhead">${T('Choose one again to reverse it','再选一次可反向排序')}</small>`)
 return frame(T('GPUs shown','显示的显卡'),all('pickall',T('All GPUs','全部显卡'),!picked())+sep+group('pkh-s',T('Status','状态'),modes)+sep+group('pkh-m',T('Model','型号'),models)+(hs.length>1?sep+group('pkh-h',T('Host','主机'),hs.map((n,j)=>box('pickh'+j,pick.host.has(n),e(n),count(({h})=>hostText(h)===n))).join('')):'')+(look?sep+look:'')+sep+group('pkh-o',T('Sort','排序'),sorts))
}
// The cards panel's own filters (owner, 2026-12-21: 「监控的卡片这里也要给出几个 filter…sort by…出租，还是待机还是挖矿，还是显卡型号…可以多选」):
// what the cards do, their model, and the order they stand in, each a small menu beside the view switch. Several can be chosen at
// once; they and the filter at the top of the page set the same choices. One choice is named on its button, several are counted.
const GF_PART={gpus:'',gst:'mode',gmd:'model',gso:'sort'}
function gfButtons(cards){
 if(cards.length<2&&!picked()&&!gsort.k)return ''
 const b=(kind,name,body,on)=>button('pm'+kind,name,body+CARET,'pmbtn gf'+(on?' ranged':''),` aria-label="${e(name)}" aria-haspopup="menu" aria-expanded="${pmAt?.kind===kind}"`)
 const face=(word,l)=>`<span>${l.length===1?e(l[0]):word}</span>${l.length>1?`<i class="n" aria-hidden="true">${num(l.length)}</i>`:''}`
 const ms=[...PICK_MODES.filter(m=>pick.mode.has(m)).map(m=>modesName(m,cards)),...pick.warn?[T('Needs a look','需要注意')]:[]],mds=[...pick.model]
 const say=(word,l,all)=>word+': '+(l.join(', ')||all)
 return (new Set(cards.map(({c})=>doing(c))).size>1||ms.length?b('gst',say(T('Status','状态'),ms,T('Every status','全部状态')),face(T('Status','状态'),ms),ms.length>0):'')+
  (pickModels().length>1||mds.length?b('gmd',say(T('Model','型号'),mds,T('Every model','全部型号')),face(T('Model','型号'),mds),mds.length>0):'')+
  b('gso',T('Sort','排序')+': '+sortName(gsort.k),I('sortby',14)+`<span>${gsort.k?sortName(gsort.k):T('Sort','排序')}</span>${gsort.k?`<i class="dir" aria-hidden="true">${gsort.d>0?'↑':'↓'}</i>`:''}`,!!gsort.k)
}
let pmAt=null
const pmOpen=()=>{const m=$('#pmenu');return m&&!m.hidden?m:null}
const pmAnchor=()=>pmAt?controls('pm'+pmAt.kind)[pmAt.nth]||controls('pm'+pmAt.kind)[0]:null
function openPm(b,focus){
 const kind=b.dataset.act.slice(2)
 let m=$('#pmenu')
 if(!m)m=document.body.appendChild(Object.assign(document.createElement('div'),{id:'pmenu',hidden:true}))
 const item=(act,body,on,more='')=>`<button type="button" role="menuitemradio" aria-checked="${on}" tabindex="${on?0:-1}" data-act="${act}"${more}>${body}</button>`
 if(kind in GF_PART)m.innerHTML=pickMenu(GF_PART[kind])
 else if(kind==='gco')m.innerHTML=cardSortMenu()
 else if(kind==='pool')m.innerHTML=poolPop(b)
 else if(kind==='chart')m.innerHTML=`<div class="pmlist" role="menu" aria-label="${e(T('Kind of chart','图表类型'))}">${MVIEWS.map((k,j)=>item('mv'+k,`${I(mvIcon[k],15)}<span>${mvName(k)}</span>${j?'':`<small>${T('Default','默认')}</small>`}`,mview===k)).join('')}</div>`
 else if(kind==='cards'||kind==='ledger'){
  const n=+b.dataset.n||0
  m.innerHTML=`<div class="pmlist" role="menu" aria-label="${e(T('More','更多'))}"><button type="button" role="menuitem" tabindex="0" data-act="csv${kind}">${I('download',14)}<span>${T('Download CSV','导出 CSV')}</span></button>${n?`<i class="pmsep" aria-hidden="true"></i><button type="button" role="menuitemcheckbox" aria-checked="${withGone}" tabindex="-1" data-act="pasttoggle" title="${e(pastTip(n))}"><span>${T('Include offline GPUs','包括已下线的显卡')}</span><small>${num(n)}</small></button>`:''}</div>`
 }else{
 const c=pmChoices(kind)
 m.innerHTML=`<div class="pmlist" role="menu" aria-label="${e(T('Time shown','显示的时间'))}">${c.list.map(([act,name,on])=>item(act,`<span>${name}</span>`,on)).join('')}<i class="pmsep" aria-hidden="true"></i>${item(kind+'range',I('calendar',14)+`<span>${customFace()}…</span>`+(c.range?`<small>${rangeText(c.range)}</small>`:''),!!c.range,' aria-haspopup="dialog"')}</div>`
 }
 pmAt={kind,nth:Math.max(0,controls(b.dataset.act).indexOf(b))}
 m.hidden=false
 pmPlace()
 b.setAttribute('aria-expanded','true')
 if(focus)(m.querySelector('[aria-checked="true"]')||m.querySelector('button,.poolpop'))?.focus()
}
// Under its button, its end edge on the button's end edge (start edge in Arabic), kept 12 px inside the window; above the
// button when the room under it is too short and there is more above, so the menu never opens past the window's edge.
function pmPlace(){
 const m=pmOpen(),b=pmAnchor()
 if(!m)return
 if(!b){closePm(false);return}
 const r=b.getBoundingClientRect(),w=m.offsetWidth,h=m.offsetHeight,rtl=lng==='ar',low=innerHeight-r.bottom-18,high=r.top-18
 // The Pearl details hang from their item's start edge instead: they open inside the card it stands in.
 let x=rtl!==(pmAt.kind==='pool')?r.left:r.right-w
 x=Math.max(12,Math.min(x,document.documentElement.clientWidth-12-w))
 const up=h>low&&high>low
 m.classList.toggle('up',up)
 m.style.left=(x+scrollX)+'px';m.style.top=(up?r.top+scrollY-6-h:r.bottom+scrollY+6)+'px'
 b.setAttribute('aria-expanded','true')
}
function closePm(refocus){
 const m=pmOpen(),b=pmAnchor()
 if(m)m.hidden=true
 b?.setAttribute('aria-expanded','false')
 pmAt=null
 if(refocus&&b)b.focus({preventScroll:true})
}
document.addEventListener('keydown',event=>{
 const m=pmOpen()
 if(!m)return
 if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closePm(true);return}
 if(!event.target.closest?.('#pmenu'))return
 // These details are read, not chosen from: Tab walks their links and leaves at either end, back to the button.
 if(pmAt?.kind==='pool'){
  const links=[...m.querySelectorAll('a,button')],i=links.indexOf(event.target)
  if(event.key==='Tab'&&(event.shiftKey?i<=0:i===links.length-1)){event.preventDefault();closePm(true)}
  return
 }
 const items=[...m.querySelectorAll('button')],i=items.indexOf(event.target)
 let j=-1
 if(event.key==='ArrowDown')j=i+1
 else if(event.key==='ArrowUp')j=i-1
 else if(event.key==='Home')j=0
 else if(event.key==='End')j=items.length-1
 else if(event.key==='Tab'){closePm(true);event.preventDefault();return}
 else return
 event.preventDefault()
 items[(j+items.length)%items.length].focus()
},true)
document.addEventListener('pointerdown',event=>{if(pmOpen()&&!event.target.closest('#pmenu,.pmbtn,.poolfoot'))closePm(false)})
// The market chart's slider: the arrow keys (mirrored right to left), Home, End and the page keys walk its points and show each one's
// prices; Enter or Space opens it, as a click does.
document.addEventListener('keydown',event=>{
 const t=event.target
 if(!t?.matches?.('.market .cols[role=slider]'))return
 const bars=[...t.querySelectorAll('.mk[data-act]')],n=bars.length,i=Math.max(0,bars.findIndex(b=>b.classList.contains('kb')))
 if(!n)return
 if(event.key==='Enter'||event.key===' '){event.preventDefault();bars[i].click();return}
 const rtl=getComputedStyle(t).direction==='rtl',step={ArrowRight:rtl?-1:1,ArrowLeft:rtl?1:-1,ArrowUp:1,ArrowDown:-1,PageUp:5,PageDown:-5}[event.key]
 const j=event.key==='Home'?0:event.key==='End'?n-1:step?Math.min(n-1,Math.max(0,i+step)):-1
 if(j<0)return
 event.preventDefault()
 bars[i].classList.remove('kb');bars[j].classList.add('kb')
 t.setAttribute('aria-valuenow',j+1);t.setAttribute('aria-valuetext',bars[j].dataset.say||'')
 mkPos.set(t.dataset.mkey,j)
})
// A finger on the market chart: a tap or a slide along it shows the prices there (a mouse has them by pointing); a second tap on the
// same place opens the readings.
let mkTouch=null
const mkShow=m=>{for(const o of document.querySelectorAll('.mkplot .mk.on'))if(o!==m)o.classList.remove('on');m?.classList.add('on')}
document.addEventListener('pointerdown',event=>{
 const m=event.pointerType==='touch'&&event.target.closest?.('.mkplot .cols')
 mkTouch=m?{cols:m,was:m.querySelector('.mk.on'),slid:false}:null
 if(!m)mkShow(null)
})
document.addEventListener('pointermove',event=>{
 if(!mkTouch||event.pointerType!=='touch')return
 const m=document.elementFromPoint(event.clientX,event.clientY)?.closest?.('.mk[data-act]')
 if(m&&mkTouch.cols.contains(m)&&!m.classList.contains('on')){mkTouch.slid=true;mkShow(m)}
})
document.addEventListener('click',event=>{
 const t=mkTouch,m=t&&event.target.closest?.('.mkplot .cols')===t.cols?event.target.closest('.mk[data-act]'):null
 if(!t||!t.cols.contains(event.target))return
 mkTouch=null
 if(t.slid||m&&m!==t.was){event.preventDefault();event.stopPropagation();if(!t.slid)mkShow(m)}
},true)
addEventListener('resize',()=>closePm(false))
// The last choice of a row of days: a range of dates, picked on a calendar. Its face is the range once one is chosen.
// The date choice's own word: "Custom" elsewhere names a card's own clock settings, which some languages say differently.
const customFace=()=>lng==='en'?'Custom':zh?'自定义':say('Custom (date range)')
// The earnings chart. By default one point per day on the viewer's clock. With hours (the 1-day view) one point per hour of today:
// the axis keeps the whole day, its steps follow the small amounts, and each point opens that hour's breakdown.
const GRIDS=12
// How strong the stroke to the unfinished day is, beside the closed days' line.
const PALE=.45
function plot(all,hours=false){
 const first=all.findIndex(d=>N(d.value))
 if(first<0)return `<div class="empty">${hours?T('No readings for today yet','今天还没有读数'):T('No ledger entries in this period','这段时间没有账单')}</div>`
 // The axis starts at the first day with an entry, so an empty stretch before it takes no room.
 const days=hours?all:all.slice(first),values=days.map(d=>d.value).filter(N),every=Math.ceil(days.length/7)
 const max=Math.max(...values,hours?.01:1),min=Math.min(0,...values)
 // The hours' steps follow the small amounts of an hour; past them (and for days) a step is the range's quarter rounded up to a
 // half. Never more than GRIDS lines, whatever the amounts (an absurd answer once asked for 2e11 of them).
 const wide=Math.ceil((max-min)/4*2)/2,step=hours?[.005,.01,.02,.025,.05,.1,.2,.25,.5,1,2].find(v=>v>=(max-min)/4)||wide:wide
 const low=Math.floor(min/step+1e-9)*step, high=Math.ceil(max/step-1e-9)*step,places=step<.01?3:step<.1?2:step<1?1:0
 const x=i=>days.length>1?4+92*i/(days.length-1):50,y=v=>93-(v-low)/(high-low)*87
 // Each day (hour) takes the pointer over its whole column, from halfway to the one before to halfway to the next, the first and
 // last kept inside the chart (UX-09). Its point or bar sits at --cx of it, the bar keeps the width it had (--bw), and its note
 // and the end label keep their places (--tl from the left, --tr from the right).
 const pin=Math.min(8,92/days.length),col=days.length>1?Math.min(30,92/(days.length-1)):30
 const box=i=>{const c=x(i),lo=Math.max(0,c-col/2),w=Math.min(100,c+col/2)-lo,p=v=>(v/w*100).toFixed(2)
  return `left:${lo.toFixed(3)}%;width:${w.toFixed(3)}%;--cx:${p(c-lo)}%;--bw:${p(pin*.65)}%;--tl:${p(Math.max(0,c-pin/2-lo))}%;--tr:${p(Math.max(0,lo+w-c-pin/2))}%`}
 const pts=days.map((d,i)=>N(d.value)?[x(i)*7,y(d.value)*1.8]:null),now=days.findIndex(x=>x.today)
 const bend=([a,b],[c,d])=>{const m=(a+c)/2;return ` C ${m} ${b} ${m} ${d} ${c} ${d}`}
 const pen='fill="none" stroke-width="2.5" vector-effect="non-scaling-stroke"'
 // The days form one solid line over its fill, estimated and delayed ones too: a delayed day carries its mark on its own point (the
 // orange ring) and never breaks the line (owner, 2026-12-22, when four delayed days of a week had turned the whole line into
 // orange dashes with no fill). A paler stroke leads to today, which is unfinished: joined to the days, and not to be read as a drop.
 let paths='',run=[]
 const flush=()=>{
  if(!run.length)return
  const path='M'+run[0].join(' ')+run.slice(1).map((p,i)=>bend(run[i],p)).join('')
  paths+=`<path d="${path} L ${run.at(-1)[0]} ${y(0)*1.8} H ${run[0][0]} Z" fill="url(#fade)"/><path d="${path}" stroke="var(--mint)" ${pen}/>`
  run=[]
 }
 days.forEach((d,i)=>{
  if(!pts[i]||d.today)flush()
  else run.push(pts[i])
  if(d.today&&pts[i]&&pts[i-1]){
   const path=`M${pts[i-1].join(' ')}${bend(pts[i-1],pts[i])}`
   paths+=`<path d="${path} L ${pts[i][0]} ${y(0)*1.8} H ${pts[i-1][0]} Z" fill="url(#fade)" opacity="${PALE}"/><path d="${path}" stroke="var(--mint)" stroke-opacity="${PALE}" ${pen}/>`
  }
 })
 flush()
 let grid=''
 for(let j=0;j<=GRIDS&&low+j*step<=high+1e-9;j++){const v=+(low+j*step).toFixed(6);grid+=`<div class="gridline" style="top:${y(v)}%"><span>${usd(v,hours?places:v%1?1:0)}</span></div>`}
 // Everything drawn is one layer (.wipe, a little larger than the plot so the labels beside and under it are inside) around
 // the chart laid out in the plot's own box (.run): the pair that a sweep moves against each other.
 return `<div class="plot"><div class="wipe"><div class="run">${grid}
 <svg viewBox="0 0 700 180" preserveAspectRatio="none" aria-hidden="true" data-zero="${y(0).toFixed(2)}"><defs><linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#53edc0" stop-opacity=".29"/><stop offset="1" stop-color="#53edc0" stop-opacity=".01"/></linearGradient></defs>${style==='area'?paths:''}</svg>
 ${days.map((d,i)=>{
  let h=N(d.value)?y(d.value):y(0)
  let title=hours?hourName(d.date)+' · '+(N(d.value)?'≈ '+usd(d.value)+(d.today?T(' · this hour so far',' · 本小时进行中'):''):d.ahead?T('Still ahead','还没到'):T('No readings','没有读数')):
   dateLabel(d.date)+' · '+(N(d.value)?(d.approx?'≈ ':'')+usd(d.value)+(d.today?T(' · today so far',' · 今天未结束'):openWord(d,' · ')):T('No entry','无账单'))
  // An hour's label two or three hours from "now" would touch the "now" label on a phone's narrow chart: there it is left out
  // (.near on the label: hours only, the days' labels never give way). On the narrowest phones the hours off the six-hour marks
  // are left out as well (.minor). One mechanism for both, by the window's width (the style sheet).
  const gap=hours?Math.abs(i-now):0
  const mark=hours?d.today||wall(d.date).h%3===0&&gap>1:i===days.length-1||(i%every===0&&days.length-1-i>=every)
  return `<button data-act="${hours?'hour'+i:'detail'+(first+i)}" aria-label="${title}" class="tick${d.late?' open':''}${d.today?' today':''}" style="${box(i)}">
  ${N(d.value)?(style==='area'?`<i style="top:${h}%"></i>`:`<b style="top:${Math.min(h,y(0))}%;height:${Math.max(.8,Math.abs(h-y(0)))}%"></b>`):''}
  ${mark?`<small${hours&&!d.today&&(gap<=3||wall(d.date).h%6)?` class="${[gap<=3?'near':'',wall(d.date).h%6?'minor':''].join(' ').trim()}"`:''}>${hours?d.today?T('Now','现在'):hhmm(d.date):d.today?T('Today','今天'):dateLabel(d.date)}</small>`:''}
  <span style="top:${Math.max(4,h-8)}%" class="tip ${i===0?'left':i===days.length-1?'right':''}">${title}</span></button>`
 }).join('')}</div></div></div>`
}
// An hour on the reader's clock, and the hour that starts at t as a span. The minutes are kept for a day whose clocks change by
// half an hour (Lord Howe), where the hours after the change start at :30.
const hhmm=t=>{const w=wall(t);return pad(w.h)+':'+pad(w.mi)}
const hourName=t=>hhmm(t)+'–'+hhmm(t+3600)
// The hours of today on the viewer's clock for the 1-day chart, local midnight to midnight (23 or 25 of them on a day the clocks
// change). Lium's ledger has whole UTC days only, so each hour takes each card day's share of it (piece()): its recorded rent over
// its rented minutes, its idle pay over its idle minutes, and what is not settled yet as an estimate. The hours still ahead are empty.
// Without any card day touching today there is no chart: the 1-day view shows each host's day instead.
function hourSeries(L=localDays(1)[0]){
 const b=book(),k='h|'+host+'|'+rate+'|'+L.from+'|'+L.end
 if(b.memo.has(k))return b.memo.get(k)
 const us=unitsIn(L.from,L.to),hours=[]
 for(let t=L.from,j=0;t<L.end;t+=3600,j++)hours.push({date:t,k:j,end:Math.min(t+3600,L.end),rent:0,idle:0,extra:0,adj:0,est:0,cards:[]})
 let last=0
 hours.forEach((H,j)=>{if(H.date<=data.time)last=j})
 for(const H of hours){
  if(H.k>last)continue
  const to=Math.min(H.end,data.time)
  for(const u of us){
   const p=piece(u,H.date,to)
   if(!(p.f.e>0))continue
   const rent=p.rent+p.erent,idle=p.idle+p.eidle,extra=p.extra+p.eextra,est=p.erent+p.eidle+p.eextra+p.eadj,soft={rent:p.erent!==0,idle:p.eidle!==0,extra:p.eextra!==0}
   H.rent+=rent;H.idle+=idle;H.extra+=extra;H.adj+=p.adj+p.eadj;H.est+=est
   H.cards.push({h:u.h,c:u.h.cards.find(c=>c.id===u.id)||null,id:u.id,date:u.date,rent,idle,extra,r:p.rs/60,f:p.is/60,how:u.how||{},open:u.open,soft,est,spread:p.spread})
  }
 }
 // Hours need readings: without any host's minute-by-minute record the 1-day view shows each host's day instead of a chart.
 const seen=hosts().some(h=>h.timeline?.cards?.length&&N(h.timeline.at))
 const out=seen&&us.length?hours.map(H=>({...H,value:H.k<=last&&H.cards.length?H.rent+H.idle+H.extra+H.adj:null,today:H.k===last,open:H.k===last,ahead:H.k>last})):null
 b.memo.set(k,out)
 return out
}
// The sheet behind one hour of the 1-day chart: each card's minutes in it and what they brought.
function openHour(k){
 const one=series(),H=hourSeries(one.length===1?one[0]:undefined)?.[k]
 if(!H||H.ahead)return
 const mark=x=>x.how.rate?.how==='host'?` <small class="under">${T('host avg.','主机平均')}</small>`:x.how.rate?.how==='model'?` <small class="under">${T('model avg.','同型号平均')}</small>`:''
 const rows=H.cards.map(x=>[`<b>${hostName(x.h)}${x.c?' · GPU '+num(x.c.index):x.id?' · #'+e(x.id):''}</b>`,x.r>=.5?T('rented ','出租 ')+minutes(Math.round(x.r)):'—',x.f>=.5?T('idle ','空闲 ')+minutes(Math.round(x.f)):'—',
  (x.soft.rent?'≈ ':'')+usd(x.rent),(x.soft.idle||x.open&&x.how.norate?'≈ ':'')+usd(x.idle)+mark(x)])
 const unrated=H.cards.some(x=>x.how.norate),spread=H.cards.some(x=>x.spread),ap=k=>H.cards.some(x=>x.soft[k])?'≈ ':''
 modal(hourName(H.date)+(H.today?T(' · this hour so far',' · 本小时进行中'):''),
  `<div class="dsum"><strong>${H.est?'≈ ':''}${usd(H.value)}</strong><span>${T('rent ','租金 ')+ap('rent')+usd(H.rent)} · ${T('Idle pay ','空闲补助 ')+ap('idle')+usd(H.idle)}${H.extra?' · '+heads()[2]+' '+ap('extra')+usd(H.extra):''}</span></div>
  ${rows.length?plainTable([T('GPU','显卡'),T('Rented','出租'),T('Idle','空闲'),T('Rent','租金'),T('Idle pay','补助')],rows,['lt','lt','lt','','']):`<p>${T('No readings in this hour.','这一小时没有读数。')}</p>`}
  <p class="dnote">${T('Lium records money by whole UTC days. An hour here takes each card\'s share of its day by what the card did: the day\'s rent over its rented minutes, its idle pay over its idle minutes. What Lium has not settled yet is estimated (≈): rent at the lease\'s rate × the time, idle pay at Lium\'s preliminary figure or the idle minutes × the card\'s average per idle hour on settled days. The settled ledger is what counts.','Lium 的账单按整个 UTC 日记录。这里每小时的数字取每张卡当天金额里属于这一小时的部分：租金按出租分钟分摊，空闲补助按空闲分钟分摊。Lium 尚未结算的部分为估算（≈）：租金按租约单价 × 时长，空闲补助用 Lium 的预估数，或空闲分钟 × 这张卡已结算日的每空闲小时平均。以结算后的账单为准。')}${spread?T(' Part of this day has no minute-by-minute record, so its money is spread evenly over those hours.',' 这一天有一段没有逐分钟记录，那部分金额按小时平均分摊。'):''}${H.cards.some(x=>x.how.rate?.how==='host')?T(' "Host avg.": this card has no settled idle hour of its own yet, so its host\'s average per idle hour is used.','「主机平均」：这张卡还没有自己已结算的空闲小时，按这台主机每空闲小时的平均补助计。'):''}${H.cards.some(x=>x.how.rate?.how==='model')?T(' "Model avg.": its host has no settled idle pay yet, so the average of the same model on your other hosts is used.','「同型号平均」：这台主机还没有已结算的补助，按你其他主机上同型号显卡的平均计。'):''}${unrated?T(' Where there is no settled idle pay to go by yet, the idle time is not counted.','还没有已结算补助可参照时，空闲时间暂不计入。'):''}</p>`,true)
}
// A plain table for a sheet: no sorting or filtering there, the sheet is already one answer.
const plainTable=(cols,rows,cls=[])=>{const k=i=>cls[i]?` class="${cls[i]}"`:'';return `<div class="scroll"><table class="dtable"><thead><tr>${cols.map((c,i)=>`<th${k(i)}>${c}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((c,i)=>`<td${k(i)}>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`}
const scopeName=days=>days.length===1?days[0].hrs?T(`Last ${days[0].hrs} hours`,`近 ${days[0].hrs} 小时`):(days[0].today?T('Today so far','今天到目前'):mmdd(days[0].date)):dayRange&&days[0]?.date===dayRange.a?rangeText(dayRange):T('Last '+days.length+' days','近 '+days.length+' 天')
// Labelled amounts, each with a bar in proportion to the largest, for the detail sheets.
function rowsBars(list,cls){
 const max=Math.max(...list.map(x=>N(x.v)?Math.abs(x.v):0),1e-9)
 return `<div class="dlist">${list.map(x=>`<div class="drow"><span>${x.label}</span><i class="dtrack"><i class="${cls}" style="width:${N(x.v)&&x.v>0?(x.v/max*100).toFixed(1):0}%"></i></i><b>${N(x.v)?(x.approx?'≈ ':'')+usd(x.v):'—'}</b><small>${x.more||''}</small></div>`).join('')}</div>`
}
// The sheet behind one part of an earnings bar: its amount and share, what it is, and how it came in by day and by host. A source's
// estimated part opens the same sheet: each figure there is the source in full, the estimate marked ≈.
function openSource(k){
 const days=series(),i=fields.indexOf(k),L=days.flatMap(d=>d.lines)
 if(i<0||!L.length)return
 const t=tot(L),of=x=>x[k],guessed=x=>x['e'+k]
 // Its share is rounded with the others, as on the bar it opens from, so the two read the same.
 const v=of(t)/100,pc=shares(fields.map(f=>t[f]))[i]
 const byDay=days.slice().reverse().map(d=>({label:d.hrs?hrsName(d.hrs):d.today?T('Today','今天'):dateLabel(d.date),v:d.lines.length?of(d.t)/100:null,approx:guessed(d.t)!==0,more:guessed(d.t)?T('incl. est. ','含估算 ')+usd(guessed(d.t)/100):''}))
 const byHost=hosts().map(h=>{const mine=tot(L.filter(l=>l.h===h));return {label:hostName(h),v:L.some(l=>l.h===h)?of(mine)/100:null,approx:guessed(mine)!==0}}).filter(x=>N(x.v))
 modal(heads()[i]+' · '+scopeName(days),`<div class="dsum"><strong class="tone-${k}">${guessed(t)?'≈ ':''}${usd(v)}</strong><span>${v>0?T(pc+'% of the income','占收入 '+pc+'%'):''}${guessed(t)?' · '+T('estimated ','估算 ')+'≈ '+usd(guessed(t)/100):''}</span></div>
 <p class="dnote">${k==='rent'?rentNote():notes()[k]?.[1]||''}</p>
 <h3>${T('By day','按天')}</h3>${rowsBars(byDay,'src-'+k)}${byHost.length>1?`<h3>${T('By host','按主机')}</h3>${rowsBars(byHost,'src-'+k)}`:''}`)
}
// The same for one GPU's tile: by day, or by month in the monthly view, with its rented or idle hours beside each amount.
function openCardSource(i,id,k){
 const g=cardHistory()
 if(!g||!['rent','idle','extra'].includes(k))return
 const monthly=by==='month'&&!!g.months,name=k==='rent'?heads()[0]:k==='idle'?T('Idle pay','空闲补助'):heads()[2],hrs=x=>num(x/3600,1,' h')
 if(monthly){
  const rows=g.months.filter(r=>r.host===i&&r.id===id),month=day(data.time).slice(0,7),head=rows.filter(r=>r.month===month)
  if(!head.length)return
  const t=tally(head,true),v=t[k],pc=shares([t.rent,t.idle,t.extra])[['rent','idle','extra'].indexOf(k)]
  const m=rows[0].name||data.hosts[i]?.model,b=brand(rows[0],m)
  const list=rows.slice().sort((a,b)=>b.month.localeCompare(a.month)).map(r=>({label:e(r.month),v:r[k],more:k==='rent'?(r.rented?T('rented ','出租 ')+hrs(r.rented):''):k==='idle'&&r.free?T('idle ','空闲 ')+hrs(r.free):''}))
  return modal(e(m)+(b?' · '+e(b):'')+' · '+name,`<div class="dsum"><strong class="tone-${k}">${usd(v)}</strong><span>${e(month)}${v>0?' · '+T(pc+'% of this GPU\'s income','占这张卡收入 '+pc+'%'):''}</span></div>
 <p class="dnote">${k==='rent'?rentNote():k==='idle'?notes().pearlday[1]:notes().extra[1]}</p>${rowsBars(list,'src-'+k)}`)
 }
 // By day: the card's lines of the chosen local days, the tile's own figures.
 const days=series(),mine=days.map(d=>({d,l:d.lines.find(l=>l.i===i&&l.id===id)})).filter(x=>x.l)
 if(!mine.length)return
 const t=tot(mine.map(x=>x.l)),v=t[k]/100,pc=shares([t.rent,t.idle,t.extra])[['rent','idle','extra'].indexOf(k)],u=mine[0].l
 const m=u.name||data.hosts[i]?.model,b=brand({label:u.label},m),est=x=>x.c['e'+k]
 const list=mine.slice().reverse().map(({d,l})=>({label:d.hrs?hrsName(d.hrs):d.today?T('Today','今天'):dateLabel(d.date),v:l.c[k]/100,approx:est(l)!==0,
  more:k==='rent'?(l.rs>=60?T('rented ','出租 ')+hrs(l.rs):''):k==='idle'&&l.is>=60?T('idle ','空闲 ')+hrs(l.is)+(l.is>=3600&&!est(l)?' · '+price(l.idle/(l.is/3600))+T('/h','/小时'):''):''}))
 modal(e(m)+(b?' · '+e(b):'')+' · '+name,`<div class="dsum"><strong class="tone-${k}">${t['e'+k]?'≈ ':''}${usd(v)}</strong><span>${scopeName(days)}${v>0?' · '+T(pc+'% of this GPU\'s income','占这张卡收入 '+pc+'%'):''}</span></div>
 <p class="dnote">${k==='rent'?rentNote():k==='idle'?notes().pearlday[1]:notes().extra[1]}</p>${rowsBars(list,'src-'+k)}`)
}
// Each host's income less its electricity over the days shown, under the chart in every period (batch 2, the owner: the card keeps
// one outline whatever the days, so neither it nor the GPU status card beside it grows or shrinks with them). Every figure is the
// sum of the host's lines as the head above adds them (whole cents, each line rounded half up), so the rows add up to the head;
// every host the head counts is listed, a hidden one too while it has money in those days. An income or cost with an estimate in
// it is marked ≈, and so is the net that takes it; the recorded part is under the income.
function periodHosts(days){
 const {lines}=hostLines(days)
 // (Owner, 2026-12-20: the card must not grow with every host added.) Beside the GPU card the table has five rows' room, single
 // lines, and scrolls for the rest, with a link in its head that opens every host in a sheet; a phone shows the first three and
 // has that link as a button under them.
 const n=lines.length,html=table(hostCols(),lines,['lt','','opt','',''],'today')
 // (The other languages have "All hosts" and take the count after it: a pattern "All {0}" would catch other texts.)
 const said=T('All hosts','全部主机')+' · '+n,name=lng==='en'?`All ${n} hosts, in a table`:zh?`在弹窗里查看全部 ${n} 台主机`:said
 const all=n>2?button('hostsall',name,(lng==='en'?`All ${n}`:zh?`全部 ${n} 台`:said)+I('expand',12),'link thall'):''
 const below=n>3?button('hostsall',name,(lng==='en'?`All ${n} hosts`:zh?`查看全部 ${n} 台主机`:said)+I('expand',13),'link thmore'):''
 return `<div class="todayhosts${n>5?' many':''}${n>3?' more3':''}">${all?html.replace('</th>',' '+all+'</th>'):html}${below}</div>`
}
function hostLines(days){
 // A host that changed cards in these days has a row for its present cards and one for each card it had before (owner, 2026-12-18:
 // the income and electricity before and after a card swap apart). The rows still add up to the head.
 const list=hosts().filter(h=>!hidden(h)||days.some(d=>d.lines.some(l=>l.h===h))).flatMap(h=>{
  const i=data.hosts.indexOf(h),all=days.flatMap(d=>d.lines.filter(l=>l.h===h)),old=[...new Set(all.filter(l=>pastCard(i,l.id)).map(l=>l.id))]
  const now=all.filter(l=>!pastCard(i,l.id))
  return [{name:`<b>${hostName(h)}</b>${modeUnder(h)}`,ls:now},...old.map(id=>{const ls=all.filter(l=>l.id===id),c=ls[0];return {name:`<b>${e(c.name||h.model)}</b><small class="under was">${T('swapped out · ','已换下 · ')}${T('to ','至 ')}${e((eraDate(i)||'').slice(5))}</small>`,ls}})]
 })
 const ts=list.map(({ls})=>tot(ls))
 fitFees(ts,feeOf(sum(ts,t=>t.income-(t.pool||0))))
 const lines=list.map(({name,ls},j)=>{
  const t=ts[j],has=ls.length>0,est=has&&(t.soft||ls.some(l=>l.how.norate)),filled=ls.some(l=>estOf.cost(l)),known=has&&N(t.cost)&&!ls.some(l=>l.costMissing)&&!ls.every(l=>l.noCost)
  const left=known?t.net/100:null
  return [name,(has?(est?'≈ ':'')+usd(t.income/100):'—')+(has&&t.pend&&t.settled?`<small class="under">${T('settled ','已结算 ')}${usd(t.settled/100)}</small>`:''),
   has&&t.fee?usd(-t.fee/100):'—',
   known?(filled?'≈ ':'')+usd(-t.cost/100)+(t.costEst>0?`<small class="under">${t.costEst<t.cost?T('est. ','估算 ')+usd(t.costEst/100):T('all estimated','全部估算')}</small>`:''):'—',`<b${N(left)&&left<0?' class="orange"':''}>${(est||filled)&&N(left)?'≈ ':''}${usd(left)}</b>`]
 })
 return {list,ts,lines}
}
const hostCols=()=>[T('Host','主机'),T('Income','收入'),T('Fee '+feeTag(),'手续费 '+feeTag()),T('Electricity','电费'),T('Net','净收益')]
// Every host of the income card's table in a sheet: the same lines with their second lines, and their sum (the card's head).
function hostsSheet(){
 const rows=hostLines(series()),ts=rows.ts,k=['lt','','opt','','']
 const any=ts.some((t,j)=>rows.list[j].ls.length),known=ts.every((t,j)=>!rows.list[j].ls.length||N(t.net)),approx=rows.lines.some(r=>/≈/.test(r[4]))
 const sumOf=f=>sum(ts.filter((t,j)=>rows.list[j].ls.length),f)
 const total=any?`<tr class="total"><td class="lt"><b>${T('All hosts','全部主机')}</b></td><td>${rows.lines.some(r=>/≈/.test(r[1]))?'≈ ':''}${usd(sumOf(t=>t.income)/100)}</td><td class="opt">${sumOf(t=>t.fee)?usd(-sumOf(t=>t.fee)/100):'—'}</td><td>${known?(rows.lines.some(r=>/≈/.test(r[3]))?'≈ ':'')+usd(-sumOf(t=>t.cost)/100):'—'}</td><td><b>${known?(approx?'≈ ':'')+usd(sumOf(t=>t.net)/100):'—'}</b></td></tr>`:''
 modal(T('Earnings by host','各主机收益')+` <small class="span">${daysName()}</small>`,`<div class="scroll hostsall"><table><thead><tr>${hostCols().map((c,i)=>`<th scope="col"${k[i]?` class="${k[i]}"`:''}>${c}</th>`).join('')}</tr></thead><tbody>${rows.lines.map(r=>`<tr>${r.map((c,i)=>`<td${k[i]?` class="${k[i]}"`:''}>${c}</td>`).join('')}</tr>`).join('')}${total}</tbody></table></div>
 <p class="line">${feeWords(T('The same period and the same figures as the earnings card. Fee: Lium keeps 5% of rent and rewards; a host\'s own-pool income carries none.','与收益卡片同一时间范围、同一组数字。手续费：Lium 从租金和奖励里收 5%；自有矿池的收入不收。'))}</p>`,true,'hostsall')
}
// The UTC date a host's present cards took over (eraStart), or null.
const eraDate=i=>{const t=eraStart(i);return N(t)?day(t-1):null}
function earnings(days){
 const hs=days.length===1?hourSeries(days[0]):null
 const open=days.find(d=>d.open&&N(d.value))
 // The note's pieces, with the separator after each. In Chinese, where a line may break between any two characters, each piece is
 // kept whole (a line breaks only between pieces, never inside 结算); English breaks between words anyway, and a long piece kept
 // whole would not fit beside the button on a 330 px phone.
 const late=days.some(d=>d.late)
 const bits=[...late?[T('Hollow: Lium is late with it','空心：Lium 延迟结算')]:[],...!open?[]:open.today?[(open.hrs?T('The current hour is still in progress','当前这一小时尚未结束'):T('Today is still in progress','今天尚未结束'))+(open.approx?T(',','，'):''),...open.approx?[T('partly estimated','部分为估算')]:[]]
   :[T('Days not settled yet are estimated (≈)','未结算的日子为估算（≈）')],...hs?[T('Hours: idle pay estimated','每小时的补助为估算')]:[],...dayRule()],
  note=bits.map((b,k)=>{const last=k===bits.length-1,comma=/[,，]$/.test(b),piece=b+(last||comma?'':' ·');return (cjk()?`<span class="nb">${piece}</span>`:piece)+(last?'':comma&&cjk()?'':' ')}).join('')
 return `<section class="panel income">
 <div class="spread"><h2>${labels().earn}</h2><div class="row">${periods('income')}${graphs()}</div></div>
 ${headline(days)}
 ${days.length===1?hs?plot(hs,true):`<div class="plot nohours"><p>${T('Today\'s hours show here once there are minute-by-minute readings for today','今天有分钟级读数后，这里会显示逐小时收入')}</p></div>`:plot(days)}${periodHosts(days)}
 <div class="footnote"><i class="dot open"${late?'':' hidden'}></i><span title="${e(zoneName())}">${note}</span> ${screen==='overview'?button('earn',T('Details','明细'),T('View ledger','查看明细')+I('next',15),'link'):''}</div>
 </section>`
}
// How the page counts a day, in a few words for a footnote: the viewer's own days, Lium's ledger by UTC day. Short, so it fits
// beside the state in a half-width panel (the time zone is named in the note's hover title).
const dayRule=()=>[T('Days on your clock','按本地时间计天'),T('Lium settles by UTC day','Lium 按 UTC 日结算')]
// The viewer's zone in a few characters: its offset from UTC now.
const zoneName=()=>{const m=Math.round(zoneOffset(data?.time??Math.floor(Date.now()/1000))/60),a=Math.abs(m);return 'UTC'+(m<0?'−':'+')+Math.floor(a/60)+(a%60?':'+pad(a%60):'')}
// The days the income panel shows (1, 7, 14 or 30), which the GPU status panel follows: 1 is today on the viewer's clock, so far.
const daysName=()=>dayRange?rangeText(dayRange):dayHrs?T(`last ${dayHrs} hours`,`近 ${dayHrs} 小时`):period===1?T('today','今天'):T(`last ${period} days`,`近 ${period} 天`)
// How the visible cards' time went over those days (the viewer's days), from their lines: rented, not rented (mining: Lium's
// default job or the owner's own pool), on standby (not rented and no job: idle, from standbyRuns()), and time with no record (a
// card or host off or away, after the card's first reading). null when there are no per-card rows (the local viewer's first look).
function cardTime(a){
 if(!cardHistory())return null
 const keep=new Set(a),days=series(),mine=d=>d.lines.filter(l=>keep.has(l.h)&&l.id!==null),L=days.flatMap(mine)
 if(!L.length)return null
 // A card's time starts with its first reading on record (owner, 2026-12-20: 「为什么无记录的占比这么大」: two cards of a machine
 // added that day had counted every hour before their first reading as "no record"). Hours with no reading after it (the machine
 // off or away) still count as no record. A card with no minute readings at all keeps its whole days (its lease samples).
 const seen=new Map(),first=l=>{const k=l.i+'|'+l.id;if(!seen.has(k))seen.set(k,cardRuns(l.h,l.id)[0]?.[0]??null);return seen.get(k)}
 let rented=0,free=0,idle=0,span=0
 for(const l of L){
  const f=first(l),own=f===null?l.span:l.slices.reduce((s,x)=>s+Math.max(0,x.to-Math.max(x.from,f)),0)
  // Standby inside the line's time: never more than its time without a renter.
  const sb=standbyRuns(l.h,l.id),st=sb.length?Math.min(l.is,l.slices.reduce((s,x)=>s+sb.reduce((v,[a,b])=>v+Math.max(0,Math.min(b,x.to)-Math.max(a,x.from)),0),0)):0
  rented+=l.rs;free+=l.is-st;idle+=st;span+=Math.max(l.rs+l.is,own)
 }
 return span>0?{rented,free,idle,none:Math.max(0,span-rented-free-idle),span,days:days.filter(d=>mine(d).length).length}:null
}
// Whole units that add up to a whole: each part's exact share of it rounded down, then the largest remainders rounded up.
// Parts of zero or less get none. A bar's or a table's percentages use it, so they add up to 100; so do a table's cents.
function apportion(xs,whole){
 const total=xs.reduce((a,x)=>a+(x>0?x:0),0)
 if(!(total>0)||!(whole>0))return xs.map(()=>0)
 const exact=xs.map(x=>x>0?x/total*whole:0),base=exact.map(Math.floor),left=whole-base.reduce((a,x)=>a+x,0)
 exact.map((x,i)=>[x-base[i],i]).sort((p,q)=>q[0]-p[0]).slice(0,left).forEach(([,i])=>base[i]++)
 return base
}
// Whole percentages that add up to 100.
const shares=xs=>apportion(xs,100)
function fleet(){
 const a=visible(),cards=a.flatMap(h=>h.cards),watts=power(a),t=cardTime(a)
 let start=0,arcs=''
 const arc=(tone,len)=>{
  if(!(len>0))return
  arcs+=`<circle cx="80" cy="80" r="66" stroke="var(--${tone})" pathLength="100" stroke-dasharray="${len>=99.95?100:Math.max(.4,len-1.5).toFixed(2)} 100" stroke-dashoffset="${(-start).toFixed(2)}" />`
  start+=len
 }
 // Mining is one kind here (owner, 2026-12-20: 「统一成挖矿，这样如果今后挖矿了其他项目也会归类成挖矿」): Lium's default Pearl job and a
 // job on the owner's own pool together, now and over the days. Which job each card runs is on its own tile (GPU monitor).
 const mine=k=>k==='pearl'?T('Mining','挖矿'):modes()[k],mineTip=k=>k==='pearl'?tipFor('mining'):''
 const now=['rented','pearl','standby','unknown'].map(k=>[k,cards.filter(g=>g.mode===k).length]).filter(([k,n])=>n||k!=='unknown')
 let list,center
 if(t){
  // Over the chosen days: the share of the cards' time in each state, one line each, as the rows read before. What they do now, below.
  // The same four arcs, rows and notes for every choice of days (one that does not apply is empty or hidden), so a change of
  // days moves the arcs and rolls the figures where they are. The shares are rounded together, so they add up to 100.
  // No record under half a percent of the time (the minute before the latest reading, say) is no line of its own.
  // Standby (no renter, no job) is its own part, always a line (owner, 2026-12-20: 「分出来」); no record is the dimmer gray.
  const all=t.rented+t.free+t.idle+t.none,none=t.none>=60&&t.none/all>=.005?t.none:0,parts=[['rented',t.rented],['pearl',t.free],['standby',t.idle],['none',none]],whole=all-t.none+none
  const pct=shares(parts.map(([,v])=>v/whole*100)),tone=k=>k==='none'?'dim':tones[k]
  parts.forEach(([k,v],i)=>{const len=v/whole*100,at=start;arcs+=`<circle cx="80" cy="80" r="66" stroke="var(--${tone(k)})" pathLength="100" stroke-dasharray="${len>=99.95?100:len>0?Math.max(.4,len-1.5).toFixed(2):0} 100" stroke-dashoffset="${(-at).toFixed(2)}" />`;start+=len})
  // (Batch 2, 2a: every part of the card stands at the same height whatever the days. The 无记录 row, the note on the days on
  // record and both energy captions are slots: each keeps the room of its tallest period (fillChart(), data-slot), a row with
  // nothing to say stays as an empty slot, and 现在 comes first so it never moves.)
  list=parts.map(([k,v],i)=>k==='none'&&!v?`<div class="spread empty" data-slot="none" aria-hidden="true"></div>`:`<div class="spread"${k==='none'?' data-slot="none"':''}>${point(tone(k))} ${k==='none'?T('No record','无记录')+tipFor('norecord'):k==='standby'?mine(k)+tipFor('nojob'):mine(k)+mineTip(k)} <b>${pct[i]}%</b></div>`).join('')
   +`<p class="now">${T('Now: ','现在：')}${(now.some(([,n])=>n)?now.filter(([,n])=>n):now).map(([k,n])=>`<span class="nw">${mine(k)} ${n}</span>`).join(' · ')}</p>`
   +`<p class="now" data-slot="note">${t.days<period?T(`From the ${t.days} day${t.days>1?'s':''} on record`,`按有记录的 ${t.days} 天`):''}</p>`
  center=`<strong data-n>${pct[0]}%</strong><small>${T('rented','出租')}</small>`
 }else{
  // No GPU is read by a host program, and the account lists machines: what Lium itself says of them, rented or not.
  const far=!cards.length&&host<0?addedNodes().filter(n=>N(n.n)):[],all=sum(far,n=>n.n),out=Math.min(all,sum(far,n=>N(n.rented)?n.rented:0))
  if(all){
   arc(tones.rented,out/all*100);arc('gray',(all-out)/all*100)
   list=`<div class="spread">${point(tones.rented)} ${mine('rented')} <b>${out}</b></div><div class="spread">${point('gray')} ${T('Idle','空闲')} <b>${all-out}</b></div><p class="now">${T('From your Lium account','来自你的 Lium 账户')}</p>`
   center=`<strong data-n>${all}</strong><small>${T('GPUs','张显卡')}</small>`
  }else{
  for(const [k,n] of now)arc(tones[k],n/cards.length*100)
  list=now.map(([k,n])=>`<div class="spread">${point(tones[k])} ${mine(k)}${mineTip(k)} <b>${n}</b></div>`).join('')
  center=`<strong data-n>${cards.length}</strong><small>${T('GPUs','张显卡')}</small>`
  }
 }
 return `<section class="panel fleet"><div class="spread"><h2>${T('GPU status','显卡状态')}${t?` <small class="span">${daysName()}</small>`:''}</h2>${button('pulse',labels().pulse,labels().pulse+I('next',15),'link')}</div>
 <div class="distribution"><div class="ring">
 <svg viewBox="0 0 160 160" aria-hidden="true"><circle cx="80" cy="80" r="66" stroke="#28323a"/>${arcs}<circle class="cover" cx="80" cy="80" r="66" pathLength="100" stroke-dasharray="100 101" stroke-dashoffset="-100.5"/></svg>
 ${center}</div><div class="modes">${list}</div></div>
 ${powerPart(a,watts)}</section>`
}
// The power part of the fleet panel. With the service's figures: what the hosts draw at the wall now, by part; what an hour
// costs at the price in force, and its period; today's metered energy and cost. Without them, the GPUs' own draw, as before.
const partNote=()=>({gpu:T('Read from each GPU\'s own power counter.','来自每张显卡自带的功耗计数器。'),cpu:T('Read from the CPU\'s own energy counter.','来自 CPU 自带的能耗计数器。'),
 rest:T('Motherboard, memory, drives and fans, at the watts in the settings.','主板、内存、硬盘和风扇，按设置里填的瓦数。'),loss:T('What the power supply loses converting all of it, from its efficiency in the settings.','电源转换时损耗的部分，按设置里的电源效率计算。')})
// One host's metered UTC days placed in [a, b): each day's energy and cost spread over the part of the day the host is charged
// for (hostSecs), as the income panel's electricity is. f: the share of the day in [a, b); o: its seconds there; len: the day's.
// The electricity of metered days in a stretch, in dollars: the income panel's own lines' cost (in cents) for each host's UTC day that
// has lines there, so the two panels read the same figure; a metered day with no line (no ledger that day) by its share, to the
// cent. null with neither.
// The energy behind spentIn(): the lines' own (metered, and filled in at the host's average where a day was not metered in full),
// and the metered days of hosts with no ledger line. In Wh.
function whIn(ds,own){
 const lined=new Set(own.flatMap(l=>l.units.map(u=>u.i+' '+u.date))),rest=ds.filter(x=>!lined.has(TAGS.indexOf(x.d.tag)+' '+x.d.day)&&N(x.d.cost))
 const ot=own.length?tot(own):null,has=N(ot?.cost)
 return has||rest.length?(has?ot.wh:0)+sum(rest,x=>wallWh(x.d)*x.f):null
}
function spentIn(ds,own){
 const lined=new Set(own.flatMap(l=>l.units.map(u=>u.i+' '+u.date))),rest=ds.filter(x=>!lined.has(TAGS.indexOf(x.d.tag)+' '+x.d.day)&&N(x.d.cost))
 const ot=own.length?tot(own):null,has=N(ot?.cost)
 return has||rest.length?((has?ot.cost:0)+sum(rest,x=>cent(x.d.cost*x.f)))/100:null
}
function meteredIn(i,a,b){
 const out=[]
 for(const date of utcDates(a,b)){
  const d=powerDay(i,date)
  if(!d)continue
  const D0=Date.parse(date+'T00:00:00Z')/1000,len=hostSecs(i,date),o=Math.max(0,Math.min(b,D0+len)-Math.max(a,D0))
  if(len>0&&o>0)out.push({d,f:o/len,o,len,start:Math.max(a,D0)})
 }
 return out
}
function powerPart(a,watts){
 const now=drawNow(a)
 if(!now)return `<div class="power"><div><span>${I('bolt',15)} ${T('GPU power','显卡总功耗')}</span><strong data-n>${num(watts,0,' W')}</strong></div>
 <div><span>${T('Est. power cost','电费估算')}</span><strong>${cost(watts)}${N(rate)?`<small>${T(' / h',' / 小时')}</small>`:''}</strong>${N(watts)&&N(rate)?'<small>'+usd(watts/1000*rate*24)+T(' / day',' / 天')+'</small>':''}</div></div>
 <div class="footnote">${T('GPU readings only','仅计算显卡')} ${button('rate',T('Electricity price settings','电价设置'),perKwh(rate)+'/kWh '+I('edit',13),'link')}</div>`
 const s=data.power?.settings,f=s?tariff(s)(data.time):null,next=s?nextChange(s,data.time):null
 // The chosen days' metered energy and cost, each host's UTC day as the service priced it hour by hour, placed in the viewer's days
 // as the income panel places it (meteredIn): the service sends energy by UTC day.
 const wins=localDays(period,dayRange,dayHrs),from=wins[0].from,to=wins.at(-1).to,hostIs=a.map(h=>data.hosts.indexOf(h)),mine=i=>meteredIn(i,from,to)
 const ds=hostIs.flatMap(mine),name=daysName(),days=new Set(ds.map(x=>localDate(Math.max(from,x.start)))).size
 // The cost is the income panel's own (the sum of its lines, in cents) wherever these hosts have ledger days in the period, so the two
 // panels read the same figure; the metered days alone where they have none.
 // The present cards only (owner, 2026-12-18): a card swapped out has its own row in the income table, not this card's figures.
 const own=series().flatMap(d=>d.lines).filter(l=>a.includes(l.h)&&!pastCard(l.i,l.id)),ot=tot(own)
 // Energy, average and cost per day all cover the same hours as the cost: the chosen days so far, metered where they were and
 // filled in at the average where they were not (guess), as the income panel counts its electricity. Before, the cost took the
 // whole days and the energy only the metered hours, so the cost per day came out about three times too high.
 const metWh=ds.length?sum(ds,x=>wallWh(x.d)*x.f):0,allWh=whIn(ds,own),spent=spentIn(ds,own)
 const kwh=N(allWh)&&allWh>0?allWh/1000:ds.length?metWh/1000:null,grow=metWh>0&&N(allWh)&&allWh>metWh?allWh/metWh:1
 const guess=own.some(l=>estOf.cost(l))||grow>1.01,past=Math.max(0,Math.min(to,data.time)-from)
 // Each host over its own time in these days: from when its present cards took over, where that was in them. The average draw and
 // the cost per day are the hosts' own added up, so a host that changed cards mid-period is not spread over the whole of it.
 const eraOf=hostIs.map(i=>{const t=eraStart(i);return N(t)?Math.max(from,t):from}),mineOwn=i=>own.filter(l=>l.i===i)
 const per=hostIs.map((i,k)=>({secs:Math.max(0,Math.min(to,data.time)-eraOf[k]),wh:whIn(mine(i),mineOwn(i)),usd:spentIn(mine(i),mineOwn(i))})).filter(x=>x.secs>0)
 const avgEach=per.some(x=>N(x.wh))?sum(per,x=>N(x.wh)?x.wh/(x.secs/3600):0):null,dayEach=per.some(x=>N(x.usd))?sum(per,x=>N(x.usd)?x.usd/(x.secs/86400):0):null
 // The time the figures cover: the chosen days as far as any of these hosts was metered (a host whose metering began on one of
 // them only from then on): the daily cost is over this, not over the count of days.
 const secs=d=>Math.max(0,...d.parts.map(p=>p.seconds||0))
 const covered=sum(ds,x=>x.o*Math.min(1,secs(x.d)/Math.max(1,x.len))),elapsed=hostIs.length?Math.max(...hostIs.map(i=>sum(mine(i),x=>x.o*Math.min(1,secs(x.d)/Math.max(1,x.len)))))/86400:0
 // The average draw: each host's energy over its own metered hours, the hosts added up. When a host was metered for less of
 // these days than the others (it joined, or was off), that is the draw while metered, and it says so.
 const secsOf=i=>sum(mine(i),x=>x.o*Math.min(1,secs(x.d)/Math.max(1,x.len)))
 const avg=N(avgEach)&&avgEach>0?avgEach:N(kwh)&&past>0?kwh*1000/(past/3600):null
 // 15 minutes of slack: the energy rows end at the last snapshot, and a live answer keeps them while the clock moves on.
 const whole=covered>0&&hostIs.every(i=>secsOf(i)>=elapsed*86400*.95-900)
 // The income panel prices only the days on each host's ledger; this one every metered day. When those differ, it says so.
 const onLedger=new Set(a.flatMap(h=>(h.ledger||[]).map(r=>data.hosts.indexOf(h)+' '+r.date)))
 const extra=ds.some(x=>!onLedger.has(TAGS.indexOf(x.d.tag)+' '+x.d.day))
 // The parts in the shares the metered hours show, scaled to the whole energy above (≈ where part of it is filled in).
 const whs=[['gpu',T('GPUs','显卡'),grow*sum(ds,x=>x.f*sum(x.d.parts.filter(p=>p.part!=='cpu'),p=>p.wh))],['cpu','CPU',grow*sum(ds,x=>x.f*sum(x.d.parts.filter(p=>p.part==='cpu'),p=>p.wh))],
  ['rest',T('Rest','其他部分'),grow*sum(ds,x=>x.f*x.d.rest_wh)],['loss',T('PSU loss','电源损耗'),grow*sum(ds,x=>x.f*x.d.loss_wh)]]
 const kw=x=>num(x/1000,x>=10000?0:1,' kWh'),w=x=>num(x,0,' W'),hour=hourNow(a,now),loss=hour.hourly<-.0005
 const basis=s?(s.bill?T('monthly avg. price','按月平均电价'):periodName(s,f.band)+(next?T(' · until ',' · 至 ')+hm(next):'')):''
 return `<div class="power wall">
 <div><span>${period===1&&!dayRange&&!dayHrs?T('Energy today','今天耗电'):T('Energy · '+name,name+'耗电')}</span><strong data-n>${N(kwh)?num(kwh,kwh>=100?0:1,' kWh'):'—'}</strong><small data-slot="cap0">${avg?T('Average ','平均 ')+w(avg):T('No metered energy yet','还没有实测电量')}</small></div>
 <div><span>${period===1&&!dayRange&&!dayHrs?T('Electricity today','今天电费'):T('Electricity · '+name,name+'电费')}</span><strong data-n>${N(spent)?usd(spent):'—'}</strong><small data-slot="cap1">${!ds.length?'':dayHrs?(guess?T('Partly estimated','部分估算'):T('Metered','实测')):(period===1?(guess?T('Today on your clock · partly estimated','本地今天 · 部分估算'):T('Today on your clock · metered','本地今天 · 实测')):T('About ','日均 ')+usd(N(dayEach)?dayEach:past>0&&N(spent)?spent/(past/86400):null)+T(' a day','')+(guess?T(` · metered ${hrs(covered)}, the rest estimated`,` · 实测 ${hrs(covered)}，其余估算`):''))+(extra&&period>1?' <i class="nb">'+T('· all metered days','· 按全部实测日')+'</i>':'')}</small></div>
 ${ds.length?splitBar(whs.map(([k,n,x])=>({cls:k,name:n,v:x,text:(guess?'≈ ':'')+kw(x),note:partNote()[k]})),T('Energy by part · ','耗电构成 · ')+name,'slim watts'):''}
 <div><span>${I('bolt',15)} ${T('At the wall now','现在整机功耗')}${tipWith('wall',[T('GPUs ','显卡 ')+w(now.gpu)+' · CPU '+w(now.cpu)])}</span><strong data-n>${w(now.wall)}</strong><small class="orange"${now.missing?'':' hidden'}>${now.missing?T(now.missing+(now.missing>1?' hosts':' host')+' not reporting',now.missing+' 台主机没有读数'):''}</small></div>
 <div class="hour${loss?' loss':''}"><span>${loss?T('Losing per hour now','现在每小时亏损'):T('Net per hour now','现在每小时净赚')}${tipWith('nowrate',[hour.parts.join(' · '),basis])}</span><strong${loss?' class="orange"':''}>${price(Math.abs(hour.hourly))}<small>${T(' / h',' / 小时')}</small></strong><small class="lines orange"${loss&&!hour.rented?'':' hidden'}>${loss&&!hour.rented?T('Nothing rented; idle pay is below the power cost','没有出租，补助低于电费'):''}</small></div></div>
 <div class="footnote">${T('GPU and CPU metered · the rest from settings','显卡和 CPU 实测 · 其余按设置估算')} ${button('rate',T('Electricity price settings','电价设置'),perKwh(now.rate)+'/kWh '+I('edit',13),'link')}</div>`
}
// The card beside a host's name (the owner's set, 2026-12-18 "Use the whole set", maker colours): its outline says the class
// (gaming: open fans; pro: one blower at the end and a vented bracket; data centre: passive fins; a compact low-profile card; an
// SXM/OAM module; unknown), the line on top the maker (NVIDIA green, AMD red, Intel blue, grey when not known). No maker's logo.
const MAKER={nvidia:'#86c84d',amd:'#ef6461',intel:'#4f9dff',other:'#85919d'}
function gpuKind(name){
 const s=String(name||'').toLowerCase()
 const maker=/radeon|instinct|\bamd\b|\bmi\d{2,3}/.test(s)?'amd':/\barc\b|intel|gaudi|data center gpu/.test(s)?'intel'
  :/nvidia|geforce|rtx|gtx|quadro|tesla|titan|\b[abhltv]\d{1,4}[sg]?\b|\bgb\d{3}\b/.test(s)?'nvidia':'other'
 const kind=/sxm|\boam\b|hgx|\bmi3\d\d|\bgb\d{3}\b/.test(s)?'module'
  :maker==='nvidia'&&/\b(l4|t4|a2|a16|t400|t600|t1000|a400|a1000)\b/.test(s)?'compact'
  :maker==='nvidia'&&/tesla|\b(a10g?|a30|a40|a100|a800|h100|h200|h800|l20|l40s?|b100|b200|v100|p100|p40|k80)\b/.test(s)?'dc'
  :maker==='amd'&&/instinct|\bmi\d/.test(s)||maker==='intel'&&/data center|gaudi/.test(s)?'dc'
  :/rtx pro|quadro|\brtx a\d|\ba\d{4}\b|\d{4} ada|radeon pro|\bw\d{4}\b|arc pro/.test(s)?'pro'
  :maker==='other'?'unknown':'gaming'
 return {maker,kind}
}
const gpuDrawn=new Map()
function gpuDraw(maker,kind){
 const key=maker+kind
 if(gpuDrawn.has(key))return gpuDrawn.get(key)
 const c=MAKER[maker],br='<path fill="#b9cad4" d="M2 3h6v36H5V6H2z"/>',vents='<path fill="#5d6a73" d="M5.4 9h1.6v5H5.4zM5.4 16.5h1.6v5H5.4zM5.4 24h1.6v5H5.4z"/>'
 const gold='<path fill="#d3a559" d="M18 33h36v4H18z"/>',top=(a,b,y=3)=>`<path d="M${a} ${y}H${b}" stroke="${c}" stroke-width="2"/>`
 const fan=(x,y,r)=>`<g transform="translate(${x} ${y})"><g class="fan"><circle r="${r}" fill="#0c1116" stroke="#556168"/><g transform="scale(${+(r/12).toFixed(3)})">${Array.from({length:9},(_,i)=>`<path transform="rotate(${i*40})" d="M-1-3 Q-5-8 1-11 L5-9 Q-1-7 2-3Z" fill="#87949d"/>`).join('')}</g><circle r="${+(r*.225).toFixed(2)}" fill="#48565e"/></g></g>`
 const blower=(x,y,r)=>`<g transform="translate(${x} ${y})"><g class="fan blower"><circle r="${r}" fill="#0c1116" stroke="#556168"/><path d="${Array.from({length:18},(_,i)=>{const a=i*Math.PI/9,p=k=>`${+(Math.sin(a)*r*k).toFixed(2)} ${+(-Math.cos(a)*r*k).toFixed(2)}`;return `M${p(.42)}L${p(.9)}`}).join('')}" stroke="#87949d" stroke-width="1.1"/><circle r="${+(r*.36).toFixed(1)}" fill="#48565e"/></g></g>`
 const fins=(x,n,a,b)=>`<path d="${Array.from({length:n},(_,i)=>`M${+(x+i*2.6).toFixed(1)} ${a}V${b}`).join('')}" stroke="#5c6870" stroke-width=".9"/>`
 const body=kind==='gaming'?maker==='amd'?br+gold+'<rect x="9" y="6" width="60" height="28" rx="5" fill="#2f363c" stroke="#6b757c"/>'+top(16,62)+`<path d="M30 12v16M48 12v16" stroke="${c}" stroke-width="1.2"/>`+fan(21,20,8)+fan(39,20,8)+fan(57,20,8)
   :maker==='intel'?br+gold+'<rect x="9" y="6" width="60" height="28" rx="3" fill="#252c32" stroke="#5f6a72"/>'+top(19,58)+`<path d="M13 9h52" stroke="${c}" stroke-width="1.1" opacity=".85"/>`+fan(26,21.5,10.5)+fan(52,21.5,10.5)
   :br+gold+'<path fill="#3b4851" stroke="#70818b" d="M9 6h54l6 6v16l-6 6H9z"/>'+top(19,58)+fan(25,20,12)+fan(51,20,12)
  :kind==='pro'?br+vents+gold+'<path fill="#1c2329" stroke="#66727a" d="M9 6h58a2 2 0 0 1 2 2v24a2 2 0 0 1-2 2H9z"/><path d="M12 13h31M12 18.5h31M12 24h31" stroke="#313c44" stroke-width="1.3"/><path d="M12 30.5h33" stroke="#a9b6bf" stroke-width=".9"/>'+top(19,58)+blower(57,20,10.5)
  :kind==='dc'?br+vents+gold+'<rect x="9" y="6" width="60" height="28" rx="2" fill="#7f8b94" stroke="#a6b2ba"/><path d="M9.5 6.5h59v4h-59z" fill="#a3afb7"/>'+fins(13,21,12,31)+'<path fill="#4a565e" d="M61 3.6h6v2.4h-6z"/>'+top(19,55)
  :kind==='compact'?'<path fill="#b9cad4" d="M2 17h6v22H5V20H2z"/><path fill="#5d6a73" d="M5.4 22h1.6v4H5.4zM5.4 29h1.6v4H5.4z"/><path fill="#d3a559" d="M14 33h22v4H14z"/><rect x="9" y="19" width="33" height="15" rx="1.5" fill="#7f8b94" stroke="#a6b2ba"/><path d="M9.5 19.5h32v2.6h-32z" fill="#a3afb7"/>'+fins(12.5,11,23,31)+top(13,37,16.5)
  :kind==='module'?'<rect x="13" y="3" width="48" height="36" rx="2.5" fill="#1d2a26" stroke="#4f6a60"/>'+[16.5,57.5].flatMap(x=>[6.5,35.5].map(y=>`<circle cx="${x}" cy="${y}" r="1.3" fill="#0c1116"/>`)).join('')
   +[20.5,48.5].flatMap(x=>[11,18.4,25.8].map(y=>`<rect x="${x}" y="${y}" width="5" height="5.2" rx=".6" fill="#6c7a83"/>`)).join('')+'<rect x="27" y="11" width="20" height="20" rx="2" fill="#b9c3ca" stroke="#e1e7eb" stroke-width=".6"/><path fill="#d3a559" d="M19 35.3h13v2.4H19zM42 35.3h13v2.4H42z"/>'+top(24,50,1.3)
  :br+gold+'<rect x="9" y="6" width="60" height="28" rx="3" fill="#2a3238" stroke="#59646c"/><circle cx="39" cy="20" r="10" fill="#0c1116" stroke="#59646c"/><circle cx="39" cy="20" r="3" fill="#48565e"/>'+top(19,58)
 gpuDrawn.set(key,body)
 return body
}
// The fans turn while a card of the host is working for its owner: rented, or mining for the owner's own pool (the owner,
// 2026-12-18 and 2026-12-20), and stand still while it is idle (Lium's default job included) or offline.
// A redraw starts the spin at the phase the clock gives, so a refresh never makes the fans jump.
// one: the picture of this one card, on its own tile.
function chip(h,one=null){
 const {maker,kind}=gpuKind(one?.name||h?.model),run=!!h&&h.online!==false&&(one?[one]:h.cards).some(c=>c.mode==='rented'||c.mode==='pearl'&&ownJob(h))
 const t=performance.now()/1000,phase=run?` style="--fan:-${(t%1.6).toFixed(2)}s;--blow:-${(t%.8).toFixed(2)}s"`:''
 return `<svg class="gpu${run?' turning':''}" data-kind="${kind}" data-maker="${maker}" viewBox="0 0 74 42" aria-hidden="true"${phase}>${gpuDraw(maker,kind)}</svg>`
}
// On a host with every card rented no idle pay is the normal state, told without colour.
const payName=h=>allOut(h)?softPay(h.paid)?T('Rented · no idle pay','出租中 · 不计空闲补助'):T('Rented · ','出租中 · ')+paidName(h.paid):h.paid?paidName(h.paid):''
// A host whose service sends its GPUs and its ledger but nothing of what Lium says of the node (the invited testers' edition,
// 2026-12-20): whether it is listed and whether its idle pay runs is not known here. Not known is no fault: no badge, no notice
// and no "out of date" while the host itself reports. upToDate: the readings are current.
const unsaid=h=>h.online==null&&h.paid===undefined
// Its latest settled day with idle pay on the ledger, as a figure: such a host sends no idle hours by card, so there is no rate.
const lastPaid=h=>[...h.ledger||[]].filter(r=>r.pending===false&&N(r.idle)).sort((a,b)=>a.date<b.date?1:-1)[0]||null
const paidDay=h=>{const r=lastPaid(h);return r?`${usd(r.idle)} <small>${e(dateLabel(r.date))}</small>`:'—'}
const upToDate=h=>h.online===true||unsaid(h)&&!silent(h)
// A label shows only when the state is not normal (UX-04): idle pay that is paid says nothing.
const paid=h=>h.paid==='paid'?'':unsaid(h)?'':badge(payName(h)||T('Pay unverified','奖励待核实'),payTone(h))
// top: on a host's card, a host with monitoring only has its Turn on PRO button at the end of this row (proTop()).
function hostTitle(h,top){
 const pro=top&&canPro(h)
 return `<div class="host-title row${pro?' haspro':''}">${chip(h)}<div><h2>${hostName(h)} ${modeChip(h)}</h2><span>${gpuCount(h.cards.length)}${privateView?' · <span class="nb">'+T('reported ','上报于 ')+stamp(h.at)+'</span>':''}</span></div>
 ${liumBadge(h)}${offBadge(h)}${pro?proTop(h):''}${top?`<div class="hask"><span>${T('Asking price','当前挂牌')}</span><b>${price(h.price)} <small>${T('/ GPU·h','/ 卡·小时')}</small></b></div>`:''}</div>`
}
const unit=(x,s)=>N(x)?num(x)+' '+s:'—'
function cardLine(c,h){
 const warning=c.locked&&c.mode!=='pearl',m=h&&powerOff(h)&&c.mode!=='rented'?'standby':c.mode in tones?c.mode:'unknown',w=h?cardWatch(h,c):null,st=h?clockState(h,c):null,eco=!st||st.k==='locked',locked=st?st.text:T('Idle clock lock on','空闲锁频生效中')
 // A card without its lock says why in a line of its own under its row (watchLine()): the row's own columns stay as they are.
 const name=`<strong>GPU ${num(c.index)}</strong> <small>${e(brand(c))}</small>`
 return `<div class="device"${w?` data-watch="${w.stale?'stale':w.k}"`:''}><div>${h&&Number.isInteger(c.index)?`<button type="button" class="gpuopen" data-act="gpu${data.hosts.indexOf(h)}.${c.index}" aria-label="${e(plain(name)+T(' · clock lock details',' · 自动调频详情'))}">${name}</button>`:name}</div>
 <div class="mode ${tones[m]}">${point(tones[m])} ${h?modeName(h,c):modes()[m]}</div>
 <div class="clocks ${warning?'hot':''}"${warning?` title="${T('The clock lock is on, but this GPU is not mining Pearl','锁频已开，但这张卡不在跑 Pearl')}"`:''}>${unit(c.mem,'MHz')} ${c.locked?h&&Number.isInteger(c.index)?`<button type="button" class="mark${eco?'':' '+(st.tone==='orange'?'orange':'gray')}" data-act="lockinfo${data.hosts.indexOf(h)}.${c.index}" title="${locked}" aria-label="${locked+T(' · details',' · 查看详情')}">${I('shield',14)}</button>`:`<span class="mark" role="img" title="${locked}" aria-label="${locked}">${I('shield',14)}</span>`:''}</div>
 <div${hot(c)?` class="hot" title="${T('High temperature','温度偏高')}"`:''}>${num(c.temp,0,'°C')}</div><div>${unit(c.watts,'W')}</div>${h&&c.mode==='rented'?`<div class="dlease">${leaseEndView(h,c,'line')}</div>`:''}${w?watchLine(w):''}</div>`
}
// One GPU on its host's card (owner, 2026-12-22, design 2): a tile of one size whatever the card does. Its name and what it is
// doing; six figures in two rows, first how the card is (heat, fan, draw), then what it is set to and how busy it is (core clock,
// memory clock with the lock's mark, load); and a last line for what it brings in: a rental's time line with its end, or what the
// card is paid an hour while it idles or mines. A card without its lock says why under that (watchLine()).
function cardTile(c,h){
 const i=data.hosts.indexOf(h),warning=c.locked&&c.mode!=='pearl',m=powerOff(h)&&c.mode!=='rented'?'standby':c.mode in tones?c.mode:'unknown',w=cardWatch(h,c),st=clockState(h,c),eco=!st||st.k==='locked',locked=st?st.text:T('Idle clock lock on','空闲锁频生效中')
 const name=`<strong>GPU ${num(c.index)}</strong> <small>${e(brand(c))}</small>`,mhz=v=>N(v)?`${num(v)}<small>MHz</small>`:'—',fig=(v,label,more='')=>`<div${more}><b>${v}</b><span>${label}</span></div>`
 const mark=!c.locked?'':Number.isInteger(c.index)?`<button type="button" class="mark${eco?'':' '+(st.tone==='orange'?'orange':'gray')}" data-act="lockinfo${i}.${c.index}" title="${locked}" aria-label="${locked+T(' · details',' · 查看详情')}">${I('shield',14)}</button>`:`<span class="mark" role="img" title="${locked}" aria-label="${locked}">${I('shield',14)}</span>`
 const x=cardNow(h,c),s=leaseEnd(h,c),now=Math.floor(liveNow())
 const foot=s?`<div class="lbar ${s.k}${s.k==='set'&&s.end-now<3600?' soon':''}" aria-hidden="true">${s.k==='unknown'?'':`<i${s.k==='open'?'':` style="width:${s.k==='set'?barAt(now,s.from,s.end):'100%'}"`}></i>`}</div><div class="dlease">${leaseEndView(h,c,'line')}</div>`
  :`<div class="gnow ${x.tone}"><span>${x.what}</span><b>${x.value}</b></div>`
 return `<div class="device gt" data-watch="${w.stale?'stale':w.k}" data-act="ginfo${gpuKey(h,c)}"><div class="gt1"><div><button type="button" class="gpuopen" data-act="ginfo${gpuKey(h,c)}" aria-label="${e(plain(name)+T(' · details',' · 查看详情'))}">${name}</button></div><div class="mode ${tones[m]}">${point(tones[m])} ${modeName(h,c)}</div></div>
 <div class="gstats">${fig(num(c.temp,0,'°C'),T('Temp','温度'),hot(c)?` class="hot" title="${T('High temperature','温度偏高')}"`:'')}${fig(num(c.fan,0,'%'),T('Fan','风扇'))}${fig(unit(c.watts,'W'),T('Power','功耗'))}${fig(mhz(c.core),T('Core clock','核心频率'))}${fig(mhz(c.mem)+mark,T('Memory clock','显存频率'),` class="clocks${warning?' hot':''}"${warning?` title="${T('The clock lock is on, but this GPU is not mining Pearl','锁频已开，但这张卡不在跑 Pearl')}"`:''}`)}${fig(num(c.load,0,'%'),T('Load','使用率'))}</div>
 <div class="gbase">${foot}</div>${watchLine(w)}</div>`
}
// What a card's lock is waiting for, or what is wrong with it, in full: for a pointer or a press.
const watchHint=w=>w.raise?textOf(w.raise.title)+T('. ','。')+w.raise.detail:w.mend?textOf(w.mend.title)+T('. ','。')+(w.mend.told||w.mend.soon):w.line
// The same in one line under the card's row: quiet, with the mark of things that put themselves right, while the guard is at it;
// orange, with the alert's mark, once it needs a person. Pointing at it or pressing it gives the whole of it. A card with nothing
// to say has no line.
const watchLine=w=>{
 if(w.stale||!w.line)return ''
 const alarm=w.tags.some(t=>t!=='temperature')
 return `<button type="button" class="dwatch ${alarm?'orange':'gray'}" data-name="${e(w.short||w.text)}" data-hint="${e(watchHint(w))}">${I(alarm?'alert':'refresh',13)}<span>${w.line}</span></button>`
}
// One card's day so far on the viewer's clock (its line of the 1-day view): its income, estimates included (≈), and that less its
// electricity.
function todayCard(h,c){
 const l=series(1)[0]?.lines.find(l=>l.h===h&&l.id===c.id)
 if(!l)return ''
 const est=l.c.soft||l.how.norate,fill=!l.costWhole||l.costOwn
 // Each of its two figures stays whole with its words (a narrow line breaks only between them, never after a ≈).
 return `<small class="today"><span class="nb">${T('Today ','今天收入 ')}${est?'≈ ':''}${usd(l.c.income/100)}</span>${N(l.c.net)?` · <span class="nb">${T('after fee and power ','扣费后 ')}<span${l.c.net<0?' class="orange"':''}>${est||fill?'≈ ':''}${usd(l.c.net/100)}</span></span>`:''}</small>`
}
// A host that only watches does not read its lease. Its account does say whether Lium has it rented and at what price it is listed,
// and the kept minutes say since when the card has been held (never before the machine was at Lium). null: Lium does not say so.
function listedLease(h,c){
 const n=h.added===true&&!c.lease?h.lium_node:null
 if(!n||!(n.rented>0||n.state==='rented'))return null
 const t=tlCard(h,c.id),run=t?.raw.at(-1),held=run&&run[2]==='r'&&h.at-run[1]<=900?run[0]:null
 // Held since before the first minute on record: how long is not known.
 const start=held===null?null:N(n.created)&&n.created>held?n.created:held-t.first>120?held:null
 return {rate:N(n.price)&&n.price>0?n.price:null,start}
}
// The clocks of the rentals run between readings: a second hand that goes round, the time rented so far, and for a lease with an end
// the time left and a ring that empties. Told to the second by the reader's own clock.
const liveNow=()=>Date.now()/1000
// Which build of the page this is: the commit it was built from (vite.config.js), so two sites can be told apart or alike at a glance.
const BUILD=typeof __BUILD__==='string'?__BUILD__:'dev'
const two=n=>String(n).padStart(2,'0')
const spanText=s=>{s=Math.max(0,Math.floor(s));const d=Math.floor(s/86400),h=Math.floor(s%86400/3600);return (d?T(`${d} d `,`${d} 天 `):'')+two(h)+':'+two(Math.floor(s%3600/60))+':'+two(s%60)}
const CLOCK='<svg class="lhand" viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><circle cx="10" cy="10" r="8"/><path class="hand" d="M10 10V4.2"/><path d="M10 10l3 1.8"/></svg>'
const RING='<svg class="lring" viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><circle class="track" cx="10" cy="10" r="7.5"/><circle class="rest" cx="10" cy="10" r="7.5" pathLength="100" stroke-dasharray="100 100"/></svg>'
const leaseEndWhy=()=>T('A rental at Lium runs until the renter stops it; it has an end only where the renter set one. That end is shown here, and the renter can still change it or stop earlier. Without one the lease is open-ended.','Lium 的出租会一直运行到租客自己停止；只有租客设了定时结束，租约才有到期时间。这里显示的就是那个时间，租客仍可修改或提前结束。没有设置时，租约不限期。')
// ---- When a rental ends: the same reading and the same words wherever a rented card shows (owner's brief, 2026-12-22) ----
// What can be said of one card's rental:
//   set      the renter set an end, and it is still ahead: the planned time and the time left, counting down
//   reached  that time has come and the platform still lists the rental: the planned time stays, nothing is counted
//   open     Lium's record of this rental says no end is set
//   unknown  nothing that can be told (an older host program and no reading of Lium, no record that fits this rental, a start that
//            is only worked out): said as that, never as "no end"
// and null for a card that is not rented, of which nothing is said. Two cards of one host are two rentals with two ends.
// The count-down is words on a page: no lock, price, order or state follows from it.
function leaseEnd(h,c){
 if(c.mode!=='rented')return null
 const l=c.lease
 if(!l||!timed(l.start))return {k:'unknown'}
 if(l.end===null)return {k:'open',l}
 if(!timed(l.end)||!(l.end>l.start))return {k:'unknown',l}
 const end=Math.floor(l.end)
 return {k:end>Math.floor(liveNow())?'set':'reached',end,from:Math.floor(l.start),l}
}
// The planned end on the viewer's clock: month, day, hour and minute, and the year where it is another year than now.
const endClock=t=>{const y=new Date(t*1000).getFullYear();return (y!==new Date(liveNow()*1000).getFullYear()?y+'-':'')+clock(t,true)}
const leaseReached=()=>T('Scheduled time reached · Awaiting confirmation','已到计划时间，等待平台确认')
// Why an end cannot be told: by what the dashboard knows of its own reading of Lium, where it has one.
function leaseUnknownWhy(){
 const st=data?.lium?.state
 return st==='refused'?T('Lium refused the dashboard\'s read-only key (it may have expired). With a new key this shows again.','Lium 拒绝了看板的只读密钥（可能已过期）。换一把新密钥后会恢复显示。')
  :st==='down'?T('Lium cannot be reached right now. This fills in by itself once it answers again.','暂时连不上 Lium，恢复后会自动显示。')
  :st==='ok'||st==='wait'?T('No current record of this rental could be matched yet. Lium is read again within a minute.','还没有对上这一单的当前记录，一分钟内会再读一次 Lium。')
  :cloud?T('This host\'s program does not read the end time yet. Connect Lium (read-only) in Workspace settings and it shows here directly.','这台主机的程序还不读取退租时间。在「工作区设置」里连接 Lium（只读）后，这里会直接显示。')
  :T('This host\'s program does not read the lease end yet. It shows here once the program is updated.','这台主机的程序还不读取租约到期时间，更新主机程序后会显示在这里。')
}
// For a pointer or a press: the whole date in the viewer's zone, the same moment in UTC, that the renter may still change it, and
// where and when it was read.
function leaseEndMore(h,s){
 const l=s.l,src=!l?'':l.via==='lium'&&timed(l.seen)?T('Read from Lium at ','读取自 Lium · ')+clock(l.seen):'end' in l&&timed(h?.at)?T('Read by the host\'s program at ','主机程序读取于 ')+clock(h.at):''
 if(s.k!=='set'&&s.k!=='reached')return {why:s.k==='open'?leaseEndWhy():leaseUnknownWhy(),src}
 const d=new Date(s.end*1000),m=-d.getTimezoneOffset(),a=Math.abs(m)
 return {top:`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())} UTC${m<0?'−':'+'}${pad(Math.floor(a/60))}:${pad(a%60)}`,
  utc:'UTC '+d.toISOString().slice(0,19).replace('T',' '),why:T('The renter can end earlier, or change or cancel this schedule.','租客可以提前退租，也可以修改或取消这个定时。'),src}
}
const ringAt=(left,all)=>RING.replace('stroke-dasharray="100 100"',`stroke-dasharray="100 100" stroke-dashoffset="${(all>0?Math.min(100,Math.max(0,100-left/all*100)):100).toFixed(2)}"`)
// form: 'row' the pair at the right end of a rental's time line, with a bubble that has the whole story (Current rentals; more: a
// last line for that bubble); 'stack' two lines (a GPU's tile, small tile and list row); 'line' one line (a GPU on its host's
// card). The time left needs no pointer and no press in any of them.
function leaseEndView(h,c,form='stack',more=''){
 const s=leaseEnd(h,c)
 if(!s)return ''
 const m=leaseEndMore(h,s),at=s.k==='set'||s.k==='reached',left=at?s.end-Math.floor(liveNow()):0,row=form==='row'
 const when=at?`<span class="lat nb">${T('Scheduled end ','预计退租 ')}<b>${endClock(s.end)}</b></span>`:row?`<span class="lgo">${s.k==='open'?T('Rental continues','持续出租中'):T('This rental\'s end is not read yet','还没读到这一单的结束时间')}</span>`:''
 const rest=s.k==='set'?`<span class="lleft nb">${form==='line'||row?'':ringAt(left,s.end-s.from)}${T('Time left ','剩余 ')}<b>${spanText(left)}</b></span>`
  :s.k==='reached'?`<span class="lleft over">${leaseReached()}</span>`
  :`<span class="lnone nb">${s.k==='open'?T('No end time set','租客未设置结束时间'):T('End time unavailable','退租时间暂不可用')}</span>`
 const pop=row?`<span class="lpop" role="tooltip">${m.top?`<b class="nb">${m.top}</b><span class="nb utc">${m.utc}</span>`:''}<small>${m.why}</small>${m.src?`<small class="src">${m.src}</small>`:''}${more}</span>`:''
 return `<span class="lend ${form} ${s.k}${s.k==='set'&&left<3600?' soon':''}"${form==='row'?' tabindex="0"':` title="${e([m.top,m.utc,m.why,m.src].filter(Boolean).join('\n'))}"`}${at?` data-until="${s.end}" data-from="${s.from}"`:''}>${when}${form==='line'&&when?'<i class="sep" aria-hidden="true">·</i>':''}${rest}${pop}</span>`
}
// One timer for every clock on the page: each second the time rented so far and the time left are told again from their own
// moments and the reader's clock (whole seconds), and only a text that changed is written. A count that reaches zero stops there:
// the words turn to "reached", and nothing goes below zero.
function tickLeases(){
 if(document.hidden)return
 const now=Math.floor(liveNow())
 for(const n of document.querySelectorAll('.lclock[data-since]')){const b=n.querySelector('b'),t=spanText(now-n.dataset.since);if(b&&b.textContent!==t)b.textContent=t}
 for(const n of document.querySelectorAll('.lend[data-until]')){
  const left=n.dataset.until-now,l=n.querySelector('.lleft')
  if(left<=0){
   if(!n.classList.contains('reached')){n.classList.remove('set','soon');n.classList.add('reached');if(l){l.classList.remove('nb');l.classList.add('over');l.textContent=leaseReached()}}
   continue
  }
  const b=l?.querySelector('b'),t=spanText(left),all=n.dataset.until-n.dataset.from,ring=n.querySelector('.lring .rest')
  if(b&&b.textContent!==t)b.textContent=t
  if(ring)ring.setAttribute('stroke-dashoffset',(all>0?Math.min(100,Math.max(0,100-left/all*100)):100).toFixed(2))
  n.classList.toggle('soon',left<3600)
  const bar=n.closest('.ltime,.device')?.querySelector('.lbar')
  if(bar){bar.classList.toggle('soon',left<3600);const i=bar.firstElementChild,w=barAt(now,+n.dataset.from,+n.dataset.until);if(i&&i.style.width!==w)i.style.width=w}
 }
}
// How far a rental is on its way from its start to its planned end, as the width of its bar.
const barAt=(now,from,until)=>(until>from?Math.min(100,Math.max(0,(now-from)/(until-from)*100)):100).toFixed(2)+'%'
setInterval(tickLeases,1000)
// Back on the tab: the clocks are set right at once, not a second later.
document.addEventListener('visibilitychange',()=>{if(!document.hidden)tickLeases()})
// The rentals on the account's machines that run no host program, as the dashboard's own reading of Lium has them: the card's
// short name, since when, and the end its renter set (a time, none set, or not known: never a guess). The rate shown is the
// machine's asking price now, and says so. h and c: the two things the end's view asks for.
function liumRents(){
 if(host>=0||!data?.account)return []
 const at=N(data.account.at)?data.account.at:null,out=[]
 for(const n of addedNodes())for(const l of things(n.leases))if(timed(l.start))
  out.push({n,l,h:{at:at??Math.floor(liveNow())},c:{mode:'rented',lease:{start:l.start,...('end' in l&&{end:l.end}),via:'lium',seen:at}}})
 return out
}
const liumRentName=(n,l)=>e(n.label||nodeName(n))+(typeof l.id==='string'&&l.id?' · GPU '+e(l.id):'')
// An account that is only read from Lium (one pasted API key, no host program anywhere): what shows now, and the one step
// that adds the rest. On the invite beta the host program is added on the Manage page, which the link opens.
function soloNote(){
 if(!data||data.hosts.length||!addedNodes().length)return ''
 const go=cloud||sample?button('addhost',T('Add a host','添加主机'),I('plus',15)+T('Add a host','添加主机'),'link'):'<a class="link" href="https://gpu.stelux.ai/?lang='+lang()+'">'+T('Install monitoring','安装监控')+I('next',14)+'</a>'
 return `<p class="notice found solo"><span>${I('info',15)} <b>${T('Connected to Lium','已连接 Lium')}</b>${T(': ','：')}${T('machines, rentals and asking prices show now. Daily earnings, power, temperature, auto pricing and the clock lock come with the host program: one command per machine.','机器、租约和挂牌价现在就能看到。每日收益、功耗、温度、自动调价和锁频需要主机程序：每台机器一条命令。')}</span>${go}</p>`
}
function liveRentals(){
 const fleet=visible()
 const list=fleet.flatMap(h=>h.cards.map(c=>({c,h})))
 const rents=list.filter(({c})=>c.mode==='rented')
 const incomplete=fleet.some(h=>!h.cards.length||h.cards.some(c=>c.mode==='unknown')||h.issues.some(x=>['sync','allocation','platform','pods'].includes(x)))
 const far2=liumRents(),own=host<0?addedNodes():[],all=list.length+sum(own,n=>N(n.n)?n.n:0),out=rents.length+sum(own,n=>N(n.rented)?n.rented:0)
 const count=incomplete?T('Partial data','数据不完整'):T(`${out} of ${all} rented`,`${all} 张中 ${out} 张在租`)
 let hourly=0
 const rows=rents.map(({c,h})=>{
  const far=listedLease(h,c),p=c.lease??far,on=!!far||p?.running,elapsed=on&&N(p.start)?Math.max(0,h.at-p.start):null
  // Design A (owner, 2026-12-22): the card and since when; a bar from the rental's start to its planned end with the lease's own
  // clock over its left end (running on the page between readings, whole seconds) and the time left over its right, the start
  // and the planned end under it; the rate and what this rental has earned. A rental with no end set has an open track, one
  // whose end cannot be told an empty one: the three are never shown alike. The card's day so far is in the bubble.
  const s=leaseEnd(h,c)||{k:'unknown'},now=Math.floor(liveNow()),begun=N(p?.start)?(far?'≈ ':'')+stamp(p.start,true):''
  const ran=N(elapsed)?`<small class="lclock" data-since="${Math.floor(p.start)}" title="${e(T('Time rented so far','已出租时长'))}">${CLOCK}<span class="lsaid">${T('Rented ','已出租 ')}</span><b>${spanText(now-Math.floor(p.start))}</b></small>`:`<small class="lclock">${on?'—':T('Allocated','已分配')}</small>`
  const bar=`<div class="lbar ${s.k}${s.k==='set'&&s.end-now<3600?' soon':''}" aria-hidden="true">${s.k==='unknown'?'':`<i${s.k==='open'?'':` style="width:${s.k==='set'?barAt(now,s.from,s.end):'100%'}"`}></i>`}</div>`
  if(N(p?.rate)&&on)hourly+=p.rate
  return `<div class="lease"><div class="lwho"><i class="ldot${on?'':' wait'}" aria-hidden="true"></i><div><b>${hostName(h)} · ${cardName(c)}</b><small>${begun?T('since ','开始于 ')+begun:far?T('monitoring only','只装了监控'):'—'}</small></div></div>
  <div class="ltime">${ran}${leaseEndView(h,c,'row',far?'':todayCard(h,c))}${bar}<span class="lstart">${begun||'—'}</span></div>
  <div class="lpay"><b>${price(p?.rate)}<small>${T(' / h',' / 小时')}</small></b><small>${T('Earned so far ≈ ','本次已赚约 ')}<i>${N(elapsed)&&N(p.rate)?usd(elapsed*p.rate*SHARE/3600):'—'}</i></small>${far?`<small class="today">${T('at the price listed at Lium','按 Lium 挂牌价算')}</small>`:''}</div></div>`
 }).join('')+far2.map(({n,l,h,c})=>{
  const s=leaseEnd(h,c)||{k:'unknown'},now=Math.floor(liveNow()),begun=stamp(l.start,true),rate=N(n.price)&&n.price>0?n.price:null
  const bar=`<div class="lbar ${s.k}${s.k==='set'&&s.end-now<3600?' soon':''}" aria-hidden="true">${s.k==='unknown'?'':`<i${s.k==='open'?'':` style="width:${s.k==='set'?barAt(now,s.from,s.end):'100%'}"`}></i>`}</div>`
  if(rate)hourly+=rate
  return `<div class="lease liumrent"><div class="lwho"><i class="ldot" aria-hidden="true"></i><div><b>${liumRentName(n,l)}</b><small>${T('since ','开始于 ')+begun} · ${T('From your Lium account','来自你的 Lium 账户')}</small></div></div>
  <div class="ltime"><small class="lclock" data-since="${Math.floor(l.start)}" title="${e(T('Time rented so far','已出租时长'))}">${CLOCK}<span class="lsaid">${T('Rented ','已出租 ')}</span><b>${spanText(now-Math.floor(l.start))}</b></small>${leaseEndView(h,c,'row')}${bar}<span class="lstart">${begun}</span></div>
  <div class="lpay"><b>${rate?price(rate):'—'}<small>${T(' / h',' / 小时')}</small></b><small>${T('Earned so far ≈ ','本次已赚约 ')}<i>${rate?usd((now-l.start)*rate*SHARE/3600):'—'}</i></small><small class="today">${T('at the price listed at Lium','按 Lium 挂牌价算')}</small></div></div>`
 }).join('')
 // With nothing rented the ring beside the earnings already says so: no panel, unless the data is incomplete.
 if(!rows&&!incomplete)return ''
 return `<section class="panel leases${rows?'':' slim'}"><div class="spread"><h2>${T('Current rentals','当前出租')}</h2><strong class="${rows?'violet':'gray'}">${count}${hourly>0?`<span class="lsum"> · ${T('together ','合计 ')}<b>${price(hourly)}</b>${T(' / h',' / 小时')}</span>`:''}</strong></div>
 ${rows}
 ${rows?`<small>${T('Estimated at the latest reading as elapsed time × the lease rate × 95% (Lium keeps 5% of rent). A guide only: it is not added to the ledger totals.','按最近一次读数时的已运行时长 × 租约单价 × 95%（Lium 收取租金的 5%）估算，仅供参考，不加进账单合计。')}</small>`:''}</section>`
}
const deviceHead=()=>`<div class="device header"><span>GPU</span><span>${T('Workload','任务')}</span><span>${T('Memory','显存频率')}${tipFor('clock')}</span><span>${T('Temp','温度')}</span><span>${T('Power','功耗')}</span></div>`
// What a host earns per card-hour while its cards run Lium's limited Pearl default job and wait for a renter: Lium's idle pay (a
// subsidy) per idle hour of its present cards on settled days (last 14; idleStats), and that less the electricity the host draws
// now per card. Null until a day settles.
function idlePay(h,ids){const s=idleStats(h,ids);return s?s.pay:null}
function pearlNow(h){
 const r=idleRateOf(h,null)
 if(!r)return null
 const p=h.power_now,power=N(p?.wall_w)&&N(p?.rate)&&h.cards.length?p.wall_w/1000*p.rate/h.cards.length:null
 return {pay:r.pay,power,net:N(power)?afterFee(r.pay)-power:null,how:r.how,approx:r.how!=='host'||r.guess}
}
// The idle pay a card is counted at, wherever a card's rate is used (idleRateOf): its own; where it has no settled idle hour of
// its own yet (a new card, or one rented throughout its last 14 days), its host's average; where the host has none either, the
// same model's on the other hosts. host: not its own (shown "host average" or "model average"); approx: shown with ≈, as is
// a rate from days whose idle time was not all on record. null: nothing settled to go by.
function idleRate(h,c){
 const r=idleRateOf(h,c.id||null)
 if(!r)return null
 const power=cardCost(h,c)
 return {pay:r.pay,net:N(power)?afterFee(r.pay)-power:null,host:r.how!=='own',how:r.how,approx:r.how!=='own'||r.guess}
}
const pearlCard=(h,c)=>{const r=idleRate(h,c);return r&&!r.host?r:null}
// What one card costs an hour in electricity now: its own measured draw plus an equal share of the rest of its host. Null without readings.
function cardCost(h,c){
 const p=h.power_now,gpus=sum(h.cards,x=>N(x.watts)?x.watts:0)
 const watts=N(p?.wall_w)&&N(c.watts)&&h.cards.every(x=>N(x.watts))?c.watts+Math.max(0,p.wall_w-gpus)/h.cards.length:null
 return N(watts)&&N(p?.rate)?watts/1000*p.rate:null
}
// How long a stretch of minutes is, in words.
// Two days and longer read in days and hours.
const minutes=m=>m>=2880?T(Math.floor(m/1440)+' d'+(Math.floor(m%1440/60)?' '+Math.floor(m%1440/60)+' h':''),Math.floor(m/1440)+' 天'+(Math.floor(m%1440/60)?' '+Math.floor(m%1440/60)+' 小时':'')):m<60?T(m+' min',m+' 分钟'):T(Math.floor(m/60)+' h'+(m%60?' '+m%60+' min':''),Math.floor(m/60)+' 小时'+(m%60?' '+m%60+' 分':''))
// A local time as plain text, MM-DD HH:MM, for titles and the activity list.
const clockText=t=>{const d=new Date(t*1000),p=n=>String(n).padStart(2,'0');return p(d.getMonth()+1)+'-'+p(d.getDate())+' '+p(d.getHours())+':'+p(d.getMinutes())}
const tlName=()=>({r:T('Rented','出租中'),l:T('Idle, clocks locked','空闲 · 已锁频'),o:T('Unlocked, not rented','未锁频 · 没有出租'),s:T('Standby, no job','待机 · 没有任务')})
// The activity strips show the last 8 hours, a day, 48 hours, 7 days or 30 days. The hosts send their last 48 hours of
// once-a-minute readings; the service keeps each finished UTC day of them (tl_days) for 30 days, so the longer views fill in
// from the day it started keeping them.
const SPANS=[8,24,48,168,720]
const spanName=(h=tlRange?0:tlSpan)=>h===0?rangeText(tlRange):({8:T('last 8 h','最近 8 小时'),24:T('last 24 h','最近 24 小时'),48:T('last 48 h','最近 48 小时'),168:T('last 7 days','最近 7 天'),720:T('last 30 days','最近 30 天')})[h]
const spanShort=h=>({8:T('8 h','8 小时'),24:T('1 day','1 天'),48:T('48 h','48 小时'),168:T('7 days','7 天'),720:T('30 days','30 天')})[h]
// One card's runs [from, to, state] and brief unlocks, in seconds: the kept days first, up to where the 48 hours begin, then those.
// Touching runs of one state are joined, so a kept day and the next read as one stretch.
// Only the three states a timeline has are drawn, whatever else a stored day might hold.
const TL_STATES=['r','l','o']
// A strip's runs with the stretches on standby (no renter and no job, standbyRuns()) as a state of their own, 's', in place of
// locked or unlocked (owner, 2026-12-20: 「标出来」): a card with no job is not mining, whatever its clock. Rented runs are never cut.
function tlStandby(runs,sb){
 if(!sb.length)return runs
 const out=[]
 let k=0
 for(const [a,b,s] of runs){
  if(s==='r'){out.push([a,b,s]);continue}
  while(k<sb.length&&sb[k][1]<=a)k++
  let x=a
  for(let j=k;j<sb.length&&sb[j][0]<b;j++){
   const p=Math.max(x,sb[j][0]),q=Math.min(b,sb[j][1])
   if(q<=p)continue
   if(p>x)out.push([x,p,s])
   out.push([p,q,'s']);x=q
  }
  if(b>x)out.push([x,b,s])
 }
 const joined=[]
 // Standby that goes on over a missed reading or two is one stretch; the other states stay as the host sent them.
 for(const r of out){const p=joined.at(-1);if(p&&p[2]===r[2]&&(r[0]<=p[1]||r[2]==='s'&&r[0]-p[1]<=150))p[1]=Math.max(p[1],r[1]);else joined.push(r)}
 return joined
}
// A strip's host and card from its action: the card id is all that follows the first space, spaces and all.
const tlParts=v=>{const j=v.indexOf(' ');return j<0?[v,'']:[v.slice(0,j),v.slice(j+1)]}
function tlCard(h,id){
 const tl=h?.timeline,t=tl?.cards.find(x=>x.id===id)
 if(!t||!N(tl.at))return null
 const start=tl.at,seg=[],blips=[]
 for(const d of (h.tl_days||[]).filter(d=>d.card===id).sort((a,b)=>a.day<b.day?-1:a.day>b.day?1:0)){
  const base=Date.parse(d.day+'T00:00:00Z')/1000
  if(!N(base))continue
  for(const [a,b,s] of Array.isArray(d.seg)?d.seg:[]){const x=base+a*60,y=Math.min(base+b*60,start);if(y>x&&TL_STATES.includes(s))seg.push([x,y,s])}
  for(const m of Array.isArray(d.blips)?d.blips:[]){const x=base+m*60;if(N(x)&&x<start)blips.push(x)}
 }
 for(const [a,b,s] of Array.isArray(t.seg)?t.seg:[])if(TL_STATES.includes(s))seg.push([start+a*60,start+b*60,s])
 for(const m of Array.isArray(t.blips)?t.blips:[])if(N(m))blips.push(start+m*60)
 const runs=[]
 for(const r of seg){const p=runs.at(-1);if(p&&p[2]===r[2]&&r[0]-p[1]<=150)p[1]=Math.max(p[1],r[1]);else runs.push([...r])}
 // seg: what the strip draws and names (standby in place); raw: the three states as read, which the list of changes goes by.
 return {id,seg:tlStandby(runs,standbyRuns(h,id)),raw:runs,blips,first:Math.min(runs[0]?.[0]??start,start),end:start+2880*60}
}
// The window every strip shares: the chosen span, ending now (where the newest 48 hours end).
function tlWindow(list){
 const to=Math.min(Math.max(...list.map(x=>x.card.end)),data.time+600)
 if(tlRange){const from=dayStart(tlRange.a);return {from,to:Math.max(from+3600,Math.min(to,dayStart(nextDate(tlRange.b))))}}
 return {from:to-tlSpan*3600,to}
}
// The hours the timeline spans, for its marks and how much it draws: the chosen span, or the range's days.
const tlHours=()=>tlRange?dayCount(tlRange)*24:tlSpan
// The right end of the strip: "now", or the end of the last chosen day when the range ends before today.
const tlPast=()=>!!tlRange&&tlRange.b<localDate(data.time)
const tlEnd=()=>tlPast()?'24:00':T('now','现在')
// One card as one element: the runs are hard colour stops of one gradient, the brief unlocks thin stops of a second one on top.
// Over more than two days the unlocks would be a haze of lines: they are counted instead.
function tlPaint(card,{from,to}){
 const w=to-from,pos=x=>Math.min(100,Math.max(0,(x-from)/w*100)).toFixed(3)+'%',runs=[],marks=[]
 let x='0%'
 for(const [a,b,s] of card.seg){
  if(b<=from||a>=to)continue
  const p=pos(a),q=pos(Math.max(b,a+w*.0014))
  if(p!==x)runs.push(`transparent ${x} ${p}`)
  runs.push(`var(--tl-${s}) ${p} ${q}`);x=q
 }
 runs.push(`transparent ${x} 100%`)
 if(w<=48*3600)for(const t of card.blips){
  if(t<from||t>to)continue
  const a=(t-from)/w*100
  marks.push(`transparent ${Math.max(0,a-.12).toFixed(3)}%`,`var(--tl-tick) ${Math.max(0,a-.12).toFixed(3)}%`,`var(--tl-tick) ${(a+.12).toFixed(3)}%`,`transparent ${(a+.12).toFixed(3)}%`)
 }
 return `background-image:${marks.length?`linear-gradient(90deg,${marks.join(',')}),`:''}linear-gradient(90deg,${runs.join(',')})`
}
// The minutes in each state inside the window, the minutes without readings, and the brief unlocks.
function tlTotals(card,{from,to}){
 const m={r:0,l:0,o:0,s:0}
 for(const [a,b,s] of card.seg){const x=Math.max(a,from),y=Math.min(b,to);if(y>x)m[s]+=(y-x)/60}
 for(const k in m)m[k]=Math.round(m[k])
 const inside=card.blips.filter(t=>t>=from&&t<=to)
 return {...m,none:Math.max(0,Math.round((to-from)/60)-m.r-m.l-m.o-m.s),blips:inside.length,day:card.blips.filter(t=>t>=to-86400).length,inside}
}
function tlSum(card,win){
 const m=tlTotals(card,win)
 return ['r','l','o','s'].filter(k=>m[k]).map(k=>tlName()[k]+' '+minutes(m[k])).join(cjk()?'，':', ')+(m.blips?T(', brief unlocks '+m.blips,'，短暂解锁 '+m.blips+' 次'):'')+(cjk()?'。':'.')
}
// The window's changes, newest first: when a rental began and ended, when the lock came back, and any stretch it stayed
// unlocked without a renter. Brief unlocks (the guard's checks) are counted, not listed. They are read from the three states
// as the host sent them, so a minute on standby after a rental (the next job starting) hides none of them; a stretch on standby
// of more than three minutes is a change of its own.
function changes(card,{from,to}){
 const out=[],seg=card.raw
 for(let i=seg.length-1;i>=0;i--){
  const [a,b,s]=seg[i],p=seg[i-1],next=p&&a-p[1]<=180?p[2]:null
  if(b<=from)break
  const len=Math.round((b-a)/60)
  if(s==='r'&&a>from+120)out.push({at:a,tone:'violet',text:T('Rental started','开始出租'),more:b<to-240||tlPast()&&b<card.end-240?T('ran ','租了 ')+minutes(len):T('still rented','仍在出租')})
  else if(s==='l'&&next==='r')out.push({at:a,tone:'green',text:T('Rental ended, locked again for Pearl','租约结束，重新锁频挖 Pearl'),more:''})
  else if(s==='l'&&next==='o')out.push({at:a,tone:'green',text:T('Locked again','重新锁频'),more:''})
  else if(s==='o'&&next==='r')out.push({at:a,tone:'orange',text:T('Rental ended, but not locked again','租约结束，但没有重新锁频'),more:minutes(len)})
  else if(s==='o'&&len>3)out.push({at:a,tone:'orange',text:T('Unlocked without a renter','解锁了，但没有出租'),more:minutes(len)})
  if(p&&a-p[1]>600&&p[1]>=from)out.push({at:p[1],tone:'gray',text:T('No readings','没有读数'),more:minutes(Math.round((a-p[1])/60))})
 }
 for(const [a,b,s] of card.seg)if(s==='s'&&b-a>180)out.push({at:a,tone:'gray',text:tlName().s,more:minutes(Math.round((b-a)/60))})
 return out.filter(x=>x.at>=from&&x.at<to).sort((x,y)=>y.at-x.at).map(x=>({...x,when:clockText(x.at)}))
}
// What the strip shows under the pointer: the stretch there, from when to when and how long, and a brief unlock close by.
function tlAt(bar,clientX){
 const [i,id]=tlParts(bar.dataset.tl),h=data?.hosts[+i],card=tlCard(h,id)
 if(!card)return null
 const list=tlList(),win=tlWindow(list),r=bar.getBoundingClientRect(),w=win.to-win.from,x=win.from+(clientX-r.left)/r.width*w
 if(w<=48*3600){
  const near=card.blips.find(t=>Math.abs(t-x)<=Math.max(360,w/r.width*4))
  if(N(near))return [T('Brief unlock','短暂解锁'),clockText(near)+T(': the lock service let go for a moment while Lium checked the card, and locked it again.','：Lium 检查这张卡时锁频服务短暂放开，随后重新锁上。')]
 }
 const seg=card.seg.find(([a,b])=>x>=a&&x<b+60)
 if(!seg)return [x<card.first?T('Not kept yet','还没有保存'):T('No readings','没有读数'),x<card.first?T('Nothing kept from this far back yet.','还没有保存到这么早的记录。'):T('The host sent no readings for this time.','这段时间主机没有上报读数。')]
 const [a,b,s]=seg
 return [tlName()[s],clockText(a)+' – '+(b>=card.end-600?T('now','现在'):clockText(b))+' · '+minutes(Math.round((b-a)/60))]
}
// Every card that has readings, with its runs for the strips.
function tlList(){
 return visible().flatMap(h=>(h.timeline?.cards||[]).map(t=>({h,c:h.cards.find(c=>c.id===t.id),card:tlCard(h,t.id)}))).filter(x=>x.c&&x.card?.seg.length)
}
// The sheet behind a card's strip: the window at a glance, every change, and when the brief unlocks were.
function openActivity(i,id){
 const h=data.hosts[i],card=tlCard(h,id),c=h?.cards.find(x=>x.id===id)
 if(!card)return
 const win=tlWindow(tlList()),m=tlTotals(card,win),all=changes(card,win),long=tlHours()>48
 const recent=m.inside.map(t=>long||tlHours()>24?clockText(t):clockText(t).slice(6))
 const tile=(k,label,v)=>`<div class="tl-sum"><span><i class="tl-${k}"></i>${label}</span><b>${v}</b></div>`
 modal(`${hostName(h)} · GPU ${num(c?.index)} · ${spanName()}`,`<div class="tl-sums${m.s?' five':''}">${tile('r',tlName().r,minutes(m.r))}${tile('l',tlName().l,minutes(m.l))}${tile('o',tlName().o,minutes(m.o))}${m.s?tile('s',tlName().s,minutes(m.s)):''}${tile('tick',T('Brief unlocks','短暂解锁'),m.blips+T('',' 次'))}</div>
 <div class="tl-bar big" style="${tlPaint(card,win)}" role="img" aria-label="${e(tlSum(card,win))}"></div><div class="tl-ends"><span>${clockText(win.from)}</span><span>${tlEnd(win)}</span></div>
 <h3>${T('Every change','全部变化')}</h3>${all.length?`<ul class="tl-list">${all.slice(0,200).map(x=>`<li><i class="dot ${x.tone}"></i><time>${x.when}</time> ${x.text}${x.more?` <small>${x.more}</small>`:''}</li>`).join('')}</ul>`:`<p>${T('No change in this time.','这段时间内没有变化。')}</p>`}
 ${recent.length?`<h3>${T('Brief unlocks','短暂解锁')} <small>${recent.length}</small></h3><p class="dnote">${T('Each is the lock service letting go for a few seconds while Lium checks the card (its own test containers, or a rental about to start). It locks again by itself.','每一次都是 Lium 检查这张卡（它自己的测试容器，或即将开始的出租）时，锁频服务放开几秒，随后自动锁回。')}</p><div class="chips">${recent.slice(-60).reverse().map(x=>`<span>${x}</span>`).join('')}</div>`:''}
 ${(()=>{
  // Time before the first kept day is not a gap in the readings: nothing was kept from that far back yet.
  const before=card.first>win.from+600?Math.round((card.first-win.from)/60):0,gap=Math.max(0,m.none-before)
  return before||gap>30?`<p class="dnote">${before?T('Kept since ','从 ')+clockText(card.first)+T('; each day is kept for 30 days. ',' 开始保存，每天保留 30 天。'):''}${gap>30?T('No readings for ','没有读数：')+minutes(gap):''}</p>`:''
 })()}`,true)
}
// The axis: marks at whole hours (every hour over 8 hours, every 3 over a day, every 6 over 48 hours) or at midnight (every day
// over 7 days, every fifth day over 30); a date at midnight. Near the ends a mark would run into the edge or "now": how near is too
// near depends on the width, so the CSS drops those.
function tlMarks({from,to}){
 const w=to-from,hrs=tlHours(),step=hrs<=8?1:hrs<=24?3:hrs<=48?6:24,marks=[]
 // On the reader's own whole hours, also in a time zone half an hour off UTC.
 const r=((new Date(from*1000).getTimezoneOffset()*60)%3600+3600)%3600
 for(let t=Math.ceil((from-r)/3600)*3600+r;t<to;t+=3600){
  const d=new Date(t*1000),hr=d.getHours()
  if(step<24?hr%step:hr||hrs>168&&Math.round(t/86400)%5)continue
  const f=(t-from)/w,gap=(to-t)/w
  if(f<.031||gap<.05)continue
  // A mark this close to the window's start would stick out of the row's left edge on a narrow row (it is centred on its hour):
  // it is left out there (s7, as e4-e8 are near the end).
  const near=[gap<.0833?'e4':gap<.125?'e6':gap<.1667?'e8':'',f<.07?'s7':''].filter(Boolean).join(' ')
  marks.push(`<span${near?` class="${near}"`:''} style="left:${(f*100).toFixed(2)}%">${hr?String(hr).padStart(2,'0')+':00':String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}</span>`)
 }
 return marks.join('')
}
function activityStrip(){
 const order=shownCards(),place=new Map(order.map(({h,c},i)=>[data.hosts.indexOf(h)+':'+c.id,i]))
 const list=tlList().filter(({h,c})=>pickCard(h,c)).map((x,i)=>({x,i,o:place.get(data.hosts.indexOf(x.h)+':'+x.c.id)??1e9+i})).sort((a,b)=>a.o-b.o).map(r=>r.x)
 if(!list.length)return ''
 const slim=viewOf(visible().reduce((a,h)=>a+h.cards.length,0))!=='tiles'
 const win=tlWindow(list),first=Math.min(...list.map(x=>x.card.first)),short=first>win.from+3600
 let idle=false
 const rows=list.map(({h,c,card})=>{
  const i=data.hosts.indexOf(h),last=card.seg.at(-1),now=last&&last[1]>=card.end-600?last:null,len=now?Math.round((now[1]-now[0])/60):0
  const m=tlTotals(card,win),ch=changes(card,win).slice(0,5),past=tlPast(),n=past?m.blips:m.day
  if(m.s)idle=true
  return `<div class="tl-row"><div class="tl-name"><b>${hostName(h)} · GPU ${num(c.index)}</b><small>${e(brand(c,c.name||hostName(h)))||'&nbsp;'}</small>
   ${now?now[2]==='o'&&len<=3?`<span class="tl-now">${T('Brief unlock (checking)','短暂解锁（检查中）')}</span>`:`<span class="tl-now ${now[2]}">${tlName()[now[2]]} · ${minutes(len)}</span>`:''}</div>
   <div class="tl-track"><div class="tl-bar" role="button" tabindex="0" style="${tlPaint(card,win)}" data-tl="${i} ${e(card.id)}" data-act="tl${i} ${e(card.id)}" data-name="${spanName()}" data-hint="${e(tlSum(card,win)+T(' Point along it for each stretch; click for all of it.',' 移动鼠标看每一段，点击查看全部。'))}" aria-label="${e(spanName()+': '+tlSum(card,win))}"></div>
   <ul class="tl-list">${[0,1,2,3,4].map(k=>{const x=ch[k];return x?`<li><i class="dot ${x.tone}"></i><time>${x.when}</time> ${x.text}<small${x.more?'':' hidden'}>${x.more||''}</small></li>`:'<li hidden><i class="dot"></i><time></time> <small hidden></small></li>'}).join('')}
   <li class="quiet"${n?'':' hidden'}><i class="dot gray"></i><span>${!n?'':past?T(`Brief unlocks in these days: ${n} (the lock service re-checking; locked again within minutes)`,`这几天短暂解锁 ${n} 次（锁频服务复查，几分钟内锁回）`):T(`Brief unlocks in the last 24 h: ${n} (the lock service re-checking; locked again within minutes)`,`最近 24 小时短暂解锁 ${n} 次（锁频服务复查，几分钟内锁回）`)}</span></li>
   <li class="quiet"${!ch.length&&!n?'':' hidden'}>${T('No change in this time','这段时间内没有变化')}</li></ul></div></div>`
 }).join('')
 return `<section class="panel full tl${slim?' slim':''}"><div class="spread"><h2>${T('GPU activity','显卡活动')} <small>${spanName()}</small>${hint(T('GPU activity','显卡活动'),T('Each bar is one card over the chosen time, from its own once-a-minute readings: violet while rented, mint while its memory clock is locked for Pearl mining, orange while unlocked without a renter. Small marks are brief unlocks while the guard checks the card (counted, not drawn, over 7 and 30 days). The hosts send their last 48 hours; the service keeps each finished day for 30 days, so 7 and 30 days fill in from the day it began keeping them.','每条是一张卡在所选时间内的状态，来自主机每分钟的读数：紫色＝出租中，绿色＝显存锁频在挖 Pearl，橙色＝解锁了但没有出租。小竖线是锁频服务检查时的短暂解锁（7 天和 30 天只计次数，不画出）。主机上报最近 48 小时；服务把每个结束的日子保存 30 天，所以 7 天和 30 天从开始保存的那天起逐渐填满。')+' '+T('Gray is standby: no renter and no job running.','灰色＝待机：没有租客，也没有任务在跑。'))}</h2>
 <div class="row"><div class="key">${['r','l','o'].map(k=>`<span><i class="tl-${k}"></i>${tlName()[k]}</span>`).join('')}<span${idle?'':' hidden'}><i class="tl-s"></i>${tlName().s}</span><span${tlHours()<=48?'':' hidden'}><i class="tl-tick"></i>${T('Brief unlock','短暂解锁')}</span></div>
 </div></div>
 <p class="tl-note"${short?'':' hidden'}>${short?T('Kept since ','记录从 ')+clockText(first)+T(': earlier days are not kept yet.',' 开始保存，更早的还没有。'):''}</p>
 <div class="tl-axis"><div></div><div class="tl-marks">${tlMarks(win)}<span class="end">${tlEnd(win)}</span></div></div>${rows}</section>`
}
// The GPU monitor's first panel: one tile per card with what it does, whether its idle clock lock holds, its clocks, draw and
// temperature, what it earns an hour now (the lease rate, or its Pearl idle pay) and that less its electricity, and its day so far on the viewer's clock.
const viewOf=n=>gview||(n>8?'compact':'tiles')
const sortName=k=>({'':T('As reported','默认顺序'),earn:T('Earnings per hour','每小时收入'),net:T('After fee and power','扣费后'),today:T('Today','今天收入'),temp:T('Temperature','温度'),watts:T('Power draw','功耗'),name:T('Name','名称')})[k]
// A header pressed again turns its order round; a new one starts highest first (a name: A to Z).
function setSort(k){
 if(k==='none')k=''
 gsort=gsort.k===k&&k?{k,d:-gsort.d}:{k,d:k==='name'?1:-1}
 try{localStorage.setItem('stelux-gsort',gsort.k?gsort.k+':'+gsort.d:'')}catch{}
}
// What one card does and earns now: the tile, the small tile and the list row all read it from here.
function cardNow(h,c){
 const m=c.mode in tones?c.mode:'unknown',cost=cardCost(h,c),own=m==='pearl'&&ownJob(h),idle=m==='pearl'&&!own?idleRate(h,c):null
 // A card mining for the owner's own pool is counted at the pool's estimate: no Lium fee comes off it.
 const pool=own?poolRate(h):null,earn=m==='rented'?c.lease?.rate:own?pool:idle?idle.pay:null
 const net=N(earn)&&N(cost)?(own?earn:afterFee(m==='rented'?earn*SHARE:earn))-cost:null
 // A card with no settled idle hour of its own is counted at its host's average, as the hour now and the 1-day chart count it.
 const what=m==='rented'?T('Rent','租金'):own?T('Own pool estimate','矿池预估'):m==='pearl'?T('Idle pay','空闲补助')+avgName(idle):T('Earnings','收益')
 const value=N(earn)?`${idle?.approx||own?'≈ ':''}${price(earn)}<small>${T(' / h',' / 小时')}</small>`:own?`<span class="gray">${T('Waiting for pool','等待矿池数据')}</span>`:m==='pearl'?unsaid(h)?'—':`<span class="gray">${T('Settling','待结算')}</span>`:m==='rented'?'—':`<span class="gray">${T('None while idle','待机无收入')}</span>`
 const w=cardWatch(h,c),alarm=w.tags.some(t=>t!=='temperature'),word=!w.stale&&w.short?`<small class="${alarm||w.tone==='orange'?'orange':'gray'}" title="${e(watchHint(w))}">${w.short}</small>`:''
 const lock=m==='pearl'&&c.locked===true?`<small class="green">${lockButton(h,c,`${I('shield',12)} ${T('Locked','已锁频')}`)}</small>`:word||(m==='rented'?`<small class="gray">${T('Free for the renter','出租不锁')}</small>`:'')
 return {m,tone:powerOff(h)&&m!=='rented'?'gray':tones[m]||'orange',cost,own,idle,earn,net,what,value,lock,w,alarm,word}
}
const netText=(x,short)=>N(x.net)?`<small${x.net<0?' class="orange"':''}>${short?'':x.own?T('after power ','扣电费后 '):T('after fee and power ','扣费后 ')}${x.net<0?'−':''}${price(Math.abs(x.net))}</small>`:N(x.cost)&&!short?`<small>${T('power ','电费 ')}${price(x.cost)}${T(' / h',' / 小时')}</small>`:''
// The cards the GPU monitor shows, in the order chosen; a card with no figure for the order goes last either way.
function shownCards(){
 const list=visible().flatMap(h=>h.cards.map(c=>({h,c}))).filter(({h,c})=>pickCard(h,c))
 if(!gsort.k)return list
 const today=gsort.k==='today'?series(1)[0]?.lines||[]:null
 const key=({h,c})=>{const x=gsort.k==='earn'||gsort.k==='net'?cardNow(h,c):null
  return gsort.k==='earn'?x.earn:gsort.k==='net'?x.net:today?today.find(l=>l.h===h&&l.id===c.id)?.c.income:gsort.k==='temp'?c.temp:gsort.k==='watts'?c.watts:null}
 if(gsort.k==='name')return list.map((x,i)=>({x,i,n:hostText(x.h)})).sort((a,b)=>a.n.localeCompare(b.n,lng,{numeric:true})*gsort.d||a.x.c.index-b.x.c.index||a.i-b.i).map(r=>r.x)
 return list.map((x,i)=>({x,i,v:key(x)})).sort((a,b)=>(N(a.v)?N(b.v)?(a.v-b.v)*gsort.d:-1:N(b.v)?1:0)||a.i-b.i).map(r=>r.x)
}
// A reading as a thin bar under its figure: how far the figure is on its way to full (the rated power; 30 to 90 °C). The figure says
// it, the bar shows it; a card whose rated power is not known here has none.
const gauge=(v,hot)=>N(v)?`<i class="gauge${hot?' hot':''}" aria-hidden="true"><i style="width:${Math.round(Math.max(.04,Math.min(1,v))*100)}%"></i></i>`:''
// Each card opens its own sheet (openGpu): the whole card is the control, for a pointer and for the keyboard. What stands on
// it and has a press of its own (a hint, the lock's mark) keeps that press.
const gpuKey=(h,c)=>data.hosts.indexOf(h)+'.'+e(String(c.index??c.id))
const gpuAct=(h,c)=>` data-act="ginfo${gpuKey(h,c)}" role="button" tabindex="0" aria-label="${e(hostText(h)+' · GPU '+num(c.index)+T(' · details',' · 查看详情'))}"`
function gpuTile({h,c}){
 const x=cardNow(h,c),full=specOf(c.name||h.model)?.w
 return `<div class="gputile ${x.tone}" data-watch="${x.w.stale?'stale':x.w.k}" data-g="${data.hosts.indexOf(h)}.${e(String(c.index??c.id))}"${gpuAct(h,c)}><div class="spread"><div><b>${hostName(h)} · GPU ${num(c.index)}</b><small>${e(brand(c,c.name||hostName(h)))||'&nbsp;'}</small></div>${badge(modeName(h,c),x.tone)}</div>
  <div class="earn"><span>${x.what}${x.own?tipFor('ownjob'):x.m==='pearl'?tipFor('pearlcard'):''}</span><strong>${x.value}</strong>${netText(x)}${leaseEndView(h,c)}<span class="pic">${chip(h,c)}</span></div>
  <div class="stats"><div><span>${T('Memory / core','显存 / 核心')}</span><b><i${x.alarm&&c.locked===false?' class="orange"':''}>${N(c.mem)?num(c.mem):'—'}</i> / ${unit(c.core,'MHz')}</b>${x.lock}</div>
  <div><span>${T('Power','功耗')}</span><b>${unit(c.watts,'W')}</b>${full?gauge(N(c.watts)?c.watts/full:null):''}</div><div><span>${T('Temp','温度')}</span><b${hot(c)?' class="orange"':''}>${num(c.temp,0,'°C')}</b>${gauge(N(c.temp)?(c.temp-30)/60:null,hot(c))}</div></div>
  ${todayCard(h,c)||'<small class="today" aria-hidden="true"></small>'}</div>`
}
// A small tile: its name, what it does, its hour now and after costs, and its temperature, draw and lock in one line.
function gpuMini({h,c}){
 const x=cardNow(h,c),lk=x.m==='pearl'&&c.locked===true?`<span class="green">${lockButton(h,c,I('shield',12))}</span>`:x.word?`<span class="${x.alarm||x.w.tone==='orange'?'orange':'gray'}" title="${e(watchHint(x.w))}">${x.w.short}</span>`:''
 return `<div class="gmini ${x.tone}" data-watch="${x.w.stale?'stale':x.w.k}" data-g="${data.hosts.indexOf(h)}.${e(String(c.index??c.id))}"${gpuAct(h,c)} title="${e(brand(c,c.name||hostText(h))||'')}"><b>${hostName(h)} · GPU ${num(c.index)}</b><span class="gm-mode">${point(x.tone)}${modeName(h,c)}</span>${leaseEndView(h,c)}
  <div class="gm-earn"><strong>${x.value}</strong>${N(x.net)?`<small${x.net<0?' class="orange"':''}>${T('net ','净 ')}${x.net<0?'−':''}${price(Math.abs(x.net))}</small>`:''}</div>
  <div class="gm-stats"><span${hot(c)?' class="orange"':''}>${num(c.temp,0,'°C')}</span><span>${unit(c.watts,'W')}</span>${lk}</div></div>`
}
// The list: one row a card, the columns its headers sort by.
function gpuTable(list){
 const th=(k,label,first)=>{const on=gsort.k===k,dir=on?gsort.d>0?'ascending':'descending':''
  return `<th${first?' class="gname"':''}${on?` aria-sort="${dir}"`:''}><button type="button" class="gsort${on?' on':''}" data-act="gs${k}" title="${e(T('Sort by ','按此排序：')+sortName(k))}">${label}${on?`<i aria-hidden="true">${gsort.d>0?'↑':'↓'}</i>`:''}</button></th>`}
 const rows=list.map(({h,c})=>{
  const x=cardNow(h,c),l=series(1)[0]?.lines.find(l=>l.h===h&&l.id===c.id),est=l&&(l.c.soft||l.how.norate)
  return `<tr data-watch="${x.w.stale?'stale':x.w.k}" data-g="${data.hosts.indexOf(h)}.${e(String(c.index??c.id))}"><td class="gname"><button type="button" class="gpuopen" data-act="ginfo${gpuKey(h,c)}" aria-label="${e(hostText(h)+' · GPU '+num(c.index)+T(' · details',' · 查看详情'))}"><b class="${x.tone}">${hostName(h)} · GPU ${num(c.index)}</b></button><small>${e(brand(c,c.name||hostText(h)))}</small></td>
  <td class="gmode">${point(x.tone)}${modeName(h,c)}${leaseEndView(h,c)}</td><td class="gearn">${x.value}</td><td>${N(x.net)?`<span${x.net<0?' class="orange"':''}>${x.net<0?'−':''}${price(Math.abs(x.net))}</span>`:'—'}</td>
  <td><span${x.alarm&&c.locked===false?' class="orange"':''}>${N(c.mem)?num(c.mem):'—'}</span> / ${unit(c.core,'MHz')}${x.m==='pearl'&&c.locked===true?` <span class="green">${lockButton(h,c,I('shield',12))}</span>`:x.word?` <small class="gwatch ${x.alarm||x.w.tone==='orange'?'orange':'gray'}" title="${e(watchHint(x.w))}">${x.w.short}</small>`:''}</td>
  <td>${unit(c.watts,'W')}</td><td${hot(c)?' class="orange"':''}>${num(c.temp,0,'°C')}</td><td>${l?`${est?'≈ ':''}${usd(l.c.income/100)}`:'—'}</td></tr>`
 }).join('')
 return `<div class="scroll glistwrap"><table class="glist"><thead><tr>${th('name',T('GPU','显卡'),1)}<th class="gmode">${T('Status','状态')}</th>${th('earn',T('Per hour','每小时'))}${th('net',T('After fee & power','扣费后'))}<th>${T('Memory / core','显存 / 核心')}</th>${th('watts',T('Power','功耗'))}${th('temp',T('Temp','温度'))}${th('today',T('Today','今天收入'))}</tr></thead><tbody>${rows}</tbody></table></div>`
}
function viewToggle(v){
 const names={tiles:T('Large cards','大卡片'),compact:T('Small cards','小卡片'),list:T('List','列表')},ic={tiles:'vtiles',compact:'vgrid',list:'vlist'}
 return `<div class="toggle gview" role="group" aria-label="${T('View','视图')}">${GVIEWS.map(k=>button('gv'+k,names[k],I(ic[k],16),v===k?'on':'',pressed(v===k)+` title="${e(names[k])}"`)).join('')}</div>`
}
// The GPU monitor's first panel: every card with what it does, whether its idle clock lock holds, its clocks, draw and
// temperature, what it earns an hour now (the lease rate, or its Pearl idle pay) and that less its electricity, and its day so
// far on the viewer's clock, in the view chosen.
function liveCards(){
 const every=visible().flatMap(h=>h.cards.map(c=>({h,c}))),list=shownCards()
 if(!every.length)return ''
 const v=viewOf(every.length),at=Math.max(...visible().map(h=>N(h.at)?h.at:0))
 const head=n=>`<div class="spread"><h2>${T('Every GPU now','每张显卡现在')} <small>${n<every.length?num(n)+' / '+num(every.length):num(n)}</small></h2><div class="row">${at?`<small class="gat">${T('reported ','上报于 ')}${stamp(at)}</small>`:''}<div class="gfs">${gfButtons(every)}</div>${viewToggle(v)}</div></div>`
 if(!list.length)return `<section class="panel full livecards">${head(0)}<p class="hidden-note">${T('No GPU matches the filter','没有符合筛选的显卡')} · ${button('pickall',T('Show all GPUs','显示全部显卡'),T('Show all','显示全部'),'link')}</p></section>`
 const body=v==='list'?gpuTable(list):v==='compact'?`<div class="gminis">${list.map(gpuMini).join('')}</div>`:`<div class="tiles" style="--n:${Math.min(every.length,4)}">${list.map(gpuTile).join('')}</div>`
 return `<section class="panel full livecards v-${v}">${head(list.length)}${body}</section>`
}
const avgName=n=>n?.how==='host'?T(' · host average',' · 主机平均'):n?.how==='model'?T(' · model average',' · 同型号平均'):''
const pearlText=n=>n?`${n.approx?'≈ ':''}${price(n.pay)} <small>${T('/ h','/ 小时')}${avgName(n)}</small>`+(N(n.net)?`<small class="after${n.net<0?' orange':''}">${T('after fee and power ','扣费后 ')}${n.net<0?'−':''}${price(Math.abs(n.net))}</small>`:''):`<span class="muted">${T('Settling','待结算')}</span>`
function pearlLine(h){
 if(allOut(h))return ''
 const n=pearlNow(h),unit=` <small>${T('/ GPU·h','/ 卡·小时')}</small>`
 const body=!n?unsaid(h)?`<b>${paidDay(h)}</b>`:`<b class="gray">${T('Settling','待结算')}</b>`:`<b>${n.approx?'≈ ':''}${price(n.pay)}${unit}</b>`
 // Its details drop down on a click, as the own pool's do (owner, 2026-12-20: the same effect for both).
 return `<button type="button" class="pearl poolfoot hfi" data-act="pmpool" data-k="idle" aria-haspopup="dialog" aria-expanded="false"><span><i>${T('Idle pay','空闲补助')}</i>${n?.how==='model'?`<small class="hday">${T('model average','同型号平均')}</small>`:''}${CARET}</span>${body}</button>`
}
// The idle pay's details: a day of it for the GPUs mining now, what is left of the rate after Lium's fee and electricity, today's
// part, the settled days the rate comes from, and what it is.
function idlePop(h){
 const p=pearlNow(h),s=idleStats(h,new Set(h.cards.map(c=>c.id))),n=h.cards.filter(c=>c.mode==='pearl').length,unit=T('/ GPU·h','/ 卡·小时'),long=s=>num(s/3600,1)+' '+unit.replace(/^\/\s*/,'')
 const mine=(series(1)[0]?.lines||[]).filter(l=>l.h===h&&!noIdle(l)),today=centOf(sum(mine,l=>l.m.idle))/100,time=sum(mine,l=>idleTime(l).s)
 const est=mine.some(l=>estOf.idle(l)||l.open),name=T('Idle pay','空闲补助')
 const help=!p&&unsaid(h)?T('The ledger shows what each settled day paid. An hourly rate needs each GPU\'s idle hours, which this host does not send yet.','账单里有每个结算日实际拿到的金额。每小时单价要用到每张卡的空闲时长，这台主机暂时还没有上报。'):!p?T('Settling: the rate shows once Lium has settled this host\'s first idle day.','待结算：Lium 结算完这台主机的第一个空闲日后，这里会显示单价。'):
  p.how==='model'?T('This host has no settled idle day yet, so the average of your other hosts of this model is used.','这台主机还没有已结算的空闲日，先按你同型号主机的平均值估算。'):
  T('With no renter, Lium runs its default job (Pearl) and pays for the idle hours. The rate is what this host received on its latest settled days.','没有租客时，Lium 跑默认任务（Pearl），并按空闲小时付补助。单价按这台主机最近结算日实际拿到的补助计算。')
 return `<div class="ipop"><div class="iptop"><strong>${name}</strong><small>${payName(h)} ${stamp(h.at)}</small></div>
 <div class="ipstat"><div><small>${T('Estimated per day','预估日收益')}</small><strong class="mint">${p&&n?'≈ '+usd(p.pay*24*n):'—'}</strong><small>${n?gpuCount(n)+' × '+lasts(86400):T('Not mining now','暂未挖矿')}</small></div>
 <div><small>${T('After fee and power','扣费和电费后')}</small><strong${p&&N(p.net)&&p.net<0?' class="orange"':''}>${p&&N(p.net)?'≈ '+(p.net<0?'−':'')+price(Math.abs(p.net)):'—'}</strong><small>${unit}</small></div></div>
 <div class="ipline"><span>${T('Today','今天')}</span><b>${mine.length&&(p||!unsaid(h))?`${p?(est?'≈ ':'')+usd(today):T('Settling','待结算')} · ${long(time)}`:'—'}</b></div>
 <div class="ipline"><span>${T('Latest settled days','最近结算日')}</span><b>${s?`${usd(s.got)} · ${s.guess?'≈ ':''}${long(s.hours*3600)}`:unsaid(h)?paidDay(h):'—'}</b></div>
 <small>${help}</small>
 <div class="ipline"><a href="${LIUM_JOBS}" target="_blank" rel="noopener noreferrer">${T('Lium\'s guide','Lium 的说明')} ↗</a>${button('earn',T('View ledger','查看明细'),T('View ledger','查看明细')+I('next',14),'link')}</div></div>`
}
// A machine added from the Lium account, on which the dashboard's programs are not installed: what Lium says of it, and only that.
// Every host the answer has, two at least (the power settings name one value for each).
const hostSlots=()=>Array.from({length:Math.max(2,data?.hosts?.length||0)},(_,i)=>i)
function liumCard(n){
 const tier=n.tier&&Object.hasOwn(TIER_WORDS,n.tier)?n.tier:'none',why=nodeWhy(n)
 // there: where this page itself adds and removes machines (the private site, and the sample). On the invite beta that is
 // the Manage page, which the link opens; nothing is played out as a sample there.
 const there=cloud||sample,rents=liumRents().filter(x=>x.n===n)
 return `<section class="panel host liumonly"><div class="host-title row">${chip({model:n.model,online:n.online,cards:[]})}<div><h2>${e(nodeName(n))} <span class="tierchip ${tier} m-ok">${n.tier?tierText(n.tier):T('Mode unknown','模式未知')}</span></h2>
 <span>${n.label?e(n.label)+' · ':''}${T('From your Lium account','来自你的 Lium 账户')}${N(data.account?.at)?' · <span class="nb">'+T('read ','读于 ')+stamp(data.account.at)+'</span>':''}</span></div>${badge(nodeState(n),nodeTone(n))}</div>
 <p class="liumnote">${T('The dashboard\'s programs are not on this machine yet, so only what Lium lists is shown. With them it gets power, electricity, GPU readings, auto pricing and the clock lock like your other hosts.','这台机器还没装看板程序，所以只显示 Lium 上的信息。装上后会和其他主机一样显示功耗、电费、显卡读数，并可开启自动调价和锁频。')}${why?`<br><small>${why}</small>`:''}</p>
 <div class="host-foot"><div><span>${T('Asking price','当前挂牌')}</span><b>${N(n.price)?price(n.price):'—'} <small>${T('/ GPU·h','/ 卡·小时')}</small></b></div>
 <div><span>${T('GPUs rented','出租显卡')}</span><b>${N(n.rented)&&N(n.n)?n.rented+' / '+n.n:'—'}</b></div>
 <div><span>${T('Idle pay','空闲补助')}</span><b>${n.paid==='paid'?T('Paid','已发放'):n.paid==='pending_first_check'?T('Waiting for first check','等待首次检查'):n.paid?paidName(n.paid):'—'}</b></div>
 <div><span>${T('On Lium since','加入 Lium')}</span><b>${N(n.created)?stamp(n.created,true):'—'}</b></div>
 ${there?button('undon '+n.h,T('Take this machine off the dashboard','把这台机器从看板移除'),T('Remove','移除'),'link inspect'):''}</div>
 ${rents.length?`<div class="liumrents">${rents.map(({l,h,c})=>`<div class="lrow"><b>${typeof l.id==='string'&&l.id?'GPU '+e(l.id):T('Rented','出租中')}</b>${leaseEndView(h,c,'line')}</div>`).join('')}</div>`:''}
 <div class="liumnext">${there?button('setup '+n.h,T('Install monitoring on this machine: one command to paste','在这台机器上安装监控：粘贴一行命令'),I('download',16)+T('Install monitoring','安装监控'),'inspect primary'):'<a class="inspect primary" href="https://gpu.stelux.ai/?lang='+lang()+'">'+I('download',16)+T('Install monitoring','安装监控')+'</a>'}<small>${T('One command on the machine, about a minute. Nothing of Lium, Docker or the GPUs is changed.','在机器上运行一行命令，约 1 分钟。不会改动 Lium、Docker 或显卡。')}</small></div></section>`
}
// The machine itself on its card: memory in use, the node disk's free space and what the network carries now, as the host's own
// program reads them. A host whose program does not read them yet shows nothing of its own: where another host on the page has
// the three tiles, it has them empty ("—", with why), so that its GPU tiles start at the same height as its neighbour's; where
// no host has them, there is no such line at all. Nothing is guessed.
const sysOf=h=>{const s=h?.sys;return s&&[s.mem_total,s.disk_total,s.up,s.down].some(N)?s:null}
const gbn=v=>v>=100||Number.isInteger(v)?num(Math.round(v)):num(v,1),gb=v=>N(v)?gbn(v)+' GB':'—'
// Below 1 Mbit/s the figure is given in kbit/s, so a quiet line still reads as a figure; under 5 kbit/s it says only that
// (a host program of 2026-12 rounds to 0.01 Mbit/s, so its 0 means "under 5 kbit/s", not "nothing").
const mbps=v=>!N(v)?'—':v>=100?num(Math.round(v))+' Mbps':v>=10?num(v,1)+' Mbps':v>=.9995?num(v,2)+' Mbps':v>=.005?num(Math.round(v*1000))+' kbps':'< 5 kbps'
function hostSys(h){
 const s=sysOf(h)
 // One line under the two settings (owner, 2026-12-22: the two-tile card's look, with RAM, disk and network 「在合理的位置」; design A).
 const cell=(icon,name,value,tip,cls='')=>`<span class="hsys-cell${cls}" title="${e(tip)}">${I(icon,13)}${name?`<span>${name}</span>`:''}${value}</span>`
 if(!s){
  if(!data.hosts.some(sysOf))return ''
  const why=T('This host\'s program does not report this yet. It shows once the host program is updated.','这台主机的程序还没有上报这项数据，更新主机程序后显示。')
  return `<div class="hsys none" data-sys="none">${cell('ram','RAM','<b>—</b>',why)}${cell('disk',T('Disk free','磁盘可用'),'<b>—</b>',why)}${cell('updown','','<i class="up">↑</i> <b>—</b> <i class="down">↓</i> <b>—</b>',why,' netnow')}</div>`
 }
 const full=N(s.mem_used)&&N(s.mem_total)&&s.mem_total>0?s.mem_used/s.mem_total:null,left=N(s.disk_free)&&N(s.disk_total)&&s.disk_total>0?s.disk_free/s.disk_total:null
 const of=(a,all,warn)=>N(a)&&N(all)?`<b${warn?' class="orange"':''}>${gbn(a)}</b> / ${gb(all)}`:`<b>${gb(N(a)?a:all)}</b>`
 return `<div class="hsys" data-sys>${cell('ram','RAM',of(s.mem_used,s.mem_total,full!==null&&full>.9),T('Memory in use on this machine, of its total','这台机器已用的内存，以及总内存'))}
 ${cell('disk',T('Disk free','磁盘可用'),N(s.disk_free)?of(s.disk_free,s.disk_total,left!==null&&left<.1):'<b>—</b>',T('Free space on the disk the rentals use, and its size','出租任务所用磁盘的可用空间，以及磁盘大小'))}
 ${cell('updown','',`<i class="up">↑</i> <b>${mbps(s.up)}</b> <i class="down">↓</i> <b>${mbps(s.down)}</b>`,T('What the network carries at the moment: upload and download. This is the traffic now, not a speed test of the line.','网络此刻的实际流量：上传和下载。这是当前流量，不是线路测速。'),' netnow')}</div>`
}
function hostCard(h){
 const idx=data.hosts.indexOf(h),todo=problems(h).length
 return `<section class="panel host" data-host="${idx}">${hostTitle(h,true)}
 ${autoStrip(h)}
 ${hostSys(h)}
 ${hostRows(h,idx)}
 <div class="hbase">
 ${hostPower(idx,h)}
 <div class="host-foot">
 ${pearlLine(h)}
 ${poolFoot(h)}
 ${unsaid(h)||allOut(h)&&restPay(h.paid)?'':`${h.paid==='paid'?'':`<div class="pay"><span>${T('Idle pay','空闲补助')}${tipFor('eligible')}</span><b${payTone(h)==='gray'?'':` class="${payTone(h)}"`}>${payName(h)||'—'}</b></div>`}`}
 ${button('manage'+idx,T('Manage this host','管理这台主机')+(todo?T(' · '+todo+' to look at',' · '+todo+' 项需要处理'):'')+mendSay(h),I('wrench',15)+`<span class="mname">${T('Manage','管理')}</span>`+(todo?`<i class="count" data-c="${todo}"></i>`:'')+mendMark(h),'inspect')}</div></div></section>`
}
// The host's own pool in the footer, beside the asking price (owner, 2026-12-20: 「和 空闲补助的显示方向类似，点击后下拉弹出」):
// what it pays a card an hour by the pool's estimate. A click drops its details down in the page's menu (openPm()), so the card
// keeps its size. The details are the pool box the card holds unseen; its title names the pool here too (hostParts()).
function poolFoot(h){
 if(!ownJob(h)&&!h.pool)return ''
 const r=poolRate(h)
 return `<button type="button" class="poolfoot hfi" data-act="pmpool" aria-haspopup="dialog" aria-expanded="false"><span><i>${ownName()}</i>${CARET}</span><b${N(r)?'':' class="gray"'}>${N(r)?`≈ ${price(r)} <small>${T('/ GPU·h','/ 卡·小时')}</small>`:allOut(h)?T('Rented','出租中'):'—'}</b></button>`
}
function poolPop(b){
 const box=b.closest('.host'),h=data.hosts[+box?.dataset.host],frame=(name,body)=>`<div class="poolpop" role="dialog" tabindex="-1" aria-label="${e(name)}">${body}</div>`
 if(b.dataset.k==='idle')return frame(T('Idle pay','空闲补助'),h?idlePop(h):'')
 const s=box?.querySelector('.kp')
 return frame(s?.querySelector('.kp-top strong')?.textContent||ownName(),s?s.outerHTML:'')
}
// A host's GPUs on its card (owner, 2026-12-22, design 2): a tile a GPU, two side by side, each the same size whatever the card
// does, so every host card is as tall as a two-GPU one. More than two are paged sideways: arrows, or a swipe; the strip itself
// scrolls, so nothing is redrawn. The place a strip was left at is kept by the host's name while the page is open.
const hostOpen=new Set(),hostAt=new Map()
function hostRows(h,idx){
 const n=h.cards.length
 if(!n)return `<p>${T('No telemetry','暂时没有显卡数据')}</p>`
 const nav=(d,name)=>`<button type="button" class="hnav" data-hnav="${d}" aria-label="${name}" title="${name}">${d<0?'‹':'›'}</button>`
 const pager=n>2?`<span class="hpage"><span><b data-hp>1–2</b> / ${num(n)}</span><span class="hdots" aria-hidden="true"></span>${nav(-1,T('Earlier GPUs','前面的显卡'))}${nav(1,T('More GPUs','后面的显卡'))}</span>`:`<span>${gpuCount(n)}</span>`
 return `<div class="hsec"><span>${T('GPUs','显卡')}</span>${pager}</div><div class="hrows${n>2?' many':''}"${n>2?` tabindex="0" role="group" aria-label="${e(hostText(h)+' · '+gpuCount(n))}"`:''}>${h.cards.map(c=>cardTile(c,h)).join('')}</div>`
}
const evenHosts=()=>!hostOpen.size
// Where a strip of GPU tiles stands: the first tile in view and how many are in view, said in its head ("3–4 / 6"), with a dot
// a page and the arrows that have somewhere to go.
function hostPaged(r,keep=true){
 const box=r.closest('.host'),h=data?.hosts[+box?.dataset.host],tiles=[...r.children],n=tiles.length
 if(!box||!n)return
 const step=n>1?tiles[1].offsetLeft-tiles[0].offsetLeft:r.clientWidth,per=Math.max(1,Math.round((r.clientWidth+12)/(step||1))),first=Math.min(n-1,Math.max(0,Math.round(r.scrollLeft/(step||1))))
 if(keep&&h)hostAt.set(hostText(h),first)
 const last=Math.min(n,first+per),said=box.querySelector('[data-hp]'),dots=box.querySelector('.hdots'),pages=Math.ceil(n/per),on=Math.min(pages-1,Math.ceil(first/per))
 if(said){const t=per>1?`${num(first+1)}–${num(last)}`:num(first+1);if(said.textContent!==t)said.textContent=t}
 if(dots&&(dots.children.length!==pages||!dots.children[on]?.classList.contains('on')))dots.innerHTML=Array.from({length:pages},(_,k)=>`<i${k===on?' class="on"':''}></i>`).join('')
 const [a,b]=box.querySelectorAll('.hnav')
 if(a)a.disabled=first<=0
 if(b)b.disabled=r.scrollLeft>=r.scrollWidth-r.clientWidth-2
}
document.addEventListener('scroll',ev=>{if(ev.target?.classList?.contains('hrows'))hostPaged(ev.target)},true)
document.addEventListener('click',ev=>{
 const b=ev.target.closest?.('[data-hnav]'),r=b?.closest('.host')?.querySelector('.hrows')
 if(r)r.scrollBy({left:+b.dataset.hnav*(r.clientWidth+12),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})
})
// After a draw: the footer's pool button takes the pool's name from the box, and each strip of GPU tiles stands where it was left.
function hostParts(){
 for(const b of document.querySelectorAll('#app .host .poolfoot:not([data-k])')){const t=b.closest('.host').querySelector('.kp-top strong')?.textContent;if(t)b.querySelector('i').textContent=t;b.hidden=!t}
 for(const r of document.querySelectorAll('#app .host .hrows')){
  const h=data?.hosts[+r.closest('.host')?.dataset.host],at=h?hostAt.get(hostText(h)):0,t=r.children[at||0]
  if(at&&t&&Math.abs(r.scrollLeft-(t.offsetLeft-r.children[0].offsetLeft))>2)r.scrollLeft=t.offsetLeft-r.children[0].offsetLeft
  hostPaged(r,false)
 }
}
// On a host's card: what it draws at the wall now and what its electricity has cost today (the viewer's day).
function hostPower(i,h){
 const [L]=localDays(1),p=h.power_now,ds=meteredIn(i,L.from,L.to),own=(series(1)[0]?.lines||[]).filter(l=>l.h===h),ot=tot(own)
 if(!N(p?.wall_w)&&!ds.length)return ''
 // Today on the viewer's clock: each UTC day's metered cost placed in the hours it covers, as the income panel counts it.
 return `<div class="hostpower"><div class="hfi"><span>${I('bolt',13)}<i>${notes().wall[0]}</i></span><b data-n>${N(p?.wall_w)?num(p.wall_w,0,' W'):'—'}</b></div><div class="hfi"><span><i>${T('Electricity today','今天电费')}</i></span><b data-n>${N(spentIn(ds,own))?usd(spentIn(ds,own)):'—'}</b></div></div>`
}
// Lium's all-time totals are for the whole account and count only the days Lium has finished settling, so they trail the daily rows.
// The day they reach is worked out from the rows this page has: the day where the running rent and the running settled idle pay
// both meet the totals to the cent. When no day fits (a history longer than the page holds, or figures that disagree), no day is named.
function reconcile(){
 const a=data.hosts.find(h=>N(h.alltime?.rent)&&N(h.alltime?.idle))?.alltime
 if(!a)return ''
 const rows=data.hosts.flatMap(h=>h.ledger||[]),dates=[...new Set(rows.map(r=>r.date))].sort()
 let rent=0,idle=0,at=-1
 dates.forEach((d,i)=>{
  const set=rows.filter(r=>r.date===d)
  rent+=sum(set,r=>r.rent)
  idle+=sum(set,r=>r.pending?0:r.idle)
  // Of several days that fit, the last one whose rewards have settled.
  if(Math.abs(rent-a.rent)<.0101&&Math.abs(idle-a.idle)<.0101&&(at<0||set.every(r=>!r.pending)))at=i
 })
 const after=at<0?[]:rows.filter(r=>r.date>dates[at]),n=at<0?0:dates.length-1-at,rest=usd(sum(after,amount))
 const after2=n&&host===-1&&at>=0?' '+T(`${rest} from the ${n>1?n+' days':'day'} after is still settling or belongs to today.`,`之后 ${n} 天的 ${rest} 还在结算或属于今天。`):''
 return `<p class="settled">${notes().alltime[0]}${host>-1?T(' (whole account)','（整个账户）'):''}${hint(notes().alltime[0],notes().alltime[1]+after2)} <b>${usd(a.rent+a.idle)}</b>${at<0?'':` · <span class="nb">${T('settled through ','结算到 ')}${dates[at].slice(5)}</span>`}</p>`
}
// cls names a class for a column, by position: it goes on that column's heading and on each of its cells.
// ---- Table tools: sort a column, filter it by its values (with a search), as in a spreadsheet ----
// A table is known by its page and a name of its own (on a host's page, with that host), never by its column names: a choice
// holds through the once-a-minute refresh and a change of language, and two tables with the same columns on one page keep apart.
// A sort or filter is kept by column position, so a table whose columns change with what it shows has a name for each set of
// columns, after a '/' (the per-GPU table by day or by month, the ledger with or without adjustments): a choice stays with the
// columns it was made on and comes back with them, never landing on another column.
// Its number in tableKeys only grows, so a heading on the page always names the right table.
// whole: the long tables the reader asked to see in full (see table()), for this visit.
const arranged=new Map(),tableKeys=[],tableVals=new Map(),whole=new Set()
const tableKey=name=>screen+(screen==='manage'?host:'')+'|'+name
// A cell's text as the reader sees it, without the folded copies of other columns a phone adds under the name.
const plain=html=>String(html??'').replace(/<small class="more">[\s\S]*$/,'').replace(/<small class="[^"]*\b(?:when|only6|under|mark)\b[^"]*">[\s\S]*?<\/small>/g,' ').replace(/<button[^>]*class="hint"[^>]*>[\s\S]*?<\/button>/g,'')
 .replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#0?39;/g,"'").replace(/&amp;/g,'&').replace(/\s+/g,' ').trim()
// The number a cell starts with (money, hours, kWh, a share), or null. Dates and times are compared as text.
const cellNumber=v=>{if(/^\d{2,4}-\d\d/.test(v))return null;const m=v.replace(/,/g,'').match(/^≈?\s*[<>]?\s*([−-])?\s*\$?\s*(\d+(?:\.\d+)?)/);return m?(m[1]?-1:1)*+m[2]:null}
const blank=v=>!v||v==='—'
const figures=list=>{const f=list.filter(v=>!blank(v));return f.length>0&&f.filter(v=>cellNumber(v)!==null).length>=f.length/2}
const order=(a,b,numeric)=>{
 if(numeric){const x=cellNumber(a),y=cellNumber(b);if(x!==null||y!==null)return x===null?1:y===null?-1:x-y}
 return a.localeCompare(b,lng,{numeric:true})
}
const ranked=(list,v,dir,numeric)=>list.sort((a,b)=>{const x=v(a),y=v(b),ea=blank(x),eb=blank(y);return ea!==eb?(ea?1:-1):order(x,y,numeric)*dir})
// name: the table's own name on its page. first: a long table shows its lines up to this many, then one line that shows the rest
// (0: every line). A line may carry src, what it was made from, for the table's CSV file. Sorting, filtering and the file always
// take every line, shown or not.
function table(columns,rows,cls=[],name='',first=0){
 const k=i=>cls[i]?` class="${cls[i]}"`:''
 const names=columns.map(plain),key=tableKey(name)
 let id=tableKeys.indexOf(key)
 if(id<0)id=tableKeys.push(key)-1
 // Subtotal lines (a day's "all hosts") and the total stay out of sorting and filtering.
 const body=rows.filter(r=>!/\b(sumrow|total)\b/.test(r.cls||'')),totals=rows.filter(r=>/\btotal\b/.test(r.cls||''))
 // Each cell's plain text is worked out only when it is needed: for a table sorted or filtered, or when a column's sheet opens.
 let cache=null
 const values=()=>cache??=body.map(r=>r.map((c,i)=>plain(r.keys?.[i]??c)||'—'))
 let st=arranged.get(key)
 // Chosen in the other language: the sort holds, and so does a filter whose values read the same in both (a host, a day).
 // One on words the language changes would now match nothing, so it goes.
 if(st&&st.L!==lng){
  const vals=values(),keep={}
  for(const [i,set] of Object.entries(st.keep)){const col=new Set(vals.map(v=>v[i]));if([...set].every(v=>col.has(v)))keep[i]=set}
  setArranged(key,{...st,keep})
  st=arranged.get(key)
 }
 let shown=rows,kept=0,list=null
 if(st){
  const keep=Object.entries(st.keep),vals=values()
  list=body.map((r,j)=>({r,v:vals[j]}))
  if(keep.length){kept=keep.length;list=list.filter(({v})=>keep.every(([i,set])=>set.has(v[i])))}
  if(st.by>=0)ranked(list,x=>x.v[st.by],st.dir,figures(vals.map(v=>v[st.by])))
  // A line printed under its day's subtotal has no date of its own: once lines move, it shows the date it belongs to.
  shown=list.map(({r})=>r.keys?Object.assign(r.map((c,i)=>r.keys[i]!=null&&!plain(c)?`<span class="rep">${e(r.keys[i])}</span>`:c),{cls:r.cls,act:r.act,subs:r.subs}):r)
  if(!kept)shown=shown.concat(totals)
 }
 // The lines as the table holds them now, filtered and in order, for its CSV file.
 const lines=list?list.map(x=>x.r):body
 tableVals.set(key,{names,values,lines:()=>lines})
 const mark=i=>(st?.by===i?`<i class="arrow">${st.dir>0?'↑':'↓'}</i>`:'')+(st?.keep[i]?`<i class="kept">${I('funnel',11)}</i>`:'')
 // count: the table's rows as filtered, its data lines only (a day's subtotal line and the total are not rows of their own).
 // drawnLines: every line it would draw, which is what makes it long.
 const count=list?list.length:body.length,drawnLines=shown.length-(kept?0:totals.length)
 const note=st?`<div class="tstate">${kept?T(`Showing ${count} of ${body.length} rows`,`显示 ${count} / ${body.length} 行`):''}${kept&&st.by>=0?' · ':''}${st.by>=0?T('sorted by ','按 ')+e(names[st.by])+(st.dir>0?T(' ascending',' 升序'):T(' descending',' 降序')):''} ${button('tclear'+id,T('Clear sorting and filters','清除排序和筛选'),T('Clear','清除'),'link')}</div>`:''
 // A long table puts in its first lines and one line for the rest, which costs far less to lay out than every line at once.
 // Only where that leaves out a good part of it: a few lines more are simply shown.
 const cut=first>0&&!whole.has(key)&&drawnLines>first+5?first:0
 // subs: the lines opened under this one. They go where it goes, and are never sorted, filtered or counted on their own.
 const line=row=>`<tr${row.cls?` class="${row.cls}"`:''}${row.act?` data-act="${row.act}" tabindex="-1"`:''}>${row.map((c,i)=>`<td${k(i)}>${c}</td>`).join('')}</tr>${(row.subs||[]).map(line).join('')}`
 // Lines that close a table (the total, and what is still open from before the chosen days) stay in view under the cut.
 const last=r=>totals.includes(r)||/\bowed(head|row)\b/.test(r.cls||'')
 const lead=cut?shown.filter(r=>!last(r)).slice(0,cut):shown
 const rest=cut?`<tr class="tmore"><td colspan="${columns.length}">${button('tall'+id+'.'+cut,T(`Show all ${count} rows`,`显示全部 ${count} 行`),T(`Show all ${count} rows`,`显示全部 ${count} 行`),'link')}</td></tr>`+shown.filter(last).map(line).join(''):''
 return `${note}<div class="scroll"><table><thead><tr>${columns.map((c,i)=>`<th scope="col"${k(i)}${st?.by===i?` aria-sort="${st.dir>0?'ascending':'descending'}"`:''} data-act="tcol${id}.${i}" tabindex="0" title="${T('Sort and filter','排序和筛选')}">${c}${mark(i)}</th>`).join('')}</tr></thead><tbody>${lead.map(line).join('')}${rest}</tbody></table></div>`
}
// The lines a table on the page now holds, as filtered and in its order, each as what it was made from. name: without the part
// after '/', so whichever set of columns is on the page. null: that table is not on the page (no lines in the period), so the
// caller takes every line itself.
function tableLines(name){
 const at=tableKey(name),id=tableKeys.findIndex((k,j)=>(k===at||k.startsWith(at+'/'))&&document.querySelector(`[data-act="tcol${j}.0"]`)),t=tableVals.get(tableKeys[id])
 return id>=0&&t?t.lines().map(r=>r.src).filter(Boolean):null
}
// A screen too narrow for the optional columns (cls 'opt') shows them on a line under the row's name (its second cell) instead,
// each with its heading. Which of them show is up to the style sheet: 'fold' columns are the first to go.
function more(cols,lines,cls){
 const label=c=>c.replace(/<[^>]*>/g,'').trim()
 for(const row of lines)row[1]+=`<small class="more">${cols.map((c,i)=>cls[i]&&row[i]!==''?`<span${cls[i].includes('fold')?' class="unfold"':''}>${label(c)} ${row[i]}</span>`:'').join('')}</small>`
}
// The same for a table whose name is in its first cell.
function moreFirst(cols,lines,cls){
 const label=c=>c.replace(/<[^>]*>/g,'').trim()
 for(const row of lines)row[0]+=`<small class="more">${cols.map((c,i)=>cls[i]&&row[i]!==''?`<span>${label(c)} ${row[i]}</span>`:'').join('')}</small>`
}
// Writes rows to a CSV file on the reader's device. Nothing is sent anywhere.
function download(name,lines){
 const cell=v=>{const s=v===null||v===undefined?'':String(v);return /[",\r\n]/.test(s)?'"'+s.replaceAll('"','""')+'"':s}
 const a=Object.assign(document.createElement('a'),{href:URL.createObjectURL(new Blob(['\ufeff'+lines.map(r=>r.map(cell).join(',')).join('\r\n')+'\r\n'],{type:'text/csv;charset=utf-8'})),download:name})
 document.body.append(a)
 a.click()
 a.remove()
 setTimeout(()=>URL.revokeObjectURL(a.href),10000)
}
const exact=v=>N(v)?+v.toFixed(6):''
// ---- Lium's ledger: its UTC billing days (P9, P12) ----
// The tables below keep the days Lium settles by, UTC days, and say so. Each figure is the sum of the cards' lines of that day
// (each card day rounded once, half up), so a host's line, a day's band and the cards under it add up to each other to the cent.
// Helpers the notices may share (P4): whether Lium has settled a host's UTC day, the mark a billing day carries in the tables, and a
// card day's estimated idle pay.
// A host's UTC billing day is settled once nothing of it waits, rent and rewards alike (they settle apart); today's never is.
function daySettled(i,date){
 const h=data.hosts[i]
 return !!(h?.ledger||[]).some(r=>r.date===date)&&date!==day(data.time)&&!PK.some(k=>dayStates(h,date).parts[k].state==='pending')
}
// The mark of a billing day that Lium has not settled yet is pendingBadge() (with P4's overdue words, under the notices' helpers).
// The one word for a billing day, on every page (owner, 2026-12-21): the Earnings table's own line for it (payDays()), of one host (i)
// or of the chosen hosts together. So the GPU table and a card's sheet cannot call a day settled whose rent still waits.
// {k, word, why}: the state, its words when they are others than the state's name, and what a pointer reads; plain: nothing to mark (all
// booked, or known from the node ledger alone, which is said once over the table). null: not in the ledger.
function dayWord(date,i=null){
 const d=payDay(date),x=!d||d.whole?null:i===null?d.all:d.set.find(s=>s.h===data.hosts[i])
 return x?dayMark(x)||{k:x.status,word:'',why:'',plain:true}:null
}
const wordBadge=w=>`<span${w.why?` title="${e(w.why)}"`:''}>${stateBadge(w.k,w.word)}</span>`
// A card's idle pay on a UTC day by the one rule (P3, shared with P4): {pay, how, secs}. A day not settled: what the income counts
// for it (Lium's preliminary figure, else the idle time × the card's pay per idle hour on settled days, else its host's or the
// same model's: how.rate.how). A settled day: what that rule predicts for it, the day itself left out of the rate (P4 compares
// it with what Lium paid); its idle time is then counted as the rate's days are (idleHours: Lium's own figures for the day), so
// the two sides of the comparison are measured alike. null: not in the answer, or nothing settled to go by.
const settledIdle=u=>u.r?idleHours(u.r,u.h.price).h*3600:u.idleSecs
function idleEstimate(i,id,date){
 const u=book().units.find(u=>u.i===i&&u.id===id&&u.date===date)
 if(!u)return null
 if(!u.word.idle.final||u.today)return {pay:u.est.idle,how:u.how,secs:u.idleSecs}
 const rate=idleRateOf(u.h,id,date),secs=settledIdle(u)
 return rate?{pay:secs/3600*rate.pay,how:{rate},secs}:null
}
// Money in a table cell: whole cents, ≈ (and with tag, a dashed "estimate" tag) where part of it is estimated. A dash reads "none".
const none=()=>`<span class="dash" role="img" aria-label="${T('none','无')}">—</span>`
// The tag of an amount that is not final (the owner, 2026-12-18): 待结算 where Lium has not settled it, 逾期 once the day is past
// Lium's usual time (as the day's badge says), 未核实 where it is off Lium's list without a booked line, 估算 ('est') for electricity that
// was not metered in full. tag: true, 'est', or {ls, k}: the lines the amount is of and its parts, whose own state is told.
const estTag=(tag=true)=>{
 if(tag==='est')return `<span class="esttag est">${T('est.','估算')}</span>`
 if(tag?.ls){
  // An amount of several parts (rent with its rented extra) of which one is booked and another waits is partly settled, not pending.
  if(tag.k.length>1&&tag.ls.some(l=>l.units.some(u=>tag.k.some(k=>u.word[k].final&&u[k]))))return `<span class="esttag part">${stateName('partial')}</span>`
  const us=tag.ls.flatMap(l=>l.units).filter(u=>tag.k.some(k=>!u.word[k].final&&u.est[k])),is=w=>us.filter(u=>tag.k.some(k=>u.word[k].key===w&&u.est[k])),late=is('delayed')
  if(late.length)return `<span class="esttag" title="${e(lateWhy(Math.max(...late.map(u=>hoursPast(u.date)))))}">${T('Delayed','延迟')}</span>`
  if(us.length&&is('unverified').length===us.length)return `<span class="esttag" title="${e(oddNote())}">${T('Unverified','未核实')}</span>`
 }
 return `<span class="esttag">${T('Pending','待结算')}</span>`
}
// raw: the amount before rounding to the cent, so one under half a cent that is not zero still reads "< $0.01" (it counts 0 in the sums).
const money=(c,est=false,tag=false,raw)=>N(c)?`${est&&tag?estTag(tag):''}${est?'<span class="ap">≈</span>':''}${usd(c===0&&N(raw)&&raw&&Math.abs(raw)<.005?raw:c/100)}`:none()
const hrs=s=>T(num(s/3600,1)+' h',num(s/3600,1)+' 小时')
// The moment a UTC day starts, as the viewer's clock reads it.
const utcMidnight=()=>hhmm(Date.parse(day(data.time)+'T00:00:00Z')/1000)
// The earnings page's 更多 menu (owner, 2026-12-19: the CSV beside the days like the per-GPU heading's, with the choice to count
// the offline GPUs, off by default as there): a card no host reports any more (swapped out, pastCard) is left out of the head,
// the bar and the daily table unless chosen (withGone, shared with the per-GPU table). What is left out is said under the head.
// The overview keeps every card.
const onPage=l=>screen!=='earn'||withGone||!pastCard(l.i,l.id)
const keptDays=days=>withGone?days:days.map(d=>({...d,lines:d.lines.filter(onPage)}))
// ---- Earnings & payouts (owner, 2026-12-20) ----
// Lium keeps two ledgers of the same money: one per node, one for the account. A day's reward counts as settled only when the
// account's list of open days says so (recon.js holds the rules, the service keeps the days); the node's own flag alone never
// settles it. What was earned, what Lium booked, what it sent and what arrived are four different things here, and the last two
// are only ever shown from a payment on record. All amounts of this part are whole micro-dollars until they are printed.
let cash=null,cashAt=0,cashBusy=false,cashFail=false,cashTurn=0,cashSending=false,payDraft=null
// A view without the payment service (the beta, a viewer on this computer) shows what the ledgers say and nothing about payments.
const payless=privateView&&!cloud,DAYPICKS=['all','settled','pending','delayed','discrepancy']
const LIUM_LEDGER='https://provider.lium.io/provider-earnings'
const cashNow=()=>cash??=privateView||!data?null:demoCash()
const um=v=>N(v)?usd(v===0?0:Math.abs(v)<5000?v/1e6:centOf(v)/100):'—'
// What is left of a whole beside a part of it shown next to it: the whole's cents less the part's, so the two add up as shown.
const umPend=(total,booked,open,pending)=>{const c=restCents(total,booked,open,pending);return N(pending)?usd(c===0&&pending>0?pending/1e6:c/100):'—'}
const umRest=(whole,part)=>{const c=centOf(whole)-centOf(part);return usd(c===0&&whole-part>0?(whole-part)/1e6:c/100)}
// A UTC date in the reader's language: Dec 16, 12月16日.
const dword=d=>{try{return new Intl.DateTimeFormat((zh?'zh-CN':lng)+'-u-nu-latn',{month:'short',day:'numeric',timeZone:'UTC'}).format(new Date(d+'T00:00:00Z'))}catch{return R.enDay(d)}}
const dspan=ds=>ds.length<4?ds.map(dword).join(cjk()?'、':', '):dword(ds[0])+' – '+dword(ds.at(-1))
const longTime=secs=>{const h=Math.floor(secs/3600),m=Math.round(secs%3600/60);return h?T(h+' h'+(m?' '+m+' min':''),h+' 小时'+(m?' '+m+' 分':'')):T(m+' min',m+' 分钟')}
// Asks for the account's ledger, payments and findings: with the first readings, then about every four minutes (Lium's ledger moves
// slowly), and at once after a change. A failed ask keeps what is on screen, with the time it was read.
async function askCash(force=false){
 if(!cloud||signedOut||cashBusy||!data||!force&&Date.now()-cashAt<240000)return
 cashBusy=true
 // An answer that was on its way while the owner changed something is older than that change: it is let go.
 const turn=cashTurn
 try{
  const r=await fetch('/api/money',{cache:'no-store',credentials:'same-origin',redirect:'error',signal:within(12000)})
  if(r.status===401){data=null;location.replace(signin());return}
  if(!r.ok)throw Error()
  const v=await r.json()
  if(turn===cashTurn){takeCash(v);cashAt=Date.now()}
  cashFail=false
 }catch{cashFail=true;cashAt=Date.now()-180000}
 finally{cashBusy=false}
 if(data&&!signedOut){if(inMotion())afterMotion();else render()}
}
function takeCash(v){
 if(!thing(v)||v.ready===true&&!(Array.isArray(v.accounts)&&Array.isArray(v.payouts)&&Array.isArray(v.allocations)&&thing(v.prefs)))throw Error()
 cash=v
 takeFee(v)
 // What is final and what still waits came with this answer: every sum is worked out again.
 if(data)books.delete(data)
 heed()
}
// The payout fee every net on the page takes off: from the owner's records or settings, else what Lium publishes for the method.
function takeFee(v){
 const rate=v.ready?R.feeRate(v.payouts,v.prefs.method,v.prefs.fees?.[v.prefs.method]).rate:.05
 feeKnown=rate!==null
 if(FEE!==(rate??0)){FEE=rate??0;books.delete(data)}
}
// One change by the owner. The service checks who may do what; the demo keeps it for the visit. Answers with what came back, or null.
async function cashSend(body){
 if(!privateView){const r=demoAct(body);render();return r}
 // A second press while the first is on its way is the same press.
 if(readOnly()||cashSending)return null
 let r=null
 cashTurn++
 cashSending=true
 try{r=await fetch('/api/money',{method:'POST',cache:'no-store',credentials:'same-origin',redirect:'error',headers:{'Content-Type':'application/json','X-Stelux':'1'},body:JSON.stringify(body),signal:within(12000)})}catch{}finally{cashSending=false}
 if(r?.status===401){data=null;location.replace(signin());return null}
 if(!r?.ok){
  if(r?.status===403){refusedNow();render()}
  const say=t=>$('#modal').open&&$('#mx-error')?say2(t):toast(t,'orange')
  say(!r?T('Not sent: the service did not answer. Try again.','没有发出：服务没有回应，请重试。'):r.status===402?T('This is part of PRO.','这是 PRO 功能。'):r.status===403?T('Not allowed for this sign-in.','当前登录没有这个权限。'):
   r.status===409?T('That changed meanwhile or does not fit. Look at the current figures and try again.','数据刚有变化或对不上，请按现在的数字再试一次。'):r.status===424?T('Notices are not set up on the service yet.','服务端还没有配置通知。'):T('Not accepted. Check what you entered.','没有通过，请检查填写的内容。'))
  return null
 }
 const v=await r.json().catch(()=>null)
 cashTurn++
 if(v?.money){try{takeCash(v.money);cashAt=Date.now();render()}catch{}}
 return v
}
// ---- What the ledgers say ----
let payKept=null
function payBook(){
 const c=cashNow()
 if(payKept&&payKept.c===c&&payKept.d===data)return payKept
 const ok=c?.ready===true,rules=ok?c.prefs.rules:R.RULES,rate=ok?R.rates(c.payouts,c.prefs.fees):()=>null,of=(l,id)=>l.filter(x=>x.account===id)
 const accounts=(ok?c.accounts:[]).map(x=>{const a=R.account(x);return a&&{id:x.id,raw:x,a,now:R.asOf(a,data.time),days:new Map(R.accountDays(a,R.asOf(a,data.time),rules).map(d=>[d.day,d]))}}).filter(Boolean)
 const kept=new Map((ok?c.alerts:[]).filter(x=>x.closed===null).map(x=>[x.account+' '+x.key,x]))
 const finds=accounts.flatMap(x=>R.findings(x.a,of(c.payouts,x.id),of(c.allocations,x.id),data.time,rules,rate).map(f=>{const k=kept.get(x.id+' '+f.key);return {...f,account:x.id,read:k?.read??null,snooze:k?.snooze??null,ignored:k?.ignored??null,first:k?.first??null}}))
 return payKept={c,d:data,ok,known:!!c||payless,rules,rate,accounts,finds,apart:new Set(finds.filter(f=>f.type==='stray').map(f=>f.payout)),checks:finds.filter(f=>f.sev!=='info')}
}
// The account a host's node belongs to; a service that does not name it yet has only one.
const accountFor=(b,h)=>b.accounts.find(x=>x.id===h.lacct)??(h.lacct?null:b.accounts.length===1&&Array.isArray(h.ledger)&&!h.added?b.accounts[0]:null)
// The hours for which Lium says no validator report came in: from the owner's records, or sent along by a service without them.
const gapsOf=b=>(b.c?.notices||(Array.isArray(data.notices)?data.notices:[])).filter(g=>g&&g.kind==='no_reports'&&N(g.from)&&N(g.to))
const PSTATE={settled:3,unverified:2,pending:1,none:0}
// Several parts of one kind added up: pending as long as one of them is, settled only when all are.
function mix(list){
 const real=list.filter(p=>p.state!=='none'),v=list.filter(p=>N(p.usd))
 const state=!real.length?'none':real.some(p=>p.state==='pending')?'pending':real.some(p=>p.state==='unverified')?'unverified':'settled'
 return {usd:v.length?sum(v,p=>p.usd):null,state,why:real.find(p=>p.state===state)?.why||'',est:list.some(p=>p.est)}
}
// Booked by Lium: settled by the account's ledger; or, as long as that ledger was never read, no longer open at the node (R.isFinal()).
const done=p=>p.state!=='none'&&R.isFinal(p)
const PK=['rent','idle','extra','adj']
// A line's sums and its state, from its parts.
function sealed(x,{wrong=[],level='normal',today=false}={}){
 const add=t=>sum(PK,k=>t(x.parts[k])?x.parts[k].usd||0:0)
 return Object.assign(x,{total:add(()=>true),booked:add(done),pending:add(p=>p.state==='pending'),open:add(p=>p.state==='unverified'&&!done(p)),wrong,level,today,soft:PK.some(k=>x.parts[k].usd&&x.parts[k].state==='unverified'&&done(x.parts[k])),est:PK.some(k=>x.parts[k].est),status:R.dayStatus(PK.map(k=>x.parts[k].state),{today,wrong:wrong.length>0,level})})
}
// Where no account ledger was read (an older host program), the node's flag is all there is, and it goes off at once even for a day
// whose rewards Lium has said it books a week later. Those lines wait like any other open day, everywhere on the page. told marks
// them, so they can be taken back once the account's own ledger is there.
function heed(){
 if(!data)return
 const b=payBook(),today=day(data.time),gaps=gapsOf(b),held=new Set()
 let turned=false
 const put=(r,on)=>{if(on!==!!r.told){r.pending=on;if(on)r.told=true;else delete r.told;turned=true}}
 data.hosts.forEach((h,i)=>{
  const blind=gaps.length>0&&!accountFor(b,h)&&!h.demo
  for(const r of h.ledger||[]){
   const on=blind&&(!r.pending||r.told)&&typeof r.idleBooked!=='boolean'&&(r.idle>0||r.extra>0)&&today<=R.bookBy(r.date)&&R.gapIn(r.date,gaps)>0
   if(on||r.told)put(r,on)
   if(on)held.add(i+r.date)
  }
 })
 // The per-GPU days of the same hosts, in either shape they come in (cardHistory()).
 const cards=[...(data.gpus?.days||[]).map(r=>[r.host,r]),...data.hosts.flatMap((h,i)=>(h.split||[]).map(r=>[i,r]))]
 for(const [i,r] of new Map(cards.map(x=>[x[1],x])).values()){const on=held.has(i+r.date)&&(!r.pending||r.told);if(on||r.told)put(r,on)}
 if(turned){books.delete(data);payKept=null}
}
// The rewards that wait for that reason alone: their days and their sum.
function toldOpen(){
 const rs=hosts().flatMap(h=>h.ledger||[]).filter(r=>r.told)
 return rs.length?{days:[...new Set(rs.map(r=>r.date))].sort(),usd:sum(rs,r=>(R.micro(r.idle)||0)+(R.micro(r.extra)||0))}:null
}
// One host's UTC day, part by part: Lium's own figure, its state on the account's word (else the service's, else the node's), and by
// R.moneyOf() whether it is final or an estimate, and whose word it is. Every figure of the page goes by this, the cards' book
// (cardDays()) and the daily table (hostPay()) alike, so no two places call one amount by two names.
function dayStates(h,date){
 const b=payBook(),i=data.hosts.indexOf(h),key=i+' '+date
 b.states??=new Map()
 if(b.states.has(key))return b.states.get(key)
 const rs=(h.ledger||[]).filter(r=>r.date===date),acc=accountFor(b,h),a=acc?.a??null,now=acc?.now??(N(h.bookAt)?R.asOf({at:h.bookAt},data.time):data.time),today=date===day(data.time),level=R.levelOf(date,now,b.rules)
 // Without the account's ledger at hand the service's own correction of the node flags (node:false, rentOpen) is the word to go by.
 const node=rs.some(r=>r.pending&&!r.told&&(!acc||r.node!==false)),rentOpen=!acc&&rs.some(r=>r.rentOpen),val=k=>{const v=rs.filter(r=>N(r[k]));return v.length?sum(v,r=>R.micro(r[k])):null},parts={}
 // A service without payment records sends the account ledger's word with the rows: rentBooked and idleBooked say whether that ledger
 // is done with the day. No such field: that ledger was not read, and the node's word alone settles nothing.
 const told=k=>{const v=acc?[]:rs.map(r=>k==='rent'?r.rentBooked:r.idleBooked).filter(x=>typeof x==='boolean');return v.length?v.every(Boolean):null}
 // Neither of them read, and Lium has said that no reports came in for some of the day's hours: the rewards of such a day are booked
 // a week later, though the node's flag goes off at once. They wait until that date, and after it nobody here can say they came.
 const late=k=>k!=='rent'&&R.gapIn(date,gapsOf(b))>0
 const word=(k,s)=>s.state!=='unverified'||s.why!=='node'?s:told(k)!==null?told(k)?{state:'settled',why:''}:{state:'unverified',why:'nobook'}:late(k)?{state:day(data.time)<=R.bookBy(date)?'pending':'unverified',why:'reports'}:s
 for(const k of ['rent','idle','extra']){const v=val(k);parts[k]={usd:v,...(k==='rent'&&rentOpen&&N(v)?{state:'pending',why:'account'}:word(k,R.partState(a,date,k,v,node,now)))}}
 // A past day with a lease on record, no rent booked and its rewards still open at the node: the rent is still to come, unless the
 // account says it is done with the day's rent.
 if(!today&&node&&parts.rent.state==='none'&&a?.row.get(date)?.rentOpen!==0&&told('rent')!==true){
  const from=R.startOf(date)
  if(leasesOf(i,null).some(l=>Math.min(l.end,from+86400)-Math.max(l.start,from)>=60))parts.rent={usd:parts.rent.usd,state:'pending',why:'unknown'}
 }
 const adj=val('adj')
 parts.adj={usd:adj||null,state:!adj?'none':today||parts.rent.state==='pending'?'pending':parts.rent.state==='none'?a||told('rent')?'settled':'unverified':parts.rent.state,why:parts.rent.state==='unverified'?parts.rent.why:parts.rent.state==='none'&&!a&&!told('rent')?'node':''}
 for(const k of PK)Object.assign(parts[k],R.moneyOf(parts[k],{today,level}))
 const out={rs,acc,today,level,node,parts,conflict:!today&&R.conflicted(a,date,node)}
 b.states.set(key,out)
 return out
}
// One host's UTC day as a line of the daily table: dayStates(), and where a part still waits and Lium has no figure for it yet (today's
// rent beyond its last count, idle pay it has not worked out), what the cards' book estimates.
function hostPay(b,h,date,ls){
 const S=dayStates(h,date),t=tot(ls),parts={}
 if(!S.rs.length&&!(t.m.rent+t.m.idle+t.m.extra+t.m.adj-t.m.pool>0))return null
 for(const k of PK){
  const p=S.parts[k],mine=t.m[k]-(k==='idle'?t.m.pool:0),more=!p.final&&k!=='adj'&&mine>(p.usd||0),local=more&&mine>(p.usd||0)+5000,q={...p,usd:more?mine:p.usd,local}
  parts[k]={...q,...R.moneyOf(q,S)}
 }
 return sealed({date,h,acc:S.acc,parts,node:S.node,conflict:S.conflict,ls},{level:S.level,today:S.today})
}
// The chosen UTC days, newest first: a line per host, what else the account earned that day (machines that are not on this dashboard,
// the account's own adjustments), and the day's sum. Every figure of this part is one of these lines or their sum.
// one: just this UTC day, whatever range is chosen.
function payDays(days,one=false){
 const b=payBook(),key=[one,host,days[0]?.utc[0],days.at(-1)?.utc.at(-1),days.length,dayRange?.a,dayHrs,period,rate].join()
 b.memo??=new Map()
 if(b.memo.has(key))return b.memo.get(key)
 // Every billing day the chosen days take money from, as the figures above the table do: seven days of the viewer's own reach into
 // eight of Lium's, so the two add up alike.
 const list=hosts(),out=[],wins=billLines(days).slice().reverse()
 for(const w of wins){
  const date=w.date,today=date===day(data.time),set=list.map(h=>hostPay(b,h,date,w.lines.filter(l=>l.h===h))).filter(Boolean)
  const accs=b.accounts.map(x=>({x,d:x.days.get(date)})).filter(y=>y.d),wrong=host===-1?accs.flatMap(y=>y.d.wrong):[],level=R.levelOf(date,accs[0]?.x.now??data.time,b.rules)
  if(host===-1&&!today)for(const {x,d} of accs){
   const mine=set.filter(s=>s.acc===x),own=x.a.adj.get(date)?.usd||0,parts={}
   for(const k of ['rent','idle','extra']){const v=(d.parts[k].usd||0)-sum(mine,s=>s.parts[k].usd||0);parts[k]=v>Math.max(20000,Math.abs(d.parts[k].usd||0)*.01)?{...d.parts[k],usd:v}:{usd:null,state:'none',why:''}}
   const adj=d.parts.adj.usd-sum(mine,s=>s.parts.adj.usd||0)
   parts.adj=Math.abs(adj)>=5000?{...d.parts.adj,usd:adj}:{usd:null,state:'none',why:''}
   // Where Lium's two ledgers differ, the day counts what the account booked: the difference stands on this line, and the hosts keep
   // the nodes' figures.
   for(const w of d.wrong)parts[w.part]={...d.parts[w.part],usd:(parts[w.part].usd||0)+w.book-w.node,state:'settled',why:''}
   for(const k of PK)Object.assign(parts[k],R.moneyOf(parts[k],{level}))
   if(PK.some(k=>parts[k].usd))set.push(sealed({date,h:null,acc:x,parts,own,conflict:false,ls:[]},{level}))
  }
  if(!set.length)continue
  // The day is the sum of its lines, state by state: with one host settled and one waiting, both are said.
  const all=sealed({date,parts:Object.fromEntries(PK.map(k=>[k,mix(set.map(s=>s.parts[k]))])),conflict:set.some(s=>s.conflict)||host===-1&&accs.some(y=>y.d.conflict),ls:w.lines},{wrong,level,today})
  for(const k of ['booked','pending','open'])all[k]=sum(set,s=>s[k])
  if(all.booked>0&&['pending','delayed'].includes(all.status)&&!today)all.status='partial'
  out.push({date,today,set,all,accs,gap:R.gapIn(date,gapsOf(b))})
 }
 b.memo.set(key,out)
 return out
}
// One UTC day by its date, whatever days are chosen above; of the whole account when the chosen host has nothing on it.
// account: a finding or a payment of another account than the chosen host's is shown with all hosts as well.
function payDay(date,account=null){
 const ask=()=>payDays([{date,utc:[date]}],true).find(d=>d.date===date)??null,was=host,b=payBook()
 let d=account&&host>-1&&hosts().every(h=>accountFor(b,h)?.id!==account)?null:ask()
 if(!d&&host>-1){host=-1;try{d=ask()}finally{host=was}if(d)d={...d,whole:true}}
 return d
}
// The accounts by name, where there is more than one: a number, and the hosts on this dashboard that belong to it.
const accName=x=>{const b=payBook(),i=b.accounts.indexOf(x),hs=data.hosts.filter(h=>accountFor(b,h)===x).map(h=>hostText(h));return T(`Lium account ${i+1}`,`Lium 账户 ${i+1}`)+(hs.length?' ('+hs.join(', ')+')':'')}
const accTag=id=>{const b=payBook(),x=b.accounts.find(a=>a.id===id);return b.accounts.length>1&&x?e(accName(x)):''}
// What a day's hours without validator reports probably cost: the idle hours in them at the card's usual idle pay, and never more than
// the day falls short of that. A guide for reading: it is in no total.
function gapLoss(date,secs){
 let want=0,less=0
 for(const u of book().units){
  if(u.date!==date||host>-1&&u.i!==host)continue
  const r=idleRateOf(u.h,u.id,date),idle=settledIdle(u)
  if(!r||!(idle>0))continue
  const usual=idle/3600*r.pay
  want+=usual
  less+=Math.max(0,Math.min(usual-(N(u.idle)?u.idle:0),Math.min(idle,secs)/3600*r.pay))
 }
 return less>=.1&&less>=want*.1?less*1e6:null
}
// ---- Words and marks ----
// An amount in words, with ≈ while it is not final (R.moneyOf()).
const TONE={settled:'green',pending:'yellow',partial:'blue',delayed:'orange',discrepancy:'red',unverified:'gray'}
const stateName=k=>({settled:T('Settled','已结算'),pending:T('Pending','待结算'),partial:T('Partially settled','部分结算'),delayed:T('Delayed','延迟'),discrepancy:T('Discrepancy','账目不符'),unverified:T('Unverified','未核实')})[k]
const kindName=k=>({rent:T('Rental fees','租金'),idle:T('Idle rewards','空闲补助'),extra:T('Rented extra','出租奖励'),adj:T('Adjustments','调整项')})[k]
const stateBadge=(k,word)=>`<span class="badge ${TONE[k]}">${point(TONE[k])}${word||stateName(k)}</span>`
const dueLate=x=>x.pending!==0&&!x.today&&x.level!=='normal'
// A part's own mark: its state in words under the amount.
const partMark=(p,x)=>{const k=p.state==='pending'&&!x.today&&x.level!=='normal'?'delayed':p.state;return k==='none'?'':`<small class="pst ${TONE[k]}">${stateName(k)}</small>`}
// In the table a part's mark stands before its amount, on the same line. An amount Lium has left open past its usual time always
// carries its Delayed mark (owner, 2026-12-22: also with one host chosen, where the whole day is delayed, it must show which
// amount is unpaid); one that waits within the usual time is marked only where the day's own state does not say so already,
// and what is settled never.
const partCell=(p,x,name)=>{
 const lead=name?`<small class="only6 lab">${name}</small>`:''
 if(!p.usd&&(p.state==='none'||x.today||!N(p.usd)))return lead+none()
 const k=p.state!=='pending'?'':dueLate(x)?'delayed':['pending','delayed'].includes(x.status)?'':'pending'
 return `${lead}<span class="amts">${k?stateBadge(k):''}<span class="amt">${p.est?'<span class="ap">≈</span>':''}${um(p.usd)}</span></span>`
}
const bookCell=x=>`<small class="only6 lab">${T('Booked by Lium','Lium 已记账')}</small>${x.booked?`<b class="bk${x.soft?' soft':''}">${um(x.booked)}</b>`:none()}`
// The lines under a day's state: what is still open, when Lium is expected to book it, and where its two ledgers disagree.
function dayNotes(x){
 const out=[],idle=(x.parts.idle.state==='pending'?x.parts.idle.usd||0:0)+(x.parts.extra.state==='pending'?x.parts.extra.usd||0:0),about=v=>v?'≈ '+um(v):'—'
 if(x.today)out.push(T('Day still running','当天未结束'))
 else{
  if(x.parts.rent.state==='pending')out.push(T(`Rent ${about(x.parts.rent.usd)} pending`,`租金 ${about(x.parts.rent.usd)} 待结算`))
  if(x.parts.idle.state==='pending'||x.parts.extra.state==='pending')out.push(T(`Idle ${about(idle)} pending`,`空闲补助 ${about(idle)} 待结算`)+(dueLate(x)&&R.bookBy(x.date)>=day(data.time)?' · '+T(`expected around ${dword(R.bookBy(x.date))}`,`预计${dword(R.bookBy(x.date))}前后入账`):''))
  if(['rent','idle','extra'].some(k=>x.parts[k].why==='nobook'))out.push(T('Lium\'s account ledger names no booked entry for this day','Lium 账户账本里没有这一天的入账记录'))
  if(['rent','idle','extra'].some(k=>x.parts[k].why==='dropped'))out.push(T('Off Lium\'s pending list, no booked entry seen','已不在 Lium 待结算清单，但没看到入账记录'))
  for(const w of x.wrong)out.push(T(`Account ${um(w.book)}, nodes ${um(w.node)}`,`账户 ${um(w.book)}，节点 ${um(w.node)}`))
  if(x.conflict)out.push(T('Node ledger: settled · account ledger: pending','节点账本：已结算 · 账户账本：待结算'))
 }
  if(PK.some(k=>x.parts[k].why==='reports'))out.push(T('The node ledger calls the rewards settled, but Lium\'s support says they are not booked yet','节点账本把奖励标成已结算，但 Lium 客服说明还没有入账'))
 return out
}
// A line's state, beside its name: only where something is open or does not add up. What is settled needs no mark, and that the node
// ledger is all there is to go by is said once, over the table.
const dayMark=x=>{
 if(!x.today&&(x.status==='settled'||x.status==='unverified'&&!PK.some(k=>x.parts[k].state==='unverified'&&!done(x.parts[k]))))return null
 const w=x.wrong?.[0],late=!x.today&&dueLate(x)&&(x.parts.idle.state==='pending'||x.parts.extra.state==='pending')&&R.bookBy(x.date)>=day(data.time)
 const why=w?T(`Account ${um(w.book)}, nodes ${um(w.node)}`,`账户 ${um(w.book)}，节点 ${um(w.node)}`):late?T(`expected around ${dword(R.bookBy(x.date))}`,`预计${dword(R.bookBy(x.date))}前后入账`):''
 return x.today?{k:'pending',word:T('Day still running','当天未结束'),why}:{k:x.status==='partial'&&dueLate(x)&&!x.booked?'delayed':x.status,word:'',why}
}
const stateMark=x=>{const w=dayMark(x);return w?` <small class="mark dstate"${w.why?` title="${e(w.why)}"`:''}>${stateBadge(w.k,w.word)}</small>`:''}
// What a day's state does not say by itself, in the row under it (owner, 2026-12-22: the reason must not hide in a tooltip): the
// hours Lium got no validator reports for, only where Lium's own word names them (never a guess), and the date a late reward is
// expected to be booked. That date is an expectation of a line in Lium's ledger: no booking, and nothing about a payout to the
// wallet. Once the day is booked it is settled, and the line goes.
const gapSay=secs=>T(`Validator reports missing for ${longTime(secs)}`,`缺少验证报告 ${longTime(secs)}`)
const gapRule=()=>T('Rewards for reported hours are delayed. Unreported hours are not eligible for back-pay.','已有上报的奖励延迟结算。缺失验证报告的时段不予补发。')+gapSp()+T('The missing hours are left out of the pending amount already, once.','缺失的时段已经从待结算金额里排除，只排除一次。')
const bookSay=d=>T(`Expected booking around ${dword(R.bookBy(d))}`,`预计 ${dword(R.bookBy(d))} 前后补记账`)
const bookRule=()=>T('When Lium is expected to book it in its ledger: an expectation, not a booking. A payout to your wallet is a later, separate step, listed under the payouts.','这是预计 Lium 在账本里补记的日期，只是预期，不代表已经记账。钱包到账是之后另外的一步，见付款记录。')+gapSp()+lateRule()
function dayWhy(x,gap,date=x.date){
 if(x.today||x.status==='settled')return ''
 const open=x.parts.idle.state==='pending'||x.parts.extra.state==='pending',told=PK.some(k=>x.parts[k].why==='reports')
 const bits=[gap>0&&(open||told)?gapSay(gap)+hint(gapSay(gap),gapRule()):'',dueLate(x)&&open&&R.bookBy(date)>=day(data.time)?bookSay(date)+hint(bookSay(date),bookRule()):'']
 return bits.some(Boolean)?`<small class="dwhy">${bits.filter(Boolean).map(b=>`<span class="nb">${b}</span>`).join(' · ')}</small>`:''
}
const inPick=(x,k)=>k==='all'||(k==='pending'?x.pending!==0||['pending','partial','delayed'].includes(x.status):k==='delayed'?dueLate(x):x.status===k)
// ---- The earnings card (owner, 2026-12-20: as it was, one card: the figures on top, the days under them, and the choice of days
// changes both) and, last on the page, the payouts, which no choice of days touches ----
// ---- Outstanding rewards: what Lium has left open past the usual time, kept until it is booked ----
// The service keeps one row for each such day, for the account and for each host, however old (money_owed): its list comes with
// the payment records. A service without that list (the demo, the invite beta) is read from the hosts' own ledgers instead, as far
// as those reach. The rows are of every date, whatever period the page shows, and are never added to the period's totals again:
// a day inside the period is in them already.
function owedRows(){
 const b=payBook(),shown=hosts(),whole=shown.length===data.hosts.length,byTag=new Map(shown.map(h=>[TAGS[data.hosts.indexOf(h)],h])),rows=[]
 const kept=b.c?.ready===true&&Array.isArray(b.c.owed)?b.c.owed:null
 if(kept){
  const hostsOf=new Map()
  for(const [account,tag,date,part,first,last,booked,state,seen,,left,bookedAt] of kept){
   if(!tag)continue
   const k=account+' '+date+' '+part;hostsOf.set(k,(hostsOf.get(k)||0)+(last||0))
   const h=byTag.get(tag)
   if(h)rows.push({account,h,date,part,first,usd:last,booked,state,seen,left,bookedAt})
  }
  // What the account's row holds beyond its hosts' rows: a host that reports no ledger of its own, or one no longer here.
  if(whole)for(const [account,tag,date,part,first,last,booked,state,seen,,left,bookedAt] of kept){
   if(tag)continue
   const rest=(last||0)-(hostsOf.get(account+' '+date+' '+part)||0)
   if(rest>5000)rows.push({account,h:null,date,part,first:null,usd:rest,booked:null,state,seen,left,bookedAt})
  }
 }else for(const h of shown)for(const date of new Set((h.ledger||[]).map(x=>x.date))){
  if(date>=day(data.time))continue
  const S=dayStates(h,date),s=S.parts.idle,usd=(S.parts.idle.usd||0)+(S.parts.extra.usd||0)
  const state=s.state==='pending'&&S.level!=='normal'?'delayed':s.state==='unverified'&&(s.why==='dropped'||s.why==='reports')?'awaiting':null
  if(state&&usd>0)rows.push({account:S.acc?.id||'',h,date,part:'reward',first:usd,usd,booked:null,state,seen:null,left:null,bookedAt:null})
 }
 return rows.sort((x,y)=>(x.date<y.date?1:x.date>y.date?-1:0)||(x.h?data.hosts.indexOf(x.h):99)-(y.h?data.hosts.indexOf(y.h):99))
}
const OWED_TONE={delayed:'orange',awaiting:'yellow',partial:'blue',booked:'mint',not_payable:'gray',disputed:'red'}
const owedName=s=>({delayed:T('Delayed','延迟'),awaiting:T('Awaiting reconciliation','等待核实'),partial:T('Partially booked','部分已记账'),booked:T('Booked by Lium','Lium 已记账'),not_payable:T('Not payable','不予发放'),disputed:T('Disputed','有争议')})[s]||e(s)
const owedWhy=s=>s==='awaiting'?T('This reward was previously reported by Lium but is no longer included in its rolling 7-day API window. It remains tracked until official booking is confirmed.','该奖励此前已由 Lium 上报，目前已超出 API 的 7 天滚动查询范围。系统将持续追踪，直到确认官方记账结果。')
 :s==='delayed'?T('Lium still lists this day as open, past the usual two days. It is an estimate until Lium books it, not a promise of payment.','Lium 仍把这一天列为未结算，已超过通常的两天。在 Lium 记账之前它是估算金额，不代表保证付款。')
 :s==='partial'?T('Lium\'s ledger has a booked line for this day, and still lists the day as open. The rest stays tracked.','Lium 账本里这一天已有一笔记账，但仍把这一天列为未结算。剩余部分继续追踪。')
 :s==='booked'?T('Lium\'s ledger has a booked line of this very day. Booked by Lium is not money received in your wallet: that is confirmed under Payouts.','Lium 账本里已有这一天的记账记录。Lium 已记账不等于钱包已到账，到账在「付款记录」里另行确认。'):''
const owedLeft=o=>o.state==='booked'||o.state==='not_payable'?0:Math.max(0,(o.usd||0)-(o.booked||0))
function payPanel(days){
 const list=payDays(days),bill=byBill(),about=T(`Lium's UTC billing days (a day starts at ${utcMidnight()} your time), for the figures on top and for the table, so they add up to each other. The overview counts the days on your own clock, so its figure can differ a little. What Lium has not settled yet is estimated (≈). "Booked by Lium" is the ledger alone. This is not a payout balance.`,
  `按 Lium 的 UTC 账单日统计（本地 ${utcMidnight()} 换日），上方的数字和下面的表用同一口径，所以对得上。总览按你的本地时间计天，数字会略有出入。Lium 尚未结算的部分为估算（≈）。「Lium 已记账」只算账单已记下的金额。实际到账以付款记录为准。`)
 // Money the table has and the figures on top cannot: machines of the account that are not on this dashboard.
 const rest=sum(list,d=>sum(d.set.filter(x=>!x.h),x=>x.total))
 const apart=[bill?'':T(`The figures on top are the last ${dayHrs} hours. The table lists the whole UTC days they fall on, so its sums differ.`,`上方是最近 ${dayHrs} 小时的数字；下表列出涉及的完整 UTC 账单日，所以合计不同。`),
  rest>=5000?T(`The table also has ${um(rest)} from other machines of the account, which is not in the figures on top.`,`下表另含账户其他机器的 ${um(rest)}，不在上方的数字里。`):''].filter(Boolean).join(gapSp())
 return `<section class="panel full ledger pay"><div class="spread"><h2>${T('Daily earnings','每日收益')} <small>${bill?T('UTC billing days','UTC 账单日'):T('Your time','本地时间')}</small>${hint(T('Daily earnings','每日收益'),about)}</h2><div class="row">${periods('ledger')}${moreButton(0,'ledger')}</div></div>
 ${payAlert(true)}${headline(days)}
 <p class="hidden-note paynote"${apart?'':' hidden'}>${apart}</p>
 <div class="spread payread">${reconcile()||'<p class="settled" hidden></p>'}${readLine()}</div>
 ${payDaily(days,list)}
 ${!payless&&list.length?payFigures(days,list):''}</section>`
}
// The account's payments: one list for the whole account, whichever host is chosen above (Lium pays accounts). It says so in its title,
// and no payment is ever divided between hosts or GPUs here.
const wholeSay=()=>T('Whole account, not filtered by host','整个账户，不随主机筛选')
function payoutPanel(){
 if(payless)return ''
 const name=T('Account payout history','账户付款记录')
 return `<section class="panel full ledger pay payouts"><div class="spread"><h2>${name} <small class="scope">${wholeSay()}</small>${hint(name,scopeWhy()+gapSp()+T('A payout is never divided between GPUs.','付款不会按比例分摊到某张显卡。'))}</h2>${payActs()}</div>
 ${payPayouts()}</section>`
}
// When the account's ledger was last read, and what it means when it never was.
const ledgerWait=()=>cashFail?T('Lium\'s ledger could not be read. Trying again in a minute.','没读到 Lium 账本，一分钟后重试。'):T('Reading Lium\'s ledger…','正在读取 Lium 账本…')
function readLine(){
 const b=payBook()
 if(!b.known)return `<small class="readat${cashFail?' orange':''}">${ledgerWait()}</small>`
 const told=b.accounts.length?[]:hosts().map(h=>h.bookAt).filter(N)
 if(!b.accounts.length&&!told.length)return `<small class="readat">${T('Account ledger not read yet: states come from the node ledger only','还没读到账户账本：状态只来自节点账本')}${hint(T('Account ledger','账户账本'),T('The host programs send the account\'s own list of open days once they are updated. Until then a reward the node ledger calls settled is shown as unverified.','主机上的程序更新后，会带上账户账本的待结算清单。在那之前，节点账本标为已结算的奖励显示为「未核实」。'))}</small>`
 const at=Math.min(...told,...b.accounts.map(x=>x.a.at)),old=data.time-at>3*3600
 return `<small class="readat${old?' orange':''}">${T(`Lium ledger read ${stamp(at,old)}`,`Lium 账本读取于 ${stamp(at,old)}`)}</small>`
}
// The sums of the chosen days, and of the payments dated in them.
function paySums(list){
 const b=payBook(),all=list.map(d=>d.all),pick=k=>sum(all,x=>x.parts[k].usd||0),t={rent:pick('rent'),idle:pick('idle'),extra:pick('extra'),adj:pick('adj')}
 Object.assign(t,{total:sum(all,x=>x.total),booked:sum(all,x=>x.booked),pending:sum(all,x=>x.pending),open:sum(all,x=>x.open),est:all.some(x=>x.est),soft:all.some(x=>x.soft),late:list.filter(d=>dueLate(d.all)).length})
 const from=list.at(-1)?.date,to=list[0]?.date,p=b.ok&&from?R.stages([],b.c.payouts,b.c.allocations,{from,to,rate:b.rate,apart:b.apart}):{evidence:false,sent:0,received:0,paid:0,waiting:0,waits:0,fees:0,feesEst:0}
 // Payments are for an account, not for a host: what no payment is matched to yet is always the account's, whichever host is chosen.
 // Only days the owner chose for a payment take money off it. What the amount alone suggests is a candidate, named beside it.
 const unmatched=b.accounts.length&&from?sum(b.accounts,x=>R.stages([...x.days.values()].filter(d=>d.day>=from&&d.day<=to),[],b.c.allocations.filter(l=>l.account===x.id&&l.made==='owner')).open):t.booked
 const maybe=b.accounts.length&&from?sum(b.c.allocations.filter(l=>l.made!=='owner'&&l.day>=from&&l.day<=to),l=>l.usd):0
 return {...t,from,to,p,unmatched,maybe:Math.min(maybe,Math.max(0,unmatched)),evidence:p.evidence}
}
const figTile=(name,value,note,cls='',tip='')=>`<div class="fig${cls?' '+cls:''}"><span>${name}${tip?hint(name,tip):''}</span><b>${value}</b>${note?`<small>${note}</small>`:''}</div>`
// Payouts Lium's ledger names wait for the owner's word that they arrived.
const waitWord=(n,v)=>{const w=T(`${um(v)} sent, not confirmed yet`,`${n} 笔已发出，共 ${um(v)}，等你确认`);return payBook().c?.payouts.some(p=>p.status==='sent'&&p.source==='lium')&&!readOnly()?button('mxgotall',T('Confirm for the whole account','为整个账户确认到账'),w,'link'):w}
const noProof=()=>`<span class="unv">${T('Unverified','未核实')}</span>`
// The part of the account that no host's own ledger holds: the hosts here that only watch, by name, else in general words.
function restName(){
 const hs=payBook().accounts.length===1?data.hosts.filter(h=>h.added===true&&!h.ledger?.length&&h.lium_node):[]
 return hs.length?hs.map(hostName).join(cjk()?'、':', '):T('Rest of the account','账户其他部分')
}
// All the figures, in two groups that are never mixed: what the chosen hosts and days earned, and the whole account's payments.
function payFigures(days,list){
 const t=paySums(list),ap=t.est?'≈ ':'',span=dword(t.from)+(t.from===t.to?'':' – '+dword(t.to)),who=host>-1?hostText(data.hosts[host]):T('All hosts','全部主机')
 const mx=mixOf(list),pct=v=>t.total>0?ofEarnings(Math.round(v/t.total*100)):'',stage=(...ks)=>mx.pcs?ofEarnings(ks.reduce((n,k)=>n+mx.pcs[k],0)):'',soft=k=>list.some(d=>d.all.parts[k].est)?'≈ ':''
 const main=[figTile(T('Total earnings','总收益'),ap+um(t.total),T(`${span}, UTC`,`${span}（UTC）`),'lead',T('Everything the chosen days earned at Lium: booked, plus what is still pending. Before the payout fee and electricity.','所选日子在 Lium 的全部收益：已记账的加上还在等结算的。未扣付款手续费和电费。')+' '+T('These are UTC billing days. The overview counts days in your own time zone, so its total can differ.','这里按 UTC 账单日计算；总览按你本地的日子计算，所以两处合计会略有不同。')),
  figTile(T('Pending settlement','待结算'),(t.pending?'≈ ':'')+umPend(t.total,t.booked,t.open,t.pending),t.late?`<span class="orange">${T(`${t.late} day${t.late>1?'s':''} delayed`,`${t.late} 天延迟`)}</span>`:stage(1,2),'yellow',T('Earned, but Lium has not settled it yet. It is in no booked, paid or settled figure.','已产生、但 Lium 还没结算的部分，不计入已记账、已付款或已结算的任何数字。')+gapSp()+T('What is delayed is a part of it, not a sum beside it.','延迟的金额已包含在内，不另外相加。')),
  figTile(T('Booked by Lium','Lium 已记账'),um(t.booked),t.open>0?T(`${um(t.open)} unverified`,`${um(t.open)} 未核实`):t.soft?T('by the node ledger only','只按节点账本'):stage(0),t.soft?'':'mint',T('What Lium\'s ledger has confirmed. Booked is not yet paid.','Lium 账本已经确认的部分。记账不等于已付款。'))]
 const fit=umKinds(t),three=[t.rent,t.idle,t.extra],whole=!t.adj&&t.total>0&&three.every(v=>v>=0),part=whole?shares(three):[],of=i=>whole?ofEarnings(part[i]):pct(three[i])
 // The three shares are rounded together, so they add up to 100% like the parts of the bars.
 const kinds=[figTile(T('Rental income','租金收入'),soft('rent')+fit.rent,of(0)),figTile(T('Idle rewards','空闲补助'),soft('idle')+fit.idle,of(1)),figTile(T('Rented extra','出租奖励'),soft('extra')+fit.extra,t.adj?T(`Adjustments ${fit.adj}`,`调整项 ${fit.adj}`):of(2))]
 const acct=[figTile(T('Payouts sent','已发出付款'),t.evidence?(t.p.sentEst?'≈ ':'')+um(t.p.sent):noProof(),T('before fees','扣手续费前')),
  figTile(T('Payout fees','付款手续费'),t.evidence?(t.p.feesEst?'≈ ':'')+um(t.p.fees+t.p.feesEst):noProof(),t.p.feesEst?T('partly estimated','部分为估算'):''),
  figTile(T('Confirmed received','确认到账'),t.evidence&&!(t.p.waits&&!t.p.received)?um(t.p.received):noProof(),t.p.waits?waitWord(t.p.waits,t.p.waiting):t.evidence?T('after Lium\'s fee, before electricity','已扣手续费，未扣电费'):readOnly()?'':button('mxadd',T('Add a payout','添加付款'),T('Add a payout','添加付款'),'link'),'',T('Only what you confirmed as arrived, or imported from a statement. Lium\'s ledger alone never counts as received.','只算你确认到账、或从账单导入的金额。仅凭 Lium 的账本，绝不算到账。')+gapSp()+T('It is dated by the day it arrived, and usually belongs to earnings of about two days earlier.','按到账日期统计，通常对应大约两天前的收益。')),
  figTile(T('Unreconciled balance','未对账余额'),um(t.unmatched),t.maybe>=5000?T(`${um(t.maybe)} has a possible payout, unverified`,`其中 ${um(t.maybe)} 有候选付款，待核实`):t.evidence?T('booked, no payout matched','已记账，还没对上付款'):T('no payout on record yet','还没有付款记录'),'',T('Booked by Lium on these days and not yet matched by you to a payout. A match found by the amount alone does not lower it.','这些天 Lium 已记账、但你还没有确认对应付款的金额。仅凭金额推算的匹配不会减少它。'))]
 const word=payMore?T('Show less','收起'):T('Show all figures','展开全部数字'),head=(name,note)=>`<h4 class="figh">${name} <small>${note}</small></h4>`
 return `<div class="spread figfoot">${mixBar(list)}${button('mxmore',word,word+CARET,'link'+(payMore?' up':''),` aria-expanded="${payMore}"`)}</div>
 <div class="figall"${payMore?'':' hidden'}>${head(T('Earnings of the chosen hosts','所选主机的收益'),e(who)+' · '+span)}<div class="figs three">${main.join('')}</div><div class="figs three more">${kinds.join('')}</div>${payMore?profits(days,list,t):''}
 ${head(T('Payouts of the whole account','整个账户的付款'),T('not filtered by host','不随主机筛选')+' · '+span)}<div class="figs acct">${acct.join('')}</div></div>`
}
// How far the chosen days' money has come: one thin bar, and under it each part in words, so the reader need not open the figures
// (owner, 2026-12-21): its state, amount and share, and for what still waits the days it is expected to book. The page's "pending"
// has the delayed part in it, so beside a delayed part the rest is named "on schedule". A date is given only when each day of a part
// has one: 26-34 hours after a day ends, or bookBy() for a late one whose usual date has not passed.
// How far the chosen days' money has come, as amounts and as shares of the whole: booked, pending on schedule, delayed, unverified.
// One calculation for the bar and for the figures beside it (owner, 2026-12-22: the tile said 49% where the bar said 48%): the
// shares are worked out together by the largest remainder, so they add up to 100%, and a figure that covers two parts (pending =
// on schedule + delayed) is the sum of its parts' shares.
function mixOf(list){
 const late=d=>dueLate(d.all),a=sum(list,d=>d.all.booked),p=sum(list,d=>late(d)?0:d.all.pending),l=sum(list,d=>late(d)?d.all.pending:0),o=sum(list,d=>d.all.open),w=a+p+l+o
 return {late,a,p,l,o,w,pcs:w>0&&[a,p,l,o].every(v=>v>=0)?shares([a,p,l,o]):null}
}
const ofEarnings=n=>T(`${n}% of earnings`,`占总收益 ${n}%`)
function mixBar(list){
 const {late,a,p,l,o,w,pcs:fit}=mixOf(list)
 if(!(w>0))return '<div class="stagebar" hidden></div>'
 const now=day(data.time),slow=list.filter(late),told=d=>(d.all.parts.idle.state==='pending'||d.all.parts.extra.state==='pending')&&R.bookBy(d.date)>=now
 const when=ds=>ds.length?T(`expected around ${dspan(ds)}`,`预计${dspan(ds)}前后入账`):'',days=(ds,f)=>[...new Set(ds.map(d=>f(d.date)))].sort()
 const pcs=fit||shares([a,p,l,o].map(v=>Math.max(0,v))),parts=[
  [a,'mint',stateName('settled'),T('What Lium\'s ledger has confirmed. Booked is not yet paid.','Lium 账本已经确认的部分。记账不等于已付款。'),''],
  [p,'yellow',l>0?T('Pending, on schedule','正常待结算'):stateName('pending'),T('Earned, but Lium has not settled it yet. It is in no booked, paid or settled figure.','已产生、但 Lium 还没结算的部分，不计入已记账、已付款或已结算的任何数字。'),when(days(list.filter(d=>!late(d)&&d.all.pending>0),d=>R.shift(d,2)))],
  [l,'orange',stateName('delayed'),T(...settleDelay()),slow.every(told)?when(days(slow,R.bookBy)):''],
  [o,'gray',stateName('unverified'),'','']].map((x,k)=>[...x,(x[1]==='mint'?'':'≈ ')+(x[1]==='yellow'?l>0?(c=>usd(c===0&&p>0?p/1e6:c/100))(Math.max(0,restCents(w,a,o,p+l)-centOf(l))):umPend(w,a,o,p):um(x[0])),pcs[k]+'%']).filter(x=>x[0]>0)
 return `<div class="stagebar" aria-hidden="true">${parts.map(([v,c,n,mean,on,sum,pc])=>`<i class="${c}" style="flex-grow:${(v/w*1000).toFixed(1)}" data-name="${n}" data-hint="${e([sum+' · '+ofEarnings(pc.slice(0,-1)),on,mean.trim()].filter(Boolean).join('\n'))}"></i>`).join('')}</div>
 <ul class="stagekey">${parts.map(([,c,n,,on,sum,pc])=>`<li class="${c}"><span class="nb">${n} <b>${sum}</b> <small>${pc}</small></span>${on?` <small class="on">${on}</small>`:''}</li>`).join('')}</ul>`
}
// Two results of the chosen hosts and days that are never mixed: what the days should leave, and what the settled days left. What really
// arrived is the account's, and stands with its payments (payFigures()).
function profits(days,list,t){
 const b=payBook(),ls=billLines(days),cost=ds=>{const c=tot(ls.filter(w=>ds.has(w.date)).flatMap(w=>w.lines)),part=ls.filter(w=>ds.has(w.date)).some(w=>w.lines.some(l=>!l.costWhole||l.costOwn));return {usd:N(c.cost)?c.cost*1e4:null,part,pool:c.m.pool}}
 const every=cost(new Set(list.map(d=>d.date))),full=list.filter(d=>!d.today&&d.all.status==='settled'),some=cost(new Set(full.map(d=>d.date)))
 const method=b.c?.prefs?.method,fr=b.ok?R.feeRate(b.c.payouts,method,b.c.prefs.fees?.[method]):{rate:.05,from:'published'},pct=+((fr.rate||0)*100).toFixed(2)
 // Machines of the account that are not on this dashboard: their electricity is not known here, so their earnings are in no net.
 const other=ds=>sum(ds,d=>sum(d.set.filter(s=>!s.h),s=>s.total-(s.parts.adj.usd||0))),apart=other(list)
 // The same rule as every net on the page (tot()): the income rounded once from its exact sum, the fee taken from that figure
 // (not from own-pool mining), the electricity, and the net their difference to the cent, so this net and the one in the head
 // are one number for the same days (owner, 2026-12-22: they stood a cent apart).
 const left=(lium,pool,cost)=>{if(!N(cost))return null;const inc=centOf(lium+pool);return (inc-feeOf(inc-centOf(pool))-Math.round(cost/1e4))*1e4}
 const gross=sum(full,d=>d.all.booked)-other(full),mine=t.total-apart,est=left(mine,every.pool,every.usd),set=left(gross,0,some.usd)
 const feeWord=fr.from==='records'?T(`payout fee ${pct}% (from your records)`,`付款手续费 ${pct}%（按你的记录）`):fr.rate===null?T('payout fee not known','付款手续费未知'):T(`payout fee ${pct}%`,`付款手续费 ${pct}%`)
 const partly=x=>x.part?' · '+T('partly estimated power','电费部分为估算'):''
 const line=(name,v,note,tip)=>`<div class="pro3"><span>${name}${hint(name,tip)}</span><b${N(v)&&v<0?' class="orange"':''}>${v===null?'—':v}</b><small>${note}</small></div>`
 const show=(v,ap)=>N(v)?(ap?'≈ ':'')+um(v):null
 return `<div class="profits">${line(T('Estimated net profit','预计净利润'),show(est,true),`${feeWord} · ${T('power','电费')} ${um(every.usd)}${partly(every)}${every.pool>0?' · '+miningName()+' ≈ '+um(every.pool):''}${apart>0?' · '+T(`without ${um(apart)} from other machines of the account`,`不含账户其他机器的 ${um(apart)}`):''}`,
  T('All earnings of these days, pending ones too, less the payout fee and the electricity of the same days. Mining on your own pool is counted here as the estimate it is, apart from Lium\'s money and without Lium\'s fee.','这些天的全部收益（含待结算）减去付款手续费和同一段时间的电费。自己矿池的挖矿按估算计入这里，与 Lium 的钱分开，也不扣 Lium 手续费。'))}
 ${line(T('Settled net profit','已结算净利润'),full.length?show(set,some.part||fr.from!=='records'):null,full.length?T(`${full.length} of ${list.length} days fully settled`,`${list.length} 天里有 ${full.length} 天已全部结算`)+partly(some):b.known&&!b.accounts.length&&!hosts().some(h=>N(h.bookAt))?T('needs Lium\'s account ledger','需要 Lium 账户账本'):T('no day fully settled yet','还没有全部结算的日子'),
  T('Only days on which nothing is pending: what Lium booked on them, less the payout fee and the electricity of exactly those days. Your own pool\'s estimate is not in it.','只算没有任何待结算金额的日子：Lium 在这些天的记账金额，减去付款手续费和这几天的电费。不含自己矿池的估算。'))}</div>`
}
// ---- The daily table ----
// One line a day. A day of several hosts opens into them, one by one or all at once.
const dayOut=d=>outBase()!==dayTurned.has(d)
const daysOut=()=>outBase()?!dayTurned.size:false
function payDaily(days,list){
 const count=k=>list.filter(d=>inPick(d.all,k)).length,pickName=k=>k==='all'?T('All','全部'):k==='discrepancy'?T('Discrepancies','账目不符'):stateName(k)
 // A state no day is in is not offered, unless it is the one chosen.
 const chips=DAYPICKS.filter(k=>k==='all'||k===dayPick||count(k)).map(k=>button('mxpick-'+k,pickName(k),`${k==='all'?'':point(TONE[k])}${pickName(k)} <small>${count(k)}</small>`,'pick'+(dayPick===k?' on':''),pressed(dayPick===k)))
 const shown=list.filter(d=>inPick(d.all,dayPick)),extra=shown.some(d=>d.all.parts.extra.usd),adj=shown.some(d=>d.all.parts.adj.usd),many=shown.some(d=>d.set.length>1)
 const cols=[T('UTC day','账单日（UTC）'),T('Host','主机'),kindName('rent'),kindName('idle')+tipFor('idle'),...(extra?[kindName('extra')+tipFor('extra')]:[]),...(adj?[kindName('adj')+tipFor('adj')]:[]),T('Booked by Lium','Lium 已记账')+tipFor('recorded')],cls=[]
 const kinds=['rent','idle',...(extra?['extra']:[]),...(adj?['adj']:[])]
 const cells=x=>[...kinds.map(k=>partCell(x.parts[k],x,kindName(k))),bookCell(x)]
 const dlink=d=>button('mxday-'+d,T('How this day was settled','查看这天的结算依据'),dword(d)+I('next',12),'link dlink'),when=d=>`<small class="when">${dlink(d)}</small>`
 const name=x=>x.h?hostName(x.h):restName()+(accTag(x.acc?.id)?' · '+accTag(x.acc.id):'')+hint(T('Rest of the account','账户其他部分'),T('What Lium\'s account ledger has for this day beyond the hosts on this dashboard: other machines of the account, and corrections made on the account itself.','Lium 账户账本里这一天在看板主机之外的部分：账户的其他机器，以及直接记在账户上的更正。'))
 const lines=shown.map(d=>{
  const x=d.all,group=d.set.length>1,open=group&&dayOut(d.date),word=open?T('Hide the hosts','收起主机'):T('Show the hosts','展开主机')
  const who=group?button('mxopen-'+d.date,word,T(`${d.set.length} hosts`,`${d.set.length} 台主机`)+CARET,'link hostsbtn'+(open?' up':''),` aria-expanded="${open}"`):name(d.set[0])
  // A host's own state is said only where it is another than its day's.
  const subs=open?d.set.map(s=>Object.assign(['',name(s)+(s.status===x.status||d.today?'':stateMark(s)),...cells(s)],{cls:'uday sub1'})):[]
  return Object.assign([dlink(d.date),when(d.date)+who+stateMark(x)+dayWhy(x,d.gap,d.date),...cells(x)],{keys:{0:d.date,...Object.fromEntries(kinds.map((k,i)=>[i+2,um(x.parts[k].usd)]))},src:d.set.map(s=>({date:d.date,x:s,state:x.status})),cls:'uday'+(group?' many':''),act:(group?'mxopen-':'mxday-')+d.date,subs})
 })
 // Rewards of earlier days that Lium has still not booked (owner, 2026-12-21: here in the daily table, host by host, not in a
 // panel of their own): each stays listed with the chosen days until Lium's ledger books that very day, whatever time is chosen.
 // Under them, not above (owner, 2026-12-22: 「应该显示在当天情况的下方不是在最上面」): the days asked for come first, then their
 // total, then what is still open from before. They are estimates, no promise of payment, and are in no total of the chosen days.
 const inDays=new Set(list.map(d=>d.date)),owedOpen=dayPick==='all'||dayPick==='delayed'?owedRows().filter(o=>owedLeft(o)>0&&!inDays.has(o.date)):[]
 const owedLine=o=>{
  const tone=OWED_TONE[o.state]||'gray',amt=`<span class="amts"><span class="amt"><span class="ap">≈</span>${um(owedLeft(o))}</span></span>`,at=o.part==='rent'?'rent':'idle'
  const gap=at==='idle'?R.gapIn(o.date,gapsOf(payBook())):0,why=gap>0?`<span class="nb">${gapSay(gap)}${hint(gapSay(gap),gapRule())}</span> · `:''
  const due=why+(o.state==='delayed'||o.state==='partial'?`<span class="nb">${bookSay(o.date)}${hint(bookSay(o.date),bookRule())}</span>`:T('past Lium\'s 7-day list','已超出 Lium 的 7 天列表'))
  return Object.assign([dlink(o.date),when(o.date)+(o.h?hostName(o.h):restName())+` <small class="mark dstate"><span class="badge ${tone}">${point(tone)}${owedName(o.state)}</span></small>${hint(owedName(o.state),owedWhy(o.state))}<small class="owedue">${due}</small>`,
   ...kinds.map(k=>`<small class="only6 lab">${kindName(k)}</small>`+(k===at?amt:none())),bookCell({booked:o.booked||0})],{keys:{0:o.date},cls:'uday owedrow',act:'mxday-'+o.date+(o.account?' '+o.account:'')})
 }
 const owedHead=owedOpen.length?[Object.assign([T('Earlier','更早'),`<b>${T('Outstanding rewards of earlier days','更早日期的未结清奖励')}</b> <small class="mark dstate"><span class="badge orange">${point('orange')}≈ ${um(sum(owedOpen,owedLeft))}</span></small>${hint(T('Outstanding rewards of earlier days','更早日期的未结清奖励'),T('Rewards of days before the chosen time that Lium has left open past its usual two days. Each stays here until Lium\'s ledger shows a booked line of that very day. They are estimates, not a promise of payment, and are not in the totals of the chosen days.','所选时间之前、Lium 超过通常两天仍未结算的奖励。每一笔都会保留在这里，直到 Lium 账本出现当天的记账记录。它们是估算金额，不代表保证付款，也不计入所选日期的合计。'))}`,...kinds.map(()=>''),''],{cls:'sumrow owedhead uday'})]:[]
 if(shown.length>1){
  const sums=Object.fromEntries(kinds.map(k=>[k,mix(shown.map(d=>d.all.parts[k]))])),pend=sum(shown,d=>d.all.pending),booked=sum(shown,d=>d.all.booked),whole=sum(shown,d=>d.all.total),unsure=sum(shown,d=>d.all.open)
  const fitted=umKinds(Object.fromEntries(['rent','idle','extra','adj'].map(k=>[k,sum(shown,d=>d.all.parts[k].usd||0)])))
  const flat=k=>`<small class="only6 lab">${kindName(k)}</small><span class="amts"><span class="amt">${sums[k].est?'<span class="ap">≈</span>':''}${fitted[k]}</span></span>`
  lines.push(Object.assign([T('Total','合计'),`<b>${T('Billing days ','账单日 ')}${dword(shown.at(-1).date)} – ${dword(shown[0].date)}</b>${pend?` <small class="mark dstate"><span class="badge yellow">${point('yellow')}${shown.some(d=>d.all.est)?'≈ ':''}${T(`${umPend(whole,booked,unsure,pend)} pending`,`${umPend(whole,booked,unsure,pend)} 待结算`)}</span></small>`:''}`,...kinds.map(flat),bookCell({booked,soft:shown.some(d=>d.all.soft)})],{cls:'sumrow total uday'}))
 }
 lines.push(...owedHead,...owedOpen.map(owedLine))
 const all=daysOut(),turn=many?button('mxhosts',all?T('Hide all hosts','收起全部主机'):T('Show all hosts','展开全部主机'),(all?T('Hide all hosts','收起全部主机'):T('Show all hosts','展开全部主机'))+CARET,'link hostsbtn'+(all?' up':''),` aria-expanded="${all}"`):''
 return `<div class="spread pickrow"${chips.length>1||turn?'':' hidden'}>${turn}<div class="picks" role="group" aria-label="${T('Filter by settlement','按结算状态筛选')}">${chips.length>1?chips.join(''):''}</div></div>
 ${lines.length?table(cols,lines,cls,'ledger/d'+(extra?'x':'')+(adj?'a':''),14):`<div class="empty slim">${dayPick==='all'?T('No ledger entries in this period','这段时间没有账单'):T('No day in this state','没有这种状态的日子')}</div>`}`
}
function payoutFile(){
  const c=cashNow(),v=x=>N(x)?(x/1e6).toFixed(6):''
  // After the figures: whose payments they are, how each is known, and that days found by the amount alone are candidates.
  return download('stelux-payouts-'+day(data.time)+'.csv',[['received','sent','method','status','gross_usd','fee_usd','net_usd','transaction_id','matched_days','matched_usd','note','scope','match_state','sent_source','received_source'],...(c?.payouts||[]).map(p=>{const l=c.allocations.filter(l=>l.payout===p.id);return [p.received,p.sent,p.method,p.status,v(p.gross),v(p.fee),v(p.net),p.tx,[...new Set(l.map(q=>q.day))].sort().join(' '),v(sum(l,q=>q.usd)),p.note,'whole_account',{none:'none',candidate:'candidate_unverified',chosen:'chosen_by_owner'}[R.linkOf(l)],p.source==='lium'?'lium_account_ledger':p.source==='csv'?'imported_statement':'entered_by_hand',p.status==='received'?gotBy(p):'']})])
}
function ledgerFile(days){
 const rows=[['utc_day','host','rental_fees_usd','rental_state','idle_rewards_usd','idle_state','rented_extra_usd','extra_state','adjustments_usd','total_usd','has_estimate','booked_by_lium_usd','pending_usd','settlement_status','account_day_status',
  // After the figures: each amount's state (delayed is a part of pending), whether it is an estimate, and whose word it is.
  ...['rental','idle_rewards','rented_extra','adjustments'].flatMap(k=>[k+'_money_state',k+'_estimated',k+'_source']),'of_pending_delayed_usd']],v=x=>N(x)?(x/1e6).toFixed(6):''
 // The daily table's file has the days on the table; a state no day is in gives an empty file, not all of them.
 for(const {date,x,state} of tableLines('ledger')?.flat()??payDays(days).filter(d=>inPick(d.all,dayPick)).flatMap(d=>d.set.map(x=>({date:d.date,x,state:d.all.status}))))rows.push([date,x.h?hostText(x.h):'Rest of the account',v(x.parts.rent.usd),x.parts.rent.state,v(x.parts.idle.usd),x.parts.idle.state,v(x.parts.extra.usd),x.parts.extra.state,v(x.parts.adj.usd),v(x.total),x.est?'yes':'no',v(x.booked),v(x.pending),x.status,state,...PK.flatMap(k=>{const p=x.parts[k];return [p.usd?p.key:p.state==='none'?'none':p.key,p.usd?p.est?'yes':'no':'',p.source]}),v(dueLate(x)?x.pending:0)])
 download('stelux-daily-earnings-'+days[0].date+'-to-'+days.at(-1).date+'.csv',rows)
}
// ---- One day, and what its state rests on ----
const utcStamp=t=>stamp(t,true)
function openBillDay(date,account=null){
 const d=payDay(date,account),b=payBook()
 if(!d)return modal(dword(date)+' · '+T('UTC day','UTC 日'),`<p>${T('No ledger entry on this date','当天无账单记录')}</p>`)
 // The ledgers of the accounts this day is about: the chosen host's own, or every one of them, each by its name.
 const x=d.all,accs=d.accs.filter(y=>d.set.some(s=>s.acc===y.x)),end=R.startOf(date)+86400
 const kinds=PK.filter(k=>x.parts[k].usd||x.parts[k].state!=='none').map(k=>`<div class="kv part"><span>${kindName(k)}</span><b>${x.parts[k].est?'≈ ':''}${um(x.parts[k].usd)} ${partMark(x.parts[k],x)}</b></div>`).join('')
 const perHost=d.set.length>1?`<h4>${T('By host','按主机')}</h4>`+d.set.map(s=>`<div class="kv"><span>${s.h?hostName(s.h):restName()+(accTag(s.acc?.id)?' · '+accTag(s.acc.id):'')}</span><b>${s.est?'≈ ':''}${um(s.total)} <small class="muted">${T(`booked ${um(s.booked)}`,`已记账 ${um(s.booked)}`)}</small></b></div>`).join(''):''
 // The evidence: what each ledger says, and when it was read.
 const node=d.set.some(s=>s.h&&s.node),ev=[]
 let rentSaid=false
 ev.push([T('Node ledger','节点账本'),d.today?T('day still running','当天未结束'):node?stateBadge('pending',T('Still settling','结算中')):stateBadge('settled')])
 if(!accs.length)ev.push([T('Account ledger, rewards','账户账本 · 奖励'),stateBadge('unverified',T('Not read yet','尚未读到'))])
 for(const acc of accs){
 const r=acc.x.a.row.get(date),who=accs.length>1?' · '+e(accName(acc.x)):'',listed=acc.d.parts.idle.why==='account'||acc.d.parts.extra.why==='account'?1:r?.idleOpen
 ev.push([T('Account ledger, rewards','账户账本 · 奖励')+who,d.today?T('day still running','当天未结束'):listed===1?stateBadge(dueLate(x)?'delayed':'pending',T('On Lium\'s pending list','在 Lium 待结算清单上')):listed===2?stateBadge('unverified',T('Left the list, not seen booked','已离开清单，未见入账')):listed===0?stateBadge('settled'):stateBadge('unverified')])
 if(!d.today)ev.push([T('Account ledger, rent','账户账本 · 租金')+who,r?.rentOpen===1?stateBadge('pending',T('On Lium\'s pending rent list','在 Lium 待结算租金清单上')):r?.rentOpen===0?stateBadge('settled'):stateBadge('unverified')])
 if(!d.today&&r?.rentOpen===1&&x.parts.rent.state==='pending'&&!rentSaid){rentSaid=true;ev.push([T('Rent is usually booked','租金通常记账于')+hint(T('Rent is usually booked','租金通常记账于'),rentWait()),T(`about ${dword(day(R.payTime(date)))}`,`${dword(day(R.payTime(date)))}前后`)+' · 17:00 UTC'])}
 const bk=acc.x.a.book.get(date)
 if(bk)for(const [k,n] of [['rent',T('Booked line, rent','入账记录 · 租金')],['reward',T('Booked line, rewards','入账记录 · 奖励')],['adj',T('Booked line, adjustment','入账记录 · 调整')]])if(N(bk[k]))ev.push([n+who,um(bk[k])])
 }
 ev.push([d.today?T('Day ends','账单日将结束于'):T('Day ended','账单日结束于'),utcStamp(end)+(d.today?'':` · ${T(`${Math.max(0,Math.floor((data.time-end)/3600))} h ago`,`${Math.max(0,Math.floor((data.time-end)/3600))} 小时前`)}`)])
 if(!d.today&&x.pending)ev.push([T('Lium usually settles','Lium 通常结算于'),T('26–34 h after the day ends','账单日结束后 26–34 小时')])
 if(dueLate(x)&&R.bookBy(date)>=day(data.time)&&(x.parts.idle.state==='pending'||x.parts.extra.state==='pending'))ev.push([T('Expected to book','预计入账')+hint(T('Expected to book','预计入账'),lateRule()),T(`about ${dword(R.bookBy(date))}`,`${dword(R.bookBy(date))}前后`)])
 if(accs.length)ev.push([T('Account ledger read','账户账本读取于'),utcStamp(Math.min(...accs.map(y=>y.x.a.at)))])
 // Hours without reports, as Lium explained them.
 let gap=''
 if(d.gap>0){
  const g=gapsOf(b).find(g=>R.gapIn(date,[g])>0),loss=gapLoss(date,d.gap)
  gap=`<div class="gapbox"><b>${T(`${longTime(d.gap)} without validator reports`,`${longTime(d.gap)}没有验证者上报`)}</b><p>${T('Lium pays idle hours that were reported. These hours count as zero and are not paid later, so they are not part of the pending amount.','Lium 只为有上报的空闲时间付奖励。这段时间按零计算，之后也不会补发，所以不包含在待结算金额里。')}</p>
  ${loss?kv(T('Probably not recoverable','可能无法追回')+hint(T('Probably not recoverable','可能无法追回'),T('Your idle time in those hours at the cards\' usual idle pay, and at most what the day falls short. An estimate, in no total.','按这段时间内的空闲时长乘以显卡平时的空闲补助估算，最多不超过当天比平时少的部分。只是估算，不计入任何合计。')),'≈ '+um(loss)):''}
  <small>${T(`Source: ${e(g.source)}`,`来源：${e(g.source)}`)} · ${utcStamp(g.told)} · ${T('not in Lium\'s published documentation','Lium 公开文档中没有这一条')}</small></div>`
 }
 // The payments that may be for this day (found by the amount) and those the owner put to it, apart. Neither settles the day.
 const paid=b.ok?b.c.allocations.filter(l=>l.day===date):[],byPay=[...new Set(paid.map(l=>l.payout))].map(id=>({p:b.c.payouts.find(p=>p.id===id),how:R.linkOf(paid.filter(l=>l.payout===id))})).filter(y=>y.p)
 // The payment by its own amount and its own state: neither is a word on this day's money.
 const payRow=({p})=>`<div class="kv"><span>${button('mxpay-'+p.id,T('Open this payout','查看这笔付款'),dword(p.received||p.sent)+' · '+methodName(p.method),'link')}</span><b><small class="muted">${T('Net','净额')}</small> ${um(p.net)} ${p.status==='received'?stateBadge('settled',T('Payout received','付款已到账')):payBadge(p)}</b></div>`,cand=byPay.filter(y=>y.how==='candidate'),own=byPay.filter(y=>y.how==='chosen')
 const pays=x.booked||byPay.length?`${own.length?`<h4>${T('Payouts you matched to this day','你对应到这天的付款')}</h4>${own.map(payRow).join('')}`:''}${cand.length?`<h4>${T('Payouts that may be for this day · unverified','可能对应这天的付款 · 待核实')}</h4>${cand.map(payRow).join('')}`:''}${byPay.length?`<p class="dnote">${cand.length?amountSay()+gapSp():''}${T('A payout that arrived does not mean that every reward of this day is settled.','付款已到账，也不代表这天的所有奖励都已结清。')}${gapSp()}${wholeSay()}${cjk()?'。':'.'}</p>`:`<h4>${T('Payouts for this day','对应的付款')}</h4><p class="dnote">${T('No payout matched yet. That Lium booked the day does not prove a payment.','还没有对上付款。Lium 已记账不代表已经付款。')}</p>`}`:''
 const t=tot(x.ls||[]),rest=sum(d.set.filter(s=>!s.h),s=>s.total),mine=b.checks.filter(f=>f.day===date)
 modal(dword(date)+' · '+T('UTC day','UTC 日'),`<div class="dstate2">${stateBadge(x.status)}${d.whole?`<small>${T('whole account','整个账户')}</small>`:''}${dayNotes(x).map(n=>`<small>${n}</small>`).join('')}</div>
  <h4>${T('What the day earned','当天收益')}</h4>${kinds}<div class="kv sumline"><span>${T('Booked by Lium','Lium 已记账')}</span><b>${um(x.booked)}</b></div>${x.pending?`<div class="kv"><span>${T('Pending settlement','待结算')}</span><b>${x.est?'≈ ':''}${umPend(x.total,x.booked,x.open,x.pending)}</b></div>`:''}
  ${N(t.net)?kv(T('Net after fee and power','扣手续费和电费后净收益'),'≈ '+usd((t.net-(t.pool||0))/100)+(Math.abs(rest)>=5000?` <small class="muted">${T(`without ${um(rest)} from other machines of the account`,`不含账户其他机器的 ${um(rest)}`)}</small>`:'')):''}${t.pool>0?kv(T('Own pool estimate','矿池预估'),'≈ '+usd(t.pool/100)):''}
  ${perHost}${gap}<h4>${T('What this rests on','结算依据')}</h4>${ev.map(([a,c])=>`<div class="kv"><span>${a}</span><b>${c}</b></div>`).join('')}${pays}
  <div class="row acts">${mine.length?button('mxchecks',T('What needs a check','需要核对的项目'),T('What needs a check','需要核对的项目'),'inspect'):''}<a class="inspect" href="${LIUM_LEDGER}" target="_blank" rel="noopener noreferrer">${T('Open Lium\'s ledger','打开 Lium 账本')} <span aria-hidden="true">↗</span></a></div>`,true,'billday')
}
// Why a day's rent can wait while Lium's own page already shows its amount.
const rentWait=()=>T('Lium\'s node ledger shows a day\'s rent as soon as it is worked out, but its account ledger books it later: by Lium\'s published schedule at 17:00 UTC two days after the day. Until then the account ledger lists the day as pending, and so does this page. The "Still settling" mark on Lium\'s page is about idle rewards only. This list is the whole account\'s, not one host\'s or one GPU\'s. The date is a guide, not proof that it was booked.','Lium 的节点账本在算出当天租金后就会显示金额，但账户账本要晚一些才记账：按 Lium 公布的时间表，是账单日两天后的 17:00 UTC。在那之前，账户账本把这一天列为待结算，本页也照此显示。Lium 页面上的 Still settling 标记只针对空闲奖励。这份清单是整个账户的，不分主机或显卡。这个日期只是提示，不能当作已经记账的证明。')
const lateRule=()=>T('What Lium\'s support told providers in December 2026: a day whose reports are missing is closed after 7 days, and is booked then with the hours that were reported. It is not in Lium\'s published documentation, so it is an expectation, not a promise.','这是 Lium 客服在 2026 年 12 月对服务商的说明：缺少上报的日子在 7 天后关闭，届时按已上报的小时入账。Lium 公开文档中没有这一条，所以这是预期，不是承诺。')
// ---- What needs a check ----
const openFinds=()=>payBook().checks.filter(f=>!f.ignored)
const newFinds=()=>openFinds().filter(f=>!f.read&&!(f.snooze>data.time))
// The findings as one thing to read: open days of one kind together, everything else one by one.
function findWords(f){
 // Money of a day that is not booked is not final, here as anywhere (≈).
 const v=(['open','dropped'].includes(f.type)&&f.usd?'≈ ':'')+um(Math.abs(f.usd??0)),d=f.day?dword(f.day):''
 if(f.type==='open')return [f.part==='idle'?T(`Idle reward of ${d} still pending`,`${d}的空闲补助仍待结算`):T(`Rent of ${d} still pending`,`${d}的租金仍待结算`),
  [v,T(`${Math.floor(f.age)} h since the day ended`,`账单日结束已 ${Math.floor(f.age)} 小时`),f.after?T(`${dword(f.after)} has settled`,`${dword(f.after)}已结算`):'',f.reasons.includes('rent_first')?T('its rent has settled','当天租金已结算'):'',f.reasons.includes('node_settled')?T('the node ledger already says settled','节点账本已标为结算'):'',f.by?T(`expected around ${dword(f.by)}`,`预计${dword(f.by)}前后入账`):''].filter(Boolean).join(' · ')]
 if(f.type==='dropped')return [f.part==='rent'?T(`Rent of ${d}: left Lium's pending list`,`${d}的租金：已离开 Lium 待结算清单`):T(`Idle reward of ${d}: left Lium's pending list`,`${d}的空闲补助：已离开 Lium 待结算清单`),v+' · '+T('no booked entry seen yet, so it is not counted as settled','还没看到入账记录，所以不算已结算')]
 if(f.type==='differs')return [T(`${d}: account and node ledgers differ`,`${d}：账户账本和节点账本不一致`),T(`account ${um(f.book)}, nodes ${um(f.node)}`,`账户 ${um(f.book)}，节点 ${um(f.node)}`)]
 if(f.type==='unseen')return [T(`Payout of ${d} not confirmed as received`,`${d}的付款还没确认到账`),v+' · '+T(`${Math.floor(f.age/24)} days since it was sent`,`发出已 ${Math.floor(f.age/24)} 天`)]
 if(f.type==='failed')return [T(`Payout of ${d} failed`,`${d}的付款失败`),v]
 if(f.type==='short')return [T(`Payout of ${d}: ${f.usd<0?'less':'more'} than expected`,`${d}的付款比预期${f.usd<0?'少':'多'}`),T(`${v} apart from ${um(f.want)} after fees`,`与扣费后应到的 ${um(f.want)} 相差 ${v}`)]
 if(f.type==='stray')return [T(`Payout of ${d} is not in Lium\'s ledger`,`${d}的付款在 Lium 账本里没有`),T(`${v} · it may be another payout of this list, counted twice. Check its date and amount, or remove it.`,`${v} · 可能和列表里的另一笔是同一笔，会重复计算。请核对日期和金额，或删除这条记录。`)]
 if(f.type==='twice')return [T(`Two records look like one payout (${d})`,`有两条记录像是同一笔付款（${d}）`),v]
 return [T(`${d}: matched to more than was booked`,`${d}：对上的付款多于已记账金额`),v]
}
// An open reward day Lium has given the reason for (hours without reports) and whose usual date has not passed: nothing to do or to ask.
const explained=f=>f.type==='open'&&f.part==='idle'&&day(data.time)<=R.bookBy(f.day)&&R.gapIn(f.day,gapsOf(payBook()))>0
// What the settlement notice tells of, as marks that say nothing by themselves (a hash): a day that waits as announced, or a finding.
// The same day found overdue later is another matter, so it shows even when the calm notice about it was closed.
const payMark=s=>{let n=2166136261;for(const c of s)n=Math.imul(n^c.codePointAt(0),16777619);return 'm:'+(n>>>0).toString(16).padStart(8,'0')}
const findMark=f=>payMark(explained(f)?'late:'+f.day:f.account+' '+f.key)
const payMatters=()=>[...openFinds().map(findMark),...data.hosts.flatMap(h=>h.ledger||[]).filter(r=>r.told).map(r=>payMark('late:'+r.date))]
// Closed, with nothing in it that was not there when it was closed.
const payShut=(w=payNote(true))=>closed.has('n:pay')&&!!w&&w.marks.every(k=>closed.has(k))
// Told once and calmly, on the Earnings card only: which days, how much, why, and when.
function payLater(days,v){
 const by=[...new Set(days.map(R.bookBy))],few=days.length===1?'这天':days.length===2?'这两天':'这些天'
 return {calm:true,marks:days.map(d=>payMark('late:'+d)),title:T(`Idle rewards of ${dspan(days)} book later`,`${dspan(days)}的空闲补助晚些入账`),body:T(`≈ ${um(v)} is expected to book about ${dspan(by)}: late, not lost. Lium got no reports for some hours of these days; those hours are not paid.`,`≈ ${um(v)} 预计${dspan(by)}前后入账：是延迟，不是丢失。${few}有几个小时 Lium 没收到上报，那几个小时不发奖励。`),
  acts:button('mxday-'+days[0],T('How this day was settled','查看这天的结算依据'),T('Review details','查看详情'),'link')}
}
// The settlement notice as it stands: its words and what it tells of (marks), or null. inside: on Earnings.
function payNote(inside){
 if(data.demoCalm)return null
 const found=inside?openFinds():newFinds(),all=found.filter(f=>!explained(f))
 if(inside&&!all.length){
  if(found.length)return payLater([...new Set(found.map(f=>f.day))].sort(),sum(found,f=>f.usd||0))
  const w=toldOpen()
  if(w)return payLater(w.days,w.usd)
 }
 if(!all.length)return null
 const groups=R.openGroups(all),g=groups[0],rest=all.length-(g?g.set.length:0)
 let title,body,tip=''
 if(g){
  const n=g.days.length,v='≈ '+um(g.usd)
  title=g.part==='idle'?T(`${n} idle reward settlement${n>1?'s need':' needs'} attention`,`发现 ${n} 笔空闲补助需要核对`):T(`${n} rental settlement${n>1?'s need':' needs'} attention`,`发现 ${n} 笔租金需要核对`)
  body=g.after?g.part==='idle'?T(`${v} in idle rewards from ${dspan(g.days)} is still pending, although ${dword(g.after)} has settled.`,`${dspan(g.days)}仍有 ${v} 空闲补助待结算，但 ${dword(g.after)}的收益已经结算。`):T(`${v} in rent from ${dspan(g.days)} is still pending, although ${dword(g.after)} has settled.`,`${dspan(g.days)}仍有 ${v} 租金待结算，但 ${dword(g.after)}已经结算。`):
   T(`${v} from ${dspan(g.days)} has been pending for ${Math.floor(g.age/24)} days.`,`${dspan(g.days)}的 ${v} 已等待结算 ${Math.floor(g.age/24)} 天。`)
  if(g.by&&g.by.at(-1)>=day(data.time))body+=gapSp()+T(`Expected to book about ${dspan([...new Set(g.by)])}: late, not lost.`,`预计${dspan([...new Set(g.by)])}前后入账：是延迟，不是丢失。`)+(tip=hint(T('Expected to book','预计入账'),lateRule()))
  if(rest)body+=gapSp()+T(`${rest} more to check.`,`另有 ${rest} 项需要核对。`)
 }else{const w=findWords(all[0]);title=w[0];body=w[1]+(rest>1?' · '+T(`${rest-1} more to check`,`另有 ${rest-1} 项需要核对`):'')}
 const keys=!inside&&!readOnly()
 return {high:all.some(f=>f.sev==='high'),marks:all.map(findMark),title,body,tip,own:keys,acts:`${button('mxchecks',T('Review details','查看详情'),T('Review details','查看详情'),'inspect primary')}<a class="link" href="${LIUM_LEDGER}" target="_blank" rel="noopener noreferrer">${T('View Lium ledger','查看 Lium 账本')} <span aria-hidden="true">↗</span></a>${keys?button('mxsnooze',T('Remind me in 3 days','3 天后再提醒'),T('Later','稍后'),'link quiet')+button('mxread',T('Mark as read','标记已读'),I('close',13),'x'):''}`}
}
// Every one of them can be closed (owner, 2026-12-21). On Overview whoever may change settings marks it read for every device;
// everyone else, and everyone on Earnings, closes it in this browser. The bell brings it back.
function payAlert(inside=false){
 const w=payNote(inside)
 if(!w||payShut(w)&&!leaving.has('n:pay'))return inside?'<div class="payalert" hidden></div>':'<div class="nopay" hidden></div>'
 return `<div class="payalert${w.calm?' calm':w.high?' high':''}${going('n:pay')}" data-note="n:pay"><span class="sign">${I(w.calm?'info':'alert',18)}</span><div class="what"><b>${w.title}</b><p>${w.body}</p></div>
  <div class="row acts">${w.acts}${w.own?'':shutButton('n:pay')}</div></div>`
}
const gapSp=()=>cjk()?'':' '
const proTag='<span class="protag">PRO</span>'
function openChecks(){
 const b=payBook(),list=b.checks.slice().sort((x,y)=>!!x.ignored-!!y.ignored||(x.sev==='high'?0:1)-(y.sev==='high'?0:1)||(x.day<y.day?-1:1)),pro=b.c?.plan==='pro',past=pro?(b.c.alerts||[]).filter(a=>a.closed!==null).slice(0,20):[]
 const row=f=>{const [t,s]=findWords(f),k=e(f.account+' '+f.key),acc=accTag(f.account),acts=readOnly()?'':f.ignored?button('mxf-restore '+k,T('Remind me of this again','恢复提醒'),T('Restore','恢复'),'link'):button('mxf-ignore '+k,T('Stop reminding me of this','不再提醒这一项'),T('Ignore','忽略'),'link quiet')
  return `<div class="chk${f.ignored?' off':''}"><i class="dot ${f.sev==='high'?'red':'orange'}"></i><div class="what"><b>${t}</b><small>${acc?acc+' · ':''}${s}${f.first?' · '+T(`seen ${stamp(f.first,true)}`,`发现于 ${stamp(f.first,true)}`):''}${f.read&&!f.ignored?' · '+T('read','已读'):''}${f.snooze>data.time?' · '+T(`snoozed until ${stamp(f.snooze,true)}`,`暂停提醒到 ${stamp(f.snooze,true)}`):''}</small></div><div class="row">${f.payout?button('mxpay-'+f.payout,T('Open this payout','查看这笔付款'),T('Open','查看'),'link'):button('mxday-'+f.day+' '+f.account,T('How this day was settled','查看这天的结算依据'),T('Open','查看'),'link')}${acts}</div></div>`}
 const support=list.some(f=>!f.ignored)?`<div class="row acts">${button('mxticket',T('Write a message to Lium\'s support from these figures','按这些数字生成给 Lium 客服的消息'),T('Generate support request','生成客服消息')+proTag,'inspect')}${pro?button('mxhistory',T('Settlement history','结算记录'),T('Settlement history','结算记录'),'link'):''}</div>`:''
 modal(T('To check','需要核对'),`${list.length?list.map(row).join(''):`<p>${T('Nothing needs a check.','没有需要核对的项目。')}</p>`}${support}
  ${past.length?`<h4>${T('Resolved by themselves','已自行恢复')}</h4>`+past.map(a=>{const [t]=findWords({...a.data,type:a.type,day:a.day,usd:a.usd,part:a.data?.part||'idle',age:a.data?.age||0,reasons:a.data?.reasons||[]});return `<div class="chk off"><i class="dot green"></i><div class="what"><b>${t}</b><small>${stamp(a.first,true)} – ${stamp(a.closed,true)}</small></div></div>`}).join(''):''}
  <p class="dnote">${T(`These are this dashboard's own reminders: up to ${b.rules.long} hours is normal, over ${b.rules.check} hours is worth a look, over ${b.rules.alert} hours you are reminded again. They are not Lium's promise, and a delay is not a missed payment.`,`这是看板自己的提醒规则：${b.rules.long} 小时内属正常，超过 ${b.rules.check} 小时建议看一下，超过 ${b.rules.alert} 小时会再次提醒。这不是 Lium 的承诺，延迟也不等于漏付款。`)} ${readOnly()||!b.c?.prefs?'':button('mxprefs',T('Reminder settings','提醒设置'),T('Reminder settings','提醒设置'),'link')}</p>`,true,'checks')
}
// ---- Payout history ----
const methodName=m=>({usdt_eth:T('USDT (Ethereum)','USDT（以太坊）'),alpha:T('Alpha (Bittensor)','Alpha（Bittensor）'),bank:T('Bank transfer','银行转账'),other:T('Other','其他')})[m]||e(m)
const payBadge=p=>p.status==='received'?stateBadge('settled',T('Received','已到账')):p.status==='failed'?stateBadge('discrepancy',T('Failed','失败')):stateBadge('pending',T('Sent, not confirmed','已发出，未确认'))
// What ties a payment to days, and what it proves: found by the amount alone (a candidate), or chosen by the owner.
const maybeSay=()=>T('May be for these billing days · unverified','可能对应这些账单日 · 待核实')
const amountSay=()=>T('An equal amount does not prove that all rent and rewards of a day were paid.','金额匹配不能证明当天全部租金和奖励已支付。')
// How a payment is known to have arrived: from an imported statement, by a transaction, or by the owner's word. And that in words.
const gotBy=p=>p.source==='csv'?'imported_statement':p.tx?'transaction':'owner_confirmed'
const proofOf=p=>p.status==='received'?({imported_statement:T('Received: from your imported statement','已到账：来自你导入的账单'),transaction:T('Received: confirmed with a wallet transaction','已到账：有钱包交易号'),owner_confirmed:T('Received: confirmed by you','已到账：由你确认')})[gotBy(p)]:p.status==='failed'?T('Failed, by your record','失败：按你的记录'):p.source==='lium'?T('Sent: named in Lium\'s payout record. That it arrived is not confirmed.','已发出：Lium 付款记录有这一笔，是否到账未确认'):T('Sent, by your record. That it arrived is not confirmed.','已发出：按你的记录，是否到账未确认')
const shortTx=t=>t.length>14?t.slice(0,6)+'…'+t.slice(-4):t
function payActs(){
 const b=payBook(),own=b.ok&&!readOnly(),any=b.ok&&b.c.payouts.length
 return own||any?`<div class="row">${own&&any?button('mxadd',T('Add a payout','添加付款'),I('plus',14)+T('Add a payout','添加付款'),'inspect'):''}${own?button('mximport',T('Import a CSV statement','导入 CSV 账单'),T('Import CSV','导入 CSV'),'link'):''}${any?button('csvpayouts',T('Download CSV','导出 CSV'),T('Download CSV','导出 CSV'),'link'):''}${own?button('mxprefs',T('Payout settings','付款设置'),T('Settings','设置'),'link'):''}</div>`:''
}
function payPayouts(){
 const b=payBook(),list=b.ok?b.c.payouts:[],own=b.ok&&!readOnly()
 if(!b.known)return `<div class="empty pays"><p>${ledgerWait()}</p></div>`
 const add=own?`<div class="row">${button('mxadd',T('Add a payout','添加付款'),I('plus',14)+T('Add a payout','添加付款'),'inspect primary')}</div>`:''
 const why=`<p class="dnote">${b.accounts.length?T('Dates, amounts and fees come from Lium\'s account ledger. It does not see your wallet: you confirm what arrived, or import your wallet\'s statement and it is compared for you.','付款日期、金额和手续费自动来自 Lium 的账户账本。它看不到你的钱包，所以是否到账由你确认，或导入钱包账单自动比对。'):T('Payouts appear here by themselves once a host\'s program sends Lium\'s account ledger. Until then you can add them or import a statement.','主机程序更新、开始发送 Lium 账户账本后，付款会自动出现在这里。在那之前可以手动添加或导入账单。')}${gapSp()}${T('Never enter a wallet key, a seed phrase, a password or an exchange key here: none is ever needed.','这里永远不需要私钥、助记词、密码或交易所密钥，请不要填写。')}</p>`
 if(!list.length)return `<div class="empty pays"><b>${T('No payout on record','还没有付款记录')}</b><p>${T('Until a payout is recorded, sent and received amounts stay unverified.','在有付款记录之前，发出和到账金额一律显示为未核实。')}</p>${add}</div>${why}`
 const cols=[T('Payment date','付款日期'),T('Method','方式'),T('Gross','毛额'),T('Fees','手续费'),T('Net','净额'),T('Transaction ID','交易号'),T('Status','状态'),T('Possible billing days','可能对应的账单日')],cls=['','','','','','opt','st','st']
 const lab=(n,v)=>`<small class="only6 lab">${n}</small>${v}`
 const lines=list.map(p=>{
  const g=R.grossOf(p,b.rate(p)),mine=b.c.allocations.filter(l=>l.payout===p.id),ds=[...new Set(mine.map(l=>l.day))].sort(),fee=N(p.fee)?um(p.fee):N(g.usd)&&N(p.net)?'≈ '+um(g.usd-p.net):'—'
  return Object.assign([button('mxpay-'+p.id,T('Open this payout','查看这笔付款'),dword(p.received||p.sent)+I('next',12),'link dlink'),methodName(p.method)+(accTag(p.account)?`<small class="under">${accTag(p.account)}</small>`:'')+`<small class="when">${dword(p.received||p.sent)}</small>`,lab(cols[2],N(g.usd)?(g.est?'≈ ':'')+um(g.usd):'—'),lab(cols[3],fee),lab(cols[4],`<b class="bk">${um(p.net)}</b>`),p.tx?`<code title="${e(p.tx)}">${e(shortTx(p.tx))}</code>`:'—',payBadge(p),
   ds.length?`<div class="pstat"><span>${dspan(ds)}</span><small class="under${R.linkOf(mine)==='chosen'?'':' maybe'}">${R.linkOf(mine)==='chosen'?T('The days you chose','你选择的日子'):maybeSay()}</small></div>`:p.status==='failed'?'—':button('mxpay-'+p.id,T('Choose the days this payout is for','选择这笔付款对应的日子'),T('Choose days','选择日期'),'link')],{act:'mxpay-'+p.id,cls:'prow'})
 })
 const t=R.stages([],list,b.c.allocations,{rate:b.rate,apart:b.apart})
 const ask=t.waits&&own&&list.some(p=>p.status==='sent'&&p.source==='lium')?`<div class="payask"><span>${T(`Sent by Lium to the whole account, not confirmed yet: ${um(t.waiting)} (${t.waits})`,`Lium 已向整个账户发出 ${t.waits} 笔付款，共 ${um(t.waiting)}。都收到了吗？`)}</span>${button('mxgotall',T('Confirm for the whole account','为整个账户确认到账'),T('Confirm for the whole account','为整个账户确认到账'),'inspect primary')}</div>`:''
 const guessed=list.some(p=>R.linkOf(b.c.allocations.filter(l=>l.payout===p.id))==='candidate')
 return `<p class="paysum"><span class="who">${T('Whole account','整个账户')}</span> ${T('Paid out by Lium:','Lium 已付出')} <b>${um(t.paid)}</b> · ${T('confirmed received:','已确认到账')} <b>${um(t.received)}</b> · ${T('fees:','手续费')} <b>${t.feesEst?'≈ ':''}${um(t.fees+t.feesEst)}</b></p>${ask}${table(cols,lines,cls,'payouts',5)}${guessed?`<p class="dnote maynote"><b>${maybeSay()}</b> ${amountSay()}${gapSp()}${T('Pending and delayed rewards stay as they are.','待结算和延迟的奖励保持原状。')}</p>`:''}${why}`
}
const optList=(list,v)=>list.map(([k,n])=>`<option value="${k}"${k===v?' selected':''}>${n}</option>`).join('')
const METHODS=()=>['usdt_eth','alpha','bank','other'].map(k=>[k,methodName(k)])
function payForm(p=null){
 const b=payBook(),lium=p?.source==='lium',fixed=lium?' readonly':'',v=p||{method:b.c?.prefs?.method||'usdt_eth',status:'received',received:day(data.time)},amt=x=>N(x)?String(x/1e6):'',field=(id,name,html)=>`<label for="${id}">${name}${html}</label>`
 const money=(id,name,x,lock='')=>field(id,name,`<input id="${id}" inputmode="decimal" autocomplete="off" placeholder="0.00" value="${amt(x)}"${lock}>`),date=(id,name,x,lock='')=>field(id,name,`<input id="${id}" type="date" max="${day(data.time+86400)}" value="${x||''}"${lock}>`)
 payDraft={id:p?.id||null}
 modal(p?T('Change this payout','修改这笔付款'):T('Add a payout','添加付款'),`<form id="payform" class="two">
  ${lium?'':accField(p?.account)}
  ${field('mx-status',T('Status','状态'),`<select id="mx-status">${optList([['received',T('Received: I checked it arrived','已到账：我已核对')],['sent',T('Sent, not arrived yet','已发出，还没到账')],['failed',T('Failed','失败')]],v.status)}</select>`)}
  ${field('mx-method',T('Method','方式'),`<select id="mx-method">${optList(METHODS(),v.method)}</select>`)}
  ${money('mx-net',T('Amount that arrived (net, USD)','实际到账金额（净额，美元）'),v.net)}${date('mx-received',T('Date it arrived','到账日期'),v.received)}
  <details${p&&(v.gross!==null||v.fee!==null||v.tx||v.note||v.sent)?' open':''}><summary>${T('Fee, transaction ID and more','手续费、交易号等')}</summary><div class="two">${money('mx-fee',T('Fee (USD)','手续费（美元）'),v.fee,fixed)}${money('mx-gross',T('Before the fee (USD)','扣费前金额（美元）'),v.gross,fixed)}${date('mx-sent',T('Date it was sent','发出日期'),v.sent,fixed)}
  ${field('mx-tx',T('Transaction ID','交易号'),`<input id="mx-tx" autocomplete="off" spellcheck="false" maxlength="100" value="${v.tx?e(v.tx):''}">`)}${field('mx-note',T('Note','备注'),`<input id="mx-note" autocomplete="off" maxlength="200" value="${v.note?e(v.note):''}">`)}</div></details>
  <p id="mx-error" class="orange" hidden></p><p class="dnote">${lium?T('The date sent, the amount before the fee and the fee are from Lium\'s ledger and stay as they are.','发出日期、扣费前金额和手续费来自 Lium 账本，不能修改。'):T('The days it may be for are worked out from the amount and stay unverified until you choose.','系统会按金额找出可能对应的日子，在你选定之前都是待核实。')}</p>
  <div class="row acts"><button type="submit" class="inspect primary">${T('Save','保存')}</button></div></form>`,false,'payform')
}
// Which Lium account a payment is of: asked only where there is more than one.
const accField=(mine=null)=>{const b=payBook();return b.accounts.length>1?`<label for="mx-acc">${T('Lium account','Lium 账户')}<select id="mx-acc">${b.accounts.map(x=>`<option value="${e(x.id)}"${x.id===mine?' selected':''}>${e(accName(x))}</option>`).join('')}</select></label>`:''}
const accSent=()=>{const v=$('#mx-acc')?.value;return v?{account:v}:{}}
const say2=(text)=>{const s=$('#mx-error');if(s){s.textContent=text;s.hidden=!text}}
async function paySave(){
 const val=id=>$('#'+id)?.value.trim()||'',cashIn=id=>{const s=val(id);return s?R.micro(s):null},row={status:val('mx-status'),method:val('mx-method'),received:val('mx-received')||null,sent:val('mx-sent')||null,net:cashIn('mx-net'),fee:cashIn('mx-fee'),gross:cashIn('mx-gross'),tx:val('mx-tx').replace(/\s/g,'')||null,note:val('mx-note')||null}
 if(row.status!=='received'&&!row.sent){row.sent=row.received;row.received=null}
 if(['mx-net','mx-fee','mx-gross'].some(id=>val(id)&&!N(cashIn(id))))return say2(T('An amount is a number, for example 12.34.','金额请填数字，例如 12.34。'))
 if(!(row.net>0)&&!(row.gross>0))return say2(T('Enter the amount.','请填写金额。'))
 // Received is what arrived: a gross alone would be counted nowhere.
 if(row.status==='received'&&!N(row.net)&&!(N(row.gross)&&N(row.fee)))return say2(T('Enter the amount that arrived.','请填写实际到账的金额。'))
 if(row.status==='received'&&!row.received||row.status==='sent'&&!row.sent)return say2(T('Enter the date.','请填写日期。'))
 if(row.tx&&!/^[\w:-]{6,100}$/.test(row.tx))return say2(T('A transaction ID has letters and digits only.','交易号只包含字母和数字。'))
 if(N(row.net)&&N(row.gross)&&row.net>row.gross+20000)return say2(T('The net cannot be more than the amount before the fee.','净额不能大于扣费前金额。'))
 const id=payDraft?.id,to=accSent(),r=await cashSend(id?{op:'edit',payout:id,row,...to}:{op:'add',row,...to})
 if(!r)return
 $('#modal').close()
 if(r.confirmed)return toast(T('Matched to Lium\'s own record and confirmed.','已和 Lium 的付款记录对上，并确认到账。'))
 if(r.same)return toast(T('That payout is on record already.','这笔付款已经有记录了。'),'orange')
 const p=id?cash.payouts.find(x=>x.id===id):cash.payouts.filter(x=>(x.net??null)===(row.net??(N(row.gross)&&N(row.fee)?row.gross-row.fee:null))&&x.received===row.received&&x.sent===row.sent&&x.method===row.method&&(!to.account||x.account===to.account)).sort((x,y)=>(y.created||0)-(x.created||0))[0]
 const n=p?cash.allocations.filter(l=>l.payout===p.id).length:0
 toast(n?T('Saved. The days it may be for were found by the amount; they are unverified.','已保存。按金额找到了可能对应的日子，待核实。'):T('Saved.','已保存。'))
 if(p&&!n&&p.status!=='failed'){openPayout(p.id);refocus()}
}
function openPayout(id){
 const b=payBook(),p=b.ok&&b.c.payouts.find(x=>x.id===id)
 if(!p)return
 const acc=b.accounts.find(x=>x.id===p.account),g=R.grossOf(p,b.rate(p)),mine=b.c.allocations.filter(l=>l.payout===id),days=[...new Set(mine.map(l=>l.day))].sort(),own=!readOnly()
 const link=R.linkOf(mine),lines=[[T('Status','状态'),payBadge(p)],[T('Evidence','依据'),`<span class="proof">${proofOf(p)}</span>`],[T('Method','方式'),methodName(p.method)],p.sent&&[T('Sent','发出'),dword(p.sent)],p.received&&[T('Received','到账'),dword(p.received)],[T('Gross','毛额'),N(g.usd)?(g.est?'≈ ':'')+um(g.usd):'—'],[T('Fees','手续费'),N(p.fee)?um(p.fee):N(g.usd)&&N(p.net)?'≈ '+um(g.usd-p.net):'—'],[T('Net','净额'),um(p.net)],
  p.tx&&[T('Transaction ID','交易号'),`<code class="wrap">${e(p.tx)}</code>`],p.note&&[T('Note','备注'),e(p.note)],[T('Belongs to','归属'),T('Whole account','整个账户')+(accTag(p.account)?' · '+accTag(p.account):'')],[T('Source','来源'),p.source==='lium'?T('Lium\'s account ledger','Lium 账户账本'):p.source==='csv'?T('CSV import','CSV 导入'):T('Entered by hand','手动添加')]].filter(Boolean)
 let match=''
 if(p.status!=='failed'&&acc){
  // Every row of Lium's payout found in its ledger to the last digit, or the amounts alone near each other: better or worse, a candidate.
  const even=p.source==='lium'&&N(p.gross)&&Math.abs(sum(mine,l=>l.usd)-p.gross)<=1
  if(days.length)match=`<h4>${link==='chosen'?T('The billing days you chose','你选择的账单日'):maybeSay()}</h4><p class="dnote">${link==='chosen'?T('You matched the payout to these days. That does not say that all their rent and rewards were paid.','这是你选择的对应关系，不代表这些日子的全部租金和奖励都已支付。')
    :amountSay()+gapSp()+(even?T('Here the amount before fees equals the sum of these lines of Lium\'s ledger to the last digit.','这笔付款的扣费前金额与 Lium 账本里这几项之和逐位相同。'):T('Here the amount is close to the sum of these lines after the fee.','这笔付款的金额与这几项之和（扣手续费后）接近。'))}</p>${days.map(d=>`<div class="kv"><span>${button('mxday-'+d+' '+p.account,T('How this day was settled','查看这天的结算依据'),dword(d),'link')} <small class="muted">${mine.filter(l=>l.day===d).map(l=>kindName(l.part)).join(cjk()?'、':', ')}</small></span><b>${um(sum(mine.filter(l=>l.day===d),l=>l.usd))}</b></div>`).join('')}${own?`<div class="row">${link==='candidate'?button('mxmine '+id,T('These are its days','确认就是这些日子'),T('These are its days','确认就是这些日子'),'link'):''}${button('mxunmatch '+id,T('Undo this match','取消对应关系'),T('Undo this match','取消对应关系'),'link quiet')}</div>`:''}`
  else if(own){
   const all=[...acc.days.values()],s=R.suggest(p,all,b.c.allocations.filter(l=>l.account===acc.id),b.rate(p)),by=R.allocated(b.c.allocations.filter(l=>l.payout!==id)),when=p.sent||p.received
   const left=(x,k)=>{const v=['settled','unverified'].includes(x.parts[k].state)?(x.parts[k].usd||0)-(by.get(x.day+' '+k)||0):0;return k==='adj'?v:Math.max(0,v)},pool=all.filter(x=>!x.today&&x.day<when).slice(-21).reverse().map(x=>({x,rent:left(x,'rent')+left(x,'adj'),rew:left(x,'idle')+left(x,'extra')})).filter(y=>y.rent>0||y.rew>0)
   payDraft={id,cands:s.list,want:s.gross.usd}
   const name=c=>({all:T('everything booked','全部已记账'),rent:T('rent','租金'),rewards:T('idle rewards','空闲补助'),exact:T('rent and rewards','租金和奖励')})[c.name]
   match=`<h4>${T('Which days is it for?','这笔付款对应哪几天？')}</h4><p class="dnote">${s.list.length?T('More than one choice fits the amount. Nothing is matched until you choose.','有不止一种组合符合这个金额，在你选择之前不会自动对应。'):T('No run of days adds up to this amount by itself. Tick what it pays for, or leave it open.','没有连续的日子正好等于这个金额。请勾选它对应的部分，或先留着。')}</p>
   ${s.list.map((c,i)=>button('mxcand '+i,T('Match to these days','对应到这些日子'),`<span>${c.from===c.to?dword(c.from):dword(c.from)+' – '+dword(c.to)} · ${name(c)}</span><b>${um(c.usd)}</b>`,'cand')).join('')}
   ${pool.length?`<details${s.list.length?'':' open'}><summary>${T('Choose by hand','手动选择')}</summary><form id="matchform">${pool.map(({x,rent,rew})=>`<div class="mrow"><span>${dword(x.day)}</span>${rent>0?`<label><input type="checkbox" name="mx-m" value="${x.day} rent" data-v="${rent}">${T('Rent','租金')} ${um(rent)}</label>`:'<i></i>'}${rew>0?`<label><input type="checkbox" name="mx-m" value="${x.day} rewards" data-v="${rew}">${T('Rewards','奖励')} ${um(rew)}</label>`:'<i></i>'}</div>`).join('')}
   <p class="msum">${T('Chosen:','已选')} <b id="mx-msum">$0.00</b>${N(s.gross.usd)?' / '+(s.gross.est?'≈ ':'')+um(s.gross.usd):''}</p><p id="mx-mover" class="dnote" hidden>${T('More than the payment: only its amount is matched, the oldest days first. The rest stays open.','超过了付款金额：只对应到付款金额为止，从最早的日子开始，其余保持未对账。')}</p><div class="row acts"><button type="submit" class="inspect primary">${T('Match these','对应到所选')}</button></div></form></details>`:''}`
  }
 }
 modal(T(`Payout of ${dword(p.received||p.sent)}`,`付款 · ${dword(p.received||p.sent)}`),`${lines.map(([a,c])=>`<div class="kv"><span>${a}</span><b>${c}</b></div>`).join('')}${match}
 ${own?`<div class="row acts">${p.status==='sent'?button('mxgot '+id+(p.source==='lium'?' '+p.net:''),T('Confirm that it arrived','确认已到账'),T('It arrived','确认到账'),'inspect primary'):''}${button('mxedit '+id,T('Change this payout','修改这笔付款'),T('Change','修改'),'inspect')}${p.source==='lium'?'':button('mxdrop '+id,T('Remove this record','删除这条记录'),T('Remove','删除'),'link quiet')}</div>`:''}`,true,'payout')
}
// The owner's word that payouts of Lium's ledger arrived: all that wait, each with its tick and the amount it shows. was: what the
// sheet showed ticked before (id, amount), where it is drawn again because the ledger has moved on: only those keep their tick.
function payGot(was=null){
 const b=payBook(),list=b.ok?b.c.payouts.filter(p=>p.status==='sent'&&p.source==='lium').slice(0,500):[]
 if(!list.length||readOnly())return $('#gotform')&&$('#modal').close()
 modal(T('Did these payouts arrive?','这些付款都到账了吗？'),`<p class="scopeline"><b>${wholeSay()}</b></p><p>${T('Look in your wallet or at your exchange first, and untick what is not there. Each is kept as received on the day Lium sent it, and can be changed later.','请先看一眼你的钱包或交易所，没收到的取消勾选。到账日期按 Lium 的发出日期记，之后可以逐笔修改。')}</p><p class="dnote">${T('Confirming says that the money arrived. It settles no billing day and no reward.','确认到账只表示钱已收到，不会把任何账单日或奖励标为已结算。')}</p>
 <form id="gotform"><div class="gots">${list.map(p=>`<label class="mrow got"><input type="checkbox" name="mx-g" value="${e(p.id)}" data-net="${p.net}"${!was||was.get(p.id)===p.net?' checked':''}><span>${dword(p.sent)}${accTag(p.account)?` <small class="muted">${accTag(p.account)}</small>`:''}</span><b>${um(p.net)}</b></label>`).join('')}</div>
 <p id="mx-error" class="orange" hidden></p><div class="row acts"><button type="submit" class="inspect primary">${T('Yes, they arrived','确认已到账')}</button></div></form>`,false,'payout')
}
async function gotSend(){
 const set=[...document.querySelectorAll('#gotform input:checked')].map(x=>[x.value,+x.dataset.net])
 if(!set.length)return say2(T('Nothing is ticked.','还没有勾选任何付款。'))
 const r=await cashSend({op:'got',payouts:set})
 if(!r){const said=$('#mx-error')?.textContent;await askCash(true);if($('#modal').open&&$('#gotform')){payGot(new Map(set));say2(said||'')}return}
 $('#modal').close()
 toast(T(`Confirmed as received: ${r.confirmed}`,`已确认 ${r.confirmed} 笔付款到账。`))
}
// A CSV statement: read on this device, shown first, sent only on Import.
const SKIP=()=>({date:T('no date','没有日期'),date_order:T('day and month unclear','日月顺序不明'),amount:T('no amount','没有金额'),kind:T('not a deposit','不是入账'),status:T('not completed','未完成'),limit:T('over 500 lines','超过 500 行')})
function payImport(){
 const d=payDraft?.csv?payDraft:null,r=d?R.readCsv(d.csv,{monthFirst:d.mf??null}):null
 const view=!r?'':!r.columns?`<p class="orange">${T('No heading with a date and an amount was found in this file.','这个文件里没有找到包含日期和金额的表头。')}</p>`:`${r.ambiguous?`<fieldset class="mf"><legend>${T('Dates such as 03/04 in this file mean','这个文件里 03/04 这样的日期是指')}</legend><label><input type="radio" name="mx-mf" value="1"${d.mf===true?' checked':''}>${T('month/day','月/日')}</label><label><input type="radio" name="mx-mf" value="0"${d.mf===false?' checked':''}>${T('day/month','日/月')}</label></fieldset>`:''}
  <h4>${T(`${r.rows.length} payouts found`,`找到 ${r.rows.length} 笔付款`)}</h4>${r.rows.slice(0,6).map(x=>`<div class="kv"><span>${dword(x.date)}${x.tx?` <code>${e(shortTx(x.tx))}</code>`:''}</span><b>${um(x.net??x.gross)}${N(x.fee)?` <small class="muted">${T(`fee ${um(x.fee)}`,`手续费 ${um(x.fee)}`)}</small>`:''}</b></div>`).join('')}${r.rows.length>6?`<p class="dnote">${T(`and ${r.rows.length-6} more`,`另有 ${r.rows.length-6} 笔`)}</p>`:''}
  ${r.skipped.length?`<p class="dnote">${T(`${r.skipped.length} lines left out: `,`跳过 ${r.skipped.length} 行：`)}${[...new Set(r.skipped.map(s=>SKIP()[s.why]))].join(cjk()?'、':', ')}</p>`:''}`
 if(d)d.rows=r.rows
 modal(T('Import a CSV statement','导入 CSV 账单'),`<p>${T('A statement from your wallet, your exchange or Lium, with a date and an amount in each line. It is read on this device. A payout already on record is not added twice.','钱包、交易所或 Lium 的账单，每行有日期和金额即可。文件只在这台设备上读取；已有记录的付款不会重复添加。')}</p>
 <form id="payimport">${accField(d?.account)}<label for="mx-file">${T('CSV file','CSV 文件')}<input id="mx-file" type="file" accept=".csv,text/csv,text/plain"></label><label for="mx-imethod">${T('Method','方式')}<select id="mx-imethod">${optList(METHODS(),d?.method||payBook().c?.prefs?.method||'usdt_eth')}</select></label>${view}
 <div class="row acts"><button type="submit" class="inspect primary"${r?.rows.length?'':' disabled'}>${r?.rows.length?T(`Import ${r.rows.length} payouts`,`导入 ${r.rows.length} 笔付款`):T('Import','导入')}</button></div></form>`,true,'payimport')
}
async function importSend(){
 // A line that names only the amount before the fee says what was sent, not what arrived.
 const to=accSent(),rows=(payDraft?.rows||[]).map(r=>({method:$('#mx-imethod').value,...(N(r.net)||N(r.gross)&&N(r.fee)?{status:'received',sent:null,received:r.date}:{status:'sent',sent:r.date,received:null}),gross:r.gross,fee:r.fee,net:r.net,tx:r.tx,note:null}))
 let added=0,same=0,got=0
 for(let i=0;i<rows.length;i+=50){const r=await cashSend({op:'import',rows:rows.slice(i,i+50),...to});if(!r){if(added+same+got)toast(T('Not every line went in. Import the file again: what is on record already is left out.','有些行没有导入。请再导入一次同一个文件，已有记录的会自动跳过。'),'orange');return}added+=r.added||0;same+=r.same||0;got+=r.confirmed||0}
 payDraft=null
 $('#modal').close()
 toast((got?T(`Confirmed as received: ${got}`,`已确认 ${got} 笔付款到账`)+' · ':'')+(got&&!added&&!same?'':T(`${added} payouts added${same?', '+same+' were on record already':''}`,`已添加 ${added} 笔付款${same?'，'+same+' 笔已有记录':''}`)))
}
// ---- Settings, and PRO's notices, history, support text and report ----
function payPrefs(){
 const b=payBook(),p=b.c?.prefs,pro=b.c?.plan==='pro'
 if(!p)return
 const fee=p.fees?.[p.method],fr=R.feeRate(b.c.payouts,p.method,fee),n=(id,name,v)=>`<label for="${id}">${name}<input id="${id}" inputmode="numeric" value="${v}"></label>`
 const chan=(k,name,ph,tip)=>{const c=b.c.channels?.[k];return `<div class="chan"><b>${name}</b>${c?`<span class="muted">${e(c.hint)}</span>${button('mxchoff '+k,T('Turn this off','关闭'),T('Turn off','关闭'),'link quiet')}`:`<input id="mx-ch-${k}" autocomplete="off" spellcheck="false" placeholder="${ph}"${pro&&b.c.sealed?'':' disabled'}>${button('mxchon '+k,T('Turn this on','开启'),T('Turn on','开启'),'link',pro&&b.c.sealed?'':' disabled')}`}<small>${tip}</small></div>`}
 modal(T('Payout and reminder settings','付款与提醒设置'),`<form id="prefform"><h4>${T('How Lium pays you','Lium 付款方式')}</h4><div class="two"><label for="mx-pm">${T('Method','方式')}<select id="mx-pm">${optList(METHODS(),p.method)}</select></label>
  <label for="mx-fee2">${T('Fee, if you know it (%)','手续费，知道的话（%）')}<input id="mx-fee2" inputmode="decimal" placeholder="${N(fr.rate)?+(fr.rate*100).toFixed(2):''}" value="${N(fee)?+(fee*100).toFixed(3):''}"></label></div>
  <p class="dnote" id="mx-fnote">${fr.from==='records'?T(`Used now: ${+(fr.rate*100).toFixed(2)}%, the average of ${fr.n} payouts on record.`,`当前使用：${+(fr.rate*100).toFixed(2)}%，来自 ${fr.n} 笔付款记录的平均值。`):fr.from==='published'?T(`Used now: ${+(fr.rate*100).toFixed(2)}%, as Lium publishes for this method. Fees on your payout records replace it.`,`当前使用：${+(fr.rate*100).toFixed(2)}%，按 Lium 对这种方式公布的费率；你的付款记录里有手续费后会以记录为准。`):fr.from==='set'?T(`Used now: ${+(fr.rate*100).toFixed(2)}%, as you set it.`,`当前使用：${+(fr.rate*100).toFixed(2)}%，按你的设置。`):T('Not known: no fee is taken off the estimates.','未知：估算里不扣手续费。')}</p>
  <h4>${T('When to remind me (hours after the day ended)','什么时候提醒（账单日结束后的小时数）')}</h4><div class="two four">${n('mx-r1',T('Long wait','等待较长'),p.rules.long)}${n('mx-r2',T('Worth a check','建议检查'),p.rules.check)}${n('mx-r3',T('Remind again','重点提醒'),p.rules.alert)}${n('mx-r4',T('Sent, not received','已发出未到账'),p.rules.receipt)}</div>
  <p id="mx-error" class="orange" hidden></p><div class="row acts"><button type="submit" class="inspect primary">${T('Save','保存')}</button></div></form>
  <h4>${T('Notices','通知')} ${proTag}</h4><p class="dnote">${!pro?T('With PRO the ledger is watched in the background and you are told once when something needs a check, also while this page is closed.','PRO 会在后台持续核对账本，有需要核对的情况时通知你一次，不打开页面也能收到。'):!b.c.sealed?T('Notices are not set up on the service yet.','服务端还没有配置通知。'):T('Each finding is sent once. The text has the days and the sum, never a machine name, an address or a wallet.','每个问题只通知一次。内容只有日期和金额，不含机器名、地址或钱包。')}</p>
  ${chan('email',T('E-mail','邮件'),T('the address you sign in with','登录用的邮箱'),T('Only to the address you sign in with.','只能发到你登录用的邮箱。'))}${chan('discord','Discord','https://discord.com/api/webhooks/…',T('A webhook of your own channel.','你自己频道的 Webhook 地址。'))}${chan('telegram','Telegram','123456:ABC…|123456789',T('Bot token, a vertical bar, then the chat ID.','机器人令牌、竖线，再加聊天 ID。'))}`,true,'payprefs')
}
// Another method has a fee of its own: the one typed for the method before is not carried over.
function prefMethod(m){
 const b=payBook(),p=b.c.prefs,own=p.fees?.[m],fr=R.feeRate(b.c.payouts,m,own),box=$('#mx-fee2')
 box.value=N(own)?+(own*100).toFixed(3):''
 box.placeholder=N(fr.rate)?+(fr.rate*100).toFixed(2):''
 $('#mx-fnote').hidden=m!==p.method
}
async function prefSave(){
 const v=id=>$('#'+id).value.trim(),int=id=>/^\d{1,3}$/.test(v(id))?+v(id):NaN,rules={long:int('mx-r1'),check:int('mx-r2'),alert:int('mx-r3'),receipt:int('mx-r4')},p=payBook().c.prefs,m=v('mx-pm'),fees={...p.fees},f=v('mx-fee2')
 if(!Object.values(rules).every(x=>x>=12&&x<=720)||!(rules.long<rules.check&&rules.check<rules.alert))return say2(T('Hours from 12 to 720, each step longer than the one before.','小时数在 12 到 720 之间，并且逐级增大。'))
 if(f&&!(+f>=0&&+f<=50))return say2(T('The fee is a percentage from 0 to 50.','手续费是 0 到 50 之间的百分数。'))
 if(f)fees[m]=+(+f/100).toFixed(5);else delete fees[m]
 if(await cashSend({op:'prefs',prefs:{rules,method:m,fees,lang:lng}})){$('#modal').close();toast(T('Saved.','已保存。'))}
}
const proOnly=()=>modal(T('A PRO feature','PRO 功能'),`<p>${T('Every amount, every state and everything that needs a check stay free. PRO saves you the work: background checks, notices, the settlement history, a ready support message and the full report.','所有金额、状态和需要核对的项目都免费。PRO 帮你省时间：后台自动核对、通知、结算历史、现成的客服消息和完整报告。')}</p>`)
async function openTicket(){
 if(payBook().c?.plan!=='pro')return proOnly()
 const r=await cashSend({op:'ticket',keys:openFinds().map(f=>[f.account,f.key])})
 if(!r)return
 if(!r.text)return toast(T('Nothing needs a check.','没有需要核对的项目。'))
 modal(T('Message to Lium\'s support','给 Lium 客服的消息'),`<p>${T('Written from the ledger\'s own figures, in English. Read it, change what you like, and send it yourself: nothing is sent from here.','按账本数字生成的英文消息。请先看一遍，可以修改，然后由你自己发送：这里不会自动发出任何内容。')}</p><textarea id="mx-ticket" rows="14" spellcheck="false">${e(r.text)}</textarea>
 <div class="row acts">${button('mxcopy',T('Copy to clipboard','复制到剪贴板'),T('Copy to clipboard','复制到剪贴板'),'inspect primary')}</div>`,true,'ticket')
}
function openHistory(){
 const b=payBook()
 if(b.c?.plan!=='pro')return proOnly()
 const w=x=>{const d=x.day?dword(x.day):'',v=N(x.usd)?um(Math.abs(x.usd)):'',k=x.part?kindName(x.part):''
  return ({settled:T(`${d}: ${k} settled, ${v}`,`${d}：${k}已结算，${v}`)+(N(x.data?.hours)?' · '+T(`${x.data.hours} h after the day ended`,`账单日结束后 ${x.data.hours} 小时`):''),reopened:T(`${d}: ${k} open again`,`${d}：${k}重新变为待结算`),dropped:T(`${d}: left the pending list, no booked entry seen`,`${d}：离开待结算清单，未见入账记录`),
   corrected:T(`${d}: ${k} changed by ${x.usd<0?'−':'+'}${v}`,`${d}：${k}变动 ${x.usd<0?'−':'+'}${v}`),raised:T(`${d}: raised for a check, ${v}`,`${d}：提醒核对，${v}`),closed:T(`${d}: resolved by itself`,`${d}：已自行恢复`),
   payout_added:x.data?.source==='lium'?T(`Lium sent a payout, ${v}`,`Lium 发出付款，${v}`):T(`Payout added, ${v}`,`添加付款，${v}`),payout_got:T(`Payout confirmed as received, ${v}`,`确认到账，${v}`),payout_changed:T(`Payout changed, ${v}`,`修改付款，${v}`),payout_removed:T(`Payout removed, ${v}`,`删除付款，${v}`),matched:x.data?.made==='owner'?T(`You chose the days of a payout, ${v}`,`你选择了付款对应的日子，${v}`):T(`Days a payout may be for were found by its amount, unverified, ${v}`,`按金额找到付款可能对应的日子，待核实，${v}`),unmatched:T('A match was undone','取消了一次对应')})[x.kind]||''}
 const list=(b.c.events||[]).map(x=>[x.at,w(x)]).filter(x=>x[1])
 modal(T('Settlement history','结算记录'),`${list.length?`<div class="hist">${list.map(([at,t])=>`<div><small>${stamp(at,true)}</small><span>${t}</span></div>`).join('')}</div>`:`<p>${T('Nothing has changed since tracking began.','开始跟踪以来还没有变化。')}</p>`}<div class="row acts">${button('mxreport',T('Full report as CSV: states, hours to settle and matches','完整报告 CSV：状态、结算用时和对应付款'),I('download',14)+T('Full report (CSV)','完整报告（CSV）'),'inspect')}</div>`,true,'history')
}
// ---- What a press does. true: it was one of this part's ----
const cashPress=async k=>refocus(await cashDo(k))
function refocus(out){
 const box=$('#modal')
 // A sheet that was drawn anew, or one opened from another, took the pressed button away: the keyboard goes on in the new one.
 if(box.open&&!box.contains(document.activeElement))box.querySelector('button,a[href],input,select')?.focus({preventScroll:true})
 return out
}
async function cashDo(k){
 const [act,arg]=[k.split(' ')[0],k.slice(k.indexOf(' ')+1)],box=$('#modal'),keys=list=>list.map(f=>[f.account,f.key])
 if(k.startsWith('mxpick-')||k==='mxmore'){
  if(k==='mxmore')payMore=!payMore
  else dayPick=k.slice(7)
  return answer(false)
 }
 if(k==='mxhosts'||k.startsWith('mxopen-')){
  if(k==='mxhosts'){hostsOut=!daysOut();hostsSet=true;dayTurned.clear()}
  else{const d=k.slice(7);hostsOut=outBase();hostsSet=true;dayTurned.has(d)?dayTurned.delete(d):dayTurned.add(d)}
  return answer(false)
 }
 if(k.startsWith('mxday-'))return openBillDay(...k.slice(6).split(' '))
 if(k.startsWith('mxpay-'))return openPayout(k.slice(6))
 if(k==='mxchecks')return openChecks()
 if(k==='mxadd')return payForm()
 if(k==='mximport'){payDraft=null;return payImport()}
 if(k==='mxprefs')return payPrefs()
 if(k==='mxhistory')return openHistory()
 if(k==='mxticket')return openTicket()
 if(k==='mxcopy'){const t=$('#mx-ticket');return (navigator.clipboard?navigator.clipboard.writeText(t.value):Promise.reject()).then(()=>toast(T('Copied','已复制')),()=>{t.select();toast(T('Could not copy. Select the text and copy it by hand.','没能复制，请手动选中文字再复制。'),'orange')})}
 if(k==='mxreport'){const r=await cashSend({op:'report'});if(r?.rows)download('stelux-settlement-report-'+day(data.time)+'.csv',r.rows);return}
 if(k==='mxread'||k==='mxsnooze'){if(await cashSend({op:'alert',do:k.slice(2),keys:keys(newFinds()),days:3}))toast(k==='mxread'?T('Marked as read. It stays under Earnings until it is resolved.','已标记为已读。恢复正常前，收益页仍会显示。'):T('You will be reminded in 3 days.','3 天后再提醒你。'));return}
 if(act==='mxf-ignore'||act==='mxf-restore'){if(await cashSend({op:'alert',do:act.slice(4),keys:[[arg.split(' ')[0],arg.slice(arg.indexOf(' ')+1)]]}))openChecks();return}
 if(act==='mxcand'){const c=payDraft?.cands?.[+arg],id=payDraft?.id;if(c&&await cashSend({op:'match',payout:id,parts:c.parts.map(({day,part})=>({day,part}))}))openPayout(id);return}
 // The owner's word that a payment is for the days its amount pointed to: from then on they are the days they chose.
 if(act==='mxmine'){const l=cashNow()?.allocations.filter(l=>l.payout===arg)||[];if(l.length&&await cashSend({op:'match',payout:arg,parts:l.map(({day,part})=>({day,part}))}))openPayout(arg);return}
 if(act==='mxunmatch'){if(await cashSend({op:'unmatch',payout:arg}))openPayout(arg);return}
 if(act==='mxedit'){const p=cash.payouts.find(x=>x.id===arg);return p&&payForm(p)}
 if(k==='mxgotall')return payGot()
 // Lium's own payout: confirmed with the amount the sheet shows. Where the ledger has moved on since, the sheet is drawn again.
 if(act==='mxgot'&&arg.includes(' ')){const [id,net]=arg.split(' ');if(!await cashSend({op:'got',payouts:[[id,+net]]}))await askCash(true);return openPayout(id)}
 if(act==='mxgot'){const p=cash.payouts.find(x=>x.id===arg);return p&&payForm({...p,status:'received',received:p.received||day(data.time)})}
 if(act==='mxdrop')return modal(T('Remove this record?','删除这条记录？'),`<p>${T('The record and its match to days are taken away. Lium\'s ledger is not touched.','会删除这条记录和它对应的日子，不影响 Lium 的账本。')}</p><div class="row acts">${button('mxdropyes '+arg,T('Remove this record','删除这条记录'),T('Remove','删除'),'inspect primary')}${button('mxpay-'+arg,T('Keep it','保留'),T('Keep it','保留'),'link')}</div>`)
 if(act==='mxdropyes'){if(await cashSend({op:'remove',payout:arg})){box.close();toast(T('Removed.','已删除。'))}return}
 if(act==='mxchon'||act==='mxchoff'){const on=act==='mxchon',to=on?$('#mx-ch-'+arg)?.value.trim():null;if(on&&!to)return;if(await cashSend(on?{op:'channel',kind:arg,to}:{op:'channel',kind:arg,off:true}))payPrefs()}
}
async function matchSend(){
 const id=payDraft?.id,parts=[...document.querySelectorAll('#matchform input:checked')].flatMap(x=>{const [d,k]=x.value.split(' ');return (k==='rent'?['rent','adj']:['idle','extra']).map(part=>({day:d,part}))})
 if(parts.length&&await cashSend({op:'match',payout:id,parts})){openPayout(id);refocus()}
}
const matchSum=()=>{const s=$('#mx-msum'),v=sum([...document.querySelectorAll('#matchform input:checked')],x=>+x.dataset.v),want=payDraft?.want;if(!s)return;s.textContent=um(v);$('#mx-mover').hidden=!(N(want)&&v>want*1.006+20000)}
// ---- The demo's own ledger and payments: made up, kept for the visit ----
function demoCash(){
 const led=data.hosts.flatMap(h=>h.ledger||[]),dates=[...new Set(led.map(r=>r.date))].sort(),n=dates.length,today=dates[n-1],m=v=>R.micro(v)
 const days=dates.map(d=>{const rs=led.filter(r=>r.date===d),s=k=>rs.some(r=>N(r[k]))?m(sum(rs,r=>r[k])):null,open=rs.some(r=>r.pending)?1:0;return [d,s('rent'),s('idle'),s('extra'),0,rs.filter(r=>r.pending&&r.node!==false).length,0,2,open,d===today?1:0]})
 const at=data.time-240,id='demo',row=i=>days[n-1-i],put=(payout,i,parts)=>parts.map(part=>({payout,account:id,day:row(i)[0],part,usd:row(i)[1+PK.indexOf(part)],made:'auto'}))
 const pay=(key,when,parts,status)=>{const gross=sum(parts,l=>l.usd),fee=Math.round(gross*.05);return {id:key,account:id,source:'lium',method:'usdt_eth',status,sent:when,received:status==='received'?when:null,gross,fee,net:gross-fee,tx:status==='sent'?null:'0x'+'5a3e91c07d24bf68'.split('').map((c,i)=>c+(key.charCodeAt(1)*7+i)%10).join(''),note:null,created:at}}
 const sets=[['p1',7,[...put('p1',9,['rent','idle','extra']),...put('p1',10,['idle','extra'])],'received'],['p2',5,[...put('p2',7,['rent']),...put('p2',8,['rent','idle','extra'])],'received'],['p3',3,put('p3',5,['rent']),'sent'],['p4',1,put('p4',3,['rent']),'sent']]
 const from=R.startOf(row(5)[0])+17.25*3600
 return {time:data.time,ready:true,plan:'pro',accounts:[{id,at,seen:at,from:dates[0],to:today,idleUsd:null,rentUsd:null,life:[null,null,null,null],days,book:days.filter(d=>!d[8]&&!d[9]).flatMap(d=>[[d[0],'rental_share',d[1]||0],[d[0],'emission_share',(d[2]||0)+(d[3]||0)]]),adj:[],done:[]}],
  payouts:sets.map(([k,i,l,s])=>pay(k,row(i)[0],l,s)).reverse(),allocations:sets.flatMap(s=>s[2].map(l=>({...l,made:s[0]==='p1'?'owner':'auto'}))),alerts:[],prefs:{method:'usdt_eth',lang:'en',rules:{...R.RULES},fees:{}},channels:{},sealed:false,sources:{manual:true,csv:true,lium:true,wallet:false},
  notices:[{id:'demo',from,to:from+16*3600,kind:'no_reports',source:T('Sample notice','示例说明'),told:data.time-50000}],
  events:[{account:id,at:data.time-9000,kind:'settled',day:row(2)[0],part:'idle',usd:row(2)[2],data:{hours:31}},{account:id,at:data.time-90000,kind:'settled',day:row(3)[0],part:'idle',usd:row(3)[2],data:{hours:29}}]}
}
function demoAct(v){
 const c=cashNow(),b=payBook(),x=b.accounts[0],days=[...x.days.values()],find=id=>c.payouts.find(p=>p.id===id),put=(p,parts,made)=>{c.allocations=c.allocations.filter(l=>l.payout!==p.id).concat(parts.map(q=>({payout:p.id,account:'demo',day:q.day,part:q.part,usd:q.usd,made})))}
 const fill=r=>{const p={...r};if(p.net===null&&N(p.gross)&&N(p.fee))p.net=p.gross-p.fee;if(p.gross===null&&N(p.net)&&N(p.fee))p.gross=p.net+p.fee;return p},auto=p=>{if(p.status==='failed')return;const s=R.suggest(p,days,c.allocations,b.rate(p));if(s.only)put(p,s.only.parts,'auto')}
 // As the service does it: a record about a payout Lium has named confirms that one, others are added once.
 const add=(list,source)=>{
  const rows=list.map(fill),out={added:0,same:0,confirmed:0},gone=new Set(),has=r=>c.payouts.some(q=>q.source!=='lium'&&(r.tx?q.tx===r.tx:q.net===r.net&&(q.received||q.sent)===(r.received||r.sent)))
  for(const {p,rows:at,fits} of R.pairUp(rows,c.payouts,{skip:has})){
   const l=at.map(i=>rows[i]);at.forEach(i=>gone.add(i))
   if(fits&&p.status==='sent'&&l.every(r=>r.status==='received')){Object.assign(p,{status:'received',received:l.map(r=>r.received).sort().at(-1),net:sum(l,r=>r.net),tx:l.find(r=>r.tx)?.tx||null});out.confirmed++}else out.same+=at.length
  }
  rows.forEach((r,i)=>{if(gone.has(i))return;if(has(r))return void out.same++;const p={...r,id:'d'+Math.random().toString(16).slice(2,10),account:'demo',source,created:data.time};c.payouts.unshift(p);auto(p);out.added++})
  c.payouts.sort((p,q)=>(q.received||q.sent)<(p.received||p.sent)?-1:1)
  return out
 }
 let out={}
 if(v.op==='add')out=add([v.row],'manual')
 else if(v.op==='import')out=add(v.rows,'csv')
 else if(v.op==='edit'){const p=find(v.payout),r=fill(v.row);if(p.source==='lium'){Object.assign(r,{sent:p.sent,gross:p.gross,fee:p.fee});if(r.status!=='received')Object.assign(r,{received:null,net:p.gross-p.fee})}Object.assign(p,r);if(p.status==='failed'||!c.allocations.some(l=>l.payout===p.id&&l.made==='owner')){put(p,[],'auto');auto(p)}}
 else if(v.op==='remove'){c.payouts=c.payouts.filter(p=>p.id!==v.payout);c.allocations=c.allocations.filter(l=>l.payout!==v.payout)}
 else if(v.op==='got'){const l=c.payouts.filter(p=>p.status==='sent'&&v.payouts.some(([id,net])=>id===p.id&&net===p.net));l.forEach(p=>Object.assign(p,{status:'received',received:p.sent}));out={confirmed:l.length}}
 else if(v.op==='unmatch')c.allocations=c.allocations.filter(l=>l.payout!==v.payout)
 else if(v.op==='match'){const by=R.allocated(c.allocations.filter(l=>l.payout!==v.payout));const to=find(v.payout);put(to,R.cover(to,v.parts.map(q=>{const p=x.days.get(q.day)?.parts[q.part];return {...q,usd:p&&done(p)?(p.usd||0)-(by.get(q.day+' '+q.part)||0):0}}).filter(q=>q.usd),b.rate(to)),'owner')}
 else if(v.op==='prefs')c.prefs=v.prefs
 else if(v.op==='alert')for(const [,key] of v.keys){let a=c.alerts.find(a=>a.key===key);if(!a)c.alerts.push(a={account:'demo',key,first:data.time,closed:null,read:null,snooze:null,ignored:null});Object.assign(a,v.do==='read'?{read:data.time}:v.do==='snooze'?{snooze:data.time+v.days*86400}:v.do==='ignore'?{ignored:data.time}:{read:null,snooze:null,ignored:null})}
 else if(v.op==='ticket')return {text:R.ticket(openFinds(),c.payouts)}
 else if(v.op==='report')return {rows:[['utc_day','rental_usd','idle_usd','extra_usd','booked_usd','pending_usd','status'],...days.slice().reverse().map(d=>[d.day,...['rent','idle','extra'].map(k=>((d.parts[k].usd||0)/1e6).toFixed(6)),(d.booked/1e6).toFixed(6),(d.pending/1e6).toFixed(6),d.status])]}
 else if(v.op==='channel'){toast(T('Sample data: notices are not sent from the demo.','示例数据：演示版不会发送通知。'),'gray');return null}
 payKept=null
 takeFee(c)
 return {...out,money:c}
}
// A day sheet's figures by source, each in full (≈ where estimated). Rent and idle pay always; rented extra and adjustments only
// where there is some (UX-18: no rows of zero). Rented extra on a day Lium has not settled, with nothing to estimate it from yet,
// is not zero: it says so (word: the day's state, pendingWord()).
const sources=(t,ls,est,word)=>heads().map((h,i)=>{
 const k=fields[i],open=i===2&&ls.some(l=>l.open)
 if(i>=2&&t[k]===0&&!(i<3&&est(k)))return open?kv(h,word):''
 return kv(h,money(t[k],est(k),{ls,k:[k]},sum(ls,l=>l[k])))
}).join('')
// The sheet behind a day of the chart: the day on the viewer's clock, its figures by source in full (≈ where estimated), what of
// it Lium has booked, and the UTC billing days it takes money from.
function openDay(n){
 const d=series()[n]
 if(!d)return
 const t=tot(d.lines),est=k=>t['e'+k]!==0
 modal((d.today?T('Today','今天'):d.date)+T(' · your time',' · 本地时间')+(d.today?T(' · so far',' · 未结束'):openWord(d,' · ')),d.lines.length?sources(t,d.lines,est,pendingWord(d.utc))
  +kv('',usd(t.rec/100),'recorded')+(N(t.net)?kv(T('Net after fee and power','扣手续费和电费后净收益'),money(t.net,d.approx||d.lines.some(l=>!l.costWhole||l.costOwn))):'')
  +`<p class="dnote">${T(`From Lium's UTC billing days ${d.utc.join(', ')}: each day's money is placed in the hours it belongs to (rent by rented minutes, idle pay by idle minutes, adjustments evenly).`,`取自 Lium 的 UTC 账单日 ${d.utc.join('、')}：每天的金额按它所属的时段计入（租金按出租分钟，空闲补助按空闲分钟，调整项平均）。`)}${t.est?' '+estNote([d]):''}</p>`
  :`<p>${T('No ledger entry on this date','当天无账单记录')}</p>`)
}
// The per-GPU rows of the chosen days (every month in the monthly view) for the chosen host. A card no host reports any more
// (a swapped card) once its last day is older than the hide setting, and the cards of a hidden host, are left out: of the cards,
// the table and its CSV file. The host ledger keeps their money. left: how many cards were left out. null without a history.
// gone: whether a card ({host, id}) is left out.
function cardRows(days){
 const g=cardHistory(),monthly=by==='month'&&!!g?.months
 if(!g)return null
 const mine=r=>host===-1||r.host===host,key=r=>r.host+'/'+r.id
 const from=days[0].utc?.[0]||days[0].date,to=days.at(-1).utc?.at(-1)||days.at(-1).date
 const all=monthly?g.months.filter(mine):g.days.filter(r=>mine(r)&&r.date>=from&&r.date<=to)
 const present=new Set(data.hosts.flatMap((h,i)=>h.cards.map(c=>i+'/'+c.id))),seen=new Map(),cut=day(data.time-Math.max(hideAfter,0)*3600)
 for(const r of g.days)if(r.date>(seen.get(key(r))||''))seen.set(key(r),r.date)
 // A card no host reports any more is listed only when chosen (withGone, owner 2026-12-18; before, a swapped-out card stayed
 // while it had money in these days). The cards of a hidden host are left out as before.
 const off=r=>hideAfter>=0&&host===-1&&!showAll&&hidden(data.hosts[r.host]||{issues:['stale']})
 // Only a host that lists its cards can have left one out: a host that has stopped reporting lists none, and its cards are not
 // offline GPUs (they are the hidden host's, above, or shown as before while it is not hidden).
 const old=r=>!!data.hosts[r.host]?.cards?.length&&!present.has(key(r))
 const hide=r=>off(r)||old(r)&&!withGone
 // The GPU models of the cards this section can show, in host order, each with how many (owner, 2026-12-20: a filter to go straight
 // to one model). A model chosen before that is not among them now (another host chosen) counts as all.
 const names=new Map(),counts=new Map()
 for(const r of [...g.days,...(g.months||[])])if(r.name&&!names.has(key(r)))names.set(key(r),r.name)
 const nameOf=r=>names.get(key(r))||data.hosts[r.host]?.cards?.find(c=>c.id===r.id)?.name||data.hosts[r.host]?.model||''
 // By day the GPUs are those of the day rows and those of the lines above them (today before its first row is written).
 const lines=monthly?[]:days.flatMap(d=>d.lines||[]).filter(l=>l.id!==null&&mine({host:l.i})).map(l=>({host:l.i,id:l.id,name:l.name,label:l.label}))
 for(const r of lines)if(r.name&&!names.has(key(r)))names.set(key(r),r.name)
 const ids=new Map([...lines,...all].filter(r=>!hide(r)).map(r=>[key(r),r]))
 for(const r of [...ids.values()].sort((a,b)=>a.host-b.host)){const m=nameOf(r);if(m)counts.set(m,(counts.get(m)||0)+1)}
 const models=[...counts],model=models.some(([m])=>m===gcModel)?gcModel:''
 const gone=r=>hide(r)||!!model&&nameOf(r)!==model
 const past=new Set(all.filter(r=>old(r)&&!off(r)).map(key)).size
 return {g,monthly,rows:all.filter(r=>!gone(r)),left:new Set(all.filter(off).map(key)).size,past,gone,old:r=>old(r)&&!off(r),models,model,cards:[...ids.values()].filter(r=>!gone(r))}
}
// The per-GPU heading's 更多 menu (owner, 2026-12-19): the table's CSV, and, while the chosen days have a card no host reports any
// more, the choice to list those cards (off by default) with how many. The button is marked while they are listed.
const DOTS='<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>'
const moreButton=(n,kind='cards')=>{const name=n&&withGone?T(`More · ${n} offline GPU${n>1?'s':''} ${kind==='cards'?'listed':'counted'}`,`更多 · 已${kind==='cards'?'列出':'计入'} ${n} 张已下线的显卡`):T('More','更多')
 return button('pm'+kind,name,DOTS+`<span>${T('More','更多')}</span>`+CARET,'pmbtn more'+(n&&withGone?' ranged':''),` aria-label="${e(name)}" aria-haspopup="menu" aria-expanded="${pmAt?.kind===kind}" data-n="${n||0}"`)}
const pastTip=n=>n>1?T(`Count ${n} offline GPUs (no longer in a host) in the per-GPU table. The daily earnings and the overview always count them.`,`把 ${n} 张已下线的显卡（已不在主机里）计入每张显卡收益。每日收益和总览始终计入。`):T('Count 1 offline GPU (no longer in a host) in the per-GPU table. The daily earnings and the overview always count it.','把 1 张已下线的显卡（已不在主机里）计入每张显卡收益。每日收益和总览始终计入。')
// The per-GPU heading: its title with the view (按日/按月) beside it; on the right the days (daily view), the offline switch and CSV.
// The model menu (owner, 2026-12-20, like the hosts menu at the top): all models, or one, each with its number of GPUs.
const modelMenu=cr=>cr?.models?.length>1?`<select id="gcmodel" class="gcsel${cr.model?' on':''}" aria-label="${T('Filter GPU models','筛选显卡型号')}"><option value="">${T(`All models (${sum(cr.models,x=>x[1])})`,`全部型号（${sum(cr.models,x=>x[1])}）`)}</option>${cr.models.map(([m,n])=>`<option value="${e(m)}"${m===cr.model?' selected':''}>${e(m)} (${n})</option>`).join('')}</select>`:''
// The tiles' order: its button beside the model menu, its menu, and the sort itself. A figure chosen starts highest first (a name: A to
// Z); choosing it again turns it round. A tile that has no such figure comes last either way. Only the tiles follow it: the table
// under them keeps its own order, and no total changes.
const csortName=k=>({'':T('As reported','默认顺序'),income:T('Income','收入'),net:T('After fee and power','扣费后'),rent:T('Rental fees','租金'),idle:T('Idle pay','空闲补助'),time:T('Rented time','出租时长'),cost:T('Electricity','电费'),name:T('Name','名称')})[k]
function setCardSort(k){
 if(k==='none')k=''
 csort=csort.k===k&&k?{k,d:-csort.d}:{k,d:k==='name'?1:-1}
 try{localStorage.setItem('stelux-csort',csort.k?csort.k+':'+csort.d:'')}catch{}
}
const cardSortButton=n=>n>1||csort.k?button('pmgco',T('Sort','排序')+': '+csortName(csort.k),I('sortby',14)+`<span>${csort.k?csortName(csort.k):T('Sort','排序')}</span>${csort.k?`<i class="dir" aria-hidden="true">${csort.d>0?'↑':'↓'}</i>`:''}`+CARET,'pmbtn gf'+(csort.k?' ranged':''),` aria-label="${e(T('Sort','排序')+': '+csortName(csort.k))}" aria-haspopup="menu" aria-expanded="${pmAt?.kind==='gco'}"`):''
const cardSortMenu=()=>`<div class="pmlist pick" role="menu" aria-label="${e(T('Sort','排序'))}">${CSORTS.map(k=>`<button type="button" role="menuitemradio" aria-checked="${csort.k===k}" tabindex="${csort.k===k?0:-1}" data-act="co${k||'none'}"><span>${csortName(k)}</span>${csort.k===k&&k?`<small aria-hidden="true">${csort.d>0?'↑':'↓'}</small>`:''}</button>`).join('')}<small class="pmhead">${T('Choose one again to reverse it','再选一次可反向排序')}</small></div>`
function cardSorted(list,of){
 if(!csort.k)return list
 const rows=list.map((x,i)=>({x,i,v:of(x)[csort.k]}))
 if(csort.k==='name')return rows.sort((a,b)=>String(a.v).localeCompare(String(b.v),lng,{numeric:true})*csort.d||a.i-b.i).map(r=>r.x)
 return rows.sort((a,b)=>(N(a.v)?N(b.v)?(a.v-b.v)*csort.d:-1:N(b.v)?1:0)||a.i-b.i).map(r=>r.x)
}
function cardHead(g,monthly,past,cr){
 const view=g?.months?`<div class="toggle view" role="group" aria-label="${T('View','查看方式')}">${[['day',T('Daily','按日')],['month',T('Monthly','按月')]].map(([k,s])=>button('by'+k,s,s,monthly===(k==='month')?'on':'',pressed(monthly===(k==='month')))).join('')}</div>`:''
 return `<div class="spread"><div class="pctitle"><h2>${T('Per-GPU earnings','每张显卡收益')}${tipFor('split')}</h2>${view}</div><div class="row">${modelMenu(cr)}${g?cardSortButton(new Set((cr?.cards||cr?.rows||[]).map(r=>r.host+'/'+r.id)).size):''}${g&&!monthly?periods('cards'):''}${g?moreButton(past):''}</div></div>`
}
// The tiles as one row to page through: as many as fit side by side (3, 2 on a narrow window, 1 on a phone), the rest reached
// with the arrows at its sides (or a swipe), a page at a time, gliding. Dots under it say which page. The first tile shown is
// kept across redraws (gcAt). Right after a model is chosen the tiles come in one after another (gcAnim, once).
let gcModel='',gcAt=0,gcAnim=false
function gcTrack(tiles,n){
 const anim=gcAnim;gcAnim=false
 let i=0
 const html=tiles.replace(/<article class="gcard"/g,()=>`<article class="gcard" style="--i:${i++}"`)
 return `<div class="gcwrap${anim?' enter':''}" style="--n:${Math.max(1,n)}">${button('gcprev',T('Previous GPUs','上一页显卡'),I('back',18),'gcarrow prev',' disabled')}<div class="gcards" id="gctrack">${html}</div>${button('gcnext',T('Next GPUs','下一页显卡'),I('next',18),'gcarrow next',' disabled')}<div class="gcdots" id="gcdots" aria-hidden="true"></div></div>`
}
const gcStep=t=>{const a=t.children[0],b=t.children[1];return Math.abs(a?b?b.offsetLeft-a.offsetLeft:a.offsetWidth:1)||1}
// How far the row has moved, and moving it, in either writing direction (right to left the browser counts the other way).
const gcX=t=>Math.abs(t.scrollLeft),gcRtl=t=>getComputedStyle(t).direction==='rtl',gcPut=(t,x)=>{t.scrollLeft=gcRtl(t)?-x:x}
// Where tile i starts in the row (never past the row's end).
const gcLeft=(t,i)=>{const a=t.children[0],b=t.children[i];return a&&b?Math.min(t.scrollWidth-t.clientWidth,Math.abs(b.getBoundingClientRect().left-a.getBoundingClientRect().left)):0}
// An arrow glides the row itself, a frame at a time, with snapping off until it is there. The browser's own smooth scroll was cut
// short by a redraw in the middle of it (a press on a page whose readings are over a minute old asks for new ones at once), and
// the row stopped, or went back a page. This glide finds the row afresh each frame, so no redraw, in place or whole, stops it.
let gcGlide=null,gcLoop=0
function gcGo(to){
 gcAt=to
 const t=$('#gctrack')
 if(!t)return
 const from=gcX(t)
 if(calm.matches||Math.abs(gcLeft(t,to)-from)<2){gcStop();gcPut(t,gcLeft(t,to));return gcKeep()}
 gcGlide={from,to,at:performance.now(),ms:Math.round(Math.min(560,320+Math.abs(gcLeft(t,to)-from)*.25))}
 document.documentElement.classList.add('gcglide')
 if(!gcLoop)gcLoop=requestAnimationFrame(gcFrame)
 gcKeep()
}
function gcFrame(now){
 gcLoop=0
 const g=gcGlide,t=$('#gctrack')
 if(!g||!t)return gcStop()
 const k=Math.min(1,Math.max(0,(now-g.at)/g.ms)),end=gcLeft(t,g.to)
 gcPut(t,g.from+(end-g.from)*(1-(1-k)**3))
 if(k<1)gcLoop=requestAnimationFrame(gcFrame)
 else{gcStop();gcKeep()}
}
function gcStop(){cancelAnimationFrame(gcLoop);gcLoop=0;gcGlide=null;document.documentElement.classList.remove('gcglide')}
// After a redraw or a resize: back to the first tile shown before, without gliding; the arrows and dots follow the row as it moves.
// Only the reader's own paging (the arrows, a swipe, the wheel, the keys) changes which tile that is: a browser that moves the row
// by itself while the window changes size does not.
function gcKeep(){
 const t=$('#gctrack')
 if(!t)return
 const w=t.parentNode,want=gcLeft(t,Math.min(gcAt,Math.max(0,t.children.length-1)))
 if(!gcGlide&&Math.abs(gcX(t)-want)>2){t.style.scrollBehavior='auto';gcPut(t,want);t.style.scrollBehavior=''}
 const mark=()=>{
  // While an arrow's glide runs, the arrows and dots already show where it is going.
  const s=gcStep(t),max=t.scrollWidth-t.clientWidth,per=Math.max(1,Math.round((t.clientWidth+14)/s)),n=t.children.length,x=gcGlide?gcLeft(t,gcGlide.to):gcX(t)
  w.classList.toggle('paged',max>2)
  const [a,b]=w.querySelectorAll('.gcarrow')
  if(a)a.disabled=x<=2
  if(b)b.disabled=x>=max-2
  if(!gcGlide&&performance.now()<(t._by||0))gcAt=Math.round(gcX(t)/s)
  const pages=Math.ceil(n/per),at=x>=max-2?pages-1:Math.min(pages-1,Math.round(gcAt/per)),dots=w.querySelector('.gcdots')
  if(dots&&max>2){if(dots.children.length!==pages)dots.innerHTML='<i></i>'.repeat(pages);[...dots.children].forEach((d,k)=>d.classList.toggle('on',k===at))}
 }
 if(!t._on){
  t._on=1
  t.addEventListener('scroll',()=>{if(performance.now()<(t._by||0))t._by=performance.now()+400;cancelAnimationFrame(t._f);t._f=requestAnimationFrame(mark)},{passive:true})
  for(const k of ['pointerdown','touchstart','wheel','keydown'])t.addEventListener(k,()=>{t._by=performance.now()+1200;if(gcGlide)gcStop()},{passive:true})
 }
 mark()
}
addEventListener('resize',()=>{clearTimeout(gcKeep.t);gcKeep.t=setTimeout(gcKeep,120)})
// A card's name for the tables: its model and board.
const cardTitle=l=>{const m=l.name||l.h?.model||'',b=brand({label:l.label},m);return e(m)+(b?' · '+e(b):'')}
const cardOrder=(a,b)=>a.i-b.i||(x=>x<0?99:x)(a.h.cards.findIndex(c=>c.id===a.id))-(x=>x<0?99:x)(b.h.cards.findIndex(c=>c.id===b.id))||String(a.id).localeCompare(String(b.id))
// One card's UTC day as a 24-hour bar: rented and idle at the hours they happened (the activity record), the time with no record
// left as the track, and the rest of a day still running hatched.
// Each stretch carries its own tip (pointing at it shows when it was on both clocks, how long, and what it brought: rent or idle
// pay, its share of the card's electricity, and the net); the whole bar's tip says the day's totals. act: the row's own sheet, so a
// tap on the bar still opens the card's day.
function dayBar(l,w,act){
 const D0=w.from,end=D0+86400,at=x=>Math.min(100,Math.max(0,(x-D0)/864)),segs=[]
 for(const u of l.units)for(const [x,y,k] of u.runs){
  const s=k==='r'?'r':'l',p=segs.at(-1)
  if(p&&p.k===s&&x-p.y<=120)p.y=Math.max(p.y,y);else segs.push({x,y,k:s})
 }
 const place=(a,b)=>`left:${at(a).toFixed(2)}%;width:max(1px,calc(${(at(b)-at(a)).toFixed(2)}% - 2px))`
 const r=sum(segs.filter(s=>s.k==='r'),s=>s.y-s.x),i=sum(segs.filter(s=>s.k==='l'),s=>s.y-s.x),left=w.today?Math.max(0,end-data.time):0
 const say=(l.units.some(u=>u.recorded)?T(`Rented ${hrs(r)}, idle ${hrs(i)}`,`出租 ${hrs(r)}，空闲 ${hrs(i)}`):T('No hour-by-hour record','没有逐时记录'))+(w.today?T(`, ${hrs(data.time-D0)} of today so far`,`，今天已过 ${hrs(data.time-D0)}`):'')
 const utc=t=>t>=end?'24:00':new Date(t*1000).toISOString().slice(11,16),clk=t=>t>=end&&hhmm(t)==='00:00'?'24:00':hhmm(t)
 const when=(a,b)=>T(`${clk(a)}–${clk(b)} your time (UTC ${utc(a)}–${utc(b)})`,`本地 ${clk(a)}–${clk(b)}（UTC ${utc(a)}–${utc(b)}）`)+' · '+minutes(Math.round((b-a)/60))
 const estCost=estOf.cost(l),ap=x=>x?'≈ ':''
 const tell=s=>{
  let v=0,est=false,cost=0,known=!l.noCost
  for(const u of l.units){
   const p=piece(u,s.x,s.y)
   if(s.k==='r'){v+=p.rent+p.erent+p.extra+p.eextra;est||=p.erent+p.eextra>1e-9}
   else{v+=p.idle+p.eidle;est||=p.eidle>1e-9||!!u.open}
   const c=unitCost(u)
   if(N(c.cost))cost+=c.cost*costShare(u,s.x,s.y);else known=false
  }
  const h=(s.y-s.x)/3600,parts=[s.k==='r'?T('Rent ','租金 ')+ap(est)+usd(v):T('Idle pay ','补助 ')+ap(est)+usd(v)+(h>=.25&&v>0?T(` (${price(v/h)}/idle h)`,`（${price(v/h)}/空闲小时）`):'')]
  if(known)parts.push(T('power ','电费 ')+ap(estCost)+usd(cost),T('net ','净 ')+ap(est||estCost)+usd(v-cost))
  return when(s.x,s.y)+'\n'+parts.join(' · ')
 }
 const names={r:T('Rented','出租'),l:T('Idle (Pearl)','空闲（Pearl）')},da=act?` data-act="${e(act)}"`:''
 const rest=left?`<i class="todo" style="left:${at(data.time).toFixed(2)}%;right:0" data-name="${e(T('Rest of today','今天还没过去'))}" data-hint="${e(T(`UTC ${utc(data.time)}–24:00 · ${minutes(Math.round(left/60))} to go`,`UTC ${utc(data.time)}–24:00 · 还剩 ${minutes(Math.round(left/60))}`))}"${da}></i>`:''
 return `<div class="dbar" role="img" aria-label="${e(say)}" data-name="${e(w.date+' UTC')}" data-hint="${e(say)}"${da}>${segs.map(s=>`<i class="${s.k}" style="${place(s.x,s.y)}" data-name="${e(names[s.k])}" data-hint="${e(tell(s))}"${da}></i>`).join('')}${rest}</div>`
}
// Why a card has rent on a day with no rented minute on record: the time before its readings began (or a day without an hourly
// record), or, with the whole day on record, a rental settled on the next day.
function rentWhy(l){
 const u=l.units[0],first=u?.cover?.[0]?.[0]
 if(!u?.recorded)return {short:T('no hourly record','无逐时记录'),long:T('This day has no hour-by-hour record of the card (its record began later), so how long it was rented is not known. The rent is Lium\'s figure.','这一天没有这张卡的逐时记录（记录从之后才开始），所以不知道它出租了多久。租金是 Lium 账单的数字。')}
 if(u.G>3600)return {short:T('rented before readings','读数开始前出租'),long:T(`The readings of this card start at ${hhmm(first)} your time (${new Date(first*1000).toISOString().slice(11,16)} UTC) on this day. The rent is from a rental in the hours before that, which have no record.`,`这一天这张卡的读数从本地 ${hhmm(first)}（UTC ${new Date(first*1000).toISOString().slice(11,16)}）才开始。这笔租金来自之前没有记录的那几个小时里的出租。`)}
 return {short:T('earlier rental','前一日租约结算'),long:T('The card was not rented at any minute of this day, so this rent settles a rental that ran before it.','这一天这张卡没有一分钟在出租，所以这笔租金是之前那笔租约的结算。')}
}
// A card day's idle time as the tables show it: the idle time on record, or for a settled day without it, the idle hours its pay
// was counted over (idleHours). guess: the second.
function idleTime(l){
 if(l.is>=60||l.open)return {s:l.is,guess:false}
 const h=l.units.reduce((a,u)=>a+(u.r?idleHours(u.r,l.h.price).h:0),0)
 return {s:h*3600,guess:h>0}
}
// A card day's rented time as the tables show it: the minutes on record, or where those show none, the lease samples' (the two are
// separate records: a lease the samples saw is rented time even where the activity record missed it).
const rentSecs=l=>l.rs>=60?l.rs:l.units.reduce((a,u)=>a+(u.r&&N(u.r.rented)&&u.r.rented>0?u.r.rented:0),0)
// Which figures of a line hold an estimate (≈), and which parts do not apply ("—").
// The cost is estimated where any of its cents are (costEst): the metered hours of a day metered only in part are not (the present
// card's hours on the day of a card swap).
const estOf={rent:l=>l.c.erent!==0,idle:l=>l.c.eidle!==0||(l.open&&!!l.how.norate),extra:l=>l.c.eextra!==0,adj:l=>l.c.eadj!==0,cost:l=>l.costOwn||(N(l.c.costEst)?l.c.costEst>0:!l.costWhole)}
estOf.net=l=>l.c.soft||estOf.cost(l)||(l.open&&!!l.how.norate)
estOf.inc=l=>l.c.soft||(l.open&&!!l.how.norate)
const noRent=l=>!l.c.rent&&!l.rent&&rentSecs(l)<60&&!estOf.rent(l),noIdle=l=>!l.c.idle&&!l.idle&&idleTime(l).s<60&&!estOf.idle(l)
// The pay per idle hour a line shows: the rate an estimate used, or what the settled pay comes to per idle hour.
// The part of a line's idle time in hours for which Lium got no reports, in seconds: it pays nothing for them.
function blindSecs(l){
 const s=sum(l.units,u=>blindIdle(u))
 return s<900?0:Math.min(s,idleTime(l).s)
}
// What to read of such a day's idle pay: by the hours that were reported, and why the plain average is no rate.
const blindWhy=(l,all,blind)=>{const got=all-blind,v=l.c.idle/100
 return got>=3600?T(`Lium got no reports for ${hrs(blind)} of this card's idle time and pays nothing for them. Over the ${hrs(got)} with reports that is ${price(v/(got/3600))} an hour; averaged over all ${hrs(all)} it is ${price(v/(all/3600))}, which is not the card's normal rate.`,`这张卡有 ${hrs(blind)}的空闲时间 Lium 没收到上报，不发奖励。按有上报的 ${hrs(got)}算是每小时 ${price(v/(got/3600))}；平均到全部 ${hrs(all)}是每小时 ${price(v/(all/3600))}，不能当作正常单价。`):T('Lium pays idle hours that were reported. These hours count as zero and are not paid later, so they are not part of the pending amount.','Lium 只为有上报的空闲时间付奖励。这段时间按零计算，之后也不会补发，所以不包含在待结算金额里。')}
const idleRateShown=l=>{const t=idleTime(l);if(l.open&&l.how.rate&&!l.how.prelim)return l.how.rate.pay;return t.s>=3600?l.c.idle/100/(t.s/3600):null}
// The per-GPU table by UTC billing day (P12): a band per day with its totals under their columns, the day's cards under it. A
// card's line: its 24 hours as a bar, rental income (rent and its hours; the rented extra where the period has any), idle income
// (Pearl idle pay, its hours and its pay per idle hour), electricity, and the net. "—" where a part does not apply (no rental, a fully
// rented day). Estimates carry ≈ and a dashed tag. A tap opens the card's day, with what Lium booked. A phone gets a card per day.
function gpuLedger(days,gone){
 const all=billLines(days).slice().reverse().map(w=>({w,ls:w.lines.filter(l=>!gone({host:l.i,id:l.id})).sort(cardOrder),
  // What the day earned on cards their host no longer has, while those are not listed: said on the day, so the cards under it are
  // not read as the whole of it (the daily table counts every card, and a node id of before a re-registration as well).
  off:withGone?0:tot(w.lines.filter(l=>l.id!==null&&pastCard(l.i,l.id)&&gone({host:l.i,id:l.id})&&(host===-1||l.i===host))).m})).map(d=>({...d,off:d.off?d.off.rent+d.off.idle+d.off.extra+d.off.adj:0})).filter(d=>d.ls.length)
 const key=tableKey('gpuledger'),cut=!whole.has(key)&&all.length>8?7:all.length,list=all.slice(0,cut)
 // Rented extra is part of the rental income (owner, 2026-12-19: one column, aligned under 出租收入; most days have none): it is
 // in the rent column's figure, and named on the hours line where there is some (owner, 2026-12-19: no third line).
 const ls=all.flatMap(d=>d.ls),adj=ls.some(l=>l.c.adj||l.adj)
 // The fee: the days' together is 5% of their income; each day takes its share of it, each card its share of its day's
 // (fitFees), so the cards add up to their day and the days to the whole, to the cent.
 const fit=cardFees(all)
 const rentCell=l=>{
  const x=!!(l.c.extra||l.extra)
  if(noRent(l)&&!x)return none()
  const why=rentSecs(l)<60&&l.c.rent?rentWhy(l):null
  return `<div class="v rent">${money(centOf(l.m.rent+l.m.extra),estOf.rent(l)||x&&estOf.extra(l),{ls:[l],k:['rent','extra']},l.rent+(l.extra||0))}</div><small>${why?`<span class="note" title="${e(why.long)}">${why.short}</span>`:hrs(rentSecs(l))}${x?` · <span class="xtra">${T('extra ','含奖励 ')}${estOf.extra(l)?'≈':''}${usd(l.c.extra===0&&l.m.extra>0?l.m.extra/1e6:l.c.extra/100)}</span>`:''}</small>`
 }
 const idleCell=l=>{
  if(noIdle(l))return none()
  const t=idleTime(l),blind=blindSecs(l),r=blind?null:idleRateShown(l),seen=T('With reports','有上报')
  // No settled pay anywhere to estimate from: it is settling, with no figure (never "≈$0.00").
  const v=!l.c.idle&&l.open&&l.how.norate?`<span class="muted">${settlingWord(l.date,l.i,true)}</span>`:money(l.c.idle,estOf.idle(l),l.c.pool>0&&l.c.idle-l.c.ridle<=l.c.pool?false:{ls:[l],k:['idle']},l.idle)
  return `<div class="v idle">${v}</div><small>${t.guess?'≈ ':''}${hrs(t.s)}${blind?` · ${seen} ${hrs(t.s-blind)}${hint(seen,blindWhy(l,t.s,blind))}`:''}${N(r)?' · '+price(r)+T('/idle h','/空闲小时'):l.open&&l.how.norate?' · '+T('no rate yet','暂无单价'):''}${l.c.pool>0?' · '+T('own pool ≈','矿池 ≈')+usd(l.c.pool/100):''}</small>`
 }
 const costCell=l=>N(l.c.cost)&&!l.noCost?`<div class="v">${money(-l.c.cost,estOf.cost(l),'est')}</div><small>${estOf.cost(l)?'≈ ':''}${num(l.wh/1000,2,' kWh')}${l.c.costEst>0&&l.c.costEst<l.c.cost?' · '+T('est. ','估算 ')+usd(l.c.costEst/100):''}</small>`:none()
 const netCell=l=>N(fit.get(l).net)&&!l.noCost?`<div class="v">${money(fit.get(l).net,estOf.net(l))}</div>`:none()
 // The card's whole income that day, before electricity: rental + idle (+ the rented extra and adjustments where there are any).
 const incCell=l=>noRent(l)&&noIdle(l)&&!l.c.extra&&!l.c.adj?none():`<div class="v">${money(l.c.income,estOf.inc(l))}</div>${fit.get(l).fee?`<small>${T('fee ','手续费 ')}${usd(-fit.get(l).fee/100)}</small>`:''}`
 const head=d=>{
  const w=dayWord(d.w.date),gap=R.gapIn(d.w.date,gapsOf(payBook())),lost=T('Lium pays idle hours that were reported. These hours count as zero and are not paid later, so they are not part of the pending amount.','Lium 只为有上报的空闲时间付奖励。这段时间按零计算，之后也不会补发，所以不包含在待结算金额里。')
  const told=gap>=900?`<span class="gapsay">${badge(T(`${longTime(gap)} without validator reports`,`${longTime(gap)}没有验证者上报`),'gray')}${hint(T(`${longTime(gap)} without validator reports`,`${longTime(gap)}没有验证者上报`),lost)}</span>`:''
  return d.w.today?`<b>${T('Today (UTC, not settled)','今天（UTC，未结算）')}</b><small>${d.w.date} · ${T(hrs(data.time-d.w.from)+' so far','已过 '+hrs(data.time-d.w.from))}</small>`
   :`<b>${d.w.date}</b>${!w?'':w.k==='settled'?`<small class="ok">${T('Settled','已结算')}</small>`:w.plain?'':wordBadge(w)}${told}${overpaid(d.w.date)?overpaidTag():''}${d.off>0?`<small class="swapped offsay">${T(`+ ${um(d.off)} on swapped-out GPUs, not listed`,`另有 ${um(d.off)} 属于已换下的显卡，未列出`)}${hint(T('Swapped-out GPUs','已换下的显卡'),T('This day also earned on a GPU this host no longer has (a card that was swapped, or the machine under an earlier node ID). The daily table and the totals count it; this list shows it once "offline GPUs" is turned on under More.','这一天还有一部分收入记在这台主机已经没有的显卡名下（换下的旧卡，或机器重新注册前的旧节点 ID）。每日账单和合计都已计入；在「更多」里打开「已下线的显卡」后，这里也会列出。'))}</small>`:''}`
 }
 const act=l=>`grow${l.date}.${l.i}.${l.id??''}`
 const label=(l,w)=>T(`${plain(cardTitle(l))}, ${w.date}: details`,`${plain(cardTitle(l))}，${w.date}：明细`)
 const sums=d=>{const any=f=>d.ls.some(f);return {t:fit.get(d),rent:any(estOf.rent),idle:any(estOf.idle),extra:any(estOf.extra),cost:any(estOf.cost),net:any(estOf.net),inc:any(estOf.inc)}}
 const body=list.map(d=>{
  const s=sums(d),t=s.t
  const band=`<tr class="gband${d.w.today?' today':''}"><th scope="rowgroup" class="l"><div class="dh">${head(d)}</div></th><td><span class="rent">${money(centOf(t.m.rent+t.m.extra),s.rent||s.extra,false,sum(d.ls,l=>l.rent+(l.extra||0)))}</span></td><td><span class="idle">${money(t.idle,s.idle,false,sum(d.ls,l=>l.idle))}</span></td>${adj?`<td>${money(t.adj,d.ls.some(estOf.adj),false,sum(d.ls,l=>l.adj))}</td>`:''}<td class="inc">${money(t.income,s.inc)}${t.fee?`<small class="fee">${T('fee ','手续费 ')}${usd(-t.fee/100)}</small>`:''}</td><td>${N(t.cost)&&!d.ls.every(l=>l.noCost)?money(-t.cost,s.cost):none()}</td><td class="net">${N(t.net)&&!d.ls.every(l=>l.noCost)?money(t.net,s.net):none()}</td><td class="go"></td></tr>`
  const rows=d.ls.map(l=>`<tr class="card" data-act="${e(act(l))}"><td class="l"><div class="nm"><b title="${e(plain(cardTitle(l)))}">${cardTitle(l)}</b>${l.id?`<small>#${e(l.id)}</small>`:''}${pastCard(l.i,l.id)?`<small class="swapped">${T('swapped out','已换下')}</small>`:''}</div>${dayBar(l,d.w,act(l))}</td><td>${rentCell(l)}</td><td>${idleCell(l)}</td>${adj?`<td>${money(l.c.adj,estOf.adj(l),false,l.adj)}</td>`:''}<td class="inc">${incCell(l)}</td><td>${costCell(l)}</td><td class="net">${netCell(l)}</td><td class="go">${button(e(act(l)),e(label(l,d.w)),I('chev',16),'chev')}</td></tr>`).join('')
  return band+rows
 }).join('')
 const tipRent=T('Rent: the renter\'s hourly price × the hours rented, 95% of it yours (Lium keeps 5%). With rented extra (Lium\'s reward for rented hours, Secure and FLEX only) where there is any, named under it. Under it: how long the card was rented.','租金 = 租客小时单价 × 出租时长，你得 95%（Lium 收 5%）。有出租奖励（Lium 给出租时段的奖励，只有 Secure 和 FLEX）时也算在里面，并在下方注明。下方小字是出租时长。')
 const tipIdle=T('Lium\'s pay for the hours the card was online with no renter and ran Pearl: idle hours × a rate set by GPU model and tier (Spot at most 80% of Secure; none while the price is above the model\'s limit). Under it: the idle hours and the pay per idle hour. Not settled yet: estimated (≈).','显卡在线、没有租客、跑 Pearl 时 Lium 发的补助：空闲小时 × 单价，单价由显卡型号和档位决定（Spot 最多是 Secure 的 80%；挂牌价高于型号上限时没有）。下方小字是空闲时长和每空闲小时的金额。未结算时为估算（≈）。')
 const tipCost=T('The card\'s share of its host\'s energy at the wall, and its electricity cost.','这张卡分到的整机耗电，以及它的电费。')
 const tipInc=T('Rental income + idle income (with the rented extra and adjustments where there are any), before electricity. Marked ≈ where any of it is estimated.','出租收入 + 空闲收入（有出租奖励和调整项时也算在内），扣电费前。含估算的部分标 ≈。')
 const tipNet=feeWords(T('Total income − Lium\'s 5% payout fee − electricity. Marked ≈ where any of it is estimated.','总收入 − 5% 手续费 − 电费。含估算的部分标 ≈。'))
 const axis=`<div class="axis" aria-hidden="true"><span style="left:0">0</span><span style="left:25%">6</span><span style="left:50%">12</span><span style="left:75%">18</span><span class="end">${T('24 h','24 时')}</span></div>`
 // One layout is drawn, the one the window's width shows (a table from 961 px, a card a day below): both made the section
 // about 1,370 elements where one makes about 600 (speed). A window that crosses 960 px draws the page again (tableWide).
 const wide=tableWide.matches
 const desk=!wide?'':`<div class="scroll"><table class="gtable"><colgroup><col class="c-gpu"><col class="c-rent"><col class="c-idle">${adj?'<col class="c-adj">':''}<col class="c-inc"><col class="c-cost"><col class="c-net"><col class="c-go"></colgroup>
 <thead><tr class="grp"><th scope="col" class="l">${T('GPU','显卡')}</th><th scope="col"><span class="sw r"></span><span class="rent">${T('Rental income','出租收入')}</span>${hint(T('Rental income','出租收入'),tipRent)}</th><th scope="col"><span class="sw l"></span><span class="idle">${T('Idle income','空闲收入')}</span>${hint(T('Idle income','空闲收入'),tipIdle)}</th>${adj?`<th scope="col">${notes().adj[0]}${hint(notes().adj[0],notes().adj[1])}</th>`:''}<th scope="col" class="inc">${T('Total income','总收入')}${hint(T('Total income','总收入'),tipInc)}</th><th scope="col">${T('Cost','成本')}${hint(T('Cost','成本'),tipCost)}</th><th scope="col">${T('Net','净收益')}${hint(T('Net','净收益'),tipNet)}</th><th scope="col" aria-label="${T('Details','明细')}"></th></tr>
 <tr class="sub"><th scope="col" class="l">${axis}</th><th scope="col">${T('Rent · hours','租金 · 出租时长')}</th><th scope="col">${T('Idle pay · hours','空闲补助 · 时长')}</th>${adj?'<th scope="col"></th>':''}<th scope="col" class="inc">${T('Before power','扣电费前')}</th><th scope="col">${T('Power · energy','电费 · 耗电')}</th><th scope="col">${T('After fee and power','扣手续费和电费后')}</th><th scope="col"></th></tr></thead><tbody>${body}</tbody></table></div>`
 const phone=wide?'':list.map(d=>{
  const s=sums(d),t=s.t,marks=[s.idle?T('idle estimated','空闲为估算'):'',s.cost?T('power estimated','电费为估算'):''].filter(Boolean).join(' · ')
  const top=`<header><div class="dh">${head(d)}</div>${marks?`<small class="marks">${marks}</small>`:''}<p class="dsums"><span>${T('Rental','出租')} <b class="rent">${money(centOf(t.m.rent+t.m.extra),s.rent||s.extra)}</b></span><span>${T('Idle','空闲')} <b class="idle">${money(t.idle,s.idle)}</b></span><span class="inc">${T('Income','总收入')} <b>${money(t.income,s.inc)}</b></span>${t.fee?`<span>${T('Fee','手续费')} <b>${usd(-t.fee/100)}</b></span>`:''}<span>${T('Net','净收益')} <b>${N(t.net)?money(t.net,s.net):none()}</b></span></p></header>`
  const cards=d.ls.map(l=>{
   const why=rentSecs(l)<60&&l.c.rent?rentWhy(l):null
   const rent=noRent(l)?`${T('Rental','出租')} ${none()}`:`${T('Rental','出租')} <b class="rent">${money(centOf(l.m.rent+l.m.extra),estOf.rent(l)||estOf.extra(l))}</b> · ${why?why.short:hrs(rentSecs(l))}`
   return `<button type="button" class="gday" data-act="${e(act(l))}"><span class="nm"><b>${cardTitle(l)}</b>${l.id?`<small>#${e(l.id)}</small>`:''}${pastCard(l.i,l.id)?`<small class="swapped">${T('swapped out','已换下')}</small>`:''}<span class="go">${I('chev',16)}</span></span>${dayBar(l,d.w,act(l))}<span class="line"><span>${rent}</span><span>${T('Idle','空闲')} ${noIdle(l)?none():!l.c.idle&&l.open&&l.how.norate?settlingWord(l.date,l.i):`<b class="idle">${money(l.c.idle,estOf.idle(l))}</b>`}</span><span>${T('Net','净')} <b>${N(fit.get(l).net)?money(fit.get(l).net,estOf.net(l)):none()}</b></span></span></button>`
  }).join('')
  return `<section class="gdaycard${d.w.today?' today':''}">${top}${cards}</section>`
 }).join('')
 const rest=cut<all.length?`<p class="gmore">${button('gall',T(`Show all ${all.length} days`,`显示全部 ${all.length} 天`),T(`Show all ${all.length} days`,`显示全部 ${all.length} 天`),'link')}</p>`:''
 // What the estimates are, once, with the rates they use.
 const rates=[...new Map(ls.filter(l=>l.open&&l.how.rate&&!l.how.prelim&&l.c.eidle).map(l=>[l.name,l.how.rate.pay])).entries()]
 const costDays=[...new Set(ls.filter(estOf.cost).map(l=>l.date.slice(5)))]
 const foot=[ls.some(estOf.idle)?T(`Idle pay on days not settled yet = idle hours × the card's pay per idle hour on its settled days${rates.length?' ('+rates.map(([n,v])=>e(n)+' '+price(v)).join(', ')+')':''}, or Lium's preliminary figure where it has one.`,`未结算日的空闲补助 = 空闲小时 × 这张卡已结算日的每空闲小时平均${rates.length?'（'+rates.map(([n,v])=>e(n)+' '+price(v)).join('，')+'）':''}，有 Lium 预估数时用预估数。`):'',
  ls.some(estOf.rent)?T('Rent Lium has not booked yet = the leases\' rate × their time × 95% (Lium keeps 5% of rent).','Lium 还没记账的租金 = 租约单价 × 时长 × 95%（Lium 收取租金的 5%）。'):'',
  costDays.length?T(`Electricity on ${costDays.join(', ')} was not metered in full and is estimated.`,`${costDays.join('、')} 的电费没有全部实测，为估算。`):'',
  ls.some(l=>l.c.soft)?T('Lium\'s own figures replace the estimates once a day settles.','结算后换成 Lium 的实际金额。'):''].filter(Boolean).join(cjk()?'':' ')
 const keys=`<div class="key gkey"><span><i class="r"></i>${T('Rented','出租')}</span><span><i class="l"></i>${T('Idle (Pearl)','空闲（Pearl）')}</span>${list.some(d=>d.w.today)?`<span><i class="todo"></i>${T('Rest of today','今天还没过去')}</span>`:''}</div>`
 return {html:`<div class="gcaption"><small>${T('UTC billing days · one group a day · tap a line for details','账单日（UTC）· 每天一组 · 点一行看明细')}</small>${keys}</div>
 ${wide?`<div class="gdesk">${desk}${rest}</div>`:`<div class="gphone">${phone}${rest}</div>`}
 <p class="gfoot">${foot?`${estTag()}<span>${foot} </span>`:''}<span>${T('"—": does not apply that day (no rental, or no idle time).','「—」表示当天不适用（没有出租，或没有空闲）。')}</span></p>`,days:all.length}
}
// The per-GPU days' fees (gpuLedger): a total for each day (by its object) and {fee, net} for each card's line, in cents.
// The same {fee, net} are kept by line for the card's day sheet (openGpuDay), so it reads what its row reads.
const lineFit=new WeakMap()
function cardFees(all){
 const m=new Map(),days=all.map(d=>tot(d.ls))
 fitFees(days,feeOf(sum(days,t=>t.income-(t.pool||0))))
 all.forEach((d,j)=>{m.set(d,days[j]);const rows=d.ls.map(l=>({income:l.c.income,pool:l.c.pool,cost:l.c.cost,net:l.c.net,fee:l.c.fee}));fitFees(rows,days[j].fee);d.ls.forEach((l,k)=>{m.set(l,rows[k]);lineFit.set(l,rows[k])})})
 return m
}
// The sheet behind one card's billing day: every figure of it, with what Lium has booked and how each estimate was made.
function openGpuDay(k){
 const a=k.indexOf('.'),b=k.indexOf('.',a+1),date=k.slice(0,a),i=+k.slice(a+1,b),id=k.slice(b+1)||null
 const w=billLines(series()).find(w=>w.date===date),l=w?.lines.find(l=>l.i===i&&l.id===id)
 if(!l)return
 const t=idleTime(l),why=rentSecs(l)<60&&l.c.rent?rentWhy(l):null,state=dayWord(date,l.i),r=l.how.rate,blind=blindSecs(l)
 const whose=r?.how==='own'?T('this card\'s','这张卡'):r?.how==='host'?T('its host\'s','这台主机'):T('the same model\'s','同型号显卡')
 const said=[why?why.long:'',blind?blindWhy(l,t.s,blind):'',
  l.c.erent?l.how.lease?T(`Rent: Lium shows ${usd(sum(l.units,u=>N(u.rent)?u.rent:0))} so far, not booked yet; the leases' rate × their time on this day × 95% (Lium keeps 5% of rent) comes to ${usd(l.c.rent/100)}${l.how.asked?' (a lease whose rate is not known yet counted at the asking price)':''}.`,`租金：Lium 目前显示 ${usd(sum(l.units,u=>N(u.rent)?u.rent:0))}，尚未记账；按租约单价 × 当天时长 × 95%（Lium 收取租金的 5%）是 ${usd(l.c.rent/100)}${l.how.asked?'（有租约单价未知，按挂牌价计）':''}。`)
   :T(`Rent: Lium's figure, ${usd(l.c.rent/100)}, not settled yet.`,`租金：Lium 显示的 ${usd(l.c.rent/100)}，尚未结算。`):'',
  l.c.eidle?l.how.prelim?T(`Idle pay: Lium's preliminary figure, ${usd(l.c.idle/100)}.`,`空闲补助：Lium 的预估数 ${usd(l.c.idle/100)}。`)
   :T(`Idle pay: ${hrs(t.s)} idle × ${price(r?.pay??0)} per idle hour, ${whose} average on settled days${r?.guess?' (some of them without all their idle time on record)':''}.`,`空闲补助：空闲 ${hrs(t.s)} × 每空闲小时 ${price(r?.pay??0)}，即${whose}已结算日的平均${r?.guess?'（其中有的日子空闲时间记录不完整）':''}。`):'',
  l.open&&l.how.norate?T('No settled idle pay to go by yet, so its idle time is not counted.','还没有已结算的补助可参照，空闲时间暂不计入。'):'',
  !why&&!l.units.some(x=>x.recorded)?T('This day has no hour-by-hour record of the card, so its rented and idle hours are from the lease samples.','这一天没有这张卡的逐时记录，出租和空闲时长来自租约采样。'):'',
  l.c.soft?T('Once the day settles, Lium\'s own figures replace the estimates.','结算后换成 Lium 的实际金额。'):'',
  overpaid(date)?T('Lium announced that the incentives it paid from 9 to 15 December 2026 were about 20% too high (a calculation error); this day is left out of the idle pay estimates.','Lium 公告：2026-12-09 到 12-15 因计算错误，激励奖励多发了约 20%；这一天不用来估算空闲补助。'):''].filter(Boolean)
 const rows=[kv(T('Rent','租金'),money(l.c.rent,estOf.rent(l),{ls:[l],k:['rent']},l.rent)),kv(T('Rented time','出租时长'),rentSecs(l)>=60?hrs(rentSecs(l)):why?why.short:none()),
  ...(l.c.extra||l.extra?[kv(heads()[2],money(l.c.extra,estOf.extra(l),{ls:[l],k:['extra']},l.extra))]:[]),
  kv(T('Idle pay','空闲补助'),noIdle(l)?none():money(l.c.idle,estOf.idle(l),{ls:[l],k:['idle']},l.idle)),kv(T('Idle time','空闲时长'),t.s>=60?(t.guess?'≈ ':'')+hrs(t.s):none()),...(blind?[kv(T('Idle time with reports','有上报的空闲时长'),hrs(t.s-blind))]:[]),
  ...(l.c.adj||l.adj?[kv(notes().adj[0],money(l.c.adj,estOf.adj(l),{ls:[l],k:['adj']},l.adj))]:[]),
  kv(T('Electricity','电费'),N(l.c.cost)&&!l.noCost?money(-l.c.cost,estOf.cost(l),'est')+` <small>${estOf.cost(l)?'≈ ':''}${num(l.wh/1000,2,' kWh')}</small>`:none()),
  kv('',usd(l.c.rec/100),'recorded'),kv(T('Status','状态'),date===day(data.time)?T('Today (UTC), not settled','今天（UTC），未结算'):state?wordBadge(state):daySettled(l.i,date)?T('Settled','已结算'):pendingWord(date,l.i))]
 const net=lineFit.get(l)?.net??l.c.net
 modal(cardTitle(l)+' · '+date+T(' (UTC)','（UTC）'),`<div class="dsum"><strong>${N(net)&&!l.noCost?money(net,estOf.net(l)):'—'}</strong><span>${T('Net after fee and power','扣手续费和电费后净收益')}${l.id?' · #'+e(l.id):''}</span></div>
 ${dayBar(l,w)}${rows.join('')}${said.length?`<p class="dnote">${said.join(' ')}</p>`:''}`)
}
// The window's width the per-GPU table is drawn for (gpuLedger). Crossing 960 px, the earnings page is drawn again in the other
// layout (where a motion is under way, after it: answer()).
const tableWide=matchMedia('(min-width:961px)')
tableWide.addEventListener('change',()=>{if(data&&screen==='earn')answer(false)})
// Earnings for each GPU: tiles for the chosen days on the viewer's clock, then the table by UTC billing day; or by month.
const key2=r=>r.host+'/'+r.id
function perCard(days){
 const g=cardHistory(),monthly=by==='month'&&!!g?.months
 if(!g||monthly)return monthCards(days)
 const cr=cardRows(days),{left,gone,past}=cr
 const head=cardHead(g,false,past,cr)
 // The tiles: each card's lines over the chosen days, as the head adds them.
 const L=days.flatMap(d=>d.lines).filter(l=>l.id!==null&&!gone({host:l.i,id:l.id}))
 // A GPU of the menu without a line in these hours has a tile as well, and it says that there was nothing: as many tiles as GPUs named.
 const bare=cr.cards.filter(r=>data.hosts[r.host]).map(r=>({key:key2(r),i:r.host,h:data.hosts[r.host],id:r.id,name:r.name||data.hosts[r.host].cards.find(c=>c.id===r.id)?.name||'',label:r.label||null,units:[]}))
 const cards=[...new Map([...bare.map(l=>[l.key,l]),...L.map(l=>[l.key,l])]).values()].sort(cardOrder)
 const shared=c=>c.h.cards.length>1||L.some(x=>x.i===c.i&&x.id!==c.id)||c.units.some(u=>u.r?.basis==='time'||u.r?.basis==='even')
 // Each tile's own figures, once: what it shows, and what the order chosen goes by.
 const fig=new Map(cards.map(c=>{const mine=L.filter(l=>l.key===c.key),t=fitKinds(tot(mine)),out=mine.every(l=>l.noCost),seen=t.rs+t.is
  return [c.key,{mine,t,out,seen,by:{income:t.income,net:N(t.net)&&!out?t.net:null,rent:t.rent,idle:t.idle,time:seen>=60?t.rs/seen:null,cost:N(t.cost)&&!out?t.cost:null,name:plain(cardTitle(c))}}]}))
 const tiles=cardSorted(cards,c=>fig.get(c.key).by).map((c,n)=>{
  const {mine,t,out,seen}=fig.get(c.key),approx=mine.some(l=>l.c.soft||(l.open&&l.how.norate))
  // The electricity by name, as the monthly view names it: metered in full, partly estimated, or the GPU's own estimate.
  const basis=mine.every(l=>l.costWhole&&!l.costOwn)?'metered':mine.some(l=>!l.costOwn)?'partly':'estimate'
  const index=c.h.cards.find(x=>x.id===c.id)?.index
  const late=lateOf(mine),pearl=t.idle-t.pool,act=k=>`cs${c.i}.${k}.${c.id}`
  const parts=[...sourceParts('rent',heads()[0],t.rent,t.erent-late.rent,late.rent,rentNote(),act('rent')),...sourceParts('idle',T('Idle pay','空闲补助'),pearl,t.eidle-t.pool-late.idle,late.idle,notes().pearlday[1],act('idle')),
   {cls:'src-pool',name:notes().ownjob[0],v:t.pool/100,text:'≈ '+usd(t.pool/100),note:notes().ownjob[1],act:act('idle')},...sourceParts('extra',heads()[2],t.extra,t.eextra-late.extra,late.extra,notes().extra[1],act('extra'))]
  const bar=splitBar(parts,T('Where this GPU\'s income came from','这张卡的收入来源'),'slim')
  return `<article class="gcard"><div class="spread"><div><b title="${e(plain(cardTitle(c)))}">${cardTitle(c)}</b><small>#${e(c.id)}${N(index)?' · GPU '+num(index):''}</small></div>${badge(shared(c)?T('Split','分摊'):T('Whole host','整机'),'gray')}</div>
  <div class="value" data-n>${approx?'≈ ':''}${usd(t.income/100)}</div>
  ${bar||`<div class="key mixkey"><span class="gray">${T('No income in this period','这段时间没有收入')}</span></div>`}
  <small class="when">${seen>=60?T('Rented ','出租时间 ')+pct(t.rs/seen)+' · '+hrs(t.rs):T('No hourly record','没有逐时记录')}</small>
  <div class="stats"><span>${powerName({basis})}${n?'':tipFor('cardpower')}<b>${N(t.cost)&&!out?usd(-t.cost/100):'—'}</b></span><span>${T('Net after fee and power','扣手续费和电费后净收益')}<b class="${N(t.net)&&!out&&t.net<0?'orange':''}">${N(t.net)&&!out?(approx||basis!=='metered'?'≈ ':'')+usd(t.net/100):'—'}</b></span></div></article>`
 }).join('')
 const lead=''
 const behind=lagging(g)&&!away('n:behind'),tb=gpuLedger(days,gone)
 return `<section class="panel full percard">${head}${lead}
 ${left?`<p class="hidden-note">${T(left+(left>1?' cards no longer reported are hidden':' card no longer reported is hidden'),'已隐藏 '+left+' 张不再上报的显卡')} · ${button('showhidden',T('Show hidden cards','显示已隐藏的显卡'),T('Show','显示'),'link')}</p>`:''}
 ${behind?banner('n:behind',T('The per-GPU history was last written at ','每卡记录最后一次写入是 ')+stamp(g.updated,true)+T('. Newer readings have not been added yet.','，之后的读数还没有记进来。')):''}
 ${tiles?gcTrack(tiles,cards.length):''}
 ${g.months?'':`<p class="hidden-note">${T('Only the last 7 days are available here.','这里只能看到最近 7 天。')}</p>`}
 ${tb.days?tb.html:`<div class="empty slim">${T('No per-GPU entries in this period','这段时间没有每卡记录')}</div>`}</section>`
}
// One amount of a card day for a file: its state, whether it is an estimate, and whose word it is. Idle pay beside an own pool's
// estimate is told by Lium's part; the pool has a column of its own.
function unitWord(u,k){
 const w=u.word[k],est=u.est[k]-(k==='idle'?u.pool:0),lium=N(u[k])?u[k]:0
 if(w.final)return [lium?w.key:'none',lium?'no':'',lium?w.key==='settled'&&u.h.ledger?'lium_ledger':'lium_node_ledger':'']
 return [w.key,est?'yes':'',!est?'':Math.abs(est-lium)>.0005?'local_estimate':w.key==='unverified'?'lium_node_ledger':'lium_estimate']
}
// The per-GPU file of the daily view: a line per card and piece of a day, the day on the viewer's clock and the UTC billing day it
// belongs to, each figure in cents as the page shows them, so the lines add up to the tiles, the bands and the head alike.
function dayCardsFile(days){
 const c=cardRows(days)
 if(!c)return
 const z=byBill()?'UTC':viewZone(),out=[['local_day','utc_day','time_zone','host','gpu_model','board','card_id','settled','rental_fees_usd','idle_pay_usd','rented_extra_usd','adjustments_usd','income_usd','of_which_estimated_usd','booked_by_lium_usd','rented_hours','idle_hours','energy_kwh','power_cost_usd','power_basis','of_which_power_estimated_usd','lium_fee_usd','net_usd',
  // How sure each amount is and whose word it is, after the figures, so an import that goes by the columns keeps working.
  ...['rental_fees','idle_pay','rented_extra','adjustments'].flatMap(k=>[k+'_state',k+'_estimated',k+'_source']),'own_pool_estimate_usd']]
 const keep=new Set(hosts())
 for(const d of days.slice().reverse())for(const l of d.lines.slice().sort(cardOrder)){
  if(!keep.has(l.h)||(l.id!==null&&c.gone({host:l.i,id:l.id})))continue
  for(const x of l.slices){
   const k=x.c,m=x.m,incM=m.rent+m.idle+m.extra+m.adj,recM=m.rrent+m.ridle+m.rextra+m.radj,inc=centOf(incM),u=x.u,cost=unitCost(u),six=v=>+(v/1e6).toFixed(6)
   out.push([d.hrs?x.date:d.date,u.date,z,hostText(l.h),l.name||'',l.label||'',l.id?'#'+l.id:'',!u.open?'yes':u.today?'today':fields.some(f=>u.word[f].final&&u[f])?'partly':'no',six(m.rent),six(m.idle),six(m.extra),six(m.adj),six(incM),six(incM-recM),six(recM),
    exact(x.p.rs/3600),exact(x.p.is/3600),exact(N(cost.wh)?cost.wh*x.cs/1000:null),N(k.cost)&&!cost.out?k.cost/100:'',cost.whole?'metered':N(cost.cost)&&cost.full>0?'partly_estimated':N(cost.cost)?'estimate':'',N(k.cost)&&!cost.out?(k.costEst||0)/100:'',feeOf(inc)/100,N(k.cost)&&!cost.out?(inc-feeOf(inc)-k.cost)/100:'',...fields.flatMap(f=>unitWord(u,f)),six(m.pool)])
  }
 }
 download('stelux-per-gpu-'+days[0].date+'-to-'+days.at(-1).date+'.csv',out)
}
// The monthly view of the per-GPU earnings: by month, from the service's month rows.
function monthCards(days){
 const g=cardHistory(),monthly=by==='month'&&!!g?.months
 const cr=g?cardRows(days):null
 const head=cardHead(g,monthly,cr?.past,cr)
 // Where no host's service splits its earnings by card, there is nothing to wait for.
 if(!g&&data.hosts.length&&data.hosts.every(unsaid))return ''
 if(!g)return `<section class="panel full percard">${head}<p>${T('Figures appear here once each host reports its GPUs. History builds up from that day on.','主机开始上报每张显卡后，这里会显示每卡收益。历史从那一天起累积。')}</p></section>`
 const month=day(data.time).slice(0,7),{rows,left,past}=cr
 const slot=r=>{const i=data.hosts[r.host]?.cards.findIndex(c=>c.id===r.id);return i<0||i===undefined?99:i}
 const order=(a,b)=>a.host-b.host||slot(a)-slot(b)||a.id.localeCompare(b.id)
 const key=r=>r.host+'/'+r.id
 const cards=[...new Map(rows.map(r=>[key(r),r])).values()].sort(order),adj=rows.some(r=>r.adj)
 const shared=r=>(data.hosts[r.host]?.cards.length||0)>1||r.basis==='time'||r.basis==='even'||rows.some(x=>x.host===r.host&&x.id!==r.id)
 const title=r=>{const m=r.name||data.hosts[r.host]?.model,b=brand(r,m),t=e(m)+(b?' · '+e(b):'');return `<b title="${t}">${t}</b>`},when=r=>e(monthly?r.month:r.date)
 const hours=s=>num(s/3600,1,' h')
 // Energy that is not the card's metered share at the wall (filled in, or its GPU's own energy alone) is marked ≈, and so is a
 // cost the service did not meter in full; the line under the table says how each was worked out. A month's net worked out from
 // such a cost is marked too. A day's net is not: on a phone its three decimals leave no room for the mark beside them.
 const energy=t=>N(t.kwh)?(t.partial||t.gpuOnly?'≈ ':'')+num(t.kwh,2,' kWh'):'—'
 const costCell=(t,p=2)=>N(t.cost)?(t.basis==='metered'?'':'≈ ')+usd(-t.cost,p):'—',netCell=(t,v,p=2)=>N(v)?(monthly&&t.basis!=='metered'?'≈ ':'')+usd(v,p):'—'
 const scope=monthly?T('This month','本月'):scopeName(days)
 // Every card leads with what was recorded for it. The electricity estimate and the net follow under it, each by name.
 const sums=cards.map(c=>tally(rows.filter(r=>key(r)===key(c)&&(!monthly||r.month===month)),monthly))
 // Where one card's income came from: a bar in the source colours (rent violet, Pearl idle pay mint, rented extra blue) and each with its share.
 const mix=(t,c)=>{
  const parts=[['rent',heads()[0],t.rent,rentNote()],['idle',T('Idle pay','空闲补助'),t.idle-t.pool,notes().pearlday[1]],['pool',notes().ownjob[0],t.pool,notes().ownjob[1]],['extra',heads()[2],t.extra,notes().extra[1]]]
  const bar=splitBar(parts.map(([k,name,v,note])=>({cls:'src-'+k,name,v,text:(k==='pool'?'≈ ':'')+usd(v),note,act:`cs${c.host}.${k==='pool'?'idle':k}.${c.id}`})),T('Where this GPU\'s income came from','这张卡的收入来源'),'slim')
  return bar||`<div class="key mixkey"><span class="gray">${T('No income in this period','这段时间没有收入')}</span></div>`
 }
 const tiles=cardSorted(cards.map((c,i)=>({c,t:sums[i]})),({c,t})=>({income:t.recorded,net:t.net,rent:t.rent,idle:t.idle,time:t.rented+t.free?t.rented/(t.rented+t.free):null,cost:t.cost,name:plain(title(c))})).map(({c,t},i)=>{
  const seen=t.rented+t.free
  const index=data.hosts[c.host]?.cards.find(x=>x.id===c.id)?.index
  return `<article class="gcard"><div class="spread"><div>${title(c)}<small>#${e(c.id)}${N(index)?' · GPU '+num(index):''}</small></div>${badge(shared(c)?T('Split','分摊'):T('Whole host','整机'),'gray')}</div>
  <div class="value" data-n>${usd(t.recorded)}</div>
  ${mix(t,c)}
  <small class="when">${seen?T('Rented ','出租时间 ')+pct(t.rented/seen)+' · '+hours(t.rented):T('No lease samples','没有租约采样')}</small>
  <div class="stats"><span>${powerName(t)}${i?'':tipFor('cardpower')}<b>${N(t.cost)?usd(-t.cost):'—'}</b></span><span>${T('Net after fee and power','扣手续费和电费后净收益')}<b class="${N(t.net)&&t.net<0?'orange':''}">${usd(t.net)}</b></span></div></article>`
 }).join('')
 const lead=''
 // Every line in two decimals, as all money on the page. A line's net is its two figures as shown (whole cents), recorded less
 // power, so they read true.
 const p=2
 // Idle income with the own-pool estimate in it (pool), as the daily view counts it.
 const idleOf=r=>r.pool>0?(N(r.idle)?r.idle:0)+r.pool:r.idle
 // The month that still runs has rent of days Lium has not closed in it: marked ≈ like any other amount that is not final.
 const runs=r=>monthly&&r.pending>0&&r.month===month&&r.rent?'≈ ':''
 const money=(r,t)=>[runs(r)+usd(r.rent,p),...(r.pending&&!monthly?[N(idleOf(r))?`<span class="orange">≈${usd(idleOf(r),p)}</span> <small class="orange">${settlingWord(r.date,r.host)}</small>`:pendingBadge(r.date,r.host),'—']:[usd(idleOf(r),p)+(N(idleOf(r))&&t.free>=3600?`<small class="rate">${price(idleOf(r)/(t.free/3600))}${T('/h idle','/空闲小时')}</small>`:''),usd(r.extra,p)]),...(adj?[usd(r.adj,p)]:[]),runs(r)+usd(t.recorded,p)]
 const line=(r,t=tally([r],monthly))=>{
  const seen=t.rented+t.free,even=r.basis==='even'||r.even
  // A month's marks sit on their own line under the card's name: days split equally, days whose rewards are still settling.
  const marks=[even?notes().even[0]+' '+num(r.even)+T('d',' 天')+tipFor('even'):'',r.pending?T(num(r.pending)+(r.pending>1?' days':' day')+' pending',num(r.pending)+' 天待结算'):''].filter(Boolean).join(' · ')
  return [when(r),title(r)+`<small>#${e(r.id)}</small><small class="when">${when(r)}</small>`+(monthly?marks&&`<small class="orange under">${marks}</small>`:(even?` <small class="orange mark">${notes().even[0]}</small>`+tipFor('even'):'')+(r.pending?`<small class="orange only6">${pendingWord(r.date,r.host)}</small>`:'')),
   ...(monthly?[num(r.days)]:[]),...money(r,t),
   monthly?(seen?pct(t.rented/seen):'—'):seen?hours(t.rented):'—',energy(t),costCell(t,p),netCell(t,t.net,p)]
 }
 const groups=[...new Set(rows.map(r=>monthly?r.month:r.date))].sort().reverse()
 const lines=groups.flatMap(k=>{
  const set=rows.filter(r=>(monthly?r.month:r.date)===k).sort(order),ts=set.map(r=>tally([r],monthly))
  // A month of several cards: its total's fee shared out over the cards (fitFees), so they add up to the 「全部显卡」 line.
  if(monthly&&set.length>1){
   const whole=tally(set,true),c=v=>N(v)?Math.round(v*100):null,rs=ts.map(t=>({income:c(t.recorded),pool:c(t.pool),cost:c(t.cost),net:t.net,fee:0}))
   fitFees(rs,c(whole.fee)||0)
   ts.forEach((t,j)=>{if(N(t.fee)){t.fee=rs[j].fee/100;t.net=N(t.recorded)&&N(t.cost)?cents(cents(t.recorded)-t.fee-cents(t.cost)):null}})
  }
  const out=set.map((r,j)=>Object.assign(line(r,ts[j]),{src:r}))
  if(monthly&&set.length>1){
   const t=tally(set,true),seen=t.rented+t.free
   out.push(Object.assign([e(k),`<b>${T('All GPUs','全部显卡')}</b><small class="when">${e(k)}</small>`,'',(set.some(runs)?'≈ ':'')+usd(t.rent),usd(t.idle),usd(t.extra),...(adj?[usd(t.adj)]:[]),(set.some(runs)?'≈ ':'')+usd(t.recorded),seen?pct(t.rented/seen):'—',energy(t),costCell(t),netCell(t,t.net)],{cls:'sumrow'}))
  }
  return out
 })
 // The daily table above explains the terms the two tables share, so they carry no note here.
 const cols=[monthly?T('Month','月份'):T('UTC day','账单日（UTC）'),'GPU',...(monthly?[T('Days','天数')]:[]),...heads().map((h,i)=>i===1?T('Idle pay','空闲补助')+tipFor('pearlday'):h).filter((_,i)=>i<3||adj),notes().recorded[0],
  monthly?T('Rented share','出租占比'):notes().hours[0],notes().kwh[0]+tipFor('kwh'),T('Power cost','电费'),T('Net after fee and power','扣手续费和电费后 净收益')+tipFor('net')]
 // On a phone: the card, its rent, what was recorded and the net (the cards above show each one's Pearl idle pay). The rest needs a wider screen.
 const cls=cols.map((_,i)=>(monthly&&i===2)||i===(monthly?4:3)||i===(monthly?5:4)?'opt':i>=cols.length-4&&i<=cols.length-2?'opt fold':'')
 more(cols,lines,cls)
 // What ≈ on a cost means here, once: filled in at the metered average, or (before the day rows, or for a card the service never
 // metered) the GPU's own energy at the average metered price, which leaves out the rest of the host.
 const ts=rows.map(r=>tally([r],monthly)),est=[ts.some(t=>t.basis==='partly'&&!t.gpuOnly)?T('≈ Partly estimated: time the service did not meter is filled in at its metered average.','≈ 部分估算：服务没有实测到的时间，按实测平均补足。'):'',
  ts.some(t=>t.gpuOnly)?T(`≈ Estimated${monthly?' for months before the day-by-day records':''}: each GPU's own energy × ${perKwh(pastRate())}/kWh, ${data.power?.days?.length?'the average metered price':'the price now'}. GPUs only.`,`≈ 估算${monthly?'（早于逐日记录的月份）':''}：显卡自身耗电 × ${data.power?.days?.length?'实测平均电价':'当前电价'} ${perKwh(pastRate())}/kWh，只算显卡。`):''].filter(Boolean).join(' ')
 const behind=lagging(g)&&!away('n:behind')
 return `<section class="panel full percard">${head}${lead}
 ${left?`<p class="hidden-note">${T(left+(left>1?' cards no longer reported are hidden':' card no longer reported is hidden'),'已隐藏 '+left+' 张不再上报的显卡')} · ${button('showhidden',T('Show hidden cards','显示已隐藏的显卡'),T('Show','显示'),'link')}</p>`:''}
 ${behind?banner('n:behind',T('The per-GPU history was last written at ','每卡记录最后一次写入是 ')+stamp(g.updated,true)+T('. Newer readings have not been added yet.','，之后的读数还没有记进来。')):''}
 ${tiles?gcTrack(tiles,cards.length):''}
 ${g.months?'':`<p class="hidden-note">${T('Only the last 7 days are available here.','这里只能看到最近 7 天。')}</p>`}
 ${lines.length?table(cols,lines,cls,'cards/'+(monthly?'month':'day')+(adj?'+adj':''),monthly?0:lines.filter(r=>groups.slice(0,7).includes(r.src?.date)).length):`<div class="empty slim">${T('No per-GPU entries in this period','这段时间没有每卡记录')}</div>`}
 <p class="hidden-note est"${est?'':' hidden'}>${est}</p></section>`
}
// The same rows as the per-GPU table, as plain numbers: as it shows them, filtered and in its order.
function cardsFile(days){
 const c=cardRows(days)
 if(!c)return
 const {monthly}=c,name=r=>data.hosts[r.host]?hostText(data.hosts[r.host]):''
 const rows=tableLines('cards')??c.rows
 const out=[[monthly?'month':'utc_day','host','gpu_model','board','card_id',...(monthly?['days','days_rewards_pending','days_split_equally']:['split_basis','rewards_pending']),
  'rental_fees_usd','idle_pay_usd','rented_extra_usd','adjustments_usd','recorded_usd','rented_hours','free_hours','energy_kwh','metered_hours','power_cost_usd','power_basis','lium_fee_usd','net_usd']]
 for(const r of rows){
  const t=tally([r],monthly),open=!monthly&&r.pending
  out.push([monthly?r.month:r.date,name(r),r.name||'',r.label||'','#'+r.id,...(monthly?[r.days,r.pending,r.even]:[r.basis||'',r.pending?'yes':'no']),
   exact(r.rent),open?'':exact(r.idle),open?'':exact(r.extra),exact(r.adj),exact(t.recorded),exact(t.rented/3600),exact(t.free/3600),exact(t.kwh),exact(t.metered/3600),exact(t.cost),t.basis==='metered'?'metered':t.basis==='partly'?'partly_estimated':N(t.cost)?'estimate':'',
   exact(t.fee),exact(N(t.recorded)&&N(t.cost)?t.recorded-(t.fee||0)-t.cost:null)])
 }
 download('stelux-per-gpu-'+(monthly?'by-month':days[0].date+'-to-'+days.at(-1).date)+'.csv',out)
}
// Why the pricing program stopped (the price is kept, nothing written): its own code from the host.
function stopWhy(w){
 const say={thin_market:['Too few of this model are listed on Lium (fewer than 10 GPUs) to price by: the price is kept.','这款显卡在 Lium 上挂牌太少（不到 10 张），无法按市场调价：保持现价。'],
  platform_cap_below_configured_floor:['Lium\'s own price limits for this model do not fit your price range: the price is kept.','Lium 对这款显卡的价格限制和你的价格区间不重合：保持现价。'],
  market_model_not_unique:['Lium\'s market does not list this model under one clear name: the price is kept.','Lium 市场上找不到唯一对应的型号名称：保持现价。'],
  node_identity_mismatch:['This machine\'s GPUs no longer match the pricing settings (a card added or swapped): the price is kept. Run the PRO command again.','这台机器的显卡和调价设置不一致（加卡或换卡）：保持现价，请重新运行 PRO 命令。'],
  gpu_count_changed:['This machine\'s GPUs no longer match the pricing settings (a card added or swapped): the price is kept. Run the PRO command again.','这台机器的显卡和调价设置不一致（加卡或换卡）：保持现价，请重新运行 PRO 命令。'],
  rental_tier_changed:['The rental mode on Lium differs from the pricing settings: the price is kept.','Lium 上的出租模式和调价设置不一致：保持现价。'],
  invalid_pricing_config:['The pricing settings on this machine are not valid: the price is kept.','这台机器上的调价设置无效：保持现价。'],
  price_outside_configured_band:['The price on Lium is outside your price range: it is kept, not changed back.','Lium 上的价格不在你的价格区间内：保持现价，不会改回。'],
  program_error:['The pricing program stopped on an error: the price is kept.','调价程序出错停止：保持现价。']}[w]
 return say?T(...say):T('Check the pricing service','请检查调价服务')+(typeof w==='string'&&/^[a-z0-9_]{2,90}$/.test(w)?' ('+w+')':'')
}
const ownReview=()=>T('Auto pricing is on: one review a day at 13:00 New York time. Its market readings and decisions stay on this host and are not shown here yet.','自动调价已开启：每天纽约时间 13:00 评估一次。市场采样和每次决定留在这台主机上，这里暂不显示。')
function reason(d,h=null){
 if(!d&&h&&unsaid(h)&&h.auto)return ownReview()
 if(!d?.ok)return watchOnly(h)?T('No pricing program on this host: the price is the one set on Lium.','这台主机没有调价程序：价格就是在 Lium 上设置的。'):stopWhy(d?.why)
 // A reason that is not text is no reason the page knows: read as none, not a fault on the page.
 if(d.reason!=null&&typeof d.reason!=='string')d={...d,reason:''}
 const r=d.reason||''
 // The daily value rule: at most one step a day, and never a cut when idle pay and mining are worth more.
 const daily={one_change_per_24_hours:['Price changed less than 24 hours ago','距上次改价不到 24 小时'],
  insufficient_24h_lease_samples:['Not enough samples in the last 24 hours','近 24 小时采样不足'],
  need_settled_ledger_idle_pay:['A cut waits for settled idle pay in this mode','降价要先等本模式下已结算的空闲补助'],
  follows_market_reference:['A cent higher is still the cheapest free listing: raised one step','提一分后仍是最便宜的可租同款：提一档'],
  next_cent_not_cheapest_free:['A cent higher would no longer be the cheapest free listing','再提一分就不是最便宜的可租同款了'],
  follows_market_median:['Still within the comparable listings\' median: raised one step','仍不高于可比挂牌的中位价：提一档'],
  next_cent_over_market_median:['A cent higher would be over the comparable listings\' median','再提一分就高于可比挂牌的中位价了'],
  at_price_ceiling:['At your ceiling','已到你的上限'],
  at_paid_median_limit:['Already a cent over the 30-day paid median','已比 30 天成交中位高 1 分'],
  price_held_by_lium:['Lium holds the price for now','Lium 暂时锁定了价格'],
  raise_stepped_back_recently:['That price was stepped back recently; not tried again for 7 days','这个价刚退回过，7 天内不再试'],
  idle_pay_worth_more_than_raise:['Idle pay is worth more than renting a cent higher','空闲补助比提价出租更划算'],
  cheaper_listing_but_occupancy_not_low:['A cheaper listing is free, but your cards are rented enough: no cut','有更便宜的可租同款，但你的出租率不低：不降价'],
  node_not_healthy:['Node not healthy','节点状态异常'],
  raise_review_waiting_for_new_price_rentals:['Checking the last raise: waiting for rentals at the new price','正在评估上次提价：等待新价格的出租数据'],
  raise_lowered_daily_value_step_back:['The raise lowered the day\'s earnings, so it stepped back','提价后当天收益下降，已退回原价'],
  step_back_below_band_keep_price:['Would go below the price range; price kept','退回会低于价格区间，保持现价'],
  step_back_blocked_idle_worth_more:['Idle pay is worth more than renting lower; price kept','空闲补助比低价出租更划算，保持现价'],
  idle_pay_and_mining_worth_more_keep_price:['Idle pay and mining are worth more than a cut; price kept','空闲补助加挖矿收入比降价更划算，保持现价'],
  cut_needs_too_much_extra_occupancy:['A cut would need too many extra rental hours to pay off','降价需要多出很多出租时间才能补回，保持现价'],
  low_occupancy_already_at_floor:['Low occupancy, already at the lowest price','出租率低，已是最低价'],
  low_occupancy_but_no_available_undercut:['Low occupancy, but no available listing is cheaper','出租率低，但没有更便宜的可租同款'],
  low_occupancy_undercut_and_small_break_even:['Cheaper listing and low occupancy: lowered one step','有更便宜的同款且出租率低：降一档'],
  occupancy_between_thresholds:['Occupancy in the normal range','出租率在正常范围'],
  strong_demand_short_relets_and_peer_support:['Strong demand and short waits: raised one step','需求强、等租短：提一档'],
  no_comparable_free_listings:['No comparable listing of this model is free right now','现在没有可比的同款空闲挂牌'],
  no_paid_median:['Lium has no 30-day paid median for this model yet','Lium 还没有这款显卡的 30 天成交中位价']}
 if(daily[r])return T(...daily[r])
 if(r.startsWith('high_occupancy_but_'))return T('High occupancy, but a raise is not supported yet','出租率高，但暂不满足提价条件')
 if(r==='collecting_seven_days_at_current_price')return T('Fewer than 7 days at this price','当前价格运行未满 7 天')
 if(r.includes('coverage'))return T('More rental hours or samples needed','出租率或采样覆盖率不足')
 if(r.includes('slow_relets'))return T('Rebooking is slow or has too few samples','再出租等待过长或次数不足')
 if(r.includes('yesterday'))return T('Awaiting 6 prior and 4 morning samples','等待昨日 6 次及今天上午 4 次有效采样')
 if(r.includes('baseline_or_morning'))return T('Median below the trial threshold','中位价低于试价条件')
 if(r.includes('no_available'))return T('Available listings do not support a raise','当前可租报价不支持提价')
 if(r.includes('market_does_not'))return T('Market demand is too low','市场需求不足')
 if(r.includes('short_relets'))return T('Short waits and strong demand','等租时间短，市场需求旺盛')
 if(r.includes('insufficient_two_day'))return T('Awaiting two full days of evidence','等待连续两天的完整数据')
 if(r.includes('two_days_slower'))return T('Longer waits and lower earnings for two days','连续两天等租更久且收入减少')
 if(r.includes('need_pre_trial'))return T('Incomplete baseline before trial','提价前对照数据不足')
 const words=e(r.replaceAll('_',' '))
 return words?T(words,'其他原因：'+words):'—'
}
const decision=d=>({hold:T('Hold','保持'),lower:T('Lower','下调'),raise:T('Raise','提价')})[d?.action]||'—'
const verdict=d=>!d?.action?'—':d.action==='hold'?T('Price stays at ','价格保持 ')+price(d.price):d.action==='raise'?T('Raise to ','提价到 ')+price(d.price):T('Lower to ','下调到 ')+price(d.price)
// A past entry says why only where its reason differs from the current one, which the decision box already gives.
const why=(h,v)=>reason(v)===reason(h.last)?'':'<br>'+reason(v)
// The next 13:00 in New York, in epoch seconds.
let eastern
function nextReview(){
 try{
  const f=eastern??=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hourCycle:'h23',hour:'numeric',minute:'numeric',second:'numeric'})
  const wall=t=>{const p=Object.fromEntries(f.formatToParts(t*1000).map(v=>[v.type,+v.value]));return p.hour*3600+p.minute*60+p.second}
  const now=Math.floor(Date.now()/1000)
  let at=now+(((13*3600-wall(now))%86400)+86400)%86400
  if(at===now)at+=86400
  // A clock change before then would move the answer by an hour. Read it back and correct.
  return at+13*3600-wall(at)
 }catch{return null}
}
// The first moment at or after t inside a day's review window (13:00 to midnight, New York time), in epoch seconds.
function reviewOn(t){
 try{
  const f=eastern??=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hourCycle:'h23',hour:'numeric',minute:'numeric',second:'numeric'})
  const p=Object.fromEntries(f.formatToParts(t*1000).map(v=>[v.type,+v.value])),wall=p.hour*3600+p.minute*60+p.second
  return wall>=13*3600?t:t+13*3600-wall
 }catch{return null}
}
// What auto pricing does next, and when (owner, 2026-12-20: it follows the suggested price). Up: one cent a day while the
// suggestion is higher. Down: only on a day rented under half the time with a cheaper listing free. When: the daily review
// (13:00 New York time), not before a full day in a new tier, and on Secure not while a card is rented.
function nextStep(h){
 const L=h.loop,ask=h.price
 // Nothing is said of a next step while the pricing program is stopped: its own reason says why (stopWhy).
 if(!h.auto||h.fixed||!L||!N(L.target)||!N(ask)||h.last?.ok===false)return ''
 const now=Math.floor(Date.now()/1000),c=x=>Math.round(x*100),t=c(L.target),a=c(ask)
 const what=t>a?T('raise to ','提到 ')+price((a+1)/100)+(t>a+1?T(`, then a cent a day toward ${price(t/100)}`,`，之后每天一分，直到 ${price(t/100)}`):''):
  t<a?T(`lower to ${price((a-1)/100)} only on a day rented under half the time`,`只在当天出租率低于 50% 时降到 ${price((a-1)/100)}`):
  T('stay at ','保持 ')+price(a/100)
 if(t===a)return `<p class="nextstep">${T('Next: ','下一步：')}${what}${T(', the suggested price','，已是建议价')}</p>`
 const secure=ownTier(h)==='secure',since=h.platform?.since,fresh=secure&&N(since)&&since+86400>now
 let base=fresh?since+86400:now
 if(h.last?.reason==='daily_decision_already_made_today'){const n=nextReview();if(N(n))base=Math.max(base,n)}
 const at=reviewOn(base),rented=secure&&h.cards.some(x=>x.mode==='rented')
 const when=!N(at)?'':at<=now+180?T('at the next review, within minutes','下一次评估（几分钟内）'):T('earliest ','最早 ')+stamp(at,true)
 const notes=[fresh?T('a full day after the switch to Secure','切换到 Secure 满 24 小时后'):'',rented?T('not while a card is rented','有卡在出租时不改价'):''].filter(Boolean)
 return `<p class="nextstep">${T('Next: ','下一步：')}${what}${when?' · '+when:''}${notes.map(n=>`<span class="ns-note">${n}</span>`).join('')}</p>`
}
// Folds a run of identical decisions into one entry, with the first and last time of the run.
function runs(list,keys=['action','price','reason','ok']){
 const out=[]
 for(const v of list){
  const p=out.at(-1)
  if(p&&keys.every(k=>p.v[k]===v[k])){
   p.n++
   if(N(v.at)){p.a=N(p.a)?Math.min(p.a,v.at):v.at;p.b=N(p.b)?Math.max(p.b,v.at):v.at}
  }else out.push({v,n:1,a:v.at,b:v.at})
 }
 return out
}
const again=n=>n>1?' · '+T(n+' in a row','连续 '+n+' 次'):''
// Lium lists each machine in a tier. A newer host sends its latest review's view of the tiers (tiers) and, with each sample,
// the Secure tier's median ask (secure). Either may be missing (an older host, an older sample); a value of another shape is
// read as missing, never shown.
const TIER_WORDS={spot:'Spot',secure:'Secure',flex:'FLEX'}
const tierWord=k=>typeof k==='string'&&Object.hasOwn(TIER_WORDS,k)?TIER_WORDS[k]:null
const tierCount=x=>Number.isInteger(x)&&x>=0?x:null
const tierAsk=x=>N(x)&&x>=0?x:null
const secureMid=m=>thing(m.secure)?tierAsk(m.secure.median):null
function tierView(h){
 const t=h.tiers
 if(!thing(t))return null
 const other=thing(t.other)?Object.keys(TIER_WORDS).filter(k=>k!==t.own&&thing(t.other[k])).map(k=>{const o=t.other[k]
  return {name:TIER_WORDS[k],listed:tierCount(o.listed),count:tierCount(o.count),median:tierAsk(o.median),low:tierAsk(o.low),high:tierAsk(o.high),north:o.north===true}}):[]
 return {own:tierWord(t.own),listed:tierCount(t.listed),cross:t.cross===true,secure:t.basis==='secure',other}
}
// The tiers in words. alone: this host's own tier gave no reading to compare with, so say why first.
function tierSay(v,alone){
 const own=v.own,parts=[]
 if(alone){
  if(v.listed===0)parts.push(own?T(`You are the only ${own} listing of this model`,`同型号的 ${own} 挂牌只有你`):T('You are the only listing of this model in your tier','同型号在你的档位里只有你'))
  else if(v.listed)parts.push(T(`${v.listed} other ${own??T('same-tier','同档位')} listing${v.listed>1?'s':''} of this model, none meeting the comparison filters`,`同型号另有 ${v.listed} 条${own?' '+own+' ':'同档位'}挂牌，都不符合比较条件`))
  else parts.push(T(`No comparable ${own??T('same-tier','同档位')} listing of this model`,`同型号没有可比的${own?' '+own+' ':'同档位'}挂牌`))
 }
 for(const o of v.other){
  const n=o.listed??o.count
  if(!n)continue
  const range=N(o.low)&&N(o.high)?o.low===o.high?price(o.low):price(o.low)+'–'+price(o.high):null,some=o.count>0&&range&&N(o.median)
  const which=o.count>0&&o.count!==n?T(` (${o.count} comparable${o.north?' in North America':''})`,`（${o.north?'北美':''}可比 ${o.count} 条）`):some&&o.north?T(' (North America)','（北美）'):''
  parts.push(T(`${n} ${o.name} listing${n>1?'s':''}`,`${o.name} 挂牌 ${n} 条`)+which+(some?T(`, ${range}, median ${price(o.median)}`,`，${range}，中位 ${price(o.median)}`):o.count===0?T(', none meeting the comparison filters','，都不符合比较条件'):''))
 }
 if(alone&&v.other.every(o=>(o.listed??o.count)===0))parts.push(T('No listing of this model in the other tiers either','其他档位也没有同型号的挂牌'))
 return parts.join(' · ')
}
// How many samples there are and how many of them had a price, by tier (samples in 次; 条 is kept for listings), and how
// auto pricing uses the tiers.
// How the readings are taken (the market tip, under the counts).
const mkHow=()=>T('The pricing review reads the asks of the comparable listings every three minutes; each hour of them is one reading (each twenty minutes for the last day): the lowest, the highest and the median ask, and the cheapest one free. Days over a week ago: six hours to a reading.','定价评估每 3 分钟读一次可比挂牌的报价，每小时汇成一次采样（最近一天每 20 分钟一次）：最低、最高、中位价和最便宜的空闲挂牌。一周以前的按 6 小时一次。')
function tierCounts(h,values){
 const s=N(h.platform?.since)&&ownTier(h)?h.platform.since:null,tries=s===null?h.market.length:h.market.filter(m=>N(m.at)&&m.at>=s).length,n=values.length
 return (tries?T(`${tries} sample${tries===1?'':'s'}: same-tier price in ${n}`,`采样 ${tries} 次：同档位有价 ${n} 次`):T('No samples yet','还没有采样'))+
  hint(T('Listing tiers','挂牌档位'),T('Lium\'s public market data lists each machine in a tier, such as Spot or Secure. Each reading is the median ask of comparable listings of this model in this host\'s own tier (comparable: the minimum GPUs per rental, memory, disk, network and reliability all meet the bar; North America only, when it has enough of them). Auto pricing compares only with listings in its own tier. Only when this host\'s cross-tier reference is switched on, and its own tier has too few listings, does it compare with Secure listings in the region.','Lium 的公开市场数据把每台机器列在一个档位里，例如 Spot 或 Secure。每次读数取的是这台主机所在档位里同型号可比挂牌的报价中位数（可比：起租卡数、内存、硬盘、网络和可靠性都达到要求；北美的够多时只看北美）。自动调价只和自己档位的挂牌比较；只有这台主机开启了跨档位参考，且自己档位的挂牌太少时，才参考本地区的 Secure 挂牌。'))
}
// ---- A host's Lium rental mode (owner, 2026-12-18) ----
// What the page knows of a host's mode, strongest first. platform: Lium's own reading of the node, as a newer host reports it
// (tier: the tier set; effective: the tier it is paid at now; at: when the host read them from Lium; since: when the host's
// pricing took the present tier on). tiers.own: the host's pricing settings, which say what its pricing program assumes, not
// what Lium has. Nothing is inferred from the model or from the host's place in the list. A reading older than 15 minutes, or
// from a host that is offline, is out of date.
const TIER_FRESH=900
const tierKey=x=>typeof x==='string'&&/^[a-z][a-z_]{1,19}$/.test(x)?x:null
// The tier this host's pricing compares in: its pricing settings' (tiers.own) where the host reports them. A host whose monitor
// sends no tiers but says when its present tier began (platform.since): the tier Lium has the node set to, so the readings from
// before the change are left out (owner, 2026-12-19: a 3090 switched to Secure showed its Spot readings as Secure ones).
const ownTier=h=>tierKey(h?.tiers?.own)||(N(h?.platform?.since)?tierKey(h.platform.tier)||tierKey(h.platform.effective):null)
const tierText=k=>k?Object.hasOwn(TIER_WORDS,k)?TIER_WORDS[k]:T('unknown tier "'+k+'"','未知档位“'+k+'”'):'—'
function modeOf(h){
 const p=thing(h.platform)?h.platform:null,cfg=tierKey(h.tiers?.own),set=tierKey(p?.tier),eff=tierKey(p?.effective)
 const at=N(p?.at)?p.at:null,since=N(p?.since)?p.since:null,cur=eff||set,base={cfg,at,since,set,eff}
 if(cur){
  const fresh=h.online!==false&&at!==null&&data.time-at<=TIER_FRESH&&at-data.time<=120
  if(!fresh)return {...base,k:'stale',tier:cur,tone:'gray',tag:tierText(cur)+T(' · out of date',' · 已过期'),short:'Lium '+tierText(cur)+T(' · reading out of date',' · 平台读数已过期')}
  if(set&&eff&&set!==eff)return {...base,k:'pending',tier:eff,tone:'orange',tag:tierText(set)+T(' · pending',' · 待生效'),short:T(`Set to ${tierText(set)} · paid as ${tierText(eff)} now`,`已设置 ${tierText(set)} / 当前按 ${tierText(eff)} 计`)}
  if(cfg&&cfg!==cur)return {...base,k:'conflict',tier:cur,tone:'orange',tag:tierText(cur)+T(' · mismatch',' · 不一致'),short:T(`Lium ${tierText(cur)} · settings disagree`,`Lium ${tierText(cur)} · 配置不一致`)}
  return {...base,k:'ok',tier:cur,tone:cur,tag:tierText(cur),short:'Lium '+tierText(cur)}
 }
 if(cfg)return {...base,k:'config',tier:cfg,tone:'gray',tag:tierText(cfg)+T(' · to confirm',' · 待核实'),short:T(`Pricing set to ${tierText(cfg)} · platform to confirm`,`定价配置 ${tierText(cfg)} · 平台待核实`)}
 return {...base,k:'none',tier:null,tone:'gray',tag:T('Mode unknown','模式未知'),short:T('Rental mode unknown','租赁模式未知')}
}
// The mode in a sentence: where the page has it from, and when.
function modeSay(h){
 const m=modeOf(h),at=m.at?stamp(m.at,true):'',since=m.since?T(` The host's pricing took it on at ${stamp(m.since,true)}.`,`矿机确认切换于 ${stamp(m.since,true)}。`):''
 return ({
  ok:T(`Lium reads this node as set to ${tierText(m.set||m.tier)} and paid as ${tierText(m.tier)}; read at ${at}.`,`Lium 平台读数：设置为 ${tierText(m.set||m.tier)}，按 ${tierText(m.tier)} 计费；读取于 ${at}。`),
  pending:T(`Lium has this node set to ${tierText(m.set)} but pays it as ${tierText(m.eff)} for now (a change to Spot waits for the running rental to end). Read at ${at}.`,`Lium 已设置为 ${tierText(m.set)}，目前仍按 ${tierText(m.eff)} 计费（改回 Spot 要等当前租约结束）。读取于 ${at}。`),
  conflict:T(`Lium reads ${tierText(m.tier)}, but the host's pricing is set to ${tierText(m.cfg)}. Auto pricing holds the price while they differ.`,`Lium 平台为 ${tierText(m.tier)}，但矿机定价配置是 ${tierText(m.cfg)}。两者不一致时自动调价保持价格，需要核实。`),
  stale:T(`The last reading from Lium was at ${at}, too long ago to go by. The mode is to be confirmed.`,`最近一次 Lium 平台读数在 ${at}，已过期，当前模式待核实。`),
  config:T(`The host reports only its pricing settings (${tierText(m.cfg)}), not Lium's own reading, so whether Lium has the node in that tier is not confirmed.`,`这台主机只上报了定价配置（${tierText(m.cfg)}），没有上报 Lium 平台的档位读数，平台是否已切换待核实。`),
  none:T('This host does not report its rental mode yet.','这台主机还没有上报租赁模式。')
 })[m.k]+(['ok','pending','config'].includes(m.k)?since:'')
}
// The mode as a label after the GPU name (owner, 2026-12-18): Spot or Secure at a glance; unconfirmed, out of date or at odds
// says so in the label itself. Pressed, it opens the mode panel.
// Styled as Lium labels its tiers: each tier in its own colour; a solid outline only when Lium's own reading confirms it now,
// a dashed one when it is unconfirmed, out of date, pending or at odds (its words say which).
const modeChip=h=>{const m=modeOf(h),tier=m.k==='pending'?m.set:m.tier;return button('tier'+data.hosts.indexOf(h),e(T('Rental mode: ','租赁模式：')+m.short),e(m.tag),'tierchip '+(tier||'none')+' m-'+m.k)}
// The mode under a host's name in the per-host income table, with the day it began where the host reports it.
function modeUnder(h){
 const m=modeOf(h)
 if(m.k==='none')return ''
 const tier=tierText(m.tier),what=m.k==='config'?T('pricing set to ','定价配置 ')+tierText(m.cfg):T(`${tier} mode`,`${tier} 模式`)+(m.k==='ok'?'':T(' · to confirm',' · 待核实'))
 const from=m.since?e(day(m.since).slice(5)):''
 return `<small class="under">${from?T(`${what} · from ${from}`,`${what} · ${from} 起`):what}</small>`
}
// A sample's tier: its own word where the host sends one; else, where the host reports when its present tier began, the present
// tier after then and 'before' until then; else, on a host priced in Spot, Spot (the sampler's own rule for a sample from before
// tiers were recorded), and on any other, 'untagged'. A sample is never given today's tier only because it lacks one.
function sampleTier(h,m){
 const own=ownTier(h),t=tierKey(m.tier),since=N(h.platform?.since)?h.platform.since:null
 if(t)return t
 if(since!==null)return N(m.at)&&m.at>=since?own:'before'
 return own==='spot'?own:'untagged'
}
// The first whole UTC day of a host's present tier, where it reports when that began; null where it does not.
const tierFrom=h=>N(h?.platform?.since)?day(h.platform.since+86399):null
// ---- Each card's clock lock (owner, 2026-12-18) ----
// The lock runs per card: a rental lifts its own card's lock and no other. "Power-save lock" only with all the evidence:
// the card mines Pearl, its guard runs, it reports the lock, and the readings are current. A clock of 810 MHz alone proves
// nothing, and a rented card at a low clock is no fault. Nothing here offers to force a lock.
// ---- One card's clock lock and its recovery, judged in one place (owner, 2026-12-22) ----
// The overview, the host's card, the GPU monitor, the lock sheet, the bell and "Needs a look" all read this one answer, so a card
// says the same everywhere. What the guard is putting right on its own schedule is told quietly (mend); only what needs a person
// is raised (raise) and counted, once for each thing (tags). In this order: the renter first; then what needs a person at once
// (a hold only a person lifts, a guard that gave up, a guard that is stopped); then a hold the guard lifts by itself; then its
// ordinary cooldown; then every other reason, as before. Heat is judged apart from all of these and none of them hides it.
// The cooldown: after a clock change the guard waits 25 s or 600 s by its own rule (its settings, and how lately the clocks
// last changed). A report carries the reason's code only: not when this wait began, nor how long it is. So the page says for how
// long the card has been seen without its lock, by the host's own samples, and raises it only when a sample taken later than the
// longest wait, plus the room one report needs, still shows the cooldown. No countdown is made up, for no model and no clock.
const COOL={wait:600,slack:120}
const hot=c=>N(c.temp)&&c.temp>=78
// For how long a card has been seen without its lock at the host's newest sample: from when the service first received this
// unlocked run (a few seconds after that sample was taken, so a little under nothing counts as nothing) to the newest sample's
// own time. Not the time of asking: an answer that is newer than the sample proves nothing more about the card. null where the
// service did not time the run, or the two times cannot both be right.
function unlockedFor(h,c){
 const from=h.since?.['lock:'+c.index]
 if(!N(from)||!N(h.at)||from-h.at>COOL.slack)return null
 return Math.max(0,h.at-from)
}
// "about 6 min", "under a minute": a length of observing, never a promise of when it ends.
const seenFor=s=>s<60?T('seen for under a minute','已观察到不足 1 分钟'):T('seen for about '+lasts(s),'已观察到约 '+lasts(s))
const BUSY=['verifying','allocation','docker','executor']
function cardWatch(h,c){
 const out={k:'unknown',tone:'gray',text:T('Unknown','未知'),short:'',line:'',tags:[],raise:null,mend:null,age:null,stale:false}
 // Readings that stopped coming prove nothing: no lock, no recovery, no heat. The host's own notice says that they stopped.
 if(silent(h)){out.k='stale';out.stale=true;out.text=T('Readings out of date','数据已过期');return out}
 out.stale=!upToDate(h)
 const name=cardName(c),at=c.index
 const end=(k,tone,text,short='',line='')=>{out.k=k;out.tone=tone;out.text=text;out.short=short;out.line=line;if(hot(c))out.tags.push('temperature');return out}
 const raise=(tag,key,title,detail,fix=null,more={})=>{out.tags.push(tag);out.raise={key:key+at,title,detail,fix,...more}}
 // 1. The renter first: a rented card is no longer waiting for any idle lock, whatever its guard last said.
 if(c.mode==='rented'){
  if(c.locked===true){
   const say=T('Rented, yet marked locked · check','出租中仍有锁定标记，需核实')
   raise('renter-lock-conflict','held',name+T(': ','：')+say,T('A rented card should run unlocked. The recovery check puts the locks back in step.','出租中的卡不应该上锁。恢复检查会把锁频状态重新对齐。'),'recover')
   return end('conflict','orange',say,T('Marked locked','有锁定标记'),say)
  }
  if(c.guard===false)raise('guard','guard',name+T(': the guard service is not running','：锁频服务没有运行'),T('The rental is not affected. Without the guard the card is not locked when the rental ends and it goes idle.','不影响这次出租。锁频服务不运行时，租约结束、卡空闲下来后不会上锁。'))
  return c.locked===false?end('rented','violet',T('Rented · unlocked','出租中 · 已解锁')):end('rented','gray',T('Rented · lock state unknown','出租中 · 锁状态未知'))
 }
 const held=holdSay(c),kind=held?{output:T('Output guard','输出保护'),thermal:T('Heat guard','温度保护'),telemetry:T('Readings guard','读数保护')}[c.hold.kind]:null
 // 2. What needs a person at once, even while the guard's newest line still says cooldown.
 if(held&&!held.calm){
  raise(c.hold.state,'open',name+T(': ','：')+held.title,held.detail+(c.guard===false?T(' The guard service is not running either.',' 锁频服务也没有在运行。'):''))
  return end(c.hold.state,'orange',(kind?kind+' · ':'')+held.chip,held.chip,held.title)
 }
 if(c.guard===false){
  raise('guard','guard',name+T(': the guard service is not running','：锁频服务没有运行'),T('Without it the card is not locked when it goes idle.','它不运行时，卡空闲下来也不会上锁。'),'relock')
  return end('guard-stopped','orange',T('Guard stopped','守护已停止'),T('Guard stopped','守护已停止'),T('Guard stopped','守护已停止'))
 }
 // 3. A hold the guard lifts itself: it waits for healthy output, for as long as that takes. No limit of minutes fits it.
 if(held){
  out.age=unlockedFor(h,c)
  out.mend={key:'open'+at,title:name+T(': ','：')+held.title,soon:held.soon,calm:true,age:out.age}
  return end(c.hold.left===0?'health-recheck':'health-wait','gray',(kind?kind+' · ':'')+held.chip,held.chip,held.title)
 }
 if(c.mode==='pearl'&&c.locked===false){
  const age=out.age=unlockedFor(h,c),why=guardWhy(c.guard_note)
  // 4. The guard's ordinary cooldown, on a card whose guard runs.
  if(c.guard===true&&c.guard_note==='cooldown'){
   // A probe that reports holds says there is none here; an older one cannot tell a cooldown from a hold, and promises nothing.
   const sure='hold' in c,limit=COOL.wait+COOL.slack
   if(age===null){
    raise('unlocked','open',name+T(' is mining Pearl without the clock lock',' 挖 Pearl 时没有锁频'),T('The guard has paused the clock lock for safety and checks the card again by itself. When this began is not known here, so it is told at once.','锁频守护出于安全暂停了锁频，会自行复核。这里不知道这次是从什么时候开始的，所以直接提醒。'))
    return end('unknown-wait','orange',T('Mining Pearl without the lock','Pearl 未锁定'),T('Not locked','未锁频'),T('Mining Pearl without the clock lock','挖 Pearl 时没有锁频'))
   }
   if(age>limit){
    const say=T('Still not locked after the cooldown · check','冷却后仍未确认锁频，请检查')
    raise('unlocked','open',name+T(': ','：')+say,T('The guard waits at most '+lasts(COOL.wait)+' after a clock change before it checks the card again. A reading taken after that still shows the cooldown: ','频率变化后，锁频守护最长等待 '+lasts(COOL.wait)+'就会复核。之后的新读数仍显示冷却中：')+seenFor(age)+T('. Look at this card\'s guard on the host, its temperature and its Pearl output.','。请到主机上查看这张卡的锁频守护、温度和 Pearl 出力。'))
    return end('overdue','orange',T('Mining Pearl without the lock','Pearl 未锁定'),T('Not locked','未锁频'),say+' · '+seenFor(age))
   }
   const title=sure?T('Clock lock cooling down · waiting for the guard to check again','锁频冷却中 · 等待守护程序复核'):T('Cooling down or on a safety hold · waiting for its state','冷却或保护中，等待状态确认')
   const soon=sure?T('the guard checks the card again by itself','守护程序会自行复核'):T('this host\'s program cannot tell a short cooldown from a safety hold','这台主机的程序分不清短暂冷却和安全保护')
   out.mend={key:'open'+at,title:name+T(': ','：')+title,soon,age,limit,told:seenFor(age)+' · '+soon+T('; raised if a later reading is still not locked after '+lasts(limit),'；之后的读数超过 '+lasts(limit)+'仍未锁频会提醒你')}
   const word=sure?T('Cooling down','锁频冷却中'):T('Cooldown or hold','冷却或保护中')
   return end(sure?'cooldown':'unconfirmed','gray',word,word,title+' · '+seenFor(age))
  }
  // 5. Every other reason keeps its own waiting time and its own alert.
  const quiet=mending(h,'lock:'+at),busy=BUSY.includes(c.guard_note)
  const soon=why?why[1]:T('A card that just went idle is usually locked a little later','卡刚空闲下来时，锁频通常稍后自动加上')
  out.raise={key:'open'+at,title:name+T(' is mining Pearl without the clock lock',' 挖 Pearl 时没有锁频'),detail:why?why[0]:T('It draws more power than it needs to.','功耗会比需要的高。'),fix:why&&!why[2]?null:'relock',wait:'lock:'+at,soon}
  if(!quiet)out.tags.push('unlocked')
  return end(quiet?busy?'checking':'open':'unlocked',busy&&quiet?'gray':'orange',busy?T('Changing over · being checked','切换中 · 核对中'):T('Mining Pearl without the lock','Pearl 未锁定'),busy?T('Checking','核对中'):T('Not locked','未锁频'),quiet?soon:T('Mining Pearl without the clock lock','挖 Pearl 时没有锁频'))
 }
 if(c.mode==='pearl'&&c.locked===true)return c.guard===true?end('locked','green',T('Power-save lock','节能锁定')):end('locked-unsure','gray',T('Locked · guard state unknown','有锁 · 守护状态未知'))
 // A lock on a card that is not mining Pearl (and not rented: that is the conflict above).
 if(c.locked){
  const say=T('Locked, but not mining Pearl','有锁，但不在跑 Pearl')
  raise('lock-without-job','held',name+T(' has the clock lock on but is not mining Pearl',' 锁频开着，但没有在挖 Pearl'),T('The lock is meant for Pearl mining only. The recovery check puts things back in step.','锁频只用于挖 Pearl。恢复检查会把状态重新对齐。'),'recover')
  return end('odd','orange',say,'',say)
 }
 if(c.mode==='standby')return end('standby','gray',T('Standby','待机'))
 // A low clock alone proves no lock: without a known job and a lock the card says so, and nothing more.
 return end('unknown','gray',!c.mode||c.mode==='unknown'||!N(c.mem)?T('Readings incomplete','数据不全'):T('Unknown','未知'))
}
// The lock in a word, for a mark or a badge. Old readings say so and nothing else.
function clockState(h,c){
 const w=cardWatch(h,c)
 return w.stale?{k:'stale',tone:'gray',text:T('Readings out of date','数据已过期')}:{k:w.k,tone:w.tone,text:w.text}
}
// The clock lock of a host's cards in a line: how many are power-save locked, how many rented with the lock released, and the
// rest one by one.
// A host added from the dashboard with the monitoring programs only (2026-12-19): no auto pricing, no market sampling, no clock
// lock, no repair orders yet. Their absence is no fault there: the page says what the host has instead of raising alarms.
const watchOnly=h=>!!h&&h.added===true&&h.auto!==true&&h.sampling!==true
function clockSum(h){
 // The lock can run without auto pricing: a host whose guards run is not monitoring only.
 if(watchOnly(h)&&h.cards.some(c=>c.guard===true))return lockSum(h)
 if(watchOnly(h))return {tone:'gray',text:T('Not set up · monitoring only','未开启 · 只装了监控')}
 return lockSum(h)
}
function lockSum(h){
 if(!h.cards.length)return {tone:'gray',text:T('No GPU readings','没有显卡数据')}
 if(!upToDate(h))return {tone:'gray',text:T('Readings out of date','数据已过期')}
 // Each card keeps its own word; only the two plain states are counted together. Orange only where a lock needs a person:
 // a card the guard is putting right on its own schedule does not colour the line.
 const s=h.cards.map(c=>({c,w:cardWatch(h,c)})),eco=s.filter(v=>v.w.k==='locked').length,free=s.filter(v=>v.w.k==='rented'&&v.c.locked===false).length,parts=[]
 if(eco)parts.push(T(`${eco} power-save locked`,`${eco} 张节能锁定`))
 if(free)parts.push(T(`${free} rented · lock released`,`${free} 张出租 · 已解锁`))
 // (A hold is named by its state alone here: which guard set it is on the card's own line and sheet.)
 for(const v of s)if(v.w.k!=='locked'&&!(v.w.k==='rented'&&v.c.locked===false))parts.push(`GPU ${num(v.c.index)} ${v.c.hold&&v.w.short?v.w.short:v.w.text}`)
 return {tone:s.some(v=>v.w.tags.some(t=>t!=='temperature'))?'orange':'',text:parts.join(' · ')}
}
// Auto pricing in a line: the asking price and the latest decision with its reason.
function priceSum(h){
 const plain=x=>String(x??'').replace(/<[^>]*>/g,'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").trim()
 if(watchOnly(h))return {tone:'gray',text:plain(price(h.price))+T(' · set on Lium',' · 在 Lium 上设置')}
 if(h.fixed)return {tone:'gray',text:T('Fixed price ','固定价格 ')+plain(price(h.price))}
 if(!h.auto)return {tone:'gray',text:T('Off · ','未开启 · ')+plain(price(h.price))}
 const d=h.last,r=d?.ok?plain(reason(d)):''
 return {tone:automation(h)?'orange':'',text:d?.action?plain(verdict(d))+(r?T(': ','：')+r:''):plain(price(h.price))}
}
// The two settings of a host's card, each a button that opens its sheet (owner, 2026-12-22: 「自动调价选项显示的字体太多了要更加
// 精简」; design A2: square buttons with a hairline, no PRO mark: 「为了干净就不要显示PRO了」). Each says its state in a few
// words; the whole of it (the decision's reason, every card's lock) is the button's tooltip and stands in its sheet.
function priceShort(h){
 const p=priceSum(h),d=h.last
 return watchOnly(h)||h.fixed||!h.auto||!d?.action?p:{tone:p.tone,text:decision(d)+' '+String(price(d.price)).replace(/<[^>]*>/g,'')}
}
function lockShort(h){
 if(watchOnly(h)&&!h.cards.some(c=>c.guard===true)||!h.cards.length||!upToDate(h))return clockSum(h)
 const s=h.cards.map(c=>({c,w:cardWatch(h,c)})),plain=v=>v.w.k==='locked'||v.w.k==='rented'&&v.c.locked===false
 const eco=s.filter(v=>v.w.k==='locked').length,free=s.filter(v=>v.w.k==='rented'&&v.c.locked===false).length,rest=s.filter(v=>!plain(v)),parts=[]
 if(eco)parts.push(T(`${eco} locked`,`${eco} 锁定`))
 if(free)parts.push(T(`${free} rented`,`${free} 出租`))
 // Cards in one state are named together: "GPU 0, 1 Checking"; past three of them by their number alone.
 const groups=new Map();for(const v of rest){const word=v.w.short||v.w.text;groups.set(word,[...(groups.get(word)||[]),v.c.index])}
 const named=[...groups].slice(0,2),more=rest.length-named.reduce((n,g)=>n+g[1].length,0)
 for(const [word,ids] of named)parts.push((ids.length>3?gpuCount(ids.length):'GPU '+ids.map(i=>num(i)).join(', '))+' '+word)
 if(more>0)parts.push('+'+more)
 return {tone:clockSum(h).tone,text:parts.join(' · ')}
}
function autoStrip(h){
 const i=data.hosts.indexOf(h),p=priceShort(h),c=lockShort(h),pl=priceSum(h).text,cl=clockSum(h).text
 const item=(act,icon,label,name,text,tone,long)=>`<button type="button" class="auto-item" data-act="${act}" title="${e(name+(cjk()?'：':': ')+long)}" aria-label="${e(name+(cjk()?'：':': ')+long)}">${I(icon,15)}<span>${label}</span><b${tone?` class="${tone}"`:''}>${e(text)}</b></button>`
 return `<div class="autos">${item('pricing'+i,'tag',T('Pricing','调价'),T('Auto pricing','自动调价'),p.text,p.tone,pl)}${item('clocks'+i,'frost',T('Clock lock','调频'),T('Auto clock lock','自动调频'),c.text,c.tone,cl)}</div>`
}
// A host that runs the monitoring programs only has neither setting: its sheet says so first and leads to turning PRO on
// (owner, 2026-12-22: 「只有点击这两个功能出现弹窗开启的时候如果没有PRO功能的才会推荐先去开启PRO功能」). The card itself shows no PRO mark.
const proFirst=h=>{
 // Two ways to be without it: the account's plan has no PRO (the plan sheet is the way), or the plan has it and this host does
 // not run the two programs yet (one command turns them on). A host that runs them on a live plan shows nothing.
 const plan=me?.workspace?.plan,off=!!plan&&!plan.live,bare=watchOnly(h)&&!h.cards.some(c=>c.guard===true)
 if(!off&&!bare)return ''
 const go=off?button('pbill',T('Plan and billing','订阅与账单'),T('Turn on PRO','开启 PRO'),'inspect primary'):canPro(h)?button('pro'+data.hosts.indexOf(h),proName(),T('Turn on PRO','开启 PRO'),'inspect primary'):''
 return `<div class="proask"><div><b>${I('bolt',15)}${T('A PRO feature','PRO 功能')}</b><span>${off?T('Auto pricing and the auto clock lock come with PRO. Monitoring stays free. Turn PRO on first to use them.','自动调价和自动调频属于 PRO 功能，监控始终免费。先开启 PRO 即可使用。'):T('Auto pricing and the auto clock lock are not on for this host yet. Turn PRO on for it first: one command to paste.','这台主机还没有开启自动调价和自动调频。先为它开启 PRO：粘贴一行命令即可。')}</span></div>${go}</div>`
}
// One card's lock in full: what it does, its clocks, draw and heat, its guard, its last lock and release (from this card's own
// events only), what it waits for, and when it was sampled. No unlock timings: the page has no reliable pair of stamps for them.
function cardSheet(h,c){
 const s=clockState(h,c),w=cardWatch(h,c),evs=(h.events||[]).filter(x=>x&&x.id&&x.id===c.id&&N(x.at))
 const lastOf=k=>evs.filter(x=>x.event===k).sort((a,b)=>b.at-a.at)[0]
 const lock=lastOf('lock'),free=lastOf('reset')
 const check={read:T('810 MHz read back','已读回 810 MHz'),short:T('released before readback','读回前已解锁'),unknown:T('not verified','未核实')}
 // What it waits for, as every other view says it; and for how long it has been seen unlocked, never a time it will end at.
 const why=w.stale?'':w.raise?textOf(w.raise.title.replace(cardName(c),'')).replace(/^[:：\s]+/,'')+T('. ','。')+w.raise.detail:w.mend?textOf(w.mend.title.replace(cardName(c),'')).replace(/^[:：\s]+/,'')+T('. ','。')+(w.mend.told||w.mend.soon):w.line
 return `<div class="clockcard"><div class="kvs">${kv(T('Workload','任务'),modeName(h,c))}
 ${kv(T('Memory / core','显存 / 核心'),unit(c.mem,'MHz')+' / '+unit(c.core,'MHz'))}
 ${kv(T('Draw','功耗'),unit(c.watts,'W'))}
 ${kv(T('Temperature','温度'),num(c.temp,0,'°C'))}
 ${kv(T('Guard','守护'),c.guard===true?T('Running','运行中'):c.guard===false?T('Stopped','已停止'):T('Unknown','未知'))}
 ${kv(T('Last lock','最近锁定'),lock?stamp(lock.at,true)+(check[lock.check]?' · '+check[lock.check]:''):T('No record','没有记录'))}
 ${kv(T('Last release','最近解锁'),free?stamp(free.at,true):T('No record','没有记录'))}
 ${why?`<div class="kv wide"><span>${T('Waiting for','等待原因')}</span><b>${e(why)}</b></div>`:kv(T('Waiting for','等待原因'),'—')}
 ${!w.stale&&N(w.age)&&c.locked===false&&c.mode!=='rented'?kv(T('Seen unlocked','已观察到未锁频'),w.age<60?T('just started','刚出现'):lasts(w.age)):''}
 ${kv(T('Sampled','采样时间'),stamp(h.at,true))}</div>
 ${s.k==='conflict'?`<p class="orange">${T('A rental and the lock mark show together. Check the host first; this page offers no way to force a lock.','租约和锁定标记同时出现，请先核实主机状态。本页不提供强制锁频。')}</p>`:''}</div>`
}
// ---- One GPU in full (owner, 2026-12-22: 「每张显卡的卡牌加上可以点击，用户点击后会有弹窗显示这个显卡的所有更加详细的信息，对租客来说
// 有用价值大的信息，弹窗的排版和设计要和这个卡牌一样好看」). The card's own head again, in the card's own look (what it does, what it earns
// an hour and after costs, its rental's end, its day so far); then every reading, with a bar where one helps; its income of the last
// seven days on the viewer's clock; what a renter picks a card by (the maker's figures of the model, the asking price, and the
// machine around it as its own program reads it); the rental's hand-over times; and its clock lock with the way to that sheet.
// Only what was read is shown: a figure that is not known is a dash, and no new amount is worked out here. ----
function openGpu(i,key){
 const h=data.hosts[i],c=h?.cards.find(c=>String(c.index??c.id)===key)
 if(!c)return
 const x=cardNow(h,c),sp=specOf(c.name||h.model),st=clockState(h,c),sys=sysOf(h)
 const cell=(label,value,sub='',bar='',tip='')=>`<div class="gsf"${tip?` title="${e(tip)}"`:''}><span>${label}</span><b>${value}</b>${bar}${sub?`<small>${sub}</small>`:''}</div>`
 const mhz=v=>N(v)?`${num(v)} <small>MHz</small>`:'—',gbs=(v,whole)=>N(v)?num(v/1024,whole&&v%1024===0?0:1):'—'
 const part=N(c.watts)&&sp?.w?Math.round(c.watts/sp.w*100):null
 const head=`<div class="gputile ${x.tone} gshero"><div class="spread"><div><b>${e(c.name||hostText(h))}</b><small>${e(brand(c,c.name||hostText(h)))||'&nbsp;'}</small></div>${badge(modeName(h,c),x.tone)}</div>
  <div class="earn"><span>${x.what}${x.own?tipFor('ownjob'):x.m==='pearl'?tipFor('pearlcard'):''}</span><strong>${x.value}</strong>${netText(x)}${leaseEndView(h,c)}<span class="pic">${chip(h,c)}</span></div>
  ${todayCard(h,c)}</div>`
 const now=`<h3>${T('Readings now','实时读数')} <small>${T('Sampled','采样时间')} ${stamp(h.at,true)}</small></h3>
 <div class="gsfigs">${cell(T('Temp','温度'),`<span${hot(c)?' class="orange"':''}>${num(c.temp,0,'°C')}</span>`,'',gauge(N(c.temp)?(c.temp-30)/60:null,hot(c)))}
 ${cell(T('Fan','风扇'),num(c.fan,0,'%'),'',gauge(N(c.fan)?c.fan/100:null))}
 ${cell(T('Power','功耗'),unit(c.watts,'W'),part!==null&&part<=100?T(`${part}% of the rated ${sp.w} W`,`额定 ${sp.w} W 的 ${part}%`):'',sp?gauge(N(c.watts)?c.watts/sp.w:null):'')}
 ${cell(T('GPU load','GPU 负载'),num(c.load,0,'%'),'',gauge(N(c.load)?c.load/100:null))}
 ${cell(T('Core clock','核心频率'),mhz(c.core))}
 ${cell(T('Memory clock','显存频率'),mhz(c.mem),e(st.text))}
 ${cell(T('VRAM used','显存用量'),gbs(c.used)+' / '+gbs(c.vram,true)+' <small>GB</small>','',gauge(N(c.used)&&N(c.vram)&&c.vram>0?c.used/c.vram:null))}
 ${cell(notes().guard[0],c.guard===true?T('Running','运行中'):c.guard===false?T('Stopped','已停止'):T('Unknown','未知'),'','',notes().guard[1])}</div>`
 // Its last seven days on the viewer's clock, as the Earnings page counts them (series()): the day's income, estimates marked.
 const days=series(7).map(w=>({w,l:w.lines.find(l=>l.h===h&&l.id===c.id)})),top=Math.max(0,...days.map(d=>d.l?d.l.c.income:0))
 const soft=d=>!!d.l&&(d.l.c.soft||d.l.how.norate),all=sum(days,d=>d.l?d.l.c.income:0),nets=days.filter(d=>d.l&&N(d.l.c.net)),net=nets.length?sum(nets,d=>d.l.c.net):null
 const week=days.some(d=>d.l)?`<h3>${T('Income','收入')} <small>${T('7 days','7 天')} · ${days.some(soft)?'≈ ':''}${usd(all/100)}${net===null?'':` · ${T('after fee and power ','扣费后 ')}${days.some(soft)?'≈ ':''}${usd(net/100)}`}</small></h3>
 <div class="gsdays">${days.map(d=>{const v=d.l?d.l.c.income:null,say=N(v)?(soft(d)?'≈ ':'')+usd(v/100):'—'
  return `<div class="gsd${d.w.today?' today':''}" title="${e((d.w.today?T('Today','今天'):d.w.date)+' · '+say+(d.l&&N(d.l.c.net)?' · '+T('after fee and power ','扣费后 ')+usd(d.l.c.net/100):''))}"><b>${say}</b><div class="gsbar"><i style="height:${N(v)&&top>0?Math.max(2,Math.round(v/top*100)):0}%"></i></div><span>${d.w.today?T('Today','今天'):d.w.date.slice(5)}</span></div>`}).join('')}</div>`:''
 const vgb=sp?.gb??(N(c.vram)&&c.vram>0?Math.round(c.vram/1024):null),kwh=drawNow([h])?.rate??rate,cost=sp&&N(kwh)?sp.w/1000*kwh:null
 const facts=`<h3>${T('What renters look at','租客看重的规格')}</h3>
 <div class="gsfigs">${cell(T('VRAM','显存'),N(vgb)?num(vgb)+' <small>GB'+(sp?' · '+sp.kind:'')+'</small>':'—',T('What renters pick by','租客按显存挑卡'))}
 ${cell(T('Memory bandwidth','显存带宽'),sp?num(sp.bw)+' <small>GB/s</small>':'—',T('Sets large-model inference speed','决定大模型推理速度'))}
 ${cell(T('Architecture','架构'),sp?sp.arch:'—',sp?T('Compute capability ','计算能力 ')+sp.cc:'')}
 ${cell(T('Rated power','额定功耗'),sp?num(sp.w)+' <small>W</small>':'—',N(cost)?T(`Cost ≈ ${price(cost)}/h`,`电费 ≈ ${price(cost)}/时`):'')}
 ${cell(T('Asking price','当前挂牌'),N(h.price)&&h.price>0?`${price(h.price)} <small>${T('/ GPU·h','/ 卡·小时')}</small>`:'—',plain(modeChip(h)))}
 ${sys?cell('RAM',N(sys.mem_used)&&N(sys.mem_total)?gbn(sys.mem_used)+' / '+gb(sys.mem_total):gb(sys.mem_total),N(sys.mem_used)&&N(sys.mem_total)?T('in use','已用'):T('in all','总量'))
  +cell(T('Node disk','节点磁盘'),N(sys.disk_free)&&N(sys.disk_total)?gbn(sys.disk_free)+' / '+gb(sys.disk_total):gb(sys.disk_free),T('free','可用'))
  +cell(T('Network now','当前网络'),`<i class="up">↑</i> ${mbps(sys.up)}`,`<i class="down">↓</i> ${mbps(sys.down)}`):''}</div>`
 const rent=c.lease&&timed(c.lease.start)?`<h3>${T('Rental','出租')}</h3><div class="kvs">${kv('',stamp(c.lease.start,true),'created')+kv('',num(c.lease.release,3,T(' s',' 秒')),'release')+kv('',num(c.lease.container,3,T(' s',' 秒')),'pod')}</div>`:''
 const lock=`<h3>${T('Auto clock lock','自动调频')}</h3><div class="lockhead">${badge(e(st.text),st.tone||'gray')}${Number.isInteger(c.index)?button('gpu'+i+'.'+c.index,T('Lock details','锁频详情'),T('Lock details','锁频详情'),'inspect'):''}</div>`
 modal(`${hostName(h)} · GPU ${num(c.index)}`,`<div class="gsheet" data-tone="${x.tone}">${head}${now}${week}${facts}${rent}${lock}</div>`,true,'gpu')
}
// The lock of one card, and how it saves power and heat (owner, 2026-12-21: 「点击以后会有弹窗显示更多细节和解释如何节能的」, 「如何节能降温」).
// Only what was read is given as a figure: no saving in watts or money, since nothing measured this card on the same job unlocked.
const lockButton=(h,c,body)=>Number.isInteger(c.index)?`<button type="button" class="lockbtn" data-act="lockinfo${data.hosts.indexOf(h)}.${c.index}" title="${e(T('Locked','已锁频'))}" aria-label="${e(T('Locked','已锁频')+T(' · details',' · 查看详情'))}">${body}</button>`:body
function openLock(i,idx){
 const h=data.hosts[i],c=h?.cards.find(c=>c.index===idx)
 if(!c)return
 const s=clockState(h,c)
 // A mark that is not the plain power-save lock (rented yet locked, a stopped guard, old readings) has its own full record.
 if(s.k!=='locked')return openClocks(i,idx,'log')
 const sup=Array.isArray(c.clk?.sup)?c.clk.sup.map(r=>r[0]).filter(N):[],full=sup.length?Math.max(...sup):null,rated=specOf(c.name||h.model)?.w,part=N(c.watts)&&rated?Math.round(c.watts/rated*100):null
 const mine=(h.events||[]).filter(x=>x&&x.id&&x.id===c.id&&N(x.at)),last=k=>Math.max(...mine.filter(x=>x.event===k).map(x=>x.at)),since=last('lock')>last('reset')?last('lock'):null
 const why=(icon,name,text)=>`<li>${I(icon,18)}<div><b>${name}</b><span>${text}</span></div></li>`
 modal(`${hostName(h)} · GPU ${num(c.index)}`,`<div class="lockhead">${badge(e(s.text),s.tone)}${since?`<small>${T('locked since ','锁定于 ')}${stamp(since,true)}</small>`:''}</div>
 <p class="dnote">${T('With no renter this card runs an idle job. The lock holds its clocks down meanwhile, so the job uses less electricity and the card stays cooler.','没有租客时，这张卡在跑空闲任务。节能锁在这段时间压低频率，让任务更省电、显卡更凉。')}</p>
 <div class="figs lockfigs">${figTile(T('Memory clock','显存频率'),unit(c.mem,'MHz'),full&&full>c.mem?T(`full speed ${num(full)} MHz`,`满频 ${num(full)} MHz`):'','mint')}${figTile(T('Core clock','核心频率'),unit(c.core,'MHz'),'')}${figTile(T('Draw','功耗'),unit(c.watts,'W'),part!==null&&part<=100?T(`${part}% of the rated ${rated} W`,`额定 ${rated} W 的 ${part}%`):'')}${figTile(T('Temperature','温度'),num(c.temp,0,'°C'),'')}</div>
 <h3>${T('How it saves power and heat','如何节能降温')}</h3>
 <ul class="lockwhy">${why('ram',T('Slower memory','显存降频'),T('The idle job hardly needs memory speed. At a low clock the memory uses far less power: most of the saving comes from here.','空闲任务几乎用不到显存速度。显存锁在低频后耗电大幅下降，省下的电大部分来自这里。'))}
 ${why('cpu',T('Capped core','核心限频'),T('The core\'s last few hundred MHz cost the most power and add little work. A ceiling leaves them out.','核心最后那几百 MHz 最费电，多出来的产出却很少。设一个上限，把这部分省掉。'))}
 ${why('therm',T('Less heat','温度更低'),T('Nearly all the power a card uses turns into heat. With less of it the card runs cooler, and its fans can turn slower and quieter.','显卡用的电几乎全部变成热量。用电少了，温度就低，风扇也能转得更慢、更安静。'))}
 ${why('bolt',T('Full speed for renters','出租时全速'),T('The lock is lifted as soon as this card is rented and comes back by itself after the rental.','这张卡一被租用就自动解锁，租约结束后再自动锁上，不影响租客。'))}</ul>
 <div class="lockfoot">${button(`clog${i}.${idx}`,T('Lock record','锁频记录'),T('Lock record','锁频记录')+I('next',14),'link')}</div>`,true,'lock')
}
// ---- Changing the rental mode: the rules, where to do it, and a check of the result (owner, 2026-12-18) ----
// The page cannot change a mode (the service holds read and price access only), so it explains, sends the owner to Lium's own
// node list, and confirms a change only from a fresh reading of Lium's own tier and effective tier that arrived after the check
// was pressed. Rules as Lium documents them (docs.lium.io, read 2026-12-18).
let tierWatch=null
const LIUM_NODES='https://provider.lium.io/nodes'
// Lium's GPU-swap rule for Secure (docs.lium.io, penalties and node tier, read 2026-12-18; owner, 2026-12-18): for Secure rentals
// from 17 December 2026 14:00 UTC, replacing a node's whole GPU set with another of the same model and count costs each rental
// on it 24 hours of its price (a notice or a quick restart does not waive it) and the node switches to FLEX; replaced while
// idle, no penalty, but FLEX all the same, back to Secure after 24 hours once no Secure rental pins it.
const swapRule=()=>T('Since 17 December 2026 (Secure rentals from 14:00 UTC): replacing the node\'s whole GPU set with another of the same model and count during a Secure rental costs 24 hours of that rental\'s price, even with a notice or a quick restart, and the node switches to FLEX. Replaced while idle: no penalty, but it still switches to FLEX and can go back to Secure after 24 hours, once no Secure rental pins it. Clock locks and unlocks are not a swap.','2026-12-17 起（UTC 14:00 之后开始的 Secure 租约）：Secure 出租期间把整组显卡换成同型号、同数量的另一组，罚该租约 24 小时租金，提前发维护通知或马上恢复都不能免，节点还会转成 FLEX。没人租时换卡不罚，但同样转成 FLEX，24 小时后且没有 Secure 租约时才能改回 Secure。锁频和解锁不算换卡。')
// On a Secure host's page, above its maintenance: with a rental running, what a swap would cost now (each rented card's lease
// rate, else the asking price, × 24 h); idle, that a swap moves it to FLEX.
function swapNote(h){
 if(modeOf(h).tier!=='secure')return ''
 const out=h.cards.filter(c=>c.mode==='rented'),fine=sum(out,c=>(N(c.lease?.rate)?c.lease.rate:N(h.price)?h.price:0)*24)
 const rule=` <a href="https://docs.lium.io/providers/rewards/penalties" target="_blank" rel="noopener noreferrer">${T('Lium\'s rule','Lium 规则')} <span aria-hidden="true">↗</span></a>`
 return out.length?`<p class="orange swapnote">${fine>0?T(`A Secure rental is running: do not swap GPUs now. Replacing the whole GPU set costs that rental 24 hours of its price (about ${usd(fine)} now) and switches the node to FLEX; a notice does not waive it.`,`Secure 租约进行中，现在不要换显卡：换整组显卡会罚这笔租约 24 小时租金（按现价约 ${usd(fine)}），节点还会转成 FLEX；提前发维护通知也不能免。`):T('A Secure rental is running: do not swap GPUs now. Replacing the whole GPU set costs that rental 24 hours of its price and switches the node to FLEX; a notice does not waive it.','Secure 租约进行中，现在不要换显卡：换整组显卡会罚这笔租约 24 小时租金，节点还会转成 FLEX；提前发维护通知也不能免。')}${rule}</p>`
  :`<p class="dnote swapnote">${T('Swapping GPUs: on a Secure node, replacing the whole GPU set switches it to FLEX even while idle (no penalty then); it can go back to Secure after 24 hours.','换卡提示：Secure 主机换整组显卡，即使没人租也会转成 FLEX（空闲时不罚款），24 小时后才能改回 Secure。')}${rule}</p>`
}
// Lium's own switches for a host (owner, 2026-12-18: what Lium's API can change is changed from this page, the rest is shown
// with Lium's steps and a link). The host's program asks Lium for pause, resume and recheck with the host's own Lium key;
// this page only names the action, as for a repair. A maintenance window needs a signed-in Lium account, so it is shown, with
// the earliest allowed start by Lium's rules (docs.lium.io, managing nodes, read 2026-12-18), and set on Lium.
const liumCache={}
const liumActs=()=>liumCache[lng]??=({
 pause:[T('Pause new rentals','暂停新租约'),T('Lium takes no new renter. A running rental keeps going; the pause applies when it ends. No idle pay while paused, and Lium\'s default job (Pearl) stops within about five minutes. It stays on until you resume.','Lium 不再接新租客。正在进行的租约照常运行，结束后才生效。暂停期间没有空闲补助，Lium 的默认任务（Pearl）约 5 分钟内停止。会一直暂停，直到你恢复。')],
 resume:[T('Resume new rentals','恢复新租约'),T('Lifts the pause, and the host is listed again. No idle pay until Lium\'s first check after the resume.','取消暂停，主机重新上架。恢复后到 Lium 第一次验证之前没有空闲补助。')],
 recheck:[T('Ask Lium to recheck now','请 Lium 立即复检'),T('After a fix, Lium\'s validator checks the host within a few minutes instead of at its next cycle. Once per host every 15 minutes.','修好之后，让 Lium 的验证器几分钟内检查这台主机，不用等下一轮。每台每 15 分钟最多一次。')]
})
// Spot or Secure from this page (owner, 2026-12-18: "Build as recommended"). The host changes the tier on Lium with a key of
// its own that only the owner puts on it, then its pricing settings, and only while no card is rented. Lium allows one change
// per node in any 24 hours (docs.lium.io, node tier, read 2026-12-18). The price band is not touched.
const tierCache={}
const tierActs=()=>tierCache[lng]??=({
 tosecure:[T('Switch to Secure','切换到 Secure'),T('From now on Lium lists the host as Secure: idle pay at the Secure rate and extra pay while rented, but an interrupted Secure rental costs 24 hours of its price. Lium shows a Secure host only while it meets every idle-pay requirement, the price at or under Lium\'s soft limit included; otherwise it hides it from Secure, with no penalty. The pricing settings follow; the price band stays. No other change for 24 hours.','Lium 从现在起把主机挂在 Secure：空闲补助按 Secure 费率，出租时有额外奖励；但 Secure 租约中断要扣 24 小时租金。主机要满足全部空闲补助条件（包括价格不超过 Lium 的软上限）才会出现在 Secure 列表，否则会被隐藏，不处罚。调价设置随之切换，价格区间不变。24 小时内不能再切换。')],
 tospot:[T('Switch to Spot','切换到 Spot'),T('From now on Lium lists the host as Spot: idle pay only while Lium\'s default job runs, at most 80% of the Secure rate, no extra pay while rented and no interruption penalty. The pricing settings follow; the price band stays. No other change for 24 hours.','Lium 从现在起把主机挂在 Spot：只有运行 Lium 默认任务时才有空闲补助，最多为 Secure 的 80%；出租时没有额外奖励，也没有中断处罚。调价设置随之切换，价格区间不变。24 小时内不能再切换。')]
})
const isTier=a=>Object.hasOwn(tierActs(),a)
const acts=()=>({...repairs(),...liumActs(),...tierActs()})
const isLium=a=>Object.hasOwn(liumActs(),a)
const isoAt=t=>new Date(t*1000).toISOString().slice(5,16).replace('T',' ')
const utcAt=(t,u)=>`<span class="utc">${isoAt(t)}${N(u)?' – '+isoAt(u):''} UTC</span>`
// The host's switches as Lium last read them: paused (pending while a rental runs), and a maintenance window that is on now
// or still ahead. null: the host does not report them (a host program from before 2026-12-18).
function liumState(h){
 const l=thing(h.lium)?h.lium:null
 if(!l)return null
 const paused=N(l.pause),w=thing(l.notice)&&N(l.notice.start)&&!l.notice.finished&&!l.notice.removal?l.notice:null,end=w&&N(w.end)?w.end:null
 const live=!!w&&data.time>=w.start&&(end===null||data.time<end),ahead=!!w&&data.time<w.start
 return {paused,since:paused?l.pause:null,pending:paused&&renting(h),window:live||ahead?w:null,live,ahead,end,removal:thing(l.notice)&&l.notice.removal===true?l.notice:null}
}
// Offline is expected, not a problem, while the host is paused with no renter or in its maintenance window (Lium: a paused idle
// node sends no offline alerts; a window is not billed and not penalised).
const offDuty=h=>{const s=liumState(h);return !!s&&(s.paused&&!s.pending||s.live)}
const liumBadge=h=>{const s=liumState(h);return !s?'':(s.live?badge(T('In maintenance','维护中'),'violet'):'')+(s.removal?badge(T('Removal set','已设下架'),'orange'):'')
 +(s.paused?badge(s.pending?T('Pause after this rental','本单结束后暂停'):T('New rentals paused','新租约已暂停'),'gray'):'')+(s.ahead?badge(T('Maintenance ','维护 ')+clock(s.window.start,true),'gray'):'')}
function liumPart(h){
 const i=data.hosts.indexOf(h),s=liumState(h),spot=modeOf(h).tier==='spot',soon=data.time+(spot?1800:86400),later=data.time+2*86400
 const out=(href,text)=>`<a href="${href}" target="_blank" rel="noopener noreferrer">${text} <span aria-hidden="true">↗</span></a>`
 const row=(a,state)=>{const [name,what]=liumActs()[a],o=lastOrder(i,a)
  const refused=o?.state==='failed'&&o.note==='failed'?`<small class="orange">${T('Usually the host\'s Lium API key lacks this permission. Keys are made on Lium under Settings → API tokens.','多半是主机上的 Lium API 密钥没有这项权限。密钥在 Lium 的 Settings → API tokens 里创建。')}</small>`:''
  return `<div class="job"><div><b>${name}</b><small>${what}</small>${refused}</div><div class="last">${state?`<small>${state}</small>`:''}${o?badge(orderState(o)[0],orderState(o)[1]):''}</div><div class="fix">${s?fixButton(i,a,true):''}</div></div>`}
 // A host that does not report these runs an older program, which would not know the actions either: no buttons until it does.
 const now=!s?watchOnly(h)?T('Only monitoring is installed on this host: use Lium\'s page for this.','这台主机只装了监控：请在 Lium 页面操作。'):T('This host\'s program is older and cannot do this yet.','这台主机的程序是旧版，暂时不能在这里操作。')
  :s.pending?T('Pause asked; it applies when the running rental ends','已申请暂停，当前租约结束后生效')
  :s.paused?T('Paused since ','已暂停，自 ')+stamp(s.since,true):T('Taking new rentals','正在接新租约')
 // Local times first, then the same times in UTC on a line of their own: the zone Lium's form uses.
 const w=s?.window,late=w?.late?' · '+T('Late Notice','临时通知'):''
 const win=!s?'—':w?(s.live?T('In maintenance until ','维护中，至 ')+(s.end?stamp(s.end,true)+late+'<br>'+utcAt(s.end):'—'+late)
   :T('Scheduled ','已安排 ')+stamp(w.start,true)+(s.end?' – '+stamp(s.end,true):'')+late+'<br>'+utcAt(w.start,s.end))
  :s.removal?T('Removal set for ','已设永久下架：')+stamp(s.removal.start,true)+'<br>'+utcAt(s.removal.start):T('None scheduled','没有安排')
 const guide=`<details class="liumguide"><summary>${T('How to schedule maintenance on Lium','在 Lium 安排维护的步骤')}</summary>
 <p>${T('Lium sets maintenance windows only from a signed-in account, not with the host\'s API key, so this page cannot set one for you. The earliest starts by Lium\'s rules, from now:','维护时间只能在登录后的 Lium 账户里设置，主机上的 API 密钥设置不了，所以看板没法代你设置。按 Lium 的规则，从现在算最早可以开始：')}</p>
 <ul><li>${T('Up to 60 minutes: ','60 分钟以内：')}<b>${stamp(soon,true)}</b> <small>${utcAt(soon)}</small> ${spot?T('(30 minutes\' notice on Spot)','（Spot 提前 30 分钟即可）'):T('(24 hours\' notice)','（需提前 24 小时）')}</li>
 <li>${T('Up to 24 hours: ','24 小时以内：')}<b>${stamp(later,true)}</b> <small>${utcAt(later)}</small> ${T('(48 hours\' notice)','（需提前 48 小时）')}</li>
 <li>${T('Over 6 hours: once in any 30 days for all your nodes. At most 24 hours per node in any 7 days.','超过 6 小时：所有节点每 30 天只能一次。每台每 7 天最多 24 小时。')}</li>
 <li>${T('During a window renters are not billed; the host earns no idle pay and takes no penalty.','维护期间租客不计费；主机没有空闲补助，也不受罚。')}</li>
 <li>${T('Too late for that: a Late Notice, at most 3 hours, once in 30 days. If a Secure renter asks to end the rental during it, you owe up to 24 hours of its price.','来不及：可以发临时通知，最多 3 小时，每 30 天一次；期间 Secure 租客要求退租，要赔最多 24 小时租金。')}</li>
 <li>${T('No renter on the host? No window is needed: pause new rentals above, then switch it off for repairs. A paused idle node sends no offline alerts.','没人在租？不需要维护通知：先在上面暂停新租约，再关机维修。暂停的空闲节点不会发离线提醒。')}</li></ul>
 <ol><li>${T('Open Lium\'s node list and choose this host.','打开 Lium 节点列表，选这台主机。')}</li>
 <li>${T('Click Add Notice Period, pick the start time (UTC) and enter the length in minutes (1440 at most).','点 Add Notice Period，选开始时间（UTC），填时长（分钟，最多 1440）。')}</li>
 <li>${T('Read the terms the form shows, then click Add.','看清表单列出的条件，再点 Add。')}</li>
 <li>${T('Done early: click I have finished on the node\'s page, with the renters\' containers still running.','提前完成：在节点页面点 I have finished，租客的容器要保持运行。')}</li></ol>
 <p class="dnote">${out(LIUM_NODES,T('Lium nodes','Lium 节点列表'))} · ${out('https://docs.lium.io/providers/portal/managing-nodes#notice-period-management',T('Lium\'s maintenance rules','Lium 维护规则'))}</p></details>`
 return `<div class="liumpart"><h3>${T('On Lium','Lium 设置')}</h3>
 ${row(s?.paused?'resume':'pause',now)}${row('recheck','')}
 <div class="job"><div><b>${T('Maintenance window','维护时间')}</b><small>${T('Set on Lium only: it needs a signed-in account.','只能在 Lium 设置：需要登录账户。')}</small></div><div class="last"><small>${win}</small></div><div class="fix">${out(LIUM_NODES,T('Open Lium','打开 Lium'))}</div></div>
 ${guide}</div>`
}
// The switch in the mode panel: the button for the other mode, or why there is none, with Lium's own answer as the host last
// had it (every ten minutes). The host checks everything again when the order arrives.
const tierWhy=c=>({rented:T('a rental is running','有租约在运行'),recent_tier_change:T('it changed in the last 24 hours','24 小时内切换过'),
 cluster_member:T('it is in a multi-node cluster job','在多节点集群任务中'),flex_pinned:T('it is held in FLEX after a GPU swap','换卡后被固定在 FLEX')})[c]||T('another reason','其他原因')
// Lium has the node in one mode and the host's pricing settings still say the other (changed on Lium's page, or a switch that
// stopped half-way): the order for the mode Lium already has then changes the settings only, and the price is free again.
const tierBehind=h=>{const on=h.platform?.tier,own=h.tiers?.own;return ['spot','secure'].includes(on)&&['spot','secure'].includes(own)&&on!==own}
const tierCatchUp=()=>T('Lium already has this mode. This only brings the host\'s pricing settings in line with it; nothing changes on Lium.','Lium 上已经是这个模式。这一步只把主机的调价设置改成一致，不会改动 Lium。')
function tierSwitch(h,i){
 const sw=thing(h.switch)?h.switch:null,m=modeOf(h),cur=tierKey(h.platform?.tier),behind=tierBehind(h),target=behind?cur:cur==='secure'?'spot':cur==='spot'?'secure':null
 const last=[lastOrder(i,'tosecure'),lastOrder(i,'tospot')].filter(Boolean).sort((a,b)=>b.created-a.created)[0]
 const head=`<h3>${T('Switch the mode','切换模式')}</h3>`,tail=last?`<div class="tierlast"><small>${actName(last.action,i)}</small>${progress(last)}</div>`:''
 const say=t=>head+`<p class="dnote">${t}</p>`+tail
 if(!sw&&watchOnly(h))return say(T('Only monitoring is installed on this host, so the mode is switched on Lium\'s page, as below.','这台主机只装了监控，模式请按下面的步骤在 Lium 页面切换。'))
 if(!sw)return say(T('This host\'s program is older and cannot switch from here. Use Lium\'s page, as below.','这台主机的程序是旧版，不能在这里切换，请按下面的步骤在 Lium 网页上切换。'))
 if(!sw.pricer)return say(T('The pricing program on this host prices one mode only, so the mode is not switched from here. Switched on Lium, auto pricing would hold the price.','这台主机的调价程序只支持一种模式，所以不在这里切换。如果在 Lium 上切换，自动调价会保持价格不动。'))
 if(!sw.key)return say(T('One step left: make a Lium API key with only the tier and read scopes (Lium → Settings → API tokens) and put it on the host as /etc/stelux-fleet/lium-tier-token, readable by root only. The pricing key is not used for this.','还差一步：在 Lium → Settings → API tokens 新建一个只勾 tier 和 read 的 API 密钥，放到主机上的 /etc/stelux-fleet/lium-tier-token（只有 root 可读）。切换不用调价密钥。'))
 if(sw.refused)return say(T('Lium refused the tier key on the host: it lacks the tier scope, or it was deleted. Make a new one with tier and read and put it in its place.','Lium 不接受主机上的切换密钥：缺少 tier 权限，或已被删除。请新建一个勾选 tier 和 read 的密钥替换它。'))
 if(!target)return say(m.tier==='flex'?T('FLEX is not switched from here.','FLEX 不在这里切换。'):T('Lium\'s reading of the tier is not in yet.','还没有 Lium 的档位读数。'))
 const action='to'+target,may=!behind&&thing(sw[target])?sw[target]:null,o=lastOrder(i,action)
 const why=renting(h)?T('A card is rented. The host switches only while no card is rented, so no renter is affected.','有显卡在租。主机只在没有显卡在租时切换，保证不影响租客。')
  :may&&!may.ok?T('Lium does not allow it now: ','Lium 现在不允许：')+(Array.isArray(may.why)&&may.why.length?may.why.map(tierWhy).join(/^(zh|ja)/.test(lng)?'、':', '):T('no reason given','没有给出原因'))+(/^(zh|ja)/.test(lng)?'。':'.')
   +(may.why?.includes('recent_tier_change')&&m.since&&m.since+86400>data.time?T(' Next change from ','最早可在 ')+stamp(m.since+86400,true)+(zh?' 再切换。':/^(zh|ja)/.test(lng)?'。':'.'):''):''
 const off=why||!canFix()||shut(i)||underway(o)||posting===i+'-'+action
 const said=N(sw.at)?T('Lium\'s answer, read ','Lium 的答复，读取于 ')+stamp(sw.at,true)+T('. The host asks again before it switches.','。主机切换前会再问一次。'):T('No answer from Lium yet. The host asks it before it switches.','还没有 Lium 的答复，主机切换前会先问。')
 return head+`<div class="tierswitch">${behind?'':`<p>${T(`Now ${tierText(cur)}. Switch to ${tierText(target)}:`,`现在是 ${tierText(cur)}。切换到 ${tierText(target)}：`)}</p>`}
 <p class="dnote">${behind?tierCatchUp():tierActs()[action][1]}</p>
 ${why?`<p class="orange">${why}</p>`:''}<p class="dnote">${behind?'':said}${canFix()&&shut(i)?' '+shut(i):''}</p>
 <div class="tieracts">${button('fix'+i+'-'+action,tierActs()[action][0],tierActs()[action][0],'inspect primary',off?' disabled':'')}</div></div>`+tail
}
function tierResult(h){
 const w=tierWatch,p=thing(h?.platform)?h.platform:null,m=modeOf(h)
 if(!p||!tierKey(p.tier)&&!tierKey(p.effective))return T('This host does not report Lium\'s reading of its tier yet, so a change cannot be confirmed here. It stays to be confirmed.','这台主机还没有上报 Lium 平台的档位读数，这里无法核对，保持待核实。')
 if(!(N(p.at)&&p.at>w.at))return T(`No new reading from Lium yet (latest ${stamp(p.at,true)}). The host reports once a minute: check again in a minute or two.`,`还没有新的 Lium 平台读数（最近一次 ${stamp(p.at,true)}）。矿机每分钟上报一次，请一两分钟后再核对。`)
 if(m.k==='ok')return T(`Confirmed: Lium reads ${tierText(m.tier)} and pays as ${tierText(m.tier)} (read at ${stamp(p.at,true)}).`,`已核对：Lium 平台设置为 ${tierText(m.tier)}，并按 ${tierText(m.tier)} 计费（读取于 ${stamp(p.at,true)}）。`)
 return modeSay(h)
}
function tierRedraw(){
 const el=$('#modal'),box=el?.open?el.querySelector('.tierpanel .tiercheck'):null
 if(tierWatch&&box&&data?.hosts[tierWatch.i])box.innerHTML=tierResult(data.hosts[tierWatch.i])
}
function openTier(i){
 const h=data.hosts[i]
 if(!h)return
 if(tierWatch?.i!==i)tierWatch=null
 const m=modeOf(h),rented=h.cards.filter(c=>c.mode==='rented').length
 const rows=[['Secure',T('Yes','有'),T('Yes','有'),T('Yes: 24 hours of the rental\'s price','有：扣 24 小时租金')],
  ['FLEX',T('About midway between Spot and Secure','约在 Spot 与 Secure 之间'),T('75% of Secure\'s','Secure 的 75%'),T('As Secure','同 Secure')],
  ['Spot',T('Only while Lium\'s default job runs, at most 80% of the Secure rate','仅在运行 Lium 默认任务时发放，最多为 Secure 的 80%'),T('None','无'),T('None','无')]]
 const doc=(href,name)=>`<a href="${href}" target="_blank" rel="noopener noreferrer">${name}</a>`
 modal(`${hostName(h)} · ${T('Rental mode','租赁模式')}`,`<div class="tierpanel">
 <p class="tiernow"><b>${e(m.short)}</b><br><small>${modeSay(h)}</small></p>
 ${privateView?tierSwitch(h,i):''}
 <table class="tiertable"><thead><tr><th scope="col">${T('Mode','模式')}</th><th scope="col">${T('Idle pay','空闲补贴')}</th><th scope="col">${T('Rented extra','出租额外奖励')}</th><th scope="col">${T('Interruption penalty','中断处罚')}</th></tr></thead>
 <tbody>${rows.map(r=>`<tr${tierKey(r[0].toLowerCase())===m.tier?' class="now"':''}><th scope="row">${r[0]}</th><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td></tr>`).join('')}</tbody></table>
 <ul class="tierrules">
 <li>${T('A node changes tier at most once every 24 hours, either way.','每 24 小时最多切换一次，方向不限。')}</li>
 <li>${T('With a rental running: Spot to Secure is allowed (the running rental keeps Spot terms to its end); Secure or FLEX to Spot waits for the rental to end; Secure and FLEX switch at once, and the whole node is paid at the new tier from then on. A node in a multi-node cluster job cannot change until the job ends.','有租约时：Spot 改 Secure 可以切换（正在运行的租约仍按 Spot 条件到结束）；Secure 或 FLEX 改 Spot 要等租约结束；Secure 与 FLEX 互换立即生效，整台主机从那一刻起按新档位计费。多节点集群任务期间不能切换。')}</li>
 <li>${T('A Secure (or FLEX) rental that ends while the node is down for over 45 minutes, or is closed by the provider, costs 24 hours of its price: withheld from that rental\'s fees, the rest owed from later rent. Idle pay is never touched, and notice given 24 hours ahead waives it. Spot rentals are never charged.','Secure（或 FLEX）租约在节点掉线超过 45 分钟时结束、或被提供方关闭，会被扣 24 小时租金：先从这笔租约的收入里扣，不足部分记为欠款，从以后的租金里扣，不动空闲补贴；提前 24 小时设置下线通知可免除。Spot 租约不处罚。')}</li>
 <li>${swapRule()}</li></ul>
 <p class="dnote">${T('Lium\'s own words: ','官方说明：')}${doc('https://docs.lium.io/providers/portal/node-tier',T('Node tier','节点档位'))} · ${doc('https://docs.lium.io/providers/rewards/penalties',T('Penalties','中断处罚'))} · ${doc('https://docs.lium.io/providers/rewards/idle-pay',T('Idle pay','空闲补助'))} · ${doc('https://provider.lium.io/rewards-calculator',T('Rewards calculator (today\'s rates)','奖励计算器（当日费率）'))}</p>
 ${rented?`<p class="orange">${T(`${rented} GPU${rented>1?'s are':' is'} rented on this host now. Make sure a change cannot interrupt the rental: an interrupted Secure rental is penalised.`,`这台主机现在有 ${rented} 张卡在出租。切换前请确认不会中断租约：Secure 租约中断会被处罚。`)}</p>`:''}
 ${privateView?'':`<p class="dnote">${T('This page does not change the mode itself.','本页不直接切换模式。')}${m.tier==='flex'?T(' FLEX is shown here as Lium reports it.',' FLEX 档位这里只做显示。'):''}</p>`}
 ${privateView?`<h3>${thing(h.switch)&&h.switch.pricer&&h.switch.key?T('Or change it on Lium\'s page','也可以在 Lium 网页上切换'):T('Change it at Lium','去 Lium 切换')}</h3>
 <ol class="tiersteps"><li>${T(`Open Lium's node list and choose this host (${e(h.model||'')}).`,`打开 Lium 节点列表，选择这台主机（${e(h.model||'')}）。`)}</li>
 <li>${T('Press Change Tier, choose the mode and confirm. The dialog shows when the next change is allowed (UTC).','点 Change Tier，选择目标模式并确认。对话框会显示下一次允许切换的时间（UTC）。')}</li>
 <li>${T('Come back and press Check again. The change counts as done only when a new reading from Lium shows the tier set and the tier paid both in the new mode.','回到这里点「刷新核对」。只有 Lium 平台的新读数显示设置档位和计费档位都已是新模式时，才算切换成功。')}</li></ol>
 <div class="tieracts"><a class="tierlink" href="${LIUM_NODES}" target="_blank" rel="noopener noreferrer">${T('Go to Lium','去 Lium 切换')} <span aria-hidden="true">↗</span></a>${button('tiercheck'+i,T('Check again','刷新核对'),T('Check again','刷新核对'),'tiercheckbtn')}</div>
 <p class="tiercheck" aria-live="polite">${tierWatch?tierResult(h):''}</p>`:''}</div>`,true,'tier')
}
// Market readings on their own scale, with the host's asking price drawn across them, and the Secure median as a dash across
// each reading's column (a dashed series beside the bars) where the sample carries it.
// The stretch the market samples are shown for: the day filter's days, from the first one's start to the last one's end.
function marketWindow(){const w=localDays(period,dayRange,dayHrs);return {from:w[0].from,end:w.at(-1).end,first:w[0].date,last:w.at(-1).date,one:w.length===1,wins:w}}
// ---- The market chart's bars (owner, 2026-12-19: the demo's look, then 「当选择任意timing filter的时候图表都和demo的看着一样」) ----
// The window in equal slots, as the demo's row of bars (owner, 2026-12-19: 「这个demo的这个bar 的密集程度刚刚好…当用户选择不同filter
// 的时候自动选择这个密集程度的不同的时间点」): the slot of MKUNITS (hours) whose count is nearest MKAIM, the longer on a tie (8 h:
// 20 minutes, 24; 24 h: an hour, 24; 7 days: 8 hours, 21; 14 days: 16 hours, 21; 30 days: 36 hours, 20). A slot that divides a
// day starts at each local midnight; whole days group days; any other runs on from the window's start. Up to the slot that holds
// now. A slot's bar is the median of its readings; a slot without one has no bar.
const MKAIM=22,MKUNITS=[1/3,1/2,1,2,3,4,6,8,12,16,24,36,48,72,96,168]
const md=t=>wall(t).date.slice(5)
function mkSlots(win){
 const len=win.end-win.from,off=x=>Math.abs(Math.ceil(len/(x*3600))-MKAIM),u=MKUNITS.reduce((b,x)=>off(x)<=off(b)?x:b),s=Math.round(u*3600)
 const ws=win.wins||[{from:win.from,end:win.end}],list=[]
 if(u>=24&&u%24===0)for(let k=0;k<ws.length;k+=u/24){const g=ws.slice(k,k+u/24);list.push({from:g[0].from,end:g.at(-1).end})}
 else if(u<1||24%u===0)for(const w of ws)for(let t=w.from;t<w.end;t+=s)list.push({from:t,end:Math.min(t+s,w.end)})
 else for(let t=win.from;t<win.end;t+=s)list.push({from:t,end:Math.min(t+s,win.end)})
 const upto=list.filter(x=>x.from<=data.time)
 return {u,list:upto.length?upto:list.slice(0,1)}
}
// A group's name: its day (or days), or its day and hours.
const mkSpanName=(a,b)=>b-a>=86400&&hhmm(a)==='00:00'&&hhmm(b)==='00:00'?(b-a===86400?md(a):md(a)+' – '+md(b-1)):b-a>=86400?md(a)+' '+hhmm(a)+' – '+md(b)+' '+hhmm(b):md(a)+' '+hhmm(a)+'–'+(hhmm(b)==='00:00'?'24:00':hhmm(b))
// Each reading is already a median (of the comparable same-tier asks, the host's own left out), so the legend gives the range of
// those medians, never a "lowest" that reads like the cheapest listing (owner, 2026-12-19: 「最低还是0.48」 while one listing asks 0.45).
const mkLen=hrs=>hrs<1?T(`${Math.round(hrs*60)} min`,`${Math.round(hrs*60)} 分钟`):hrs<24||hrs%24?T(`${hrs} h`,`${hrs} 小时`):hrs===24?T('a day','一天'):T(`${hrs/24} days`,`${hrs/24} 天`)
const mkUnit=hrs=>T(`Each step: ${mkLen(hrs)}, the median ask of comparable listings`,`每一段：${mkLen(hrs)}内可比挂牌的中位价`)
const mkRange=(lo,hi)=>`<span>${T('Median asks','中位价')} <b>${lo===hi?price(lo):price(lo)+' – '+price(hi)}</b></span>`
// The readings of one day of the window, their middle and their range (the median of an even count is the mean of the middle two).
const middle=v=>{const s=[...v].sort((a,b)=>a-b);return {lo:s[0],hi:s.at(-1),mid:(s[(s.length-1)>>1]+s[s.length>>1])/2,n:s.length}}
const inWindow=(m,w)=>N(m.at)&&m.at>=w.from&&m.at<w.end
// The market bars' slider: which bar the arrow keys left shown, by host, tier and window.
const mkPos=new Map()
// ---- The market chart as ranges (owner, 2026-12-19: 「这些bar应该显示的是市场采样的其他矿机的价格，然后显示目前我设定的价格在哪里…
// 每次采样观看目前市场的价格波动然后给出价格推荐和目前的价格位置」) ----
// A reading: when, how many hours it covers (0: an older reading, its median alone), the lowest and highest ask of the comparable
// listings, their median, the cheapest one free, how many listings. A newer host keeps one an hour from its pricing review
// (h.mh; six hours to a row after a week); before its first one, the older readings (h.market) stand as they are. Only this
// host's own tier, and nothing from before its pricing took that tier on.
function mkReadings(h,win,fine){
 const own=ownTier(h),since=N(h.platform?.since)?h.platform.since:0
 const conv=(rs,hrs)=>(Array.isArray(rs)?rs:[]).filter(r=>Array.isArray(r)&&r[0]>=since).map(r=>({at:r[0],hrs:hrs??r[1],lo:r[2],hi:r[3],mid:r[4],cheap:r[5],n:r[6]}))
 let rows=conv(h.mh)
 // Only a host whose probe keeps the market by the hour (since 2026-12-19); an older probe keeps the chart of samples. Just after a
 // tier change the twenty-minute rows come before the first whole hour of the new tier: they count on their own.
 const f=fine?conv(h.mf,1/3):[]
 if(!rows.length&&!f.length)return []
 if(f.length)rows=[...rows.filter(r=>r.at<f[0].at),...f]
 const first=rows[0].at
 const old=(h.market||[]).filter(m=>N(m.at)&&N(m.price)&&m.at<first&&(!own||sampleTier(h,m)===own)).map(m=>({at:m.at,hrs:0,lo:m.price,hi:m.price,mid:m.price,cheap:null,n:null,m}))
 return [...old,...rows].filter(r=>r.at<win.end&&r.at+Math.max(r.hrs*3600,1)>win.from).sort((a,b)=>a.at-b.at)
}
// Readings together: the lowest and highest ask of any, the median of their medians, the cheapest free, the most listings.
const mkGroup=xs=>{const cs=xs.map(x=>x.cheap).filter(N),ns=xs.map(x=>x.n).filter(N)
 return {lo:Math.min(...xs.map(x=>x.lo)),hi:Math.max(...xs.map(x=>x.hi)),mid:middle(xs.map(x=>x.mid)).mid,cheap:cs.length?Math.min(...cs):null,n:ns.length?Math.max(...ns):null,old:xs.every(x=>!x.hrs)}}
const wide=r=>r.hi-r.lo>.0005
// Where an ask stands against readings.
const mkWhere=(ask,r)=>ask<r.lo-.0005?T('yours under all of them','你的比它们都便宜'):ask>r.hi+.0005?T('yours over all of them','你的比它们都贵'):
 Math.abs(ask-r.mid)<.0005?T('yours at their median','你的等于中位'):ask<r.mid?T(`yours ${price(r.mid-ask)} under their median`,`你的比中位低 ${price(r.mid-ask)}`):T(`yours ${price(ask-r.mid)} over their median`,`你的比中位高 ${price(ask-r.mid)}`)
const mkSay=(r,ask)=>(wide(r)?T('Asks ','挂牌 ')+price(r.lo)+'–'+price(r.hi)+' · '+T('median ','中位 ')+price(r.mid):T('Median ask ','中位价 ')+price(r.mid))+
 (N(r.cheap)?' · '+T('cheapest free ','最便宜的空闲 ')+price(r.cheap):'')+(N(r.n)?' · '+T(`${r.n} listing${r.n>1?'s':''}`,`${r.n} 个挂牌`):'')+(N(ask)?' · '+mkWhere(ask,r):'')
const mkUnitR=u=>u<=1?T('Each column: an hour\'s lowest to highest ask','每列：1 小时内可比挂牌的最低到最高价'):u<24?T(`Each column: ${u} hours' lowest to highest ask`,`每列：${u} 小时内可比挂牌的最低到最高价`):
 u===24?T('Each column: a day\'s lowest to highest ask','每列：一天内可比挂牌的最低到最高价'):T(`Each column: ${u/24} days' lowest to highest ask`,`每列：${u/24} 天内可比挂牌的最低到最高价`)
// Under the bars (owner, 2026-12-20: 「这里的自动调价选项还是不够清晰简洁」): three figures side by side, each with one short line:
// your ask (its place among the comparable listings, yours counted), the cheapest free comparable listing (the price to beat) and
// the suggestion (against your ask, and what set it); then the spread of the listings in one line. The long reasons are in the tips.
// The listings are the newest review's (h.mnow; the host's own left out), the cheapest free the review's own (h.loop), else theirs.
function mkKpis(h,lastC,at){
 const m=h.mnow,L=h.loop,ask=N(h.price)?h.price:null,a=m&&Array.isArray(m.a)&&m.a.length?m.a:null
 const n=a?sum(a,x=>x[1]):0,free=a?sum(a,x=>x[2]):0,frees=a?a.filter(x=>x[2]>0).map(x=>x[0]):[]
 const cheap=N(L?.cheapest)?L.cheapest:frees.length?Math.min(...frees):N(lastC?.cheap)?lastC.cheap:null
 const cell=(cls,label,value,cap)=>`<div class="${cls}"><span>${label}</span><b>${value}</b><small>${cap||'&nbsp;'}</small></div>`
 let rank=''
 if(a&&N(ask)){const less=sum(a.filter(x=>x[0]<ask-.0005),x=>x[1]),same=sum(a.filter(x=>Math.abs(x[0]-ask)<=.0005),x=>x[1])
  rank=same?T(`#${less+1} cheapest of ${n+1} (tied)`,`${n+1} 个中并列第 ${less+1} 便宜`):T(`#${less+1} cheapest of ${n+1}`,`${n+1} 个中第 ${less+1} 便宜`)}
 const cells=[]
 let set=''
 if(N(ask))cells.push(cell('k-ask',T('Your ask','你的挂牌'),price(ask),rank))
 if(N(cheap))cells.push(cell('k-cheap',T('Cheapest free','最便宜空闲'),price(cheap),a?T(`${free} free now`,`${free} 个现在空闲`):''))
 // The median rule (owner, 2026-12-22: a suggestion from the listings' median, now and over the last days, not from the one
 // cheapest free listing): a review that works by it says so with a spread of 0; its reason and the tip are then the rule's own.
 if(L&&N(L.target)&&L.spread===0){
  const s=L.target,c=x=>Math.floor(x*100+1e-6),sc=Math.round(s*100),cap=N(L.paid)?c(L.paid+.01):null,top=N(h.ceiling)?c(h.ceiling):null,fl=N(h.floor)?Math.round(h.floor*100):null
  const med=a?middle(a.flatMap(x=>Array(Math.min(x[1],1000)).fill(x[0]))).mid:null,mc=N(med)?c(med):null
  const [why,short]=N(mc)&&N(fl)&&sc===fl&&mc<fl?[T(`The comparable listings' median (${price(med)}) is under your floor: so your floor`,`可比挂牌的中位价（${price(med)}）低于你的底价，所以按底价`),T('Held at your floor','按你的底价')]:
   N(mc)&&sc===mc?[T(`The median ask of the comparable listings, ${price(med)}`,`可比挂牌的中位价 ${price(med)}`),T('Comparable listings\' median','可比挂牌中位价')]:
   sc===cap?[T(`At most a cent over the 30-day median of prices paid, ${price(L.paid)}`,`最多比 30 天成交中位 ${price(L.paid)} 高 1 分`),T('A cent over the 30-day paid median','30 天成交中位高 1 分')]:
   sc===top?[T('Your ceiling','你的上限'),T('Your ceiling','你的上限')]:
   N(mc)&&sc<mc?[T(`The comparable listings' median over the last days, lower than now's ${price(med)}`,`近几天的可比挂牌中位价，比现在的 ${price(med)} 低`),T('Median of the last days','近几天的中位价')]:
   [T('Within your floor and ceiling','在你的底价和上限之间'),T('Within your floor and ceiling','在你的底价和上限之间')]
  const d=N(ask)?s-ask:null,chip=d===null?'':Math.abs(d)<.0005?`<em>${T('The same','持平')}</em>`:`<em class="${d>0?'up':'down'}">${d>0?'+':'−'}${price(Math.abs(d))}</em>`
  const tip=hint(T('Suggested price','建议价'),why+'\n\n'+T('Worked out by the pricing review every three minutes: the median ask of the comparable listings of every region, now or over the last seven days, whichever is lower; at most a cent over the 30-day median of prices paid; never under your floor or over your ceiling. Auto pricing follows it up, a cent a day at the 13:00 (New York) review, and steps a raise back the next day if that day earned less; it lowers only on a day the cards were rented under half the time with a cheaper listing free.','定价评估每 3 分钟算一次：取全球可比挂牌的中位价，现在的和近 7 天的两者中较低的一个；最多比 30 天成交中位高 1 分；不低于你的底价、不高于上限。自动调价按它提价：每天纽约时间 13:00 评估，每次最多提一分；提价后第二天如果收益下降会自动退回；只有当天出租率低于 50% 且有更便宜的空闲同款时才降价。'))
  cells.push(cell('k-sug',T('Suggested price','建议价')+tip,price(s)+chip,short))
  set=mkSet(h,s,at)
 }else if(L&&N(L.target)){
  const s=L.target,c=x=>Math.floor(x*100+1e-6),gap=N(L.cheapest)?c(L.cheapest-.01):null,cap=N(L.paid)?c(L.paid+.01):null,top=N(h.ceiling)?c(h.ceiling):null
  const raw=Math.min(...[gap,cap,top].filter(N)),sc=Math.round(s*100),floor=N(h.floor)&&N(raw)&&raw<Math.round(h.floor*100)
  const why=floor?T(`A cent under the cheapest free comparable listing (${price(L.cheapest)}) would be ${price(raw/100)}, under your floor: so your floor`,`比最便宜的空闲可比挂牌（${price(L.cheapest)}）低 1 分是 ${price(raw/100)}，低于你的底价，所以按底价`):
   sc===gap?T(`A cent under the cheapest free comparable listing, ${price(L.cheapest)}`,`比最便宜的空闲可比挂牌 ${price(L.cheapest)} 低 1 分`):
   sc===cap?T(`At most a cent over the 30-day median of prices paid, ${price(L.paid)}`,`最多比 30 天成交中位 ${price(L.paid)} 高 1 分`):
   sc===top?T('Your ceiling','你的上限'):T('Within your floor and ceiling','在你的底价和上限之间')
  const short=floor?T('Held at your floor','按你的底价'):sc===gap?T('A cent under the cheapest free','比最便宜空闲低 1 分'):sc===cap?T('A cent over the 30-day paid median','30 天成交中位高 1 分'):sc===top?T('Your ceiling','你的上限'):T('Within your floor and ceiling','在你的底价和上限之间')
  const d=N(ask)?s-ask:null,chip=d===null?'':Math.abs(d)<.0005?`<em>${T('The same','持平')}</em>`:`<em class="${d>0?'up':'down'}">${d>0?'+':'−'}${price(Math.abs(d))}</em>`
  const tip=hint(T('Suggested price','建议价'),why+'\n\n'+T('Worked out by the pricing review every three minutes: a cent under the cheapest free comparable listing, at most a cent over the 30-day median of prices paid, never under your floor or over your ceiling. Auto pricing follows it up, a cent a day at the 13:00 (New York) review, and steps a raise back the next day if that day earned less; it lowers only on a day the cards were rented under half the time with a cheaper listing free.','定价评估每 3 分钟算一次：比最便宜的空闲可比挂牌低 1 分，最多比 30 天成交中位高 1 分，不低于你的底价、不高于上限。自动调价按它提价：每天纽约时间 13:00 评估，每次最多提一分；提价后第二天如果收益下降会自动退回；只有当天出租率低于 50% 且有更便宜的空闲同款时才降价。'))
  cells.push(cell('k-sug',T('Suggested price','建议价')+tip,price(s)+chip,short))
 }else if(L&&N(L.comparable))cells.push(cell('k-sug',T('Suggested price','建议价'),'—',T('Too few free listings','空闲挂牌太少')))
 if(!cells.length)return ''
 let line=''
 if(a){const r=middle(a.flatMap(x=>Array(Math.min(x[1],1000)).fill(x[0])))
  line=`<p class="mkline">${T(`${n} comparable listing${n>1?'s':''}`,`${n} 个可比挂牌`)} ${wide(r)?price(r.lo)+'–'+price(r.hi)+' · '+T('median ','中位 ')+price(r.mid):price(r.lo)} · <span class="nb">${T('read ','读于 ')}${clock(m.at,true)}</span></p>`}
 return `<div class="mkkpi" style="--k:${cells.length}">${cells.join('')}</div>${set}${line}`
}
// One press sets the ask to the suggestion (owner, 2026-12-22). Shown where the two differ and this sign-in may order: the
// button, why it rests when it does, and how the last such order went. A host whose order program cannot do it says so.
function mkSet(hm,s,i){
 // hm is the host as the market section draws it (its samples cut to the days shown): the host itself is the one of the answer.
 const h=data.hosts[i],to=Math.round(s*100)
 if(!h||!canFix()||!N(h.price)||to===Math.round(h.price*100)||to<1||to>9999)return ''
 if(h.switch?.ask!==true)return takes(i)?`<p class="mkset"><small>${T('This host\'s program is older: the price is not set from here yet.','这台主机的程序是旧版，还不能在这里一键设价。')}</small></p>`:''
 const o=lastAsk(i),recent=o&&(underway(o)||data.time-(o.done||o.created)<1800)
 const why=shut(i)||(ownTier(h)==='secure'&&renting(h)?T('A card is rented: a Secure host\'s price is changed only while nothing is rented.','有显卡在租：Secure 主机只在没有出租时改价。'):'')
 const rest=!why&&o&&!underway(o)&&data.time-(o.done??o.created)<315?T('A price order was sent less than 5 minutes ago. It can be sent again after that.','5 分钟内刚下发过改价指令，过后可以再次下发。'):''
 const name=actName('ask.'+to,i)
 return `<div class="mkset">${button('setask'+i+'-'+to,why||rest||name,I('tick',15)+T('Set ','设为 ')+price(to/100),'inspect',why||rest||underway(o)||posting.startsWith(i+'-ask.')?' disabled':'')}${why||rest?`<small class="why">${why||rest}</small>`:''}${recent?progress(o):''}</div>`
}
// The Spot prices Secure hosts offer on the side for this model, free now (a Spot renter sees them beside the Spot listings).
function mkSpotSay(h){
 const m=h.mnow,ask=N(h.price)?h.price:null
 if(!m||!N(m.sat))return ''
 const s=Array.isArray(m.s)?m.s:[],where=m.north?T('North America','北美'):T('all regions','全部地区')
 if(!s.length)return `<p class="mkspot"><small>${T(`No Secure host offers this model on Spot now (${where})`,`现在没有 Secure 主机给这个型号报 Spot 价（${where}）`)}</small></p>`
 const n=sum(s,x=>x[1]),under=ownTier(h)==='spot'&&N(ask)?sum(s.filter(x=>x[0]<ask-.0005),x=>x[1]):0
 return `<p class="mkspot">${T(`Spot offers of Secure hosts, free now (${where}): `,`Secure 主机附带的 Spot 价（现在空闲，${where}）：`)}<b>${s.map(([p,k])=>price(p)+(k>1?' ×'+k:'')).join(T(', ','、'))}</b>${under?T(` · ${under} under your ask`,` · ${under} 个比你便宜`):''}<br><small>${T(`${n} host${n>1?'s':''} · read `,`${n} 台 · 读于 `)}${clock(m.sat,true)}</small></p>`
}
// The market's price, drawn in one of three ways the reader picks beside the days (owner, 2026-12-21: 「用户可以选择default的原版chart,
// bar chart 还是 新设计的这个chart」); the browser remembers it.
// lines, the default: the comparable listings' median ask (mint) and the cheapest one free then (blue) in steps, the ground between
// them shaded; bars: the median as columns, the cheapest a blue mark on each; curve (plan A of four he was shown): the median of now
// in large with its change over the days, and one smooth line with its highest and lowest point marked. In all of them your ask is
// the violet dashes, and under the pointer, the arrow keys or a finger the prices of that time stand as tags on a hair line. The
// scale never spans less than four cents (or 6% of the price), so a market that did not move looks like one.
const MVIEWS=['lines','bars','curve']
let gnew=false
let mview=(()=>{try{const v=localStorage.getItem('stelux-mview');return MVIEWS.includes(v)?v:'lines'}catch{return 'lines'}})()
const mvName=k=>({lines:T('Line chart','折线图'),bars:T('Bar chart','柱状图'),curve:T('Curve','曲线图')})[k]
const mvIcon={lines:'steps',bars:'bars',curve:'curve'}
const mkCents=d=>zh?+(d*100).toFixed(1)+' 分':price(d)
// Through the readings' points, smooth and monotone between them: it never runs over or under a price that was read.
function mkCurve(p){
 const k=p.length-1,m=[],t=[]
 for(let i=0;i<k;i++)m[i]=(p[i+1][1]-p[i][1])/(p[i+1][0]-p[i][0])
 t[0]=m[0];t[k]=m[k-1];for(let i=1;i<k;i++)t[i]=m[i-1]*m[i]<=0?0:2/(1/m[i-1]+1/m[i])
 let d=`M${p[0][0].toFixed(1)} ${p[0][1].toFixed(2)}`
 for(let i=0;i<k;i++){const [x,y]=p[i],[X,Y]=p[i+1],w=(X-x)/3;d+=y===Y&&!t[i]&&!t[i+1]?`H${X.toFixed(1)}`:`C${(x+w).toFixed(1)} ${(y+t[i]*w).toFixed(2)} ${(X-w).toFixed(1)} ${(Y-t[i+1]*w).toFixed(2)} ${X.toFixed(1)} ${Y.toFixed(2)}`}
 return d
}
// Moves labels apart: centres at least gap px from each other and inside lo..hi, in their order from the top.
function mkSpread(l,gap,lo,hi){
 l.sort((a,b)=>a.at-b.at)
 l.forEach((t,i)=>{t.at=Math.max(t.at,i?l[i-1].at+gap:lo)});for(let i=l.length-1;i>=0;i--)l[i].at=Math.min(l[i].at,i<l.length-1?l[i+1].at-gap:hi)
 return l
}
// cols: one entry a slot, null where nothing was read: {say,act,name,mid,cheap}.
function mkPlot(at,kind,cols,S,win,ask,say){
 const n=cols.length,got=cols.filter(Boolean)
 if(!got.length)return ''
 // One frame for the three kinds (owner, 2026-12-21: the same size, place and notes whichever is chosen): only the ink differs.
 const curve=mview==='curve',MKH=150,dips=got.some(c=>N(c.cheap))
 const all=[...got.flatMap(c=>[c.mid,c.cheap]),ask].filter(N),lo=Math.min(...all),hi=Math.max(...all),span=Math.max((hi-lo)*1.36,hi*.06,.04),base=Math.max(0,(lo+hi-span)/2)
 const top=v=>(1-(v-base)/span)*100,y=v=>top(v).toFixed(2),px=v=>top(v)/100*MKH,x=i=>i/n*1000
 const runs=[];cols.forEach((c,i)=>{if(!c)return;const r=runs.at(-1);if(r&&r.at(-1)===i-1)r.push(i);else runs.push([i])})
 const lines=!curve?[]:runs.map(r=>mkCurve([[x(r[0]),top(cols[r[0]].mid)],...r.map(i=>[x(i+.5),top(cols[i].mid)]),[x(r.at(-1)+1),top(cols[r.at(-1)].mid)]]))
 const steps=get=>{let d='',was=null;cols.forEach((c,i)=>{const v=c?get(c):null;if(!N(v)){was=null;return}d+=(was===null?`M${x(i).toFixed(1)} ${y(v)}`:was===v?'':`V${y(v)}`)+`H${x(i+1).toFixed(1)}`;was=v});return d}
 // The ground under the curve; in the line chart, that between the two lines (none where no comparable listing was free).
 const ground=[];if(!curve)cols.forEach((c,i)=>{if(!c||dips&&!N(c.cheap))return;const r=ground.at(-1);if(r&&r.at(-1)===i-1)r.push(i);else ground.push([i])})
 const area=curve?runs.map((r,k)=>lines[k]+`V100H${x(r[0]).toFixed(1)}Z`).join(''):ground.map(r=>`M${x(r[0]).toFixed(1)} ${y(cols[r[0]].mid)}`+r.map(i=>`V${y(cols[i].mid)}H${x(i+1).toFixed(1)}`).join('')+[...r].reverse().map(i=>`V${dips?y(cols[i].cheap):100}H${x(i).toFixed(1)}`).join('')+'Z').join('')
 const end=cols.findLastIndex(Boolean),last=cols[end],first=got[0],live=win.end>data.time,medName=kind==='sec'?T('Secure median','Secure 中位'):T('Comparable median','可比中位价')
 // The highest and the lowest price, each marked once, at the middle of the longest time it stood (the latest of equals).
 const mids=got.map(c=>c.mid),low=Math.min(...mids),high=Math.max(...mids),peak=(v,cls,name)=>{
  let best=null,cur=null
  cols.forEach((c,i)=>{if(c&&Math.abs(c.mid-v)<.0005){cur??=[i,i];cur[1]=i;if(!best||cur[1]-cur[0]>=best[1]-best[0])best=[...cur]}else cur=null})
  const l=((best[0]+best[1]+1)/2/n*100).toFixed(1)
  return `<span class="mkpk ${cls}" style="--x:${l}%;top:${y(v)}%"><i></i><b>${name} ${price(v)}</b></span>`}
 const peaks=curve&&high-low>.0005?peak(high,'hi',T('Highest','最高'))+peak(low,'lo',T('Lowest','最低')):''
 const d=last.mid-first.mid,chip=got.length<2?'':Math.abs(d)<.0005?`<em>${T('No change','没有变化')}</em>`:`<em class="${d>0?'up':'down'}">${d>0?'▲':'▼'} ${mkCents(Math.abs(d))} · ${num(Math.abs(d)/first.mid*100,1,'%')}</em>`
 // At the line's end: the price of now, and your ask with how it stands to it, never over each other.
 const gapA=N(ask)?last.mid-ask:0,over=gapA<-.0005,yM=px(last.mid),yA=N(ask)?over?Math.min(px(ask),yM-20):Math.max(px(ask),yM+20):0
 const vs=Math.abs(gapA)<.0005?T('at the median','和中位一样'):over?T(`${mkCents(-gapA)} over median`,`比中位高 ${mkCents(-gapA)}`):T(`${mkCents(gapA)} under median`,`比中位低 ${mkCents(gapA)}`)
 // A slot under the pointer: its prices as tags beside the hair line, on the side with room, each tied to its point.
 const tip=(c,i)=>{
  const r=i<n/2,l=mkSpread([['mid',medName,c.mid],['cheap',T('Cheapest free','最便宜空闲'),c.cheap],['ask',T('Your ask now','你现在的挂牌'),ask]].filter(t=>N(t[2])).map(([k,name,v])=>({k,name,v,y:px(v),at:px(v)})),44,19,MKH-19)
  return `<span class="mktip ${r?'r':'l'}"><svg width="18" height="${MKH}">${l.map(t=>`<path class="${t.k}" d="M${r?0:18} ${t.y.toFixed(1)}L${r?18:0} ${t.at.toFixed(1)}"/>`).join('')}</svg>${l.map(t=>`<span class="${t.k}" style="top:${t.at.toFixed(1)}px"><small>${t.name}</small><b>${price(t.v)}</b></span>`).join('')}</span><span class="mkat${i/n<.26?' s':''}">${c.name} ›</span>`}
 // One slider over the slots: Tab reaches it once, the arrow keys walk them (the latest first), Enter opens the one shown.
 // Where the keys left it stays over a refresh (mkPos).
 const mkey=at+'|'+kind+'|'+win.from+'.'+win.end+'.'+S.u,on=Math.min(mkPos.get(mkey)??got.length-1,got.length-1)
 const slider=` role="slider" tabindex="0" aria-label="${e(say)}" aria-keyshortcuts="Enter" aria-valuemin="1" aria-valuemax="${got.length}" aria-valuenow="${on+1}" aria-valuetext="${e(got[on].say)}" data-mkey="${e(mkey)}"`
 // The times under it. Within a day: the first slot, three between at even steps, the last. Over days: every day's first slot,
 // or every second, third … of them, four or five in all. A window that runs to now ends in that word.
 const day1=win.one||win.end-win.from<=86400,word=k=>live&&k===n-1&&n>1?T('now','现在'):(day1?hhmm:md)(S.list[k].from)
 const days=day1?[]:S.list.map((_,k)=>k).filter(k=>hhmm(S.list[k].from)==='00:00'),nth=Math.ceil(days.length/5),dayAt=days.filter((_,k)=>k%nth===0)
 const at5=days.length>1?live?[...dayAt.filter(k=>k/n<.8),n-1]:dayAt:n<2?[0]:n<8?[0,n-1]:[0,...[.25,.5,.75].map(f=>Math.round(n*f)),n-1]
 const times=at5.map((k,q)=>{const to=q===at5.length-1&&(k===n-1||k/n>.93);return n<2?`<span class="solo">${word(k)}</span>`:to?`<span class="to">${word(k)}</span>`:`<span${k?` class="in" style="left:${(x(k)/10).toFixed(1)}%"`:''}>${word(k)}</span>`}).join('')
 const word1=win.from+'.'+win.end+'.'+S.u+'.'+mview,marks=[],unit=[.01,.02,.05,.1,.2,.5,1,2,5].find(q=>span/q<=4.6)||10
 for(let k=Math.ceil(base/unit);k*unit<=base+span;k++)if(top(k*unit)>5&&top(k*unit)<95)marks.push(k*unit)
 const tags=mkSpread([['mid',last.mid],['ask',ask],['cheap',last.cheap]].filter(t=>N(t[1])).map(([k,v])=>({k,v,at:px(v)})),19,9,MKH-9)
 const dot=(v,cls='')=>`<i${cls} style="left:${(x(mview==='bars'?end+.5:end+1)/10).toFixed(1)}%;top:${y(v)}%"></i>`
 const ends=
  `${mview==='bars'?'':(N(last.cheap)?dot(last.cheap,' class="cheap"'):'')+dot(last.mid)}${tags.map(t=>`<b class="tag ${t.k}" style="top:${t.at.toFixed(1)}px">${price(t.v)}</b>`).join('')}`
 const ink=mview==='bars'?`<div class="mkbars">${cols.map(c=>c?`<i><u style="height:${(100-top(c.mid)).toFixed(2)}%"></u>${N(c.cheap)?`<b style="top:${y(c.cheap)}%"></b>`:''}</i>`:'<i></i>').join('')}</div>`:
  `<svg viewBox="0 0 1000 100" preserveAspectRatio="none"><defs><linearGradient id="mkfade${at}" x1="0" y1="0" x2="0" y2="1"><stop class="a"/><stop class="b" offset="1"/></linearGradient></defs><path class="area" fill="url(#mkfade${at})" d="${area}"/>${dips?`<path class="cheap" d="${steps(c=>c.cheap)}"/>`:''}<path class="mid" d="${curve?lines.join(''):steps(c=>c.mid)}"/></svg>`
 return `<div class="mkplot ${kind} v-${mview}">${marks.length?`<div class="mkgrid" aria-hidden="true">${marks.map(v=>`<i style="top:${y(v)}%"><small>${price(v)}</small></i>`).join('')}</div>`:''}<div class="mkdraw" data-w="${word1}" aria-hidden="true"><div>${ink}</div></div>
 ${N(ask)?`<i class="ask" style="top:${y(ask)}%"></i>`:''}${peaks?`<div class="mkpks" aria-hidden="true">${peaks}</div>`:''}
 <div class="mkends" aria-hidden="true">${ends}</div>
 <div class="cols"${slider}>${cols.map((c,i)=>c?`<span class="mk${c===got[on]?' kb':''}" data-act="${c.act}" data-say="${e(c.say)}">${N(c.cheap)?`<i class="cheap" style="top:${y(c.cheap)}%"></i>`:''}${N(ask)?`<i class="ask" style="top:${y(ask)}%"></i>`:''}<i style="top:${y(c.mid)}%"></i>${tip(c,i)}</span>`:'<i class="mk none" aria-hidden="true"></i>').join('')}</div></div>
 <div class="mkx v-${mview}" aria-hidden="true">${times}</div>`
}
// What the pricing review read last, where the days shown run to now: the line's last point stands for it, so the chart's "now" and
// the figures under it are the same. Null when that is old, or clearly older than the last reading kept.
function mkNow(h,win,rd){
 const m=h.mnow,a=m&&Array.isArray(m.a)&&m.a.length?m.a:null
 if(!a||!N(m.at)||win.end<=data.time||data.time-m.at>7200||m.at<(rd.at(-1)?.at??0)-600)return null
 const r=middle(a.flatMap(x=>Array(Math.min(x[1],1000)).fill(x[0]))),frees=a.filter(x=>x[2]>0).map(x=>x[0])
 return {v:r.mid,lo:r.lo,hi:r.hi,cheap:N(h.loop?.cheapest)?h.loop.cheapest:frees.length?Math.min(...frees):null,t:m.at,now:true}
}
// The chart, then where your ask stands now, the suggestion and why, and the Spot offers of Secure hosts.
function mkLineChart(h,at,win,note){
 const S=mkSlots(win),rd=mkReadings(h,win,S.u<1),ask=N(h.price)?h.price:null
 if(!rd.length)return ''
 const list=S.list.map(sl=>{const xs=rd.filter(r=>r.at<sl.end&&r.at+Math.max(r.hrs*3600,1)>sl.from)
  if(!xs.length)return [sl,null]
  const cs=xs.map(x=>x.cheap).filter(N)
  return [sl,{act:`mkspan${at}.${sl.from}.${sl.end}`,v:middle(xs.map(x=>x.mid)).mid,cheap:cs.length?Math.min(...cs):null,lo:Math.min(...xs.map(x=>x.lo)),hi:Math.max(...xs.map(x=>x.hi)),t:Math.max(...xs.map(x=>x.at))}]})
 const now=mkNow(h,win,rd),tail=list.at(-1)
 if(now&&data.time<tail[0].end)tail[1]={...now,act:tail[1]?.act||list.findLast(x=>x[1])?.[1].act}
 const got=list.filter(x=>x[1]).map(x=>x[1]),vals=got.map(r=>r.v)
 const cols=list.map(([sl,r])=>{
  if(!r)return null
  const name=r.now?T('Now','现在')+' · '+hhmm(r.t):mkSpanName(sl.from,sl.end),what=T('Median ask ','中位价 ')+price(r.v)+(N(r.cheap)?' · '+T('cheapest free ','最便宜的空闲 ')+price(r.cheap):'')+(N(ask)?' · '+mkWhere(ask,{lo:r.lo,hi:r.hi,mid:r.v}):'')
  return {say:name+' · '+what,act:r.act,name,mid:r.v,cheap:r.cheap}
 })
 const sorted=[...vals].sort((a,b)=>a-b),lastC=got.findLast(r=>N(r.cheap))
 const say=T(`${got.length} market reading${got.length>1?'s':''}: median asks from ${price(sorted[0])} to ${price(sorted.at(-1))}`,`${got.length} 段市场采样：中位价 ${price(sorted[0])} 到 ${price(sorted.at(-1))}`)+(lastC?T(`; cheapest free ${price(lastC.cheap)}`,`；最便宜的空闲 ${price(lastC.cheap)}`):'')+(N(ask)?T(`; your ask ${price(ask)}`,`；你的挂牌 ${price(ask)}`):'')
 return `<div class="market">${mkPlot(at,'line',cols,S,win,ask,say)}
 ${mkKpis(h,lastC,at)}${ownTier(h)==='spot'?mkSpotSay(h):''}</div>${note}`
}
function marketChart(h,values,at=data.hosts.indexOf(h),win=marketWindow()){
 // Sampled, but no listing of this model in its own tier had a price (a model few others rent out in that tier): say that,
 // and what the other tiers hold, not that nothing was sampled or that the model has no other listing.
 const tries=h.market.length,v=tierView(h),words=v?tierSay(v,!values.length):''
 const rows=h.market.filter(m=>N(m.price)||N(secureMid(m))),marks=rows.map(secureMid),sec=marks.filter(N)
 // With the cross-tier option on, auto pricing may compare with Secure listings: say so, and whether the latest review did.
 // Lium sets no minimum price for Spot (docs.lium.io, read 2026-12-18; owner, 2026-12-18): a latest reading under the host's
 // floor is said, so a held price is read as the market's doing, not the host's.
 const rd=mkReadings(h,win,mkSlots(win).u<1),lowAt=rd.length?rd.at(-1).mid:values.length?values.at(-1).price:null,ownW=v?.own,spot=ownTier(h)==='spot'
 const under=N(lowAt)&&N(h.floor)&&lowAt<h.floor-.0005?`<p class="tiernote under">${ownW?T(`The latest ${ownW} median, ${price(lowAt)}, is under your auto-pricing floor of ${price(h.floor)}: auto pricing does not go below the floor.`,`最新 ${ownW} 中位价 ${price(lowAt)} 低于你的自动调价下限 ${price(h.floor)}：自动调价不会降到下限以下。`):T(`The latest same-tier median, ${price(lowAt)}, is under your auto-pricing floor of ${price(h.floor)}: auto pricing does not go below the floor.`,`最新同档位中位价 ${price(lowAt)} 低于你的自动调价下限 ${price(h.floor)}：自动调价不会降到下限以下。`)}${spot?(cjk()?'':' ')+T('Lium sets no minimum price for Spot, so very low listings can pull the market down.','Lium 的 Spot 挂牌没有最低价，很低的挂牌会把行情拉低。'):''}</p>`:''
 const note=under+(words&&values.length?`<p class="tiernote">${words}</p>`:'')+(v?.cross?`<p class="tiernote">${T('Cross-tier reference is on: when its own tier has too few listings, auto pricing compares with Secure listings in the region','跨档位参考已开启：同档位挂牌太少时，自动调价参考本地区的 Secure 挂牌')}${v.secure?T(' · the latest review did',' · 最近一次评估用了 Secure 挂牌'):''}</p>`:'')
 const sampled=T(`Sampled ${tries} time${tries>1?'s':''}`,`已采样 ${tries} 次`)
 if(rd.length)return mkLineChart(h,at,win,(!values.length&&words?`<p class="tiernote">${words}</p>`:'')+note)
 // Switched inside the window and no reading of the new tier yet: that, not that the model has no listing there.
 const began=!rd.length&&N(h.platform?.since)&&ownTier(h)&&h.platform.since>win.from?h.platform.since:null
 if(!values.length&&!sec.length)return `<div class="empty slim">${began?T(`Switched to ${tierText(ownTier(h))} at ${stamp(began,true)}: the market is sampled in that tier from then on, and its first readings show here within the hour.`,`${stamp(began,true)} 已切换到 ${tierText(ownTier(h))}，从那时起按这个档位重新采样，第一段采样会在一小时内显示在这里。`)+(h.off?T(` The ${h.off} reading${h.off>1?'s':''} from before it ${h.off>1?'are':'is'} left out.`,`切换前的 ${h.off} 次采样不计入。`):''):v?words+(tries?`<br><small>${sampled}</small>`:''):tries?sampled+T('; no comparable listing of this model in its own tier','，同型号没有可比的同档位挂牌'):h.all?T('No market samples in these days','这段时间没有市场采样'):T('No market readings yet','还没有市场报价')}</div>${note}`
 // The reading last taken before the window, carried into its first slots (series()).
 // The end of the first slot: a reading carried in is drawn only where the window has none before it.
 const cut=mkSlots(win).list[0]?.end??win.end
 const before=(rs,get)=>!rs.some(m=>N(get(m))&&m.at<cut)
 const prev=h.prev&&before(rows,m=>m.price)?h.prev:null,prevSec=h.prevSec&&before(rows,secureMid)?h.prevSec:null
 const prices=values.map(m=>m.price),ask=N(h.price)?h.price:null
 const sorted=[...prices].sort((a,b)=>a-b),mid=(sorted[(sorted.length-1)>>1]+sorted[sorted.length>>1])/2,last=values.at(-1)
 const latest=rows.findLast((m,i)=>N(marks[i])),sLo=Math.min(...sec),sHi=Math.max(...sec)
 const secSay=!sec.length||values.length?'':sLo===sHi?T(`Secure median ${price(sLo)} in ${sec.length} reading${sec.length>1?'s':''}`,`${sec.length} 次读数的 Secure 中位都是 ${price(sLo)}`):T(`Secure median from ${price(sLo)} to ${price(sHi)}, latest ${price(secureMid(latest))}`,`Secure 中位最低 ${price(sLo)}，最高 ${price(sHi)}，最新 ${price(secureMid(latest))}`)
 const say=values.length?T(`${values.length} market readings from ${price(sorted[0])} to ${price(sorted.at(-1))}, median ${price(mid)}, latest ${price(last.price)}`,`${values.length} 次市场报价，最低 ${price(sorted[0])}，最高 ${price(sorted.at(-1))}，中位 ${price(mid)}，最新 ${price(last.price)}`)+(secSay?T('; ','；')+secSay:''):secSay
 // Each bar is a button (owner, 2026-12-18): pointing at it tells the reading, pressing it opens the reading's sheet.
 const slotBar=(sl,xs,n,cls)=>{const r=middle(xs.map(x=>x.v)),name=mkSpanName(sl.from,sl.end),one=xs.length===1?xs[0]:null
  const what=one?(cls==='sec'?'Secure ':T('Median ask ','中位价 '))+price(one.v)+' · '+clock(one.m.at,true):T('Median ','中位 ')+price(r.mid)+(r.hi>r.lo?' · '+T('range ','区间 ')+price(r.lo)+'–'+price(r.hi):'')+' · '+r.n+T(r.n>1?' readings':' reading',' 次采样')
  return {say:name+' · '+what,act:one?`sample${at}.${one.m.j??h.market.indexOf(one.m)}`:`mkspan${at}.${sl.from}.${sl.end}`,name,mid:r.mid,cheap:null}}
 const carryBar=(sl,x)=>{const name=mkSpanName(sl.from,sl.end),what=T(`${price(x.v)} · no new reading here; carried from ${clock(x.m.at,true)}`,`${price(x.v)} · 这段时间没有新采样，沿用 ${clock(x.m.at,true)} 的报价`)
  return {say:name+' · '+what,act:`sample${at}.${x.m.j??h.market.indexOf(x.m)}`,name,mid:x.v,cheap:null}}
 // One line (its own tier's medians, or the Secure medians where its tier has none) in the window's slots, and what a step of it
 // stands for.
 const series=(get,cls='',prev=null)=>{
  const items=rows.map((m,i)=>({m,i,v:get(m)})).filter(x=>N(x.v)).sort((p,q)=>p.m.at-q.m.at),S=mkSlots(win)
  let k=0,last=prev&&N(get(prev))?{m:prev,i:-1,v:get(prev)}:null,carried=0
  const list=S.list.map((sl,n)=>{
   const xs=[]
   while(k<items.length&&items[k].m.at<sl.end){if(items[k].m.at>=sl.from)xs.push(items[k]);k++}
   if(xs.length){last=xs.at(-1);return slotBar(sl,xs,n,cls)}
   if(!last)return null
   carried++
   return carryBar(sl,last)
  })
  return {plot:mkPlot(at,cls||'line',list,S,win,ask,say),
   key:`<span class="mkunit">${mkUnit(S.u)}${carried?T(' · a span without a new reading keeps the last one',' · 没有新采样的时段沿用上一次'):''}</span>`}
 }
 // Its own tier has no price at all (the only listing of its model there): the Secure medians are drawn as the bars, in their own
 // blue, with their lowest, median, highest and latest under them, and what the tiers hold after those (as with its own bars).
 if(!values.length){
  const ss=[...sec].sort((a,b)=>a-b),S=series(secureMid,'sec',prevSec)
  return `<div class="market">${S.plot}
 <div class="legend"><span class="seckey">${T('Secure median','Secure 中位')}</span>${S.key}${mkRange(ss[0],ss.at(-1))}<span>${T('Latest','最新')} <b>${price(secureMid(latest))}</b> <small>${stamp(latest.at,true)}</small></span></div></div>${words?`<p class="tiernote">${words}</p>`:''}${note}`
 }
 const P=series(m=>m.price,'',prev)
 return `${!values.length&&words?`<p class="tiernote">${words}</p>`:''}<div class="market">${P.plot}
 <div class="legend">${P.key}${values.length?`${mkRange(sorted[0],sorted.at(-1))}<span>${T('Latest','最新')} <b>${price(last.price)}</b> <small>${stamp(last.at,true)}</small></span>`:''}</div></div>${note}`
}
// One market reading in full: when, the median ask of its tier, against the ask now, the Secure median, which tier it was taken
// in and whether it counts in this tier's figures, and where it stands among the readings shown.
function openSample(i,j){
 const h=data.hosts[i],m=h?.market?.[j]
 if(!m)return
 const own=ownTier(h),t=sampleTier(h,m),counted=!own||t===own,sm=secureMid(m),ask=N(h.price)?h.price:null
 const win=marketWindow(),vals=h.market.filter(x=>inWindow(x,win)&&N(x.price)&&(!own||sampleTier(h,x)===own)).map(x=>x.price).sort((a,b)=>a-b)
 const diff=N(m.price)&&N(ask)&&counted?m.price-ask:null,lower=N(m.price)&&counted&&vals.length>1?vals.filter(v=>v<m.price).length:null,higher=lower===null?null:vals.filter(v=>v>m.price).length
 const tie=lower===null?0:vals.filter(v=>v===m.price).length-1
 const where=lower===null?'—':higher===0&&lower===0?T('All the same price','都是同一价格'):higher===0?(tie?T('Tied for the highest','并列最高'):T('The highest','最高')):lower===0?(tie?T('Tied for the lowest','并列最低'):T('The lowest','最低')):T(`Above ${lower} and below ${higher} of ${vals.length}`,`${vals.length} 次中高于 ${lower} 次、低于 ${higher} 次`)
 const tierName=t==='before'?T('Before the tier change','切换前'):t==='untagged'?T('No tier recorded','未标档位'):tierText(t)
 const rows=[kv(T('Taken at','采样时间'),stamp(m.at,true)),
  kv(T('Median ask in its tier','同档位挂牌中位价'),N(m.price)?price(m.price):T('No listing with a price','没有带价格的挂牌')),
  kv(T('Against your ask now','和你现在的挂牌比'),diff===null?'—':Math.abs(diff)<.0005?T('The same','持平'):(diff>0?T('Higher by ','高 '):T('Lower by ','低 '))+price(Math.abs(diff))),
  ...(N(sm)?[kv(T('Secure median','Secure 中位'),price(sm))]:[]),
  kv(T('Tier of this reading','采样档位'),tierName),
  kv(T('Counted in this tier\'s figures','计入当前档位报价'),counted?T('Yes','是'):T('No: another tier, or taken before the change','否：属于其他档位或切换前')),
  kv(T('Among the readings shown','在这些采样中'),where)]
 modal(T('Market reading','挂牌采样')+' · '+hostName(h),`<div class="dsum"><strong>${N(m.price)?price(m.price):N(sm)?'Secure '+price(sm):'—'}</strong><span>${N(m.price)?T('median ask of comparable listings','可比挂牌的中位价'):T('Secure median','Secure 中位')} · ${stamp(m.at,true)}</span></div>
 <div class="kvs">${rows.join('')}</div><p class="dnote">${notes().market[1]}</p>`)
}
// One bar's readings in full, where a bar stands for a span of hours or days.
function openMarketSpan(i,from,end){
 const h=data.hosts[i],d={from,end},name=mkSpanName(from,end)
 if(!h||!(end>from))return
 const own=ownTier(h),ask=N(h.price)?h.price:null
 const rd=mkReadings(h,d,end-from<3600)
 if(rd.length){
  const r=mkGroup(rd),hrs=x=>x.hrs?' · '+mkLen(x.hrs):''
  const rows=[kv(T('Readings','采样次数'),num(rd.length)),kv(T('Asks of comparable listings','可比挂牌价'),wide(r)?price(r.lo)+' – '+price(r.hi):price(r.lo)),kv(T('Median','中位'),price(r.mid)),
   ...(N(r.cheap)?[kv(T('Cheapest free','最便宜的空闲挂牌'),price(r.cheap))]:[]),...(N(r.n)?[kv(T('Comparable listings','可比挂牌数'),num(r.n))]:[]),
   kv(T('Your ask now','你现在的挂牌'),N(ask)?price(ask)+' · '+mkWhere(ask,r):'—')]
  const each=rd.map(x=>{const t=e(clockText(x.at))+hrs(x),v=wide(x)?price(x.lo)+'–'+price(x.hi)+' · '+T('median ','中位 ')+price(x.mid):price(x.mid)
   return x.m?`<button type="button" class="kv dayrow" data-act="sample${i}.${h.market.indexOf(x.m)}"><span>${t}</span><b>${v}</b></button>`:`<div class="kv"><span>${t}</span><b>${v}</b></div>`}).join('')
  return modal(T('Market readings','挂牌采样')+' · '+name+' · '+hostName(h),`<div class="dsum"><strong>${wide(r)?price(r.lo)+' – '+price(r.hi):price(r.mid)}</strong><span>${T('asks of comparable listings','可比挂牌价')} · ${name}</span></div>
 <div class="kvs">${rows.join('')}</div><h3>${T('Each reading','每次采样')}</h3><div class="kvs">${each}</div><p class="dnote">${notes().market[1]}</p>`)
 }
 const list=h.market.map((m,j)=>({m,j})).filter(({m})=>m.at>=d.from&&m.at<d.end)
 const mine=list.filter(({m})=>N(m.price)&&(!own||sampleTier(h,m)===own)),sec=list.map(({m})=>secureMid(m)).filter(N)
 const r=mine.length?middle(mine.map(({m})=>m.price)):null,s=sec.length?middle(sec):null,diff=r&&N(ask)?r.mid-ask:null
 const rows=[kv(T('Readings','采样次数'),num(list.length)),
  ...(r?[kv(T('Median asks','中位价'),r.lo===r.hi?price(r.lo):price(r.lo)+' – '+price(r.hi)),
   kv(T('Against your ask now','和你现在的挂牌比'),diff===null?'—':Math.abs(diff)<.0005?T('The same','持平'):(diff>0?T('Higher by ','高 '):T('Lower by ','低 '))+price(Math.abs(diff)))]:[]),
  ...(s?[kv(T('Secure median','Secure 中位'),s.lo===s.hi?price(s.mid):price(s.lo)+'–'+price(s.hi))]:[])]
 const each=list.map(({m,j})=>`<button type="button" class="kv dayrow" data-act="sample${i}.${j}"><span>${e(clockText(m.at))}</span><b>${N(m.price)?price(m.price):N(secureMid(m))?'Secure '+price(secureMid(m)):'—'}</b></button>`).join('')
 modal(T('Market readings','挂牌采样')+' · '+name+' · '+hostName(h),`<div class="dsum"><strong>${r?price(r.mid):s?'Secure '+price(s.mid):'—'}</strong><span>${r?T('median of these readings','这段时间采样的中位价'):T('Secure median','Secure 中位')} · ${name}</span></div>
 <div class="kvs">${rows.join('')}</div><h3>${T('Each reading','每次采样')}</h3><div class="kvs">${each}</div><p class="dnote">${notes().market[1]}</p>`)
}
// Whether pricing runs by itself on this host.
// Nothing while pricing runs by itself (UX-04: a label only when the state is not normal). A fault is named in the words of its
// notice (UX-15), so the overview, the host page and this badge call one fault by one name; only a fault no notice names (the
// private review loop late without an issue code) keeps the general "Check timer". (The private build replaces the first test
// with its review loop's own, so that test keeps its shape.)
function automation(h){
 const on=h.auto&&h.sampling?badge(T('Automation on','自动调价已启用')):''
 if(h.fixed)return badge(T('Fixed price · auto-pricing off','固定价格 · 自动调价已关闭'),'gray')
 if(on||unsaid(h)&&h.auto!==false)return ''
 if(behind(h))return badge(T('Review running late','调价评估稍有延迟'),'gray')
 const p=conditions(h).find(x=>x.key==='auto'||x.key==='sampling'||x.key==='pricing')
 if(!p)return badge(T('Check timer','检查定时任务'),'orange')
 // Away from the host's own page the badge opens it, where the same notice stands with its fix.
 return screen==='manage'?badge(p.title,'orange'):button('manage'+data.hosts.indexOf(h),p.title+T(' · open this host to fix it',' · 打开这台主机处理'),badge(p.title,'orange'),'badgelink')
}
// A row of label and value. Pass a notes() key to put its explanation beside the label.
const kv=(a,b,k)=>`<div class="kv"><span>${k?notes()[k][0]+tipFor(k):a}</span><b>${b}</b></div>`
function pricing(h){
 // A host that sends its price and nothing of its reviews: the price, the range and whether it reviews, not a page of dashes.
 if(unsaid(h)&&!h.market.length&&!h.history.length&&!h.last&&!h.window)return `<section class="panel full tunecard"><div class="slot">${hostTitle(h)}
 <div class="spread"><div class="value">${price(h.price)}<small> ${T('/ GPU·h','/ 卡·小时')}</small></div>
 ${automation(h)}</div></div><div class="slot">
 ${kv('',price(h.floor)+' – '+price(h.ceiling),'range')}
  <div class="reason">${h.auto?ownReview():T('Auto pricing is off: the price stays as it is set on Lium.','自动调价未开启：价格就是你在 Lium 上设置的。')}</div></div></section>`
 const w=h.window||{},r=h.reference||{},d=h.last,next=N(h.loop?.next)?h.loop.next:nextReview(),step=nextStep(h)
 // The readings of another tier (before a change), or of none the page can tell, are left out of this tier's figures.
 const win=marketWindow(),shown=h.market.map((m,j)=>({...m,j})).filter(m=>inWindow(m,win))
 const own=ownTier(h),hm={...h,all:h.market.length,market:own?shown.map(m=>sampleTier(h,m)===own?m:{...m,price:null}):shown},values=hm.market.filter(m=>N(m.price))
 // The latest reading before the window, of this tier, and the latest with a Secure median: what the first slots carry.
 const before=h.market.map((m,j)=>({...m,j})).filter(m=>N(m.at)&&m.at<win.from)
 hm.prev=before.findLast(m=>N(m.price)&&(!own||sampleTier(h,m)===own))||null
 hm.prevSec=before.findLast(m=>N(secureMid(m)))||null
 const off=own?shown.filter(m=>N(m.price)&&sampleTier(h,m)!==own).length:0
 // Switched inside the window with no reading of the new tier yet: the chart's own words say how many are left out (marketChart).
 const fresh=!values.length&&!mkReadings(hm,win,mkSlots(win).u<1).length&&N(h.platform?.since)&&!!own&&h.platform.since>win.from
 hm.off=fresh?off:0
 return `<section class="panel full tunecard"><div class="slot">${hostTitle(h)}
 <div class="spread"><div class="value">${price(h.price)}<small> ${T('/ GPU·h','/ 卡·小时')}</small></div>
 ${automation(h)}</div></div><div class="slot">
 ${kv('',price(h.floor)+' – '+price(h.ceiling),'range')}
  <div class="reason"><strong>${verdict(d)}</strong>${reason(d,h)}<br><small>${T('Decided ','决定于 ')}${stamp(d?.at,true)}${h.replay===true?' · '+notes().replay[0]+tipFor('replay'):h.replay===false?T(' · Check replay',' · 重算结果有差异'):''}${next&&!step&&h.auto?' · '+T('Next daily review ','下次每日评估 ')+stamp(next,true):''}</small>${step}</div></div>
 <div class="slot mk">${(()=>{const S=mkSlots(win),rd=mkReadings(hm,win,S.u<1),offSay=off&&!fresh?T(`${off} reading${off>1?'s':''} from before the tier change, or with no tier the page can tell, ${off>1?'are':'is'} left out of the ${tierText(own)} figures.`,`另有 ${off} 次采样属于切换前或未标档位，未计入 ${tierText(own)} 报价。`):''
  // The count, the readings left out and what one point stands for are in the tip; the curve names its own marks,
  // the other two have a key.
  if(rd.length)return `<div class="spread tierhead"><h3>${notes().market[0]}${tipWith('market',[T(`${rd.length} reading${rd.length>1?'s':''}`,`采样 ${rd.length} 次`)+' · '+mkUnit(S.u),offSay,mkHow()])}<span class="mkspan">${daysName()}</span></h3>${`<small class="mkkey ${mview}"><span class="kmid">${T('Comparable median','可比中位价')}</span>${rd.some(r=>N(r.cheap))?`<span class="kcheap">${T('Cheapest free','最便宜空闲')}</span>`:''}${N(h.price)?`<span class="kask">${T('Your ask','你的挂牌')}</span>`:''}</small>`}</div>`
  return `<div class="spread tierhead"><h3>${notes().market[0]}${tipFor('market')}<span class="mkspan">${daysName()}</span></h3><small>${N(h.price)?`<span class="askkey">${T('Your ask ','你的挂牌 ')}${price(h.price)}</span> · `:''}${tierCounts(hm,values)}</small></div>
 ${offSay?`<p class="tiernote">${offSay}</p>`:''}`})()}
 ${marketChart(hm,values,data.hosts.indexOf(h),win)}</div>
 <div class="slot"><h3>${T('7 days at this price','近 7 天 · 当前价')}</h3>
 ${kv('',w.coverage?pct(w.occupancy_lower_bound):'—','share')}
 ${kv('',pct(w.coverage),'coverage')}
 ${kv('',num(w.median,1,T(' min',' 分钟')),'wait')}
 ${kv('',num(w.completed_waits),'waits')}</div>
 <div class="slot">
 <details><summary>${T('Decision history','调价历史')}</summary>${runs(h.history).map(({v,n,a,b})=>`<p>${n>1?stamp(a,true)+' → ':''}${stamp(b,true)} · ${decision(v)} ${price(v.price)}${again(n)}${why(h,v)}</p>`).join('')||`<p>${T('No decisions yet','还没有调价记录')}</p>`}</details>
 <details><summary>${T('Reference medians','调价基准')}</summary>
 ${kv('',num(r.yesterday_samples)+'/6 · '+price(r.yesterday_median),'yesterday')}
 ${kv('',num(r.morning_samples)+'/4 · '+price(r.morning_median),'morning')}
 ${kv('',price(h.available)+' · '+num(h.peers)+' '+T('peers','台'),'available')}</details></div></section>`
}
// The same facts in a sheet, from a host's card on the overview: the price, the range, the last decision with its reason and the
// week at this price. The reader stays on the page they were on; the whole pricing page is one press away.
function openPricing(i){
 const h=data.hosts[i]
 if(!h)return
 const w=h.window||{},d=h.last,next=N(h.loop?.next)?h.loop.next:nextReview(),step=nextStep(h),bare=unsaid(h)&&!h.market.length&&!h.history.length&&!h.last&&!h.window
 const why=bare?(h.auto?ownReview():T('Auto pricing is off: the price stays as it is set on Lium.','自动调价未开启：价格就是你在 Lium 上设置的。'))
  :`<strong>${verdict(d)}</strong>${reason(d,h)}<br><small>${T('Decided ','决定于 ')}${stamp(d?.at,true)}${next&&!step&&h.auto?' · '+T('Next daily review ','下次每日评估 ')+stamp(next,true):''}</small>${step}`
 modal(`${hostName(h)} · ${T('Auto pricing','自动调价')}`,`<div class="pricesheet">${proFirst(h)}<div class="spread"><div class="value">${price(h.price)}<small> ${T('/ GPU·h','/ 卡·小时')}</small></div>${automation(h)}</div>
 ${kv('',price(h.floor)+' – '+price(h.ceiling),'range')}
 <div class="reason">${why}</div>
 ${bare?'':`<h4>${T('7 days at this price','近 7 天 · 当前价')}</h4><div class="kvs">${kv('',w.coverage?pct(w.occupancy_lower_bound):'—','share')}${kv('',pct(w.coverage),'coverage')}${kv('',num(w.median,1,T(' min',' 分钟')),'wait')}${kv('',num(w.completed_waits),'waits')}</div>`}
 <div class="row acts">${button('tunepage'+i,T('Open the whole pricing page: market chart, decision history, reference medians','打开完整的调价页面：市场价格图、调价历史、调价基准'),T('Market chart and history','市场价格图与历史'),'inspect')}</div></div>`,false,'pricing')
}
// ---- The model's facts on the GPU monitor ----
// The maker's figures of the models a provider is likely to list (first match wins, so a longer name comes before its shorter
// one): architecture, CUDA compute capability, memory in GB and its kind, memory bandwidth in GB/s, rated board power in W. A model
// not listed shows its memory as the host reads it and a dash for the rest.
const SPECS=[[/RTX PRO 4500/i,'Blackwell','12.0',32,'GDDR7 ECC',896,200],[/RTX 5090/i,'Blackwell','12.0',32,'GDDR7',1792,575],
 [/RTX 5080/i,'Blackwell','12.0',16,'GDDR7',960,360],[/RTX 5070 Ti/i,'Blackwell','12.0',16,'GDDR7',896,300],
 [/RTX 4090/i,'Ada Lovelace','8.9',24,'GDDR6X',1008,450],[/RTX 4080 SUPER/i,'Ada Lovelace','8.9',16,'GDDR6X',736,320],[/RTX 4080/i,'Ada Lovelace','8.9',16,'GDDR6X',717,320],
 [/RTX 6000 Ada/i,'Ada Lovelace','8.9',48,'GDDR6 ECC',960,300],[/L40S/i,'Ada Lovelace','8.9',48,'GDDR6 ECC',864,350],
 [/RTX 3090 Ti/i,'Ampere','8.6',24,'GDDR6X',1008,450],[/RTX 3090/i,'Ampere','8.6',24,'GDDR6X',936,350],[/RTX A6000/i,'Ampere','8.6',48,'GDDR6 ECC',768,300],
 [/H200/i,'Hopper','9.0',141,'HBM3e',4800,700],[/H100.*PCIe/i,'Hopper','9.0',80,'HBM2e',2000,350],[/H100/i,'Hopper','9.0',80,'HBM3',3350,700]]
const specOf=name=>{const m=SPECS.find(x=>x[0].test(name||''));return m?{arch:m[1],cc:m[2],gb:m[3],kind:m[4],bw:m[5],w:m[6]}:null}
// What a provider weighs about a host's model, in four cells: the memory (what renters filter by; the host's total where it has
// more than one card), the bandwidth (what sets the speed of large-model inference), the rated power with the electricity of a
// card at full load at the price now and its share of the asking price (a rented card runs at stock clocks), and the architecture
// with its compute capability (what the renters' software needs). The host's model is the one most of its cards are.
function modelFacts(h){
 const cs=h.cards||[]
 if(!cs.length)return ''
 const count=new Map();for(const c of cs)count.set(c.name||'',(count.get(c.name||'')||0)+1)
 const name=[...count.entries()].sort((a,b)=>b[1]-a[1])[0][0],n=count.get(name),sp=specOf(name),c0=cs.find(c=>(c.name||'')===name)
 const gb=sp?.gb??(N(c0?.vram)&&c0.vram>0?Math.round(c0.vram/1024):null),kwh=drawNow([h])?.rate??rate
 const cost=sp&&N(kwh)?sp.w/1000*kwh:null,ask=N(h.price)&&h.price>0?h.price:null
 const cell=(label,value,cap)=>`<div><span>${label}</span><b>${value}</b><small>${cap||''}</small></div>`
 const say=T('Maker figures for the model. Full-load electricity: the rated power × your electricity price now, the GPU alone.','按型号的厂商规格。满载电费 = 额定功耗 × 现在的电价，只算显卡。')
 return `<div class="facts" role="group" aria-label="${e(T('Model facts','型号资料')+' · '+say)}" title="${e(say)}">
 ${cell(T('VRAM','显存'),N(gb)?num(gb)+' GB'+(sp?` <small>${sp.kind}</small>`:''):'—',n>1&&N(gb)?T(`${n} GPUs · ${num(n*gb)} GB in all`,`整机 ${n} 张共 ${num(n*gb)} GB`):T('What renters pick by','租客按显存挑卡'))}
 ${cell(T('Memory bandwidth','显存带宽'),sp?num(sp.bw)+' GB/s':'—',T('Sets large-model inference speed','决定大模型推理速度'))}
 ${cell(T('Rated power','额定功耗'),sp?num(sp.w)+' W':'—',N(cost)?'<span class="ln">'+T(`Cost ≈ ${price(cost)}/h`,`电费 ≈ ${price(cost)}/时`)+'</span>'+(ask?'<span class="ln">'+T(`${num(cost/ask*100,0)}% of ask`,`占挂牌 ${num(cost/ask*100,0)}%`)+'</span>':''):'')}
 ${cell(T('Architecture','架构'),sp?sp.arch:'—',sp?T('Compute capability ','计算能力 ')+sp.cc:'')}</div>`
}
// An event names its card by id where the host sends one, so two cards of one maker stay apart.
const eventCard=(h,x)=>{const c=x.id?h.cards.find(c=>c.id===x.id):null;return c?cardName(c):e(x.label)}
function activity(h){
 // Memory in GB to one decimal: 0.3 / 24 GB. A whole total drops the decimal.
 const gb=(v,whole)=>N(v)?num(v/1024,whole&&v%1024===0?0:1):'—',archived=h.observer==='archived'
 const ev={lock:T('Clock limit set','已设锁'),reset:T('Clock locks released','已解除频率锁'),pearl_die:T('Pearl container exited','Pearl 容器结束'),probe:T('Platform check','平台检查'),reset_error:T('Reset error','复位异常')}
 return `<section class="panel full mon">${hostTitle(h)}${modelFacts(h)}<div class="spread"><h3>${notes().lock[0]}${tipFor('lock')}</h3>${paid(h)}</div>
 <details class="readings"><summary>${T('All readings of each GPU','每张卡的全部读数')}<small>${T('lock service, fan, load, VRAM','锁频服务、风扇、负载、显存用量')}</small></summary>
 ${h.cards.filter(c=>pickCard(h,c)).map(c=>`<article><div class="spread"><div><b>${cardName(c)}</b>${c.name||c.id?` <small>${e(c.name||'')}${c.id?' #'+e(c.id):''}</small>`:''}</div> ${badge(modeName(h,c),tones[c.mode]||'orange')}</div>
 ${c.lease?`<div class="kvs">${kv('',stamp(c.lease.start,true),'created')+kv('',num(c.lease.release,3,T(' s',' 秒')),'release')+kv('',num(c.lease.container,3,T(' s',' 秒')),'pod')}</div>`:''}
 <div class="kvs">${kv('',c.guard===null?'—':c.guard?T('Active','运行中'):T('Check service','需检查'),'guard')}
 ${kv('',c.locked===null?'—':c.locked?T('Present','有锁'):T('Absent','无锁'),'marker')}
 ${kv(T('Memory / core','显存 / 核心'),unit(c.mem,'MHz')+' / '+unit(c.core,'MHz'))}
 ${kv(T('Draw / limit','功耗 / 上限'),unit(c.watts,'W')+' / '+unit(c.cap,'W'))}
 ${kv(T('Temperature / fan','温度 / 风扇'),num(c.temp,0,'°C')+' / '+num(c.fan,0,'%'))}
 ${kv(T('GPU load','GPU 负载'),num(c.load,0,'%'))}
 ${kv(T('VRAM used','显存用量'),gb(c.used)+' / '+gb(c.vram,true)+' GB')}
 ${kv('',pearlText(idleRate(h,c)),'pearlcard')}</div>
 ${c.lease?.relocked?'<p class="orange">'+T('A re-lock occurred during handoff.','交接时记录到重新设锁。')+'</p>':''}</article>`).join('')}</details>
 ${unsaid(h)&&!h.events.length?'':`<details class="readings"><summary>${notes().handoff[0]}<small>${T('raw handoff log','原始切换记录')}</small></summary>
 <p class="dnote">${notes().handoff[1]+(archived?T(' Capture archived. Open the local report to review the timings.','已归档，请打开本地切换报告核对耗时。'):'')}</p>
 ${archived?'':`<p>${h.observer==='none'?T('Not set up on this machine. It is optional: rentals and the clock lock do not need it.','这台机器没有安装。它是可选的：出租和锁频都不需要它。'):h.observer!=='running'?T('Recorder unavailable','记录器不可用'):h.order?T('Recording a rental from ','正在记录租约，开始于 ')+stamp(h.order,true):T('Waiting for the next confirmed rental','等待下一笔已确认的真实租约')}</p>`}
 ${table([T('Time','时间'),'GPU',T('Observed event','观测记录')],runs(h.events,['event','check','id','label']).map(({v:x,n,a,b})=>[stamp(b,true)+(n>1&&N(a)&&a!==b?`<small class="since">${T('since ','起于 ')}${stamp(a,true)}</small>`:''),eventCard(h,x),
  ((x.event==='lock'&&x.check&&({read:T('810 MHz confirmed','已读回 810 MHz'),short:T('Released before readback','读回前已解锁'),unknown:T('Lock not verified','设锁未核实')})[x.check])||ev[x.event]||'—')+again(n)]),['','lt','lt'],'handoff'+data.hosts.indexOf(h))}</details>`}</section>`
}
// ---- What needs attention, and the repairs a host accepts ----
// P4: a UTC billing day Lium has not settled in time. Lium settles a UTC day about 26 to 34 hours after it ends (measured:
// 12-12 +34 h, 12-13 +27 h, 12-14 +28 h; it may show a preliminary idle pay before that) and pays it at 17:00 UTC two days
// later. A day still unsettled 48 hours after it ended is overdue: a notice, and wherever the day's status shows (the ledger,
// the per-GPU rows, the chart's day and its sheet) its "Pending" becomes "Overdue · N h", N the hours since the day ended.
const LATE=48*3600
const overdue=date=>{const gone=data.time-(Date.parse(date+'T00:00:00Z')/1000+86400);return gone>=LATE?Math.floor(gone/3600):0}
// The most hours past its end of a billing day among dates (a UTC date or a list of them) on which the chosen hosts (host i alone, when
// given) have money that is delayed, by each part's own state (dayStates()); 0: none is.
function lateOn(dates,i=null){
 const list=i===null?hosts().map(h=>data.hosts.indexOf(h)):[i],on=new Set([].concat(dates))
 return Math.max(0,...book().units.filter(u=>on.has(u.date)&&list.includes(u.i)&&fields.some(k=>u.word[k].key==='delayed'&&(k==='idle'?u.est.idle>u.pool||u.how?.norate:u.est[k]))).map(u=>hoursPast(u.date)))
}
const hoursPast=date=>Math.max(0,Math.floor((data.time-R.startOf(date))/3600)-24)
const overdueWord=n=>T('Delayed · '+n+' h','延迟结算 · '+n+' 小时')
const lateWhy=n=>T('Not settled '+n+' hours after this UTC day ended. Lium usually settles a day 26–34 hours after it ends.','这个 UTC 日结束已 '+n+' 小时仍未结算。Lium 通常在一天结束后 26–34 小时内结算。')
// The words of a billing day Lium has not settled, wherever its state shows (the ledger, the per-GPU rows and day cards, the chart's
// day and its sheet, the head): "Pending", or past 48 hours "Overdue · N h". settlingWord: the same beside an amount still to
// settle ("settling"; cap: at the start of a cell). pendingBadge: as a badge, the overdue one explaining itself on hover.
const pendingWord=(dates,i=null)=>{const n=lateOn(dates,i);return n?overdueWord(n):T('Pending','待结算')}
// The state of a day of the chart, by its money: partly settled where Lium has booked some of it and some waits, else what waits, else
// what is unverified; '' where all of it is final (an own pool's estimate is no state of Lium's).
const openWord=(d,lead='')=>{
 const unsure=d.t.odd||0,waits=d.t.m?d.t.m.rent+d.t.m.idle+d.t.m.extra+d.t.m.adj-d.t.m.rrent-d.t.m.ridle-d.t.m.rextra-d.t.m.radj-d.t.m.pool-d.t.m.urent-d.t.m.uidle-d.t.m.uextra-d.t.m.uadj:0
 const w=waits>0||d.pending?d.t.rec>0?stateName('partial')+(lateOn(d.utc)?T(', part of it delayed','，其中有延迟'):''):pendingWord(d.utc):unsure?stateName('unverified'):''
 return w&&lead+w
}
const settlingWord=(dates,i=null,cap=false)=>{const n=lateOn(dates,i);return n?overdueWord(n):cap?T('Settling','结算中'):T('settling','结算中')}
const pendingBadge=(dates,i=null)=>{const n=lateOn(dates,i);return n?`<span class="badge orange" title="${e(lateWhy(n))}">${point('orange')}${overdueWord(n)}</span>`:badge(T('Pending','待结算'),'orange')}
// The UTC billing days a table's lines take money from, and their one host (null when they are of several).
const lineDates=ls=>[...new Set(ls.flatMap(l=>l.units.map(u=>u.date)))],lineHost=ls=>new Set(ls.map(l=>l.i)).size===1?ls[0].i:null
// Low idle pay is judged per host and UTC day, not per card: Lium pays a node, and the page only splits a host's idle pay over
// its cards by its own estimate. A host's day adds up its cards: the idle pay, the idle card-hours and the pay those hours predict
// (each card's by the one estimate, idleRateOf(), added up; none if a card with idle hours has nothing to go by). It is low with 6 idle card-hours or more and
// idle pay under half the prediction (a prediction of $0.10 or more) or under half a cent. Under 6 idle card-hours a few
// verification cycles decide the day, so it is never raised (the owner, 2026-12-17: a 1.7-hour day was a false alarm).
// Lium pays idle time per verification cycle (about every 15 minutes), so idle that ends near the end of a UTC day is partly paid
// on the next day. A low day is raised only once the next day has settled too, and only if the two days added together are low
// as well. Lium's own signals (the node's idle pay state, offline) are raised apart from this, as they come.
// ---- Idle pay judged against the host's own settled days (owner, 2026-12-22). The rules are R.idleJudge (recon.js), the same
// file the service runs: the page only hands them each host's UTC days and puts the result in words. What it says is that a day
// reads lower than this host's own days, never that Lium owes anything; nothing of it enters a total. ----
// One judgment a host and UTC day, its cards together (Lium pays the node; the cards' shares are a split). pay: Lium's own idle
// figure in micro-dollars: none yet, or a zero on a day that still settles, is null ("not worked out yet"), never 0. secs: the idle
// seconds Lium's samples have, only where every card's day is on record in full; else null ("not known"), never a guess.
const idleSeen=new WeakMap()
function idleBook(i){
 // Kept for the book it was read from: when the payment records arrive, or the reader's zone changes, the book is made anew
 // (what is final and what still waits may differ), and so is this.
 const B=book()
 let memo=idleSeen.get(B)
 if(!memo||memo.zone!==viewZone())idleSeen.set(B,memo={zone:viewZone(),by:new Map()})
 if(memo.by.has(i))return memo.by.get(i)
 const h=data.hosts[i],first=tierFrom(h),groups=new Map(),b=payBook()
 for(const u of B.units)if(u.i===i)(groups.get(u.date)||groups.set(u.date,[]).get(u.date)).push(u)
 const days=[...groups].map(([date,us])=>{
  const rows=us.map(u=>u.r).filter(Boolean),whole=rows.length>0&&rows.length===us.length&&rows.every(r=>N(r.free)&&r.free>=0&&!idleHours(r,h.price).guess)
  const secs=whole?Math.round(sum(rows,r=>r.free)):null,settled=us.every(u=>u.word.idle.key==='settled'),pay=us.some(u=>N(u.idle))?Math.round(sum(us,u=>u.idle)*1e6):null
  return {day:date,pay:pay===null||!settled&&!(pay>0)?null:pay,secs,blind:secs?Math.min(secs,Math.round(sum(us,u=>blindIdle(u)))):0,settled,today:us.some(u=>u.today),over:data.time-Date.parse(date+'T00:00:00Z')/1000-86400,
   mining:us.some(u=>u.pool>0),odd:overpaid(date),tier:first&&date<first?'earlier':'now',late:us.some(u=>u.word.idle.key==='delayed'),extra:us.some(u=>u.extra>0)}
 })
 const judged=R.idleDays(days),at=new Map(judged.map(j=>[j.day,j])),src=new Map(days.map(d=>[d.day,d])),life=new Map()
 // The first figure Lium showed for a day's rewards, which the service keeps (idle pay and rented extra in one amount): on a day
 // without rented extra it is the idle figure, and tells a day that read low at first and reads normal now.
 const kept=b.c?.ready===true&&Array.isArray(b.c.owed)?b.c.owed:[],tag=TAGS[i]
 for(const j of judged){
  const row=kept.find(r=>r[1]===tag&&r[2]===j.day&&r[3]==='reward'),then=row&&N(row[4])&&row[4]>0&&!src.get(j.day).extra?R.idleThen(days,j.day,row[4]):null
  life.set(j.day,{...R.idleLife(j,then),then})
 }
 const out={i,days,src,judged,at,life}
 memo.by.set(i,out)
 return out
}
// The days of the last 7 worth telling the owner unasked, newest first. A day with hours Lium got no validator reports for is
// explained already (the Earnings card tells it): the analysis shows it, and no notice is raised for it.
const idleTold=i=>{const b=idleBook(i),from=day(data.time-7*86400);return b.judged.filter(j=>j.notice&&j.day>=from&&!(b.src.get(j.day).blind>0)&&!(R.gapIn(j.day,gapsOf(payBook()))>0)).reverse()}
const idlePct=c=>N(c)?(c<0?'−':'+')+Math.abs(c*100).toFixed(1)+'%':'—'
const idleRateWord=r=>N(r)?`${usd(r/1e6,3)} <small>${T('/ idle GPU·h','/ 空闲卡·小时')}</small>`:'—'
const idleNext=()=>T('The day after still settles and may carry the rest of this day\'s reward: Lium pays by verification cycle. Nothing is final yet.','次日仍在结算，这一天的部分补助可能记在次日（Lium 按验证周期发放），结果尚未确定。')
const idleLevelName=l=>({normal:T('Normal','正常'),watch:T('Watch','留意'),warning:T('Warning','偏低'),major:T('Significant drop','显著下降'),high:T('Unusually high','异常偏高')})[l]||''
const idleKindName=k=>({open:T('Day not over','当天未结束'),mining:T('Own-pool mining','自有矿池挖矿'),unpaid:T('No figure from Lium yet','Lium 尚未给出金额'),unknown:T('Insufficient data','数据不足'),short:T('Too little idle time','空闲时间太短'),new:T('Nothing to compare with yet','暂无可比较的历史'),zero:T('No idle reward','没有空闲补助'),low:T('Unusually low','异常偏低'),high:T('Unusually high','异常偏高'),ok:T('Normal','正常')})[k]||'—'
// Where a judged day stands, in one word and its colour.
function idleStand(j,life){
 if(life?.state==='resolved')return [T('Resolved','已恢复'),'green']
 if(j.kind==='low'||j.kind==='zero')return j.state==='confirmed'?[T('Confirmed low rate','已确认费率偏低'),'red']:j.state==='awaiting'?[j.settled?T('Provisional · next day still settling','待核实 · 次日仍在结算'):T('Provisional · still settling','待核实 · 仍在结算'),'orange']:[T('Watching','观察中'),'yellow']
 // A day that is normal only with the day after it says so: its own rate reads low, and the next day carries the rest.
 if(j.kind==='ok'&&j.why.some(w=>w.k==='shifted'))return [T('Normal with the next day','与次日合计正常'),'green']
 return [idleKindName(j.kind),j.kind==='ok'?'green':j.kind==='high'?'blue':'gray']
}
// What is known about a day, each as a fact on record or as no more than a possible reason.
function idleWhy(j){
 const w={settling:T('Still settling at Lium: the amount may change','Lium 仍在结算，金额可能变化'),reports:T('Validator reports were missing for part of the day; those hours are already left out','部分时段缺少验证报告，这些时段已不计入'),
  tier:T('The rental tier changed recently, so there are few days to compare with','最近更换了出租模式，可比较的天数较少'),shifted:T('The next day carries the rest: Lium pays by verification cycle','余下部分记在了次日：Lium 按验证周期发放'),
  level:T('Lium may have changed the rate itself: the day before was as low','平台费率本身可能已调整：前一天同样偏低'),mining:T('The machine ran your own pool that day','当天运行了自有矿池'),unknown:T('Unknown: nothing on record explains it','未知：现有记录无法解释')}
 return j.why.map(x=>x.k==='unknown'?w.unknown:x.sure?w[x.k]:T('Possible reason: ','可能原因：')+w[x.k])
}
// What the analysis shows: the host and day chosen, else the newest day worth telling among the hosts in view, else the newest
// day with a rate. hist: the list of days is open. span: 7, 14 or 30 days, or 'page' for the days chosen at the top of the page.
let idleOut=null,idleHost=-1,idleDate=null,idleSpan=14,idleHist=false
function idleFocus(){
 const shown=hosts().map(h=>data.hosts.indexOf(h)),i=shown.includes(idleHost)?idleHost:shown.find(k=>idleTold(k).length)??shown.find(k=>idleBook(k).judged.some(j=>j.rate!==null))??shown[0]
 if(i===undefined)return null
 const b=idleBook(i),pick=i===idleHost&&idleDate&&b.at.has(idleDate)?idleDate:idleTold(i)[0]?.day??b.judged.filter(j=>j.rate!==null).at(-1)?.day??b.judged.at(-1)?.day??null
 return {i,day:pick}
}
// The days the chart and the list cover: [from, to], ending at the newest day on record.
function idleRange(i){
 const b=idleBook(i),to=b.judged.at(-1)?.day
 if(!to)return null
 if(idleSpan==='page'&&dayRange)return [dayRange.a,dayRange.b<to?dayRange.b:to]
 return [R.shift(to,-((idleSpan==='page'?period:idleSpan)-1)),to]
}
const idleKey=(i,d)=>i+'.'+d.replaceAll('-','')
// The rate of each day as a line: settled days joined by a solid line, a day that still settles by a dashed one, no line across a
// day without a rate (never drawn as zero). The usual rate of the chosen day is a level line with its figure. Each day answers
// a pointer with its own figures, and a press chooses it. Nothing is smoothed.
function idleChart(i,focus,from,to,sheet){
 const b=idleBook(i),dates=[]
 for(let d=from,n=0;d<=to&&n<92;d=R.shift(d,1),n++)dates.push(d)
 const pts=dates.map(d=>{const j=b.at.get(d),s=b.src.get(d);return {d,j,s,rate:j&&N(j.rate)?j.rate/1e6:null}}),base=b.at.get(focus)?.base?.rate,usual=N(base)?base/1e6:null,top=Math.max(...pts.map(p=>p.rate||0),usual||0)
 if(!(top>0))return `<p class="idlenone">${T('No day in this range has both an idle reward from Lium and enough idle time on record for a rate.','这段时间内没有哪一天同时具备 Lium 的空闲补助金额和足够的空闲时长记录，无法得出费率。')}</p>`
 const box=sheet&&$('#modal .idlebox'),room=sheet?(box?.clientWidth||Math.min(innerWidth-24,600)-52):($('#app')?.clientWidth||innerWidth)-56,W=Math.round(Math.max(300,Math.min(1240,room))),H=176,L=46,Rm=14,Tm=16,B=28,max=top*1.18,x=k=>L+(dates.length>1?k*(W-L-Rm)/(dates.length-1):(W-L-Rm)/2),y=v=>Tm+(H-Tm-B)*(1-v/max),step=dates.length>1?(W-L-Rm)/(dates.length-1):W-L-Rm
 const segs=pts.map((p,k)=>{const q=pts[k-1];return k&&p.rate!==null&&q.rate!==null?`<path class="seg${p.j.settled&&q.j.settled?'':' wait'}" d="M${x(k-1).toFixed(1)} ${y(q.rate).toFixed(1)}L${x(k).toFixed(1)} ${y(p.rate).toFixed(1)}"/>`:''}).join('')
 const dots=pts.map((p,k)=>p.rate===null?'':`<circle class="pt${p.j.settled?'':p.s?.late?' late':' wait'}${p.d===focus?' on':''}" cx="${x(k).toFixed(1)}" cy="${y(p.rate).toFixed(1)}" r="${p.d===focus?5.5:4}"/>`).join('')
 const blind=pts.map((p,k)=>p.s?.blind>0?`<path class="gapmark" d="M${x(k).toFixed(1)} ${H-B+3}l4 4-4 4-4-4z"/>`:'').join('')
 const tell=p=>{const j=p.j;return !j?T('No record for this day','这一天没有记录'):[p.rate===null?idleKindName(j.kind):`${usd(p.rate,3)} ${T('/ idle GPU·h','/ 空闲卡·小时')}`,N(j.hours)?T(`${num(j.hours,1)} idle GPU·h`,`空闲 ${num(j.hours,1)} 卡·小时`):'',N(j.pay)?T(`Lium: ${plain(um(j.pay))}`,`Lium 上报：${plain(um(j.pay))}`):'',N(j.change)?T(`${idlePct(j.change)} against the usual rate`,`相对平时费率 ${idlePct(j.change)}`):'',idleStand(j,b.life.get(p.d))[0],p.s?.blind>0?T(`${num(p.s.blind/3600,1)} h without validator reports`,`${num(p.s.blind/3600,1)} 小时缺少验证报告`):''].filter(Boolean).join('\n')}
 const hits=pts.map((p,k)=>`<rect class="hit" x="${(x(k)-step/2).toFixed(1)}" y="0" width="${step.toFixed(1)}" height="${H}" data-act="idleday${idleKey(i,p.d)}" data-name="${e(T(`UTC ${dword(p.d)}`,`${dword(p.d)}（UTC）`))}" data-hint="${e(tell(p))}"/>`).join('')
 const marks=[0,dates.indexOf(focus),dates.length-1].filter((k,n,a)=>k>=0&&a.indexOf(k)===n&&(k===0||k===dates.length-1||x(k)-x(0)>56&&x(dates.length-1)-x(k)>56))
 const usualLine=usual===null?'':`<path class="usual" d="M${L} ${y(usual).toFixed(1)}H${W-Rm}"/>`
 return `<svg class="idlechart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${e(T(`Idle pay per idle GPU hour, UTC days ${dword(from)} to ${dword(to)}`,`每空闲卡·小时的空闲补助，${dword(from)} 至 ${dword(to)}（UTC）`))}">
 <path class="axis" d="M${L} ${y(0).toFixed(1)}H${W-Rm}"/><text x="${L-6}" y="${(y(0)+4).toFixed(1)}" text-anchor="end">$0</text><text x="${L-6}" y="${(y(top)+4).toFixed(1)}" text-anchor="end">${usd(top,3)}</text><path class="grid" d="M${L} ${y(top).toFixed(1)}H${W-Rm}"/>
 ${usualLine}${segs}${dots}${blind}${marks.map(k=>`<text x="${x(k).toFixed(1)}" y="${H-6}" text-anchor="${k===0?'start':k===dates.length-1?'end':'middle'}"${dates[k]===focus?' class="on"':''}>${dword(dates[k])}</text>`).join('')}${hits}</svg>
 <ul class="idlekey" aria-hidden="true"><li><i class="k set"></i>${stateName('settled')}</li><li><i class="k wait"></i>${T('Still settling','仍在结算')}</li><li><i class="k late"></i>${stateName('delayed')}</li><li><i class="k gap"></i>${T('Validator reports missing','缺少验证报告')}</li>${usual===null?'':`<li><i class="k usual"></i>${T('Usual rate','平时费率')} <b>${usd(usual,3)}</b></li>`}</ul>`
}
// The analysis of one host and UTC day: what was observed, what it is compared with, what that comes to as an estimate, and what
// is known about why. In the Earnings panel and in the sheet a notice opens.
function idleBody(i,date,sheet){
 const h=data.hosts[i],b=idleBook(i),j=date?b.at.get(date):null
 if(!h||!j)return `<p class="idlenone">${T('No idle pay on record for this host yet.','这台主机还没有空闲补助记录。')}</p>`
 const d=b.src.get(date),life=b.life.get(date),[stand,tone]=idleStand(j,life),base=j.base,told=j.kind==='low'||j.kind==='zero',key=idleKey(i,date),range=idleRange(i)
 const title=told?T('Unusually low idle rewards','空闲补助异常偏低'):j.kind==='high'?T('Unusually high idle rewards','空闲补助异常偏高'):j.kind==='ok'?T('Idle rewards in the usual range','空闲补助在正常范围'):idleKindName(j.kind)
 const how=!base?.how?'':base.how==='median'?T(`median of its ${base.n} newest settled days`,`最近 ${base.n} 个已结算日的中位数`):base.how==='last'?T('its newest settled day alone: low confidence','仅参考最近一个已结算日：可信度低'):T('the day before, which still settles: low confidence','参考仍在结算的前一天：可信度低')
 const notes=[j.settled?told&&j.state==='awaiting'?idleNext():'':T('Rewards are still being finalized by Lium. The final amount may change.','Lium 尚未完成结算，最终奖励金额可能发生变化。'),
  told||j.kind==='high'?T('This compares the day with this host\'s own settled days. It does not say that Lium owes or overpaid anything.','这是和这台主机自己已结算的日子作比较，不代表平台少付或多付。'):'',
  life?.state==='resolved'?T(`It read low at first (${plain(um(life.then.pay))}) and reads normal now: Lium\'s own figure changed.`,`这一天最初偏低（${plain(um(life.then.pay))}），现在已恢复正常：Lium 自己更新了金额。`):life?.moved?T(`Lium\'s figure for this day changed from ${plain(um(life.then.pay))} to ${plain(um(j.pay))}.`,`Lium 对这一天的金额从 ${plain(um(life.then.pay))} 变为 ${plain(um(j.pay))}。`):'',
  j.low&&N(j.change)?T('Low confidence: few settled days to compare with, or a short idle time.','可信度低：可比较的已结算日太少，或空闲时间较短。'):''].filter(Boolean)
 const med=v=>N(v)?usd(v/1e6,3):'—',why=idleWhy(j),cell=(name,value,note='',cls='')=>`<div${cls?` class="${cls}"`:''}><dt>${name}</dt><dd><span class="v">${value}</span>${note?`<small class="n">${note}</small>`:''}</dd></div>`
 const grid=[cell(T('Host','主机'),hostName(h),gpuCount(h.cards.length)+' · '+T(`UTC ${dword(date)}`,`${dword(date)}（UTC）`)),
  cell(T('Effective rate','有效费率'),(j.settled?'':'≈ ')+idleRateWord(j.rate),N(j.rate)?'':idleKindName(j.kind)),
  cell(T('Usual rate','平时费率'),idleRateWord(base?.rate),how),
  cell(T('Day before','前一天'),base?.prev?idleRateWord(base.prev.rate):'—',base?.prev?`${dword(base.prev.day)} · ${base.prev.settled?stateName('settled'):T('Still settling','仍在结算')}${N(j.vs)?' · '+idlePct(j.vs):''}`:''),
  cell(T('Rate change','费率变化'),N(j.change)?`<span class="${tone}">${idlePct(j.change)}</span>`:'—',idleLevelName(j.level)),
  cell(T('Eligible idle time','有效空闲时长'),N(j.hours)?`${num(j.hours,1)} <small>${T('GPU·h','卡·小时')}</small>`:'—',d.blind>0?T(`${num(d.blind/3600,1)} h without validator reports left out`,`已排除缺少验证报告的 ${num(d.blind/3600,1)} 小时`):N(j.hours)?'':T('Not on record in full: no hours are guessed','记录不完整：不作猜测')),
  cell(T('Expected at the usual rate','按平时费率应得'),N(j.expected)?'≈ '+um(j.expected):'—'),
  cell(T('Reported by Lium','Lium 上报金额'),N(j.pay)?(j.settled?'':'≈ ')+um(j.pay):'—',j.settled?stateName('settled'):d.late?stateName('delayed'):stateName('pending')),
  cell(T('Estimated difference from historical baseline','相对历史参考费率的估算差额'),N(j.less)?'≈ '+um(j.less):'—',N(j.less)?T('An estimate for reading only: it is in no total.','仅供参考的估算，不计入任何合计。'):'','wide'),
  cell(T('Possible cause','可能原因'),why.length?why.map(t=>`<span>${t}</span>`).join(''):'—','','wide idlewhy'),
  cell(T('Medians of settled days','已结算日中位数'),base?`${T('7 d','7 天')} ${med(base.m7)} · ${T('14 d','14 天')} ${med(base.m14)} · ${T('30 d','30 天')} ${med(base.m30)}`:'—','','wide'),
  cell(T('Last updated','最后更新'),stamp(N(h.bookAt)?h.bookAt:data.time,true),T('when Lium\'s ledger was last read','上次读取 Lium 账本的时间'),'wide')]
 const spans=[7,14,30,'page'].map(s=>button('idlespan'+s,s==='page'?T('The days chosen at the top of the page','跟随页面上方选择的日期'):T(`Last ${s} days`,`最近 ${s} 天`),s==='page'?T('Custom','自定义'):s+T('D',' 天'),idleSpan===s?'on':'',pressed(idleSpan===s))).join('')
 const list=range?b.judged.filter(x=>x.day>=range[0]&&x.day<=range[1]).reverse():[],histWord=idleHist?T('Hide history','收起历史'):T('View history','查看历史')
 const rows=list.map(x=>{const [s,t]=idleStand(x,b.life.get(x.day));return `<tr${x.day===date?' class="on"':''}><td>${button('idleday'+idleKey(i,x.day),T('Show this day','查看这一天'),dword(x.day),'link')}</td><td>${N(x.hours)?num(x.hours,1):'—'}</td><td>${N(x.pay)?(x.settled?'':'≈ ')+um(x.pay):'—'}</td><td>${N(x.rate)?usd(x.rate/1e6,3):'—'}</td><td>${idlePct(x.change)}</td><td>${badge(s,t)}</td></tr>`}).join('')
 return `<div class="idlehead"><b>${title}</b>${badge(stand,tone)}${told&&N(j.change)?`<span class="idlechange ${tone}">${idlePct(j.change)}</span>`:''}</div>
 ${notes.map(t=>`<p class="idlenote">${t}</p>`).join('')}
 <dl class="idlegrid">${grid.join('')}</dl>
 <div class="spread idlebar"><h4>${T('Rate by UTC day','每个账单日的费率')}</h4><div class="toggle" role="group" aria-label="${T('Days shown','显示天数')}">${spans}</div></div>
 ${range?idleChart(i,date,range[0],range[1],sheet):''}
 <div class="row acts idleacts">${button('idlehist',histWord,histWord+CARET,'link'+(idleHist?' up':''),` aria-expanded="${idleHist}"`)}<a class="link" href="${LIUM_LEDGER}" target="_blank" rel="noopener noreferrer">${T('View Lium earnings','查看 Lium 收益')} <span aria-hidden="true">↗</span></a>${sheet?button('idlesee'+key,T('Open on the Earnings page','在收益页查看'),T('Open on Earnings','在收益页查看')+I('next',15),'link'):''}</div>
 <div class="tablewrap idlehist"${idleHist?'':' hidden'}><table class="idletable"><thead><tr><th>${T('UTC day','账单日（UTC）')}</th><th>${T('Idle GPU·h','空闲卡·小时')}</th><th>${T('Reported by Lium','Lium 上报金额')}</th><th>${T('Rate','费率')}</th><th>${T('Against usual','相对平时')}</th><th>${T('Status','状态')}</th></tr></thead><tbody>${rows}</tbody></table></div>`
}
// The Earnings panel: one line while closed (how many days are worth a look), the whole analysis once opened.
function idlePanel(){
 const shown=hosts().map(h=>data.hosts.indexOf(h)),n=sum(shown,k=>idleTold(k).length),open=idleOut===true,f=open?idleFocus():null,name=T('Idle reward analysis','空闲补助分析')
 const word=open?T('Hide the analysis','收起分析'):T('Show the analysis','展开分析'),short=open?T('Hide','收起'):T('Show','展开'),say=n?`<span class="orange">${n===1?T('1 day to look at','1 天需要关注'):T(`${n} days to look at`,`${n} 天需要关注`)}</span>`:T('Nothing unusual in the last 7 days','最近 7 天未发现异常')
 const about=T('Each UTC day\'s idle reward per idle GPU hour, beside the same host\'s own settled days (the median of its newest 7; at least 3 are needed, else the comparison is marked low confidence). Under 15% lower is normal, 15–30% is watched, 30–50% is a warning, 50% or more a significant drop. A day that still settles is provisional. The difference shown is an estimate for reading and is in no total; own-pool mining days are left out.','每个 UTC 账单日「每空闲卡·小时的空闲补助」，和同一台主机自己已结算的日子比较（取最近 7 个已结算日的中位数；不足 3 天时标为可信度低）。低不到 15% 属正常，15–30% 留意，30–50% 偏低，50% 及以上为显著下降。仍在结算的日子只作待核实。显示的差额仅供参考，不计入任何合计；自有矿池挖矿的日子不参与。')
 const chips=open&&shown.length>1?`<div class="row idlehosts" role="group" aria-label="${T('Host','主机')}">${shown.map(k=>button('idlehost'+k,hostText(data.hosts[k]),(idleTold(k).length?point('orange'):'')+hostName(data.hosts[k]),'pick'+(f?.i===k?' on':''),pressed(f?.i===k))).join('')}</div>`:''
 return `<section class="panel full idlean"><div class="spread"><h2>${name} <small>${say}</small>${hint(name,about)}</h2>${button('idlemore',word,short+CARET,'link'+(open?' up':''),` aria-expanded="${open}"`)}</div>
 <div class="idlebox"${open?'':' hidden'}>${f?chips+idleBody(f.i,f.day,false):''}</div></section>`
}
function openIdle(i,date){
 if(!data.hosts[i])return
 idleHost=i;idleDate=date
 modal(T('Idle reward analysis','空闲补助分析'),`<div class="idlebox">${idleBody(i,date,true)}</div>`,true,'idle')
}
// A press in the analysis. true: it was one of this part's. In the sheet the sheet is drawn anew, on the page the page.
function idlePress(k){
 const box=$('#modal'),sheet=box.open&&box.dataset.kind==='idle',again=()=>{sheet?openIdle(idleHost,idleDate):answer(false);return true},dayOf=s=>s.slice(0,4)+'-'+s.slice(4,6)+'-'+s.slice(6)
 if(k==='idlemore'){idleOut=idleOut!==true;answer(false);return true}
 if(k==='idlehist'){idleHist=!idleHist;return again()}
 if(/^idlespan(7|14|30|page)$/.test(k)){idleSpan=k==='idlespanpage'?'page':+k.slice(8);return again()}
 if(/^idlehost\d+$/.test(k)){idleHost=+k.slice(8);idleDate=null;return again()}
 if(/^idleday\d+\.\d{8}$/.test(k)){const [a,d]=k.slice(7).split('.');idleHost=+a;idleDate=dayOf(d);return again()}
 if(/^idlesee\d+\.\d{8}$/.test(k)){
  const [a,d]=k.slice(7).split('.')
  box.close();idleHost=+a;idleDate=dayOf(d);idleOut=true;host=+a;screen='earn'
  history.pushState(null,'',address())
  answer(true,()=>document.querySelector('#app .idlean')?.scrollIntoView({block:'start',behavior:'auto'}))
  return true
 }
 if(/^idle\d+\.\d{8}$/.test(k)){const [a,d]=k.slice(4).split('.');openIdle(+a,dayOf(d));return true}
 return false
}
// The repair actions are a fixed list: the host knows these names and nothing else. Each has a name and what it does.
const repairCache={}
const repairs=()=>repairCache[lng]??=({
 sampling:[T('Restart market sampling','重启市场采样'),T('Starts the regular recording of market prices again.','重新开始定时记录市场报价。')],
 pricing:[T('Restart the auto-pricing timer','重启自动调价定时任务'),T('Starts the timer that runs the pricing review. It sets no price by itself.','重新启动定时运行调价评估的任务。它本身不改价格。')],
 leasewatch:[T('Restart the lease watcher','重启租约监视'),T('Restarts the service that checks which GPUs the platform has rented out.','重启负责核对平台租出了哪些显卡的服务。')],
 telemetry:[T('Restart the once-a-minute readings','重启每分钟读数'),T('Restarts the once-a-minute GPU readings.','重启每分钟一次的显卡读数采集。')],
 observer:[T('Restart the handoff recorder','重启租约切换记录'),T('Restarts the recorder that times lock releases when a rental starts.','重启在租约开始时记录解锁耗时的程序。')],
 node:[T('Bring the Lium node containers back up','拉起 Lium 节点容器'),T('Starts node containers that are not running. Running ones are never recreated.','只启动没在运行的节点容器，正在运行的不会被重建。')],
 recover:[T('Run the recovery check now','立即运行恢复检查'),T('Runs the host\'s own recovery check once, without waiting for its schedule.','马上运行一次主机自带的恢复检查，不用等它的定时。')],
 relock:[T('Restart the idle clock lock','重启空闲锁频'),T('Restarts the clock-limit guard on idle cards. The host refuses while any of its cards is rented.','在空闲的卡上重启锁频服务。这台主机有显卡在租时，主机会拒绝执行。')]})
// Repairs can be ordered only when the service says which hosts take orders and lists the orders so far.
const canFix=()=>!!data&&Array.isArray(data.control)&&Array.isArray(data.orders)&&can('orders')&&!(data.hosts.length&&data.hosts.every(unsaid))
const takes=i=>canFix()&&data.control[i]===true
const renting=h=>h.cards.some(c=>c.mode==='rented')
const silent=h=>h.issues.some(x=>x==='stale'||x==='waiting')
const lastOrder=(i,action)=>canFix()?data.orders.find(o=>o.host===i&&o.action===action):null
const underway=o=>o?.state==='new'||o?.state==='sent'
// A price order (owner, 2026-12-22: 「有建议价的时候…直接一键在dashboard 里设置」): the host's ask set to what its own pricing
// review suggests, 'ask.<cents>'. The service takes it only for that very suggestion, and the host checks it once more.
const ASK_ORDER=/^ask\.([1-9]\d{0,3})$/
const isAsk=a=>typeof a==='string'&&ASK_ORDER.test(a)
const lastAsk=i=>canFix()?data.orders.find(o=>o.host===i&&isAsk(o.action)):null
// Why this host cannot be sent an order at all, or nothing.
const shut=i=>!takes(i)?watchOnly(data.hosts[i])?T('Only monitoring is installed on this host, so repairs cannot be sent from here.','这台主机只装了监控，不能从这里下发修复。'):T('This host cannot take repair orders yet.','这台主机暂时不能接收修复指令。'):silent(data.hosts[i])?T('The host is not reporting, so an order would never arrive.','主机没有上报，指令送不到。'):''
// A condition that normally puts itself right is raised only once it has lasted longer than this, in seconds. The service
// times each condition per host (since: when it was first seen in an unbroken run), under the issue's own code, or offline,
// pay, lock:<card>. A condition with no line here, or one the service did not time, is raised at once, as before.
const GRACE={
 sync:600,       // Lium syncs its orders whenever a rental starts or ends, and that takes a few minutes
 allocation:600, // the platform's list and the host's agree again once that sync is through
 platform:180,   // one status call that failed: the next reports normally get through
 pods:180,       // the same, for the list of rentals
 sensor:180,     // a once-a-minute GPU reading that was missed: the next one normally arrives
 observer:180,   // the host's own recovery check brings the handoff recorder back
 offline:180,    // a short drop reconnects by itself
 pricing:480,    // a review that ran late is caught up at the timer's next run
 clocks:300,     // the guard checks its locks on a schedule and corrects them itself
 lock:300,       // a card that just went idle, or just started Pearl, gets its lock a little later
 ledger:1800,    // the ledger is read again with the reports that follow
 split:1800,     // and the per-GPU split is worked out again with it
 pay:1800}       // idle pay returns by itself once the node is verified again: after a rental, a restart, a short drop
// How long a condition has lasted, where the service timed it.
const lasting=(h,k)=>{const from=h.since?.[k];return N(from)?Math.max(0,data.time-from):null}
// Still inside the time it is given to put itself right.
const mending=(h,k)=>{const limit=GRACE[k.split(':')[0]],age=lasting(h,k);return !!limit&&age!==null&&age<=limit}
// A length of time in words.
const lasts=s=>{const m=Math.floor(s/60);return m<90?T(m+' min',m+' 分钟'):m<2880?T(Math.round(m/60)+' h',Math.round(m/60)+' 小时'):T(Math.round(m/1440)+' days',Math.round(m/1440)+' 天')}
// Every card rented: the host earns rent, not idle pay, so no idle pay is what should happen and nothing to tell.
const allOut=h=>h.cards.length>0&&h.cards.every(c=>c.mode==='rented')
// Idle pay states that return by themselves. Any other state is the platform's decision and is raised at once.
const softPay=v=>!v||v==='not_paid'||v==='pending'
// With every card rented these say nothing worth a place on the card (owner, 2026-12-20: hidden while rented); a decision of the
// platform (held, blocked, not eligible, unpaid) is shown even then.
const restPay=v=>softPay(v)||v==='pending_first_check'
const payTone=h=>h.paid==='paid'?'green':h.paid==='pending_first_check'?'gray':allOut(h)||softPay(h.paid)&&mending(h,'pay')?'gray':'orange'
// A node the platform shows offline, for a moment so far.
const blip=h=>h.online===false&&mending(h,'offline')
// The timers are on and a pricing review is late, for a moment so far.
const behind=h=>!!h.auto&&!!h.sampling&&mending(h,'pricing')
// Issue codes worth a banner: not those still inside the time they are given.
// A node Lium shows offline with nobody renting it: the machine, or its cards, are switched off (owner, 2026-12-21: a host that is
// shut down says Offline, not a list of faults). What follows from that is no fault of its own: readings of cards that are off,
// a pricing review with nothing to review, node containers that do not answer.
const powerOff=h=>!silent(h)&&h.online===false&&!renting(h)
const FOLLOWS=new Set(['sensor','pricing','platform','pods'])
const follows=(h,x)=>FOLLOWS.has(x)&&powerOff(h)
// The host's own state beside its name: nothing while all is well; Offline in gray when it is meant to be off (paused with no
// renter, or in its maintenance window), in orange when it is not.
const offBadge=h=>upToDate(h)?'':offDuty(h)?(powerOff(h)?badge(T('Offline','离线'),'gray'):''):blip(h)?badge(T('Offline for a moment','短暂离线'),'gray'):badge(h.online===false?T('Offline','离线'):T('No data','无数据'),'orange')
const flagged=h=>h.issues.filter(x=>!mending(h,x)&&!follows(h,x))
// Everything wrong with one host, in plain words, each with the repair that fits (fix) or none.
// wait: the key the service times it under. soon: why it normally clears by itself.
// The newest set of host programs, when this host's machine runs an older one: eight digits made from its name, for the notice's
// key; else null. The command is the same for every host and names none: the address of the site this page is on.
const newer=h=>/^[0-9a-f]{12}$/.test(h.update||'')?String(parseInt(h.update.slice(0,8),16)%1e8).padStart(8,'0'):null
const updateLine=()=>'curl -fsSL '+location.origin+'/update | sudo bash'
const updatePart=h=>newer(h)?`<section class="panel full newer"><h2>${T('Update the host programs','更新主机程序')}</h2>
 <p>${T('Run this once on the host itself, in its terminal or over SSH. It checks every program before replacing it. Rentals, the price and your Lium key stay as they are; a rented card is left alone until its rental ends.','在主机上运行一次（本机终端或 SSH 登录后）。每个程序都会先核对再替换。出租、价格和 Lium key 都不变；出租中的显卡会等租约结束后再换。')}</p>
 <ol class="cmds"><li><code>${e(updateLine())}</code>${button('copyupdate',T('Copy this command','复制这条命令'),I('copy',15)+T('Copy','复制'),'link')}</li></ol></section>`:''
function conditions(h){
 const i=data.hosts.indexOf(h),out=[],has=x=>h.issues.includes(x)&&!follows(h,x)
 const add=(key,title,detail,fix=null,more={})=>out.push({host:i,key,title,detail,fix,...more})
 if(silent(h)){
  const first=has('waiting')&&!has('stale')
  add(first?'first':'quiet',first?T('No first report yet','还没有收到第一次上报'):T('Host stopped reporting','主机停止上报'),
   issueName(first?'waiting':'stale')+T('. A repair order cannot reach a host that does not report. Check the reporting service on the host itself.','。主机不上报时，修复指令送不到，请到主机上检查上报服务。'),null,{since:first?null:h.at})
  return out
 }
 // Newer programs are out for this host's machine (told by the invite beta only): no fault, one command. Each set is told once.
 const later=newer(h)
 if(later)add('newer'+later,T('Newer host programs are ready','主机程序有新版本'),T('Run one command on the host to update it; its page has the command. Rentals, the price and your Lium key stay as they are.','在主机上运行一条命令就能更新，命令在主机页面里。出租、价格和 Lium key 都不变。'))
 if(h.online===false&&!offDuty(h))add('offline',T('Node is not online','节点不在线'),T('Lium shows this node as offline, so nobody can rent it. Bring the node containers up first. If it stays offline, run the recovery check from the host page.','平台显示这个节点不在线，租客租不到。先拉起节点容器；仍不在线时，到主机页运行恢复检查。'),'node',{wait:'offline',soon:T('A short drop usually reconnects by itself','短暂掉线通常会自己重新连上')})
 if(has('platform'))add('platform',issueName('platform'),T('The node containers may not be running.','节点容器可能没有在运行。'),'node',{wait:'platform',soon:T('The next report usually gets through','通常下一次上报就能读到')})
 if(has('pods'))add('pods',issueName('pods'),T('The node could not list its rentals. Bringing its containers up usually clears this.','节点列不出当前租约，拉起节点容器后一般会恢复。'),'node',{wait:'pods',soon:T('It usually clears with the next reports','通常随后几次上报就会恢复')})
 if(has('allocation'))add('lease',issueName('allocation'),T('The lease watcher may be stuck. A restart makes it check again.','租约监视可能卡住了，重启后会重新核对。'),'leasewatch',{wait:'allocation',soon:T('The two lists usually agree again within minutes','通常几分钟内会重新对上')})
 if(has('sync'))add('sync',issueName('sync'),T('This usually clears by itself within minutes. If it stays, restart the lease watcher.','一般几分钟内自行结束。一直不消失时，重启租约监视。'),'leasewatch',{wait:'sync',soon:T('It usually ends by itself within minutes','通常几分钟内自行结束')})
 if(has('sensor'))add('sensor',issueName('sensor'),T('The once-a-minute GPU readings did not arrive.','每分钟一次的显卡读数没有取到。'),'telemetry',{wait:'sensor',soon:T('The next reading usually arrives','通常下一分钟的读数就会补上')})
 // An archived recorder has finished its study and no longer runs: restarting it cannot mend a log the host fails to read
 // (2026-12-18: the 4500's restart ran and the fault stayed), so no restart is offered and the page says what would help.
 if(has('observer')||h.observer==='off'){
  const done=h.observer==='archived'
  add('observer',h.observer==='off'?T('Handoff recorder is not running','租约切换记录没有运行'):issueName('observer'),
   done?T('Rentals and the clock lock still work; only the recent lock and release log is missing. The recorder finished its study and is archived, so restarting it does not help: the host\'s reading program needs an update.','不影响出租和锁频，只是看不到最近的锁定和解锁记录。记录程序已完成并归档，重启它不起作用，需要更新主机上的读取程序。')
    :T('Rentals still work. Only the timing log of lock releases is missing.','不影响出租，只是缺少解锁耗时的记录。'),
   done?null:'observer',{wait:'observer',...(done?{}:{soon:T('The recorder usually comes back by itself','记录程序通常会自己恢复')})})
 }
 // Auto-pricing switched off on purpose (a fixed price) is no fault: only a timer that should run and does not is.
 if(h.auto===false&&!h.fixed)add('auto',T('Auto-pricing timer is not running','自动调价定时任务没有运行'),T('The asking price stays where it is until the timer runs again.','定时任务恢复之前，挂牌价保持不变。'),'pricing')
 else if(has('pricing'))add('pricing',issueName('pricing'),T('The asking price stays where it is until a review runs again.','下一次评估正常运行之前，挂牌价保持不变。'),'pricing',{wait:'pricing',soon:T('The next scheduled review usually runs normally','下一次定时评估通常会正常运行')})
 if(h.sampling===false&&!watchOnly(h))add('sampling',T('Market sampling has stopped','市场采样已停止'),T('Pricing reviews have no fresh market prices to work from.','调价评估拿不到新的市场报价。'),'sampling')
 // Lium moves a node to FLEX by itself when its whole GPU set is replaced by another of the same model and count (docs.lium.io,
 // node tier, read 2026-12-18). Told at once, from a reading that is not out of date, unless the host is meant to be FLEX.
 const md=modeOf(h)
 if(md.k!=='stale'&&(md.set==='flex'||md.eff==='flex')&&md.cfg!=='flex')add('flex',T('Lium moved this host to FLEX','Lium 把这台主机转成了 FLEX'),T('Lium does this when a node\'s whole GPU set is replaced by another of the same model and count. FLEX idle pay is about midway between Spot and Secure, and its rented extra is 75% of Secure\'s. It can go back to Secure at Lium after 24 hours, once no Secure rental pins it. Auto pricing holds the price while its settings say otherwise.','整组显卡被换成同型号、同数量的另一组时，Lium 会自动这样做。FLEX 的空闲补助约在 Spot 和 Secure 之间，出租奖励是 Secure 的 75%。24 小时后、并且没有 Secure 租约时，才能在 Lium 改回 Secure。定价配置和平台不一致时，自动调价保持价格。'))
 const before=out.length
 // Each card's lock: one line at most, raised or told quietly as cardWatch() judges it (the same answer every view shows).
 for(const c of h.cards){
  const w=cardWatch(h,c)
  if(w.raise){const {key,title,detail,fix,...more}=w.raise;add(key,title,detail,fix,more)}
  else if(w.mend){const {key,title,...more}=w.mend;add(key,title,'',null,{...more,mending:true})}
 }
 if(has('clocks')&&out.length===before)add('clocks',issueName('clocks'),T('The guard service may have stopped.','锁频服务可能停了。'),'relock',{wait:'clocks',soon:T('The guard usually corrects this by itself','锁频服务通常会自己校正')})
 // Heat is told for every card that is hot, whatever its lock is doing: nothing above stands in its way.
 for(const c of h.cards)if(hot(c))add('hot'+c.index,cardName(c)+T(' is running hot · ',' 温度偏高 · ')+num(c.temp,0,'°C'),...h.fanSet===true&&thing(h.fanCtl)&&canFix()&&!shut(data.hosts.indexOf(h))?[T('The fans can be set higher here. Check the airflow and clear dust too.','可以在这里调高风扇转速，也请检查风道、清理灰尘。'),null,{go:['fans'+data.hosts.indexOf(h)+'.'+h.cards.indexOf(c),T('Set the fans','调整风扇')]}]:
  [T('Nothing can be done from here. Check the fans and the airflow, clear dust, cool the room, or lower the power limit.','这里无法远程处理。请检查风扇和风道、清灰、降低环境温度，或调低功耗上限。')])
 if(has('ledger'))add('ledger',issueName('ledger'),T('Nothing to do. It settles by itself, usually at the next report.','不需要操作，通常下一次上报就会恢复。'),null,{wait:'ledger',soon:T('It usually settles at the next report','通常下一次上报就会恢复'),stuck:T('It usually settles at the next report and has not this time. There is no repair to order from here. If it lasts, look at the node on Lium.','通常下一次上报就会恢复，这次还没有。这里没有可以下发的修复操作；长时间不恢复请到 Lium 后台查看这个节点。')})
 if(has('split'))add('split',issueName('split'),T('Nothing to do. The host ledger is unaffected, and the split is worked out again at the next report.','不需要操作。主机账单不受影响，下次上报会重新分摊。'),null,{wait:'split',soon:T('It is usually worked out again at the next report','通常下次上报会重新分摊'),stuck:T('It is usually worked out again at the next report and has not been this time. The host ledger is unaffected.','通常下次上报会重新分摊，这次还没有。主机账单不受影响。')})
 // Not on a host with every card rented: there no idle pay is what should happen.
 // A fully rented host earns rent, so no idle pay state is told while that lasts. It is judged again once a card is free.
 // Nor while new rentals are paused or the host is in its maintenance window: Lium pays no idle pay then (its rule).
 // Nor on a node Lium has not checked yet: every new node starts there.
 if(h.paid!=='paid'&&h.paid!=='pending_first_check'&&!allOut(h)&&!unsaid(h)&&!liumState(h)?.paused&&!liumState(h)?.live){
  const name=h.paid?paidName(h.paid):T('unverified','待核实'),why=T('Usual causes: the node just came online or restarted and is still being verified, it dropped offline recently, or the platform is reviewing it. It normally returns by itself. If it lasts more than a day, look at the node on Lium.','常见原因：节点刚上线或刚重启、还在验证，最近掉过线，或平台正在核查。一般会自行恢复；超过一天请到 Lium 后台查看这个节点。')
  add('pay',T('Idle pay: ','空闲补助：')+name,why,null,softPay(h.paid)?{wait:'pay',soon:T('It usually returns by itself once the node is verified again','节点重新通过验证后通常会自行恢复'),
   late:t=>T('Idle pay has not returned for '+t,'空闲补助已 '+t+'未恢复'),stuck:T('State now: ','当前状态：')+name+T('. ','。')+why}:{})
 }
 // P4: a billing day still unsettled 48 hours after it ended, and idle pay far under what the idle hours predicted. Each is
 // about one UTC day, so closing it closes that day only (its key carries the day).
 for(const date of [...new Set((h.ledger||[]).map(r=>r.date))]){
  const n=typeof date==='string'&&!daySettled(i,date)?overdue(date):0
  // With the account's ledger at hand these days are told once for the account (payAlert), not once a host.
  // Until that ledger has answered nothing is said: raised first and taken back a moment later, each load of the page showed them
  // again, closed ones too (owner, 2026-12-21).
  if(!n||!payBook().known||cashNow()?.ready&&cash.accounts.length)continue
  // Lium has said why and until when (heed()): nothing to do about it, so the Earnings card tells it and this list does not.
  if((h.ledger||[]).filter(r=>r.date===date&&r.pending).every(r=>r.told))continue
  const pre=(h.ledger||[]).filter(r=>r.date===date&&N(r.idle)),idle=sum(pre,r=>r.idle)
  add('late'+date.replaceAll('-',''),T('UTC billing day '+e(dateLabel(date))+' not settled · '+overdueWord(n),'账单日 '+e(dateLabel(date))+'（UTC）'+overdueWord(n)),
   T('It ended '+n+' hours ago. Lium usually settles a UTC day 26–34 hours after it ends and pays it at 17:00 UTC two days later; until then its idle pay and rented extra are estimated (≈) in the totals.','这天已结束 '+n+' 小时。Lium 通常在 UTC 日结束后 26–34 小时内结算，两天后的 UTC 17:00 发放；结算之前，这天的空闲补助和出租奖励按估算（≈）计入合计。')+
   (pre.length?T(' Lium shows a preliminary '+usd(idle)+' of idle pay for it.',' Lium 已显示这天的空闲补助初步金额 '+usd(idle)+'。'):'')+T(' If it is still open tomorrow, ask Lium support about this node.',' 明天仍未结算的话，请向 Lium 客服查询这个节点。'))
 }
 // Idle pay far under the host's own usual rate (idleBook()), told for the host as a whole, a UTC day at a time: its key carries
 // the day, so it is told once and closing it closes that day only. A day that still settles is told as provisional. Its words
 // start with the host's name (named), so the list does not put the name before them again.
 if(payBook().known)for(const j of idleTold(i)){
  const [stand]=idleStand(j,idleBook(i).life.get(j.day)),key=j.day.replaceAll('-','')
  add('low'+key,T('Unusually low idle rewards','空闲补助异常偏低'),
   `${hostName(h)} · ${T(`UTC ${dword(j.day)}`,`${dword(j.day)}（UTC）`)}${N(j.change)?' · '+idlePct(j.change):''} · ${stand}${T('. ','。')}`+
   (j.settled&&j.state==='awaiting'?idleNext():j.settled?T('Lower than this host\'s own settled days. A comparison of rates: it does not say that Lium owes anything.','低于这台主机自己已结算的日子。这是费率比较，不代表平台欠款。'):T('Rewards are still being finalized by Lium. The final amount may change.','Lium 尚未完成结算，最终奖励金额可能发生变化。')),
   null,{named:true,go:['idle'+i+'.'+key,T('View analysis','查看分析')]})
 }
 // Timed and still inside its grace period: not raised. Timed and past it: raised, saying that it did not recover and for how long.
 for(const p of out){
  const limit=p.wait?GRACE[p.wait.split(':')[0]]:0,age=p.wait?lasting(h,p.wait):null
  if(!limit||age===null)continue
  p.age=age
  p.limit=limit
  if(age<=limit)p.mending=true
  else{
   const t=lasts(age)
   p.title=p.late?p.late(t):p.title+' · '+T('not recovered after '+t,'已 '+t+'未恢复')
   if(p.stuck)p.detail=p.stuck
  }
 }
 return out
}
// Why the guard holds a Pearl card's lock off, by its code: what it is, the short form for a list, and whether restarting it helps.
const guardWhy=k=>({
 executor:[T('Lium updated its executor. The clock-lock guard is checking the new version (it usually clears by itself within minutes).','Lium 更新了执行程序，锁频守护正在核对新版本（通常几分钟内自动恢复）。'),
  T('Lium updated its executor; the guard is checking the new version, usually within minutes','Lium 更新了执行程序，锁频守护正在核对新版本，通常几分钟内自动恢复')],
 lease:[T('The guard is waiting for the platform\'s rental record. It locks the card once the record shows the card is not rented.','锁频守护在等平台的租约记录，确认这张卡没有出租后就会上锁。'),
  T('The guard is waiting for the rental record','锁频守护在等平台的租约记录')],
 // The guard's last line says "safety cooldown" both for a short pause (after a clock change or a fault) and for the first
 // 10 minutes of a safety hold (after low Pearl output, rejected shares, missing telemetry or heat), which never ends by itself:
 // the probe does not tell the two apart (it would need the hold file, /run/lium-pearl-<card>.hold), so the words promise
 // nothing. Restarting the guard does not lift a hold, so no restart is offered.
 cooldown:[T('The guard has stopped the clock lock for safety. A short safety pause ends by itself; a safety hold (after low Pearl output, rejected shares, missing telemetry or heat) resumes only after review (or a reboot).','锁频守护出于安全原因暂停了锁频。短暂的安全暂停会自行结束；若是安全保护停止（出力偏低、拒绝份额、遥测缺失或过热之后），需要确认后才会恢复（或重启后恢复）。'),
  T('The guard has paused the clock lock for safety','锁频守护出于安全原因暂停了锁频')],
 docker:[T('The guard cannot read the container list, so it cannot tell what the card runs. Restarting the guard usually clears this.','锁频守护读不到容器列表，无法确认这张卡在跑什么。重启锁频服务通常可以恢复。'),
  T('The guard cannot read the container list yet','锁频守护暂时读不到容器列表'),true],
 allocation:[T('The guard cannot tell that the card is only mining Pearl, as the platform\'s allocation does not show it clearly, so it holds the lock off rather than risk a renter\'s job.','锁频守护无法确认这张卡只在挖 Pearl（平台的分配记录对不上），为了不影响租客，先不上锁。'),
  T('The guard cannot yet tell the card is only mining Pearl','锁频守护还不能确认这张卡只在挖 Pearl')],
 verifying:[T('The guard is checking this card before it locks it.','锁频守护正在核对这张卡，核对完会上锁。'),T('The guard is checking the card','锁频守护正在核对这张卡')]})[k]||null
// A card its guard holds unlocked after a fault, as a new probe reports it (hold: state, left, kind, reason, faults), in
// words: null without a hold the page knows (an older probe sends none, and then guardWhy's words stand, promising nothing).
// recovering: the guard lifts the hold by itself after `left` more seconds of healthy Pearl output, so it is told calmly
// (with the conditions putting themselves right) and never raised. review (the guard gave up, its recovery is off, or the
// card's settings were refused) and manual (a hold only a person lifts): a real problem, raised at once. Restarting the
// guard does not lift a hold, so neither offers it.
function holdSay(c){
 const x=c.hold,state=x&&typeof x==='object'?x.state:null
 if(!['recovering','review','manual'].includes(state))return null
 const what={output:T('low Pearl output or rejected shares','出力偏低或拒绝份额'),thermal:T('high heat','过热'),telemetry:T('missing telemetry','遥测缺失')}[x.kind]||T('a fault','故障')
 if(state==='recovering'){
  // left: the seconds of healthy output still wanted, as the host last reported them. It can stand still or start over, so it is
  // said as reported and never counted down here. 0: enough, the guard is about to check. null: not known just now.
  const n=N(x.left)&&x.left>0?Math.max(1,Math.ceil(x.left/60)):null
  return {calm:true,chip:T('Safety hold','安全保护中'),
   title:x.left===0?T('Safety hold · output has stayed healthy, waiting for the guard to check','安全保护中 · 输出已持续正常，等待守护程序复核'):
    n?T('Safety hold · waiting for Pearl output to stay healthy, about '+n+' min more','安全保护中 · 等待 Pearl 输出持续正常，还需约 '+n+' 分钟'):T('Safety hold · waiting for Pearl output to stay healthy','安全保护中 · 等待 Pearl 输出持续正常'),
   detail:T('After '+what+' the guard holds the lock off for safety, and lifts the hold by itself once Pearl output has stayed healthy for a while. Nothing to do.','出现'+what+'之后，锁频守护出于安全原因暂不上锁；Pearl 出力持续正常一段时间后会自行解除。不需要操作。'),
   soon:x.left===0?T('the guard checks the card next; if the output drops again it starts over','接下来由守护程序复核；出力再次异常会重新计时'):
    T('the time is healthy output still needed, as the host last reported it: it can stand still or start over','所需时间以主机最新上报为准，可能停住或重新计时')}
 }
 const faults=N(x.faults)&&x.faults>1?T(' ('+x.faults+' times)','（共 '+x.faults+' 次）'):''
 const why=state==='manual'?T('This card has a hold that only a person lifts (set by hand, or by an older guard).','这张卡有一个只能人工解除的安全保持（手动设置，或由旧版锁频守护设置）。'):
  x.reason==='off'?T('After '+what+' the guard held the lock off, and its automatic recovery is turned off.','出现'+what+'之后，锁频守护停止了锁频；它的自动恢复已关闭。'):
  x.reason==='settings'?T('After '+what+' the guard held the lock off, and cannot lift the hold by itself: this card\'s guard settings were refused.','出现'+what+'之后，锁频守护停止了锁频；这张卡的锁频设置未被接受，无法自动解除。'):
  x.reason==='gave_up'?T('After '+what+faults+' the guard gave up restoring the lock by itself.','出现'+what+faults+'之后，锁频守护已放弃自动恢复。'):
  T('After '+what+' the guard holds the lock off until a person has checked. It gave no further reason.','出现'+what+'之后，锁频守护停止了锁频，等待人工核查；没有给出更多原因。')
 return {calm:false,chip:state==='manual'?T('Manual hold','人工保护'):T('Needs review','需人工核查'),
  title:state==='manual'?T('Held off by hand · needs a person to check','人工保护中，需要人工核查'):T('Clock lock stopped · needs a person to check','锁频已停止，需要人工核查'),
  detail:why+T(' Check the card: fans, temperature, Pearl output. The lock stays off until the hold has been reviewed on the host; restarting the guard does not lift it.',' 请检查这张卡的风扇、温度和 Pearl 出力。在主机上核实之前，锁频保持停止；重启锁频服务不能解除。')}
}
// What needs attention on a host: every condition except those still inside their grace period.
function problems(h){return conditions(h).filter(p=>!p.mending)}
// Those inside it: not raised and not counted, but told quietly so they are not invisible.
const healing=h=>conditions(h).filter(p=>p.mending)
// On the overview a host with conditions putting themselves right carries a small ↻ on its Manage button (its row on a phone),
// and says how many in that button's name: the way to its page, which lists them. They are not things that need the owner, so
// the problem list does not carry them (UX-04).
const mendSay=h=>{const n=healing(h).length;return n?T(' · '+n+(n===1?' item':' items')+' recovering by itself',' · '+n+' 项正在自动恢复'):''}
// (Without any, the mark is there hidden: the button keeps its parts, so a refresh that changes this redraws only the mark.)
const mendMark=h=>`<i class="${healing(h).length?'mendmark"':'nomend" hidden'}>${I('refresh',13)}</i>`
// On the host's page: what each one is, for how long, why it normally clears, and when it would be raised.
function mendList(h){
 const list=healing(h)
 return `<section class="panel mending"${list.length?'':' hidden'}>${list.length?`<div class="spread"><h2>${T('Recovering by itself','正在自动恢复')} <small>${list.length}</small></h2><small>${T('Not raised: these normally clear without you','暂不提醒，通常会自行恢复')}</small></div>
 ${list.map(p=>{
  // A repair ordered for it all the same shows how far it got.
  const o=p.fix?lastOrder(p.host,p.fix):null,recent=o&&(underway(o)||data.time-(o.done||o.created)<1800)
  return `<div class="mend" data-mend="${e(p.key)}"><span class="sign">${I('refresh',17)}</span><div class="what"><b>${p.title}</b><small>${p.told||(p.age==null?'':(p.age<60?T('just started','刚出现'):T('for ','已 ')+lasts(p.age))+' · ')+p.soon+(p.calm?'':T('; raised after ','；超过 ')+lasts(p.limit)+T('','会提醒你'))}</small>${recent?progress(o):''}</div></div>`}).join('')}`:''}</section>`
}
// An order's state in words, its colour, and how far along it is (0 submitted, 1 sent, 2 ended).
function orderState(o){
 if(o.state==='new')return [T('Submitted','已提交'),'gray',0]
 if(o.state==='sent')return [T('Sent to the host','已下发'),'violet',1]
 if(o.state==='done')return [T('Done','已完成'),'green',2]
 if(o.state==='expired')return [T('Expired','已过期'),'orange',2]
 const ask=isAsk(o.action)
 return [o.note==='rented'?ask?T('Host refused: a Secure host\'s price is changed only while nothing is rented or paused','主机拒绝：Secure 主机只在没有出租、没有暂停时改价'):T('Host refused: a card is rented','主机拒绝：有显卡在租'):o.note==='busy'?T('Host refused: just ran, try again later','主机拒绝：刚执行过，请稍后再试'):o.note==='unknown'?T('Failed: the host does not know this action','失败：主机不认识这个操作'):o.note==='late'?ask?T('Not set: the suggestion had changed by then','没有设置：到主机时建议价已经变了'):T('Failed: it reached the host too late','失败：送达主机时已超时'):ask?T('Failed: the price was not set, or Lium did not confirm it','失败：价格没有改，或 Lium 没有确认'):isTier(o.action)?T('Failed: not switched, or switched on Lium only','失败：没有切换，或只在 Lium 上切换了'):isLium(o.action)?T('Failed: Lium did not accept it','失败：Lium 没有接受'):T('Failed','失败'),'orange',2]
}
// Submitted → sent → how it ended, with the step reached so far marked.
function progress(o){
 const [text,tone,step]=orderState(o),names=[T('Submitted','已提交'),T('Sent','已下发'),step===2?text:T('Done','已完成')]
 return `<div class="steps ${tone}">${names.map((n,k)=>`<span${k<=step?' class="on"':''}>${n}</span>`).join('<i></i>')}<small>${stamp(step===2&&o.done?o.done:o.created)}</small></div>`
}
let pending=null,posting=''
// The button that orders one repair on one host. short: the action's name is already beside it.
function fixButton(i,action,short=false){
 if(!canFix()||shut(i))return ''
 const name=acts()[action][0],o=lastOrder(i,action)
 const why=action==='relock'&&renting(data.hosts[i])?T('A card on this host is rented, so the host would refuse. Try again when the rental ends.','这台主机有显卡在租，主机会拒绝执行。等租约结束后再试。'):''
 // The service takes the same repair for a host once in five minutes, so the button rests that long.
 const rest=!why&&o&&!underway(o)&&data.time-(o.done??o.created)<315?T('Ordered less than 5 minutes ago. It can be ordered again after that.','5 分钟内刚下发过，过后可以再次下发。'):''
 return button('fix'+i+'-'+action,why||rest||(short?T('Run: ','运行：')+name:name),short?T('Run','运行'):I('wrench',15)+name,'inspect',why||rest||underway(o)||posting===i+'-'+action?' disabled':'')+(why?`<small class="why">${why}</small>`:'')
}
// One problem: what it is, where, since when, its fix, and a control to close it. own: on the host's own page, where the host is not
// named again.
function issueRow(p,own){
 const h=data.hosts[p.host],o=p.fix?lastOrder(p.host,p.fix):null,recent=o&&(underway(o)||data.time-(o.done||o.created)<1800)
 const k='p:'+p.host+':'+p.key
 return `<div class="issue${going(k)}" data-note="${k}"><span class="sign">${I('alert',18)}</span>
 <div class="what"><b>${p.title}</b><small>${own||p.named?'':hostName(h)+' · '}${p.since?T('last report ','最后上报 ')+stamp(p.since,true)+' · ':''}${p.detail}</small>${recent?progress(o):''}</div>
 <div class="fix">${p.fix&&canFix()?shut(p.host)?`<small class="why">${shut(p.host)}</small>`:fixButton(p.host,p.fix):''}${p.go?button(p.go[0],p.go[1],p.go[1]+I('next',15),'link'):''}${own?'':button('manage'+p.host,T('Manage this host','管理这台主机'),T('Manage','管理')+I('next',15),'link')}${shutButton(k)}</div></div>`
}
// The Repair log sheet's link, where orders were placed for the hosts in view.
const logLink=()=>canFix()&&data.orders.some(o=>hosts().includes(data.hosts[o.host]))?button('records',T('Repair log, last 24 hours','操作记录，最近 24 小时'),I('list',15)+T('Repair log','操作记录'),'link'):''
// The list of problems. With none there is no notice at all (P11, the owner: only a real problem shows one): the list is
// still in the page, hidden, so it takes no room, and the next refresh that brings a problem folds it open where it is
// (foldOpen()). The Repair log link then sits in the Hosts heading (page()).
// Each line can be closed, on the overview and on the host's own page (owner, 2026-12-21: every notice can be), and closed on one it
// is closed on the other. The bell lists the closed ones and brings them back.
function attention(list,own=false){
 // An empty, hidden <div> holds its place: no panel and no notice (what looks for the first panel or for the notices, held()
 // keeping the reader's place, skips it), only the spot where the list opens when a problem comes. Closed notices are not
 // counted on the page (owner, 2026-12-19): the bell lists them, and shows them again. Every notice closed: no panel either.
 const key=p=>'p:'+p.host+':'+p.key
 const rows=list.filter(p=>!away(key(p)))
 if(!rows.length)return '<div class="noattention" hidden></div>'
 const log=own?'':logLink(),left=list.filter(p=>!closed.has(key(p))).length
 return `<section class="panel attention"><div class="spread"><h2>${T('Needs attention','需要处理')} <small>${left}</small></h2>${log}</div>${rows.map(p=>issueRow(p,own)).join('')}</section>`
}
// ---- Notification history ----
// Each notice the page has shown, by its key: its title as last shown, the host it was about, when it was first and last seen.
// The private view keeps the list in this browser (stelux-notes-log), the demo for the visit. Titles and times only: a notice's
// details show while it is current. At most 100 notices, none last seen more than 30 days ago.
const LOGMAX=100,LOGDAYS=30
const textOf=html=>{try{return new DOMParser().parseFromString(String(html??''),'text/html').body.textContent.replace(/\s+/g,' ').trim()}catch{return ''}}
function storedLog(){
 try{const v=JSON.parse(localStorage.getItem('stelux-notes-log')||'[]');return Array.isArray(v)?v.filter(x=>x&&typeof x.k==='string'&&noteKey.test(x.k)&&x.k.startsWith('p:')&&typeof x.t==='string'&&N(x.a)&&N(x.b)).slice(0,LOGMAX):[]}catch{return []}
}
const noteLog=new Map((privateView?storedLog():[]).map(x=>[x.k,{k:x.k,t:x.t.slice(0,200),n:typeof x.n==='string'?x.n.slice(0,80):'',a:x.a,b:x.b}]))
let logged=null,logLng='',logWritten=''
// When a notice began, as the service keeps it (a notice that waits out a grace period), else null.
const began=(h,p)=>p.wait&&N(h.since?.[p.wait])?h.since[p.wait]:null
// Brings the history up to date with an answer: once per answer and language.
function logNotes(){
 if(!data?.hosts||logged===data&&logLng===lng)return
 logged=data;logLng=lng
 const now=data.time
 data.hosts.forEach((h,i)=>{for(const p of problems(h)){
  const k='p:'+i+':'+p.key,x=noteLog.get(k),t=textOf(p.title).slice(0,200),n=textOf(hostName(h)).slice(0,80)
  const f=began(h,p)
  if(x){x.b=Math.max(x.b,now);x.t=t;x.n=n;if(N(f))x.a=Math.min(x.a,f)}else noteLog.set(k,{k,t,n,a:Math.min(now,N(f)?f:now),b:now})
 }})
 for(const [k,x] of noteLog)if(now-x.b>LOGDAYS*86400)noteLog.delete(k)
 const keepList=[...noteLog.values()].sort((a,b)=>b.b-a.b).slice(0,LOGMAX)
 if(keepList.length<noteLog.size){noteLog.clear();for(const x of keepList)noteLog.set(x.k,x)}
 if(!privateView)return
 // What another tab of this page stored meanwhile stays: each notice keeps its first and last time seen of both. No host name is
 // written: the list names a host by its place, as the page has it.
 for(const y of storedLog()){const x=noteLog.get(y.k);if(x){x.a=Math.min(x.a,y.a);x.b=Math.max(x.b,y.b)}else if(now-y.b<=LOGDAYS*86400)noteLog.set(y.k,{k:y.k,t:y.t.slice(0,200),n:'',a:y.a,b:y.b})}
 const out=JSON.stringify([...noteLog.values()].sort((a,b)=>b.b-a.b).slice(0,LOGMAX).map(({k,t,a,b})=>({k,t,a,b})))
 if(out!==logWritten){logWritten=out;try{localStorage.setItem('stelux-notes-log',out)}catch{}}
}
// The notices of the hosts in view now, each with its key; open: not closed.
const nowNotes=()=>visible().flatMap(h=>{const i=data.hosts.indexOf(h);return problems(h).map(p=>({p,i,k:'p:'+i+':'+p.key}))})
const openNotes=()=>nowNotes().filter(x=>!closed.has(x.k))
// The bell's sheet: the notices now (a closed one can be shown again), then the ones that have cleared, newest first.
function bellList(){
 logNotes()
 // A notice still open on a host out of view (offline longer than the page shows hosts) is not over: it is in neither list.
 const cur=nowNotes(),here=new Set(cur.map(x=>x.k)),open=new Set(data.hosts.flatMap((h,i)=>problems(h).map(p=>'p:'+i+':'+p.key)))
 // Nor is one about a billing day that has not settled: the settlement notice tells of it now.
 const waits=k=>{const m=DAYNOTE.exec(k),d=m?.[2];return !!m&&!!data.hosts[+m[1]]?.ledger?.length&&!daySettled(+m[1],d.slice(0,4)+'-'+d.slice(4,6)+'-'+d.slice(6))}
 const past=[...noteLog.values()].filter(x=>!open.has(x.k)&&!waits(x.k)&&(host<0||x.k.startsWith('p:'+host+':'))).sort((a,b)=>b.b-a.b)
 const seen=k=>noteLog.get(k)
 const now=cur.map(({p,i,k})=>{const h=data.hosts[i],off=closed.has(k),first=began(h,p)??seen(k)?.a
  return `<div class="bl${off?' off':''}"><span class="sign">${I('alert',17)}</span><div class="what"><b>${p.title}</b><small>${hostName(h)} · ${p.detail}</small>
  <small class="when">${N(first)?T('Since ','出现于 ')+stamp(first,true):''}${off?(N(first)?' · ':'')+T('Closed on the page','已从页面关闭'):''}</small></div>
  <div class="acts">${off?button('unshut1 '+k,T('Show it on the page again','重新显示在页面上'),T('Show again','重新显示'),'link'):''}${button('manage'+i,T('Manage this host','管理这台主机'),T('Manage','管理')+I('next',15),'link')}</div></div>`}).join('')
 const old=past.map(x=>{const i=+x.k.split(':')[1],h=data.hosts[i]
  return `<div class="bl past"><span class="sign">${I('clock',17)}</span><div class="what"><b>${e(x.t)}</b><small>${x.n?e(x.n):h?hostName(h):T('A host no longer in view','已不在视图中的主机')}</small>
  <small class="when">${T('Seen ','出现 ')+stamp(x.a,true)+(x.b>x.a?' – '+stamp(x.b,true):'')} · ${T('Cleared','已恢复')}</small></div><div class="acts"></div></div>`}).join('')
 const fresh=newNodes(),pay=payNote(true),paid=pay&&payShut(pay),any=paid||[...closed].some(k=>k.startsWith('p:')&&here.has(k)||k.startsWith('f:')&&fresh.some(x=>'f:'+x.h===k))
 // A machine of the Lium account that is on no dashboard yet: a notice like any other, with Add and Not now beside it.
 const found=fresh.map(x=>{const k='f:'+x.h,off=closed.has(k)
  return `<div class="bl found${off?' off':''}"><span class="sign">${I('plus',17)}</span><div class="what"><b>${T('New machine in your Lium account','Lium 账户里有新机器')}</b><small>${e(nodeName(x))} · ${nodeLine(x)}</small>
  <small class="when">${N(x.created)?T('On Lium since ','加入 Lium 于 ')+stamp(x.created,true):''}${off?(N(x.created)?' · ':'')+T('Closed on the page','已从页面关闭'):''}</small></div>
  <div class="acts">${off?button('unshut1 '+k,T('Show it on the page again','重新显示在页面上'),T('Show again','重新显示'),'link'):''}${button('addn '+x.h,T('Add this machine to the dashboard','把这台机器加入看板'),T('Add to dashboard','加入看板'),'link')}</div></div>`}).join('')
 const book=!pay?'':`<div class="bl${paid?' off':''}"><span class="sign">${I('info',17)}</span><div class="what"><b>${pay.title}</b><small>${pay.tip?pay.body.replace(pay.tip,''):pay.body}</small>
  ${paid?`<small class="when">${T('Closed on the page','已从页面关闭')}</small>`:''}</div>
  <div class="acts">${paid?button('unshut1 n:pay',T('Show it on the page again','重新显示在页面上'),T('Show again','重新显示'),'link'):''}</div></div>`
 return `<div class="spread bellhead"><h3>${T('Now','当前')} <small>${cur.length+fresh.length+(pay?1:0)}</small></h3>${any?button('unshut',T('Show every closed notice on the page again','把关闭的提示都重新显示在页面上'),T('Show all again','全部重新显示'),'link'):''}</div>
 ${found}${now}${book}${found||now||book?'':`<p class="bnone">${T('Nothing needs attention now.','现在没有需要处理的事项。')}</p>`}
 <div class="spread bellhead"><h3>${T('Cleared · last 30 days','已恢复 · 最近 30 天')} <small>${past.length}</small></h3></div>
 ${old||`<p class="bnone">${privateView?T('No cleared notices kept in this browser yet.','这个浏览器还没有记录到已恢复的提示。'):T('No cleared notices in this visit.','这次访问还没有已恢复的提示。')}</p>`}`
}
// Closes a notice. It folds away and fades, and what follows moves up with it, so nothing jumps when it is gone.
// The page's own state changes at once: a refresh in the middle finds the notice closed.
const token=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim()
// A duration token in ms. A minifier writes 300ms as .3s, so the unit is read, not assumed.
const ms=n=>{const v=token(n),x=parseFloat(v);return /ms$/.test(v)?x:/s$/.test(v)?x*1000:NaN}
const noteAt=k=>[...document.querySelectorAll('[data-note]')].find(el=>el.dataset.note===k)
function dismiss(k){
 if(!noteKey.test(k)||leaving.has(k))return
 closed.add(k)
 if(k==='n:partial')for(const h of partialHosts())for(const x of flagged(h))closed.add(listedKey(data.hosts.indexOf(h),x))
 if(k==='n:pay')for(const m of payNote(screen!=='overview')?.marks||[])closed.add(m)
 keep()
 if(still()||!noteAt(k))return render()
 leaving.add(k)
 render()
 const el=noteAt(k),done=()=>{
  if(!leaving.delete(k))return
  // The focus moves to the next notice's close control, or to the line that brings the closed ones back, else (the last
  // notice) to the page's heading.
  const all=[...document.querySelectorAll('[data-act^="shut "]')],at=all.findIndex(b=>el?.contains(b)),had=el?.contains(document.activeElement)
  const next=all[at+1]||all[at-1]
  const parent=el?.parentNode
  el?.remove()
  parent?.normalize()
  render()
  if(had){const to=next?.isConnected?next:$('[data-act="unshut"]');if(to)to.focus({preventScroll:true});else toHeading()}
 }
 if(!el)return done()
 const s=getComputedStyle(el),zero='0px'
 el.animate([{height:el.offsetHeight+'px',paddingTop:s.paddingTop,paddingBottom:s.paddingBottom,marginTop:s.marginTop,marginBottom:s.marginBottom,borderTopWidth:s.borderTopWidth,borderBottomWidth:s.borderBottomWidth,opacity:1},
  {height:zero,paddingTop:zero,paddingBottom:zero,marginTop:zero,marginBottom:zero,borderTopWidth:zero,borderBottomWidth:zero,opacity:0}],
  {duration:ms('--t-slow')||300,easing:token('--ease-out')||'ease-out',fill:'forwards'}).finished.then(done,done)
}
// P11: the problem list comes and goes with the readings. A refresh that brings the first problem folds the list open where it
// is hidden, and what is under it glides down as it opens; one that takes the last problem away folds it shut, as a closed
// notice folds, and what is under it glides up. Nothing is drawn as an empty box: the list that goes keeps its lines until it
// is gone, and the one that comes has its lines from its first frame (clipped while it opens).
// folding: the lists still folding shut, each with the step that ends it. A redraw ends them first (settleFolds()), so it finds
// the page as it will stay. opening: the lists still folding open, each with the step that ends it. A redraw leaves those
// opening, unless it moves the page by fly() (a choice): see takeFolds().
const folding=new Map(),opening=new Map()
const listed=el=>el?.nodeType===1&&el.classList.contains('attention')
const folded=el=>el?.nodeType===1&&el.classList.contains('noattention')
const FLAT={height:'0px',paddingTop:'0px',paddingBottom:'0px',marginTop:'0px',marginBottom:'0px',opacity:0}
const foldBox=(el,s)=>({height:el.offsetHeight+'px',paddingTop:s.paddingTop,paddingBottom:s.paddingBottom,marginTop:s.marginTop,marginBottom:s.marginBottom,opacity:1})
const foldTime=()=>({duration:ms('--t-slow')||300,easing:token('--ease-out')||'ease-out'})
// The border lines go (or come) in the first half of the fold, on an animation of their own. A border under a pixel is drawn a
// whole pixel wide, so taken with the height to its very end the box would stop 2 px short and then drop them in one step.
const LINES=s=>({borderTopWidth:s.borderTopWidth,borderBottomWidth:s.borderBottomWidth})
const NOLINES={borderTopWidth:'0px',borderBottomWidth:'0px'}
const lineTime=()=>({duration:(ms('--t-slow')||300)/2,easing:'ease-in'})
// old: the list on the page, shown. next: the list as the readings have it now, hidden. old folds shut, then next takes its place.
function foldShut(old,next){
 old.classList.add('out')
 old.inert=true
 const s=getComputedStyle(old),a=old.animate([foldBox(old,s),FLAT],{...foldTime(),fill:'forwards'}),b=old.animate([LINES(s),NOLINES],{...lineTime(),fill:'forwards'})
 const end=()=>{if(!folding.delete(old))return;if(old.isConnected)old.replaceWith(next);a.cancel();b.cancel()}
 old.foldTo=next
 folding.set(old,end)
 a.finished.then(end,end)
}
// el: the list just shown where a hidden one was. It opens from nothing to its own height.
function foldOpen(el){
 el.classList.add('opening')
 const s=getComputedStyle(el),a=el.animate([FLAT,foldBox(el,s)],foldTime()),b=el.animate([NOLINES,LINES(s)],{...lineTime(),easing:'ease-out'})
 const off=()=>{if(!opening.delete(el))return;el.classList.remove('opening');if(!el.classList.length)el.removeAttribute('class')}
 opening.set(el,()=>{off();a.cancel();b.cancel()})
 a.finished.then(off,off)
}
const settleFolds=()=>{for(const end of [...folding.values()])end()}
// A choice made while a list folds (the merge of P11 with the chart's motion): the choice's motion takes everything from where
// it is seen (fly()), so a list half folded is read as it is seen before its fold ends (draw() reads the page then: seen). Then
// the folds end, and fly() goes on with each list in step with the rest: one folding shut is a part that went, covered by the
// foot of the part above it; one folding open is uncovered by its own foot. Its fade goes on from where it was (carried()).
// Nothing is laid out by a fold while fly() moves the page, and nothing jumps when the fold hands over.
function takeFolds(){
 const going=[...folding.keys()].map(el=>({el,next:el.foldTo,o:+getComputedStyle(el).opacity}))
 const coming=[...opening.keys()].map(el=>({el,o:+getComputedStyle(el).opacity}))
 return {seen:boxes(),going,coming}
}
// After fly() started: the lists it took over go on fading, out or in, on its clock.
function carried(mid){
 for(const g of mid.going)if(g.el.isConnected&&g.el.fxGhost&&g.o>0)g.el.animate({opacity:[g.o,0]},FX)
 for(const g of mid.coming)if(g.el.isConnected&&g.o<1)g.el.animate({opacity:[g.o,1]},FX)
}
// What a screen reader is told when the problems come or go: with nothing wrong there is no notice to read (P11). It is said
// once, when it changes, and the line is emptied a little later (nothing is said when it empties).
// raised: how many problems the last answer had over every host, so choosing a host or a page says nothing.
const herald=($('header')||document.body).appendChild(Object.assign(document.createElement('p'),{id:'herald',className:'sr'}))
herald.setAttribute('role','status')
let raised=null,hush=0
function heraldTell(){
 const n=data.hosts.reduce((s,h)=>s+problems(h).length,0)
 if(raised!==null&&!n!==!raised){
  herald.textContent=n?T(n===1?'1 problem needs attention':n+' problems need attention','有 '+n+' 项需要处理'):T('All good: nothing needs attention','一切正常，没有需要处理的问题')
  clearTimeout(hush)
  hush=setTimeout(()=>{herald.textContent=''},8000)
 }
 raised=n
}
// Brings back the problem lines closed on this view.
function reveal(){
 for(const k of [...closed])if(k.startsWith('p:')&&(host<0||k.startsWith('p:'+host+':'))||k.startsWith('f:')||k==='n:pay')letGo(k)
 keep()
 render()
 $('.attention [data-act^="shut "]')?.focus({preventScroll:true})
}
// Repair orders as a table. named: say which host each one was for; that is the Repair log sheet, whose table is a plain one
// (a sheet has no sorting or filtering: a column's own sheet would take its place).
function orderTable(list,named=false){
 const cols=[T('Time','时间'),T('Action','操作'),T('Result','结果')],rows=list.map(o=>{
  const [text,tone]=orderState(o)
  return [stamp(o.created,true),e(actName(o.action,o.host))+(named?`<small class="under">${hostName(data.hosts[o.host])}</small>`:''),
   badge(text,tone)+(o.done&&!underway(o)?`<small class="under">${stamp(o.done,true)}</small>`:'')]})
 return named?plainTable(cols,rows,['','lt','lt']):table(cols,rows,['','lt','lt'],'orders')
}
// What the Repair log sheet lists: the last 24 hours' orders for the hosts in view. Drawn again by each refresh while it is open.
function repairLog(){
 const mine=canFix()?data.orders.filter(o=>data.hosts[o.host]&&(host===-1||o.host===host)):[]
 return mine.length?orderTable(mine,true):`<p>${T('No repairs were ordered in the last 24 hours.','最近 24 小时没有下发过修复操作。')}</p>`
}
// Commands for a host that stopped reporting. They are the same for every host and name no machine.
// The invited testers' machines report with a service of another name.
const cmds=(h,u=h&&unsaid(h)?'stelux-agent':'stelux-fleet')=>[[T('Is the reporting timer running?','上报定时任务还在运行吗？'),'systemctl status '+u+'.timer'],
 [T('What did the last reports say?','最近几次上报的日志'),'journalctl -u '+u+'.service -n 20'],
 [T('Start reporting again','重新启动上报'),'sudo systemctl restart '+u+'.timer'],
 [T('Does the driver still see the GPUs?','驱动还认得到显卡吗？'),'nvidia-smi']]
// What the fleet earns in an hour right now: rented cards at their lease rate, the others at their Pearl idle pay,
// less what the hosts cost in electricity now. Without a power reading the hour is before electricity, and says so.
function hourNow(a,now){
 const cards=a.flatMap(h=>h.cards.map(c=>({h,c})))
 const out=cards.filter(x=>x.c.mode==='rented'),mine=cards.filter(x=>x.c.mode==='pearl'&&ownJob(x.h)),free=cards.filter(x=>x.c.mode!=='rented'&&!mine.includes(x))
 let asked=0,open=0,avg=0
 const rent=SHARE*sum(out,({h,c})=>{if(N(c.lease?.rate))return c.lease.rate;asked++;return N(h.price)?h.price:0})
 const pay=sum(free,({h,c})=>{const v=idleRate(h,c);if(v){if(v.approx)avg++;return v.pay}open++;return 0})
 // The owner's own pool pays its cards (its estimate, with no Lium fee); a host without a fresh pool reading adds nothing.
 let waiting=0
 const own=sum(mine,({h})=>{const v=poolRate(h);if(N(v))return v;waiting++;return 0})
 const cost=now?.hourly,hourly=afterFee(rent+pay)+own-(N(cost)?cost:0)
 const parts=[out.length?T('rent ','租金 ')+price(rent)+(asked?'≈':''):'',free.length?T('idle pay ','空闲补助 ')+(open===free.length?T('settling','待结算'):(avg?'≈ ':'')+price(pay)):'',mine.length?T('own pool ','自有矿池 ')+(waiting===mine.length?T('waiting','等待数据'):'≈ '+price(own)):'',rent+pay>0?FEE===.05&&feeKnown?T('5% fee ','5% 手续费 ')+price((rent+pay)*FEE):T('Lium fee '+feeTag(),'手续费 '+feeTag())+(feeKnown?' '+price((rent+pay)*FEE):''):'',N(cost)?T('power ','电费 ')+price(cost):T('before power','未扣电费')].filter(Boolean)
 return {hourly,parts,rented:out.length}
}
// Everything about one host on one page: state, problems, cards, earnings, pricing, maintenance and the repair log.
function manage(h){
 const i=data.hosts.indexOf(h),list=problems(h),gone=silent(h),days=series(7),n=net(days),top=N(n.left)
 const L=days.flatMap(d=>d.lines),gross=L.length?tot(L).income/100:null,today=days.at(-1),d=h.last
 const state=`<section class="panel hostline"><div class="spread"><div class="row badges">${liumBadge(h)}${offBadge(h)}${gone?'':paid(h)+automation(h)}</div>
 <small>${modeChip(h)} ${gone?'':gpuCount(h.cards.length)}${privateView?' · <span class="nb">'+T('reported ','上报于 ')+stamp(h.at)+'</span>':''}</small></div>
 ${gone?'':`<div class="kvs">${kv('',price(h.price)+' <small>'+T('/ GPU·h','/ 卡·小时')+'</small>','ask')}${kv('',price(h.floor)+' – '+price(h.ceiling),'range')}
 ${kv(T('Latest pricing decision','最近调价决定'),verdict(d)+(d?.at?' <small>'+stamp(d.at,true)+'</small>':''))}${kv(T('Reason','原因'),reason(d,h))}</div>`}
 <div class="row links">${button('earn',T('Daily ledger and per-GPU earnings of this host','这台主机的每日账单和每卡收益'),labels().earn+I('next',15),'link')}${button('pulse',T('Live GPU readings of this host','这台主机的显卡实时读数'),labels().pulse+I('next',15),'link')}${button('tune',T('Pricing details of this host','这台主机的调价详情'),labels().tune+I('next',15),'link')}</div></section>`
 const cards=`<section class="panel cards"><div class="spread"><h2>${T('GPUs','显卡')} <small>${h.cards.length}</small></h2></div>
 ${deviceHead()}${h.cards.map(c=>cardLine(c,h)).join('')||`<p>${T('No telemetry','暂时没有显卡数据')}</p>`}</section>`
 const earn=`<section class="panel hostearn"><div class="spread"><h2>${labels().earn}</h2>${button('earn',T('Daily ledger and per-GPU earnings of this host','这台主机的每日账单和每卡收益'),T('View ledger','查看明细')+I('next',15),'link')}</div>
 ${income(n,gross,days,' stack')}
 <div class="net"><span>${T('Today so far','今天到目前')} <b>${today.approx?'≈ ':''}${usd(today.value)}</b></span>${top?`<span>${T('Net per day','日均净收益')} <b>${days.some(d=>d.approx)?'≈ ':''}${usd(n.daily)}</b></span>`:`<span>${n.name}${hint(n.name,n.basis)}${rateButton()} <b>—</b></span>`}
 ${today.lines.length&&today.open&&today.approx?`<span class="orange">${T('Today is partly estimated','今天部分为估算')}</span>`:''}</div></section>`
 const mine=canFix()?data.orders.filter(o=>o.host===i):[],off=canFix()?shut(i):''
 const upkeep=unsaid(h)?'':`<section class="panel full upkeep"><div class="spread"><h2>${T('Maintenance','维护')}</h2><small>${canFix()&&!off?T('Each action asks you to confirm · Rentals and prices are not touched','每个操作都会先请你确认 · 不影响在租订单和价格'):''}</small></div>
 ${gone?'':swapNote(h)}
 ${!canFix()?`<p>${T('Repairs cannot be ordered from this view. The problems above say what to check, and the commands below can be run on the host itself.','这个视图不能下发修复操作。上面的问题说明了该检查什么，下面的命令可以直接在主机上执行。')}</p>`:
  off?`<p class="orange">${off}</p>`:Object.entries(repairs()).map(([a,[name,what]])=>{
   const o=lastOrder(i,a)
   return `<div class="job"><div><b>${name}</b>${list.some(p=>p.fix===a)?' '+badge(T('Suggested','建议'),'orange'):''}<small>${what}</small></div>
   <div class="last">${o?`<small>${T('Last run ','上次运行 ')}${stamp(o.done||o.created,true)}</small>${badge(orderState(o)[0],orderState(o)[1])}`:`<small>${T('Not run in the last 24 hours','24 小时内没有运行过')}</small>`}</div>
   <div class="fix">${fixButton(i,a,true)}</div></div>`}).join('')}${gone?'':liumPart(h)}</section>`
 const records=canFix()?`<section class="panel full records"><div class="spread"><h2>${T('Repair log','操作记录')} <small>${T('24 H','24 小时')}</small></h2></div>
 ${mine.length?orderTable(mine):`<div class="empty slim">${T('No repairs were ordered for this host in the last 24 hours','最近 24 小时没有对这台主机下发过修复操作')}</div>`}</section>`:''
 const rescue=`<section class="panel full rescue"><details${gone?' open':''}><summary>${T('If this host stops reporting','这台主机不上报时怎么办')}</summary>
 <p>${T('A repair order travels with the host\'s own report, so a host that is silent cannot be repaired from here. Run these on the host itself, in its terminal or over SSH. This page only lists them.','修复指令是跟着主机自己的上报一起领取的，所以主机不上报时，这里修不了。请在主机上执行下面的命令（本机终端或 SSH 登录后）。这个页面只是把命令列出来。')}</p>
 <ol class="cmds">${cmds(h).map(([what,line],k)=>`<li><span>${what}</span><code>${e(line)}</code>${button('copy'+k,T('Copy this command','复制这条命令'),I('copy',15)+T('Copy','复制'),'link')}</li>`).join('')}</ol></details></section>`
 // A host that sent nothing has no cards or earnings to show: its page leads with what to do on the host itself.
 return `${state}${attention(list,true)}${gone?'':updatePart(h)}${mendList(h)}${gone?rescue:`<div class="duo">${cards}${earn}</div>${proCard(h)}${idleClocks(h)}${miningCard(h)}`}${hostEnergy(h)}${rentals(h)}${upkeep}${records}${gone?'':rescue}`
}
// A part of a host by name: one of its cards, its CPU, the rest of it, the power supply's loss.
const partName=(h,id)=>{const c=h.cards.find(c=>c.id===id);return id==='cpu'?'CPU':c?cardName(c):'GPU #'+e(id)}
// The host page's electricity over today, 7 or 30 days on the viewer's clock: each part's energy, cost and average draw, and the cost by price period.
// A part's cost is its share of the host's cost, priced hour by hour, in proportion to its energy at the wall.
function hostEnergy(h){
 const i=data.hosts.indexOf(h),p=data.power
 if(!p)return ''
 // The viewer's days (P9): each UTC day the service metered, its share in them (meteredIn), every figure of it scaled alike.
 const s=p.settings,wins=localDays(reach,reachRange,reachHrs),scale=(d,f)=>({...d,parts:d.parts.map(x=>({...x,wh:x.wh*f,est:x.est*f,seconds:x.seconds*f})),rest_wh:d.rest_wh*f,loss_wh:d.loss_wh*f,cost:d.cost*f,
  by_band:(d.by_band||[]).map(b=>({...b,wh:b.wh*f,cost:b.cost*f}))})
 const ds=meteredIn(i,wins[0].from,wins.at(-1).to).map(x=>scale(x.d,x.f))
 const head=`<div class="spread"><h2>${T('Electricity','耗电与电费')}${tipFor('wall')}</h2><div class="row">${pmButton('reach')}</div></div>`
 if(!ds.length)return `<section class="panel full energy">${head}<div class="empty slim">${T('No metered energy in this period yet','这段时间还没有实测电量')}</div></section>`
 const parts=new Map()
 for(const d of ds)for(const x of d.parts){const m=parts.get(x.part)||{wh:0,est:0,seconds:0};m.wh+=x.wh;m.est+=x.est;m.seconds+=x.seconds;parts.set(x.part,m)}
 const slot=id=>id==='cpu'?98:(x=>x<0?97:x)(h.cards.findIndex(c=>c.id===id))
 const ids=[...parts.keys()].sort((a,b)=>slot(a)-slot(b)||(a<b?-1:1))
 const wall=sum(ds,wallWh),cost=sum(ds,d=>d.cost),hours=sum(ds,d=>Math.max(0,...d.parts.map(x=>x.seconds)))/3600
 const rest=sum(ds,d=>d.rest_wh),loss=sum(ds,d=>d.loss_wh),gpu=sum(ids,id=>parts.get(id).wh),est=gpu>0?sum(ids,id=>parts.get(id).est)/gpu:0
 // The parts' energy, cost and share are each rounded together (hundredths of a kWh, cents, whole percents as every share on the
 // page), so the parts add up to the total line (100%) to its last digit. A cost in proportion to energy at the wall, as the
 // service shares it.
 const whs=[...ids.map(id=>parts.get(id).wh),rest,loss],hundredths=Math.round(wall/10),cent=Math.round(cost*100)
 const kwhOf=apportion(whs,hundredths),centOf=apportion(whs,cent),pctOf=apportion(whs,100)
 const line=(k,name,wh,secs,mark='')=>[name,mark+num(kwhOf[k]/100,2,' kWh'),usd(centOf[k]/100),num(secs>0?wh/(secs/3600):null,0,' W'),num(pctOf[k],0,'%')]
 const rows=[...ids.map((id,k)=>{const m=parts.get(id);return line(k,partName(h,id),m.wh,m.seconds,m.est>m.wh*.05?'≈ ':'')}),
  line(ids.length,notes().rest[0]+tipFor('rest'),rest,hours*3600),line(ids.length+1,notes().loss[0]+tipFor('loss'),loss,hours*3600),
  Object.assign([`<b>${T('At the wall','整机合计')}</b>`,num(hundredths/100,2,' kWh'),usd(cent/100),num(hours?wall/hours:null,0,' W'),'100%'],{cls:'sumrow total'})]
 const bands=new Map()
 for(const d of ds)for(const b of d.by_band){const k=b.band??-1,m=bands.get(k)||{band:b.band,rate:b.rate,wh:0,cost:0};m.wh+=b.wh;m.cost+=b.cost;bands.set(k,m)}
 const cols=[T('Part','部分'),T('Energy','耗电'),T('Electricity','电费'),T('Average','平均功耗'),T('Share','占比')],cls=['','','','','opt']
 moreFirst(cols,rows,cls)
 const periods=[...bands.values()].sort((a,b)=>b.rate-a.rate).map(b=>[periodName(s,b.band)+`<small class="under">${bandHours(b.band===null?null:s.rates.bands[b.band])}</small>`,perKwh(b.rate)+'/kWh',num(b.wh/1000,2,' kWh'),usd(b.cost)])
 const now=h.power_now,f=tariff(s)(data.time)
 // Hours of the period that have no reading: the table shows the metered hours only; the income panel fills the rest in at the
 // host's average, so say both, and the whole figure.
 const past=Math.max(0,Math.min(wins.at(-1).to,data.time)-wins[0].from)/3600,own=lines(wins).filter(l=>l.i===i),whole=own.length?tot(own):null
 const short=hours<past-.5&&N(whole?.cost)&&whole.cost/100>cent/100+.005
 const gap=short?`<p class="tiernote">${T(`Metered ${hrs(hours*3600)} of the ${hrs(past*3600)} in this period; the table shows those hours. The income panel fills in the hours without readings at this host's average draw: in all ≈ ${num(whole.wh/1000,1,' kWh')}, ≈ ${usd(whole.cost/100)}.`,`这段时间共 ${hrs(past*3600)}，其中实测 ${hrs(hours*3600)}，下表只算实测的部分。没有读数的时间，收益面板按这台主机的平均功耗补上：合计 ≈ ${num(whole.wh/1000,1,' kWh')}，≈ ${usd(whole.cost/100)}。`)}</p>`:''
 return `<section class="panel full energy">${head}
 <div class="net"><span>${T('Energy','整机耗电')} <b>${num(hundredths/100,2,' kWh')}</b></span><span>${T('Electricity','电费')}${tipFor('power')} <b>${usd(cent/100)}</b></span><span>${T('Average draw','平均功耗')} <b>${num(hours?wall/hours:null,0,' W')}</b></span>
 ${N(now?.wall_w)?`<span>${T('Now','现在')} <b>${num(now.wall_w,0,' W')}</b></span>`:''}<span>${T('Price now','当前电价')}${tipFor(s.bill?'avg':'tou')} <b>${perKwh(f.rate)}/kWh</b> ${periodName(s,f.band)}</span></div>
 ${gap}${table(cols,rows,cls,'energy')}
 ${s.bill?`<h3>${T('Price','电价')}</h3><p class="bill">${billLine(s.bill)}</p>`:`<h3>${T('By price period','按电价时段')}</h3>
 ${table([T('Period','时段'),T('Price','电价'),T('Energy','耗电'),T('Electricity','电费')],periods,[],'periods')}`}
 <p>${T(`GPUs and the CPU from their own counters${est>.02?` (${pct(est)} estimated where a reading was missing)`:''}, the rest of the host at ${num(s.base[i])} W from the settings, the power supply at ${num(s.eff*100,0,'%')} efficiency. ${s.bill?'Every hour at the bill\'s average price':'Each hour at its own price'}. Days on your clock; the service sends energy by UTC day, so each UTC day is placed evenly in the hours it covers.`,`显卡和 CPU 来自它们自己的计数器${est>.02?`（缺读数的 ${pct(est)} 按功耗读数估算）`:''}，主机其他部分按设置的 ${num(s.base[i])} W，电源效率 ${num(s.eff*100,0,'%')}。${s.bill?'每小时都按账单月平均电价计价':'每小时按当时电价计价'}。按本地时间计天；服务按 UTC 日发送电量，每个 UTC 日平均计入它覆盖的时段。`)} ${rateButton()}</p></section>`
}
// Every rental of this host in the last 30 days with its own electricity, from its start to its latest reading.
// A rental whose renter left the card idle used little power, and says so.
// The service sends each host's newest 60 at most, and says when a host had more (power.leases_more, by host tag): only then does
// the list say it stops there (P6). An answer without the flag has nothing left out.
const LEASES=60
function rentals(h){
 const i=data.hosts.indexOf(h)
 if(!data.power)return ''
 // The service's earned is the lease rate × the time: the owner's rent is SHARE of it.
 const list=data.power.leases.filter(l=>l.tag===TAGS[i]).map(l=>({...l,earned:N(l.earned)?l.earned*SHARE:l.earned}))
 const head=`<div class="spread"><h2>${T('Each rental','每单出租')}${tipFor('leasepower')} <small>${T('30 days','30 天')}</small></h2></div>`
 if(!list.length)return `<section class="panel full rentals">${head}<div class="empty slim">${T('No rentals in the last 30 days','最近 30 天没有出租')}</div></section>`
 const length=x=>{const m=Math.round(x/60);return m<60?T(m+' min',m+' 分钟'):T(Math.floor(m/60)+' h '+m%60+' min',Math.floor(m/60)+' 小时 '+m%60+' 分')}
 const kwh=l=>(l.wh+l.share+l.rest_wh+l.loss_wh)/1000
 const rows=list.map(l=>{
  const c=h.cards.find(c=>c.id===l.gpu),secs=Math.max(0,l.last-l.start),avg=secs?l.wh/(secs/3600):null
  const running=!!c&&c.mode==='rented'&&N(c.lease?.start)&&Math.floor(c.lease.start)===l.start
  const idle=N(avg)&&avg<Math.max(40,(c?.cap||0)*.2),left=N(l.earned)?l.earned-l.cost:null,part=N(l.earned)&&l.earned>0?l.cost/l.earned:null
  const name=`<b>${partName(h,l.gpu)}</b>${running?badge(T('Running','出租中'),'violet'):''}${idle?badge(T('Mostly idle','几乎空载'),'gray'):''}<small class="under">${stamp(l.start,true)} · ${length(secs)}${running?T(' so far','，进行中'):''}</small>`
  return Object.assign([name,num(avg,0,' W'),num(kwh(l),2,' kWh'),`<span class="${idle?'green':''}">${usd(l.cost)}</span>${N(part)?`<small class="under">${T(pct(part)+' of rent','占租金 '+pct(part))}</small>`:''}`,usd(l.earned),`<b${N(left)&&left<0?' class="orange"':''}>${usd(left)}</b>`],{cls:idle?'idle':''})
 })
 const all=sum(list,l=>l.cost),earned=sum(list,l=>N(l.earned)?l.earned:0)
 rows.push(Object.assign([`<b>${T('All','合计')}</b><small class="under">${T(list.length+(list.length>1?' rentals':' rental'),list.length+' 单')}</small>`,'',num(sum(list,kwh),2,' kWh'),usd(all),usd(earned),`<b>${usd(earned-all)}</b>`],{cls:'sumrow total'}))
 const cols=[T('Rental','出租'),T('GPU average','显卡平均功耗'),T('Energy','耗电'),T('Electricity','电费'),T('Rent (est.)','租金（估算）'),T('Net','净收益')],cls=['','opt','opt','','opt','']
 moreFirst(cols,rows,cls)
 const capped=data.power.leases_more?.[TAGS[i]]===true
 return `<section class="panel full rentals">${head}
 ${table(cols,rows,cls,'rentals')}
 <p class="hidden-note"${capped?'':' hidden'}>${capped?T(`Showing this host's newest ${LEASES} rentals; older ones are not listed.`,`只列出这台主机最新的 ${LEASES} 单，更早的没有列出。`):''}</p>
 <p>${T('Electricity from the start of each rental to its latest reading, each hour at its own price. Rent is the lease rate × the time × 95% (Lium keeps 5% of rent): a guide; the ledger is the record.','每单从开始到最近一次读数的电费，逐小时按当时电价计价。租金 = 单价 × 时长 × 95%（Lium 收取租金的 5%），仅供参考，以账单为准。')}</p></section>`
}
// Asks before a repair is ordered: what runs, on which host, and what it leaves alone.
function ask(i,action){
 if(isAsk(action)){
  const h=data.hosts[i],to=price(ASK_ORDER.exec(action)[1]/100)
  pending={host:i,action}
  return modal(T('Set the suggested price','设为建议价'),`<p>${T('This runs once on ','将在 ')}<b>${hostName(h)}</b>${T(':',' 上运行一次：')}</p>
  <div class="reason"><strong>${actName(action,i)}</strong>${T(`Now ${price(h.price)}. ${to} is what this host's own pricing review suggests.`,`现在是 ${price(h.price)}。${to} 是这台主机自己的定价评估给出的建议价。`)}</div>
  <p>${T('The host picks the order up with its next report, usually within a minute. It sets the price only if its review still suggests exactly this price, inside your floor and ceiling; it tries it with Lium\'s dry run first and reads the new price back.','主机在下一次上报时领取指令（通常一分钟内）。只有当它的评估仍然给出同一个建议价、并且在你的底价和上限之内时才会改价；先用 Lium 的试运行检查，改完再读回确认。')} ${ownTier(h)==='secure'?T('A Secure host is changed only while nothing is rented.','Secure 主机只在没有出租时改价。'):T('A rental that is running keeps its own rate.','正在进行的租约保持原来的价格。')}</p>
  <p>${T('Auto pricing takes it as a price you set: it keeps it, and waits a day before its next step.','自动调价会把它当作你手动设置的价格：保持不动，等一天后再继续调整。')}</p>
  ${cloud?'':`<p class="orange">${T('This is sample data: confirming runs nothing.','这里是示例数据：确认后不会执行任何操作。')}</p>`}
  <div class="row">${button('run',T('Set the price','设置价格'),T('Set ','设为 ')+to,'inspect primary')}${button('close',T('Cancel','取消'),T('Cancel','取消'),'link')}</div>`)
 }
 const [name,what]=acts()[action],lium=isLium(action),tier=isTier(action),catchUp=tier&&tierBehind(data.hosts[i])&&action==='to'+data.hosts[i].platform.tier
 pending={host:i,action}
 if(tier)return modal(T('Confirm the mode change','确认切换模式'),`<p>${T('This runs once on ','将在 ')}<b>${hostName(data.hosts[i])}</b>${T(':',' 上运行一次：')}</p>
 <div class="reason"><strong>${name}</strong>${catchUp?tierCatchUp():what}</div>
 <p>${catchUp?'':T('The host picks the order up with its next report, usually within a minute. It checks again that no card is rented, asks Lium whether the change is allowed now, changes the tier on Lium with its tier key, and then its pricing settings. Pricing then counts afresh from the change: nothing from before it is used.','主机在下一次上报时领取指令（通常一分钟内）。它会再次确认没有显卡在租，先问 Lium 现在能不能切换，再用切换密钥在 Lium 上切换，然后改调价设置。之后调价从切换时起重新统计，不再用切换前的数据。')}</p>
 ${cloud?'':`<p class="orange">${T('This is sample data: confirming runs nothing.','这里是示例数据：确认后不会执行任何操作。')}</p>`}
 <div class="row">${button('run',T('Confirm and switch','确认切换'),T('Confirm and switch','确认切换'),'inspect primary')}${button('close',T('Cancel','取消'),T('Cancel','取消'),'link')}</div>`)
 modal(lium?T('Confirm the change on Lium','确认 Lium 设置'):T('Confirm repair','确认修复操作'),`<p>${T('This runs once on ','将在 ')}<b>${hostName(data.hosts[i])}</b>${T(':',' 上运行一次：')}</p>
 <div class="reason"><strong>${name}</strong>${what}</div>
 <p>${lium?T('The host picks the order up with its next report, usually within a minute, and sends this one request to Lium itself, with its own Lium API key. Running rentals and prices are not touched.','主机在下一次上报时领取指令（通常一分钟内），用它自己的 Lium API 密钥向 Lium 发出这一个请求。不影响正在运行的租约，也不改价格。'):T('Running rentals and prices are not touched. The host picks the order up with its next report, usually within a minute, and carries it out itself.','不会影响正在运行的租约，也不会改价格。主机在下一次上报时领取指令并自己执行，通常在一分钟内。')}</p>
 ${cloud?'':`<p class="orange">${T('This is sample data: confirming runs nothing.','这里是示例数据：确认后不会执行任何操作。')}</p>`}
 <div class="row">${button('run',T('Confirm and run','确认运行'),T('Confirm and run','确认运行'),'inspect primary')}${button('close',T('Cancel','取消'),T('Cancel','取消'),'link')}</div>`)
}
// ---- Electricity settings ----
// The time-of-use tariff, its zone, and each host's rest and power supply belong to the service: the signed-in page saves them
// there, the demo keeps them for the visit, and a look-only sign-in or the local viewer can only read them.
// looker: this sign-in was refused an order or a change as look-only. draft: the settings being edited. offer: the price this
// browser once kept, offered once as the default price.
let looker=false,draft=null,offer=null,saving=false,mode='tou'
const readOnly=()=>cloud?!can('settings'):privateView
const ZONES=['America/New_York','America/Detroit','America/Chicago','America/Denver','America/Phoenix','America/Los_Angeles','America/Anchorage','Pacific/Honolulu','Europe/London','Europe/Berlin','Asia/Shanghai','Asia/Tokyo','UTC']
const quarters=Array.from({length:96},(_,q)=>pad(q>>2)+':'+pad(q%4*15))
const zoneOk=tz=>{if(typeof tz!=='string'||tz.length>40||!/^[A-Za-z][A-Za-z0-9_+\-\/]*$/.test(tz))return false;try{new Intl.DateTimeFormat('en-US',{timeZone:tz});return true}catch{return false}}
function openTariff(){
 const s=data.power?.settings
 offer=savedRate()
 try{localStorage.removeItem('stelux-rate')}catch{}
 if(!s)return modal(T('Electricity price','电价'),`<div class="tariff"><p>${T('Power cost on this page uses ','本页电费按 ')}<b>${perKwh(rate)}/kWh</b>${T(', the price the service gives. Time-of-use periods, the rest of each host and the power supply can be set here once the service meters electricity.','计算，这是服务给出的电价。服务开始计量电量后，可以在这里设置分时电价、每台主机其他部分的功耗和电源效率。')}</p></div>`)
 draft=structuredClone({tz:s.tz,rates:s.rates,base:s.base,eff:s.eff,...(s.bill&&{bill:s.bill})})
 mode=s.bill?'bill':'tou'
 showTariff()
}
const opts=(list,on)=>list.map(([v,n])=>`<option value="${e(v)}"${v===on?' selected':''}>${e(n)}</option>`).join('')
function band(b,j,off){
 const q=quarters.map(x=>[x,x]),kinds=Object.entries(dayKinds())
 return `<fieldset class="band" data-band="${j}"><legend>${T('Period ','时段 ')+(j+1)}</legend><div class="grid">
 <label>${T('Days','日期')}<select name="days"${off}>${opts(kinds,b.days)}</select></label>
 <label>${T('From','开始')}<select name="from"${off}>${opts(q,b.from)}</select></label>
 <label>${T('To','结束')}<select name="to"${off}>${opts(q,b.to)}</select></label>
 <label>${T('Price','电价')} <small>USD/kWh</small><input name="rate" type="number" inputmode="decimal" min="0" max="10" step="0.0001" value="${N(b.rate)?b.rate:''}"${off}></label></div>
 <div class="months" role="group" aria-label="${T('Months: none ticked means all year','月份：都不选表示全年')}">${Array.from({length:12},(_,m)=>`<label title="${monthName(m+1)}"><input type="checkbox" name="m" value="${m+1}"${b.months?.includes(m+1)?' checked':''}${off}>${m+1}</label>`).join('')}<small>${T('Months (none: all year)','月份（不选 = 全年）')}</small></div>
 ${off?'':button('banddel'+j,T('Remove period ','删除时段 ')+(j+1),I('close',13)+T('Remove','删除'),'link')}</fieldset>`
}
// refused: the form drawn again for a refusal (403) its message line explains, so the look-only line at the top is left out.
let refused=false
function tariffForm(){
 const v=draft,ro=readOnly(),off=ro?' disabled':'',other=!ZONES.includes(v.tz),saved=data.power.settings.saved
 return `<form class="tariff" id="tariff" novalidate>
 ${ro&&!refused?`<p class="orange">${looker?T('This sign-in can view only. The settings are shown as they are.','此登录只能查看，设置不能修改。'):T('This connection cannot change the settings. They are shown as they are.','这个连接不能修改设置，这里只显示当前设置。')}</p>`:''}
 ${!privateView?`<p class="quiet">${T('Sample data: changes apply to this visit only and are not saved.','示例数据：修改只在本次浏览中生效，不会保存。')}</p>`:saved?'':`<p class="quiet">${T('The default settings are in use: nothing has been saved yet.','目前使用的是默认设置，还没有保存过。')}</p>`}
 ${N(offer)&&!ro?`<p class="offer"><span>${T('This browser had a price of ','这个浏览器以前保存过电价 ')}<b>${perKwh(offer)}/kWh</b>${T('.','。')}</span>${button('useold',T('Use it as the default price','把它用作默认电价'),T('Use as default price','用作默认电价'),'link')}</p>`:''}
 <h3>${T('How electricity is priced','电价计算方式')}</h3>
 <div class="choice" role="radiogroup">
 <label><input type="radio" name="t-mode" value="bill"${mode==='bill'?' checked':''}${off}> ${T('Monthly average from the bill','按电费账单月平均')} <small>${T('one price for every hour: the cost does not jump','每小时同一个价，电费不会跳动')}</small></label>
 <label><input type="radio" name="t-mode" value="tou"${mode==='tou'?' checked':''}${off}> ${T('Time-of-use periods','分时电价')} <small>${T('peak and off-peak prices by hour','按时段分高峰、平段')}</small></label></div>
 <div class="billform"${mode==='bill'?'':' hidden'}>
 <label class="field">${T('Energy charges on the bill','账单电费')} <small>USD</small><input id="t-usd" type="number" inputmode="decimal" min="0" max="100000" step="0.01" value="${N(v.bill?.usd)?v.bill.usd:''}"${off}></label>
 <label class="field">${T('kWh on the bill','账单用电量')} <small>kWh</small><input id="t-kwh" type="number" inputmode="decimal" min="1" max="1000000" step="0.01" value="${N(v.bill?.kwh)?v.bill.kwh:''}"${off}></label>
 <div class="grid"><label>${T('Bill from','账单开始')}<input id="t-from" type="date" value="${e(v.bill?.from||'')}"${off}></label><label>${T('Bill to','账单结束')}<input id="t-to" type="date" value="${e(v.bill?.to||'')}"${off}></label></div>
 <p class="line" id="t-avg">${avgText(v.bill)}</p>
 <p class="line">${T('Leave out fixed monthly fees (a plan or service charge): they do not grow with the GPUs\' use.','不要算入每月固定费用（套餐费、服务费等），它们不随显卡用电变化。')}</p></div>
 <div class="tou"${mode==='tou'?'':' hidden'}>
 <h3>${T('Time-of-use periods','分时电价时段')}</h3>
 <p class="line">${notes().tou[1]}</p>
 ${v.rates.bands.map((b,j)=>band(b,j,off)).join('')||`<p class="line">${T('No periods: every hour is at the default price.','没有时段：所有小时都按默认电价。')}</p>`}
 ${ro?'':button('bandadd',T('Add a period','添加时段'),'+ '+T('Add a period','添加时段'),'link',v.rates.bands.length>=8?' disabled':'')}
 <label class="field">${T('Default price','默认电价')} <small>USD/kWh</small><input id="t-default" type="number" inputmode="decimal" min="0" max="10" step="0.0001" value="${N(v.rates.default)?v.rates.default:''}"${off}></label>
 <p class="line">${T('For every hour outside the periods above.','用于上面各时段以外的所有小时。')}</p>
 <label class="field">${T('Time zone of the tariff','电价时区')}<select id="t-zone"${off}>${opts([...ZONES.map(z=>[z,z]),['other',T('Other…','其他…')]],other?'other':v.tz)}</select></label>
 <input id="t-zone-other" type="text" spellcheck="false" autocomplete="off" maxlength="40" aria-label="${T('Time zone name','时区名')}" placeholder="Area/City" value="${other?e(v.tz):''}"${other?'':' hidden'}${off}>
 <p class="line">${T('The periods are read on this zone\'s clock, as the utility bills them.','时段按这个时区的钟点计算，与电力公司计费一致。')}</p></div>
 <h3>${T('Each host','每台主机')}</h3>
 ${hostSlots().map(i=>`<label class="field">${data.hosts[i]?hostName(data.hosts[i]):T('Host ','主机 ')+(i+1)} · ${notes().rest[0]} <small>W</small><input id="t-base${i}" type="number" inputmode="decimal" min="0" max="1000" step="1" value="${N(v.base[i])?v.base[i]:''}"${off}></label>`).join('')}
 <p class="line">${T('Board, memory, fans and drives: everything but the GPUs and the CPU, which are metered. Read it once at the wall with the GPUs idle, then take away their readings.','主板、内存、风扇、硬盘等显卡和 CPU 以外的部分（显卡和 CPU 有实测）。可以在显卡空闲时用插座电表读一次整机功耗，再减去显卡和 CPU 的读数。')}</p>
 <label class="field">${T('Power supply efficiency','电源效率')} <small>%</small><input id="t-eff" type="number" inputmode="decimal" min="50" max="100" step="0.5" value="${N(v.eff)?+(v.eff*100).toFixed(1):''}"${off}></label>
 <p class="line">${T('The share of the wall\'s power that reaches the host; the rest is lost as heat: host power × (1/efficiency − 1). 80 PLUS Gold is about 90%.','从插座取的电有多少送到主机，其余变成热量损失：主机用电 × (1/效率 − 1)。80 PLUS 金牌电源约 90%。')}</p>
 <p class="orange" id="t-error" role="alert" hidden></p>
 <div class="row">${ro?button('close',T('Close','关闭'),T('Close','关闭'),'inspect'):`<button class="inspect primary"${saving?' disabled':''}>${saving?T('Saving…','正在保存…'):T('Save','保存')}</button>${button('close',T('Cancel','取消'),T('Cancel','取消'),'link')}`}</div></form>`
}
// The average the two bill figures give, said as the form fills in.
const avgText=b=>N(b?.usd)&&N(b?.kwh)&&b.kwh>0?T('Average: ','平均电价：')+`<b>${perKwh(billRate(b))}/kWh</b>`:T('Fill in both figures to see the average.','填好两个数字后显示平均电价。')
// Draws the sheet, or redraws it in place where it is open: a period added or removed keeps the scroll.
function showTariff(){
 const el=$('#modal'),form=el.open&&el.querySelector('#tariff')
 if(!form)return modal(T('Electricity price settings','电价设置'),tariffForm(),true)
 const y=el.scrollTop
 form.outerHTML=tariffForm()
 el.scrollTop=y
}
// The settings as the form holds them, in the shape the service takes: tz, rates, base and eff, and bill when the
// monthly average is chosen. The time-of-use periods are kept either way, so switching back loses nothing.
// keep: the bill's figures too, whichever is chosen, for a form drawn again (a period added or removed): they are dropped only
// when the settings are sent.
function readTariff(keep=false){
 const f=$('#tariff'),val=id=>f.querySelector('#'+id)?.value??'',n=x=>String(x).trim()===''?NaN:+x
 const bands=[...f.querySelectorAll('.band')].map(el=>{
  const q=k=>el.querySelector(`[name="${k}"]`).value,months=[...el.querySelectorAll('[name="m"]:checked')].map(c=>+c.value)
  return {days:q('days'),from:q('from'),to:q('to'),...(months.length&&months.length<12?{months}:{}),rate:n(q('rate'))}
 })
 return {tz:val('t-zone')==='other'?val('t-zone-other').trim():val('t-zone'),rates:{default:n(val('t-default')),bands},base:hostSlots().map(i=>n(val('t-base'+i))),eff:Math.round(n(val('t-eff'))*10)/1000,
  ...((keep||f.querySelector('[name="t-mode"]:checked')?.value==='bill')&&{bill:{usd:n(val('t-usd')),kwh:n(val('t-kwh')),...(val('t-from')&&{from:val('t-from')}),...(val('t-to')&&{to:val('t-to')})}})}
}
// The service's own checks, said in words. '' when the settings pass.
function tariffError(v){
 const amount=(x,lo,hi)=>typeof x==='number'&&Number.isFinite(x)&&x>=lo&&x<=hi
 if(!zoneOk(v.tz))return T('The time zone is not one this browser knows. Use a name like America/New_York.','时区无效，请填写类似 America/New_York 的时区名。')
 if(!amount(v.rates.default,0,10))return T('The default price must be from 0 to 10 USD per kWh.','默认电价需要在 0 到 10 美元/kWh 之间。')
 if(v.rates.bands.length>8)return T('At most 8 periods.','最多 8 个时段。')
 for(const [j,b] of v.rates.bands.entries()){
  const name=T('Period ','时段 ')+(j+1)+T(': ','：')
  if(!dayKinds()[b.days]||!quarters.includes(b.from)||!quarters.includes(b.to))return name+T('check its days and hours.','请检查日期和时间。')
  if(b.from===b.to)return name+T('its start and end must differ.','开始和结束不能相同。')
  if(!amount(b.rate,0,10))return name+T('the price must be from 0 to 10 USD per kWh.','电价需要在 0 到 10 美元/kWh 之间。')
 }
 if(!v.base.every(x=>amount(x,0,1000)))return T('The rest of each host must be from 0 to 1000 W.','每台主机其他部分的功耗需要在 0 到 1000 W 之间。')
 if(!amount(v.eff,.5,1))return T('The power supply efficiency must be from 50% to 100%.','电源效率需要在 50% 到 100% 之间。')
 if(v.bill){
  if(!amount(v.bill.usd,0,100000))return T('The bill\'s energy charges must be from 0 to 100,000 USD.','账单电费需要在 0 到 100,000 美元之间。')
  if(!amount(v.bill.kwh,1,1000000))return T('The bill\'s kWh must be from 1 to 1,000,000.','账单用电量需要在 1 到 1,000,000 kWh 之间。')
  if(!amount(billRate(v.bill),0,10))return T('Charges ÷ kWh must come to 0–10 USD per kWh: check both figures.','电费 ÷ 用电量需要在 0 到 10 美元/kWh 之间，请检查两个数字。')
  const date=x=>x===undefined||/^\d{4}-\d{2}-\d{2}$/.test(x)
  if(!date(v.bill.from)||!date(v.bill.to)||v.bill.from&&v.bill.to&&v.bill.from>v.bill.to)return T('Check the bill\'s dates: the start must not be after the end.','请检查账单日期：开始不能晚于结束。')
 }
 return ''
}
// Saves the settings. The signed-in page sends them to the service, then reads the figures again. The demo keeps them for the visit.
async function saveTariff(v){
 if(readOnly()||saving)return
 if(!privateView){
  demoSettings={...structuredClone(v),saved:false}
  demoPower(data,demoSettings)
  $('#modal').close()
  toast(T('Sample data: the settings apply to this visit only. Nothing was saved.','示例数据：设置只在本次浏览中生效，没有保存。'),'gray')
  return render()
 }
 saving=true
 // The form is drawn again as it is, with the bill's figures, so a refusal leaves everything typed in place.
 draft=$('#tariff')?readTariff(true):v
 showTariff()
 let r=null
 try{r=await fetch('/api/settings',{method:'POST',cache:'no-store',credentials:'same-origin',redirect:'error',headers:{'Content-Type':'application/json','X-Stelux':'1'},body:JSON.stringify(v),signal:within(12000)})}catch{}
 saving=false
 if(signedOut)return
 // The form still open: the one this answer is for. The reader may have closed it meanwhile, or opened another sheet.
 const form=$('#modal').open&&$('#tariff')
 if(r?.status===401){data=null;location.replace(signin());return}
 if(r?.status===204){
  if(form)$('#modal').close()
  toast(T('Electricity settings saved. The figures are being worked out again.','电价设置已保存，正在按新设置重新计算。'))
  cardsAt=0
  refresh(true)
  return
 }
 if(r?.status===403)refusedNow()
 const say=r?.status===403?T('This sign-in can view only. Nothing was changed.','此登录只能查看，设置没有修改。'):r?.status===422?T('The service did not accept these settings. Check them and try again.','服务没有接受这些设置，请检查后再试。'):
  r?.status===429?T('Too many changes. Try again in a minute.','操作太频繁，请一分钟后再试。'):r?.status===503?T('Settings cannot be saved right now. Nothing was changed.','设置暂时无法保存，没有做任何修改。'):T('Could not save. Nothing was changed.','没有保存成功，设置没有修改。')
 // A toast would sit under the open sheet, behind its backdrop. The form says it on its own message line, beside Save, and Save
 // takes the focus back for another try (Close, when this sign-in turned out to be look-only). With the form closed, a toast says it,
 // once no other sheet covers the page.
 if(!form)return toast(say,'orange')
 // One orange line: on a 403 the form turns look-only, and the message line says so (not the form's own line as well).
 refused=r?.status===403
 try{showTariff()}finally{refused=false}
 const line=$('#t-error')
 line.textContent=say
 line.hidden=false
 $('#tariff :is(button.primary,[data-act="close"])')?.focus({preventScroll:true})
 // The line and the buttons under it, in view together.
 line.parentNode.lastElementChild.scrollIntoView({block:'nearest'})
}
// ---- The calendar of a custom range ----
// One month at a time, the reader's first weekday first. The first press picks the start, the second the end (a press before the
// start starts again from there); the two date boxes above do the same from the keyboard. Days outside the 30 kept are not offered.
const keptFrom=()=>nextDate(localDate(data.time),-(KEPT-1))
function firstWeekday(){
 try{const l=new Intl.Locale(lang()),w=l.getWeekInfo?.()||l.weekInfo;if(w&&w.firstDay>=1&&w.firstDay<=7)return w.firstDay%7}catch{}
 return /^(en|ja|ko|zh-TW|pt-BR|hi|th|id|he)/.test(lang())?0:/^ar/.test(lang())?6:1
}
function openRange(kind){
 if(!data)return
 const r=kind==='days'?dayRange:kind==='reach'?reachRange:tlRange,today=localDate(data.time),first=keptFrom()
 const n=kind==='days'?period:kind==='reach'?reach:Math.max(1,Math.round(tlSpan/24))
 const b=r?.b&&r.b<=today?r.b:today,a=r?.a&&r.a<=b?r.a:nextDate(b,-(Math.min(n,KEPT)-1))
 rangeDraft={kind,a:a<first?first:a,b,month:b.slice(0,7),next:'a'}
 modal(T('Custom date range','自定义日期范围'),rangeBody(),false,'range')
}
function rangeBody(){
 const d=rangeDraft,today=localDate(data.time),first=keptFrom()
 const field=(id,name,v)=>`<label class="field">${name}<input id="${id}" type="date" min="${first}" max="${today}" value="${v}" required></label>`
 return `<form class="rangeform" id="rangeform" novalidate>
 <div class="rangefields">${field('r-a',T('Start date','开始日期'),d.a)}${field('r-b',T('End date','结束日期'),d.b)}</div>
 <div class="cal" id="cal">${calendar()}</div>
 <p class="line">${(d=>T(`This page keeps the last 30 days of readings: ${d} to today.`,`页面保存最近 30 天的数据：${d} 至今天。`))(`<bdi class="date">${mmdd(first)}</bdi>`)}</p>
 <p class="orange" id="r-error" role="alert" hidden></p>
 <div class="row"><button class="inspect primary">${T('Apply','应用')}</button>${button('close',T('Cancel','取消'),T('Cancel','取消'),'link')}</div></form>`
}
function calendar(){
 const d=rangeDraft,today=localDate(data.time),first=keptFrom(),[y,m]=d.month.split('-').map(Number)
 const start=d.month+'-01',size=new Date(Date.UTC(y,m,0)).getUTCDate(),fd=firstWeekday(),lead=(new Date(Date.UTC(y,m-1,1)).getUTCDay()-fd+7)%7
 const week=Array.from({length:7},(_,k)=>new Intl.DateTimeFormat(lang(),{weekday:'narrow',timeZone:'UTC'}).format(Date.UTC(2026,0,4+(fd+k)%7)))
 const title=new Intl.DateTimeFormat(lang(),{year:'numeric',month:'long',timeZone:'UTC'}).format(Date.UTC(y,m-1,1))
 const long=new Intl.DateTimeFormat(lang(),{year:'numeric',month:'long',day:'numeric',weekday:'long',timeZone:'UTC'})
 const canPrev=nextDate(start,-1)>=first,canNext=nextDate(start,size)<=today
 const cells=[]
 for(let k=0;k<lead;k++)cells.push('<span aria-hidden="true"></span>')
 for(let j=1;j<=size;j++){
  const date=d.month+'-'+String(j).padStart(2,'0'),off=date<first||date>today,inr=date>=d.a&&date<=d.b
  const cls=[inr?'in':'',date===d.a?'from':'',date===d.b?'to':'',date===today?'now':''].filter(Boolean).join(' ')
  cells.push(`<button type="button" data-act="rday${date}" class="${cls}" aria-label="${e(long.format(Date.parse(date+'T00:00:00Z')))}" aria-pressed="${inr}"${off?' disabled':''}>${j}</button>`)
 }
 return `<div class="calhead">${button('rprev',T('Previous month','上个月'),'‹','calnav',canPrev?'':' disabled')}<b aria-live="polite">${e(title)}</b>${button('rnext',T('Next month','下个月'),'›','calnav',canNext?'':' disabled')}</div>
 <div class="calgrid" role="group" aria-label="${e(title)}">${week.map(w=>`<i aria-hidden="true">${e(w)}</i>`).join('')}${cells.join('')}</div>
 <p class="calsum">${d.a===d.b?mmdd(d.a):mmdd(d.a)+' – '+mmdd(d.b)} · ${dayCount(d)}${T(dayCount(d)>1?' days':' day',' 天')}${d.next==='b'?' · '+T('now pick the end date','请选择结束日期'):''}</p>`
}
// Draws the calendar again where it is, and the boxes when a press changed them; the focus stays on the day (or arrow) pressed.
function calDraw(boxes,focus){
 const cal=$('#cal')
 if(!cal||!rangeDraft)return
 cal.innerHTML=calendar()
 if(boxes){$('#r-a').value=rangeDraft.a;$('#r-b').value=rangeDraft.b}
 const say=$('#r-error');if(say)say.hidden=true
 if(focus)(cal.querySelector(`[data-act="${focus}"]:not([disabled])`)||cal.querySelector('.from')||cal.querySelector('.calgrid button:not([disabled])'))?.focus({preventScroll:true})
}
function rangePick(date){
 const d=rangeDraft
 if(!d||date<keptFrom()||date>localDate(data.time))return
 if(d.next==='a'||date<d.a){d.a=date;d.b=date;d.next='b'}
 else if(dayCount({a:d.a,b:date})>KEPT){d.a=date;d.b=date;d.next='b'}
 else{d.b=date;d.next='a'}
 calDraw(true,'rday'+date)
}
function rangeMonth(step){
 const d=rangeDraft
 if(!d)return
 const [y,m]=d.month.split('-').map(Number),t=new Date(Date.UTC(y,m-1+step,1))
 d.month=t.toISOString().slice(0,7)
 calDraw(false,step>0?'rnext':'rprev')
}
function rangeTyped(){
 const d=rangeDraft,a=$('#r-a')?.value,b=$('#r-b')?.value
 if(!d)return
 if(isDate(a))d.a=a
 if(isDate(b))d.b=b
 d.next='a'
 if(isDate(b)&&b.slice(0,7)!==d.month)d.month=b.slice(0,7)
 calDraw(false)
}
function rangeApply(){
 const d=rangeDraft,a=$('#r-a').value,b=$('#r-b').value,first=keptFrom(),today=localDate(data.time),say=$('#r-error')
 const wrong=!isDate(a)||!isDate(b)?T('Pick a start date and an end date.','请选择开始日期和结束日期。'):a>b?T('The end date is before the start date.','结束日期早于开始日期。'):
  a<first||b>today?T(`Pick days from ${mmdd(first)} to today.`,`请选择 ${mmdd(first)} 至今天之间的日期。`):''
 if(wrong){say.textContent=wrong;say.hidden=false;return}
 const r={a,b}
 if(d.kind==='days'){dayRange=r;period=dayCount(r);dayHrs=0}
 else if(d.kind==='reach'){reachRange=r;reach=dayCount(r);reachHrs=0}
 else tlRange=r
 rangeDraft=null
 $('#modal').close()
 history.replaceState(null,'',address())
 answer(false)
}
// ---- Clocks and fans of a host in one sheet (owner, 2026-12-22: 「点击调频后的弹窗用户就可以直接在弹窗中调整显卡超频参数包括风扇超频」) ----
// Each card's settings for its Pearl clock lock, which is only ever on while the card is idle: a rented card runs at stock
// clocks, whatever is set here. The host reports them (card.clk: the values in use, those its model gives, the clocks the card
// supports, the core offsets its driver accepts, what its lock holds now). A change goes to the host as one order of plain
// numbers (clk.<card>.<memory>.<core cap>.<eco cap>.<offset>.<max temp>, or clk.<card>.reset), which the host's program checks
// with the clock guard's own rules for that card before it writes them. The power limit is Lium's Pearl job's.
// The fans have one setting for the whole host (fan.<lowest speed>.<from this temperature on faster>, or fan.auto: the driver
// drives them), on a host that runs the fan program (h.fanCtl: what it goes by) and for a sign-in that may order (h.fanSet).
const CLK_TEMP=[60,85],CLK_SHIFT=300,CLK_FLOOR=210
const CLK_ORDER=/^clk\.([a-z0-9][a-z0-9_-]{0,31})\.(reset|.+)$/
const FAN_ORDER=/^fan\.(?:auto|(50|55|60|65|70|75|80|85|90|95|100)\.(5[5-9]|6\d|7\d|80))$/
const FAN_MIN=[50,100,80],FAN_FROM=[55,80,70]
const hasClk=c=>thing(c?.clk)&&thing(c.clk.set)&&thing(c.clk.base)&&typeof c.clk.n==='string'
// An order's name, as plain text: a fixed action's own, or the idle clock settings of the card it names, or the fans.
function actName(a,i){
 const p=typeof a==='string'&&ASK_ORDER.exec(a)
 if(p)return T(`Set the ask to ${price(p[1]/100)}`,`挂牌价设为 ${price(p[1]/100)}`)
 const f=typeof a==='string'&&FAN_ORDER.exec(a)
 if(f)return f[1]?T(`Fans: at least ${f[1]}%, faster from ${f[2]}°C`,`风扇：最低 ${f[1]}%，${f[2]}°C 起加速`):T('Fans back to the driver','风扇交还驱动')
 const m=typeof a==='string'&&CLK_ORDER.exec(a)
 if(!m)return acts()[a]?.[0]??T('Another action','其他操作')
 const c=data?.hosts[i]?.cards.find(c=>hasClk(c)&&c.clk.n===m[1]),who=c?'GPU '+c.index+(brand(c)?' · '+brand(c):''):m[1]
 return (m[2]==='reset'?T('Idle clocks back to model defaults','空闲超频参数恢复默认'):T('Idle clock settings','空闲超频参数'))+' · '+who
}
// The orders this sign-in may see, also while its only host is quiet and takes none.
const ordersNow=()=>data&&can('orders')&&Array.isArray(data.orders)?data.orders:[]
const clkOrder=(i,n)=>ordersNow().find(o=>o.host===i&&typeof o.action==='string'&&o.action.startsWith('clk.'+n+'.'))
const fanOrder=i=>ordersNow().find(o=>o.host===i&&FAN_ORDER.test(o.action))
// The core range at a memory clock, as the guard allows it: [lowest, highest] MHz, or null for a clock the card does not list.
// Automatic memory is the lowest memory clock (other than the card's top one) whose core range still reaches 90% of the card's
// highest core clock, as the guard picks it.
function clkMem(x,mem){
 const sup=Array.isArray(x.sup)?x.sup:[]
 if(mem!=='auto')return sup.find(r=>r[0]===mem)||null
 const top=Math.max(...sup.map(r=>r[2])),high=Math.max(...sup.map(r=>r[0]))
 return sup.slice().sort((a,b)=>a[0]-b[0]).find(r=>r[0]!==high&&r[2]>=top*.9)||null
}
const clkRange=(x,mem)=>{const r=clkMem(x,mem);return r?[Math.max(CLK_FLOOR,r[1]),r[2]]:null}
const clkShift=x=>Array.isArray(x.offr)?[Math.max(-CLK_SHIFT,x.offr[0]),Math.min(CLK_SHIFT,x.offr[1])]:[0,0]
const clkMhz=v=>num(v,0,' MHz')
const clkSigned=v=>(v>0?'+':v<0?'−':'')+num(Math.abs(v),0,' MHz')
// The five values in one line.
function clkLine(x,s){
 const mem=s.mem==='auto'?T('auto','自动')+(clkMem(x,'auto')?' ('+clkMhz(clkMem(x,'auto')[0])+')':''):clkMhz(s.mem)
 return [T('Memory ','显存 ')+mem,T('Core ≤ ','核心 ≤ ')+(s.cap==null?T('no cap','不限'):clkMhz(s.cap)),...s.eco!=null?[T('Eco ≤ ','省电 ≤ ')+clkMhz(s.eco)]:[],
  T('Offset ','偏移 ')+clkSigned(s.off),T('Up to ','温度 ≤ ')+num(s.temp,0,' °C')].join(' · ')
}
// Whether the values an order wrote still wait for the card's next lock. The host starts the card's guard anew with them at once
// only when it has no renter; else the guard takes them when it locks the next time, and what the lock holds (memory, core,
// offset) does not show it for a temperature limit or an eco cap. rentAt: whether the host had a renter when it ran an order, and
// whether that was this card, as the last report before it said. A lock on record after the order settles it.
const rentAt=new Map(),renter=c=>c.mode!=='pearl'&&c.mode!=='standby'
function clkWaits(h,c,o){
 if(o?.state!=='done'||!N(o.done)||data.time-o.done>900)return false
 const was=rentAt.get(o.id)
 if(was?.own||(h.events||[]).some(v=>v.event==='lock'&&v.id&&v.id===c.id&&v.at>=o.done-5))return false
 return !!was?.any||h.cards.some(g=>renter(g)&&!(g.lease?.start>o.done))
}
// What the card does with them now.
function clkState(h,c,o){
 if(o&&underway(o))return orderState(o)
 if(c.mode==='rented')return [T('Rented: stock clocks','出租中：出厂设置'),'violet']
 if(!c.locked)return [T('Not locked now','当前未锁频'),'gray']
 const x=c.clk,s=x.set,held=x.held,later=[T('Applies at the next lock','下次锁频时生效'),'orange']
 if(clkWaits(h,c,o))return later
 if(!held)return [T('Locked','已锁频'),'green']
 const mem=s.mem==='auto'?clkMem(x,'auto')?.[0]:s.mem,caps=[s.cap??clkRange(x,mem)?.[1],s.eco]
 return held.memory===mem&&caps.includes(held.core)&&(held.offset??0)===s.off?[T('In use','已生效'),'green']:later
}
function idleClocks(h){
 const i=data.hosts.indexOf(h),list=h.cards.filter(hasClk)
 if(!list.length)return ''
 return `<section class="panel full idleclk"><div class="spread"><h2>${T('Idle overclock settings','空闲超频参数')}</h2><small>${T('Used only while a card is idle on Pearl · A rented card runs at stock clocks','只在显卡空闲跑 Pearl 时使用 · 出租时一律为出厂设置')}</small></div>
 ${list.map(c=>{
  const o=clkOrder(i,c.clk.n),[text,tone]=clkState(h,c,o),k=h.cards.indexOf(c)
  const failed=o&&o.state==='failed'&&data.time-(o.done??o.created)<86400?`<small class="why">${T('The last change was not written: the host\'s check refused a value, or the host could not check it. The settings are as before.','上次修改没有写入：主机检查时有值不通过，或主机没能完成检查。设置保持原样。')}</small>`:''
  return `<div class="job clkrow"><div><b>${cardName(c)}</b>${c.clk.own?badge(T('Custom','自定义'),'gray'):''}<small>${clkLine(c.clk,c.clk.set)}</small>${failed}</div>
  <div class="last">${badge(text,tone)}</div>
  <div class="fix">${button('clk'+i+'.'+k,T('Change the idle clock settings of ','修改空闲超频参数：')+cardName(c),I('wrench',15)+T('Change','修改'),'inspect')}</div></div>`}).join('')}</section>`
}
// What is wrong with a card's five values, by the guard's own rules for it: [which one, the sentence], or null.
function clkWrong(x,v){
 const r=clkRange(x,v.mem),sh=clkShift(x),whole=n=>Number.isInteger(n)
 if(!r)return ['mem',T('The card does not list this memory clock.','这张卡不支持这个显存频率。')]
 if(v.cap!==null&&!(whole(v.cap)&&v.cap>=r[0]&&v.cap<=r[1]))return ['cap',T(`Core clock cap: a whole number from ${r[0]} to ${r[1]} MHz.`,`核心上限：请填 ${r[0]}–${r[1]} MHz 之间的整数。`)]
 if(x.eco&&(v.cap===null||v.eco===null))return [v.cap===null?'cap':'eco',T('This model\'s output check needs both a core clock cap and an eco core cap.','这个型号的产出检查需要同时设置核心上限和省电上限。')]
 if(v.eco!==null&&!(whole(v.eco)&&v.cap!==null&&v.eco>=r[0]&&v.eco<=v.cap))return ['eco',T(`Eco core cap: a whole number from ${r[0]} MHz up to the core clock cap.`,`省电上限：请填 ${r[0]} MHz 到核心上限之间的整数。`)]
 if(!(whole(v.off)&&v.off>=sh[0]&&v.off<=sh[1]))return ['off',T(`Core clock offset: a whole number from ${sh[0]} to ${sh[1]} MHz.`,`核心偏移：请填 ${sh[0]} 到 ${sh[1]} MHz 之间的整数。`)]
 if(!(whole(v.temp)&&v.temp>=CLK_TEMP[0]&&v.temp<=CLK_TEMP[1]))return ['temp',T('Temperature limit: a whole number from 60 to 85 °C.','温度上限：请填 60–85 °C 之间的整数。')]
 return null
}
const clkAction=(n,v)=>v==='reset'?'clk.'+n+'.reset':['clk',n,v.mem==='auto'?'a':v.mem,v.cap??'x',v.eco??'x',v.off,v.temp].join('.')
// The one sheet of a host. ck: which host and card it shows, and what was changed and not saved yet, by card (draft) and for the
// fans (fan): only the values a reader touched, laid over those the host reports, so everything else goes on following the host.
// typed: a value that was typed and is not moved to fit another one. raw: what stands in a box that cannot be read. no: the parts
// of the last save the service did not take, and why. Nothing is sent before Save.
let ck=null
const CLK_KEYS=['mem','cap','eco','off','temp'],CAP_STEP=15,OFF_STEP=5
// The sheet's host. One that stops reporting has no cards in the answer: the sheet then stays with those it showed last.
const ckHost=()=>{const h=data?.hosts[ck.i];return h?.cards.length?ck.host=h:h&&ck.host}
// Its cards as the sheet knows them. One that is missing from a report keeps its place and its last values (gone) and cannot be
// set: another card is never put in its place, so what is typed for one never goes to another.
function ckCards(h){
 for(const k of ck.cards)k.gone=true
 h.cards.forEach((c,n)=>{
  let k=ck.cards.find(k=>k.c.id&&c.id?k.c.id===c.id:N(c.index)?k.c.index===c.index:k.n===n)
  if(!k)ck.cards.push(k={key:ck.cards.length})
  Object.assign(k,{c,n,gone:false})
 })
 return ck.cards.sort((a,b)=>(a.c.index??a.n)-(b.c.index??b.n))
}
const ckCard=h=>{const l=ckCards(h);return l.find(k=>k.key===ck.card)||l[0]}
const between=(n,lo,hi)=>Math.min(hi,Math.max(lo,n))
// The five values an order carries.
function clkSent(action,x){
 const [mem,cap,eco,off,temp]=action.split('.').slice(2),n=s=>s==='x'?null:+s
 return mem==='reset'?{...x.base}:{mem:mem==='a'?'auto':+mem,cap:n(cap),eco:n(eco),off:+off,temp:+temp}
}
// Whether an order has ended well after the readings on the page were taken: they still show what was set before it.
const ckAhead=(h,o)=>o?.state==='done'&&N(o.done)&&!(h.at>o.done)
// Why nothing can be set here, in one line, or ''.
function ckShut(i){
 if(readOnly())return looker?T('This sign-in can view only.','此登录只能查看。'):T('This connection cannot change the settings. They are shown as they are.','这个连接不能修改设置。')
 const h=data.hosts[i]
 if(!canFix())return Array.isArray(data.control)&&unsaid(h)?T('The host is not reporting, so an order would never arrive.','主机没有上报，指令送不到。'):T('Changes cannot be sent from this view.','这个视图不能下发修改。')
 return takes(i)?shut(i):watchOnly(h)?T('Only monitoring is installed on this host, so nothing can be set from here.','这台主机只装了监控，不能从这里修改设置。'):T('This host cannot take settings yet.','这台主机暂时不能接收设置。')
}
// ---- One clock order at a time ----
// A host's program runs one clock order a minute and refuses a second, also for another GPU, while the service hands over all that
// wait at once, and takes the same setting again only five minutes after the last time. So of the GPUs one save changed, the first
// is sent and the others stand in line here, in the page, until the order before has ended; they go out after the sheet was closed
// too. j: {tag, n, id and card (the GPU), action, d (its draft), at (when it was saved)}. What could have gone CLK_LATE seconds ago and
// did not (a page that slept, a host that went quiet) is not sent any more: nothing is set long after the press.
const CLK_GAP=60,CLK_SAME=300,CLK_LATE=300
let ckQueue=[],ckMine=[],ckGoing=false,ckStale=null
const ckLine=()=>T('In line, about 2 min per GPU. Keep this page open.','排队发送，每张卡约 2 分钟，请保持页面打开')
const ckWho=l=>'GPU '+l.map(j=>num(j.id)).join(', ')+' · '+T('Clocks','频率')+T(': ','：')
const ckWaiting=tag=>ckQueue.filter(j=>j.tag===tag&&!j.flight)
// The service's time now, as well as this page can tell (see ckNow).
const ckTime=()=>Math.max(ck?ckNow():0,Date.now()/1000+(data?data.time-fetched/1000:0))
// From when on the host takes this clock order: a minute after its last one has ended, never while one is underway.
function ckFree(tag,action){
 const i=TAGS.indexOf(tag);let t=0
 for(const o of ordersNow())if(o.host===i&&CLK_ORDER.test(o.action)){
  if(underway(o))return Infinity
  t=Math.max(t,(o.done??o.created)+(o.action===action?CLK_SAME:CLK_GAP))
 }
 return t
}
// The orders placed here, put back into an answer that left before they were placed.
function ckKnown(){
 ckMine=ckMine.filter(o=>Date.now()/1000-o.at<1800)
 if(Array.isArray(data?.orders))for(const o of ckMine)if(data.orders.every(x=>x.id<o.id)){o.host=TAGS.indexOf(o.tag);data.orders.unshift(o)}
}
// One card as the sheet shows it: the values the host goes by (an order on its way counts as set, and holds the rows until it
// has ended), what the reader made of them, whether that differs, and what is wrong with it.
function ckClk(i,c){
 const x=c.clk,o=clkOrder(i,x.n),q=ckQueue.find(j=>j.tag===ck.tag&&j.n===x.n),wait=underway(o)||!!q?.flight,ahead=ckAhead(ck.host,o)
 const base=q?.flight?clkSent(q.action,x):wait||ahead?clkSent(o.action,x):x.set,d=wait?null:ck.draft.get(x.n),v=d?.reset?{...x.base}:{...base,...d?.v}
 if(d&&!d.reset){
  // A cap that does not fit the memory clock just chosen, or an eco cap above the core cap, moves to the nearest that does.
  const r=clkRange(x,v.mem),moved=k=>k in d.v
  if(r&&moved('mem')&&!d.typed.cap&&N(v.cap))v.cap=between(v.cap,...r)
  if(v.cap===null)v.eco=null
  else if(r&&!d.typed.eco&&N(v.eco)&&(moved('mem')||moved('cap'))&&v.cap>=r[0])v.eco=between(v.eco,r[0],Math.min(v.cap,r[1]))
 }
 const changed=!!d&&!q&&(d.reset?x.own===true&&!(ahead&&o.action.endsWith('.reset')):CLK_KEYS.some(k=>(v[k]??null)!==(base[k]??null)))
 return {c,x,o,q,wait,ahead,base,v,d,changed,wrong:changed&&!d.reset?clkWrong(x,v):null}
}
// The same for the fans, null on a host without the fan program.
function ckFan(i,h){
 if(!thing(h.fanCtl))return null
 const f=h.fanCtl,o=fanOrder(i),wait=underway(o),m=(wait||ckAhead(h,o))&&FAN_ORDER.exec(o.action),now={on:f.on===true,min:N(f.min)?f.min:FAN_MIN[2],target:N(f.target)?f.target:FAN_FROM[2]}
 const base=!m?now:m[1]?{on:true,min:+m[1],target:+m[2]}:{...now,on:false},d=wait?{}:ck.fan,v={...base,...d}
 const changed=v.on!==base.on||v.on&&(v.min!==base.min||v.target!==base.target)
 const wrong=!changed||!v.on?null:!(v.min%5===0&&v.min>=FAN_MIN[0]&&v.min<=FAN_MIN[1])?['min',T('Lowest fan speed: 50 to 100%, in steps of 5.','最低转速：50–100%，每 5% 一档。')]:
  !(Number.isInteger(v.target)&&v.target>=FAN_FROM[0]&&v.target<=FAN_FROM[1])?['from',T('Speeds up from: a whole number from 55 to 80 °C.','开始加速：请填 55–80 °C 之间的整数。')]:null
 return {o,wait,base,v,changed,wrong,can:h.fanSet===true,gpus:things(f.gpus)}
}
const fanAction=v=>v.on?`fan.${v.min}.${v.target}`:'fan.auto'
// How fast the fans of a card turn at a temperature, by the host's own rule: the lowest speed, from the target on in a straight
// line to 100% ten degrees later, and never under the host's floors, which count whatever is set: by temperature, and at 70% for
// a card that draws 60% of its rated power or more, or whose memory runs hot without saying so (GDDR6X).
const FAN_FLOOR=[[60,50],[70,60],[78,80],[84,100]]
function fanFloor(t){
 if(t<FAN_FLOOR[0][0])return 0
 for(let k=1;k<FAN_FLOOR.length;k++){const [a,p]=FAN_FLOOR[k-1],[b,q]=FAN_FLOOR[k];if(t<=b)return p+(q-p)*(t-a)/(b-a)}
 return 100
}
// Its list of such cards (fan.py, HOT). A draw nobody can read counts as hard work there. The rating it asks the driver for; of a
// model this page has no figure for, only what the host itself reports tells (by: 'floor').
const FAN_HOT=/\bRTX (?:3060 Ti|3070 Ti|3080(?: Ti)?|3090(?: Ti)?|4070(?: Super| Ti| Ti Super)?|4080(?: Super)?|4090(?: D)?)$/i
function fanLow(h,c){
 const name=c.name||h.model||'',w=specOf(name)?.w,g=things(h.fanCtl?.gpus).find(g=>g.i===c.index)
 return c.watts===null||c.watts===0||w&&c.watts>=w*.6||c.watts>80&&FAN_HOT.test(name)||g?.by==='floor'&&g.want>=70&&fanFloor(c.temp)<70?70:0
}
const fanBoost=(t,v)=>v.min+(100-v.min)*between((t-v.target)/10,0,1)
const fanAt=(t,v,low)=>Math.min(100,Math.max(fanBoost(t,v),fanFloor(t),low))
// The curve: that rule for this card over 40 to 90 °C, the card as it is now, and where the values not saved yet would take it.
function fanCurve(h,c,f){
 const v=f.wrong?f.base:f.v,low=fanLow(h,c),x=t=>between((t-40)/50*100,0,100),y=p=>between((100-p)/70*100,0,100),at=n=>+n.toFixed(2)
 const line=Array.from({length:101},(_,k)=>{const t=40+k/2;return at(x(t))+' '+at(y(fanAt(t,v,low)))}).join('L'),base=Math.max(v.min,low),full=v.target+10
 const t=c.temp,seen=N(t)&&N(c.fan),next=N(t)&&f.changed&&!f.wrong?Math.ceil(fanAt(t,v,low)-1e-9):null
 // The words of the higher dot stand above it, those of the lower one below: they never meet, and stay inside at both ends.
 const up=next!==null&&next<c.fan,side=x(t)>82?' end':x(t)<18?' start':''
 const dot=(p,cls,text,over)=>`<i class="ck-dot ${cls}${over?' up':''}${side}" style="left:${at(x(t))}%;top:${at(y(p))}%"><span>${text}</span></i>`
 const nowSay=T(`now ${num(c.fan)}%`,`现在 ${num(c.fan)}%`),nextSay=T(`after saving ≈ ${num(next)}%`,`保存后约 ${num(next)}%`)
 const marks=[40,v.target,...full<=86?[full]:[],...full===90||v.target>=80?[]:[90]]
 return `<div class="ck-plot" role="img" aria-label="${e([cardName(c)+' '+num(t,0,'°C'),seen?nowSay:'',next===null?'':nextSay].filter(Boolean).join(', '))}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="ck-area" d="M${line}L100 100L0 100Z"/><path class="ck-line" d="M${line}"/></svg>
 ${base>=88?'':'<u style="top:0">100%</u>'}<u style="top:${at(y(base))}%">${num(base,0,'%')}</u>
 ${[...marks,...v.target>=80?[90]:[]].filter((m,k,all)=>all.indexOf(m)===k).map(m=>`<s style="left:${at(x(m))}%">${m}°C</s>`).join('')}
 ${seen?dot(c.fan,'now',nowSay,up||c.fan<46):''}${next===null?'':dot(next,'next',nextSay,!up)}</div>`
}
// ---- What became of a save, part by part ----
const ckCount=s=>{s=Math.max(0,Math.floor(s));const m=Math.floor(s/60);return m?T(`${m} min ${s%60} s`,`${m} 分 ${s%60} 秒`):s+T(' s',' 秒')}
// The service's own time now. An answer can be a minute old already (it is kept while nothing changed), so the furthest ahead of
// this browser's clock that any answer or any order of this sheet has shown is the one that counts (ck.ahead, in ckDraw).
const ckNow=()=>Date.now()/1000+ck.ahead
function ckState(o,x,h){
 // Taken with the host's minute report, answered with its next one: one to two minutes are usual.
 if(underway(o))return ckNow()-o.created>150?[T('Slower than usual','比平时慢'),'orange',true]:[o.state==='sent'?T('Host confirming','主机确认中'):T('Waiting for the host','等主机领取'),'violet',true]
 if(o.state==='expired')return [T('Expired: the host did not answer','已过期：主机没有回应'),'orange']
 if(o.state!=='done')return [o.note==='failed'||!o.note?T('Not set: the host\'s check did not pass','没有生效：主机检查没有通过'):orderState(o)[0],'orange']
 // The host answers for the settings; whether the fans turn as set, each GPU says for itself.
 if(!x.c)return x.base.on&&x.gpus.some(g=>g.by==='fault'||g.by==='none')?[T('Saved','已保存'),'green']:[T('In use','已生效'),'green']
 if(x.c.mode==='rented')return [T('Saved, from the next idle time','已保存，下次空闲时生效'),'green']
 if(x.ahead)return [T('Saved','已保存'),'green']
 return clkState(h,x.c,o)[1]==='green'?[T('In use','已生效'),'green']:[T('Saved, from the next lock','已保存，下次锁频时生效'),'green']
}
// The lines over the buttons: each part of the last save. Cards that wait for the same thing share a line, by their numbers.
// count: true, how long it has waited; a time, how long until then.
function ckLines(h,clks,fan){
 const many=ck.cards.length>1,rows=[],put=(id,what,[text,tone,count],from=0)=>{
  const same=id!==null&&rows.find(r=>r.what===what&&r.text===text&&r.ids)
  if(same){same.ids.push(id);same.from=Math.min(same.from,from)}else rows.push({ids:id===null?null:[id],what,text,tone,count,from})}
 const part=(key,id,what,x)=>{
  const no=ck.no.get(key),o=x.o
  if(x.q){
   if(x.q.flight)return
   const t=ckFree(ck.tag,x.q.action)
   return put(id,what,x.q===ckWaiting(ck.tag)[0]&&N(t)&&t>ckTime()?[T('Goes out in','发送倒计时'),'violet',t]:[ckLine(),'violet'])
  }
  // An order that shows up after all answers a save that had no answer.
  if(no&&o&&o.id>no.after)ck.no.delete(key)
  else if(no)return put(id,what,[no.text,'orange'])
  if(!o||o.state==='done'&&x.changed||!underway(o)&&ckNow()-(o.done||o.created)>900)return
  put(id,what,ckState(o,x,h),o.created)
 }
 for(const x of clks)part('clk.'+x.x.n,many?x.c.index:null,T('Clocks','频率'),x)
 if(fan)part('fan',null,T('Fan','风扇'),fan)
 return rows.map(r=>`<p class="ck-said ${r.tone}"><b>${r.ids?'GPU '+r.ids.map(n=>num(n)).join(', ')+' · ':''}${r.what}</b><span>${r.text}</span>${r.count?r.count===true?`<i aria-live="off" data-from="${r.from}">${ckCount(ckNow()-r.from)}</i>`:`<i aria-live="off" data-to="${r.count}">${ckCount(Math.ceil(r.count-ckNow()))}</i>`:''}</p>`).join('')
}
setInterval(()=>{
 if(!data)return
 if(ckQueue.length)ckPump().then(l=>{if(l?.length){ckTold(l);ckDraw();refresh(true)}})
 if(ck)for(const n of document.querySelectorAll('#ck-say [data-from],#ck-say [data-to]')){const t=ckCount(n.dataset.to?Math.ceil(n.dataset.to-ckNow()):ckNow()-n.dataset.from);if(n.textContent!==t)n.textContent=t}
},1000)
// ---- The sheet itself ----
// part: 'fan' opens it at the fans, 'log' at the lock record, 'more' with that record open below. k: the card by its place, for a card without a number.
function openClocks(i,idx=null,part='',k=-1){
 const h=data.hosts[i],c=h?.cards[k]||h?.cards.find(c=>c.index===idx)||h?.cards[0]
 if(!c)return h&&toast(T('No GPU readings','没有显卡数据'),'gray')
 ck={i,host:h,tag:TAGS[i],card:0,cards:[],draft:new Map(ckWaiting(TAGS[i]).map(j=>[j.n,j.d])),fan:{},no:new Map(),ahead:-Infinity,note:'',busy:false,dirty:false,out:false,shape:''}
 ck.card=ckCards(h).find(k=>k.c===c).key
 modal(`${hostName(h)} · ${T('Clocks and fans','调频')}`,`<div class="ck"><div id="ck-pro"></div>
 <div class="ck-tabs" id="ck-tabs" role="tablist" aria-label="GPU" hidden></div>
 <div class="ck-now" id="ck-now"></div><p class="ck-why" id="ck-why" hidden></p><div class="ck-form" id="ck-form"></div>
 <div class="ck-foot" id="ck-foot"><div class="ck-say" id="ck-say" role="status" tabindex="-1"></div><div class="ck-acts" id="ck-acts">${button('ckreset',T('Back to model defaults','恢复默认'),T('Back to model defaults','恢复默认'),'link')}<div><button type="button" class="ck-no" id="ck-no" data-act="ckno"></button><button type="button" class="ck-yes" id="ck-save" data-act="cksave" disabled>${T('Save','保存')}</button></div></div></div>
 <details class="ck-log" id="ck-log"><summary>${T('Lock record','锁频记录')}</summary><p class="dnote">${T('Each GPU has its own lock: a rental lifts only that one, and it comes back once the GPU is idle.','每张卡单独锁频：出租只解锁这一张，空闲后自动恢复。')}</p><div id="ck-rec"></div></details></div>`,true,'clocks')
 const el=$('#modal'),mine=ck
 el.scrollTop=0
 const gone=()=>{
  if(el.open)return
  el.removeEventListener('close',gone)
  if(ck===mine)ck=null
  const l=ckWaiting(mine.tag)
  if(l.length)toast(ckWho(l)+ckLine(),'gray')
 }
 el.addEventListener('close',gone)
 ckDraw()
 // With nothing to set the record is what the sheet is for.
 if(part==='log'||part==='more'||!hasClk(c)&&!thing(h.fanCtl))$('#ck-log').open=true
 const to=part==='fan'?$('#ck-fans'):part==='log'?$('#ck-log'):null
 if(to){
  el.scrollTop+=to.getBoundingClientRect().top-el.getBoundingClientRect().top-80
  ;[...to.querySelectorAll('input[type=range],[role=switch],summary')].find(n=>!n.disabled&&n.getClientRects().length)?.focus({preventScroll:true})
 }
}
const ckRow=(id,name,unit,tip='')=>`<div class="ck-row" id="ck-r-${id}"><label for="ck-${id}"${tip?` title="${e(tip)}"`:''}>${name}</label><span class="ck-sl"><input type="range" id="ck-${id}"></span><span class="ck-box"><input type="text" id="ck-${id}-n" aria-label="${e(name+' ('+unit+')')}" inputmode="${id==='off'?'text':'numeric'}" autocomplete="off" spellcheck="false" maxlength="5"><i aria-hidden="true">${unit}</i></span></div>`
// The rows a card and its host have. Their values are put in by ckPut(), so a refresh never takes a control out of a hand.
function ckForm(own,fan,mems){
 const x=own?.x,eco=x&&(x.eco||x.set.eco!=null||x.base.eco!=null)
 return `${own?`<div class="ck-head"><h3>${T('Clocks','频率')}</h3><small id="ck-when"></small></div>
 <div class="ck-row" id="ck-r-mem"><label for="ck-mem" title="${e(T('Pearl needs little memory speed: a low memory clock saves the most power.','Pearl 对显存速度要求很低：显存频率越低越省电。'))}">${T('Memory clock','显存频率')}</label><span class="ck-pick"><select id="ck-mem">${mems}</select></span></div>
 ${ckRow('cap',T('Core clock cap','核心上限'),'MHz')}
 ${eco?ckRow('eco',T('Eco core cap','省电上限'),'MHz',T('Used while Lium confirms the idle pay as paid; at most the core clock cap.','Lium 确认空闲补助已发放时使用；不能高于核心上限。')):''}
 ${ckRow('off',T('Core clock offset','核心偏移'),'MHz')}
 ${ckRow('temp',T('Temperature limit','温度上限'),'°C',x.heat==='oc'?T('At this temperature an overclock is let go until the card has cooled.','达到这个温度时解除超频，降温后恢复。'):T('At this temperature the lock is let go until the card has cooled.','达到这个温度时解除锁频，降温后恢复。'))}`:''}
 <div class="ck-head" id="ck-fans"><h3>${T('Fan','风扇')}</h3>${fan?`<small id="ck-all"></small><button type="button" role="switch" class="ck-switch" id="ck-on" data-act="ckfan"><span>${T('Automatic boost','自动加速')}</span><i></i></button>`:'<small id="ck-drv"></small>'}</div>
 ${fan?`<div class="ck-row" id="ck-r-drv"><small id="ck-drv"></small></div>
 ${ckRow('min',T('Lowest speed','最低转速'),'%')}
 ${ckRow('from',T('Speeds up from','开始加速'),'°C')}
 <div id="ck-curve"></div><p class="ck-note" id="ck-fnote" hidden></p>`:''}`
}
// One slider and its box, brought up to date: the ends, the place, the words a screen reader says, whether it can be used, and
// whether it was changed or is wrong. A box being typed in is left alone.
function ckPut(id,s){
 const r=$('#ck-'+id),b=$('#ck-'+id+'-n'),row=$('#ck-r-'+id)
 if(!r)return
 for(const k of ['min','max','step'])if(r[k]!==String(s[k]))r[k]=s[k]
 const at=between(s.at,s.min,s.max),share=n=>s.max>s.min?(n-s.min)/(s.max-s.min):0
 if(r.value!==String(at))r.value=at
 r.style.setProperty('--v',share(at).toFixed(4));r.style.setProperty('--z',share(s.zero??s.min).toFixed(4))
 r.setAttribute('aria-valuetext',s.say)
 r.classList.toggle('mid',s.zero!==undefined)
 r.parentNode.classList.toggle('mid',s.zero!==undefined);r.parentNode.style.setProperty('--z',share(s.zero??s.min).toFixed(4))
 if((document.activeElement!==b||ck.let===b.id)&&b.value!==s.text)b.value=s.text
 b.placeholder=s.none||''
 r.disabled=b.disabled=!!s.off
 b.setAttribute('aria-invalid',String(!!s.bad))
 row.classList.toggle('on',!!s.changed);row.classList.toggle('bad',!!s.bad&&document.activeElement!==b)
}
// Everything the sheet shows, from the host's newest readings and what was changed here. Called when it opens, after each press
// and each refresh. Only what differs is touched: the value being edited, the focus and the place in the sheet stay.
function ckDraw(){
 const m=$('#modal'),form=ck&&data&&m?.open&&m.dataset.kind==='clocks'?$('#ck-form'):null
 if(!form)return
 // The host by its own letter: its place in the list can change while the sheet is open.
 if(TAGS[ck.i]!==ck.tag)ck.i=TAGS.indexOf(ck.tag)
 const h=ckHost()
 if(!h)return m.close()
 ckKnown()
 ck.ahead=Math.max(ck.ahead,data.time-fetched/1000,...ckMine.map(m=>(ordersNow().find(o=>o.id===m.id&&o!==m)?.created??-Infinity)-m.at))
 const i=ck.i,cards=ckCards(h),k=ckCard(h),c=k.gone?{...k.c,temp:null,watts:undefined,fan:null,core:null,mem:null,mode:'unknown',locked:null,guard:null}:k.c,why=ckShut(i),many=cards.length>1
 // A save that has ended: taken by the host, its values are the host's own now; refused, they are not saved again.
 for(const [n,d] of ck.draft){const o=d.sent&&ordersNow().find(o=>o.id===d.sent);if(o&&!underway(o)){if(o.state==='done')ck.draft.delete(n);else d.sent=false}}
 {const o=ck.sent&&ordersNow().find(o=>o.id===ck.sent);if(o&&!underway(o)){if(o.state==='done')ck.fan={};ck.sent=false}}
 const parts=cards.map(k=>hasClk(k.c)?ckClk(i,k.c):null),clks=parts.filter((x,n)=>x&&!cards[n].gone),own=parts[cards.indexOf(k)],fan=ckFan(i,h),x=own?.x
 for(const x of clks)if(x.o&&(underway(x.o)||x.ahead))rentAt.set(x.o.id,{own:x.c.mode==='rented',any:h.cards.some(renter)})
 const ask=proFirst(h)
 fill($('#ck-pro'),ask)
 const tabs=$('#ck-tabs')
 tabs.hidden=!many
 if(many)fill(tabs,cards.map((g,n)=>{const on=g===k,open=!!parts[n]?.changed;return `<button type="button" role="tab" data-act="ckgpu${n}" aria-selected="${on}" aria-controls="ck-form" tabindex="${on?0:-1}"${open?` title="${T('Not saved yet','有未保存的修改')}"`:''}>GPU ${num(g.c.index)}<i${open?'':' hidden'}><span class="sr">${T('Not saved yet','有未保存的修改')}</span></i></button>`}).join(''))
 const s=clockState(h,c)
 fill($('#ck-now'),k.gone?badge(T(`GPU ${num(c.index)} sends no readings`,`GPU ${num(c.index)} 没有读数`),'orange'):`${badge(e(s.text),s.tone||'gray')}<b class="${hot(c)?'orange':''}">${num(c.temp,0,'°C')}</b><b>${unit(c.watts,'W')}</b><span>${T('Fan','风扇')} <b>${num(c.fan,0,'%')}</b></span><span>${T('Core','核心')} <b>${unit(c.core,'MHz')}</b></span><span>${T('Memory','显存')} <b>${unit(c.mem,'MHz')}</b></span>`)
 const reason=$('#ck-why'),any=!!(own||fan)
 reason.textContent=why;reason.hidden=!any||!why||!!ask
 // The rows are drawn anew only when the card, or what it can be set to, is another one.
 const sup=(Array.isArray(x?.sup)?x.sup:[]).slice().sort((a,b)=>b[0]-a[0]),top=Math.max(0,...sup.map(r=>r[2])),auto=x&&clkMem(x,'auto')
 const list=sup.slice(1).map(r=>[String(r[0]),clkMhz(r[0])+(r[2]<top*.9?' · '+T('core up to ','核心最高 ')+clkMhz(r[2]):'')])
 // A clock that is set now and stands in no list of the card is still shown as what is set.
 if(own&&own.base.mem!=='auto'&&!list.some(r=>r[0]===String(own.base.mem)))list.unshift([String(own.base.mem),clkMhz(own.base.mem)])
 const mems=own?opts([['auto',T('Automatic','自动')+(auto?' · '+clkMhz(auto[0]):'')],...list],''):'',shape=JSON.stringify([lng,k.key,mems,x&&[x.eco,x.heat,x.set.eco!=null||x.base.eco!=null],!!fan])
 const held=document.activeElement?.id
 if(ck.shape!==shape){ck.shape=shape;const at=m.scrollTop;form.innerHTML=ckForm(own,fan,mems);m.scrollTop=at}
 const put=(id,v)=>{const n=$('#'+id);if(n&&n.innerHTML!==v)n.innerHTML=v}
 if(own){
  const {v,base,d,wrong}=own,off=!!why||k.gone||own.wait||ck.busy||!sup.length,r=clkRange(x,v.mem)||[CLK_FLOOR,Math.max(3000,top)],sh=clkShift(x),fixed=sh[0]===sh[1],none=!x.eco,raw=k=>d?.raw?.[k]
  const last=r[0]+CAP_STEP*(none?Math.floor((r[1]-r[0])/CAP_STEP)+1:Math.ceil((r[1]-r[0])/CAP_STEP)),bad=k=>wrong?.[0]===k,differs=k=>(v[k]??null)!==(base[k]??null)
  put('ck-when',!sup.length?T('This card does not say which clocks it takes','这张卡没有上报可用的频率'):c.mode==='rented'?T('From the next idle time','下次空闲时生效'):T('Used while idle · renters get stock clocks','空闲时使用，出租自动恢复原厂'))
  const pick=$('#ck-mem')
  if(pick.value!==String(v.mem))pick.value=String(v.mem)
  pick.disabled=off;$('#ck-r-mem').classList.toggle('on',differs('mem'))
  const mhz=(k,word)=>v[k]==null?word:clkMhz(v[k])
  ckPut('cap',{min:r[0],max:last,step:CAP_STEP,at:v.cap===null?last:N(v.cap)?v.cap:r[0],text:raw('cap')??(N(v.cap)?String(v.cap):''),say:mhz('cap',T('No cap','不限')),none:none?T('No cap','不限'):'',off,changed:differs('cap'),bad:bad('cap')})
  ckPut('eco',{min:r[0],max:last,step:CAP_STEP,at:v.eco==null?last:N(v.eco)?v.eco:r[0],text:raw('eco')??(N(v.eco)?String(v.eco):''),say:mhz('eco',T('Not used','不使用')),none:none?T('Not used','不使用'):'',off:off||v.cap===null,changed:differs('eco'),bad:bad('eco')})
  ckPut('off',{min:fixed?-CLK_SHIFT:Math.ceil(sh[0]/OFF_STEP)*OFF_STEP,max:fixed?CLK_SHIFT:Math.floor(sh[1]/OFF_STEP)*OFF_STEP,step:OFF_STEP,zero:0,at:N(v.off)?v.off:0,text:raw('off')??(N(v.off)?(v.off>0?'+':v.off<0?'−':'')+Math.abs(v.off):''),say:clkSigned(v.off),off:off||fixed,changed:differs('off'),bad:bad('off')})
  ckPut('temp',{min:CLK_TEMP[0],max:CLK_TEMP[1],step:1,at:N(v.temp)?v.temp:CLK_TEMP[0],text:raw('temp')??(N(v.temp)?String(v.temp):''),say:num(v.temp,0,' °C'),off,changed:differs('temp'),bad:bad('temp')})
 }
 const driver=T('Set by the driver','由驱动自动调节')+(N(c.fan)?' · '+num(c.fan,0,'%'):'')
 put('ck-drv',driver)
 if(fan){
  const {v,base}=fan,off=!!why||!fan.can||fan.wait||ck.busy,sw=$('#ck-on'),raw=k=>ck.fanRaw?.[k],by=v.on&&base.on?fan.gpus.find(g=>g.i===c.index)?.by:''
  sw.setAttribute('aria-checked',String(v.on));sw.disabled=off
  put('ck-all',!why&&!fan.can?T('This host cannot take fan settings yet','这台主机还不能接收风扇设置'):many?T('Shared by every GPU of this host','这台主机的所有显卡共用'):c.mode==='rented'?T('Also while rented','出租时也生效'):'')
  $('#ck-r-drv').hidden=v.on;for(const id of ['ck-r-min','ck-r-from','ck-curve'])$('#'+id).hidden=!v.on
  ckPut('min',{min:FAN_MIN[0],max:FAN_MIN[1],step:5,at:N(v.min)?v.min:FAN_MIN[0],text:raw('min')??(N(v.min)?String(v.min):''),say:num(v.min,0,'%'),off,changed:!base.on||v.min!==base.min,bad:fan.wrong?.[0]==='min'})
  ckPut('from',{min:FAN_FROM[0],max:FAN_FROM[1],step:1,at:N(v.target)?v.target:FAN_FROM[0],text:raw('target')??(N(v.target)?String(v.target):''),say:num(v.target,0,' °C'),off,changed:!base.on||v.target!==base.target,bad:fan.wrong?.[0]==='from'})
  if(v.on)fill($('#ck-curve'),fanCurve(h,c,fan))
  const set=fan.wrong?base:v,low=fanLow(h,c),floor=v.on&&!k.gone&&low>set.min,say=by==='fault'?T('The fans did not follow. The driver has them; tried again every 5 minutes.','风扇没有按设置转动，已交还驱动，每 5 分钟重试。'):by==='none'?T('The fans of this card cannot be set.','这张卡的风扇不能设置。'):floor?T(`At this load the host keeps at least ${low}%.`,`当前负载下，主机保持至少 ${low}%。`):''
  const note=$('#ck-fnote');note.textContent=say;note.hidden=!say;note.classList.toggle('orange',by==='fault')
 }
 // The foot: what became of the last save, what is wrong, and the buttons. With nothing that can be set and nothing to say, none.
 const all=[...clks,...(fan?[fan]:[])],typing=/^ck-\w+-n$/.test(document.activeElement?.id||''),wrong=all.find(x=>x.wrong),some=all.some(x=>x.changed)
 const err=wrong&&!(typing&&(wrong===own||wrong===fan))?`<p class="ck-said orange">${many&&wrong.c?`<b>${'GPU '+num(wrong.c.index)}</b>`:''}<span>${wrong.wrong[1]}</span></p>`:'',said=ckLines(h,parts.filter(Boolean),fan)+err+(ck.note?`<p class="ck-said"><span>${ck.note}</span></p>`:'')
 fill($('#ck-say'),said)
 const edit=!why&&(clks.length>0||!!fan?.can),save=$('#ck-save')
 $('#ck-foot').hidden=!edit&&!said;$('#ck-acts').hidden=!edit
 save.disabled=ck.busy||!some||!!wrong;save.textContent=ck.busy?T('Saving…','正在保存…'):T('Save','保存')
 // dirty: a value that no press has saved yet. Cancel is offered as long as something can be taken back: such a value, or an
 // order that still stands in line. What was sent cannot be, and the button then only closes.
 ck.dirty=some||parts.some(x=>x?.changed)
 const label=(b,t)=>{if(b.textContent!==t){b.textContent=t;b.title=t;b.setAttribute('aria-label',t)}}
 label($('#ck-no'),ck.dirty||ckWaiting(ck.tag).length?T('Cancel','取消'):T('Close','关闭'))
 const back=$('#ck-acts [data-act=ckreset]');back.hidden=x?.own!==true;back.disabled=!own||k.gone||own.wait||ck.busy
 label(back,own?.d?.reset?T('Undo','撤销'):T('Back to model defaults','恢复默认'))
 fill($('#ck-rec'),cardSheet(h,c))
 if(held&&document.activeElement?.id!==held&&held.startsWith('ck-')&&(document.activeElement===document.body||document.activeElement===m))$('#'+held)?.focus({preventScroll:true})
}
// A slider moved, a box typed in or a clock picked: one value of the draft.
function ckInput(el){
 const h=ck&&ckHost(),[,id,box]=el.id.split('-')
 if(!h||ck.busy)return
 ck.note=''
 const text=el.value.trim().replace('−','-'),whole=/^[+-]?\d{1,4}$/.test(text)?+text:NaN
 if(id==='min'||id==='from'){
  const k=id==='min'?'min':'target',n=box?whole:+el.value
  ck.fan[k]=n;ck.no.delete('fan')
  ck.fanRaw={...ck.fanRaw,[k]:box&&!N(n)?el.value:undefined}
  return ckDraw()
 }
 const {c,gone}=ckCard(h),own=!gone&&hasClk(c)?ckClk(ck.i,c):null
 if(!own||own.wait)return
 // Changed while it stood in line: out of it, and saved again with the next press.
 if(own.q)ckQueue=ckQueue.filter(j=>j!==own.q)
 const {x,v}=own,none=!x.eco,r=clkRange(x,v.mem)||[CLK_FLOOR,CLK_FLOOR]
 let d=ck.draft.get(x.n)
 // Edited after "back to model defaults": those values stay, as values of the card's own.
 if(!d||d.reset)ck.draft.set(x.n,d={v:d?{...x.base}:{},typed:{},raw:{}})
 let n
 if(id==='mem')n=el.value==='auto'?'auto':+el.value
 else if(box)n=text===''&&none&&(id==='cap'||id==='eco')?null:whole
 else{
  n=+el.value
  if(id==='cap')n=n>r[1]?none?null:r[1]:n
  // The eco cap stops at the core cap; only the last stop of all means that it is not used.
  if(id==='eco')n=n>r[1]&&none?null:Math.min(n,N(v.cap)?v.cap:r[1])
 }
 d.v[id]=n;d.typed[id]=!!box;d.raw[id]=box&&n!==null&&!N(n)?el.value:undefined;d.sent=false
 ck.no.delete('clk.'+x.n)
 ckDraw()
}
function ckPress(k){
 const h=ck&&ckHost(),at=ck
 if(!h||!$('#ck-form'))return
 if(k==='cksave')return ckSave()
 if(k.startsWith('ckgpu')){
  const c=ckCards(h)[+k.slice(5)]
  if(!c)return
  ck.card=c.key;ckDraw()
  // The chosen one is brought into the row of a host with many, without moving the sheet.
  const row=$('#ck-tabs'),b=row.querySelector('[aria-selected=true]'),a=row.getBoundingClientRect(),z=b.getBoundingClientRect()
  if(z.left<a.left+4)row.scrollLeft+=z.left-a.left-24;else if(z.right>a.right-4)row.scrollLeft+=z.right-a.right+24
  return b.focus({preventScroll:true})
 }
 if(k==='ckno'){
  const l=ckWaiting(at.tag)
  ckQueue=ckQueue.filter(j=>!l.includes(j))
  if(l.length)toast(ckWho(l)+T('Not sent: cancelled','没有提交：已取消'),'gray')
  return $('#modal').close()
 }
 if(at.busy)return
 ck.note=''
 if(k==='ckfan'){const f=ckFan(ck.i,h);if(!f||f.wait||!f.can||ckShut(ck.i))return;ck.fan={...ck.fan,on:!f.v.on};ck.no.delete('fan')}
 // Back to the model's values, and with a second press back to what stood there before.
 if(k==='ckreset'){
  const {c,gone}=ckCard(h),own=!gone&&hasClk(c)?ckClk(ck.i,c):null,n=c.clk?.n
  if(!own||own.wait)return
  if(own.q)ckQueue=ckQueue.filter(j=>j!==own.q)
  const d=own.d
  if(!d?.reset)ck.draft.set(n,{reset:true,v:{},typed:{},raw:{},prev:d})
  else if(d.prev)ck.draft.set(n,d.prev)
  else ck.draft.delete(n)
  ck.no.delete('clk.'+n)
 }
 ckDraw()
}
// One order of a save, sent: {text: '' when the service took it, else why not; stop: whether another one is worth no try}.
async function ckSend(j){
 const i=TAGS.indexOf(j.tag),after=Math.max(0,...ordersNow().map(o=>o.id))
 j.flight=true
 ckDraw()
 const {r,id}=await postOrder(i,j.action),status=r?.status
 j.flight=false
 if(status===401){data=null;ckQueue=[];location.replace(signin());return null}
 if(status===201&&id!=null){
  ckQueue=ckQueue.filter(x=>x!==j)
  ckMine.push({id,tag:j.tag,host:i,action:j.action,state:'new',created:Math.floor(ckTime()),done:null,note:null,at:Date.now()/1000})
  if(j.d)j.d.sent=id
  else if(ck?.tag===j.tag)ck.sent=id
  ckKnown()
  ckDraw()
  return {tag:j.tag,name:j.name,text:''}
 }
 const said=status===409?(await r.json().catch(()=>null))?.why:''
 if(status===403)refusedNow()
 // No answer: it may have been taken after all, so nothing else goes out before the next readings tell.
 if(!r||status===201)ckStale=data
 return ckNot(j,status===403?T('Not sent: this sign-in can view only','没有提交：此登录只能查看'):status===429?T('Not sent: too many requests, try again in a minute','没有提交：操作太频繁，请一分钟后再试'):
  status===409?said==='fan'?T('Not sent: this host cannot take fan settings','没有提交：这台主机还不能接收风扇设置'):T('Not sent: the host takes none now, try again later','没有提交：主机暂时不接收，请稍后再试'):
  status===422?T('Not sent: the service refused these values','没有提交：服务没有接受这些数值'):status===503?T('Not sent: not available right now','没有提交：暂时不可用'):T('No answer: look here again in a minute','没有收到回执，请一分钟后再看'),status===403||status===429,after)
}
// A part that is not sent: out of the line, its values stay as they were typed, and the sheet says why.
function ckNot(j,text,stop=false,after=Math.max(0,...ordersNow().map(o=>o.id))){
 ckQueue=ckQueue.filter(x=>x!==j)
 if(ck?.tag===j.tag)ck.no.set(j.key,{text,after})
 ckDraw()
 return {tag:j.tag,name:j.name,text,stop}
}
// Sends what stands in line, of each host the first one, as soon as the host takes it. null: signed out.
async function ckPump(){
 const told=[]
 if(ckGoing||!cloud)return told
 ckGoing=true
 try{
  for(const tag of new Set(ckQueue.map(j=>j.tag)))for(;;){
   const j=ckQueue.find(j=>j.tag===tag),i=TAGS.indexOf(tag)
   if(!j||!data||signedOut||data===ckStale)break
   ckKnown()
   const free=ckFree(tag,j.action),now=ckTime()
   if(!(free<=now))break
   if(now>Math.max(free,j.at)+CLK_LATE){told.push(ckNot(j,T('Not sent: it waited too long, save it again','没有提交：等待太久，请重新保存')));continue}
   // Only to the very card it was saved for: one that is missing from the report is waited for.
   if(ckShut(i)||!data.hosts[i]?.cards.some(c=>hasClk(c)&&c.clk.n===j.n&&c.id===j.card))break
   const r=await ckSend(j)
   if(!r)return null
   told.push(r)
   if(r.stop)for(const x of ckQueue.filter(x=>x.tag===tag))told.push(ckNot(x,r.text,true))
  }
 }finally{ckGoing=false}
 return told
}
// How it went, on the page itself, for a host whose sheet is not open.
function ckTold(told){
 const l=told.filter(x=>x.tag!==ck?.tag),no=l.filter(x=>x.text)
 if(no.length)no.forEach(x=>toast(x.name+T(': ','：')+x.text,'orange'))
 else if(l.length)toast(T('Saved. The host picks it up with its next report.','已提交，主机下次上报时领取。'))
}
// Save: an order for each card that was changed, one at a time (see ckQueue), and the fans' beside them. A part that is not taken
// says so by its name and stays as it was typed; the others are not held up by it.
async function ckSave(){
 const at=ck,i=at.i,h=ckHost()
 if(at.busy||ckShut(i))return
 const clks=ckCards(h).filter(k=>!k.gone&&hasClk(k.c)).map(k=>ckClk(i,k.c)),fan=ckFan(i,h),job=(key,action,more={})=>({key,tag:at.tag,action,name:actName(action,i),...more})
 if(clks.some(x=>x.wrong)||fan?.wrong)return ckDraw()
 const jobs=clks.filter(x=>x.changed).map(x=>job('clk.'+x.x.n,clkAction(x.x.n,x.d.reset?'reset':x.v),{n:x.x.n,id:x.c.index,card:x.c.id,d:x.d,at:ckTime()}))
 const fans=fan?.changed&&fan.can?job('fan',fanAction(fan.v)):null
 if(!jobs.length&&!fans)return
 if(!cloud){at.note=T('Sample data: nothing was run.','示例数据，没有执行任何操作。');return ckDraw()}
 at.busy=true;at.note='';at.no.clear()
 for(const j of jobs)j.d.sent=false
 ckQueue.push(...jobs)
 ckDraw()
 const told=await ckPump(),stop=told?.find(x=>x.stop)
 if(!told)return
 if(fans){
  const r=stop?ckNot(fans,stop.text):await ckSend(fans)
  if(!r)return
  told.push(r)
 }
 at.busy=false
 // The sheet was closed meanwhile: the page itself says how it went.
 ckTold(told)
 if(data)render()
 ckDraw()
 // Save is off now: the focus goes to the lines that say how it went.
 if(ck===at&&[document.body,$('#modal'),$('#ck-save')].includes(document.activeElement))$('#ck-say')?.focus({preventScroll:true})
 refresh(true)
}
// Where a press began: text marked in a box and let go beside the sheet is no press outside it.
const beside=ev=>{const r=$('#modal').getBoundingClientRect();return ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom}
document.addEventListener('pointerdown',ev=>{if(ck)ck.out=beside(ev)},true)
document.addEventListener('focusout',ev=>{if(ck&&/^ck-\w+-n$/.test(ev.target.id||''))setTimeout(ckDraw)})
document.addEventListener('keydown',ev=>{
 const el=ev.target
 if(!ck||!el.closest?.('.ck')||ev.ctrlKey||ev.metaKey||ev.altKey)return
 const rtl=lng==='ar'?-1:1
 if(el.getAttribute('role')==='tab'){
  const all=[...el.parentNode.children],n=all.indexOf(el),to={ArrowRight:n+rtl,ArrowLeft:n-rtl,Home:0,End:all.length-1}[ev.key]
  if(to===undefined)return
  ev.preventDefault();return ckPress('ckgpu'+(to+all.length)%all.length)
 }
 // Up and down in a box move its slider by one stop.
 if(/^ck-\w+-n$/.test(el.id)&&(ev.key==='ArrowUp'||ev.key==='ArrowDown')){
  const r=$('#'+el.id.slice(0,-2))
  ev.preventDefault()
  if(r.disabled)return
  r[ev.key==='ArrowUp'?'stepUp':'stepDown']()
  ck.let=el.id;ckInput(r);ck.let=''
 }
})
// Places an order: the answer and the order's number. Only the signed-in private page sends anything: the sample page says so and stops.
async function postOrder(i,action){
 let r=null,id=null
 try{
  r=await fetch('/api/orders',{method:'POST',cache:'no-store',credentials:'same-origin',redirect:'error',headers:{'Content-Type':'application/json','X-Stelux':'1'},body:JSON.stringify({host:i,action}),signal:within(12000)})
  if(r.status===201)id=(await r.json()).id
 }catch{}
 return {r,id}
}
async function send({host:i,action}){
 const name=actName(action,i)
 if(!cloud)return toast(T('Sample data: nothing was run.','这是示例数据，没有执行任何操作。'),'gray')
 posting=i+'-'+action
 render()
 const {r,id}=await postOrder(i,action)
 posting=''
 if(r?.status===401){data=null;location.replace(signin());return}
 if(r?.status===201){
  // The order shows at once as submitted. The refresh that follows brings the service's own list.
  if(canFix()&&id!=null&&!data.orders.some(o=>o.id===id))data.orders.unshift({id,host:i,action,state:'new',created:Math.floor(Date.now()/1000),done:null,note:null})
  toast(name+T(': order accepted. The host picks it up with its next report.','：已提交，主机下次上报时领取。'))
  if(data)render()
  refresh(true)
  return
 }
 if(r?.status===403)refusedNow()
 toast(r?.status===403?T('This sign-in can view only','此登录只能查看，不能下发修复动作'):r?.status===503?T('Repairs are not available right now. Nothing was run.','修复功能暂时不可用，主机上没有执行任何操作。'):name+(r?.status===409?isAsk(action)?T(': not sent. The suggestion has just changed, a price order is on its way or was sent in the last 5 minutes, or this host cannot take orders right now.','：没有提交。建议价刚变了、已有改价指令在路上或 5 分钟内刚下发过，或这台主机现在不能接收指令。'):T(': not sent. The same repair is already pending or was ordered in the last 5 minutes, or this host cannot take orders right now.','：没有提交。同一个操作已在进行、5 分钟内刚下发过，或这台主机暂时不能接收指令。'):
  r?.status===429?T(': too many requests. Try again in a minute.','：操作太频繁，请一分钟后再试。'):
  r?.status===422?T(': the service refused this order.','：服务拒绝了这个操作。'):T(': could not be sent. Nothing was run.','：没有提交成功，主机上没有执行任何操作。')),'orange')
 if(data)render()
}
// ---- Motion ----
const calm=matchMedia('(prefers-reduced-motion: reduce)')
const still=()=>calm.matches||document.hidden
// Short messages that slide in at the foot of the page and leave by themselves.
const toasts=document.body.appendChild(Object.assign(document.createElement('div'),{id:'toasts'}))
toasts.setAttribute('role','status')
function toast(text,tone='green'){
 // An answer can land while a sheet it is not about is open (the reader closed the form and opened Help meanwhile). The page
 // under an open sheet is behind its backdrop and inert: a message there could not be read, and screen readers would not say it.
 // It waits for the sheet to close, then shows on the page the reader is back on.
 const sheet=$('#modal')
 if(sheet?.open)return sheet.addEventListener('close',()=>toast(text,tone),{once:true})
 const el=Object.assign(document.createElement('div'),{className:'toast '+tone})
 el.innerHTML=I(tone==='green'?'tick':'info',17)+'<span>'+e(text)+'</span><button type="button" class="x" aria-label="'+T('Dismiss','关闭')+'" title="'+T('Dismiss','关闭')+'">'+I('close',13)+'</button>'
 const drop=()=>{
  if(el.classList.contains('out'))return
  el.classList.add('out')
  setTimeout(()=>el.remove(),calm.matches?0:240)
 }
 el.addEventListener('click',drop)
 while(toasts.children.length>2)toasts.firstChild.remove()
 toasts.append(el)
 setTimeout(drop,5600)
}
// Headline figures count to their new value when a refresh changes them. The text ends exactly as the page rendered it.
// Every new text costs the page a restyle, a layout and a paint, so all the figures count in one loop and change about
// ROLL_STEP ms apart, on the first frame after it (30 a second reads as smooth for digits). Only figures on screen count:
// draw() leaves the others, and all of them under an open sheet, at their new value.
let rolling=[],rollFrame=0,rollTimer=0,rollAt=0
const ROLL_STEP=33
const figure=s=>/^(\D*)(\d+(?:\.(\d+))?)(\D*)$/.exec(s)
function settle(){
 cancelAnimationFrame(rollFrame)
 clearTimeout(rollTimer)
 for(const c of rolling)c.node.data=c.to
 rolling=[]
 rollFrame=rollTimer=0
}
// The next step waits in a timer until just before its time and then for the next frame, so the frames in between run nothing
// (a frame asked for on every frame cost five or six empty calls a step on a fast screen).
function rollNext(){
 rollTimer=setTimeout(()=>{rollTimer=0;rollFrame=requestAnimationFrame(rollStep)},Math.max(0,rollAt+ROLL_STEP-4-performance.now()))
}
function rollStep(now){
 rollFrame=0
 // The timer is set from the clock, not from the frame's time: that can be a frame or more behind it, and the steps would come
 // that much sooner.
 rollAt=performance.now()
 rolling=rolling.filter(c=>{
  const t=Math.min(1,Math.max(0,now-c.start)/420)
  c.node.data=t>=1?c.to:c.pre+(c.x+(c.y-c.x)*(1-(1-t)**3)).toFixed(c.places)+c.post
  return t<1
 })
 if(rolling.length)rollNext()
}
function roll(el,from,to){
 const a=figure(from),b=figure(to),node=el.firstChild
 if(!a||!b||a[1]!==b[1]||a[4]!==b[4]||el.childNodes.length!==1||node.nodeType!==3)return
 node.data=from
 rolling.push({node,to,x:+a[2],y:+b[2],places:(b[3]||'').length,pre:b[1],post:b[4],start:performance.now()})
 // The first new text is a step later: it starts from the old one, which is what the figure shows now.
 if(!rollFrame&&!rollTimer){rollAt=performance.now();rollNext()}
}
// The marker of the chosen tab glides there from the tab that was chosen before.
// at: when the glide began, for a marker that takes over one already under way (a negative delay puts it at the same point).
function glide(el,from,at=performance.now()){
 if(!el||!from?.width||still())return
 const to=el.getBoundingClientRect()
 if(!to.width||(Math.abs(from.left-to.left)<1&&Math.abs(from.top-to.top)<1))return
 el.style.setProperty('--dx',(from.left-to.left).toFixed(1)+'px')
 el.style.setProperty('--dy',(from.top-to.top).toFixed(1)+'px')
 el.style.setProperty('--sx',(from.width/to.width).toFixed(4))
 el.style.setProperty('--gd',Math.min(0,at-performance.now()).toFixed(0)+'ms')
 el.classList.add('glide')
 el.glided=at
}
const GLIDE=['--dx','--dy','--sx','--gd']
// A glide that has ended takes its class and its values with it: the chosen tab is left as a tab chosen at rest is.
document.addEventListener('animationend',e=>{
 const el=e.target
 if(e.animationName!=='glide'||!el.classList?.contains('glide'))return
 el.classList.remove('glide')
 for(const k of GLIDE)el.style.removeProperty(k)
 if(!el.getAttribute('style'))el.removeAttribute('style')
})
// The view being left fades out over the new one. It is moved, as it is, into a closed box of its own, where the page's
// code and its style rules for #app do not find it twice. A very long page leaves at once instead.
let ghost=null,rise=0,rules,warming=false
function copyRules(){
 if(rules!==undefined)return rules
 try{
  rules=new CSSStyleSheet()
  rules.replaceSync([...document.styleSheets].flatMap(s=>[...s.cssRules]).map(r=>r.cssText).join('\n')+'\nmain{display:block}main>:first-child{margin-top:0!important}')
 }catch{rules=null}
 return rules
}
const idle=f=>(window.requestIdleCallback||setTimeout)(f)
// The money of the other periods (P9: local days, each card day's money placed in their hours) is worked out ahead, once per
// answer, each period in a long idle moment of its own (roomy()): worked out at the press, 30 days took about 40 ms on a 4x
// slower processor, in the middle of the switch.
let aheadOf=null
function ahead(){
 if(!data||aheadOf===data)return
 const d=aheadOf=data
 for(const n of [7,14,30])roomy(()=>{if(data===d)billLines(series(n))})
}
function warm(){
 letters()
 if(warming)return
 warming=true
 // The pricing page's New York clock is made ready too: the first one costs a time zone's data to load. Each of the two in an idle
 // moment of its own that is long enough (roomy()): together they took 76 ms on a 4x slower processor.
 roomy(copyRules)
 roomy(nextReview)
}
// Runs f in an idle moment of at least 40 ms: one with no frame due, so a longer piece of work holds up nothing. While the page
// moves (figures counting, parts going in) its idle moments are short; after 4 s f runs in the next one there is.
function roomy(f,since=performance.now()){
 idle(d=>d?.timeRemaining&&d.timeRemaining()<40&&performance.now()-since<4000?roomy(f,since):f(d))
}
// The first time a page shows a weight of type or a character it has not used yet, the browser loads that font then, in the
// middle of the switch. So once per language, when the page is idle, the characters of every other page are set out of sight in
// each weight the page uses, one page per idle moment, and taken away at once. Nothing of it is kept.
// Setting them all out at once took half a second on a mid phone, right after the page appeared, so a tap then waited for it.
// So it is done in small steps, each in an idle moment and sized to fit it: drawing another view (to collect its characters)
// waits for a long idle moment; then each weight's characters are set out in pieces. A weight starts with a piece of FIRST
// characters (the first use of a weight can cost far more: the browser finds and loads that face), and each piece after it is
// at most twice the one before and at most MOST, and as many as the time left holds at what a character cost last. A piece never
// starts without the time for it. (Pieces of a fixed 40 ran 11 to 50 ms on a 4x slower processor, past the idle moment they
// started in, while figures counted or a sheet slid open.) Without idle callbacks each timer gets 8 ms.
const lettered=new Set(),FIRST=4,MOST=40
function letters(){
 if(!data||lettered.has(lng))return
 lettered.add(lng)
 const views=[['overview',-1],['earn',-1],['tune',-1],['pulse',-1],['manage',0]],seen=new Set(),lang=lng,jobs=[]
 // each: ms a character took in the last piece (it may fall by half at most from one piece to the next); last: that piece's size.
 let each=0,last=0
 // roomed: called by roomy(), in a long idle moment or after its wait.
 const step=(deadline,roomed=false)=>{
  if(!data||lng!==lang)return
  const left=()=>deadline?.timeRemaining?deadline.timeRemaining():8
  const v=views[0]
  if(v){
   // A view takes a while to draw (up to 70 ms on a 4x slower processor): it waits for a long idle moment (roomy()).
   if(!roomed&&left()<40)return roomy(d=>step(d,true))
   views.shift()
   // Drawing another view writes its tables' lines and values, which the CSV files and the column sheets of the view on screen
   // read: they are put back as they were.
   const keep=[screen,host],vals=new Map(tableVals)
   try{[screen,host]=v;for(const c of page().replace(/<[^>]*>|&[#\w]+;|\s/g,''))seen.add(c)}catch{}finally{[screen,host]=keep;tableVals.clear();for(const [a,b] of vals)tableVals.set(a,b)}
   if(!views.length)for(const w of [400,500,600,700])jobs.push([w,[...seen]])
   return idle(step)
  }
  const end=performance.now()+left()
  while(jobs.length){
   const [w,list]=jobs[0],room=end-performance.now()
   const n=Math.min(MOST,last?2*last:FIRST,each&&last?Math.floor((room-1)/each):room>=12?FIRST:0,list.length)
   if(n<1)break
   const part=list.splice(0,n),box=document.createElement('div')
   if(!list.length){jobs.shift();last=0}
   box.setAttribute('aria-hidden','true')
   box.style.cssText=`position:absolute;left:0;top:0;width:320px;visibility:hidden;pointer-events:none;contain:layout paint style;font-weight:${w}`
   box.textContent=part.join('')
   const t=performance.now()
   document.body.append(box)
   box.offsetHeight
   box.remove()
   each=Math.max((performance.now()-t)/part.length,each/2,.005)
   if(list.length)last=part.length
  }
  if(jobs.length)idle(step)
 }
 idle(step)
}
// Only what was on screen fades out. Whole panels above or below the screen go at once (nobody would see them fade), and so do
// the panels of a pair or duo below it, so the fading copy costs about one screen to draw. Returns that cost, in elements.
function leave(nodes,lead,kind){
 const all=nodes.filter(n=>n.nodeType===1),app=$('#app')
 if(still()||!lead?.width||!all.length||!app.attachShadow||app.getElementsByTagName('*').length>900||!copyRules())return false
 // Rects now, shifted back to where they were on the last frame shown (the title above may have changed since) and before the scroll to the top.
 const H=innerHeight,shift=lead.top-all[0].getBoundingClientRect().top-rise,top=n=>n.getBoundingClientRect().top+shift,bottom=n=>n.getBoundingClientRect().bottom+shift
 const a=all.findIndex(n=>bottom(n)>0&&top(n)<H),b=all.findLastIndex(n=>bottom(n)>0&&top(n)<H)
 if(a<0)return false
 const els=all.slice(a,b+1),from=top(els[0])
 for(const el of els)if(el.matches('.duo,.pair')){
  const kids=[...el.children]
  let j=kids.length
  while(j>1&&top(kids[j-1])>=H)j--
  kids.slice(j).forEach(k=>k.remove())
 }
 for(const n of nodes)if(!els.includes(n))n.remove()
 ghost?.remove()
 const g=ghost=document.createElement('div'),root=g.attachShadow({mode:'closed'}),main=document.createElement('main')
 g.id='ghost'
 g.inert=true
 g.setAttribute('aria-hidden','true')
 if(kind==='mix')g.className='slow'
 g.style.cssText=`top:${from.toFixed(1)}px;left:${lead.left.toFixed(1)}px;width:${lead.width.toFixed(1)}px`
 main.id='app'
 for(const el of els){
  el.classList.remove('swap','mix','fade')
  el.style.removeProperty('--i')
  // An entrance that ended long ago is not played again there. A marker still gliding goes on from where it is.
  el.querySelectorAll('.glide,.draw').forEach(x=>{
   const age=performance.now()-(x.glided||-1e9)
   if(x.classList.contains('glide')&&age<300)x.style.setProperty('--gd',(-age).toFixed(0)+'ms')
   else x.classList.remove('glide','draw')
  })
 }
 main.append(...els)
 root.adoptedStyleSheets=[rules]
 root.append(main)
 document.body.append(g)
 const done=()=>{g.remove();if(ghost===g)ghost=null}
 g.addEventListener('animationend',event=>{if(event.animationName==='depart')done()})
 setTimeout(done,600)
 // Its elements are restyled under a copy of every rule, which costs about half as much again as a new one.
 return Math.ceil(sum(els,weight)*1.5)
}
// A new view goes in piece by piece, top first, about one frame's worth of work at a time (FRAME elements on a slow device:
// the first time a page is shown its words cost the most to set), so no single task holds the page. The fading copy of the
// old view counts toward the first frame. A panel, pair or duo too large for one frame goes in part by part, top first: what
// is already shown never moves, as each part only adds below it or in its own grid cell.
// pieces: a view still going in. Whatever draws next first puts the rest in, so nothing is left out or put in twice.
// then: what waits until the control in use is back (its focus, the glide of a choice), run once.
const FRAME=150
let pieces=null
// The overview's income card and the GPU status card beside it keep one outline whatever the days (batch 2, the owner): each is
// as tall as the tallest it would be for 1, 7, 14 or 30 days, so a choice of days never makes either grow, shrink or move. The four
// are measured with copies of the two cards for each, drawn out of sight at the same width with their bars fitted (fitBars()),
// outside the page's main part (#app: nothing in it is touched, and nothing watching it sees them), and taken out again before
// anything is shown: once for a window width, a language, a host, the hosts shown and the data. What a period leaves free stays
// above the income card's footnote and goes to the GPU card's ring (fleet.css).
// The chart fills the room its card has beside the taller GPU status card (UX-13), from those same heights: measured once for a
// window width and kept, so a later choice (the days, a host) or a refresh never changes the chart's height, and its sweep from
// one chart to the next is never upset by a chart that also changes size. (Every period has the chart's place: the 1-day view
// without hourly readings keeps it as an empty frame.)
let filled=0,fillLater=0,outlined='',outlinedData=null
// The GPU status card's slots (data-slot in fleet() and powerPart()): fleet.css gives each its --slot-… height.
const SLOTS=['none','note','cap0','cap1','inckey']
function fillChart(){
 const root=document.documentElement.style
 if(screen!=='overview'||!data){
  if(outlined){outlined='';outlinedData=null;root.removeProperty('--inc-h');root.removeProperty('--gpu-h');root.removeProperty('--air');for(const k of SLOTS)root.removeProperty('--slot-'+k)}
  return
 }
 const inc=$('#app .duo>.income'),other=inc?.nextElementSibling
 if(pieces||!inc||!other)return
 const key=[innerWidth,lng,host,rate,hideAfter,showAll,dayRange?.a,dayRange?.b].join('|')
 if(outlined===key&&outlinedData===data&&filled===innerWidth)return
 // Its width is the cards' laid-out width, which no motion's transform changes (a measure taken while the cards glide must not
 // take a scaled box's width).
 const duo=inc.parentElement,box=document.createElement('div'),keep=period,kept=dayRange,keptH=dayHrs
 box.className='duo measure'
 box.inert=true
 box.setAttribute('aria-hidden','true')
 box.style.cssText=`position:absolute;left:0;top:0;width:${getComputedStyle(duo).width};visibility:hidden;pointer-events:none;align-items:start;--fill:initial;--inc-h:initial;--gpu-h:initial;--air:initial;${SLOTS.map(k=>'--slot-'+k+':initial').join(';')}`
 try{box.innerHTML=[...[1,7,14,30].map(p=>[p,null,0]),[1,null,8],[1,null,24],...kept?[[keep,kept,0]]:[]].map(([p,r,h])=>{period=p;dayRange=r;dayHrs=h;return earnings(r||h?series():series(p))+fleet()}).join('')}finally{period=keep;dayRange=kept;dayHrs=keptH}
 document.body.append(box)
 fitBars(box)
 // Each slot of the GPU status card gets the room of its tallest period, in the copies as on the page, before the cards are measured.
 const slot={}
 for(const n of box.querySelectorAll('[data-slot]'))slot[n.dataset.slot]=Math.max(slot[n.dataset.slot]||0,n.getBoundingClientRect().height)
 for(const n of box.querySelectorAll('[data-slot]'))n.style.minHeight=slot[n.dataset.slot]+'px'
 const kids=[...box.children],tall=n=>n.getBoundingClientRect().height
 const incs=kids.filter((n,i)=>i%2===0).map(n=>[tall(n),!!n.querySelector(':scope>.plot')]),gpu=Math.max(...kids.filter((n,i)=>i%2).map(tall))
 const side=kids[0].offsetTop===kids[1].offsetTop,base=box.querySelector('.income>.plot')?.offsetHeight||0
 box.remove()
 let incH=Math.max(...incs.map(x=>x[0])),gpuH=gpu
 if(side){
  if(filled!==innerWidth){
   filled=innerWidth
   root.removeProperty('--fill')
   const room=gpu-Math.max(...incs.map(([h,p])=>p?h:0))
   if(base&&room>1)root.setProperty('--fill',Math.min(330,base+room)+'px')
  }
  const grow=base?Math.max(0,(parseFloat(root.getPropertyValue('--fill'))||base)-base):0
  // The two cards share one height, the tallest of their periods: the income card's chart grows into any room (UX-13), and the
  // GPU card's blocks keep their places at its top, the room left over going above its footer, which so sits on its bottom (2a).
  incH=gpuH=Math.max(gpu,...incs.map(([h,p])=>h+(p?grow:0)))
 }else filled=innerWidth
 // Past the first 56 px of spare room (two small gaps) the GPU card takes the rest into its parts (--air in fleet.css: a larger
 // ring, wider rows), so a host table of five rows beside it leaves no empty bands in it.
 const air=side?Math.min(160,Math.max(0,gpuH-gpu-56)):0
 if(air&&slot.none)slot.none+=air*.09
 root.setProperty('--air',air.toFixed(1)+'px')
 outlined=key
 outlinedData=data
 root.setProperty('--inc-h',incH.toFixed(1)+'px')
 root.setProperty('--gpu-h',gpuH.toFixed(1)+'px')
 // The income legend keeps its tallest period's room only beside the GPU card, where the two cards line up; stacked (a phone)
 // it takes its own height, so a day with two entries leaves no empty band.
 for(const k of SLOTS)root.setProperty('--slot-'+k,(k==='inckey'&&!side?0:slot[k]||0).toFixed(1)+'px')
}
// Only a new width lays the cards out anew, once it has settled. A window that only grows taller or shorter (a phone's address
// bar, a window made taller) keeps the measures, and so does one that passes through another width on its way back to the
// measured one (a window made taller can report a narrower width for a moment, while its scroll bar comes and goes): measured
// again then, the chart's room would be taken from whatever view is shown by that time (one host, say), and the chart would
// change its height after a choice.
addEventListener('resize',()=>{clearTimeout(fillLater);if(innerWidth===filled)return;fillLater=setTimeout(function again(){if(innerWidth===filled)return;if(flight){fillLater=setTimeout(again,100);return}filled=0;fillChart()},200)})
const weight=n=>n.nodeType===1?n.getElementsByTagName('*').length+1:0
function cut(n,into,units){
 const w=weight(n)
 if(w>FRAME&&n.matches('.duo,.pair,.panel')&&n.children.length>1){
  const kids=[...n.childNodes]
  kids.forEach(k=>k.remove())
  units.push({n,into,w:1})
  for(const k of kids)k.nodeType===1?cut(k,n,units):units.push({n:k,into:n,w:0})
 }else units.push({n,into,w})
}
// k: the control in use (held()). What waits for it runs once that very control is in: the same name can come earlier on the page.
// After a choice on the same page (mix) with that control on screen, everything up to it goes in at once, so the page is never
// shown scrolled anywhere else. Another page starts at its top, where the first piece is.
// The page keeps the old one's height (draw sets it) until the last piece is in, so the scroll is never cut short meanwhile.
function lay(nodes,anchor,used,k,mix){
 const units=[]
 for(const n of nodes)n.nodeType===1?cut(n,null,units):units.push({n,w:0})
 const job=pieces={units,i:0,at:anchor,then:[],k,t0:performance.now()}
 if(mix&&k?.top!=null&&k.act)while(job.i<units.length&&!back(k))put(job,0,true,1)
 put(job,used)
}
const back=k=>!k?.act||document.querySelectorAll(`[data-act="${CSS.escape(k.act)}"]`).length>Math.max(0,k.nth)
function put(job,used=0,all=false,most=Infinity){
 const placed=[]
 while(job.i<job.units.length&&most-->0){
  const u=job.units[job.i]
  // Small pieces (a heading, the footer) ride along with the frame before them.
  if(!all&&used&&used+u.w>FRAME&&u.w>20)break
  const late=performance.now()-job.t0
  if(late>4&&u.n.nodeType===1)u.n.style.setProperty('--late',late.toFixed(0)+'ms')
  if(u.into)u.into.append(u.n)
  else{job.at.after(u.n);job.at=u.n}
  if(u.n.nodeType===1)placed.push(u.n)
  used+=u.w
  job.i++
 }
 // The bars just put in learn where their shares go (fitBars()) before this frame is shown.
 for(const n of placed)fitBars(n)
 // The row of GPU tiles learns how many fit beside each other only once it is in the page, which can be frames after the control in
 // use is back (what laid() waits for): until then it had no pages, no arrows, and the tiles past the third could not be reached.
 if(placed.some(n=>n.querySelector?.('#gctrack')))gcKeep()
 const done=job.i>=job.units.length
 if(done&&pieces===job){pieces=null;$('#app').style.minHeight='';changing();fillChart()}
 if(job.i&&job.then&&(done||back(job.k))){const t=job.then;job.then=null;t.forEach(f=>f())}
 if(done)return
 if(!all)later(()=>{if(pieces===job)put(job)})
}
function finish(){if(pieces)put(pieces,0,true)}
// The view says it is still changing while its pieces go in (or wait for the next frame), for screen readers and for checks.
function changing(){const app=$('#app');if(queued||pieces)app.setAttribute('aria-busy','true');else app.removeAttribute('aria-busy')}
const laid=f=>pieces?.then?pieces.then.push(f):f()
// Runs f in a task of its own right after the next frame is shown.
function later(f){requestAnimationFrame(()=>{const c=new MessageChannel();c.port1.onmessage=f;c.port2.postMessage(0)})}
// A page change starts at the top. Where the reader was is kept, so the page being left fades out from there.
function toTop(){const y=scrollY;window.scrollTo(0,0);rise=y-scrollY}
// The first load is drawn as the page's own outline. Its shimmer runs only until the readings arrive.
function skeleton(){
 const bone=(w,h=13)=>`<i class="bone" style="width:${w};height:${h}px"></i>`
 const panel=(n,cls='')=>`<section class="panel ${cls}">${bone('34%',17)}${Array.from({length:n},(_,i)=>bone([92,71,84,58][i%4]+'%')).join('')}</section>`
 return `<div class="skeleton" role="status"><div class="title"><div>${bone('118px',11)}${bone('190px',36)}</div><small>${T('Reading your hosts…','正在读取主机数据…')}</small></div>
 ${screen==='overview'?`<div class="duo">${panel(7)}${panel(6)}</div><div class="pair">${panel(5)}${panel(5)}</div>`:screen==='earn'?panel(8,'full')+panel(9,'full'):`<div class="pair">${panel(9)}${panel(9)}</div>`}</div>`
}
// One floating note for every term. It is positioned in the viewport, so tables and panels cannot clip it.
// It lives in the page's header, a landmark that is never redrawn, so screen readers find it in the page's outline.
// An open sheet is in the browser's top layer, above any z-index: a note from inside it would be drawn under it. Where the
// browser has popovers, the note is a manual one and joins the top layer when it shows, above whatever is open then.
const tip=($('header')||document.body).appendChild(Object.assign(document.createElement('div'),{id:'tip',hidden:true}))
tip.setAttribute('role','tooltip')
const lifted=typeof tip.showPopover==='function'
if(lifted)tip.popover='manual'
let noted=null,pinned=false,tapped=0
const narrow=matchMedia('(max-width:600px)')
// at: for a note that follows the pointer along an element (the activity strips): its own name and text, and the pointer's x.
let said=''
function showNote(el,at){
 if(noted!==el)pinned=false
 noted=el
 const name=at?at[0]:el.dataset.name,text=at?at[1]:el.dataset.hint
 if(tip.hidden||said!==name+'\n'+text){tip.replaceChildren(Object.assign(document.createElement('b'),{textContent:name}),text);said=name+'\n'+text}
 tip.hidden=false
 // Shown before it is measured: a popover not showing has no size.
 if(lifted&&!tip.matches(':popover-open'))tip.showPopover()
 const r=el.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight,nav=narrow.matches&&$('nav'),floor=nav?nav.getBoundingClientRect().top:innerHeight
 tip.style.left=Math.max(8,Math.min(innerWidth-w-8,(at?at[2]:r.left+r.width/2)-w/2))+'px'
 // Above the term where there is room, else below it, else as low as the screen allows.
 tip.style.top=(r.top-h-8>8?r.top-h-8:r.bottom+8+h<=floor-8?r.bottom+8:Math.max(8,floor-h-8))+'px'
}
function hideNote(){noted=null;pinned=false;tip.hidden=true;if(lifted&&tip.matches(':popover-open'))tip.hidePopover()}
document.addEventListener('mouseover',event=>{
 if(moving)return
 const el=event.target.closest?.('[data-hint]')
 if(el)showNote(el)
 else if(noted&&!pinned)hideNote()
})
// Along an activity strip the note follows the pointer, once a frame at most, and tells the stretch under it.
let along=null
document.addEventListener('mousemove',event=>{
 if(moving||!event.target.classList?.contains('tl-bar')||!event.target.dataset.tl)return
 const first=!along
 along=[event.target,event.clientX]
 if(first)requestAnimationFrame(()=>{
  const [bar,x]=along
  along=null
  if(!bar.isConnected||pinned&&noted===bar)return
  const at=tlAt(bar,x)
  if(at)showNote(bar,[...at,x])
 })
},{passive:true})
// A part or strip that opens a sheet gets its note on keyboard focus only: focus coming back to it when the sheet closes says nothing.
document.addEventListener('focusin',event=>{const el=event.target.closest?.('[data-hint]');if(el&&(!el.dataset.act||el.matches(':focus-visible')&&!(performance.now()<closedAt)))showNote(el)})
document.addEventListener('focusout',event=>{if(event.target.closest?.('[data-hint]')&&!pinned)hideNote()})
document.addEventListener('keydown',event=>{
 if(event.key==='Escape')hideNote()
 // A column heading opens its sheet from the keyboard too.
 if((event.key==='Enter'||event.key===' ')&&event.target.matches?.('th[data-act],[role=button][data-act]')){event.preventDefault();event.target.click()}
})
// A wheel moves the page under a still pointer: hover would lift cards and pop notes one after another.
// Hold hover effects (never clicks) from the first wheel step until the page has rested for 200 ms. Touch and scripted scrolls do not start it.
let moving=0,scrolled=-1e9
const rest=()=>{moving=0;document.documentElement.classList.remove('moving')}
const move=()=>{if(moving)clearTimeout(moving);else document.documentElement.classList.add('moving');moving=setTimeout(rest,200)}
addEventListener('wheel',move,{passive:true})
addEventListener('scroll',()=>{
 scrolled=performance.now()
 if(moving)move()
 if(performance.now()<quiet)return
 if(noted&&(performance.now()<tapped||noted===document.activeElement&&noted.matches(':focus-visible')))showNote(noted)
 else hideNote()
},{passive:true,capture:true})
addEventListener('resize',hideNote)
// What the reader has open, scrolled or focused, so a minute's refresh does not undo it.
// Names a foldable section or a table by its panel's title, its own label and its place in that panel,
// so it is found again when a panel above it appears, goes away or changes length.
function place(el){
 const panel=el.closest('section')
 return [panel?.querySelector('h2,h3')?.textContent,el.querySelector('summary')?.textContent,panel?[...panel.querySelectorAll(el.localName==='details'?'details':'.scroll')].indexOf(el):0].join('|')
}
// What the reader chose to look at. A change in it is a choice ('mix' on the same page), not new readings.
const viewKey=()=>[screen,host,screen==='earn'?dayPick+payMore:'',by,period,dayHrs,lng,reach,reachHrs,tlSpan,dayRange?.a,dayRange?.b,reachRange?.a,reachRange?.b,tlRange?.a,tlRange?.b].join()
// The controls of one name that can take the focus. One in a sheet already closed (still fading out) cannot.
const controls=act=>[...document.querySelectorAll('[data-act="'+CSS.escape(act)+'"]')].filter(x=>!x.closest('dialog:not([open])'))
const toHeading=()=>$('#app h1')?.focus({preventScroll:true})
function held(){
 // A control in a sheet that is closing is not the one in use: the sheet gives the focus back to its opener (modal()).
 const app=$('#app'),el=document.activeElement,act=el?.closest?.('dialog:not([open])')?undefined:el?.dataset?.act,term=pinned&&noted?noted:el?.dataset?.hint?el:null
 const box=el&&el!==document.body&&app.contains(el)?el.getBoundingClientRect():null,seen=box&&box.bottom>0&&box.top<innerHeight
 // The control in use stays where it is. With none on screen, the first panel still in view does.
 const panels=[...app.querySelectorAll('section')],first=seen||!scrollY?-1:panels.findIndex(s=>s.getBoundingClientRect().bottom>0)
 return {top:seen?box.top:null,first,edge:first<0?null:panels[first].getBoundingClientRect().top,key:viewKey(),
  open:new Set([...app.querySelectorAll('details')].filter(d=>d.open).map(place)),left:new Map([...app.querySelectorAll('.scroll')].filter(s=>s.scrollLeft).map(s=>[place(s),s.scrollLeft])),
  act,nth:act?controls(act).indexOf(el):-1,filter:el?.id==='filter',gcm:el?.id==='gcmodel',heading:el?.localName==='h1',
  term:[...app.querySelectorAll('[data-hint]')].indexOf(term),name:term?.dataset.name,pin:pinned,focus:!!el?.dataset?.hint}
}
function restore(k){
 const app=$('#app'),again=[]
 if(k.key===viewKey()){
  app.querySelectorAll('details').forEach(d=>{if(k.open.has(place(d))&&!d.open){d.classList.add('still');d.open=true;again.push(d)}})
  app.querySelectorAll('.scroll').forEach(s=>{const left=k.left.get(place(s));if(left){s.scrollLeft=left;quiet=performance.now()+300}})
  const term=app.querySelectorAll('[data-hint]')[k.term]
  if(term&&term.dataset.name===k.name){
   if(k.focus)term.focus({preventScroll:true})
   showNote(term)
   pinned=k.pin
  }
 }
 const same=k.act?controls(k.act):[],el=k.filter?$('#filter'):k.gcm?$('#gcmodel'):same[k.nth]||same[0]
 el?.focus({preventScroll:true})
 // The control in use went with the view (a link to another page, a closed notice, a cleared table) or cannot take the focus
 // here, or the heading had it: the new heading takes it, so screen readers say where the reader is and Tab goes on from there,
 // not from <body>.
 if((k.act||k.heading)&&document.activeElement===document.body)toHeading()
 const panel=k.first>=0&&k.key===viewKey()?app.querySelectorAll('section')[k.first]:null
 const moved=el&&k.top!==null&&app.contains(el)?el.getBoundingClientRect().top-k.top:panel?panel.getBoundingClientRect().top-k.edge:0
 if(Math.abs(moved)>1){
  // While the rest of the view is still going in, the page is made tall enough for the scroll that keeps the control in place.
  const short=pieces?scrollY+moved+innerHeight-document.documentElement.scrollHeight:0
  if(short>0)app.style.minHeight=app.offsetHeight+Math.ceil(short)+'px'
  quiet=performance.now()+300;scrollBy(0,moved)
 }
 if(again.length){
  app.offsetHeight
  again.forEach(d=>{d.classList.remove('still');if(!d.classList.length)d.removeAttribute('class')})
 }
}
// Brings a part of the page up to date in place. What did not change is not touched, so an opened section, a table
// scrolled sideways, the pointer's hover and a text selection elsewhere stay as they are, and the browser lays out
// only what is new. A part whose shape changed (a row more, another element) is replaced whole.
// moved: during a choice the reader made, what was put in anew ([new, old]) and the activity strips repainted ([strip]), for
// ease() and fly(). A chart that changed is put in whole there, so the new one can sweep in over the old one.
function morph(old,next,moved=null){
 if(old.nodeType===3&&next.nodeType===3){if(old.data!==next.data)old.data=next.data;return}
 if(old.isEqualNode(next))return
 const plot=old.nodeType===1&&old.classList.contains('plot')
 // A chart in the middle of its sweep (after a choice) is the page's own motion. A refresh that leaves the chart as it is
 // leaves the sweep alone. One that changes the chart ends the sweep first, so the chart is brought up to date at rest.
 if(plot&&old.sweep&&!moved){
  const twin=old.cloneNode(true)
  twin.classList.remove('sweep')
  twin.querySelector(':scope>.was')?.remove()
  twin.querySelectorAll('.flow').forEach(n=>n.remove())
  if(twin.isEqualNode(next))return
  old.sweep()
 }
 if(old.nodeType!==1||next.nodeType!==1||old.localName!==next.localName||old.namespaceURI!==next.namespaceURI||old.childNodes.length!==next.childNodes.length||old.dataset?.w!==next.dataset?.w||/^(select|input|textarea)$/.test(old.localName)||moved&&plot){
  old.replaceWith(next)
  moved?.push([next,old])
  return
 }
 if(moved&&old.classList.contains('tl-bar')&&old.getAttribute('style')!==next.getAttribute('style'))moved.push([old])
 // Whether a section is open is the reader's choice, not the page's.
 const kept=old.localName==='details'?'open':''
 // A marker on its way (glide()) keeps its class and its values: the page drawn after the press leaves it gliding.
 const gliding=old.classList.contains('glide')?GLIDE.map(k=>[k,old.style.getPropertyValue(k)]):null
 for(const a of [...old.attributes])if(a.name!==kept&&!next.hasAttribute(a.name))old.removeAttribute(a.name)
 for(const a of next.attributes)if(a.name!==kept&&old.getAttribute(a.name)!==a.value)old.setAttribute(a.name,a.value)
 if(gliding){old.classList.add('glide');for(const [k,v] of gliding)old.style.setProperty(k,v)}
 const kids=[...next.childNodes]
 ;[...old.childNodes].forEach((n,i)=>morph(n,kids[i],moved))
}
// A chart that changed after a choice (the days, line or bars, the host) changes in one motion: a single edge crosses it from
// the left, the new chart to its left, the chart being left still whole to its right. Nothing fades, so the chart is never dim
// or blank, and nothing pops in after the edge has passed. Each chart is a layer (.wipe; .slip inside .was for the one leaving)
// around the chart itself (.run); the layer moves one way and the chart in it exactly as far the other way, so the chart stands
// still and only the layer's edge travels. Transforms alone: the browser runs it off the main thread, at the screen's own frame rate.
// The two layers start together and share one length and one curve (as --t-sweep and --ease-sweep in the style sheet).
// was: the chart being left, already out of the page. Pressed again mid-sweep, it goes into the leaving layer as it is, its own
// sweep still running (a scripted animation keeps its place when its element moves), so a second edge follows the first.
const SWEEP={duration:460,easing:'cubic-bezier(.4,0,.2,1)',fill:'both'},ACROSS='calc(100% + var(--wl) + var(--wr))'
// A copy kept on the page only to be looked at answers to nothing: no names, no presses, no notes, no place in the tab order.
const disarm=el=>el.querySelectorAll('[id],[data-act],[data-hint],[tabindex]').forEach(x=>['id','data-act','data-hint','tabindex'].forEach(a=>x.removeAttribute(a)))
// The parts of a view against the ones on the page, when a choice left one out or brought one in (a host with nothing rented
// has no rentals panel): each part that stays is paired with its new self, so the page still changes where it is. null when
// too little stays for that (the view is laid in anew then).
// A part's own self has every class it has. Failing that, it is the next part of its kind (its tag and first two classes: a
// panel that is calm now and was not) that no later part of the view is the own self of.
const partKey=(n,most=9)=>n.nodeType===1?n.localName+'.'+[...n.classList].filter(c=>!/^(swap|mix|fade|draw|fx)$/.test(c)).slice(0,most).join('.'):'#'+n.nodeType
function match(now,next){
 const pairs=[],left=new Map()
 for(const n of next)left.set(partKey(n),(left.get(partKey(n))||0)+1)
 let i=0,kept=0
 for(const n of next){
  const k=partKey(n),kind=partKey(n,2)
  left.set(k,left.get(k)-1)
  let j=i
  while(j<now.length&&partKey(now[j])!==k)j++
  if(j===now.length)for(j=i;j<now.length&&(partKey(now[j],2)!==kind||left.get(partKey(now[j]))>0);)j++
  if(j===now.length){pairs.push([null,n]);continue}
  for(;i<j;i++)pairs.push([now[i],null])
  pairs.push([now[i++],n])
  if(n.nodeType===1)kept++
 }
 for(;i<now.length;i++)pairs.push([now[i],null])
 return kept*2>=next.filter(n=>n.nodeType===1).length?pairs:null
}
// A chart that changed after a choice (owner, 2026-12-18: smoother than the edge that crossed it): the line flows from the old
// shape into the new one, as in a trading app. The old line and the new are each read back from their chart (lineOf), sampled at
// the same 64 places across their width and drawn, frame by frame, between the two: points, baseline, the closed days and the
// paler part to today that follows them all move together on one curve. The amounts beside it and the dates under it cross-fade, the old
// points fade at once and the new ones come in as the line arrives. At the end the chart itself takes over the drawn line, the
// same shape. Pressed again meanwhile, the next flow starts from the line as it is at that moment.
// Bars, a change between line and bars, or a chart with no line: restyle() (the old marks fade, the new bars grow).
function sweep(el,was){
 const layer=el.querySelector(':scope>.wipe'),chart=layer?.firstElementChild
 // No chart to draw (no entries yet): what was there simply goes.
 if(!chart)return
 const old=was?.nodeType===1&&was.classList.contains('plot')&&was.firstElementChild?was:null
 const from=old&&(old.flowNow||lineOf(old)),to=lineOf(el)
 if(from&&to&&!chart.querySelector('.tick b')&&!old.querySelector('.tick b'))return flow(el,old,chart,from,to)
 return restyle(el,old,chart)
}
// A chart's line as the page drew it: its points (x and y in per cent of the plot), how far its closed days reach, and the
// baseline. What follows them is the paler stroke to today. null without a line.
function lineOf(plot){
 const svg=plot.querySelector('.run>svg:not(.flow)'),zero=parseFloat(svg?.dataset.zero),pts=[]
 if(!svg||!svg.querySelector('path')||!N(zero))return null
 let now=-1
 for(const t of plot.querySelectorAll('.run>.tick')){
  const i=t.querySelector(':scope>i')
  if(!i)continue
  const lo=parseFloat(t.style.left),w=parseFloat(t.style.width),cx=parseFloat(t.style.getPropertyValue('--cx')),y=parseFloat(i.style.top)
  if(![lo,w,cx,y].every(N))continue
  if(t.classList.contains('today'))now=pts.length
  pts.push([lo+w*cx/100,y])
 }
 if(!pts.length)return null
 return {at:samples(pts),zero,solid:solidShare(pts,now<0?pts.length:now)}
}
const FLOW_N=64
// The line at FLOW_N places evenly across it, on the curve the chart draws between two points (bend(): level at each point).
function samples(pts){
 const x0=pts[0][0],x1=pts.at(-1)[0],out=[]
 for(let k=0;k<FLOW_N;k++){
  const X=pts.length>1?x0+(x1-x0)*k/(FLOW_N-1):x0
  let j=0
  while(j<pts.length-2&&pts[j+1][0]<X)j++
  const [a,b]=pts[j],[c,d]=pts[Math.min(j+1,pts.length-1)]
  if(c<=a){out.push([X,b]);continue}
  // x(t) = a + (c-a)(1.5t - 1.5t² + t³), y(t) = b + (d-b)(3t² - 2t³): t found by halving.
  let lo=0,hi=1,t=.5
  for(let n=0;n<22;n++){t=(lo+hi)/2;const x=a+(c-a)*(1.5*t-1.5*t*t+t*t*t);if(x<X)lo=t;else hi=t}
  out.push([X,b+(d-b)*(3*t*t-2*t*t*t)])
 }
 return out
}
// How far along the line its solid part reaches (0 to 1).
const solidShare=(pts,lead)=>lead>=pts.length?1:lead<=0?0:pts.length>1?(pts[lead-1][0]-pts[0][0])/(pts.at(-1)[0]-pts[0][0]||1):1
const FLOW={duration:600,curve:[.4,0,.2,1]}
// A cubic-bezier easing as a function (the same curve as the page's other motions).
function easing([x1,y1,x2,y2]){
 return p=>{
  if(p<=0)return 0
  if(p>=1)return 1
  let lo=0,hi=1,t=p
  for(let n=0;n<24;n++){t=(lo+hi)/2;const x=3*(1-t)*(1-t)*t*x1+3*(1-t)*t*t*x2+t*t*t;if(x<p)lo=t;else hi=t}
  return 3*(1-t)*(1-t)*t*y1+3*(1-t)*t*t*y2+t*t*t
 }
}
const flowEase=easing(FLOW.curve)
function flow(el,old,chart,from,to){
 old?.sweep?.()
 el.sweep?.()
 const run=[],svg=chart.querySelector(':scope>svg'),NS='http://www.w3.org/2000/svg'
 // The old chart, out of the page: its points and labels fade where they were; its line is the drawn one now.
 let out=null
 if(old){
  out=document.createElement('div')
  const slip=document.createElement('div'),box=document.createElement('div')
  out.className='was';slip.className='slip';box.className='run'
  out.inert=true
  out.setAttribute('aria-hidden','true')
  box.append(...old.childNodes)
  // (old's own chart is inside its layer: the layer's contents are what was drawn.)
  const inner=box.querySelector(':scope>.wipe>.run')
  if(inner){box.replaceChildren(...inner.childNodes)}
  box.querySelectorAll('svg,.was').forEach(n=>n.remove())
  disarm(box)
  slip.append(box)
  out.append(slip)
  el.prepend(out)
  run.push(out.animate({opacity:[1,0]},{duration:220,easing:'ease-out',fill:'both'}))
 }
 // The drawn line, over the chart's own (hidden until the end).
 const pen=document.createElementNS(NS,'svg')
 pen.setAttribute('class','flow')
 pen.setAttribute('viewBox','0 0 700 180')
 pen.setAttribute('preserveAspectRatio','none')
 pen.setAttribute('aria-hidden','true')
 pen.innerHTML='<defs><linearGradient id="flowfade" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#53edc0" stop-opacity=".29"/><stop offset="1" stop-color="#53edc0" stop-opacity=".01"/></linearGradient></defs>'
  +'<path fill="url(#flowfade)"/><path fill="none" stroke="var(--mint)" stroke-width="2.5" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>'
  +`<path fill="url(#flowfade)" opacity="${PALE}"/><path fill="none" stroke="var(--mint)" stroke-opacity="${PALE}" stroke-width="2.5" vector-effect="non-scaling-stroke"/>`
 const [area,solid,under,pale]=pen.querySelectorAll('path')
 svg?.after(pen)
 if(svg)svg.style.opacity='0'
 const L=(a,b,e)=>a+(b-a)*e
 const draw=e=>{
  const at=from.at.map((p,k)=>[L(p[0],to.at[k][0],e),L(p[1],to.at[k][1],e)]),zero=L(from.zero,to.zero,e),share=L(from.solid,to.solid,e)
  el.flowNow={at,zero,solid:share}
  const cut=share*(FLOW_N-1),k=Math.floor(cut),f=cut-k,mid=k<FLOW_N-1?[L(at[k][0],at[k+1][0],f),L(at[k][1],at[k+1][1],f)]:at[k]
  const xy=p=>(p[0]*7).toFixed(2)+' '+(p[1]*1.8).toFixed(2)
  const head=[...at.slice(0,k+1),mid],tail=[mid,...at.slice(k+1)]
  const line=ps=>'M'+ps.map(xy).join(' L'),base=(zero*1.8).toFixed(2)
  const put=(stroke,fill,ps,on)=>{
   if(!on){stroke.removeAttribute('d');fill.removeAttribute('d');return}
   stroke.setAttribute('d',line(ps))
   fill.setAttribute('d',line(ps)+` L${(ps.at(-1)[0]*7).toFixed(2)} ${base} L${(ps[0][0]*7).toFixed(2)} ${base} Z`)
  }
  put(solid,area,head,share>0)
  put(pale,under,tail,share<1&&tail.length>1)
 }
 draw(0)
 // The amounts and dates come in as the old ones go; the points as the line arrives; the chart's own line at the very end.
 for(const n of chart.querySelectorAll(':scope>.gridline,:scope>.tick small'))run.push(n.animate({opacity:[0,1]},{duration:340,delay:90,easing:'ease-out',fill:'backwards'}))
 for(const n of chart.querySelectorAll(':scope>.tick>i'))run.push(n.animate({opacity:[0,1],transform:['translate(-50%,-50%) scale(.3)','translate(-50%,-50%)']},{duration:FLOW.duration*.38,delay:FLOW.duration*.62,easing:EASE,fill:'backwards'}))
 el.classList.add('sweep')
 const t0=performance.now()
 let frame=0
 const end=()=>{
  if(el.sweep!==end)return
  el.sweep=null
  cancelAnimationFrame(frame)
  el.flowNow=null
  pen.remove()
  out?.remove()
  if(svg)svg.style.opacity=''
  el.classList.remove('sweep')
  // Cut only what a new choice interrupts: a fade that has run its course is left to end by itself.
  run.forEach(a=>{if(a.playState!=='finished')a.cancel()})
 }
 const step=now=>{
  if(el.sweep!==end)return
  const p=Math.min(1,(now-t0)/FLOW.duration)
  draw(flowEase(p))
  if(p<1)frame=requestAnimationFrame(step)
  // The line has arrived: the chart's own takes its place once the last point has faded in, not a frame before.
  else Promise.all(run.map(a=>a.finished.catch(()=>{}))).then(end)
 }
 el.sweep=end
 frame=requestAnimationFrame(step)
 // A net under the frames (a tab put away stops them): the chart is whole again however the motion ended.
 setTimeout(end,FLOW.duration*3)
}
// A change of the chart's style (line ↔ bars, batch 2a): the grid, the labels and the plot's box stay as they are; the old marks
// fade out (120 ms) while the new ones come: bars grow from the baseline one after another, the line and its points fade and
// scale in. Transforms and opacity alone. A press mid-change ends the one before (el.sweep), like a sweep.
function restyle(el,was,chart){
 was?.sweep?.()
 el.sweep?.()
 const out=document.createElement('div'),box=document.createElement('div'),run=[]
 const labels=n=>[...n.querySelectorAll('.gridline span,.tick small')].map(x=>x.textContent).join('|')
 const same=!!was&&labels(was)===labels(chart)
 out.className='was'
 box.className='run'
 out.inert=true
 out.setAttribute('aria-hidden','true')
 if(was){
  box.append(...was.childNodes)
  const inner=box.querySelector(':scope>.wipe>.run')
  if(inner)box.replaceChildren(...inner.childNodes)
  box.querySelectorAll('.flow,.was').forEach(n=>n.remove())
  box.querySelectorAll(same?'.gridline,.tick small,.tick .tip':'.tick .tip').forEach(n=>n.remove())
 }
 disarm(box)
 const slip=document.createElement('div')
 slip.className='slip'
 slip.append(box)
 out.append(slip)
 el.prepend(out)
 if(!same)for(const n of chart.querySelectorAll(':scope>.gridline,:scope>.tick small'))run.push(n.animate({opacity:[0,1]},{duration:340,delay:90,easing:'ease-out',fill:'backwards'}))
 // (.sweep: the page's motion while it runs, as a sweep's, so new readings wait for it: astir().)
 el.classList.add('sweep')
 run.push(out.animate({opacity:[1,0]},{duration:same?120:220,easing:same?'linear':'ease-out',fill:'both'}))
 const bars=[...chart.querySelectorAll('.tick b')],dots=[...chart.querySelectorAll('.tick i')],svg=chart.querySelector('svg')
 const step=Math.min(24,260/Math.max(1,bars.length||dots.length))
 bars.forEach((b,i)=>run.push(b.animate({transform:['scaleY(0)','none']},{duration:420,delay:60+i*step,easing:EASE,fill:'backwards'})))
 if(svg)run.push(svg.animate({opacity:[0,1]},{duration:360,delay:60,easing:'ease-out',fill:'backwards'}))
 dots.forEach((d,i)=>run.push(d.animate({opacity:[0,1],transform:['translate(-50%,-50%) scale(.2)','translate(-50%,-50%)']},{duration:260,delay:120+i*step,easing:EASE,fill:'backwards'})))
 const end=()=>{
  if(el.sweep!==end)return
  el.sweep=null
  out.remove()
  el.classList.remove('sweep')
  run.forEach(a=>a.cancel())
 }
 el.sweep=end
 Promise.all(run.map(a=>a.finished)).then(end,end)
 setTimeout(end,1500)
}
// After a choice brought the page up to date in place, like an app: what kept its outline was changed where it is (its figures
// roll, its bars slide to their new size by slide() and its rings by their style rules), a chart that changed is swept in from
// the left over the one before (also inside a part that was put in whole), and an activity strip repaints from the left.
// Nothing is dimmed and nothing fades in late: where the parts are and how tall they are is fly()'s, on the same clock.
const EASE='cubic-bezier(.22,1,.36,1)'
// A market chart of another window: its lines move from where they were to where they are now, as the overview's chart does
// (owner, 2026-12-21: "the same animation as the overview page"; before that a sweep over a fading chart read as flicker).
// The scale and the prices at the ends are the new ones at once; the end points come in as the lines arrive. Where there is no
// line on one side (bars, or no chart before) the two are cross-faded, shortly, on one clock.
// A drawn path as MK_N places across its own width: [x, y] in the chart's own units. null when it holds no line.
const MK_N=280
function mkLine(d){
 if(!d)return null
 const pts=[];let x=0,y=0
 for(const [,c,rest] of d.matchAll(/([MLHVCZ])([^MLHVCZ]*)/g)){
  const v=rest.trim().split(/[ ,]+/).filter(Boolean).map(Number)
  if(c==='M'||c==='L'){x=v[0];y=v[1];pts.push([x,y])}
  else if(c==='H'){x=v[0];pts.push([x,y])}
  else if(c==='V'){y=v[0];pts.push([x,y])}
  else if(c==='C'){const [a,b,e,f,X,Y]=v;for(let q=1;q<=8;q++){const t=q/8,u=1-t;pts.push([u*u*u*x+3*u*u*t*a+3*u*t*t*e+t*t*t*X,u*u*u*y+3*u*u*t*b+3*u*t*t*f+t*t*t*Y])}x=X;y=Y}
 }
 if(pts.length<2||!pts.every(q=>N(q[0])&&N(q[1])))return null
 const x0=pts[0][0],x1=pts.at(-1)[0],out=[]
 if(!(x1>x0))return null
 let k=0
 for(let n=0;n<MK_N;n++){
  const X=x0+(x1-x0)*n/(MK_N-1)
  // (a step up or down: the level after it, as the eye reads the line)
  while(k<pts.length-2&&pts[k+1][0]<=X)k++
  const [a,b]=pts[k],[c,e]=pts[k+1]
  out.push([X,c>a?b+(e-b)*Math.min(1,Math.max(0,(X-a)/(c-a))):e])
 }
 return out
}
function grow(el,old){
 const box=el.firstElementChild,o={duration:200,easing:'linear',fill:'backwards'}
 if(still()||!box?.firstElementChild)return
 const plot=el.parentNode
 for(const g of plot.querySelectorAll(':scope>.mkwas'))g.remove()
 const ink=old?.nodeType===1?old.firstElementChild:null
 const of=(root,c)=>root?.querySelector('svg path.'+c)||null,line=n=>mkLine(n?.getAttribute('d'))
 const mid=of(box,'mid'),cheap=of(box,'cheap'),area=of(box,'area'),from=line(of(ink,'mid')),to=line(mid)
 if(from&&to){
  // The lines flow. The chart's own paths are the pen: each gets its real shape back at the end, or when another choice comes.
  const cFrom=line(of(ink,'cheap')),cTo=line(cheap),real=[mid,cheap,area].map(n=>n?.getAttribute('d'))
  const L=(a,b,e)=>a+(b-a)*e,at=(A,B,e)=>A.map((q,k)=>[L(q[0],B[k][0],e),L(q[1],B[k][1],e)])
  const path=ps=>'M'+ps.map(q=>q[0].toFixed(1)+' '+q[1].toFixed(2)).join('L')
  const run=[],t0=performance.now()
  if(cheap&&!(cFrom&&cTo))run.push(cheap.animate({opacity:[0,1]},{duration:FLOW.duration*.5,delay:FLOW.duration*.3,easing:'ease-out',fill:'backwards'}))
  for(const n of plot.querySelectorAll(':scope>.mkends>i'))run.push(n.animate({opacity:[0,1]},{duration:FLOW.duration*.38,delay:FLOW.duration*.62,easing:'ease-out',fill:'backwards'}))
  const draw=e=>{
   const m=at(from,to,e),c=cFrom&&cTo?at(cFrom,cTo,e):null
   mid.setAttribute('d',path(m))
   if(c)cheap.setAttribute('d',path(c))
   if(area)area.setAttribute('d',path(m)+(c?'L'+[...c].reverse().map(q=>q[0].toFixed(1)+' '+q[1].toFixed(2)).join('L'):`L${m.at(-1)[0].toFixed(1)} 100L${m[0][0].toFixed(1)} 100`)+'Z')
  }
  let frame=0
  const end=()=>{
   if(el.flow!==end)return
   el.flow=null
   cancelAnimationFrame(frame)
   ;[mid,cheap,area].forEach((n,k)=>{if(n&&real[k]!=null)n.setAttribute('d',real[k])})
  }
  const step=now=>{
   if(el.flow!==end)return
   if(!el.isConnected)return end()
   const q=Math.min(1,(now-t0)/FLOW.duration)
   if(q<1){draw(flowEase(q));frame=requestAnimationFrame(step)}else end()
  }
  el.flow=end
  draw(0)
  frame=requestAnimationFrame(step)
  // A net under the frames (a tab put away stops them): the chart is whole again however the motion ended.
  setTimeout(end,FLOW.duration*3)
  return
 }
 // The chart before stays where it was and fades as the new one comes: never an empty chart in between.
 if(ink){
  const was=document.createElement('div')
  was.className='mkdraw mkwas'
  was.inert=true
  was.setAttribute('aria-hidden','true')
  was.append(ink)
  el.before(was)
  const done=()=>was.remove()
  was.animate({opacity:[1,0]},o).finished.then(done,done)
  setTimeout(done,900)
 }
 el.animate({opacity:[0,1]},o)
}
function ease(moved){
 for(const [el,was] of moved){
  if(el.nodeType!==1)continue
  if(el.classList.contains('plot'))sweep(el,was)
  else if(el.dataset.w)grow(el,was)
  else if(el.classList.contains('tl-bar'))el.animate([{clipPath:'inset(0 100% 0 0 round 5px)'},{clipPath:'inset(0 0 0 0 round 5px)'}],{duration:420,easing:EASE})
  else{
   const old=was?.nodeType===1?was.querySelectorAll('.plot'):[]
   el.querySelectorAll('.plot').forEach((p,i)=>sweep(p,old[i]))
   const charts=was?.nodeType===1?was.querySelectorAll('[data-w]'):[]
   el.querySelectorAll('[data-w]').forEach((g,i)=>grow(g,charts[i]))
  }
 }
}
// ---- What a choice moves on the page ----
// A choice can make a part taller or shorter (the day's hosts table under the chart), bring one in or take one out (a host
// with nothing rented has no rentals panel), and so move everything under it. The page is laid out once, as it will be. Then
// every part goes from where it was seen to where it now is, on the sweep's clock and curve, by `translate` alone (off the
// main thread; `transform` stays free for the style sheet's own rules), so at every frame the page is a whole page: nothing
// lies over anything, nothing is cut off, nothing waits to appear.
//  · A part that only moved glides to its place.
//  · A part that became taller or shorter, came in or went has a foot that travels.
//    A panel that stays, with nothing in it that could reach past its foot meanwhile, stands still itself: for the while its
//    frame is drawn in two pieces (.fxs in the style sheet), the lower one moving. What stands still in it is not touched at
//    all, so its text is drawn exactly as at rest (text in a layer that moves is drawn a little thinner).
//    Any other such part is itself the window (a clip-path that is fixed in it): it starts off its place by as much as its
//    foot was, and all it holds moves back as far, so what it holds stands still while the foot uncovers or covers it. A
//    panel's frame would move with the window, so for the while ::before draws it standing still (.fx), and the panel's own
//    lower border is the foot.
//  · In a panel that stays, what moved glides too (the note under the chart, the ring beside it), and what came in or went
//    (the hosts table, a figure in the line under the bar) is uncovered or covered by its neighbour's edge as that moves.
// flight: the motion under way. A press during it reads where everything is seen at that moment (boxes()), ends it (land())
// and goes on from there. Whatever else draws ends it too.
let flight=null
// What moves was measured for the window as it was: a window made narrower or wider in the middle of the motion ends it at once
// (a part held where it was would stand where the page no longer is, and could make the page wider than the window). A window
// that only gets taller or shorter (a phone's address bar) leaves it alone.
let flightWidth=innerWidth
addEventListener('resize',()=>{if(innerWidth===flightWidth)return;flightWidth=innerWidth;if(flight)land()})
const FX={duration:SWEEP.duration,easing:SWEEP.easing,fill:'both'},FXVARS=['--fxw','--fxr','--fxl','--fxc','--fxi','--fxs','--fxh','--fxf']
function land(){
 const f=flight
 if(!f)return
 flight=null
 for(const a of f.run)a.cancel()
 for(const u of f.undo)u()
}
// A view's entrance is the style sheet's, by a class the next drawing takes off again: a press in the middle of it would
// show everything still coming in (a chart half drawn) whole at once. Scripted animations take the entrance over as it is,
// before anything is changed, and end with it. They stay with a chart where sweep() keeps the one being left, so that chart
// goes on drawing itself in, right of the new chart's edge.
function carry(){
 for(const a of $('#app').getAnimations({subtree:true})){
  const e=a.effect,el=e?.target,t=e?.getTiming()
  if(!a.animationName||!el||a.currentTime===null||a.playState==='finished'||t.iterations!==1||!el.closest('.swap,.mix,.fade,.draw'))continue
  el.animate(e.getKeyframes(),{duration:t.duration,delay:t.delay,easing:t.easing,fill:'backwards',pseudoElement:e.pseudoElement||undefined}).currentTime=a.currentTime
 }
}
// The bar above the page moves when the page is scrolled to keep the pressed control in place. On a phone the tabs in it are
// fixed to the window's foot, and a bar that is moved would take them along: there its name and its tools move, each alone.
function barParts(){
 const head=$('header'),nav=head?.querySelector('nav')
 return !head||!$('#notices')?[]:nav&&getComputedStyle(nav).position==='fixed'?[...head.querySelectorAll('.brand,.tools')]:[head]
}
// The page's parts from the top: that bar, its title, its notices, then the view's.
function tops(){
 const list=$('#notices'),out=barParts()
 for(let n=list?.previousElementSibling||list;n;n=n.nextElementSibling)if(!n.fxGhost)out.push(n)
 return out
}
// Where a part is seen now: its box, or what its window shows of it while its foot travels.
function seenBox(el){
 const r=el.getBoundingClientRect(),f=el.fx
 if(!f)return {x:r.left,y:r.top,w:r.width,h:r.height}
 const p=f.a?.effect.getComputedTiming().progress??1,e=f.e0+(f.e1-f.e0)*p
 return {x:r.left,y:f.stay?r.top:r.top-e,w:r.width,h:Math.max(0,r.height+e)}
}
// What is not looked into: a chart and a split bar move by themselves, a table or a list is one thing.
const oneThing=c=>c.children.length>12||c.matches('.plot,.sbar,.scroll,.todayhosts,.empty,table,details,ul,ol')
// A panel's frame as the style sheet draws it: its border's width, its corners, its border's colour, its ground. A panel in
// the middle of a motion is drawn by the pieces of .fx / .fxs, and has it in its --fx… values.
function chrome(el){
 if(el.fx)return FXVARS.slice(0,5).map(k=>el.style.getPropertyValue(k))
 const s=getComputedStyle(el)
 return [s.borderTopWidth,s.borderBottomLeftRadius,s.borderTopColor,s.backgroundColor,s.backgroundImage]
}
// Every part's box as it is seen now and, for the title and the panels near the screen (deep), where each thing in them is
// against its part, and each thing in those against its own. A part on its way out (a ghost) is one of them.
function boxes(){
 const map=new Map(),H=innerHeight
 for(const n of tops()){
  const b=seenBox(n)
  map.set(n,b)
  for(const p of n.matches('.duo,.pair')?n.children:[n]){
   const pb=p===n?b:seenBox(p)
   map.set(p,pb)
   if(p.matches('.panel'))pb.look=chrome(p)
   if(!p.matches('.panel,.title')||pb.y>2*H||pb.y+pb.h<-H)continue
   pb.deep=true
   for(const c of p.children){
    if(c.fxGhost)continue
    // A part being uncovered or covered by its own foot: its box is off its place by as much as what it holds is moved back.
    const r=c.getBoundingClientRect(),f=c.fxIn,off=f?f.i0+(f.i1-f.i0)*(f.a?.effect.getComputedTiming().progress??1):0,top=r.top+off
    map.set(c,{x:r.left-pb.x,y:top-pb.y,w:r.width,h:Math.max(0,r.height-off)})
    if(!oneThing(c))for(const g of c.children)if(!g.fxGhost){
     const q=g.getBoundingClientRect()
     map.set(g,{x:q.left-r.left,y:q.top-top,w:q.width,h:q.height})
     // The page's heading and its chips, each against the heading.
     if(g.classList.contains('heading'))for(const h of g.children)if(!h.fxGhost){const t=h.getBoundingClientRect();map.set(h,{x:t.left-q.left,y:t.top-q.top,w:t.width,h:t.height})}
    }
   }
  }
  // A row of panels is seen where its panels are (each may be on its own way).
  if(!n.fx&&n.matches('.duo,.pair')){
   const kids=[...n.children].map(p=>map.get(p)).filter(k=>k.w>0||k.h>0)
   if(kids.length){
    b.y=Math.min(...kids.map(k=>k.y))
    b.h=Math.max(...kids.map(k=>k.y+k.h))-b.y
   }
  }
 }
 for(const g of flight?.ghosts||[])if(g.el.isConnected){const b=seenBox(g.el);if(g.el.matches('.panel'))b.look=chrome(g.el);map.set(g.el,b)}
 return map
}
// was: boxes() before the choice. pairs: the page's parts from the top, [the one there before or null, its new self or null].
// swapped: what was put in whole, new → old.
// The page is read first, all of it, and only then written to: a class or a style set in between would make the next
// reading lay the page out again, once for every part. Then the classes and styles (todo), then the animations (go; first
// those of the frames' pieces, which need the styles worked out to find the piece: once for all of them, not once each).
function fly(was,pairs,swapped){
 const H=innerHeight,run=[],undo=[],ghosts=[],todo=[],go=[],app=$('#app'),ground=app.getBoundingClientRect()
 const before=el=>was.get(el)||was.get(swapped.get(el))
 const there=b=>!!b&&(b.w>0||b.h>0),far=(a,b)=>Math.abs(a)>1||Math.abs(b)>1,px=v=>v.toFixed(2)+'px'
 const solid=el=>!!el.firstElementChild&&[...el.childNodes].every(n=>n.nodeType!==3||!n.data.trim())
 // into: what is told the animation (a part's fx: where its foot is on the way is read from it).
 const move=(el,x0,y0,x1=0,y1=0,pseudo,into)=>go[pseudo?'unshift':'push'](()=>{
  const a=el.animate({translate:[px(x0)+' '+px(y0),px(x1)+' '+px(y1)]},pseudo?{...FX,pseudoElement:pseudo}:FX)
  run.push(a)
  if(into)into.a=a
 })
 const clip=(el,from,to)=>go.push(()=>run.push(el.animate({clipPath:[from,to]},FX)))
 const tag=(el,name)=>{todo.push(()=>el.classList.add(name));undo.push(()=>{el.classList.remove(name);if(!el.classList.length)el.removeAttribute('class')})}
 // What went is shown for the while where it was by the hidden part that took its place: out of the layout, holding what
 // the old one held. c0: where it was against host, the part it is in.
 const hold=(c,old,c0,host)=>{
  const css=`position:absolute;left:${px(c0.x-host.clientLeft)};top:${px(c0.y-host.clientTop)};width:${px(c0.w)};height:${px(c0.h)};margin:0;box-sizing:border-box`
  todo.push(()=>{
   c.hidden=false
   c.inert=true
   c.setAttribute('aria-hidden','true')
   c.style.cssText=css
   c.append(...old.childNodes)
   disarm(c)
   c.fxGhost=true
  })
  tag(c,'fx-ghost')
  tag(host,'fx-host')
  undo.push(()=>{c.replaceChildren();c.hidden=true;c.inert=false;c.fxGhost=false;c.removeAttribute('aria-hidden');c.removeAttribute('style')})
 }
 const holds=(g,old)=>!!old&&old.nodeType===1&&g.hidden&&!g.firstChild
 // What a part of a panel holds, side by side or one under another (the figures of a line): what stays glides to its place.
 // A figure that came in or went rides with the one before it and is uncovered or covered by the near edge of the next one
 // that stays, keeping its distance to it. With none after it, an edge crosses it from the left, as it does the chart.
 // (A clip-path here: these are a few words.)
 // by: the part itself is being uncovered from its top (it became taller), so all it holds starts that much lower in it,
 // which is where it stands.
 function row(c,q,by=0){
  // (A name kept for screen readers alone, a 1 px box out of the flow, is nothing anything rides with.)
  const list=[...c.children].filter(g=>!g.matches('.tabname')||getComputedStyle(g).position!=='absolute').map(g=>{
   const s=g.getBoundingClientRect(),g0=before(g),now=s.width>0||s.height>0,then=there(g0)
   // A piece that is wider or narrower than it was glides by the edge that moved less (one set against the right edge keeps
   // that edge): gliding by its left edge would push what it gained out of the panel for the while.
   const xl=now&&then?g0.x-(s.left-q.left):0,xr=xl+(now&&then?g0.w-s.width:0)
   return {g,s,g0,now,then,x:Math.abs(xr)<Math.abs(xl)?xr:xl,y:now&&then?g0.y-(s.top-q.top):0}
  })
  list.forEach((k,i)=>{
   const {g,s,g0}=k
   if(k.now&&k.then){
    if(far(k.x,k.y+by))move(g,k.x,k.y+by)
    // The heading's own row: its name glides, its chips come in or go (they are hidden and empty when not there).
    if(g.classList.contains('heading'))row(g,s)
    return
   }
   // (On a phone with all hosts shown the heading holds only the name for screen readers: 0 px wide. Its chips still come in
   // from the left or go so.)
   if(g.classList.contains('heading')&&g.isConnected){row(g,s);return}
   if(k.now===k.then)return
   const prev=list.slice(0,i).findLast(v=>v.now&&v.then),next=list.slice(i+1).find(v=>v.now&&v.then)
   const ax=prev?prev.x:0,ay=prev?prev.y:0
   if(k.now){
    if(next){
     const near=list.slice(i+1).find(v=>v.now),gx=Math.max(0,next.s.left-near.s.left),gy=Math.max(0,next.s.top-near.s.top)
     const cx=ax-next.x-gx,cy=ay-next.y-gy
     if(cx>1||cy>1)clip(g,`inset(-9px ${cx>1?px(cx):'-9px'} ${cy>1?px(cy):'-9px'} -9px)`,`inset(-9px ${cx>1?px(-gx):'-9px'} ${cy>1?px(-gy):'-9px'} -9px)`)
    }else if(!by)clip(g,'inset(-9px 100% -9px -9px)','inset(-9px -9px -9px -9px)')
    if(far(ax,ay+by))move(g,ax,ay+by)
   }else{
    const old=swapped.get(g)
    if(!holds(g,old))return
    if(next){
     const near=list.slice(i+1).find(v=>v.then),gx=Math.max(0,next.g0.x-near.g0.x),gy=Math.max(0,next.g0.y-near.g0.y)
     const cx=next.x-ax-gx,cy=next.y-ay-gy
     if(!(cx>1||cy>1))return
     hold(g,old,g0,c)
     clip(g,`inset(-9px ${cx>1?px(-gx):'-9px'} ${cy>1?px(-gy):'-9px'} -9px)`,`inset(-9px ${cx>1?px(cx):'-9px'} ${cy>1?px(cy):'-9px'} -9px)`)
    }else{
     hold(g,old,g0,c)
     clip(g,'inset(-9px -9px -9px -9px)','inset(-9px -9px -9px 100%)')
    }
    if(far(ax,ay))move(g,0,0,-ax,-ay)
   }
  })
 }
 // Inside a part that stays. b: its box before, r: its box now, foot: how far under its place its foot was, against its top.
 // safe: nothing in it can reach past its foot meanwhile (whatever became taller is uncovered by a window of its own).
 // The title is no window: it has no frame, and what grew in it (the heading's chips) comes in by its own edge from the left
 // (row()) while its parts glide.
 function inside(el,b,r,foot){
  const out=new Map(),open=el.classList.contains('title')
  out.safe=true
  const list=[...el.children].map(c=>{
   const q=c.getBoundingClientRect(),c0=before(c),now=q.width>0||q.height>0,then=there(c0)
   return {c,q,c0,now,then,x:now&&then?c0.x-(q.left-r.left):0,y:now&&then?c0.y-(q.top-r.top):0}
  })
  list.forEach((k,i)=>{
   const {c,q,c0}=k
   if(k.now&&k.then){
    // It became taller (or was still being uncovered when the choice came): its own foot uncovers it, from where that was,
    // so what is new in it never lies over the part after it. What it holds is looked at only when it is itself still the
    // same thing: that glides in it. Otherwise all of it stands where it now is.
    const more=q.height-c0.h,same=!oneThing(c)&&was.has(c)
    if(more>1&&solid(c)&&!open){
     if(same)row(c,q,more)
     out.set(c,{x:k.x,y0:k.y-more,y1:0,in:[more,0],rowed:same})
    }else{
     if(far(k.x,k.y))out.set(c,{x:k.x,y0:k.y,y1:0})
     if(same)row(c,q)
     if(more>1&&!open)out.safe=false
    }
    return
   }
   if(k.now===k.then)return
   // It came in or went: it rides with the part before it, and the part after it (or the panel's foot) uncovers or covers it.
   const prev=list.slice(0,i).findLast(v=>v.now&&v.then),next=list.slice(i+1).find(v=>v.now&&v.then),a=prev?prev.y:0,z=next?next.y:foot
   // In the title a line comes in or goes only on a phone (the page's name is for screen readers there: the heading's line has
   // something to show only with a host chosen). Coming in, it stands where it ends against the part after it, which the page
   // holds in place (the bar above moves away from it), and what it holds comes in from the left; going, what it held goes the
   // same way, where it was (the line itself is still there, empty). It never rises from behind the part after it.
   if(open&&c.isConnected&&!oneThing(c)){
    if(k.now)out.set(c,{x:0,y0:z,y1:0})
    row(c,q)
    return
   }
   if(k.now){
    if(a-z>1&&solid(c))out.set(c,{x:0,y0:z,y1:0,in:[a-z,0]})
    else{
     if(far(0,a))out.set(c,{x:0,y0:a,y1:0})
     if(q.height>1)out.safe=false
    }
   }else{
    const old=swapped.get(c)
    if(!(z-a>1)||!holds(c,old)||!solid(old))return
    hold(c,old,c0,el)
    out.set(c,{x:0,y0:0,y1:-z,in:[0,z-a]})
   }
  })
  return out
 }
 // One thing in a part. k: where it starts and ends against the part (none: it stands still). e0, e1: the window's own way,
 // taken back. in: what it holds moves against it in turn, so its own foot travels.
 const child=(c,k,e0,e1)=>{
  const x=k?k.x:0,y0=(k?k.y0:0)-e0,y1=(k?k.y1:0)-e1,f=k?.in?{a:null,i0:k.in[0],i1:k.in[1]}:null
  if(far(x,0)||far(y0,y1))move(c,x,y0,0,y1,'',f)
  if(f){
   tag(c,'fx-in')
   todo.push(()=>{c.fxIn=f})
   undo.push(()=>{c.fxIn=null})
   // (Asked when the page is written to: what stands in for a part that went is given what that held only then.)
   if(!k.rowed)todo.push(()=>{for(const g of c.children)move(g,0,f.i0,0,f.i1)})
  }
 }
 // One part. r: where the layout has it. (y0, h0): where and how tall it was seen. (y1, h1): where it ends.
 // b: its box before, when it is the same part as then: what is in it is moved too. look: a panel's frame as it was read
 // before the choice (a panel that left is no longer on the page to be read).
 function part(el,r,y0,h0,y1,h1,b,look){
  // Only what is on the screen, before or after, and not from further than two screens away.
  if(Math.max(y0+h0,y1+h1)<=0||Math.min(y0,y1)>=H||Math.abs(y1-y0)>2*H)return
  const panel=el.matches('.panel'),d0=y0-r.top,d1=y1-r.top
  // The foot travels: a panel's always; another part's when it gets taller (what it holds would lie over what is under it), comes or goes.
  const windowed=Math.abs(h1-h0)>1&&(panel||h1>h0||!h1||!h0)&&solid(el)
  if(!windowed&&!(h0&&h1))return
  const kids=b?.deep?inside(el,b,r,h0-h1):null
  const e0=h0-r.height,e1=h1-r.height,up=Math.max(0,e0,e1)
  const frame=!windowed||!panel?null:look||chrome(el),w=frame?parseFloat(frame[0])||0:0,round=frame?.[1],R=frame?parseFloat(round)||0:0
  // The lower piece of the frame: as tall as the foot's way and the corners, its top always behind the upper piece.
  const low=Math.abs(e0)+R+8,stands=windowed&&kids?.safe&&!e1&&(!panel||low<=Math.min(h0,h1)&&getComputedStyle(el,'::after').content==='none')
  if(!windowed||stands){
   if(far(d0,d1))move(el,0,d0,0,d1)
   kids?.forEach((k,c)=>child(c,k,0,0))
   if(!stands||!panel)return
  }
  const fx={a:null,e0,e1,stay:!!stands},vars=panel?[...frame,px(r.height-2*w),px(stands?Math.min(h0,h1)-R:Math.max(h0,h1,r.height)),px(low)]:[]
  todo.push(()=>{
   vars.forEach((v,i)=>el.style.setProperty(FXVARS[i],v))
   if(!stands)el.style.clipPath=panel?`inset(${px(-up)} 0 0 0 round 0 0 ${round} ${round})`:`inset(${px(-up-40)} -40px 0 -40px)`
   el.fx=fx
  })
  undo.push(()=>{
   for(const k of FXVARS)el.style.removeProperty(k)
   el.style.clipPath=''
   if(!el.getAttribute('style'))el.removeAttribute('style')
   el.fx=null
  })
  if(stands){
   tag(el,'fxs')
   // In its place, with the lower piece never reaching up to the corners: the band with the corners is a box under the panel
   // (.fx-cap), so the piece under its text is square (.fxc), and the text keeps its look.
   if(!far(d0,d1)&&low+R<=Math.min(h0,h1)){
    const cap=document.createElement('i')
    cap.className='fx-cap'
    cap.setAttribute('aria-hidden','true')
    // Never past the window's right edge, also for the moment a window made narrower takes to end the motion.
    cap.style.cssText=`left:${px(r.left+scrollX)};top:${px(r.top+scrollY)};width:min(${px(r.width)},calc(100% - ${px(r.left+scrollX)}));height:${px(R)}`
    vars.forEach((v,i)=>cap.style.setProperty(FXVARS[i],v))
    todo.push(()=>document.body.append(cap))
    undo.push(()=>cap.remove())
    tag(el,'fxc')
   }
   move(el,0,e0,0,0,'::before',fx)
   return
  }
  if(panel){
   tag(el,'fx')
   move(el,0,-e0,0,-e1,'::before')
  }
  move(el,0,d0+e0,0,d1+e1,'',fx)
  for(const c of el.children)child(c,kids?.get(c),e0,e1)
 }
 // The parts from the top: where each was seen (y0, h0) and where it is (y1, h1). One that came in starts under the part
 // above it, as tall as the part under it leaves room for (as a rule not at all), and one that went ends so.
 const rows=[]
 for(const [old,to] of pairs){
  const el=!to?old:old?.isConnected?old:to
  if(el?.nodeType!==1)continue
  const b=before(el),r=to?el.getBoundingClientRect():null
  if(r?!(r.width>0||r.height>0):!there(b)||b.h<=1||!solid(el))continue
  const v={el,r,b:there(b)?b:null,same:!!to&&was.has(el)}
  if(v.b){v.y0=v.b.y;v.h0=v.b.h}
  if(r){v.y1=r.top;v.h1=r.height}
  rows.push(v)
 }
 // (Also for the panels of a row one under another: their list starts with the row's own top as the part above.)
 const ends=(rows,i,v)=>{
  if(v.b&&v.r)return
  const above=rows[i-1],under=rows.slice(i+1).find(u=>u.b&&u.r)
  if(v.r){
   const lo=above?above.y0+above.h0+(above.b||above.h0?v.y1-above.y1-above.h1:0):null,hi=under?under.y0-(under.y1-v.y1-v.h1):null
   v.y0=lo??hi??v.y1
   v.h0=lo!==null&&hi!==null?Math.min(v.h1,Math.max(0,hi-lo)):0
  }else{
   const lo=above?above.y1+above.h1+(above.r||above.h1?v.y0-above.y0-above.h0:0):null,hi=under?under.y1-(under.y0-v.y0-v.h0):null
   v.y1=lo??hi??v.y0
   v.h1=lo!==null&&hi!==null?Math.min(v.h0,Math.max(0,hi-lo)):0
  }
 }
 rows.forEach((v,i)=>ends(rows,i,v))
 // A part that went is put back over the page where it was seen, out of the layout, and its foot comes up to its top.
 // next: what it was above, before which it goes on going if another choice comes meanwhile. Only one seen on its way (as
 // part() has it): one just under the window's foot can come up into it with the part above it.
 function away(v,next){
  const {el}=v
  if(Math.max(v.y0+v.h0,v.y1+v.h1)<=0||Math.min(v.y0,v.y1)>=H)return
  const css=`position:absolute;left:${px(v.b.x-ground.left-app.clientLeft)};top:${px(v.y0-ground.top-app.clientTop)};width:${px(v.b.w)};height:${px(v.h0)};margin:0;box-sizing:border-box`
  todo.push(()=>{
   el.classList.remove('swap','mix','fade')
   disarm(el)
   el.inert=true
   el.setAttribute('aria-hidden','true')
   el.classList.add('fx-ghost')
   el.fxGhost=true
   el.style.cssText=css
   app.append(el)
  })
  tag(app,'fx-host')
  undo.push(()=>el.remove())
  ghosts.push({el,next})
  part(el,{top:v.y0,height:v.h0},v.y0,v.h0,v.y1,v.h1,null,v.b.look)
 }
 // A row of panels one under another (on a phone) that was put in whole (a host chosen or let go): each panel in it is its
 // own part when each can be told by its kind and its heading, so one that stays glides from where it was, one that went is
 // covered as the ones under it come up, and one that came in is uncovered, as the page's own parts do. (As one part the row
 // would take its new height at once while what is under it glided up from where it was: a hole as tall as what went.)
 // false: nothing to pair, or not in the same order.
 function stack(v){
  const old=swapped.get(v.el)
  if(!old)return false
  const name=c=>partKey(c)+'|'+(c.querySelector('h2')?.textContent.trim()??''),now=[...v.el.children],then=[...old.children]
  const keys=now.map(name),olds=then.map(name)
  if(new Set(keys).size<keys.length||new Set(olds).size<olds.length||!keys.some(k=>olds.includes(k)))return false
  const list=[{y0:v.y0,h0:0,y1:v.y1,h1:0,b:true,r:true}]
  let j=0
  for(const c of now){
   const k=olds.indexOf(name(c))
   if(k>=0&&k<j)return false
   if(k>=0)for(;j<k;j++)list.push({el:then[j],b:was.get(then[j])})
   list.push({el:c,r:c.getBoundingClientRect(),b:k>=0?was.get(then[j++]):null})
  }
  for(;j<then.length;j++)list.push({el:then[j],b:was.get(then[j])})
  const parts=list.slice(1)
  if(parts.some(u=>u.b&&!there(u.b)||u.r&&!(u.r.width>0||u.r.height>0)))return false
  for(const u of parts){
   if(u.b){u.y0=u.b.y;u.h0=u.b.h}
   if(u.r){u.y1=u.r.top;u.h1=u.r.height}
  }
  list.forEach((u,i)=>{if(i)ends(list,i,u)})
  for(const u of parts){
   if(!u.r)away(u,v.el)
   else part(u.el,u.r,u.y0,u.h0,u.y1,u.h1,null,u.b?.look)
  }
  return true
 }
 rows.forEach((v,i)=>{
  const {el,r}=v
  if(!r)away(v,rows.slice(i+1).find(u=>u.r)?.el||null)
  else if(v.b&&el.matches('.duo,.pair')){
   // A row of panels: each panel's own foot travels. One that is new in the row (or all of them, when the row was put in
   // whole) starts as tall as the row was, where the panels in it stood side by side then and do now: each was as tall
   // as the row. Otherwise (one under another, on a phone) the row is one part.
   const kids=[...el.children].map(c=>({c,q:c.getBoundingClientRect(),b:before(c)}))
   const olds=(v.same?kids.map(k=>k.b):[...swapped.get(el)?.children||[]].map(c=>was.get(c))).filter(there)
   const line=olds.length>0&&olds.every(b=>Math.abs(b.y-v.y0)<2&&Math.abs(b.h-v.h0)<2)&&kids.every(k=>Math.abs(k.q.top-r.top)<2)
   if(!v.same&&!line){if(!stack(v))part(el,r,v.y0,v.h0,v.y1,v.h1,null)}
   else for(const {c,q,b} of kids){
    if(there(b))part(c,q,b.y,b.h,q.top,q.height,was.has(c)?b:null,b.look)
    else if(line&&(q.width>0||q.height>0))part(c,q,v.y0,v.h0,q.top,q.height,null)
   }
  }else part(el,r,v.y0,v.h0,v.y1,v.h1,v.same?v.b:null,v.b?.look)
 })
 for(const f of todo)f()
 for(const f of go)f()
 if(!run.length){undo.forEach(u=>u());return}
 const f=flight={run,undo,ghosts}
 run[0].finished.then(()=>{if(flight===f)land()},()=>{})
}
// After a choice, the parts of a bar on screen slide from where they were to their new size, as in an app. Each part moves and
// scales (a transform: the browser animates it without laying the page out again on every frame) and its words are scaled back
// by the inverse, so they never stretch: the part's edge uncovers them.
// The bar stays one strip all the way. Its parts start edge to edge where they were drawn and end edge to edge where they now lie,
// and every edge moves along the same eased progress, so each gap keeps its width throughout. A part that was not drawn starts
// as a sliver at its place in that line; the room of a part no longer drawn goes at once to the parts that stay, in proportion to
// their size (as it did when the sizes eased by themselves), and they slide on from there.
// A choice made while a bar still slides starts from where its parts were drawn at that moment (read before the change): the
// slide under way is stopped first, so where a part now lies is measured without it.
// A minute's refresh never slides: its bars take their new sizes at once.
// SLIVER: the width a new part starts at, as a share of its own. WORDS: the smallest scale a part's words are scaled back from
// (at most 20 times); a new part's words show once it is past it.
const SLIVER=.002,WORDS=.05
function slide(bars){
 for(const parts of bars)for(const [seg] of parts)for(const x of seg.getAnimations({subtree:true}))if(x.id==='slide')x.cancel()
 // Every new place is read after that in one go: a read between two animate() calls would restyle the page each time.
 const plans=bars.map(parts=>parts.map(([seg,a])=>[seg,a,seg.isConnected&&!seg.hidden?seg.getBoundingClientRect():null]))
 const time=ms('--t-draw')||360,curve=bezier(token('--ease-out'))
 for(const parts of plans){
  const was=parts.filter(([,a])=>a.width>0),now=parts.filter(([,,b])=>b?.width>0),kept=now.filter(([,a])=>a.width>0)
  if(!kept.length)continue
  // The line the parts start in: the bar as it was drawn, the parts drawn now in their order with the gap the bar now has.
  const from=Math.min(...was.map(([,a])=>a.left)),to=Math.max(...was.map(([,a])=>a.right))
  const gap=now.length>1?(now.at(-1)[2].right-now[0][2].left-sum(now,([,,b])=>b.width))/(now.length-1):0
  const grow=(to-from-gap*(now.length-1)-sum(now,([,a,b])=>a.width?0:b.width*SLIVER))/sum(kept,([,a])=>a.width)
  if(!(grow>0))continue
  let x=from
  const go=now.map(([seg,a,b])=>{
   const w=a.width?a.width*grow:b.width*SLIVER,dx=x-b.left
   x+=w+gap
   return {seg,dx,s0:w/b.width,fresh:!a.width,off:Math.abs(w-b.width)}
  }).filter(p=>Math.abs(p.dx)>=.5||p.off>=.5)
  if(!go.length)continue
  const at=steps(go.map(p=>p.s0),curve)
  for(const {seg,dx,s0,fresh} of go){
   const moves=[],words=[]
   for(const t of at){
    const p=eased(t,curve),s=s0+(1-s0)*p
    moves.push({offset:t,transformOrigin:'0 50%',transform:`translateX(${(dx*(1-p)).toFixed(2)}px) scaleX(${s.toFixed(5)})`})
    words.push({offset:t,transformOrigin:'0 50%',transform:`scaleX(${(1/Math.max(WORDS,s)).toFixed(4)})`,...fresh&&{opacity:s<WORDS?0:1}})
   }
   seg.animate(moves,{duration:time,id:'slide'})
   seg.firstElementChild?.animate(words,{duration:time,id:'slide'})
  }
 }
}
// The keyframe times of one bar's slide, shared by all its parts, so their edges meet at every keyframe and run straight between.
// They sit close enough for the words to stay true (within 0.25 %) between two of them: no part's scale changes by over 10 % from
// one to the next (counted from WORDS up, where its words show), and none are over 1/16 of the time apart.
function steps(scales,curve){
 const size=(t,s0)=>Math.max(WORDS,s0+(1-s0)*eased(t,curve)),far=(t,u)=>scales.some(s0=>Math.abs(Math.log(size(u,s0)/size(t,s0)))>Math.log(1.1))
 const at=[0]
 let t=0
 while(t<1){
  let lo=t,hi=Math.min(1,t+1/16)
  if(far(t,hi))for(let i=0;i<12;i++){const m=(lo+hi)/2;if(far(t,m))hi=m;else lo=m}
  else lo=hi
  t=lo>t?lo:hi
  at.push(t)
 }
 return at
}
// The four numbers of an ease curve token such as --ease-out (cubic-bezier(.22,1,.36,1), its value if the token cannot be read).
const bezier=v=>{const c=/cubic-bezier\(([^)]*)\)/.exec(v)?.[1].split(',').map(Number);return c?.length===4&&c.every(Number.isFinite)?c:[.22,1,.36,1]}
// Where an ease curve [x1,y1,x2,y2] is at time t from 0 to 1.
function eased(t,[x1,y1,x2,y2]){
 if(t>=1)return 1
 const at=(u,a,b)=>3*(1-u)**2*u*a+3*(1-u)*u*u*b+u**3
 let lo=0,hi=1,u=t
 for(let i=0;i<20;i++){u=(lo+hi)/2;if(at(u,x1,x2)<t)lo=u;else hi=u}
 return at(u,y1,y2)
}
const parts=html=>{const t=document.createElement('template');t.innerHTML=html;return [...t.content.childNodes]}
// Sets what an element holds, in place when the new content has the same outline as the old.
// moved: as in morph().
function fill(el,html,moved=null){
 const next=parts(html),now=[...el.childNodes]
 if(next.length===now.length)now.forEach((n,i)=>morph(n,next[i],moved))
 else el.replaceChildren(...next)
}
// A press is answered in two steps. At once: the chosen tab (or choice) is marked, its marker starts to glide, and that frame is
// shown. Then, in the next task after that frame, the page asked for is built. A slow device so shows the answer before the work.
// queued: what the second step still has to do. Whatever draws first (that step, a refresh, Back) does it, once.
let queued=null
// ---- What the signed-in page tells the service about itself ----
// An error it met (each once, five a visit at most), and how its switches ran: how many, the longest gap between two frames,
// the frames missed, the long frames, the screen's own frame time and the window's width. Sent every half hour and when the
// page is put away, never anything about the readings. The service writes it to its logs. The demo and local viewer send nothing.
const errorsTold=new Set(),feel={switches:0,worst:0,missed:0,long:0,frame:0}
let feelSent=0,watchStart=0,watchEnd=0,loop=0,active=0
function tell(body){
 if(!cloud)return Promise.resolve()
 try{return fetch('/api/report',{method:'POST',headers:{'Content-Type':'application/json','X-Stelux':'1'},body:JSON.stringify({...body,screen}),keepalive:true}).catch(()=>{})}
 catch{return Promise.resolve()}
}
function oops(what,where=''){
 const key=what+' '+where
 // After Sign out the page's parts are gone: what fails then is the leaving page, not a fault worth a report.
 if(!cloud||signedOut||errorsTold.has(key)||errorsTold.size>=5)return
 errorsTold.add(key)
 tell({kind:'error',what:String(what).slice(0,400),where:/^[\w.-]{0,40}(:\d{1,7}){0,2}$/.test(where)?where:''})
}
// The file, line and column of an error's first place in the page's own script, as the service takes it.
const placeOf=error=>(String(error?.stack||'').match(/([\w.-]+\.js)(?:\?[^:\s)]*)?:(\d+):(\d+)/)||[]).slice(1).join(':')
// Frames are timed only in the 700 ms after a press, so the page does no work for this the rest of the time. One loop at a time:
// a press while one runs makes it run on; the page going out of view ends it. The screen's own frame time comes from the presses
// themselves: the lower quarter of their gaps, never more than 16.7 ms, so a 120 Hz screen is judged by its own frames and a
// slow device that never reaches 60 still counts what it misses.
let gaps=[]
function settleGaps(){
 if(!gaps.length)return
 const s=[...gaps].sort((x,y)=>x-y),q=s[Math.floor(s.length/4)]
 if(s.length>=8&&q>=3)feel.frame=Math.min(feel.frame||16.7,q)
 const frame=feel.frame||16.7
 for(const g of gaps){feel.worst=Math.max(feel.worst,g);if(g>frame*1.5)feel.missed+=Math.round(g/frame)-1}
 gaps=[]
}
function watch(){
 feel.switches++
 watchEnd=performance.now()+700
 if(active||still())return
 const me=active=++loop
 watchStart=performance.now()
 let last=0
 const step=t=>{
  if(me!==active)return
  if(last)gaps.push(Math.min(t-last,5000))
  last=t
  if(t<watchEnd)requestAnimationFrame(step)
  else{active=0;settleGaps()}
 }
 requestAnimationFrame(step)
}
function feelSend(){
 if(!feel.switches||feelSent>=48)return Promise.resolve()
 feelSent++
 const sent=tell({kind:'timing',switches:feel.switches,worst:Math.round(feel.worst),missed:feel.missed,long:feel.long,frame:Math.round(feel.frame),width:innerWidth})
 Object.assign(feel,{switches:0,worst:0,missed:0,long:0})
 return sent
}
if(cloud){
 addEventListener('error',e=>oops(e.message||'error',String(e.filename||'').split('/').pop().split('?')[0]+':'+(e.lineno||0)+':'+(e.colno||0)))
 addEventListener('unhandledrejection',e=>oops('unhandled: '+(e.reason?.message||e.reason),placeOf(e.reason)))
 // Long frames (100 ms or more) count only when they fall in a press's window.
 try{new PerformanceObserver(l=>{feel.long+=l.getEntries().filter(x=>x.duration>=100&&x.startTime<watchEnd&&x.startTime+x.duration>watchStart).length}).observe({type:'long-animation-frame'})}catch{}
 setInterval(feelSend,1800000)
 document.addEventListener('visibilitychange',()=>{if(document.hidden){active=0;loop++;settleGaps();feelSend()}})
}
// The GPU cards after a choice in their filter, their order or their view: a card that stays glides from where it was to where
// it is now, and one that comes in rises into place, one after the other. Where each was is read before the page is drawn.
const cardsSeen=()=>still()?null:new Map([...document.querySelectorAll('.livecards [data-g]')].map(n=>[n.tagName+n.dataset.g,n.getBoundingClientRect()]))
function cardsMove(was){
 if(!was||still())return
 const now=[...document.querySelectorAll('.livecards [data-g]')].map(n=>[n,was.get(n.tagName+n.dataset.g),n.getBoundingClientRect()])
 let i=0
 for(const [n,a,b] of now){
  for(const x of n.getAnimations())if(x.id==='gcard')x.cancel()
  if(a&&a.width&&Math.abs(a.width-b.width)<2){
   const dx=a.left-b.left,dy=a.top-b.top
   if(Math.abs(dx)>1||Math.abs(dy)>1)n.animate({transform:[`translate(${dx}px,${dy}px)`,'none']},{duration:420,easing:EASE,id:'gcard'})
  }else n.animate({opacity:[0,1],transform:['translateY(10px) scale(.97)','none']},{duration:340,delay:Math.min(i++,10)*35,easing:EASE,fill:'backwards',id:'gcard'})
 }
}
function answer(lift,after){
 watch()
 const tab=$('nav .chosen'),from=tab?.getBoundingClientRect()
 hideNote()
 bar()
 const chosen=$('nav .chosen')
 if(tab&&chosen&&chosen!==tab)glide(chosen,from)
 const q=queued||{lift:false,after:[]}
 q.lift||=lift
 if(after)q.after.push(after)
 if(queued)return
 queued=q
 changing()
 // A hidden page draws no frames, so it draws now.
 if(document.hidden)return render()
 later(()=>{if(queued===q)render()})
}
function render(){
 if(signedOut)return
 if(resting){clearTimeout(resting);resting=0}
 const q=queued
 queued=null
 if(q?.lift)toTop()
 render1()
 gcKeep()
 ahead()
 changing()
 laid(()=>{gcKeep();for(const f of q?.after||[])f()})
}
function render1(){
 try{draw();fillChart()}
 catch(error){
  console.error(error)
  oops('draw: '+String(error?.message||error),placeOf(error))
  late=false
  pieces=null
  $('#app').style.minHeight=''
  drawn=painted=styled=''
  $('#app').innerHTML=`<section class="panel loader">${I('help',26)}<h1 tabindex="-1">${T('This page could not be drawn','这一页显示不出来')}</h1>
  <p>${T('The data did not match what this page expects. Reload the page. If it stays like this, the host readings need a look.','数据和页面预期的格式对不上。请重新加载页面；如果还是这样，需要检查主机上报的数据。')}</p>
  ${privateView?button('refresh',T('Retry','重试'),T('Retry now','立即重试'),'inspect'):''}</section>`
 }
}
// The current page's view, as HTML: everything below the title and the notices.
function page(){
 // Skip the local-time aside for viewers already on New York time.
 const days=series(),hour=screen==='tune'?review():'',at=hour==='13:00'?'':hour
 const todo=screen==='overview'?visible().flatMap(problems):[]
 let view=soloNote()+(screen==='overview'?`${payAlert()}${attention(todo)}${liveRentals()}<div class="duo">${earnings(days)}${fleet()}</div>
 <div class="spread sub"><h2>${T('Hosts','主机')} <small>${visible().length+(host<0?addedNodes().length:0)}</small></h2><div class="row sublinks">${cloud||sample?button('addhost',T('Add a host','添加主机'),I('plus',15)+T('Add a host','添加主机'),'link addlink'):''}${todo.some(p=>!away('p:'+p.host+':'+p.key))?'':logLink()}</div></div>
 <div class="pair hosts${evenHosts()?' even':''}">${visible().map(hostCard).join('')}${host<0?addedNodes().map(liumCard).join(''):''}</div>${hiddenNote()}`:
 screen==='manage'?manage(data.hosts[host]):
 screen==='earn'?payPanel(days)+idlePanel()+perCard(days)+payoutPanel():`${screen==='pulse'?liveCards()+activityStrip():''}${screen==='tune'?`<p class="explain">${T('Daily review at 13:00 ET'+(at?' ('+at+' your time)':'')+'. New leases only.','每天美东 13:00'+(at?'（本地时间 '+at+'）':' ')+'评估，仅调整新租约。')}</p>`:''}
 <div class="pair">${(screen==='pulse'?visible().filter(h=>h.cards.some(c=>pickCard(h,c))||!h.cards.length&&!picked()):visible()).map(screen==='tune'?pricing:activity).join('')}</div>${hiddenNote()}`)
 view+=`<footer>${I('shield',15)} ${privateView?canFix()?T('Read-only readings · Repairs need your confirmation · Refreshes every minute in use, every 2 minutes otherwise','只读读数 · 修复动作需确认 · 使用时每分钟自动更新，闲置时每 2 分钟'):T('Read only · Refreshes every minute in use, every 2 minutes otherwise','只读连接 · 使用时每分钟自动更新，闲置时每 2 分钟'):T('Fictional data · No live machines connected','模拟数据 · 未连接真实主机')} · ${T('Times in your zone','时间为本地时间')} (${zone()}) · <span class="nb build" title="${e(T('The build of this page. It is the same on every Stelux dashboard site once all of them are up to date.','本页的构建版本。各个 Stelux 看板站点都更新后，这里显示的应当相同。'))}">${T('Version','版本')} ${BUILD}</span> <span class="row foot-links">${button('help',T('About this dashboard','看板说明'),T('About this dashboard','看板说明'),'link')}<a class="link" href="${href()}">${T('Guide','教程')} ${I('arrow',14)}</a></span></footer>`
 return view
}
function draw(){
 finish()
 // A list still folding (P11) is read as it is seen, in case this drawing moves the page by fly() (takeFolds()).
 const mid=data&&!still()&&(folding.size||opening.size)?takeFolds():null
 settleFolds()
 settle()
 if(data){
  if(host>=data.hosts.length)host=-1
  // The host page needs a host that exists.
  if(screen==='manage'&&host<0){screen='overview';history.replaceState(null,'',address())}
  // The GPU monitor filters by model in place of the host menu: a host chosen on another page comes in as its model.
  if(screen==='pulse'&&host>-1){pick.host=new Set([hostText(data.hosts[host])]);host=-1;history.replaceState(null,'',address())}
  for(const n of pick.host)if(!data.hosts.some(h=>hostText(h)===n))pick.host.delete(n)
  // A model no host has any more is dropped.
  for(const md of pick.model)if(!data.hosts.some(h=>h.model===md))pick.model.delete(md)
  rate=priceNow()
  forget()
  heraldTell()
 }
 const before=held(),tab=$('nav .chosen'),from=tab?.getBoundingClientRect(),lead=$('#notices')?.nextElementSibling?.getBoundingClientRect()
 // The figures that may count up: those on screen, read here while the page is still laid out as it was last shown (so this
 // costs no layout of its own). None under an open sheet, and none when motion is reduced.
 const counting=data&&!still()&&!$('#modal').open?[...document.querySelectorAll('#app [data-n]')].filter(el=>{const r=el.getBoundingClientRect();return r.width>0&&r.bottom>0&&r.top<innerHeight}):[]
 // What changed: nothing but the readings (''), the page ('swap'), or a choice on the same page ('mix').
 const kind=before.key===drawn?'':drawn&&drawn.split(',')[0]===screen?'mix':'swap'
 // Before a choice changes the page in place, where each part of the bars on screen was, so it can slide from there (slide()).
 const bars=kind==='mix'&&data&&!still()?[...document.querySelectorAll('#app .sbar')].filter(b=>{const r=b.getBoundingClientRect();return r.width>0&&r.bottom>0&&r.top<innerHeight}).map(b=>[...b.children].map(s=>[s,s.getBoundingClientRect()])):[]
 late=false
 hideNote()
 bar()
 const chosen=$('nav .chosen')
 if(tab&&chosen&&chosen!==tab)glide(chosen,from)
 if(!data){
  land()
  drawn=painted=styled=''
  rise=0
  // Without readings this panel is the whole page, so its title is the page's heading.
  $('#app').innerHTML=failed?`<section class="panel loader">${I('help',26)}<h1 tabindex="-1">${cloud?odd?T('The dashboard service\'s answer cannot be read','看板服务的回复无法读取'):T('Cannot reach the dashboard service','连不上看板服务'):T('Local data unavailable','无法连接本机数据源')}</h1>
  <p>${cloud?odd?T('The service answered, but this page could not read the answer. It retries by itself while this page is open.','服务有回复，但这个页面读不懂。页面开着时会自动重试。'):T('Unable to refresh. It retries by itself while this page is open.','暂时无法刷新。页面开着时会自动重试。'):T('Reopen the dashboard from the local launcher, or use its local version. No demo values are substituted.','请从电脑上的专用启动入口重新打开，或使用本地版。连接失败时不展示示例读数。')}</p>
  ${button('refresh',T('Retry','重试'),T('Retry now','立即重试'),'inspect')}</section>`:skeleton()
  // The control in use (Retry, pressed from the keyboard) keeps the focus in the panel drawn again, or its heading takes it:
  // never <body>, where Tab would start over from the top.
  if(before.act||before.heading){const same=before.act?controls(before.act):[];(same[before.nth]||same[0])?.focus({preventScroll:true});if(document.activeElement===document.body)toHeading()}
  return
 }
 shown=data.time
 const view=page()
 const app=$('#app'),filter=$('#filter'),list=$('#notices')
 // The kind of the market chart (step lines, columns, curve) is such a choice as well: its charts are drawn in anew, with motion.
 // A choice on the same page (line or bars is one too: it is no part of the view's key, so what is open or scrolled stays
 // as it is across it). Where everything is seen is read now, before anything is changed: the title and the notices are part
 // of what may move the rest. So it is when the page is brought up to date while a choice's motion is still under way: that
 // goes on from where everything is. A motion under way ends here, and a view still coming in keeps coming in (carry()).
 const choice=kind!=='swap'&&(kind||styled&&styled!==style+'/'+mview)&&!still(),strays=[...flight?.ghosts||[]]
 let fresh=[],ghosted=false,was=choice||flight&&!kind&&!still()?mid?.seen||boxes():null,flown=null,swapped=null
 if(choice)carry()
 land()
 // fly() moves the page: a list folding open stops laying the page out and fly() uncovers it; one folding shut (it has its place
 // already, settleFolds()) goes on going as a part that went, before the hidden list that took its place.
 if(was&&mid){for(const end of [...opening.values()])end();for(const g of mid.going)if(g.next)strays.push(g)}
 if(filter&&list&&filter.dataset.menu===menu()){
  const now=[],piecewise=kind&&drawn&&!document.hidden,title=list.previousElementSibling
  for(let n=list.nextSibling;n;n=n.nextSibling)now.push(n)
  // What a choice puts in whole, new → old (morph()), the title's chips too.
  const moved=choice?[]:null
  fill($('.heading'),heading(),moved)
  const slot=$('.title .pmslot');if(slot){fill(slot,pmSlot(),moved);slot.classList.toggle('wide',wideSlot())}
  filter.hidden=screen==='pulse'
  fill(list,notices())
  // The same view as last time is brought up to date in place, and left alone when nothing in it changed.
  // Another view replaces it: the old one fades out over the new one, which eases in.
  if(kind||view!==painted){
   const next=parts(view)
   // New readings, and a choice on the same page (a period, a chart style, a host), change the page where it is when its outline
   // is the same. Only another page fades out and goes in anew.
   // A choice that leaves a part out or brings one in still does, part by part (match()).
   const pairs=kind==='swap'?null:next.length===now.length?now.map((n,i)=>[n,next[i]]):kind==='mix'?match(now,next):null
   if(pairs){
    const figures=counting.map(el=>[el,el.textContent])
    let at=list
    // New readings that bring the first problem, or take the last one away, fold the problem list open or shut (P11). A
    // choice the reader made moves the panels its own way (ease() and fly()), and so does a drawing that goes on with a choice's
    // motion (was): there a list that goes is a part that went, and one that comes is uncovered, both by fly().
    const folds=!moved&&!kind&&!still()&&!was
    for(const [old,to] of pairs){
     if(!to){old.remove();continue}
     if(!old){at.after(to);at=to;continue}
     if(folds&&listed(old)&&folded(to)){foldShut(old,to);at=old;continue}
     if(was&&listed(old)&&folded(to)){old.replaceWith(to);strays.push({el:old,next:to});at=to;continue}
     const opens=folds&&folded(old)&&listed(to)
     morph(old,to,moved)
     at=old.isConnected?old:to
     if(opens)foldOpen(at)
    }
    for(const [el,text] of figures)if(el.isConnected&&el.textContent!==text)roll(el,text,el.textContent)
    if(moved){ease(moved);slide(bars)}
    flown=[...barParts().map(n=>[n,n]),[title,title],[list,list],...pairs]
   }else{
    was=null
    // Taken before the old view leaves: for a moment the page would be only its header tall, and the scroll would drop to the top.
    if(piecewise)app.style.minHeight=app.offsetHeight+'px'
    if(kind&&drawn){fresh=next;ghosted=leave(now,lead,kind)}
    if(!ghosted)now.forEach(n=>n.remove())
    // A page or a choice the reader made goes in piece by piece. The first page, a refresh, or a page that is not shown, at once.
    if(piecewise)lay(next,list,ghosted||0,before,kind==='mix')
    else list.after(...next)
   }
  }else flown=[...barParts().map(n=>[n,n]),[title,title],[list,list],...now.map(n=>[n,n])]
  if(moved)swapped=new Map(moved.filter(m=>m[1]))
  filter.value=host
  filter.classList.toggle('on',host>-1)
  showStatus()
 }else{
  was=null
  app.innerHTML=top()+view
  if(kind)for(let n=$('#notices').nextSibling;n;n=n.nextSibling)fresh.push(n)
 }
 rise=0
 drawn=before.key
 painted=view
 styled=style+'/'+mview
 // An open Repair log follows the orders as they are sent and carried out, like the page under it.
 const log=$('#modal[open][data-kind="records"] .log')
 if(log)fill(log,repairLog())
 const bl=$('#modal[open][data-kind="bell"] .bells')
 if(bl)fill(bl,bellList())
 logNotes()
 // The overview's chart takes the room beside the GPU status card once for a window width (fillChart(), UX-13). The first
 // time is measured here, with the new view in place, before the reader's place is kept and before fly() reads where each
 // part went: a chart that changed its height after that would move under a motion already under way.
 fillChart()
 // The overview's day filter is measured with the new view in place (a row where it fits, else its button).
 fitDaysSoon()
 hostParts()
 // An open day menu stays under its button, which the redraw may have moved (or closes with it).
 if(pmOpen()){const b=pmAt.kind==='pool'&&pmAnchor();if(b)fill($('#pmenu'),poolPop(b));pmPlace()}
 // So are the bars' shares (inside a part, or in its legend entry): a legend entry that took a share would move the page.
 fitBars()
 laid(()=>restore(before))
 // What the choice moved, made taller or shorter, brought in or took out goes there from where it was seen (fly()), in step
 // with the chart's sweep. A part on its way out when the choice came goes on going, before the part it was above.
 if(was&&flown){
  for(const g of strays){
   if(!was.has(g.el))continue
   const i=flown.findIndex(p=>g.next&&(p[0]===g.next||p[1]===g.next))
   flown.splice(i<0?flown.length:i,0,[g.el,null])
  }
  fly(was,flown,swapped||new Map())
  if(mid)carried(mid)
 }
 // The entrance starts once the page is back in place, so its offset is never measured as a shift.
 // A new page eases in panel after panel. A choice on the same page only dissolves.
 // With the old view fading out on top, the new one waits a moment for it (a fade-through, as apps do), so the two are never
 // read over each other.
 let i=0
 for(const n of fresh)if(n.nodeType===1){
  n.classList.add(kind)
  if(ghosted)n.style.setProperty('--after','90ms')
  if(kind==='mix'&&!ghosted)n.classList.add('fade')
  if(kind==='swap')n.style.setProperty('--i',Math.min(i++,8))
 }
 warm()
}
function glossary(){
 const n=notes(),groups=[[labels().earn,['idle','pearlpay','extra','adj','recorded','alltime','net','est','split','even','hours','kwh']],
  [T('GPUs and the clock lock','显卡与锁频'),['pearl','standby','lock','clock','marker','guard','eligible','ask','created','release','pod','handoff']],
  [T('Electricity','耗电与电费'),['wall','rest','loss','tou','power','cardpower','leasepower']],
  [labels().tune,['range','replay','market','yesterday','morning','available','share','coverage','wait','waits']]]
 return `<h3>${T('What the terms mean','名词解释')}</h3>`+groups.map(([name,keys])=>`<h4>${name}</h4><dl>${keys.map(k=>`<dt>${e(n[k][0])}</dt><dd>${e(n[k][1])}</dd>`).join('')}</dl>`).join('')
}
// The sort-and-filter sheet of one column: sort either way, search the values, tick the ones to keep.
let filtering=null
function openColumn(id,i){
 const key=tableKeys[id],t=tableVals.get(key)
 if(!t)return
 const st=arranged.get(key),keep=st?.keep[i],col=t.values().map(v=>v[i]),numeric=figures(col)
 const counts=new Map();for(const v of col)counts.set(v,(counts.get(v)||0)+1)
 const items=ranked([...counts],x=>x[0],1,numeric)
 filtering={key,i,items:items.map(x=>x[0])}
 const on=d=>st?.by===i&&st.dir===d?' on':''
 modal(T('Sort and filter · ','排序和筛选 · ')+e(t.names[i]),`<div class="tfilter">
 <div class="row sorts">${button('tf-asc',T('Sort ascending','升序排列'),'↑ '+(numeric?T('Smallest first','从小到大'):T('A → Z','升序')),'doc'+on(1))}${button('tf-desc',T('Sort descending','降序排列'),'↓ '+(numeric?T('Largest first','从大到小'):T('Z → A','降序')),'doc'+on(-1))}</div>
 <input type="search" id="tf-search" placeholder="${T('Search','搜索')}" autocomplete="off" spellcheck="false" aria-label="${T('Search the values','搜索这一列的值')}">
 <label class="tf-all"><input type="checkbox" id="tf-all"${keep?'':' checked'}> ${T('Select all','全选')}</label>
 <div class="tf-list">${items.map(([v,n],j)=>`<label data-q="${e(v.toLowerCase())}"><input type="checkbox" value="${j}"${!keep||keep.has(v)?' checked':''}><span>${e(v)}</span><small>${n}</small></label>`).join('')}</div>
 <div class="row end">${button('tf-reset',T('Clear this column','清除这一列'),T('Clear','清除'),'link')}${button('tf-ok',T('Apply','确定'),T('Apply','确定'),'inspect')}</div></div>`)
 $('#tf-search')?.focus()
}
// A choice keeps the language it was made in, so a filter on translated words can be let go when the language changes.
function setArranged(key,st){
 if(st.by<0&&!Object.keys(st.keep).length)arranged.delete(key)
 else arranged.set(key,{...st,lng})
}
// opener: the control that opened the sheet now open, by its name and place on the page.
let closedAt=0,opener=null
// kind: what the sheet shows, for the sheets a refresh brings up to date while they are open ('records').
function addHostSheet(say=null,tone='green'){
 const a=data?.account,all=acctNodes(),fresh=all.filter(n=>n.st==null),added=all.filter(n=>n.st==='added'),hid=all.filter(n=>n.st==='hidden')
 const row=(n,acts)=>`<div class="bl"><span class="sign ${nodeTone(n)}">${I('plus',17)}</span><div class="what"><b>${e(nodeName(n))}</b><small>${nodeLine(n)}</small>
 <small class="when">${N(n.created)?T('On Lium since ','加入 Lium 于 ')+stamp(n.created,true):''}${n.label?' · '+e(n.label):''}</small></div><div class="acts">${acts}</div></div>`
 const head=(text,n)=>`<div class="spread bellhead"><h3>${text} <small>${n}</small></h3></div>`
 return `${say?`<p id="nodesay" class="sheetsay ${tone}" role="status" tabindex="-1">${I(tone==='green'?'tick':'info',16)}<span>${e(say)}</span></p>`:''}<div id="addbody"><p class="explain">${T('Machines in your Lium account that are not on the dashboard. Your hosts read the account\'s list every 3 minutes with the Lium key already on them; the dashboard service keeps no Lium key.','你 Lium 账户里还没加入看板的机器。现有主机每 3 分钟用自己已有的 Lium 令牌读一次账户列表，看板服务器不保存任何 Lium 密钥。')}${a&&N(a.at)?' '+T('Read ','读于 ')+stamp(a.at,true)+T('.','。'):''}</p>
 <div class="bells">${head(T('New','新机器'),fresh.length)}
 ${fresh.map(n=>row(n,button('addn '+n.h,T('Add this machine to the dashboard','把这台机器加入看板'),T('Add','加入看板'),'link')+button('hiden '+n.h,T('Do not offer this machine again','不再提示这台机器'),T('Hide','忽略'),'link'))).join('')||
  `<p class="bnone">${a?T('No new machine. Once one is registered on Lium it shows here within about 3 minutes.','没有新机器。新机器在 Lium 注册后，约 3 分钟内会出现在这里。'):T('No list from your hosts yet: it comes once their reporting program is updated.','还没有收到主机上报的账户列表：主机的上传程序更新后就会有。')}</p>`}
 ${added.length?head(T('Added · Lium readings only','已加入 · 只显示 Lium 信息'),added.length)+added.map(n=>row(n,button('setup '+n.h,T('Install monitoring on this machine','在这台机器上安装监控'),T('Install monitoring','安装监控'),'link')+button('undon '+n.h,T('Take this machine off the dashboard','把这台机器从看板移除'),T('Remove','移除'),'link'))).join(''):''}
 ${hid.length?head(T('Hidden','已忽略'),hid.length)+hid.map(n=>row(n,button('undon '+n.h,T('Offer this machine again','重新提示这台机器'),T('Show again','恢复'),'link'))).join(''):''}</div>
 <div class="idhead"><span id="t-node-name">${T('Or paste a node ID from Lium','或粘贴 Lium 上的节点 ID')}</span>${button('idhelp',T('How to find a machine\'s node ID on Lium','怎么在 Lium 上找到机器的节点 ID'),I('info',15)+T('How do I find the ID?','怎么找到节点 ID？'),'link idlink',` aria-expanded="${idHelp}" aria-controls="idhelp"`)}</div>
 ${idGuide()}
 <form id="nodeform" class="nodeform"><input id="t-node" aria-labelledby="t-node-name" autocomplete="off" spellcheck="false" maxlength="200" placeholder="${T('Node ID, or the address of its Lium page','节点 ID，或 Lium 节点页的地址')}">
 <button type="submit" class="doc green">${T('Add','加入看板')}</button></form>
 <p class="footnote">${T('This browser turns the ID into a digest before sending; the ID itself is not sent.','这个浏览器先把 ID 换成摘要再发送，ID 本身不会发出。')}</p></div>`
}
// How to find a node ID on Lium (owner, 2026-12-19: 「这里需要给出具体的解释如何获得ID，应该有个教程按钮点了以后会告诉用户如何做」): opened
// and closed in place by its button, and kept open while the sheet is drawn anew. The ID is the last part of the address of the
// machine's page on Lium (provider.lium.io/nodes/<ID>, checked 2026-12-19 against the account list's digests); the sample ID is made up.
let idHelp=false
function idGuide(){
 const step=(n,body)=>`<li><span class="num">${n}</span><div>${body}</div></li>`
 return `<div id="idhelp" class="idhelp"${idHelp?'':' hidden'}><h4>${T('Find the node ID on Lium','在 Lium 上找到节点 ID')}</h4><ol>
 ${step(1,`${T('Open Lium\'s provider site and sign in.','打开 Lium 服务商后台并登录。')} <a class="extlink" href="https://provider.lium.io" target="_blank" rel="noopener noreferrer">provider.lium.io ${I('arrow',12)}</a>`)}
 ${step(2,T('In the menu, open <b>Nodes</b>. Find this machine by its GPUs (for example 2× RTX 5070 Ti). Each machine in the list shows its <b>Node ID</b>, with your label for it underneath.','在菜单里打开 <b>Nodes</b>，按显卡型号和数量找到这台机器（比如 2× RTX 5070 Ti）。列表里每台机器都显示它的 <b>Node ID</b>，你给它起的名称在 ID 下面。'))}
 ${step(3,`${T('Or click the machine and look at the address bar: the part after <b>nodes/</b> is its node ID.','也可以点进这台机器，看浏览器地址栏：<b>nodes/</b> 后面那一串就是节点 ID。')}
  <div class="addrbar" aria-hidden="true">${I('lock',12)}<span>provider.lium.io/nodes/</span><mark>1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d</mark></div>
  <small>${T('It looks like this: 36 letters and digits in five groups (the one above is only an example).','样子像上面这样：36 个字母和数字，分五段（上面只是示例）。')}</small>`)}
 ${step(4,T('Copy the ID, or the whole address, paste it in the box below and press <b>Add</b>. The dashboard takes the ID out of an address by itself.','复制这串 ID 或整个地址，粘贴到下面的框里，点 <b>加入看板</b>。粘贴整个地址也可以，看板会自动取出 ID。'))}
 </ol><p class="idtip">${I('info',14)}<span>${T('Usually you need no ID: a machine newly registered on Lium shows under New above within about 3 minutes. If it is not under Nodes on Lium either, it is not registered there yet: register it first with Lium\'s own steps.','通常不需要手动粘贴：新机器在 Lium 注册后约 3 分钟内会自动出现在上面的「新机器」里。如果 Lium 的 Nodes 里也没有这台机器，说明它还没在 Lium 注册，请先按 Lium 的步骤注册。')} <a class="extlink" href="https://docs.lium.io/providers/nodes/quickstart" target="_blank" rel="noopener noreferrer">${T('Lium: add a node','Lium 文档：添加节点')} ${I('arrow',12)}</a></span></p></div>`
}
// ---- Installing monitoring on a machine (owner, 2026-12-19: 「…然后点击后添加，然后根据级简的流程添加机器监控」) ----
// The command holds a code the service gives out once and keeps only as a digest, so it lives in this page's memory only: a
// reload asks for a new one (the old one stops working). The machine's steps (installer fetched, registered, first readings)
// come with each answer (install); while the sheet is open and the machine has not reported yet the page asks every 5 s.
const FLEET='https://gpu.stelux.ai'
let setupNow=null,setupAsk=null,setupCopied=0,setupTick=0,demoInstall=null,setupLead=''
const setupOpen=()=>{const m=$('#modal');return !!m?.open&&m.dataset.kind==='setup'}
const setupFor=h=>h&&data?.install?.node===h?data.install:null
function installWatch(){return setupOpen()&&!!setupNow&&!setupFor(setupNow.h)?.done}
const setupCmd=code=>`curl -fsSL ${FLEET}/s/${code} | sudo bash`
const setupWhy=()=>({not_linux:T('This machine is not Linux. Nothing was changed.','这台机器不是 Linux，没有任何改动。'),
 no_systemd:T('This machine has no systemd, which takes the readings every minute. Nothing was changed.','这台机器没有 systemd（用来每分钟读取一次），没有任何改动。'),
 no_python:T('Python 3.9 or newer is needed: sudo apt install python3. Then run the same command again.','需要 Python 3.9 或更新版本：sudo apt install python3，然后重新运行同一条命令。'),
 no_driver:T('nvidia-smi was not found: install the NVIDIA driver first, then run the same command again.','没找到 nvidia-smi：请先安装 NVIDIA 驱动，再重新运行同一条命令。'),
 no_gpu:T('The NVIDIA driver lists no GPU. Check the cards and the driver.','NVIDIA 驱动没有列出显卡，请检查显卡和驱动。'),
 full_host:T('This machine already reports to the dashboard with the full programs. Nothing was changed.','这台机器已经用完整程序在向看板上报，没有任何改动。'),
 network:T('The machine could not reach the dashboard. Check its network and run the same command again.','这台机器连不上看板。请检查网络，再重新运行同一条命令。'),
 answer:T('The machine could not read the dashboard\'s answer. Run the same command again in a minute.','这台机器读不懂看板的回答，请一分钟后重新运行同一条命令。'),
 disk:T('Files could not be written on the machine (disk full or read-only).','无法在这台机器上写入文件（磁盘已满或只读）。'),
 systemd:T('systemd did not start the timer on the machine.','这台机器上的 systemd 没有启动计时器。'),
 first_run:T('Installed, but the first reading did not go through. The machine tries again every minute; on it, journalctl -u stelux-fleet -n 20 shows why.','已安装，但第一次上传没有成功。机器每分钟会自动重试；在机器上运行 journalctl -u stelux-fleet -n 20 可以看到原因。')})
const setupErr=()=>({reader:T('This sign-in can view only.','此登录只能查看。'),gone:T('Your hosts have not listed this machine in the last 3 minutes. Try again shortly.','主机最近 3 分钟读到的账户列表里没有这台机器，请稍后再试。'),
 full:T('The dashboard has room for six hosts, and they are all taken.','看板最多 6 台主机，已经满了。'),busy:T('Too many requests. Try again in a minute.','操作太频繁，请一分钟后再试。'),
 net:T('The command could not be made. Check the connection and try again.','没能生成命令，请检查网络后重试。')})
// Step 2's help (owner, 2026-12-20: 「第二步应该有一个 how 的按钮…图文或者视频动画教程…或者直接点击就全自动输入」): a guide
// with a short animation of a terminal doing it, and a quicker way from the reader's own computer: with the machine's address and
// sign-in name the page writes ONE line (ssh into the machine and run step 1's command there) to paste into the computer's own
// terminal, or a Windows file that does the same on a double-click. A web page cannot run anything on a computer by itself: the
// reader runs the line or the file, and types the machine's password into it. Address and name stay in this page (the name and
// port are kept in this browser for next time); nothing of them is sent anywhere.
let setupHow=false,howMode='pc',sshCopied=0
const sshKept=(()=>{try{const v=JSON.parse(localStorage.getItem('stelux-ssh')||'{}');return {user:typeof v.user==='string'?v.user:'',port:typeof v.port==='string'?v.port:''}}catch{return {user:'',port:''}}})()
const sshAt={host:'',user:sshKept.user,port:sshKept.port}
const sshOk=()=>/^[A-Za-z0-9][A-Za-z0-9.:_-]{0,252}$/.test(sshAt.host)&&/^[a-z_][a-z0-9._-]{0,31}$/.test(sshAt.user)&&(!sshAt.port||/^\d{1,5}$/.test(sshAt.port)&&+sshAt.port>0&&+sshAt.port<65536)
const sshLine=code=>`ssh -t${sshAt.port&&sshAt.port!=='22'?' -p '+sshAt.port:''} ${sshAt.user}@${sshAt.host} "curl -fsSL ${FLEET}/s/${code} | ${sshAt.user==='root'?'bash':'sudo bash'}"`
function sshOut(code){
 if(!sshOk())return `<small class="sshwait">${T('Fill in the address and the sign-in name: the line to paste shows here.','填好地址和登录名后，这里会出现要粘贴的那一行。')}</small>`
 const copied=sshCopied>0&&Date.now()-sshCopied<4000
 return `<div class="cmdbox slim"><code dir="ltr" translate="no">${e(sshLine(code))}</code>${button('sshcopy',T('Copy the line for my computer','复制到我的电脑运行'),copied?I('tick',15)+T('Copied','已复制'):I('copy',15)+T('Copy','复制'),'inspect primary'+(copied?' done':''))}</div>
 <div class="sshacts">${button('sshfile',T('Download a file that runs it on Windows (double-click it)','下载 Windows 一键运行文件（双击运行）'),I('download',15)+T('Windows one-click file','Windows 一键运行文件'),'inspect')}<small>${T('Paste the line into Terminal (Windows: Win+X → Terminal; Mac: Terminal) and press Enter, or double-click the downloaded file. Then type the machine\'s password: nothing shows while you type.','把这一行粘贴到终端（Windows：Win+X → 终端；Mac：「终端」App）按回车，或双击下载的文件。然后输入这台机器的密码：输入时不显示任何字符，这是正常的。')}</small></div>`
}
function sshBlock(code){
 const f=(id,label,v,ph,more='')=>`<label><span>${label}</span><input id="${id}" value="${e(v)}" placeholder="${e(ph)}" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false"${more}></label>`
 return `<details class="sshrun"${sshAt.host?' open':''}><summary>${I('bolt',15)}<span>${T('Quicker: run it from my own computer','更简单：从我自己的电脑一键运行')}</span></summary>
 <div id="sshform" class="sshform">${f('ssh-host',T('Machine address','机器地址'),sshAt.host,'10.0.0.25',' inputmode="url"')}${f('ssh-user',T('Sign-in name','登录名'),sshAt.user,'ubuntu')}${f('ssh-port',T('SSH port','SSH 端口'),sshAt.port,'22',' inputmode="numeric" class="port"')}</div>
 <div id="sshout">${sshOut(code)}</div></details>`
}
const HOW_CMD='curl -fsSL https://gpu.stelux.ai/s/abcd2345 | sudo bash'
function howTerm(){
 const pc=howMode==='pc',line=pc?'ssh -t ubuntu@10.0.0.25 "'+HOW_CMD+'"':HOW_CMD,prompt=pc?'PS C:\\>':'ubuntu@rig:~$'
 const rows=[[prompt,line,'type'],['',pc?"ubuntu@10.0.0.25's password: ":'[sudo] password for ubuntu: ','pw'],...pc?[['','[sudo] password for ubuntu: ','pw']]:[],
  ['','Stelux AI · installing the dashboard\'s monitoring…','out'],['','✓ registered with the dashboard','ok'],['','✓ first GPU readings sent · done','ok']]
 return `<div class="howterm${pc?' pc':''}" role="img" aria-label="${e(T('An example of the terminal while it runs (made-up address and code)','运行时终端的样子（地址和代码为示例）'))}"><div class="tbar"><i></i><i></i><i></i><span>${pc?T('Terminal on your computer','你电脑上的终端'):T('Terminal on the machine','机器上的终端')}</span></div>
 <div class="tbody">${rows.map(([p,t,k],n)=>`<div class="trow ${k}" style="--n:${n}">${p?`<b>${e(p)}</b> `:''}<span>${e(t)}</span>${k==='pw'?'<i class="key" aria-hidden="true"></i>':''}</div>`).join('')}</div></div>`
}
function howGuide(){
 const pc=howMode==='pc',step=(n,b,t)=>`<li><span class="hn">${n}</span><div><b>${b}</b>${t?`<small>${t}</small>`:''}</div></li>`
 const pcSteps=[
  step(1,T('Find the machine\'s address and sign-in name','找到机器地址和登录名'),T('The address is the IP you use to reach the machine (on a home network it usually starts with 10, 172 or 192.168; on the machine, hostname -I shows it). The sign-in name is the user you log in with, for example ubuntu or root.','地址就是你平时连这台机器用的 IP（家里局域网一般以 10、172 或 192.168 开头；在机器上运行 hostname -I 可以看到）。登录名是你登录这台机器的用户名，比如 ubuntu 或 root。')),
  step(2,T('Fill them in below and press Copy','在下面填好，点「复制」'),T('The page puts step 1\'s command inside one line for your own computer.','页面会把第 1 步的命令放进一行，给你自己的电脑用。')),
  step(3,T('Open Terminal on your computer','在你的电脑上打开终端'),T('Windows: press Win+X and choose Terminal (or PowerShell). Mac: press ⌘+Space, type Terminal, press Enter.','Windows：按 Win+X，选「终端」（或 PowerShell）。Mac：按 ⌘+空格，输入「终端」后回车。')),
  step(4,T('Paste and press Enter','粘贴并回车'),T('Windows: right-click in the window. Mac: ⌘V. The first time it may ask "Are you sure you want to continue connecting?": type yes and press Enter.','Windows：在窗口里点右键就是粘贴。Mac：⌘V。第一次连接可能问 "Are you sure you want to continue connecting?"，输入 yes 回车。')),
  step(5,T('Type the machine\'s password','输入机器的密码'),T('Nothing shows while you type: that is normal. It may ask twice (once to sign in, once for sudo).','输入时屏幕上不显示任何字符，这是正常的。可能会问两次（登录一次、sudo 一次）。')),
  step(6,T('Wait about a minute','等大约 1 分钟'),T('Step 3 here ticks by itself. Then close the window.','这里的第 3 步会自动打勾，之后关掉窗口即可。'))]
 const mSteps=[
  step(1,T('Sign in on the machine itself','在机器上直接登录'),T('With a screen and keyboard attached, or through a console you already use for it.','接上显示器和键盘，或者用你平时管理它的控制台。')),
  step(2,T('Open a terminal','打开终端'),T('Ubuntu desktop: Ctrl+Alt+T. Without a desktop the screen is already a terminal.','Ubuntu 桌面：按 Ctrl+Alt+T。没有桌面的机器，屏幕本身就是终端。')),
  step(3,T('Type step 1\'s command exactly and press Enter','照着输入第 1 步的命令并回车'),T('It is short on purpose; check the code letter by letter. Typing it by hand is slower than the way from your computer.','命令特意做得很短，注意代码逐个字母对照。手动输入比「从我的电脑」慢。')),
  step(4,T('Type the machine\'s password, wait about a minute','输入密码，等大约 1 分钟'),T('Nothing shows while you type. Step 3 here ticks by itself.','输入时不显示字符。这里的第 3 步会自动打勾。'))]
 return `<div id="howguide" class="howguide" data-mode="${howMode}" data-lang="${lng}"><div class="toggle howmode" role="group" aria-label="${e(T('Where you run it','在哪里运行'))}">${button('howpc',T('From my computer (SSH)','从我的电脑（SSH）'),T('From my computer','从我的电脑'),pc?'on':'',pressed(pc))}${button('howrig',T('On the machine itself','在机器上直接操作'),T('On the machine','在机器上'),pc?'':'on',pressed(!pc))}</div>
 ${howTerm()}<ol class="howsteps">${(pc?pcSteps:mSteps).join('')}</ol>
 <p class="hownote">${I('shield',14)}<span>${T('The dashboard never sees the machine\'s password or address; your terminal talks to the machine directly.','看板不会看到机器的密码和地址：是你的终端直接连这台机器。')}</span></p></div>`
}
function setupSheet(){
 const h=setupNow?.h,n=acctNodes().find(x=>x.h===h)||data?.hosts?.find(x=>x.node===h)?.lium_node,s=setupFor(h),now=Date.now()/1000
 const name=n?nodeName(n):T('This machine','这台机器'),left=setupNow?.exp?Math.max(0,Math.ceil((setupNow.exp-now)/60)):0,code=setupNow?.code
 const done=!!s?.done,fail=s?.fail&&!done?setupWhy()[s.fail]||T('The install stopped.','安装停止了。'):null
 const item=(state,text)=>`<li class="${state}"><span class="sdot" aria-hidden="true">${state==='ok'?I('tick',12):state==='bad'?I('alert',12):''}</span><span>${text}</span></li>`
 const copied=setupCopied>0&&Date.now()-setupCopied<4000,uncopied=setupCopied<0&&Date.now()+setupCopied<6000
 const first=!code?setupAsk||!setupNow?.err?`<p class="cmdwait">${T('Making the command…','正在生成安装命令…')}</p>`:`<p class="sheetsay orange">${I('info',16)}<span>${setupErr()[setupNow.err]||setupErr().net}</span></p>${button('setupnew',T('Make the command again','重新生成命令'),T('Try again','重试'),'doc')}`
  :left<=0?`<p class="sheetsay gray">${I('info',16)}<span>${T('This command has run out. Make a new one.','这条命令已过期，请生成新的。')}</span></p>${button('setupnew',T('Make a new command','生成新命令'),T('New command','生成新命令'),'inspect primary')}`
  :`<div class="cmdbox"><code id="setupcmd" tabindex="0" dir="ltr" translate="no">${e(setupCmd(code))}</code>${button('setupcopy',T('Copy the command','复制命令'),copied?I('tick',15)+T('Copied','已复制'):I('copy',15)+T('Copy','复制'),'inspect primary'+(copied?' done':''))}</div>
  ${uncopied?`<p class="sheetsay orange">${I('info',16)}<span>${T('Could not copy. Select the command and copy it by hand.','没能复制，请手动选中命令再复制。')}</span></p>`:''}
  <small class="cmdnote">${T(`Works for ${left} more minutes, on this machine only.`,`${left} 分钟内有效，只能用在这台机器上。`)} ${button('setupnew',T('Make a new command (the old one stops working)','生成新命令（旧的会失效）'),T('New command','换一条'),'link')}</small>`
 const steps=done?'':`<ol class="setupsteps">
  <li><span class="num">1</span><div><b>${T('Copy this command','复制这条命令')}</b>${first}</div></li>
  <li><span class="num">2</span><div><b class="howhead">${T('Run it on the machine','在这台机器上运行')} ${button('setuphow',T('How to do it, step by step','一步一步怎么做'),I('help',14)+T('How?','怎么做？'),'link howbtn'+(setupHow?' on':''),` aria-expanded="${setupHow}" aria-controls="howguide"`)}</b><small>${T('Sign in to the machine (SSH, or its own screen and keyboard), paste the command and press Enter. When it asks for a password, it is the machine\'s own sign-in password. It takes about a minute.','登录这台机器（用 SSH，或接上屏幕键盘），粘贴命令后按回车。提示输入密码时，输入这台机器自己的登录密码。大约 1 分钟完成。')}</small>${setupHow?howGuide():''}${code&&left>0?sshBlock(code):''}</div></li>
  <li><span class="num">3</span><div><b>${T('The dashboard sees it by itself','看板会自动检测')}</b><ul class="progress" aria-live="polite">
   ${item(s?.got?'ok':fail&&!s?.got?'bad':'now',s?.got?T('The machine fetched the installer','这台机器已下载安装程序'):T('Waiting for the machine to run the command…','等待这台机器运行命令…'))}
   ${item(s?.enr?'ok':s?.got&&!fail?'now':'wait',T('The machine is registered with the dashboard','这台机器已在看板登记'))}
   ${item(done?'ok':s?.enr&&!fail?'now':'wait',T('First GPU readings received','收到第一份显卡读数'))}
   ${fail?item('bad',fail):''}</ul></div></li></ol>`
 return `<div id="setupbody">${setupLead&&!done?`<p class="sheetsay green" role="status">${I('tick',16)}<span>${e(setupLead)} ${T('Next: install monitoring on it, for power, electricity and GPU readings.','下一步：在这台机器上安装监控，就能看到功耗、电费和显卡读数。')}</span></p>`:''}<p class="explain"><b>${e(name)}</b>${n?' · '+nodeLine(n):''}</p>
 ${done?`<div class="setupdone" role="status">${I('tick',22)}<div><b>${T('Done.','完成。')}</b> ${e(name)}${T(' is on the dashboard now, with GPU readings every minute.',' 已加入看板，每分钟更新一次显卡读数。')}</div></div>
  <div class="row setupacts">${button('setupshow',T('Show this host','查看这台主机'),T('Show this host','查看这台主机'),'inspect primary')}</div>`:steps}
 <p class="footnote">${T('What it installs: two small programs and a timer that runs once a minute. They read the GPUs, the CPU and Docker\'s list of containers, and change nothing of Lium, Docker, the GPUs, their clocks or the price. To remove them, on the machine: sudo bash /opt/stelux-fleet/uninstall.sh','会安装什么：两个小程序和一个每分钟运行一次的计时器。它们只读取显卡、CPU 和 Docker 的容器列表，不会改动 Lium、Docker、显卡、频率或价格。要卸载，在这台机器上运行：sudo bash /opt/stelux-fleet/uninstall.sh')}</p></div>`
}
// Drawn anew in place while open: after each answer, a copy, a new command and once a minute for the time left. The focus stays on
// the control it was on.
function setupRedraw(){
 if(!setupOpen())return
 const el=$('#modal'),head=el.querySelector('#modal-title')?.parentNode
 if(!head)return
 const at=document.activeElement?.dataset?.act,was=el.querySelector('#setupbody')?.innerHTML,html=setupSheet()
 const box=document.createElement('div');box.innerHTML=html
 if(was!=null&&box.firstElementChild?.innerHTML===was)return
 // Step 2's form is kept as it is (what is typed, the caret), and its fold open or shut as the reader left it.
 const form=el.querySelector('#sshform'),opened=el.querySelector('details.sshrun')?.open,guide=el.querySelector('#howguide')
 // Not while the reader types in it: the next answer draws it (a focused field moved in the page would lose the caret).
 if(form?.contains(document.activeElement))return
 while(head.nextSibling)head.nextSibling.remove()
 head.insertAdjacentHTML('afterend',html)
 const fresh=el.querySelector('#sshform');if(form&&fresh)fresh.replaceWith(form)
 // The guide's animation plays on: the same guide is kept, not drawn anew.
 const nowGuide=el.querySelector('#howguide');if(guide&&nowGuide&&guide.dataset.mode===nowGuide.dataset.mode&&guide.dataset.lang===nowGuide.dataset.lang){
  // A node put back in the page starts its animations again: they are set back to where they were.
  const t0=guide.t0??=performance.now()
  nowGuide.replaceWith(guide)
  for(const an of guide.getAnimations?.({subtree:true})||[])an.currentTime=(performance.now()-t0)%12000
 }else if(nowGuide)nowGuide.t0=performance.now()
 const d=el.querySelector('details.sshrun');if(d&&opened!=null)d.open=opened
 ;(at&&el.querySelector(`[data-act="${at}"]`)||null)?.focus({preventScroll:true})
}
function openSetup(h,lead=''){
 setupLead=lead
 const fresh=setupNow?.h!==h||!setupNow.code||setupNow.exp<=Date.now()/1000+60
 if(fresh)setupNow={h,code:null,exp:null,err:null}
 modal(T('Install monitoring','安装监控'),setupSheet(),true,'setup')
 $('#modal [data-act="close"]')?.focus({preventScroll:true})
 if(fresh)makeCode(h)
 else copyFocus()
 clearTimeout(setupTick)
 const tick=()=>{if(!setupOpen())return;setupRedraw();if(!cloud)demoStep();setupTick=setTimeout(tick,cloud?30000:1000)}
 setupTick=setTimeout(tick,cloud?30000:1000)
 if(cloud&&!busy)arm(5000)
}
// The command once shown takes the focus from Close or the page, where opening the sheet left it: Copy is the next step.
function copyFocus(){
 const a=document.activeElement
 if(setupOpen()&&(!a||a===document.body||a.dataset?.act==='close'))$('#modal [data-act="setupcopy"]')?.focus({preventScroll:true})
}
async function makeCode(h,again=false){
 if(setupAsk)return
 setupNow={h,code:null,exp:null,err:null}
 setupRedraw()
 if(!cloud){
  // The demo: a made-up command, and the machine's steps play out over a few seconds.
  setupNow={h,code:'demo7k2m9xq4',exp:Math.floor(Date.now()/1000)+1800,err:null}
  demoInstall={h,at:Date.now()}
  demoStep()
  setupRedraw()
  return copyFocus()
 }
 setupAsk=(async()=>{
  let r=null
  try{r=await fetch('/api/setup',{method:'POST',cache:'no-store',credentials:'same-origin',redirect:'error',headers:{'Content-Type':'application/json','X-Stelux':'1'},body:JSON.stringify({node:h}),signal:within(12000)})}catch{}
  if(r?.status===401){data=null;location.replace(signin());return}
  if(r?.status===201){
   let v=null
   try{v=await r.json()}catch{}
   setupNow=v&&/^[a-z2-9]{12}$/.test(v.code)&&N(v.exp)?{h,code:v.code,exp:v.exp,err:null}:{h,code:null,exp:null,err:'net'}
   refresh(true)
  }else{
   if(r?.status===403)refusedNow()
   setupNow={h,code:null,exp:null,err:r?.status===403?'reader':r?.status===404?'gone':r?.status===409?'full':r?.status===429?'busy':'net'}
  }
 })()
 try{await setupAsk}finally{setupAsk=null}
 setupRedraw()
 copyFocus()
}
// The demo's machine: fetched after 4 s, registered after 9 s, first readings after 15 s; then it is a host of the page.
function demoStep(){
 if(cloud||!demoInstall||!data)return
 const t=(Date.now()-demoInstall.at)/1000,now=Math.floor(Date.now()/1000),n=data.account?.nodes.find(x=>x.h===demoInstall.h)||data.hosts.find(x=>x.node===demoInstall.h)?.lium_node
 const had=data.install?.done
 data.install={node:demoInstall.h,made:Math.floor(demoInstall.at/1000),exp:Math.floor(demoInstall.at/1000)+1800,got:t>4?now:null,enr:t>9?now:null,fail:null,model:n?.model??null,n:n?.n??null,host:data.hosts.length,done:t>15}
 if(t>15&&!had&&n&&!data.hosts.some(x=>x.node===demoInstall.h)){
  data.install.host=data.hosts.length
  data.hosts.push(demoAdded(n,now))
  if(Array.isArray(data.control))data.control.push(false)
  if(data.power?.settings?.base)data.power.settings.base[data.hosts.length-1]??=60
  data.account.nodes=data.account.nodes.filter(x=>x.h!==demoInstall.h)
  render()
 }
}
// A host as the monitor on an added machine reports it, with what Lium lists for that machine.
function demoAdded(n,now){
 const card=(i,mode,w,t,load)=>({index:i,temp:t,watts:w,cap:320,mem:mode==='pearl'?810:405,core:mode==='pearl'?2400:210,fan:mode==='pearl'?52:30,load,used:mode==='pearl'?1480:0,vram:16376,
  name:n.model,label:i?'MSI':'ASUS',id:i?'4d2a9c71':'8e15b0f3',lease:null,locked:null,guard:null,mode,guard_note:null,hold:null,meter:null,metered_est:null})
 const {own,st,since,...lium}=n
 return {model:n.model,at:now,price:n.price,paid:n.paid??null,online:true,floor:null,ceiling:null,auto:false,sampling:false,fixed:true,ledger:null,issues:[],history:[],market:[],events:[],
  cards:[card(0,'pearl',248,63,99),card(1,'standby',18,38,0)],cpu:{watts:24,meter:null},added:true,node:n.h,lium_node:{...lium,state:'listed',why:[]},
  platform:{tier:n.tier,effective:n.eff||n.tier,at:now,since:null},power_now:{gpu_w:266,cpu_w:24,rest_w:60,loss_w:38.9,wall_w:388.9,rate:.18}}
}
// ---- Stelux PRO on a host installed from the dashboard (owner, 2026-12-19/20: 「然后Pro的功能设置自动锁频，调价等功能。需要步骤特别
// 简单user friendly」, "Include mining settings") ----
// One sheet: two switches and the price range, then one command to paste on the machine. The machine asks for the owner's Lium API
// key on its own screen: the key never reaches this page or the service. The code lives in this page's memory only, as the
// install code does. The machine's steps come with each answer (pro); while the sheet is open the page asks every 5 s.
let proNow=null,proAsk=null,proCopied=0,proTick=0,demoPro=null
const proOpen=()=>{const m=$('#modal');return !!m?.open&&m.dataset.kind==='pro'}
const proFor=i=>Number.isInteger(i)&&data?.pro?.host===i?data.pro:null
function proWatch(){return proOpen()&&!!proNow?.code&&!proFor(proNow.i)?.done}
const proCmd=code=>`curl -fsSL ${FLEET}/p/${code} | sudo bash`
const PRO_ORDER=['key','node','files','lease','lock','price','done']
// The lock on a host where some cards cannot lower their memory clock (HBM cards): how many it covers (skip, of: from the machine).
const lockSay=s=>!s?.skip?T('Clock lock on','锁频已开启'):s.skip>=s.of?T('No GPU here can lower its memory clock: the clock lock is not used','这台机器的显卡显存频率都不可调：不使用锁频'):
 T(`Clock lock on for ${s.of-s.skip} of ${s.of} GPUs (the others cannot lower their memory clock)`,`${s.of} 张显卡中 ${s.of-s.skip} 张已锁频（其余显存频率不可调）`)
const lockDone=s=>!s?.skip?T('The clock lock runs now. ','锁频已在运行。'):s.skip>=s.of?T('These GPUs cannot lower their memory clock, so the clock lock is not used. ','这些显卡的显存频率不可调，所以不使用锁频。'):
 T(`The clock lock runs on ${s.of-s.skip} of ${s.of} GPUs. `,`${s.of} 张显卡中 ${s.of-s.skip} 张在锁频。`)
// Shown once the machine programs have passed the test round across GPU models (owner, 2026-12-20: PRO is sold by the month, so
// auto pricing and the clock lock must work on every owner's GPUs). Until then the button is not offered.
const PRO_OPEN=true
const canPro=h=>PRO_OPEN&&watchOnly(h)&&can('pro')
const proWhy=()=>({not_linux:T('This machine is not Linux. Nothing was changed.','这台机器不是 Linux，没有任何改动。'),
 no_systemd:T('This machine has no systemd. Nothing was changed.','这台机器没有 systemd，没有任何改动。'),
 no_python:T('Python 3.10 or newer is needed: sudo apt install python3. Then run the same command again.','需要 Python 3.10 或更新版本：sudo apt install python3，然后重新运行同一条命令。'),
 no_tzdata:T('The time zone data is missing: sudo apt install tzdata. Then run the same command again.','缺少时区数据：sudo apt install tzdata，然后重新运行同一条命令。'),
 no_driver:T('nvidia-smi was not found: install the NVIDIA driver first.','没找到 nvidia-smi：请先安装 NVIDIA 驱动。'),
 not_added:T('Monitoring from the dashboard is not on this machine. Install monitoring first (Add a host).','这台机器上没有看板安装的监控。请先在「添加主机」里安装监控。'),
 no_tty:T('Run the command in a terminal on the machine, so you can type the key.','请在这台机器的终端里运行命令，才能输入 key。'),
 disk:T('Files could not be written on the machine (disk full or read-only). Nothing was changed.','无法在这台机器上写入文件（磁盘已满或只读），没有任何改动。'),
 key:T('Lium did not accept the key. Make a new key on Lium (Account → API keys) and run the same command again.','Lium 没有接受这个 key。请在 Lium 新建一个 key（Account → API keys），再重新运行同一条命令。'),
 key_price:T('The key may read but not change prices. Make a key with the permission to change prices, or turn auto pricing off here.','这个 key 只能读取、不能改价。请新建一个有改价权限的 key，或在这里关闭自动调价。'),
 no_gpu:T('The NVIDIA driver did not list the GPUs. Nothing was changed.','NVIDIA 驱动没有列出显卡，没有任何改动。'),
 node:T('None of the machines of this Lium account has these GPUs. Use the key of the account this machine is registered to.','这个 Lium 账户下没有一台机器装着这些显卡。请用这台机器所在账户的 key。'),
 lium:T('Lium could not be reached or asked to wait. Run the same command again in a minute. Nothing was changed.','连不上 Lium 或 Lium 要求稍等。请一分钟后重新运行同一条命令，没有任何改动。'),
 tier:T('Auto pricing works for Spot and Secure; this machine is in another mode on Lium. Nothing was changed.','自动调价只支持 Spot 和 Secure，这台机器在 Lium 上是别的模式，没有任何改动。'),
 band:T('The price range is not usable. Make a new command with another range.','价格区间不可用，请换一个区间重新生成命令。'),
 other_lock:T('This machine already runs another clock program. PRO does not install over it. Nothing was changed.','这台机器已经在运行别的锁频程序，PRO 不会覆盖它，没有任何改动。'),
 other_pricing:T('This machine already has a pricing program that PRO did not install. Nothing was changed.','这台机器已经有一个不是 PRO 安装的调价程序，没有任何改动。'),
 root:T('Run it with sudo, as the command shows.','请按命令里写的用 sudo 运行。'),
 command:T('A program on the machine did not run. Nothing was changed.','机器上有一个程序没能运行，没有任何改动。'),
 lock_check:T('The clock lock check did not pass for a card, so everything was put back as it was.','有一张卡没有通过锁频检查，所有改动都已复原。'),
 pricing_config:T('The pricing settings for this machine did not pass the pricing program\'s own check, so nothing was changed.','这台机器的调价设置没有通过调价程序自己的检查，没有任何改动。'),
 lock_none:T('None of these GPUs can lower its memory clock (HBM cards such as A100 or H100 have one memory clock), and auto pricing is off: there was nothing to set up. Nothing was changed.','这些显卡的显存频率都不可调（A100、H100 等 HBM 显卡只有一个显存频率），而自动调价没有开启，所以没有可设置的内容，没有任何改动。'),
 start:T('A program did not start, so everything was put back as it was.','有一个程序没能启动，所有改动都已复原。')})
const proErr=()=>({reader:T('This sign-in can view only.','此登录只能查看。'),host:T('PRO is for hosts added from the dashboard.','PRO 用于从看板添加的主机。'),
 offline:T('This host has not reported in the last 10 minutes. Check it first.','这台主机最近 10 分钟没有上报，请先检查。'),busy:T('Too many requests. Try again in a minute.','操作太频繁，请一分钟后再试。'),
 band:T('Floor and ceiling: whole cents, the floor no higher than the ceiling, the ceiling at most 3 × the floor and $10.','底价和上限：整数美分，底价不高于上限，上限最多为底价的 3 倍且不超过 $10。'),
 none:T('Turn on at least one of the two.','至少开启一项。'),net:T('The command could not be made. Check the connection and try again.','没能生成命令，请检查网络后重试。')})
// The price range offered first: the asking price now as the floor (auto pricing then never goes below it), the ceiling 20 %
// above it (at least two cents), within the 3 × rule.
function proRange(h){
 const p=N(h?.price)&&h.price>0?h.price:N(h?.lium_node?.price)&&h.lium_node.price>0?h.lium_node.price:null
 if(!N(p))return ['','']
 const f=Math.round(p*100),c=Math.min(3*f,1000,Math.max(f+2,Math.ceil(f*1.2)))
 return [(f/100).toFixed(2),(c/100).toFixed(2)]
}
// What the form holds now, read before any redraw so a redraw never loses what was typed.
function proRead(){
 if(!proNow)return
 const v=id=>$('#'+id)
 if(v('pro-lock'))proNow.lock=v('pro-lock').checked
 if(v('pro-price'))proNow.price=v('pro-price').checked
 if(v('pro-floor'))proNow.floor=v('pro-floor').value
 if(v('pro-ceiling'))proNow.ceiling=v('pro-ceiling').value
}
function proSheet(){
 const i=proNow?.i,h=data?.hosts?.[i],s=proFor(i),now=Date.now()/1000,code=proNow?.code
 const name=h?hostName(h):T('This host','这台主机'),left=proNow?.exp?Math.max(0,Math.ceil((proNow.exp-now)/60)):0
 const done=!!s?.done,fail=s?.fail&&!done?proWhy()[s.fail]||T('The install stopped.','安装停止了。'):null,at=s?.step?PRO_ORDER.indexOf(s.step):-1
 const item=(state,text)=>`<li class="${state}"><span class="sdot" aria-hidden="true">${state==='ok'?I('tick',12):state==='bad'?I('alert',12):''}</span><span>${text}</span></li>`
 const err=proNow?.err?`<p class="sheetsay orange">${I('info',16)}<span>${proErr()[proNow.err]||proErr().net}</span></p>`:''
 const lock=proNow?.lock!==false,priced=proNow?.price!==false
 if(!code)return `<div id="probody"><p class="dnote">${T('PRO runs two things on this machine by itself, also after a network cut or a restart. Set it up once here; one command does the rest on the machine.','PRO 在这台机器上自动运行两项功能，断网或重启后也会自己恢复。在这里设置一次，机器上运行一行命令就完成。')}</p>
 <div class="proopts">
 <label class="proopt"><input type="checkbox" id="pro-lock"${lock?' checked':''}><span><b>${T('Auto clock lock','自动锁频')}</b><small>${T('While a card mines Pearl on idle, its memory clock goes down to save power; when it is rented it goes back to stock at once. Renters are never affected.','卡空闲挖 Pearl 时把显存频率降到省电档；一被租用立刻恢复默认，不影响租客。')} ${T('Each card is checked against its own Pearl output, unlocked and locked: one that would lose output gets a higher memory clock; one with a single memory clock (HBM: A100, H100) stays at stock.','每张卡都按自己锁频前后的 Pearl 产出核对：降频会掉产出的卡自动改用更高一档显存频率；只有一个显存频率的卡（HBM：A100、H100）保持默认。')}</small></span></label>
 <label class="proopt"><input type="checkbox" id="pro-price"${priced?' checked':''}><span><b>${T('Auto pricing','自动调价')}</b><small>${T('Once a day at 13:00 (New York) it follows the suggested price up, a cent at a time; it lowers a cent only on a day rented under half the time with a cheaper listing free. The first day only collects readings.','每天纽约时间 13:00 评估一次：跟着建议价每次最多提一分；只有当天出租率低于 50% 且有更便宜的空闲同款时才降一分。第一天只收集数据。')}</small></span></label></div>
 <div class="proband"><label class="field">${T('Floor','底价')} <small>${T('USD / GPU·h','USD / 卡·小时')}</small><input id="pro-floor" type="number" inputmode="decimal" min="0.01" max="10" step="0.01" value="${e(proNow?.floor??'')}"></label>
 <label class="field">${T('Ceiling','上限')} <small>${T('USD / GPU·h','USD / 卡·小时')}</small><input id="pro-ceiling" type="number" inputmode="decimal" min="0.01" max="10" step="0.01" value="${e(proNow?.ceiling??'')}"></label></div>
 <small class="cmdnote">${T('Auto pricing never goes below the floor or above the ceiling (at most 3 × the floor). Only new rentals get a new price.','自动调价不会低于底价，也不会高于上限（最多为底价的 3 倍）。只影响新租约。')}</small>
 ${err}<div class="row setupacts">${button('promake',T('Make the install command','生成安装命令'),proAsk?T('Making the command…','正在生成命令…'):I('bolt',16)+T('Make the command','生成命令'),'inspect primary',proAsk?' disabled':'')}</div>
 <p class="footnote">${T('You will need a Lium API key (Lium: Account → API keys) with permission to read and to change prices. You type it on the machine when the command asks; this page never sees it.','需要一个 Lium API key（Lium：Account → API keys），带读取和改价权限。命令运行时在机器上输入，这个页面看不到它。')}</p></div>`
 const copied=proCopied>0&&Date.now()-proCopied<4000,uncopied=proCopied<0&&Date.now()+proCopied<6000
 const first=left<=0?`<p class="sheetsay gray">${I('info',16)}<span>${T('This command has run out. Make a new one.','这条命令已过期，请生成新的。')}</span></p>${button('pronew',T('Make a new command','生成新命令'),T('New command','生成新命令'),'inspect primary')}`
  :`<div class="cmdbox"><code id="procmd" tabindex="0" dir="ltr" translate="no">${e(proCmd(code))}</code>${button('procopy',T('Copy the command','复制命令'),copied?I('tick',15)+T('Copied','已复制'):I('copy',15)+T('Copy','复制'),'inspect primary')}</div>
  ${uncopied?`<p class="sheetsay orange">${I('info',16)}<span>${T('Could not copy. Select the command and copy it by hand.','没能复制，请手动选中命令再复制。')}</span></p>`:''}
  <small class="cmdnote">${T(`Works for ${left} more minutes, on this host only.`,`${left} 分钟内有效，只能用在这台主机上。`)} ${button('pronew',T('Make a new command (the old one stops working)','生成新命令（旧的会失效）'),T('New command','生成新命令'),'link')}</small>`
 const steps=done?'':`<ol class="setupsteps">
  <li><span class="num">1</span><div><b>${T('Copy this command','复制这条命令')}</b>${first}</div></li>
  <li><span class="num">2</span><div><b>${T('Run it on the machine and paste your Lium key','在机器上运行，并粘贴 Lium key')}</b><small>${T('Sign in to the machine (SSH, or its own screen), paste the command and press Enter. It asks for your Lium API key: on Lium open Account → API keys, make a key that may read and change prices, and paste it. Nothing shows while you paste; press Enter.','登录这台机器（SSH 或它自己的屏幕），粘贴命令后回车。它会请你输入 Lium API key：在 Lium 打开 Account → API keys，新建一个能读取和改价的 key，粘贴进去。粘贴时屏幕上不显示，粘贴后回车。')}</small></div></li>
  <li><span class="num">3</span><div><b>${T('The dashboard shows each step','看板会显示每一步')}</b><ul class="progress" aria-live="polite">
   ${item(s?.got?'ok':fail&&!s?.got?'bad':'now',s?.got?T('The machine fetched the installer','这台机器已下载安装程序'):T('Waiting for the machine to run the command…','等待这台机器运行命令…'))}
   ${item(at>=1?'ok':at===0&&!fail?'now':'wait',T('Key accepted; this machine found on your Lium account','key 已通过；在你的 Lium 账户里找到了这台机器'))}
   ${item(at>=2?'ok':at===1&&!fail?'now':'wait',T('Programs installed (anything replaced is backed up first)','程序已安装（替换前先备份）'))}
   ${item(at>=3?'ok':at===2&&!fail?'now':'wait',T('Rental readings started','开始读取租约'))}
   ${s?.lock??lock?item(at>=4?'ok':at===3&&!fail?'now':'wait',lockSay(s)):''}
   ${s?.price??priced?item(at>=5?'ok':at>=3&&at<5&&!fail?'now':'wait',T('Auto pricing started (the first day collects readings)','自动调价已启动（第一天只收集数据）')):''}
   ${fail?item('bad',fail):''}</ul></div></li></ol>`
 return `<div id="probody">${done?`<div class="setupdone" role="status">${I('tick',22)}<div><b>${T('Done.','完成。')}</b> ${T(`PRO is on for ${name}.`,`${name} 已开启 PRO。`)} ${s?.lock?lockDone(s):''}${s?.price?T('Auto pricing collects a day of readings, then reviews the price every day at 13:00 New York time.','自动调价先收集一天数据，之后每天纽约时间 13:00 评估价格。'):''}</div></div>
  <div class="row setupacts">${button('manage'+i,T('Show this host','查看这台主机'),T('Show this host','查看这台主机'),'inspect primary')}</div>`:steps}
 <p class="footnote">${T('What it installs: a clock guard for each card, the rental and market readers and the pricing program, with their timers; the dashboard\'s readings get pricing and lock details. Every file it replaces is backed up first. The key stays on the machine, readable by root only. To turn PRO off, on the machine: sudo bash /opt/stelux-pro/uninstall.sh','安装内容：每张卡一个锁频守护、租约和市场读取程序、调价程序及其计时器；看板读数会带上调价和锁频信息。替换的文件都会先备份。key 只留在这台机器上，只有 root 能读。关闭 PRO：在机器上运行 sudo bash /opt/stelux-pro/uninstall.sh')}</p></div>`
}
function proRedraw(){
 if(!proOpen())return
 const el=$('#modal'),head=el.querySelector('#modal-title')?.parentNode
 if(!head)return
 proRead()
 const at=document.activeElement?.dataset?.act||document.activeElement?.id,was=el.querySelector('#probody')?.innerHTML,html=proSheet()
 const box=document.createElement('div');box.innerHTML=html
 if(was!=null&&box.firstElementChild?.innerHTML===was)return
 // The form while it is being filled in is drawn anew only when a step of its own changes (making the command, an error).
 if(!proNow?.code&&was!=null&&el.querySelector('#pro-floor')&&!proNow.dirty)return
 proNow.dirty=false
 while(head.nextSibling)head.nextSibling.remove()
 head.insertAdjacentHTML('afterend',html)
 ;(at&&(el.querySelector(`[data-act="${at}"]`)||el.querySelector('#'+CSS.escape(at)))||null)?.focus({preventScroll:true})
}
function openPro(i){
 const h=data?.hosts?.[i]
 if(!h)return
 if(proNow?.i!==i||!proNow.code||proNow.exp<=Date.now()/1000+60){const [f,c]=proRange(h);proNow={i,code:null,exp:null,err:null,lock:true,price:true,floor:f,ceiling:c}}
 modal(`${hostName(h)} · ${T('Turn on PRO','开启 PRO')}`,proSheet(),true,'pro')
 $(proNow.code?'#modal [data-act="procopy"]':'#modal #pro-floor')?.focus({preventScroll:true})
 clearTimeout(proTick)
 const tick=()=>{if(!proOpen())return;proRedraw();if(!cloud)demoProStep();proTick=setTimeout(tick,cloud?30000:1000)}
 proTick=setTimeout(tick,cloud?30000:1000)
}
async function makeProCode(){
 if(proAsk||!proNow)return
 proRead()
 const f=+proNow.floor,c=+proNow.ceiling,cents=x=>Number.isFinite(x)&&Math.abs(Math.round(x*100)-x*100)<1e-6
 proNow.err=!proNow.lock&&!proNow.price?'none':!(cents(f)&&cents(c)&&f>=.01&&f<=c&&c<=10&&c<=3*f+1e-9)?'band':null
 if(proNow.err){proNow.dirty=true;return proRedraw()}
 const i=proNow.i,body={host:i,lock:proNow.lock,price:proNow.price,floor:Math.round(f*100)/100,ceiling:Math.round(c*100)/100}
 if(!cloud){
  // The demo: a made-up command, and the machine's steps play out over a few seconds.
  proNow={...proNow,code:'demo8p3k4m2x',exp:Math.floor(Date.now()/1000)+1800,err:null,dirty:true}
  demoPro={i,at:Date.now(),lock:body.lock,price:body.price,floor:body.floor,ceiling:body.ceiling}
  demoProStep()
  proRedraw()
  return $('#modal [data-act="procopy"]')?.focus({preventScroll:true})
 }
 proAsk=(async()=>{
  proNow.dirty=true;proRedraw()
  let r=null
  try{r=await fetch('/api/pro',{method:'POST',cache:'no-store',credentials:'same-origin',redirect:'error',headers:{'Content-Type':'application/json','X-Stelux':'1'},body:JSON.stringify(body),signal:within(12000)})}catch{}
  if(r?.status===401){data=null;location.replace(signin());return}
  let v=null
  try{v=await r?.json()}catch{}
  if(r?.status===201&&v&&/^[a-z2-9]{12}$/.test(v.code)&&N(v.exp)){proNow={...proNow,code:v.code,exp:v.exp,err:null};refresh(true);if(cloud&&!busy)arm(5000)}
  else{
   if(r?.status===403)refusedNow()
   proNow.err=r?.status===403?'reader':r?.status===409?(v?.why==='offline'?'offline':'host'):r?.status===422?'band':r?.status===429?'busy':'net'
  }
 })()
 try{await proAsk}finally{proAsk=null}
 if(proNow)proNow.dirty=true
 proRedraw()
 $(proNow?.code?'#modal [data-act="procopy"]':'#modal [data-act="promake"]')?.focus({preventScroll:true})
}
// The demo's machine: the installer after 3 s, then a step every two seconds; done after 17 s, and the host shows as a PRO host.
function demoProStep(){
 if(cloud||!demoPro||!data)return
 const t=(Date.now()-demoPro.at)/1000,now=Math.floor(Date.now()/1000),h=data.hosts[demoPro.i]
 const n=t<3?-1:Math.min(6,Math.floor((t-3)/2)),step=n<0?null:PRO_ORDER[n],was=data.pro?.done
 data.pro={host:demoPro.i,made:Math.floor(demoPro.at/1000),exp:Math.floor(demoPro.at/1000)+1800,got:t>=3?now:null,step,fail:null,done:step==='done'?now:null,
  lock:demoPro.lock,price:demoPro.price,floor:demoPro.floor,ceiling:demoPro.ceiling}
 if(step==='done'&&!was&&h){
  Object.assign(h,{auto:demoPro.price,sampling:true,fixed:!demoPro.price,floor:demoPro.floor,ceiling:demoPro.ceiling})
  if(demoPro.lock)for(const c of h.cards)if(c.mode==='pearl')Object.assign(c,{locked:true,guard:true})
  render()
 }
}
// The button on a host with monitoring only. On the host's card it sits at the top right (owner, 2026-12-20: every card one size),
// with how a setup under way stands under it.
const proName=()=>T('Turn on PRO for this host: auto clock lock and auto pricing, one command to paste','为这台主机开启 PRO：自动锁频和自动调价，粘贴一行命令')
const proTop=h=>{const i=data.hosts.indexOf(h),s=proFor(i),on=s&&!s.done;return `<div class="protop">${button('pro'+i,proName(),I('bolt',14)+T('Turn on PRO','开启 PRO'),'inspect primary')}${on?`<small${s.fail?' class="orange"':''}>${s.fail?T('The last setup stopped','上次设置没有完成'):T('Setup under way','正在设置')}</small>`:''}</div>`}
const proNext=h=>{const i=data.hosts.indexOf(h),s=proFor(i);return `<div class="pronext">${button('pro'+i,proName(),I('bolt',16)+T('Turn on PRO','开启 PRO'),'inspect primary')}<small>${s&&!s.done?s.fail?T('The last setup stopped','上次设置没有完成'):T('Setup under way','正在设置'):T('Auto clock lock + auto pricing · one command','自动锁频 + 自动调价 · 一行命令')}</small></div>`}
// ---- What a host mines while its cards are idle (owner, 2026-12-20: "Include mining settings"; 「目前还看不出来是自定义的挖矿还是
// lium 空闲补助」) ----
// Which job runs: Lium's own default Pearl job (it earns Lium's idle pay) or the owner's own Pearl job (his pool pays; Lium pays no
// idle pay for those hours), as the host reports it (ownPearl, told apart on the host by the job's wallet). What each pays a card
// an hour after Lium's fee and power, where it is known. The switch is made on Lium's own site (Default Jobs; no API can change
// it), so the card gives its steps and links. Lium's documentation, read 2026-12-20.
const LIUM_JOBS='https://docs.lium.io/providers/portal/default-jobs'
const workerName=h=>'stelux-'+String(h.model||'gpu').toLowerCase().replace(/^(nvidia|geforce)\s+/,'').replace(/[^a-z0-9]+/g,'')+'-'+(data.hosts.indexOf(h)+1)
function miningCard(h){
 if(!h?.cards?.length)return ''
 const own=ownJob(h),on=h.cards.filter(c=>c.mode==='pearl').length,lium=pearlNow(h),pool=poolRate(h)
 const per=h.cards.map(c=>cardCost(h,c)).filter(N),power=per.length?sum(per,x=>x)/per.length:null
 const poolNet=N(pool)&&N(power)?pool-power:null,liumNet=lium&&N(lium.net)?lium.net:null
 const now=own?T('Your own Pearl job · your pool pays, no Lium idle pay','你自己的 Pearl 任务 · 矿池付款，没有 Lium 空闲补助'):on?T('Lium\'s Pearl job · earns Lium\'s idle pay','Lium 的 Pearl 任务 · 拿 Lium 空闲补助'):
  T('No card is mining now (rented or standby). What runs when idle is set on Lium (Default Jobs).','现在没有卡在挖矿（出租或待机）。空闲时跑什么由 Lium 的 Default Jobs 决定。')
 const tile=(name,on,v,net,none)=>`<div class="mjob${on?' on':''}"><span>${name}${on?` <em>${T('Running','正在跑')}</em>`:''}</span>${N(v)?`<b>${price(v)} <small>${T('/ GPU·h','/ 卡·小时')}</small></b>${N(net)?`<small class="after${net<0?' orange':''}">${T('after fee and power ','扣费和电费后 ')}${net<0?'−':''}${price(Math.abs(net))}</small>`:''}`:`<b class="gray">${none}</b>`}</div>`
 const better=N(poolNet)&&N(liumNet)&&Math.abs(poolNet-liumNet)>=.0005?(poolNet>liumNet?T(`Your own pool pays ${price(poolNet-liumNet)} more per card-hour now.`,`现在自有矿池每卡每小时多 ${price(poolNet-liumNet)}。`):T(`Lium's idle pay pays ${price(liumNet-poolNet)} more per card-hour now.`,`现在 Lium 空闲补助每卡每小时多 ${price(liumNet-poolNet)}。`)):''
 const step=(n,body)=>`<li><span class="num">${n}</span><div>${body}</div></li>`
 const wn=workerName(h)
 return `<section class="panel full mining"><div class="spread"><h2>${T('Idle mining','空闲挖矿')}</h2>${badge(own?T('Own pool','自有矿池'):on?T('Lium idle pay','Lium 空闲补助'):T('Not mining now','暂未挖矿'),own?'violet':on?'green':'gray')}</div>
 <p class="dnote">${now}</p>
 <div class="mjobs">${tile(T('Lium idle pay','Lium 空闲补助'),!own&&on>0,lium?.pay,liumNet,unsaid(h)?paidDay(h):T('Settling','待结算'))}
 ${tile(T('Own pool','自有矿池'),own&&on>0,own?pool:null,poolNet,own?h.pool?T('Pool reading out of date','矿池读数已过期'):T('No pool reading yet','还没有矿池读数'):T('Shown while your own job runs','跑你自己的任务时显示'))}</div>
 ${better?`<p class="sheetsay green">${I('info',16)}<span>${better}</span></p>`:''}
 <details class="jobguide"><summary>${own?T('Switch back to Lium\'s job (idle pay)','切回 Lium 的任务（拿空闲补助）'):T('Mine for your own pool instead','改为给自己的矿池挖')}</summary>
 <p>${T('The idle job is chosen per node on Lium\'s provider site; the dashboard cannot change it for you. With your own job Lium pays no idle pay for those hours; rentals are paid the same either way. The PRO clock lock works for both.','空闲任务在 Lium 服务商后台按节点设置，看板不能替你切换。跑自己的任务时，这些小时 Lium 不付空闲补助；出租收入两种都一样。PRO 的锁频对两种都生效。')}</p>
 <ol class="jobsteps">${own?step(1,`${T('Open Lium\'s provider site, then <b>Default Jobs → Node Assignment</b>.','打开 Lium 服务商后台，进入 <b>Default Jobs → Node Assignment</b>。')} <a class="extlink" href="https://provider.lium.io" target="_blank" rel="noopener noreferrer">provider.lium.io ${I('arrow',12)}</a>`)+
  step(2,T('In this node\'s <b>Default Job</b> menu, choose <b>Lium Default Job</b>.','在这台节点的 <b>Default Job</b> 下拉菜单里选 <b>Lium Default Job</b>。')):
  step(1,`${T('Open Lium\'s provider site, then <b>Default Jobs → Create Job</b> and pick <b>Pearl Mining</b>.','打开 Lium 服务商后台，进入 <b>Default Jobs → Create Job</b>，选 <b>Pearl Mining</b>。')} <a class="extlink" href="https://provider.lium.io" target="_blank" rel="noopener noreferrer">provider.lium.io ${I('arrow',12)}</a>`)+
  step(2,`${T('Fill in <b>PEARL_POOL_WALLET</b> (your Pearl wallet address, or your pool account) and <b>PEARL_POOL_WORKER</b> (a name for this machine), then <b>Save Default Job</b>.','填写 <b>PEARL_POOL_WALLET</b>（你的 Pearl 钱包地址或矿池账户）和 <b>PEARL_POOL_WORKER</b>（这台机器的矿工名），再点 <b>Save Default Job</b>。')}
   <div class="cmdbox slim"><code dir="ltr" translate="no">${e(wn)}</code>${button('wname '+data.hosts.indexOf(h),T('Copy this worker name','复制这个矿工名'),I('copy',15)+T('Copy','复制'),'link')}</div><small>${T('A worker name you can use for this machine.','可以给这台机器用的矿工名。')}</small>`)+
  step(3,T('Open <b>Node Assignment</b>, and in this node\'s <b>Default Job</b> menu choose the job you saved. For several nodes: tick them, choose the job, <b>Apply to selected</b>.','打开 <b>Node Assignment</b>，在这台节点的 <b>Default Job</b> 下拉菜单里选刚保存的任务。多台节点：勾选后选任务，点 <b>Apply to selected</b>。'))}</ol>
 <p class="footnote">${T('Lium checks about every 5 minutes; the dashboard shows the new job with the host\'s next reading.','Lium 大约每 5 分钟检查一次；看板在主机下一次上报时显示新的任务。')} <a class="extlink" href="${LIUM_JOBS}" target="_blank" rel="noopener noreferrer">${T('Lium\'s guide','Lium 的说明')} ${I('arrow',12)}</a></p></details></section>`
}
// The PRO card on a host page with monitoring only.
function proCard(h){
 if(!canPro(h))return ''
 return `<section class="panel full procard"><div class="spread"><h2>Stelux PRO</h2>${badge(T('Not on','未开启'),'gray')}</div>
 <ul class="proplus"><li>${I('lock',15)}<span>${T('Auto clock lock: lower memory clocks while idle on Pearl, stock clocks the moment a card is rented.','自动锁频：空闲挖 Pearl 时降显存频率，一被租用立刻恢复默认。')}</span></li>
 <li>${I('tune',15)}<span>${T('Auto pricing: follows the suggested price up a cent a day inside your floor and ceiling.','自动调价：在你的底价和上限之间，跟着建议价每天最多提一分。')}</span></li>
 <li>${I('shield',15)}<span>${T('Runs on the machine by itself, also after a restart. Your Lium key stays on the machine.','在机器上自动运行，重启后也会恢复。你的 Lium key 只留在机器上。')}</span></li></ul>
 ${proNext(h)}</section>`
}
// What the owner pasted: a node ID, or an address or text that holds one. A Lium ID is five groups of hex digits; the part after
// nodes/ in an address is taken as well, so an ID of another form still goes through.
function nodeIdIn(text){
 const t=String(text||'').trim(),u=/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.exec(t)
 if(u)return u[0].toLowerCase()
 const m=/\/nodes\/([^/?#\s]+)/.exec(t)
 return m?decodeURIComponent(m[1]):t
}
// Opened, or (again) drawn anew in place while it is open, with what was just done or refused at its top. Drawn anew, the
// focus goes to that line, so a screen reader says it and the next Tab goes on from there.
function openAddHost(again=false,say=null,tone='green'){
 const el=$('#modal'),open=el.open&&el.dataset.kind==='addhost'
 if(again&&!open){if(say)toast(say,tone);return}
 if(!again){
  modal(T('Add a host','添加主机'),addHostSheet(),true,'addhost')
  return (el.querySelector('#addbody [data-act^="addn "]')||el.querySelector('[data-act="close"]'))?.focus({preventScroll:true})
 }
 const typed=el.querySelector('#t-node')?.value||'',head=el.querySelector('#modal-title')?.parentNode
 if(!head)return
 while(head.nextSibling)head.nextSibling.remove()
 head.insertAdjacentHTML('afterend',addHostSheet(say,tone))
 const box=el.querySelector('#t-node');if(box&&tone!=='green')box.value=typed
 ;(el.querySelector('#nodesay')||el.querySelector('#modal-title'))?.focus({preventScroll:true})
}
// The owner's choice for a machine: 'added', 'hidden', or null (new again). The sample page keeps it on the page only.
async function placeNode(h,st){
 const n=acctNodes().find(x=>x.h===h),name=n?nodeName(n):T('The machine','这台机器')
 const said=st==='added'?T(' is on the dashboard now.',' 已加入看板。'):st==='hidden'?T(' will not be offered again. Add a host can bring it back.',' 不再提示，可在「添加主机」里恢复。'):T(' is off the dashboard and back among the new machines.',' 已从看板移除，回到新机器列表。')
 const done=(x='')=>{if(n){n.st=st;n.since=Math.floor(Date.now()/1000)}if(data)render();if(st==='added')return openSetup(h,name+said+x);openAddHost(true,name+said+x)}
 if(!cloud)return done(T(' Sample data: kept on this page only.','（示例数据，只保留在这个页面）'))
 let r=null
 try{r=await fetch('/api/hosts',{method:'POST',cache:'no-store',credentials:'same-origin',redirect:'error',headers:{'Content-Type':'application/json','X-Stelux':'1'},body:JSON.stringify({node:h,st}),signal:within(12000)})}catch{}
 if(r?.status===401){data=null;location.replace(signin());return}
 if(r?.status===204){done();refresh(true);return}
 if(r?.status===403)refusedNow()
 openAddHost(true,r?.status===403?T('This sign-in can view only.','此登录只能查看。'):r?.status===404?T('This machine is not in your Lium account as your hosts last read it. Check the ID, or try again in 3 minutes.','你的 Lium 账户里没有这台机器（以主机最近一次读到的为准）。请核对 ID，或 3 分钟后再试。'):
  r?.status===409?T('This machine is already a host of the dashboard.','这台机器已经在看板上了。'):r?.status===429?T('Too many requests. Try again in a minute.','操作太频繁，请一分钟后再试。'):T('Not saved. Nothing changed.','没有保存成功，没有任何改动。'),'orange')
}
// A node ID pasted by the owner: its digest, made here as the hosts make it, is what is sent.
async function addById(){
 let id=''
 try{id=nodeIdIn($('#t-node')?.value)}catch{}
 if(!/^[A-Za-z0-9][A-Za-z0-9_-]{7,79}$/.test(id))return openAddHost(true,T('This is not a node ID. Open “How do I find the ID?” for where Lium shows it.','这不像是节点 ID。点「怎么找到节点 ID？」看看在 Lium 的哪里找。'),'orange')
 let h=''
 try{h=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('lium-node:'+id)))].map(b=>b.toString(16).padStart(2,'0')).join('').slice(0,16)}catch{return openAddHost(true,T('This browser cannot make the digest here.','这个浏览器无法在此生成摘要。'),'orange')}
 if(data?.hosts?.some(x=>x.node===h))return openAddHost(true,T('This machine is already a host of the dashboard.','这台机器已经在看板上了。'),'gray')
 const n=acctNodes().find(x=>x.h===h)
 if(n?.st==='added')return openAddHost(true,T('This machine is on the dashboard already.','这台机器已经加入看板了。'),'gray')
 if(!cloud&&!n)return openAddHost(true,T('Sample data: no machine with this ID.','示例数据里没有这个 ID 的机器。'),'gray')
 return placeNode(h,'added')
}
function modal(title,content,wide=false,kind=''){
 const el=$('#modal')
 // A note still showing would stay under the sheet. Hidden now, the next one is drawn above it.
 hideNote()
 // A sheet opened from inside another (Electricity from Settings) keeps the first one's opener: that is where the reader came from.
 if(!el.open){const a=document.activeElement,act=a?.dataset?.act;opener=act?{act,nth:controls(act).indexOf(a)}:a?.dataset?.mkey?{mkey:a.dataset.mkey}:null}
 if(!el.dataset.watched){el.dataset.watched=1;el.addEventListener('close',()=>{
  closedAt=performance.now()+300
  // The browser gives the focus back to the control that opened the sheet. When a refresh redrew that control meanwhile, or it
  // is hidden at this width, or another page is shown now, the focus is left in the closed sheet or on <body>: then it goes to
  // the same control drawn anew, else to the page's heading, so the next Tab goes on from the page and not from the top.
  const a=document.activeElement
  if(a&&a!==document.body&&!el.contains(a))return
  const same=opener?.mkey?[...document.querySelectorAll('.market .cols[role=slider]')].filter(x=>x.dataset.mkey===opener.mkey):opener?controls(opener.act):[],to=same[opener?.nth]||same[0]
  to?.focus({preventScroll:true})
  if(document.activeElement!==to)toHeading()
 })}
 el.dataset.kind=kind
 el.className=wide?'wide':''
 el.innerHTML=`<div class="spread"><h2 id="modal-title">${title}</h2>${button('close',T('Close','关闭'),I('close'),'square')}</div>${content}`
 el.setAttribute('aria-labelledby','modal-title')
 el.showModal()
 el.querySelector('input')?.select()
}
// The parts of an answer the page walks through are made what it expects: each list a list, each line of a list of records an
// object, each issue a name, each run of a timeline a list, and the timeline, the latest pricing decision, the per-GPU history
// and the electricity part objects. A line that is not is left out, a list or part that is not is read as missing, so one broken
// line or list does not stop every page from showing.
// Single values are not checked here: a time the page cannot read shows as a dash (see timed()). An answer with a host that is no
// object, or a clock no date can hold, is not used: false.
const thing=v=>!!v&&typeof v==='object'&&!Array.isArray(v)
const things=v=>Array.isArray(v)?v.filter(thing):[]
function sound(next){
 if(Math.abs(next.time)>8.64e12||!next.hosts.every(thing))return false
 const tidy=d=>{d.seg=Array.isArray(d.seg)?d.seg.filter(Array.isArray):[]}
 for(const h of next.hosts){
  h.issues=Array.isArray(h.issues)?h.issues.filter(x=>typeof x==='string'):[]
  for(const k of ['market','history','events','cards'])h[k]=things(h[k])
  if(h.ledger!=null)h.ledger=Array.isArray(h.ledger)?things(h.ledger):null
  if(h.tl_days!=null)h.tl_days=things(h.tl_days)
  if(thing(h.timeline))h.timeline.cards=things(h.timeline.cards)
  else if(h.timeline!=null)h.timeline=null
  for(const d of [...h.tl_days||[],...h.timeline?.cards||[]])tidy(d)
  // The standby record: its cards a list of records, each with a list of runs; anything else is read as none.
  if(thing(h.sb)){h.sb.cards=things(h.sb.cards);for(const c of h.sb.cards)c.runs=Array.isArray(c.runs)?c.runs.filter(Array.isArray):[]}
  else if(h.sb!=null)h.sb=null
  // A host with the monitoring programs only reads nothing from Lium: its price, idle pay and listing come from the account list.
 if(h.added===true&&thing(h.lium_node)){const n=h.lium_node
  if(h.price==null&&N(n.price))h.price=n.price
  if(h.paid==null&&typeof n.paid==='string')h.paid=n.paid
  if(!thing(h.platform)&&(tierKey(n.tier)||tierKey(n.eff)))h.platform={tier:tierKey(n.tier),effective:tierKey(n.eff),at:N(next.account?.at)?next.account.at:null,since:null}
  if(h.online==null)h.online=n.online===false?false:n.state==='listed'||N(n.rented)&&n.rented>0?true:n.online??null}
 // The private page lists the pricing loop's recent decisions.
  if(thing(h.loop)&&h.loop.recent!=null)h.loop.recent=things(h.loop.recent)
  if(h.last!=null&&!thing(h.last))h.last=null
 }
 if(Array.isArray(next.orders))next.orders=things(next.orders)
 if(next.account!=null){
  if(!(thing(next.account)&&Array.isArray(next.account.nodes)))delete next.account
  else next.account.nodes=things(next.account.nodes).filter(n=>typeof n.h==='string'&&/^[0-9a-f]{16}$/.test(n.h))
 }
 // The per-GPU history needs its days. Without them it is left out, as if this answer had not carried it.
 const g=next.gpus
 if(g!=null&&!(thing(g)&&Array.isArray(g.days)))delete next.gpus
 else if(g){
  g.days=things(g.days)
  if(g.months!=null)g.months=Array.isArray(g.months)?things(g.months):null
 }
 const p=next.power
 // The electricity part needs its settings. Without them it is left out, as if the service had sent none.
 if(p!=null&&!(thing(p)&&thing(p.settings)))delete next.power
 else if(p){
  p.days=things(p.days).filter(d=>Array.isArray(d.parts))
  for(const d of p.days){d.parts=things(d.parts);d.by_band=things(d.by_band)}
  p.leases=things(p.leases)
  // The watts each host draws besides its GPUs and CPU: without them the page says it does not know.
  if(!Array.isArray(p.settings.base))p.settings.base=[]
  // A period's months that are no list name no months: the period holds all year, as when none are ticked.
  for(const b of Array.isArray(p.settings.rates?.bands)?p.settings.rates.bands:[])if(thing(b)&&b.months!=null&&!Array.isArray(b.months))delete b.months
 }
 return true
}
function noFleet(){
 bar()
 const w=me.workspace,r=w?.role
 fill($('#app'),`<section class="panel nofleet"><h1>${e(wsName(w))}</h1><p>${r?T('This workspace has no hosts on this dashboard yet.','这个工作区在此看板里还没有主机。'):T('You are no longer a member of this workspace.','你已不再是这个工作区的成员。')}</p>
 <p class="muted">${me.workspaces.length>1?T('Open another workspace from your account menu.','可以从账户菜单切换到其他工作区。'):T('Ask the owner of the workspace to add you again.','请联系工作区所有者重新添加你。')}</p></section>`)
}
// more: ask once again as soon as the running request ends, for a repair order placed meanwhile.
async function refresh(more=false){
 if(!privateView||signedOut)return
 if(cloud&&me&&!me.workspace?.fleet)return noFleet()
 if(busy){owing||=more;return}
 busy=true
 // A retry and a poll are never both armed: this ask stands for either, and its end arms the next one.
 clearTimeout(retry)
 clearTimeout(poll)
 clearTimeout(soonly)
 lastTry=Date.now()
 // The first load shows the loader. Later ones only mark the status, so the page is drawn once per refresh.
 if(data)showStatus()
 else render()
 // unreadable: this answer came but cannot be read. odd takes it once the outcome is known, so a redraw while the answer is on its
 // way still says what the last one was.
 let unreadable=false
 try{
  if(!cloud&&!viewer)throw Error()
  // The per-card history changes slowly and is the larger part of the answer, so it is asked for only when the page's copy is
  // over 4.5 minutes old. While the service cannot be reached the page keeps asking for the light answer: the cards are known
  // (kept), and the full one waits for the first poll after the service is back.
  const known=data||kept
  const live=cloud&&!!known?.gpus&&(Date.now()-cardsAt<270000||failed),sent=Date.now()
  const r=await fetch(cloud?'/api/fleet'+(live?'?live=1':''):'/fleet',{cache:'no-store',credentials:cloud?'same-origin':'omit',redirect:'error',
    headers:cloud?{}:{'X-Stelux-Viewer':viewer},signal:within(cloud?12000:41000)})
  if(cloud&&r.status===401){data=null;location.replace(signin());return}
  if(!r.ok){if(r.status===429||r.status===503)notBefore=Date.now()+waitAsked(r)*1000;throw Error()}
  // The service has answered. A body that is not JSON, and from here on anything in it the page cannot take in, is an answer
  // this page cannot read: not a lost connection. A body cut off on its way is still the connection's fault.
  const next=await r.json().catch(error=>{unreadable=error?.name==='SyntaxError';throw error})
  unreadable=true
  // No host at all is an answer too, where the account's own machines are read from Lium (one pasted API key, nothing installed).
  if(next.version!==1||!Array.isArray(next.hosts)||!N(next.time)||!next.hosts.length&&!(thing(next.account)&&things(next.account.nodes).length))throw Error()
  if(!sound(next))throw Error()
  if(next.gpus)cardsAt=Date.now()
  else{
   if(!live)cardsAt=0
   if(known?.gpus)next.gpus=known.gpus
  }
  swapDays(next.gpus,next.hosts)
  // The energy part comes with the full answer only. A live answer in between keeps the last one.
  // Not after an outage that took the readings off the screen (C-3): the remembered figures can be hours old then. The energy
  // waits for the full answer, which the next poll asks for. (fetched and failed are still the last good answer's time and the
  // outage's state here.)
  if(live&&!next.power&&known?.power){if(failed&&Date.now()-fetched>tooOld())cardsAt=0;else next.power=known.power}
  // So do the 48-hour timelines, which only the full answer carries.
  if(known)next.hosts.forEach((h,i)=>{if(!h.timeline&&known.hosts[i]?.timeline){h.timeline=known.hosts[i].timeline;if(known.hosts[i].tl_days)h.tl_days=known.hosts[i].tl_days}})
  // And the standby record that comes with them (a full answer without one has none: nothing is carried into it).
  if(known&&live)next.hosts.forEach((h,i)=>{if(h.sb==null&&known.hosts[i]?.sb)h.sb=known.hosts[i].sb})
  data=next
 heed()
  TAGS=tagsOf(next)
  kept=next
  odd=false
  fetched=Date.now()
  asked=sent
  failed=false
  tries=0
 }catch{
  failed=true
  odd=unreadable
  tries++
  // A short outage keeps the last readings on screen, clearly marked. Past the pace and 90 s they are too old to show.
  if(data&&Date.now()-fetched>tooOld()){data=null;$('#modal').close()}
 }finally{
  busy=false
  // Redrawing drops a text selection. Let the reader finish, for one refresh at most.
  const picked=getSelection()
  if(data&&!failed&&!late&&$('.title')&&picked&&!picked.isCollapsed&&$('#app').contains(picked.anchorNode)){late=true;showStatus()}
  // New readings that come while the page is moving wait for it to come to rest (afterMotion()): a choice's motion (fix-chart's
  // astir(): its parts' flight, the chart's sweep, rolling figures) and any other motion with an end (perf-b1's inMotion()).
  else if(data&&!failed&&$('.title')&&inMotion()){showStatus();afterMotion()}
  else render()
  // A mode check under way: its line in the open panel follows the new readings.
  if(data&&!failed)tierRedraw()
  if(data&&!failed)setupRedraw()
  if(data&&!failed)proRedraw()
  if(data&&!failed)ckDraw()
  if(data&&!failed)askCash()
  // A failed ask arms its retry, and no poll. A good one arms the next poll, counted from this answer: on a clock of its own it
  // could fall due seconds after the tab was shown again and ask twice for the same readings. While the page is hidden neither
  // is armed: it asks again when it is shown.
  clearTimeout(poll)
  clearTimeout(retry)
  // While failing, the readings leave the screen when they pass the pace and 90 s, also between two tries far apart.
  clearTimeout(lost)
  if(failed&&data&&!signedOut)lost=setTimeout(()=>{if(failed&&data&&!busy&&Date.now()-fetched>tooOld()){data=null;$('#modal').close();render()}},fetched+tooOld()-Date.now()+50)
  if(signedOut||document.hidden){}
  else if(failed)retry=setTimeout(refresh,Math.max(jitter(BACKOFF[Math.min(tries,BACKOFF.length)-1]),notBefore-Date.now()))
  else if(owing)setTimeout(refresh,0)
  else arm(jitter(pace()))
  owing=false
 }
}
// Motion the reader is watching where a redraw would land: a view still going in piece by piece, figures counting, the page
// scrolled in the last 150 ms (by wheel, keys, touch or the scroll bar), or an animation with an end in the view (an entrance and
// its delays, the chart's sweep, a fold, a bar sliding). Endless ones (a loading shimmer) do not count, nor transitions (a hover's
// colour, under the pointer that just pressed Refresh), nor what a redraw leaves alone: a sheet, a message, the note.
function inMotion(){
 if(still())return false
 if(astir()||gcGlide||pieces||performance.now()-scrolled<150)return true
 const app=$('#app')
 return (document.getAnimations?.()||[]).some(a=>a.playState==='running'&&!(window.CSSTransition&&a instanceof CSSTransition)&&app.contains(a.effect?.target)&&a.effect.getComputedTiming().endTime!==Infinity)
}
// Readings that came while the page was moving are drawn once it is at rest, looked at every 100 ms, and at most HOLD ms after they
// came. Drawn in the middle of the motion, they cost its frames, and the redraw ends an entrance or a sweep where it is (its
// element loses the class that runs it), so the motion jumps to its end. This happened most after a quiet minute: the press that
// changes the view also asks for new readings (used()), and they came 350 ms later, while the view was still going in.
// A choice the reader makes meanwhile draws them with the view it asks for, and ends this wait (render()).
const HOLD=2000
function afterMotion(since=performance.now()){
 clearTimeout(resting)
 resting=setTimeout(()=>{
  resting=0
  if(!data||signedOut||failed||late)return
  if(inMotion()&&performance.now()-since<HOLD)return afterMotion(since)
  render()
 },100)
}
// The next poll, in ms. It asks nothing if the page is hidden by then.
function arm(ms){
 clearTimeout(poll)
 poll=setTimeout(()=>{if(!document.hidden)refresh()},Math.max(0,ms))
}
// An ask the page makes of itself (an input, the tab shown again, the network back): never before the service's Retry-After.
// While failing, inputs ask at most once every 10 s, whatever the reader does; the tab shown again and the network back
// (soon) ask at once.
function askSoon(soon){
 const now=Date.now()
 if(busy||signedOut||document.hidden)return
 if(now<notBefore){clearTimeout(poll);clearTimeout(retry);retry=setTimeout(refresh,notBefore-now);return}
 if(!soon&&failed&&now-lastTry<10000)return
 refresh()
}
// The reader uses the page: back to the 60 s pace. An answer over 60 s old is renewed at once, once the press is done (a page
// drawn again under the finger could lose its click; a press that asks by itself, Retry, is not doubled); a younger one has its
// next poll brought forward to its 60 s cycle when the page was at the slower pace.
const OLD=()=>failed||Date.now()-fetched>PACE_USED*1000
function used(){
 const now=Date.now(),idle=now-touched>=USED_FOR
 touched=now
 if(!privateView||!fetched&&!failed)return
 if(OLD()){clearTimeout(soonly);soonly=setTimeout(()=>{if(OLD())askSoon()},350);return}
 if(idle&&!busy)arm(fetched+jitter(PACE_USED)-now)
}
// What a choice set moving: its parts (fly()), its chart's sweep and its rolling figures.
const astir=()=>!!flight||rolling.length>0||!!$('#app .plot.sweep')
// The owed redraw waits a moment after the selection clears, so the click that cleared it still lands.
let owed=0,owing=false,poll=0
document.addEventListener('selectionchange',()=>{
 if(!late)return
 clearTimeout(owed)
 owed=setTimeout(()=>{if(late&&getSelection().isCollapsed)render()},400)
})
// Another tab of this page closed a notice or brought notices back: this one follows at once. A key it closed is learned, so this
// tab, whose answer may be older, does not let go of it at its next drawing (see forget()).
if(privateView)addEventListener('storage',event=>{
 if(event.key!==null&&event.key!=='stelux-closed')return
 const now=storedNotes()
 if(now.length===closed.size&&now.every(k=>closed.has(k)))return
 const at=Date.now()
 for(const k of now)if(!closed.has(k))learned.set(k,at)
 for(const k of learned.keys())if(!now.includes(k))learned.delete(k)
 closed.clear()
 for(const k of now)closed.add(k)
 dropped.clear()
 if(!data)return
 // As with a refresh, a text being selected is left alone for now.
 const picked=getSelection()
 if(picked&&!picked.isCollapsed&&$('#app').contains(picked.anchorNode))late=true
 else render()
})
document.addEventListener('click',event=>{
 const mark=event.target.closest('[data-hint]')
 if(mark&&!mark.dataset.act){
  if(pinned&&noted===mark)hideNote()
  else{showNote(mark);pinned=true;tapped=performance.now()+400}
  return
 }
 hideNote()
 // A press on a stretch of the market chart with no reading opens the nearest one that has.
 const gap=!event.target.closest('[data-act]')&&event.target.closest('.market .cols')
 if(gap){
  let best=null,d=Infinity
  for(const b of gap.querySelectorAll('.mk[data-act]')){const r=b.getBoundingClientRect(),x=Math.abs(r.left+r.width/2-event.clientX);if(x<d){d=x;best=b}}
  if(best&&d<=40){best.click();return}
 }
 // A press outside an open sheet closes it.
 const sheet=$('#modal')
 if(event.target===sheet){
  // The clock sheet can hold values for several GPUs: a press outside drops none of them.
  if(beside(event)&&!(ck&&sheet.dataset.kind==='clocks'&&(!ck.out||ck.dirty)))sheet.close()
  return
 }
 // The logo: a plain click goes to the dashboard's home in place, without a reload: the overview of all hosts, from its top, in
 // the same language. With a modifier key (a new tab or window) the link is left to the browser.
 if(event.target.closest('#bar a.brand')){
  if(event.button||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return
  event.preventDefault()
  const from=screen
  screen='overview'
  host=-1
  history[from==='overview'?'replaceState':'pushState'](null,'',address())
  return answer(true)
 }
 const hit=event.target.closest('[data-act]'),k=hit?.dataset.act
 if(k==='language'){event.preventDefault();return langsOpen()?closeLangs(false):openLangs(event.detail===0)}
 if(k?.startsWith('lang=')){event.preventDefault();return pickLang(k.slice(5))}
 // A table line only answers a tap on a phone. Wider screens show all its columns, and a click there may be selecting text.
 if(!k||hit.localName==='tr'&&!narrow.matches)return
 // Safari does not focus a button it clicks. The page keeps the pressed control in place, and its marker glides, by the focus.
 if(hit.matches('button,[role=button]')&&document.activeElement!==hit)hit.focus({preventScroll:true})
 const from=screen,segment=event.target.closest('.toggle')?.querySelector('.on')?.getBoundingClientRect()
 let lift=false
 if(k==='close')return $('#modal').close()
 if(k.startsWith('tcol')){const [id,i]=k.slice(4).split('.').map(Number);return openColumn(id,i)}
 // Clear goes with the sorting it clears: the focus moves to the same table's first heading, where sorting starts again.
 if(k.startsWith('tclear')){const id=+k.slice(6);arranged.delete(tableKeys[id]);return answer(false,()=>$(`[data-act^="tcol${id}."]`)?.focus({preventScroll:true}))}
 // The rest of a long table, in place: the reader goes on from the first line that was not there, where focus moves.
 if(k.startsWith('tall')){
  const [id,cut]=k.slice(4).split('.').map(Number),key=tableKeys[id]
  whole.add(key)
  return answer(false,()=>{const row=document.querySelector(`[data-act^="tcol${id}."]`)?.closest('table')?.tBodies[0]?.rows[cut];if(row){row.tabIndex=-1;row.focus({preventScroll:true})}})
 }
 if(k.startsWith('tf-')&&filtering){
  const {key,i,items}=filtering,st=arranged.get(key)||{by:-1,dir:1,keep:{}}
  if(k==='tf-asc'||k==='tf-desc'){st.by=i;st.dir=k==='tf-asc'?1:-1}
  else if(k==='tf-reset'){delete st.keep[i];if(st.by===i)st.by=-1}
  else if(k==='tf-ok'){
   // As in a spreadsheet: with a search typed, Apply keeps the ticked values among those it found.
   const q=$('#tf-search')?.value.trim(),boxes=[...document.querySelectorAll('.tf-list input')]
   const picked=boxes.filter(x=>x.checked&&(!q||!x.closest('label').hidden)).map(x=>items[+x.value])
   if(picked.length===items.length)delete st.keep[i];else st.keep[i]=new Set(picked)
  }
  setArranged(key,{...st,keep:{...st.keep}})
  $('#modal').close()
  return answer(false)
 }
 if(k==='run'){
  const order=pending
  pending=null
  $('#modal').close()
  if(order&&data)send(order)
  return
 }
 if(k.startsWith('copy')){
  const line=k==='copyupdate'?updateLine():cmds(data.hosts[host])[+k.slice(4)]?.[1]
  if(line)(navigator.clipboard?navigator.clipboard.writeText(line):Promise.reject()).then(()=>toast(T('Copied','已复制')),()=>toast(T('Could not copy. Select the command and copy it by hand.','没能复制，请手动选中命令再复制。'),'orange'))
  return
 }
 if(/^tier\d+$/.test(k))return openTier(+k.slice(4))
 if(/^tiercheck\d+$/.test(k)&&privateView){
  tierWatch={i:+k.slice(9),at:data.time}
  const box=$('#modal .tierpanel .tiercheck')
  if(box)box.innerHTML=tierResult(data.hosts[tierWatch.i])
  return askSoon(true)
 }
 if(/^clocks\d+$/.test(k))return openClocks(+k.slice(6))
 if(/^pricing\d+$/.test(k))return openPricing(+k.slice(7))
 if(/^lockinfo\d+\.\d+$/.test(k)){const [a,b]=k.slice(8).split('.').map(Number);return openLock(a,b)}
 // A GPU's card opens its sheet. A press on something inside it that is a control of its own is that control's alone.
 if(k.startsWith('ginfo')){const own=event.target.closest('button,a,input,select,summary,[tabindex]');if(own&&own!==hit&&hit.contains(own))return;const j=k.indexOf('.');return openGpu(+k.slice(5,j),k.slice(j+1))}
 if(k.startsWith('idle')&&idlePress(k))return
 if(/^incsrc-(all|lium|pool)$/.test(k)){incSrc=k.slice(7);return answer(false)}
 if(/^gpu\d+\.\d+$/.test(k)){const [a,b]=k.slice(3).split('.').map(Number);return openClocks(a,b,'more')}
 if(/^pm(days|reach|tl|cards|ledger|gpus|pool|chart|gst|gmd|gso|gco)$/.test(k)){event.preventDefault();const was=pmAnchor();if(pmOpen()){closePm(false);if(was===hit)return}return openPm(hit,event.detail===0)}
 // A choice in the GPU filter: the page follows each one.
 if(/^pick(all|x[mg]|m[a-z]+|g\d+|h\d+|w)$/.test(k)||/^gs(earn|net|today|temp|watts|name|none)$/.test(k)){
  if(k==='pickall'){pick.mode.clear();pick.model.clear();pick.host.clear();pick.warn=false}
  else if(k==='pickxm'){pick.mode.clear();pick.warn=false}
  else if(k==='pickxg')pick.model.clear()
  else if(k.startsWith('gs'))setSort(k.slice(2))
  else if(k==='pickw')pick.warn=!pick.warn
  else if(k.startsWith('pickh')){const n=pickHosts()[+k.slice(5)];if(n)pick.host.has(n)?pick.host.delete(n):pick.host.add(n)}
  else if(k.startsWith('pickm')){const m=k.slice(5);if(PICK_MODES.includes(m))pick.mode.has(m)?pick.mode.delete(m):pick.mode.add(m)}
  else{const md=pickModels()[+k.slice(5)];if(md)pick.model.has(md)?pick.model.delete(md):pick.model.add(md)}
  history.replaceState(null,'',address())
  const gwas=cardsSeen()
  // One of several (an order, or "all") is a choice made: its menu closes, as the period's does. A box among several that can be
  // ticked together keeps the menu open for the next one; a press outside it, Escape or its button closes that.
  if(k.startsWith('gs')||/^pick(all|x[mg])$/.test(k))closePm(true)
  return answer(false,()=>{cardsMove(gwas);const b=pmAnchor(),m=pmOpen();if(!b||!m||!(pmAt?.kind in GF_PART))return;m.innerHTML=pickMenu(GF_PART[pmAt.kind]);pmPlace();m.querySelector(`[data-act="${k}"]`)?.focus({preventScroll:true})})
 }
 // The order of the per-GPU earnings tiles: a choice made closes its menu, and the tiles come in again from the first.
 if(/^co(income|net|rent|idle|time|cost|name|none)$/.test(k)){setCardSort(k.slice(2));closePm(true);gcAt=0;gcAnim=true;return answer(false)}
 if(hit.closest('#pmenu'))closePm(true)
 if(/^(days|reach|tl)range$/.test(k))return openRange(k.slice(0,-5))
 if(/^mkspan\d+\.\d+\.\d+$/.test(k)){const [i,a,b]=k.slice(6).split('.').map(Number);return openMarketSpan(i,a,b)}
 if(/^rday\d{4}-\d{2}-\d{2}$/.test(k))return rangePick(k.slice(4))
 if(k==='rprev'||k==='rnext')return rangeMonth(k==='rnext'?1:-1)
 if(/^clk\d+\.\d+$/.test(k)){const [a,b]=k.slice(3).split('.').map(Number);return openClocks(a,null,'',b)}
 if(/^clog\d+\.\d+$/.test(k)){const [a,b]=k.slice(4).split('.').map(Number);return openClocks(a,b,'log')}
 if(/^fans\d+\.\d+$/.test(k)){const [a,b]=k.slice(4).split('.').map(Number);return openClocks(a,null,'fan',b)}
 if(/^ck(gpu\d+|fan|reset|no|save)$/.test(k))return ckPress(k)
 if(/^sample\d+\.\d+$/.test(k)){const [a,b]=k.slice(6).split('.').map(Number);return openSample(a,b)}
 // A press asks at once, but never before the service's Retry-After (C-2): askSoon() then arms the ask for that moment.
 if(k==='refresh'){
  const wait=Math.ceil((notBefore-Date.now())/1000)
  if(wait>0&&!busy)toast(T('The service asked for a pause. The page asks again by itself in '+wait+' s.','服务要求稍候，页面会在 '+wait+' 秒后自动重试。'))
  return askSoon(true)
 }
 if(k.startsWith('mx'))return void cashPress(k)
 if(k==='addhost')return openAddHost()
 // The node ID guide opens and closes in place: no redraw, so what was typed and where the reader is stay as they are.
 if(/^setup [0-9a-f]{16}$/.test(k))return openSetup(k.slice(6))
 if(k==='setupnew'&&setupNow)return makeCode(setupNow.h,true)
 if(k==='gcprev'||k==='gcnext'){
  const t=$('#gctrack')
  if(t){
   // A press during a glide goes on from where that glide is going, so quick presses each turn one page.
   const s=gcStep(t),per=Math.max(1,Math.round((t.clientWidth+14)/s)),last=Math.max(0,t.children.length-per),from=gcGlide?gcGlide.to:Math.round(gcX(t)/s)
   gcGo(Math.max(0,Math.min(last,from+(k==='gcnext'?per:-per))))
  }
  return
 }
 if(/^pro\d+$/.test(k))return openPro(+k.slice(3))
 if(k==='promake')return makeProCode()
 if(k==='pronew'&&proNow){proNow={...proNow,code:null,exp:null,err:null,dirty:true};proRedraw();return makeProCode()}
 if(k==='procopy'){
  const line=proNow?.code?proCmd(proNow.code):''
  if(line)(navigator.clipboard?navigator.clipboard.writeText(line):Promise.reject()).then(()=>{proCopied=Date.now();proRedraw()},()=>{proCopied=-Date.now();proRedraw()})
  return
 }
 if(/^wname \d+$/.test(k)){const h=data?.hosts[+k.slice(6)];if(h&&navigator.clipboard)navigator.clipboard.writeText(workerName(h)).then(()=>toast(T('Worker name copied','矿工名已复制'),'green'),()=>{});return}
 if(k==='setuphow'){setupHow=!setupHow;setupRedraw();if(setupHow)$('#howguide')?.scrollIntoView({block:'nearest',behavior:'smooth'});return}
 if(k==='howpc'||k==='howrig'){howMode=k==='howpc'?'pc':'rig';setupRedraw();return}
 if(k==='sshcopy'){
  const code=setupNow?.code,line=code&&sshOk()?sshLine(code):''
  if(line)(navigator.clipboard?navigator.clipboard.writeText(line):Promise.reject()).then(()=>{sshCopied=Date.now();sshShow()},()=>toast(T('Could not copy. Select the line and copy it by hand.','没能复制，请手动选中这一行再复制。')))
  return
 }
 if(k==='sshfile'){
  const code=setupNow?.code
  if(!code||!sshOk())return
  // Plain ASCII, CRLF: cmd.exe reads it as is. Inside double quotes the pipe reaches the machine, not cmd.
  const body=['@echo off','title Stelux AI - install monitoring',`echo Installing the dashboard's monitoring on ${sshAt.host} ...`,'echo When asked, type the machine password. Nothing shows while you type.','echo.',sshLine(code),'echo.','echo This window can be closed once the dashboard shows the machine.','pause',''].join('\r\n')
  const a=Object.assign(document.createElement('a'),{href:URL.createObjectURL(new Blob([body],{type:'application/octet-stream'})),download:'stelux-install-monitoring.cmd'})
  document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
  toast(T('Downloaded. Double-click it while the command still works.','已下载。请在命令有效期内双击运行。'))
  return
 }
 if(k==='setupcopy'){
  const line=setupNow?.code?setupCmd(setupNow.code):''
  if(line)(navigator.clipboard?navigator.clipboard.writeText(line):Promise.reject()).then(()=>{setupCopied=Date.now();setupRedraw()},()=>{setupCopied=-Date.now();setupRedraw()})
  return
 }
 if(k==='setupshow'){const i=setupFor(setupNow?.h)?.host;$('#modal').close();if(Number.isInteger(i)&&data?.hosts[i]){screen='overview';render();requestAnimationFrame(()=>document.querySelectorAll('#app section.host')[i]?.scrollIntoView({block:'start',behavior:'smooth'}))}return}
 if(k==='idhelp'){idHelp=!idHelp;hit.setAttribute('aria-expanded',String(idHelp));const g=$('#idhelp');if(g){g.hidden=!idHelp;if(idHelp)g.scrollIntoView({block:'nearest',behavior:'smooth'})}return}
 if(/^(addn|hiden|undon) [0-9a-f]{16}$/.test(k)){const [a,h]=k.split(' ');if(hit.closest('#modal[data-kind="bell"]'))$('#modal').close();return placeNode(h,a==='addn'?'added':a==='hiden'?'hidden':null)}
 if(k.startsWith('shut '))return dismiss(k.slice(5))
 if(k==='bell')return modal(T('Notifications','通知'),`<div class="bells">${bellList()}</div>`,true,'bell')
 if(k.startsWith('unshut1 ')){const x=k.slice(8);if(noteKey.test(x)){letGo(x);keep();render()};return}
 if(/^manage\d+$/.test(k)&&hit.closest('#modal[data-kind="bell"],#modal[data-kind="pro"]'))$('#modal').close()
 if(k==='unshut'){reveal();return}
 if(hit?.closest('#acctmenu')&&k!=='profile')closeProfile(false)
 if(k==='logout'&&cloud)return signOut(false)
 if(k==='logoutall'&&cloud)return signOut(true)
 if(k==='profile'){event.preventDefault();return profileOpen()?closeProfile(true):openProfile(event.detail===0)}
 if(k==='meretry')return loadMe()
 if(k==='pme')return panelMe()
 if(k==='pprefs')return panelPrefs()
 if(k==='psec')return panelSec()
 if(k==='pws-set')return panelWs()
 if(k==='pteam')return panelTeam()
 if(k==='pbill')return panelBill()
 if(k==='padmin')return panelAdmin()
 if(k==='pws')return panelWsPick()
 if(k?.startsWith('wspick '))return pickWs(k.slice(7))
 if(k?.startsWith('revoke '))return revoke(k.slice(7))
 if(k==='showhidden')showAll=!showAll
 else if(k==='paston'||k==='pastoff'||k==='pasttoggle'){withGone=k==='pasttoggle'?!withGone:k==='paston';try{localStorage.setItem('stelux-past',withGone?'1':'0')}catch{}}
 else if(k==='reopen'){for(const x of [...closed])letGo(x);keep();$('#modal').close()}
 else if(k==='settings')return openSettings()
 else if(k==='help'){
  return modal(T('About this dashboard','看板说明'),`<p>${cloud?T('Each host sends a read-only snapshot every minute. Missing or stale readings are hidden. The controller runs on the host.','各台主机每分钟发送一次只读快照。缺失或过期的数据会隐藏。调价和锁频始终在矿机运行。'):privateView?T('Your local viewer reads only the selected metrics over SSH. Closing the viewer ends updates. Pricing and the Pearl controller keep running on the hosts.','本机通过 SSH 只读采集指定指标。关闭连接窗口停止刷新，矿机上的自动调价和 Pearl 锁频继续运行。'):T('Explore a fictional fleet. Sign in for your private fleet. This page never asks for a Lium key or an SSH password.','公开页面仅展示虚拟主机。登录后查看私人主机。网页无需输入 Lium 密钥或 SSH 密码。')}</p>
  <p>${T('Select a chart point for the daily breakdown. Days run midnight to midnight on your own clock. What Lium has not settled yet is estimated and marked ≈ until it settles. Power cost is the service\'s metered energy at the wall (GPUs and CPU from their counters, the rest of each host from the settings, plus the power supply\'s loss), each hour at its time-of-use price. Where the service has no metered energy, it is estimated from the GPUs\' current draw and says so. Times use your own zone ('+zone()+'), with UTC on hover. Ledger tables keep Lium\'s UTC billing days.','选择图表中的日期可查看当天明细。每天按你的本地时间从零点到零点计算。Lium 尚未结算的部分先按估算计入，标为 ≈，结算后换成实际金额。电费按服务实测的整机耗电计算（显卡和 CPU 来自计数器，主机其他部分按设置估算，再加电源损耗），每小时按当时的分时电价计价；服务没有实测电量时，按显卡当前功耗估算并标明。时间按本地时区（'+zone()+'）显示，鼠标悬停可看 UTC；账单日按 UTC 划分。')}</p>
  ${canFix()?`<p>${T('Repairs are a fixed short list. Each one is sent only after you confirm it, and the host carries it out itself. None of them changes a price or touches a running rental.','修复操作只有固定的几种，每一次都要你确认后才下发，由主机自己执行；都不会改价格，也不影响正在运行的租约。')}</p>`:''}
  <p>${T('What normally puts itself right (a sync on the platform, a short drop, idle pay after a rental) is listed under Needs attention only once it has lasted longer than usual. Until then the host page lists it under Recovering by itself.','通常会自行恢复的情况（平台同步、短暂掉线、出租结束后的空闲补助等），只有持续超过正常时间才会列入「需要处理」；在那之前，它列在主机页的「正在自动恢复」里。')}</p>
  <p>${privateView?T('A notice you close stays closed in this browser until what it told is over, and shows again the next time. Only which notice was closed is kept there, never a reading or a host name.','关闭的提示在这个浏览器里保持关闭，直到对应的情况结束，下次出现时会再次显示。浏览器只记下关闭了哪一条，不保存读数和主机名。')+' '+T('The bell keeps the titles of past notices and when they were seen, for 30 days; signing out clears them.','铃铛会保存过去 30 天提示的标题和出现时间；退出登录时清除。'):T('A notice you close stays closed for this visit.','关闭的提示在本次访问期间保持关闭。')}</p>
  <a class="link" href="${href()}">${T('Pearl clock lock guide','查看 Pearl 锁频教程')} ${I('arrow')}</a>${glossary()}`,true)
 }
 // A page tab needs no readings: without them the page draws that tab's outline (or the outage panel), and fills it once they come.
 else if(k in labels()){screen=k;lift=true}
 else if(!data)return
 else if(k==='rate')return openTariff()
 else if(k==='useold'){
  const input=$('#t-default'),f=$('#tariff')
  // A default price is the time-of-use one. With the bill's average chosen, its field is hidden: time-of-use is chosen first, so
  // the reader sees the price go in. Nothing is saved until Save.
  if(input&&f&&N(offer)){
   mode='tou'
   const pick=f.querySelector('[name="t-mode"][value="tou"]')
   if(pick)pick.checked=true
   f.querySelector('.billform').hidden=true
   f.querySelector('.tou').hidden=false
   input.value=offer
   input.focus()
  }
  offer=null
  hit.closest('.offer')?.remove()
  return
 }else if(k==='bandadd'||/^banddel\d$/.test(k)){
  if(readOnly()||!$('#tariff'))return
  draft=readTariff(true)
  if(k==='bandadd'){if(draft.rates.bands.length<8)draft.rates.bands.push({days:'weekdays',from:'15:00',to:'19:00',rate:N(draft.rates.default)?draft.rates.default:0})}
  else draft.rates.bands.splice(+k.slice(7),1)
  showTariff()
  if(k==='bandadd')$('#tariff .band:last-of-type select')?.focus()
  return
 }else if(k==='hostsall'){
  return hostsSheet()
 }else if(k==='csvpayouts'){
  payoutFile()
 }else if(k==='csvledger'){
  return ledgerFile(series())
 }else if(k==='csvcards'){
  return by==='month'&&cardHistory()?.months?cardsFile(series()):dayCardsFile(series())
 }else if(k.startsWith('src')){return openSource(k.slice(3))
 // cs<host>.<source>.<card id>: the id comes last and is taken whole, a '.' in it too.
 }else if(k.startsWith('cs')){const s=k.slice(2),a=s.indexOf('.'),b=s.indexOf('.',a+1);return openCardSource(+s.slice(0,a),s.slice(b+1),s.slice(a+1,b))
 }else if(k.startsWith('tl')){const [i,id]=tlParts(k.slice(2));return openActivity(+i,id)
 }else if(/^hour\d+$/.test(k)){return openHour(+k.slice(4))
 }else if(k.startsWith('detailu')){return openBillDay(k.slice(7))
 }else if(k.startsWith('detail')){return openDay(+k.slice(6))
 }else if(k.startsWith('grow')){return openGpuDay(k.slice(4))
 }else if(k==='gall'){
  whole.add(tableKey('gpuledger'))
  return answer(false,()=>{const r=[...document.querySelectorAll('.percard .gdesk tr.gband,.percard .gphone .gdaycard')].filter(x=>x.getClientRects().length)[7];if(r){r.tabIndex=-1;r.focus({preventScroll:true})}})
 }else if(k==='records'){
  return modal(T('Repair log · last 24 hours','操作记录 · 最近 24 小时'),`<div class="log">${repairLog()}</div>`,true,'records')
 }else if(/^setask\d+-[1-9]\d{0,3}$/.test(k)){
  const [i,to]=k.slice(6).split('-')
  if(data.hosts[+i]&&canFix())ask(+i,'ask.'+to)
  return
 }else if(/^fix\d+-[a-z]+$/.test(k)){
  const [i,action]=k.slice(3).split('-')
  if(data.hosts[+i]&&Object.hasOwn(acts(),action)&&canFix())ask(+i,action)
  return
 }else if(k==='home'){screen='overview';host=-1;lift=true}
 else if(k.startsWith('manage')){host=+k.slice(6);screen='manage';lift=true}
 else if(/^tunepage\d+$/.test(k)){$('#modal').close();host=+k.slice(8);screen='tune';lift=true}
 else if(k==='byday'||k==='bymonth')by=k.slice(2)
 else if(/^days(7|14|30)$/.test(k)){period=+k.slice(4);dayRange=null;dayHrs=0}
 else if(/^days(8|24)h$/.test(k)){dayHrs=+k.slice(4,-1);period=1;dayRange=null}
 else if(/^span\d+$/.test(k)&&[8,24,48,168,720].includes(+k.slice(4))){tlSpan=+k.slice(4);tlRange=null}
 else if(/^reach(7|30)$/.test(k)){reach=+k.slice(5);reachRange=null;reachHrs=0}
 else if(/^reach(8|24)h$/.test(k)){reachHrs=+k.slice(5,-1);reach=1;reachRange=null}
 else if(k==='all')host=-1
 else if(['area','bar'].includes(k))style=k
 else if(/^mv(lines|bars|curve)$/.test(k)){mview=k.slice(2);try{localStorage.setItem('stelux-mview',mview)}catch{}}
 else if(/^gv(tiles|compact|list)$/.test(k)){gnew=!still();gview=k.slice(2);try{localStorage.setItem('stelux-gview',gview)}catch{}}
 // A page change adds a history entry so Back returns to the previous page. Other choices update the entry in place.
 history[screen===from?'replaceState':'pushState'](null,'',address())
 // The marker of a row of choices starts to glide to the one just chosen at once. The page drawn after it leaves that choice
 // gliding (morph()); a row of choices drawn anew takes the glide over where it has got to.
 const at=performance.now()
 if(segment&&hit.matches('.toggle button')&&!hit.classList.contains('on')){
  for(const b of hit.parentNode.children){b.classList.toggle('on',b===hit);if(b.hasAttribute('aria-pressed'))b.setAttribute('aria-pressed',b===hit)}
  glide(hit,segment,at)
 }
 answer(lift,()=>{
  if(gnew){gnew=false;cardsMove(new Map())}
  const picked=document.activeElement
  if(segment&&picked?.matches?.('.toggle .on')&&!picked.classList.contains('glide'))glide(picked,segment,at)
 })
})
// The bill's average follows its two figures as they are typed.
// Step 2's form: what is typed shows at once in the line to paste.
function sshShow(){const o=$('#sshout');if(o&&setupNow?.code)o.innerHTML=sshOut(setupNow.code)}
document.addEventListener('input',e=>{
 if(/^ck-(cap|eco|off|temp|min|from)(-n)?$/.test(e.target.id))return ckInput(e.target)
 const id=e.target?.id
 if(id==='ssh-host'||id==='ssh-user'||id==='ssh-port'){
  sshAt[id.slice(4)]=e.target.value.trim()
  try{localStorage.setItem('stelux-ssh',JSON.stringify({user:sshAt.user,port:sshAt.port}))}catch{}
  sshCopied=0;sshShow();return
 }

 if(e.target.id==='tf-search'){
  const q=e.target.value.trim().toLowerCase()
  for(const l of document.querySelectorAll('.tf-list label'))l.hidden=!!q&&!l.dataset.q.includes(q)
  return
 }
 if(e.target.id!=='t-usd'&&e.target.id!=='t-kwh')return
 const n=id=>{const v=$('#'+id)?.value;return String(v??'').trim()===''?NaN:+v},out=$('#t-avg')
 if(out)out.innerHTML=avgText({usd:n('t-usd'),kwh:n('t-kwh')})
})
document.addEventListener('change',e=>{
 if(e.target.name==='t-mode'){mode=e.target.value;const f=$('#tariff');if(f){f.querySelector('.billform').hidden=mode!=='bill';f.querySelector('.tou').hidden=mode!=='tou'}return}
 if(e.target.id==='tf-all'){for(const x of document.querySelectorAll('.tf-list label:not([hidden]) input'))x.checked=e.target.checked;return}
 if(e.target.name==='s-hide'){hideAfter=+e.target.value;showAll=false;try{localStorage.setItem('stelux-hide',String(hideAfter))}catch{};savePref({hide:hideAfter});answer(false);return}
 if(e.target.name==='p-lang'){pickLang(e.target.value).then(()=>{if($('#modal').open&&$('#modal [name=p-lang]'))panelPrefs()});return}
 if(e.target.id==='t-zone'){const o=$('#t-zone-other');if(o){o.hidden=e.target.value!=='other';if(!o.hidden)o.focus()}return}
 if(e.target.id==='ck-mem')return ckInput(e.target)
 if(e.target.id==='r-a'||e.target.id==='r-b')return rangeTyped()
 if(e.target.id==='mx-pm')prefMethod(e.target.value)
 if(e.target.id==='mx-file'){const f=e.target.files?.[0],m=$('#mx-imethod')?.value;if(f&&f.size<=2e6)f.text().then(t=>{payDraft={csv:t,method:m,account:$('#mx-acc')?.value};payImport()});else if(f)toast(T('That file is larger than 2 MB.','文件超过 2 MB。'),'orange');return}
 if(e.target.name==='mx-mf'){payDraft.mf=e.target.value==='1';payDraft.method=$('#mx-imethod')?.value;payDraft.account=$('#mx-acc')?.value;return payImport()}
 if(e.target.name==='mx-m')return matchSum()
 if(e.target.id==='gcmodel'){gcModel=e.target.value;gcAt=0;gcAnim=true;answer(false);return}
 if(e.target.id!=='filter')return
 const from=screen
 host=+e.target.value
 // The host page needs a host. With all hosts chosen it gives way to the overview.
 if(screen==='manage'&&host<0)screen='overview'
 history[screen===from?'replaceState':'pushState'](null,'',address())
 answer(false)
})
// Back and forward put the whole page in at once: the browser restores the scroll position right after, and needs the page's full height.
// After Sign out the page has no parts left to put in: Back then only changes the address.
addEventListener('popstate',()=>{if(signedOut)return;readAddress();history.replaceState(null,'',address());$('#modal').close();render();finish()})
$('#modal').addEventListener('submit',e=>{
 e.preventDefault()
 if(e.target.id==='pmeform')return saveMe(e.target)
 if(e.target.id==='rangeform'&&data)return rangeApply()
 if(e.target.id==='nodeform'&&data)return addById()
 if(e.target.id==='payform'&&data)return void paySave()
 if(e.target.id==='payimport'&&data)return void importSend()
 if(e.target.id==='matchform'&&data)return void matchSend()
 if(e.target.id==='gotform'&&data)return void gotSend()
 if(e.target.id==='prefform'&&data)return void prefSave()
 if(e.target.id!=='tariff'||!data)return
 const v=readTariff(),wrong=tariffError(v),say=$('#t-error')
 say.textContent=wrong
 say.hidden=!wrong
 if(wrong)return say.scrollIntoView({block:'nearest'})
 saveTariff(v)
})
const langReady=lng==='en'||zh?null:useLang(lng).catch(()=>{lng='en';zh=false})
if(location.origin==='https://stelux.ai'&&!new URLSearchParams(location.search).has('demo')){
 location.replace('https://gpu.stelux.ai/'+(new URLSearchParams(location.search).has('lang')?'?lang='+lang():''))
}else if(privateView){
 Promise.resolve(langReady).then(loadMe).then(()=>refresh())
 // Back on the tab: an answer under 45 s old is still fresh, so nothing is asked and the poll is armed for the rest of its
 // cycle; an older one is renewed at once. (Only a return counts: a "visible" with no hidden before it asks as it always did.)
 // (Shown is not used: a window uncovered but not touched keeps the slower pace. Coming back to a tab focuses its window,
 // and that focus counts as use.)
 const back=()=>{
  const was=hiddenOnce;hiddenOnce=false
  if(was&&!failed&&fetched&&Date.now()-fetched<FRESH){if(!busy)arm(fetched+jitter(pace())-Date.now());return}
  askSoon(true)
 }
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){hiddenOnce=true;clearTimeout(poll);return}
  back()
 })
 for(const t of ['pointerdown','keydown','wheel','touchstart'])addEventListener(t,used,{capture:true,passive:true})
 addEventListener('focus',used)
 // The network back (a phone off the train, Wi-Fi again): ask at once rather than wait out the back-off (up to 300 s).
 window.addEventListener('online',()=>{if(failed)askSoon(true)})
 window.addEventListener('pageshow',event=>{if(event.persisted){hiddenOnce=true;back()}})
 if(cloud)window.addEventListener('pagehide',()=>{data=null;kept=null;$('#modal')?.close();$('#app')?.replaceChildren()})
}else{
 // The demo draws in a task of its own once its script has run: one long task (the script, then the first page) would hold a
 // slow phone for half a second before it could draw anything.
 if(langReady)langReady.then(()=>setTimeout(render));else setTimeout(render)
}
