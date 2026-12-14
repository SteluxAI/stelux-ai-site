// Keep live requests on the same origin. Public demo sessions cannot request live data.
const cloud=location.origin==='https://fleet.stelux.ai'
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
let zh = new URLSearchParams(location.search).get('lang')?.startsWith('zh') || false
const T=(en,cn)=>zh?cn:en
const $=s=>document.querySelector(s)
const icons={
 overview:'M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z',
 earn:'M3 19V5m0 14h18M6 14l5-5 4 3 6-7m-5 0h5v5',
 tune:'M4 6h9m4 0h3M4 18h3m4 0h9M13 4h4v4h-4zM7 16h4v4H7z',
 pulse:'M2 12h5l3-9 4 18 3-9h5',
 refresh:'M20 11a8 8 0 1 0-2 6m2-12v6h-6',
 help:'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0M9 9a3 3 0 1 1 5 2c-1 1-2 1-2 3m0 3v.1',
 bolt:'M13 2 4 14h7l-1 8L20 9h-8z',
 next:'M5 12h14m-6-6 6 6-6 6', back:'M19 12H5m6-6-6 6 6 6',
 globe:'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20',
 cpu:'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
 clock:'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0M12 6v6l4 2',
 close:'M5 5l14 14M5 19 19 5', tick:'M4 12l5 5L20 6',
 line:'M2 17l7-7 5 4 8-9', bars:'M5 20v-5m7 5V5m7 15V9',
 arrow:'M6 18 18 6M7 6h11v11', edit:'M4 20l4-1L21 6l-3-3L5 16zM15 6l3 3',
 info:'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0M12 11v6m0-9.1v.1',
 shield:'M12 2l8 3v6q0 7-8 11-8-4-8-11V5zM8 12l3 3 5-6'}
const I=(id,w=17)=>`<svg width="${w}" height="${w}" viewBox="0 0 24 24" stroke-width="1.7" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[id]}"/></svg>`
const N=Number.isFinite
const num=(x,places=0,suffix='')=>N(x)?x.toFixed(places)+suffix:'—'
const usd=(x,p=2)=>N(x)?(x<0?'−':'')+'$'+Math.abs(x).toFixed(p):'—'
const pct=x=>N(x)?num(x*100,1,'%'):'—'
const sum=(rows,fn)=>rows.reduce((a,r)=>a+(N(fn(r))?fn(r):0),0)
const day=t=>new Date(t*1000).toISOString().slice(0,10)
const dateLabel=d=>d.slice(5).replace('-','/')
const pad=n=>String(n).padStart(2,'0')
// Times show in the viewer's own zone. The UTC value stays on hover. Ledger days remain UTC days.
const clock=(t,full=false)=>{
 if(!t)return '—'
 const d=new Date(t*1000)
 return (full?pad(d.getMonth()+1)+'-'+pad(d.getDate())+' ':'')+pad(d.getHours())+':'+pad(d.getMinutes())+':'+pad(d.getSeconds())
}
const stamp=(t,full=false)=>t?`<time datetime="${new Date(t*1000).toISOString()}" title="${new Date(t*1000).toISOString().slice(0,19).replace('T',' ')} UTC">${clock(t,full)}</time>`:'—'
const zone=()=>{const m=-new Date().getTimezoneOffset(),a=Math.abs(m);return 'UTC'+(m<0?'−':'+')+Math.floor(a/60)+(a%60?':'+pad(a%60):'')}
const rollover=()=>{const d=new Date(Math.floor(Date.now()/864e5)*864e5);return pad(d.getHours())+':'+pad(d.getMinutes())}
// The pricing review runs at 13:00 New York time. Returns that moment on the viewer's clock.
function review(){
 try{
  const now=Math.floor(Date.now()/1000)*1000
  const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',second:'numeric'}).formatToParts(now).map(v=>[v.type,+v.value]))
  const at=new Date(Date.UTC(p.year,p.month-1,p.day,13)-(Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second)-now))
  return pad(at.getHours())+':'+pad(at.getMinutes())
 }catch{return ''}
}
const e=s=>String(s??'—').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]))
const point=(color='green')=>`<i class="dot ${color}"></i>`
const badge=(name,color='green')=>`<span class="badge ${color}">${point(color)}${name}</span>`
const button=(action,name,body,cls='')=>`<button type="button" data-act="${action}" class="${cls}" title="${name}" aria-label="${name}">${body}</button>`
const modes=()=>({pearl:T('Pearl mining','Pearl 挖矿'),rented:T('AI rental','AI 出租'),standby:T('Standby','待机'),unknown:T('Unverified','未核实')})
const tones={pearl:'green',rented:'violet',standby:'gray',unknown:'orange'}
// One name per page: the tab label is also the page heading.
const labels=()=>({overview:T('Overview','总览'),earn:T('Earnings','收益'),tune:T('Auto pricing','自动调价'),pulse:T('GPU monitor','显卡监控')})
const tabs={overview:'overview',earn:'earnings',tune:'pricing',pulse:'gpus'}
const heads=()=>[T('Rental fees','租金'),T('Idle pay','空闲奖励'),T('Rented extra','出租奖励'),T('Adjustments','调整项')]
// Plain-language notes: shown beside each term and listed in the help dialog.
const notes=()=>({
 idle:[T('Idle pay','空闲奖励'),T('Lium\'s reward for GPUs that are online without a renter. It shows as pending until it settles, and pending amounts stay out of the total.','Lium 给在线但没有租客的显卡结算的奖励。结算前显示「待结算」，不计入合计。')],
 extra:[T('Rented extra','出租奖励'),T('A reward settled on top of rental fees for rented time. It shows as pending until it settles.','显卡出租期间，在租金之外结算的奖励。结算前显示「待结算」。')],
 adj:[T('Adjustments','调整项'),T('Additions or deductions the platform applies to the node ledger.','平台对节点账单做的加减修正。')],
 recorded:[T('Recorded','计入合计'),T('Rental fees plus settled rewards plus adjustments. Pending rewards are left out until they settle. This is the ledger, not a payout balance.','租金 + 已结算的奖励 + 调整项。待结算的奖励暂不计入。这是账单记录，不等于已到账金额。')],
 net:[T('Net (est.)','净收益（估算）'),T('Recorded earnings minus the estimated GPU power cost for the same days.','已记录收益减去同一段时间的显卡电费估算。')],
 split:[T('Per-GPU split','按卡分摊'),T('Lium settles per host and day, never per GPU. On a host with several GPUs each figure is that card\'s share: rent in proportion to its own lease time × lease rate, rewards in proportion to its rented or free time, adjustments equally. The cards always add up to the host ledger. A single-GPU host needs no split.','Lium 按主机、按天结算，没有每张卡的数字。多卡主机上，每张卡的金额是分摊出来的：租金按它自己的租约时长 × 单价的比例分，奖励按它出租或空闲的时长分，调整项平分。各卡相加始终等于主机账单。单卡主机不需要分摊。')],
 even:[T('Equal split','均分'),T('Part of this day had no matching lease record, so that part was divided equally between the host\'s cards.','这一天有金额找不到对应的租约记录，这部分在主机的各张卡之间平均分配。')],
 hours:[T('Rented time','出租时长'),T('How long this card was under a lease, from lease samples taken every 5 minutes. Time with no valid sample is left out.','这张卡处于出租状态的时间，来自每 5 分钟一次的租约采样。没有有效采样的时间不计入。')],
 kwh:[T('Metered energy','实测耗电'),T('Each card\'s power reading is added up once a minute. Where readings are missing, the gap is filled at the average of the metered time and the figure is marked ≈.','每分钟累计一次每张卡的功耗读数。缺少读数的时间按已计量部分的平均功耗补足，数字前标 ≈。')],
 est:[T('Lease estimate','本次租约估算'),T('Rent on this lease up to the latest reading: elapsed time × the lease rate. It is separate from the ledger, so nothing is counted twice.','这笔租约到最近一次读数为止的租金：已运行时长 × 租约单价。它与账单分开统计，不会重复计入。')],
 pearl:[T('Pearl mining','Pearl 挖矿'),T('With no renter, the GPU runs Lium\'s official Pearl mining job.','没有租客时，显卡运行 Lium 官方的 Pearl 挖矿任务。')],
 standby:[T('Standby','待机'),T('Neither rented nor mining Pearl.','既没有出租，也没有在挖 Pearl。')],
 lock:[T('Idle clock lock','空闲锁频'),T('While a GPU mines Pearl, the guard locks its memory to 810 MHz and caps the core clock to cut power. Both locks are released when a rental order arrives.','显卡挖 Pearl 时，锁频服务把显存锁在 810 MHz 并限制核心频率，以降低功耗。接到租约时会解除这两种锁。')],
 clock:[T('Memory clock','显存频率'),T('810 MHz means the idle clock lock is on: the card is mining Pearl at reduced power. Wide screens add a shield beside it. A rented card runs unlocked at its normal clock.','显示 810 MHz 时，空闲锁频正在生效：这张卡在低功耗挖 Pearl（宽屏上旁边有盾牌图标）。出租中的卡不上锁，按正常频率运行。')],
 ask:[T('Asking price','当前挂牌'),T('The hourly price per GPU a new renter pays now. Leases already running keep their own rate.','新租客现在租用时，每张显卡每小时的价格。已在运行的租约仍按各自的单价。')],
 eligible:[T('Idle pay status','空闲奖励资格'),T('Whether this host currently qualifies for idle pay.','这台主机目前是否符合领取空闲奖励的条件。')],
 guard:[T('Guard service','锁频服务'),T('The program on the host that sets and releases the clock locks.','主机上负责设锁和解锁的程序。')],
 marker:[T('Memory lock marker','显存锁定标记'),T('A marker the guard leaves while a card is locked. Expect Present while mining Pearl and Absent on a rented card.','锁频服务设锁时留下的标记。挖 Pearl 时应为「有锁」，出租中的卡应为「无锁」。')],
 created:[T('Order created','平台创建'),T('When the platform created this rental order.','平台创建这笔租约的时间。')],
 release:[T('Release after order','接单后解除锁定'),T('Seconds from order creation until this card\'s clock locks were released.','从平台创建租约，到这张卡解除频率锁所用的秒数。')],
 pod:[T('Pod after order','接单后容器启动'),T('Seconds from order creation until the renter\'s container started.','从平台创建租约，到租客容器启动所用的秒数。')],
 handoff:[T('Rental handoff','租约切换'),T('A log of lock, release and platform-check events. Platform checks are included, so a release on its own does not confirm a rental.','设锁、解锁和平台检查的记录。其中也包含平台自检，所以单独一条解锁记录不能证明发生了出租。')],
 range:[T('New lease range','新租约区间'),T('The lowest and highest price auto pricing may set. Only new leases are affected.','自动调价可以设定的最低价和最高价。只影响新租约。')],
 replay:[T('Replay matched','重算一致'),T('The decision was recomputed from the saved inputs and came out the same.','用保存的数据把这次决定重新算了一遍，结果相同。')],
 market:[T('Market samples','市场采样'),T('Market prices recorded at regular intervals. Each bar is one reading.','定时记录的市场报价。每根柱子是一次读数。')],
 yesterday:[T('Prior day median','昨日中位数'),T('The median of market readings from the full day before the pricing reference. 6/6 means all 6 expected readings arrived.','调价基准的前一个完整日里，市场报价的中位数。「6/6」表示应有的 6 次读数都已取得。')],
 morning:[T('Morning median','今日调价前中位数'),T('The median of readings taken on the reference day before the 13:00 ET review. 4 are expected.','基准日当天、美东 13:00 评估之前的市场报价中位数，应有 4 次读数。')],
 available:[T('Available median at review','调价时可租中位数'),T('The median asking price of comparable hosts that were available to rent at review time, and how many there were.','评估时市场上可租的同类主机报价的中位数，以及这些主机的数量。')],
 share:[T('Rental share lower bound','出租率下限'),T('The share of the last 7 days this host was confirmed rented. Unsampled time counts as not rented, so the true figure may be higher.','近 7 天里确认处于出租状态的时间占比。没有采样到的时间按未出租计算，所以实际可能更高。')],
 coverage:[T('Observation coverage','有效采样覆盖'),T('The share of the last 7 days with valid readings.','近 7 天里取得有效读数的时间占比。')],
 wait:[T('Median rebooking wait','再出租等待中位数'),T('The typical gap between one rental ending and the next one starting.','一笔租约结束到下一笔开始，中间等待时间的中位数。')],
 waits:[T('Completed waits','再出租次数'),T('How many times the host was rented again after a rental ended, within the window.','这段时间内，退租后再次租出的次数。')]})
const hint=(name,text)=>`<button type="button" class="hint" data-hint="${e(text)}" data-name="${e(name)}" aria-label="${e(name+(zh?'：':': ')+text)}">${I('info',14)}</button>`
const tipFor=k=>hint(...notes()[k])
const fields=['rent','idle','extra','adj']
const amount=r=>sum(fields,k=>r.pending&&['idle','extra'].includes(k)?0:r[k])
const total=(rows,k)=>sum(rows,r=>r.pending&&['idle','extra'].includes(k)?0:r[k])
// One ledger day of the fictional fleet: host i, k days ago.
const demoDay=(time,i,k)=>({date:day(time-86400*k),
 rent:((i?2:4)+[.9,3.2,1.8,2.65,.55,1.34,.24,2.1][(k+i)%8])*(k===0?.6:1),
 adj:0,idle:k===0?null:.52+.15*((k+i)%4),extra:k===0?null:.13,pending:k===0})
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
function demo(){
 const time=Math.floor(Date.now()/1000)
 const hosts=['RTX 4090','RTX 5080'].map((model,i)=>{
   const floor=i?.24:.31
   const ledger=Array.from({length:30},(_,k)=>demoDay(time,i,k))
   const cards=Array.from({length:i?1:2},(_,index)=>{
     const ai=!i&&!index
     return {index,label:['NVIDIA','MSI'][index],id:[['7c41e9a2','b03f58d6'],['2e9d07c4']][i][index],name:model,temp:ai?67:i?54:56,mem:ai?10501:810,core:ai?2520:i?2240:1785,
       watts:ai?286:i?151:174,cap:ai?450:250,fan:ai?71:57,load:ai?96:99,used:ai?18562:321,vram:i?16384:24576,
       locked:!ai,guard:true,mode:ai?'rented':'pearl',lease:ai?{start:time-4250,rate:floor,running:true}:null}
   })
   const history=Array.from({length:7},(_,k)=>({at:time-86400*k-2160,action:'hold',reason:'collecting_seven_days_at_current_price',price:floor,ok:true}))
   return {at:time,model,floor,ceiling:floor+.01,price:floor,auto:true,sampling:true,paid:'paid',online:true,issues:[],
     ledger,cards,history,last:history[0],replay:true,reference:{yesterday_samples:6,yesterday_median:floor+.01,morning_samples:4,morning_median:floor+.02},
     peers:8,available:floor+.02,window:{coverage:.96,occupancy_lower_bound:i?.61:.73,median:34,completed_waits:6,longest_open_minutes:32,fresh:true},
     market:Array.from({length:22},(_,k)=>({at:time-(22-k)*14400,price:floor+Math.sin(k/2)*.017})),
     observer:'running',order:null,events:[{at:time-83,event:'lock',label:i?'NVIDIA':'MSI'},{at:time-101,event:'reset',label:i?'NVIDIA':'MSI'},{at:time-102,event:'probe'}]}
 })
 return {time,hosts,rate:.12,version:1,gpus:demoCards(time,hosts)}
}
let data=privateView?null:demo(), busy=false,failed=false,screen='overview',host=-1,period=7,style='area',by='day',rate=data?.rate
// The page, host filter and period live in the address, so reload, Back and bookmarks keep them.
const sample=new URLSearchParams(location.search).has('demo')
function readAddress(){
 const q=new URLSearchParams(location.search)
 zh=q.get('lang')?.startsWith('zh')||false
 screen=Object.keys(tabs).find(k=>tabs[k]===q.get('tab'))||'overview'
 host=/^\d{1,3}$/.test(q.get('host')||'')?+q.get('host'):-1
 period=[7,14,30].includes(+q.get('days'))?+q.get('days'):7
 style=q.get('chart')==='bar'?'bar':'area'
 by=q.get('by')==='month'?'month':'day'
}
function address(){
 const q=new URLSearchParams()
 if(sample)q.set('demo','1')
 q.set('lang',lang())
 if(local)q.set('local','1')
 if(screen!=='overview')q.set('tab',tabs[screen])
 if(host>-1)q.set('host',host)
 if(period!==7)q.set('days',period)
 if(style!=='area')q.set('chart',style)
 if(by!=='day')q.set('by',by)
 return location.pathname+'?'+q
}
readAddress()
const hosts=()=>data.hosts.filter((_,i)=>host===-1||i===host)
const cost=watts=>N(watts)?usd(watts/1000*rate,3):'—'
// Total GPU draw for the given hosts, or null when any reading is missing.
function power(list=hosts()){
 const cards=list.flatMap(h=>h.cards)
 return cards.length&&list.every(h=>h.cards.length)&&cards.every(g=>N(g.watts))?sum(cards,c=>c.watts):null
}
const href=()=>`https://stelux.ai/ai-rental/${zh?'?lang=zh-CN':''}`
const lang=()=>zh?'zh-CN':'en'
const signin=()=>'/sign-in?lang='+lang()
const loginLink=()=>'<a class="doc green" href="https://fleet.stelux.ai/?lang='+lang()+'">'+T('Sign in','登录')+'</a>'
function bar(){
 document.documentElement.lang=zh?'zh-CN':'en'
 $('#bar').innerHTML=`<a class="brand" href="https://stelux.ai/"><span></span>Stelux AI</a><nav>${Object.entries(labels()).map(([k,s])=>button(k,s,I(k)+s,k===screen?'chosen':'')).join('')}</nav>
 <div class="row tools">${button('language',zh?'English':'中文',I('globe')+(zh?'EN':'中文'))}
 ${button('help',T('About this dashboard','看板说明'),I('help',19),'square')}
 ${cloud?button('logout',T('Sign out','退出'),T('Sign out','退出'),'doc'):!privateView?loginLink():''}
 <a class="doc guide" href="${href()}">${T('Guide','教程')} ${I('arrow',15)}</a></div>`
}
function top(){
 let status=privateView?(failed?T('Disconnected','连接中断'):busy?T('Refreshing','更新中'):cloud?T('Cloud','云端连接'):T('Local connection','本机连接')):T('Demo data','示例数据')
 return `<div class="title"><div><div class="eyebrow"><i class="lium"></i>LIUM <span>/</span> AI RENTALS</div>
 <div class="row heading"><h1>${labels()[screen]}</h1>${host>-1?button('all',T('Show all hosts','显示全部主机'),T('Only ','仅看 ')+e(data.hosts[host].model)+I('close',12),'chip'):''}</div></div><div class="row controls">
 ${button('help',status,point(privateView&&!failed?'green':'orange')+status+(privateView?' · '+stamp(data.time):''),'state')}
 <select aria-label="${T('Filter hosts','筛选主机')}" id="filter" class="${host>-1?'on':''}"><option value="-1">${T('All hosts','全部主机')}</option>${data.hosts.map((h,i)=>`<option value="${i}" ${i===host?'selected':''}>${e(h.model)}</option>`).join('')}</select>
 ${privateView?button('refresh',T('Refresh data','刷新数据'),I('refresh'),'square '+(busy?'spin':'')):''}</div></div>
 ${!privateView?'':failed||Date.now()/1000-data.time>125?`<p class="notice">${T('Refresh failed. Live figures are hidden.','刷新失败，已隐藏实时读数。')}</p>`:''}
 ${hosts().some(h=>h.issues.length)?`<p class="notice">${T('Some readings are unavailable or need review. Totals may be partial.','部分读数不可用或需核查，合计可能不完整。')} ${hosts().filter(h=>h.issues.length).map(h=>e(h.model)+' · '+e(h.issues.map(v=>v==='stale'?T('No update for 150s','超过 150 秒未更新'):v==='waiting'?T('Waiting for first upload','等待首次上报'):v==='sync'?T('Lium is syncing rentals','Lium 正在同步订单'):v==='split'?T('Per-GPU split unavailable','按卡分摊暂不可用'):v).join(', '))).join(' / ')}</p>`:''}`
}
function series(){
 return Array.from({length:period},(_,i)=>{
  const date=day(data.time-(period-1-i)*86400)
  const rows=hosts().flatMap(h=>h.ledger||[]).filter(r=>r.date===date)
  const pending=rows.some(r=>r.pending),today=date===day(data.time)
  // An open day is unfinished (today) or still has rewards settling, so it is drawn apart from closed days.
  return {date,rows,value:rows.length?sum(rows,amount):null,pending,today,open:pending||today}
 })
}
// Per-card history. The private service keeps a row per card and day. A local viewer only has each host's own last week.
function cardHistory(){
 if(data.gpus?.days.length||data.gpus?.months?.length)return data.gpus
 const days=data.hosts.flatMap((h,i)=>(h.split||[]).map(r=>{const c=h.cards.find(c=>c.id===r.id);return {...r,host:i,name:c?.name,label:c?.label}}))
 return days.length?{days,months:null}:null
}
// Adds up day rows or month rows for one card or several. Month rows arrive with pending rewards already left out.
function tally(rows,monthly=false){
 const t={rent:0,idle:0,extra:0,adj:0,rented:0,free:0,wh:0,metered:0,span:0,pending:0,even:0,days:0}
 let money=false
 for(const r of rows){
  const open=!monthly&&r.pending
  t.rent+=r.rent||0;t.adj+=r.adj||0;t.idle+=open?0:r.idle||0;t.extra+=open?0:r.extra||0
  for(const f of ['rented','free','wh','metered','span'])t[f]+=r[f]||0
  t.pending+=monthly?r.pending||0:r.pending?1:0
  t.even+=monthly?r.even||0:r.basis==='even'?1:0
  t.days+=monthly?r.days||0:1
  money||=[r.rent,r.idle,r.extra,r.adj].some(N)
 }
 t.recorded=money?t.rent+t.idle+t.extra+t.adj:null
 // Energy for the whole span. Time with no power reading is filled at the average of the metered time.
 const whole=Math.max(t.span,t.metered)
 t.kwh=t.metered>=600&&t.metered>=whole/4?t.wh/1000*whole/t.metered:null
 t.partial=N(t.kwh)&&t.metered<whole*.95
 t.net=N(t.recorded)&&N(t.kwh)&&N(rate)?t.recorded-t.kwh*rate:null
 return t
}
// Metered energy of every selected GPU over the given hours, or null when any card lacks enough readings.
function metered(dates,hours){
 const g=data.gpus,cards=hosts().flatMap(h=>h.cards.map(c=>({host:data.hosts.indexOf(h),id:c.id})))
 if(!g||!hours||!cards.length||cards.some(c=>!c.id))return null
 let kwh=0,seen=0
 for(const c of cards){
  const t=tally(g.days.filter(r=>r.host===c.host&&r.id===c.id&&dates.has(r.date)))
  if(t.metered<3600)return null
  kwh+=t.wh/t.metered*hours*3.6
  seen+=Math.min(t.metered,hours*3600)
 }
 const cover=seen/(cards.length*hours*3600)
 return {kwh,cover,partial:cover<.95}
}
// Earnings minus the GPU power cost for the same days: metered where there are readings, otherwise from the current draw.
function net(days){
 const live=days.filter(d=>N(d.value)),watts=power()
 const hours=sum(live,d=>d.today?data.time%86400/3600:24)
 const m=N(rate)?metered(new Set(live.map(d=>d.date)),hours):null
 const spend=m?m.kwh*rate:live.length&&N(watts)&&N(rate)?watts/1000*rate*hours:null
 const left=N(spend)?sum(live,d=>d.value)-spend:null
 const name=m&&!m.partial?T('Power cost','电费'):T('Est. power cost','电费估算')
 const basis=m?T(`Metered ${num(m.kwh,1)} kWh × ${usd(rate,rate*100%1?3:2)}/kWh. Each GPU's power reading is added up once a minute.${m.partial?` Readings cover ${pct(m.cover)} of these ${num(hours)} h. The rest is filled in at the metered average.`:''} GPUs only.`,`实测耗电 ${num(m.kwh,1)} kWh × ${usd(rate,rate*100%1?3:2)}/kWh。每分钟累计一次每张显卡的功耗读数。${m.partial?`这 ${num(hours)} 小时里有 ${pct(m.cover)} 有读数，其余按已计量部分的平均功耗补足。`:''}只算显卡。`):N(spend)?T(`Current GPU draw ${num(watts)} W × ${num(hours)} h × ${usd(rate,rate*100%1?3:2)}/kWh. GPUs only. Past draw may have differed, so read it as a guide, not a meter reading.`,`按当前显卡功耗 ${num(watts)} W × ${num(hours)} 小时 × ${usd(rate,rate*100%1?3:2)}/kWh 估算。只算显卡，过去的实际功耗可能不同，不等于电表读数。`):T('Needs a current power reading from every GPU.','需要每张显卡的当前功耗读数。')
 return `<div class="net"><span>${name}${hint(name,basis)} <b>${usd(N(spend)?-spend:null)}</b></span>
 <span>${notes().net[0]}${tipFor('net')} <b class="${left<0?'orange':'green'}">${usd(left)}</b></span>
 <span>${T('Net per day','日均净收益')} <b>${usd(N(left)&&hours?left/hours*24:null)}</b></span></div>`
}
function periods(){
 return `<div class="toggle">${[7,14,30].map(p=>button('days'+p,p+T(' days',' 天'),p+T('D',' 天'),period===p?'on':'')).join('')}</div>`
}
function plot(days){
 const values=days.map(d=>d.value).filter(N)
 if(!values.length)return `<div class="empty">${T('No ledger entries in this period','这段时间没有账单')}</div>`
 const max=Math.max(...values,1),min=Math.min(0,...values)
 const step=Math.ceil((max-min)/4*2)/2
 const low=Math.floor(min/step)*step, high=Math.ceil(max/step)*step
 const x=i=>4+92*i/(days.length-1),y=v=>93-(v-low)/(high-low)*87
 const pts=days.map((d,i)=>N(d.value)?[x(i)*7,y(d.value)*1.8]:null)
 const bend=([a,b],[c,d])=>{const m=(a+c)/2;return ` C ${m} ${b} ${m} ${d} ${c} ${d}`}
 const pen='fill="none" stroke-width="2.5" vector-effect="non-scaling-stroke"'
 // Closed days form the solid line. A dashed orange stroke leads to an open day, so a part-day never reads as a drop.
 let paths='',run=[]
 const flush=()=>{
  if(!run.length)return
  const path='M'+run[0].join(' ')+run.slice(1).map((p,i)=>bend(run[i],p)).join('')
  paths+=`<path d="${path} L ${run.at(-1)[0]} ${y(0)*1.8} H ${run[0][0]} Z" fill="url(#fade)"/><path d="${path}" stroke="var(--mint)" ${pen}/>`
  run=[]
 }
 days.forEach((d,i)=>{
  if(!pts[i]||d.open)flush()
  else run.push(pts[i])
  if(pts[i]&&pts[i-1]&&(d.open||days[i-1].open))paths+=`<path d="M${pts[i-1].join(' ')}${bend(pts[i-1],pts[i])}" stroke="var(--orange)" stroke-dasharray="5 5" ${pen}/>`
 })
 flush()
 let grid=''
 for(let v=low;v<=high;v+=step)grid+=`<div class="gridline" style="top:${y(v)}%"><span>${usd(v,v%1?1:0)}</span></div>`
 return `<div class="plot">${grid}
 <svg viewBox="0 0 700 180" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#53edc0" stop-opacity=".29"/><stop offset="1" stop-color="#53edc0" stop-opacity=".01"/></linearGradient></defs>${style==='area'?paths:''}</svg>
 ${days.map((d,i)=>{
  let h=N(d.value)?y(d.value):y(0)
  let title=dateLabel(d.date)+' · '+(N(d.value)?usd(d.value)+(d.today?T(' · today so far',' · 今天未结束'):d.pending?T(' · rewards pending',' · 奖励待结算'):''):T('No entry','无账单'))
  return `<button data-act="detail${i}" aria-label="${title}" class="tick ${d.open?'open':''}" style="left:${x(i)}%;width:${Math.min(8,92/days.length)}%">
  ${N(d.value)?(style==='area'?`<i style="top:${h}%"></i>`:`<b style="top:${Math.min(h,y(0))}%;height:${Math.max(.8,Math.abs(h-y(0)))}%"></b>`):''}
  ${i===days.length-1||((i%Math.ceil(period/7))===0&&days.length-1-i>=Math.ceil(period/7))?`<small>${d.today?T('Today','今天'):dateLabel(d.date)}</small>`:''}
  <span style="top:${Math.max(4,h-8)}%" class="tip ${i===0?'left':i===days.length-1?'right':''}">${title}</span></button>`
 }).join('')}</div>`
}
function earnings(days){
 const rows=days.flatMap(d=>d.rows)
 const open=days.find(d=>d.open&&N(d.value))
 const state=!open?'':open.today?T('Today is still in progress','今天尚未结束')+(open.pending?T(', rewards pending','，奖励待结算'):''):T('Pending rewards excluded','不含待结算奖励')
 return `<section class="panel income">
 <div class="spread"><h2>${T('Recorded earnings','已记录收益')} <small>USD</small></h2><div class="row">${periods()}<div class="toggle graph">${['area','bar'].map((k,i)=>button(k,i?T('Bar chart','柱状图'):T('Line chart','折线图'),I(i?'bars':'line',16),style===k?'on':'')).join('')}</div></div></div>
 <div class="value">${usd(rows.length?sum(rows,amount):null)}</div>
 <div class="legend">${fields.slice(0,3).map((k,i)=>`<span>${heads()[i]}${i?tipFor(k):''} <b>${usd(rows.some(r=>N(r[k])&&(k==='rent'||!r.pending))?total(rows,k):null,3)}</b></span>`).join('')}</div>
 ${net(days)}
 ${plot(days)}
 <div class="footnote">${open?'<i class="dot open"></i>':''}<span>${state?state+' · ':''}${T('UTC days, starting '+rollover()+' your time','按 UTC 日统计，本地 '+rollover()+' 换日')}</span> ${screen==='overview'?button('earn',T('Details','明细'),T('View ledger','查看明细')+I('next',15),'link'):''}</div>
 </section>`
}
function fleet(){
 const a=hosts(),cards=a.flatMap(h=>h.cards),watts=power(a)
 let start=0,arcs=''
 const list=['rented','pearl','standby','unknown'].map(k=>{
   const ct=cards.filter(g=>g.mode===k).length
   if(k==='unknown'&&!ct)return ''
   if(ct){
    let len=ct/cards.length*100
    arcs+=`<circle cx="80" cy="80" r="66" stroke="var(--${tones[k]})" pathLength="100" stroke-dasharray="${len===100?100:len-1.5} 100" stroke-dashoffset="${-start}" />`
    start+=len
   }
   return `<div class="spread">${point(tones[k])} ${modes()[k]}${k in notes()?tipFor(k):''} <b>${ct}</b></div>`
 }).join('')
 return `<section class="panel fleet"><div class="spread"><h2>${T('GPU status','显卡状态')}</h2>${button('pulse',labels().pulse,labels().pulse+I('next',15),'link')}</div>
 <div class="distribution"><div class="ring">
 <svg viewBox="0 0 160 160" aria-hidden="true"><circle cx="80" cy="80" r="66" stroke="#28323a"/>${arcs}</svg>
 <strong>${cards.length}</strong><small>${T('GPUs','张显卡')}</small></div><div class="modes">${list}</div></div>
 <div class="power"><div><span>${I('bolt',15)} ${T('GPU power','显卡总功耗')}</span><strong>${num(watts,0,' W')}</strong></div>
 <div><span>${T('Est. power cost','显卡电费估算')}</span><strong>${cost(watts)}<small> / h</small></strong>${N(watts)?'<small>≈ '+usd(watts/1000*rate*24)+T(' / day',' / 天')+'</small>':''}</div></div>
 <div class="footnote">${T('GPU readings only','仅计算显卡')} ${button('rate',T('Change electricity rate','更改电价'),usd(rate,rate*100%1?3:2)+'/kWh '+I('edit',13),'link')}</div></section>`
}
function chip(){
 const fans=[25,51].map(cx=>`<g transform="translate(${cx} 20)"><circle r="12" fill="#0c1116" stroke="#556168"/>${Array.from({length:9},(_,i)=>`<path transform="rotate(${i*40})" d="M-1-3 Q-5-8 1-11 L5-9 Q-1-7 2-3Z" fill="#87949d"/>`).join('')}<circle r="2.7" fill="#48565e"/></g>`).join('')
 return `<svg class="gpu" viewBox="0 0 74 42" aria-hidden="true"><path fill="#b9cad4" d="M2 3h6v36H5V6H2z"/><path fill="#d3a559" d="M18 33h36v4H18z"/><path fill="#3b4851" stroke="#70818b" d="M9 6h54l6 6v16l-6 6H9z"/><path d="M19 3h39" stroke="currentColor" stroke-width="2"/>${fans}</svg>`
}
const paid=h=>h.paid==='paid'?badge(T('Idle pay eligible','奖励合格')):badge(h.paid?e(h.paid):T('Pay unverified','奖励待核实'),'orange')
function hostTitle(h){
 return `<div class="host-title row">${chip()}<div><h2>${e(h.model)}</h2><span>${h.cards.length} GPU${h.cards.length===1?'':'s'} · Lium Spot${privateView?' · '+stamp(h.at):''}</span></div>
 ${h.online?badge(T('Online','在线')):badge(h.online===false?T('Check node','需检查'):T('Unknown','未连接'),'orange')}</div>`
}
const unit=(x,s)=>N(x)?num(x)+' '+s:'—'
function cardLine(c){
 const warning=c.locked&&c.mode!=='pearl'
 return `<div class="device"><div><strong>GPU ${num(c.index)}</strong> <small>${e(c.label)}</small></div>
 <div class="mode ${tones[c.mode]}">${point(tones[c.mode])} ${modes()[c.mode]}</div>
 <div class="clocks ${warning?'orange':''}">${unit(c.mem,'MHz')} ${c.locked?I('shield',14):''}</div>
 <div class="${c.temp>=78?'orange':''}">${num(c.temp,0,'°C')}</div><div>${unit(c.watts,'W')}</div></div>`
}
function liveRentals(){
 const fleet=hosts()
 const list=fleet.flatMap(h=>h.cards.map(c=>({c,h})))
 const rents=list.filter(({c})=>c.mode==='rented')
 const incomplete=fleet.some(h=>!h.cards.length||h.cards.some(c=>c.mode==='unknown')||h.issues.some(x=>['sync','allocation','platform','pods'].includes(x)))
 const count=incomplete?T('Partial data','数据不完整'):rents.length+' / '+list.length+' GPU'
 const rows=rents.map(({c,h})=>{
  const p=c.lease,elapsed=p?.running?Math.max(0,h.at-p.start):null
  const duration=N(elapsed)?Math.floor(elapsed/3600)+'h '+Math.floor(elapsed%3600/60)+'m':'—'
  return `<div class="lease"><div><b>${e(h.model)} · ${e(c.label)}</b><small>${p?stamp(p.start,true):'—'}</small></div>
  <div>${badge(p?.running?T('Running','运行中'):T('Allocated','已分配'),p?.running?'violet':'orange')}<small>${duration}</small></div>
  <div>${usd(p?.rate)} / h<small>${T('Est. ','估算 ')}${N(elapsed)&&N(p.rate)?usd(elapsed*p.rate/3600,3):'—'}${tipFor('est')}</small></div></div>`
 }).join('')
 return `<section class="panel leases"><div class="spread"><h2>${T('Current rentals','当前出租')}</h2><strong class="violet">${count}</strong></div>
 ${rows||`<p>${incomplete?T('Waiting for rental details','等待租约数据'):T('No GPUs allocated','目前没有在租显卡')}</p>`}
 ${rows?`<small>${T('At sample time · Estimated from elapsed hours and the lease rate. Estimates are separate from the ledger.','按采样时已运行时长和租约单价估算，实际以平台账单为准，未重复计入收益。')}</small>`:''}</section>`
}
function hostCard(h){
 const idx=data.hosts.indexOf(h)
 return `<section class="panel host">${hostTitle(h)}
 <div class="device header"><span>GPU</span><span>${T('Workload','任务')}</span><span>${T('Memory','显存频率')}${tipFor('clock')}</span><span>${T('Temp','温度')}</span><span>${T('Power','功耗')}</span></div>
 ${h.cards.map(cardLine).join('')||`<p>${T('No telemetry','暂时没有显卡数据')}</p>`}
 <div class="host-foot"><div><span>${T('Asking price','当前挂牌')}${tipFor('ask')}</span><b>${usd(h.price)} <small>/ GPU·h</small></b></div>
 <div><span>${T('Idle pay','空闲奖励')}${tipFor('eligible')}</span><b class="${h.paid==='paid'?'green':'orange'}">${h.paid==='paid'?T('Eligible','合格'):e(h.paid)}</b></div>
 ${button('focus'+idx,T('Open the GPU monitor for this host','查看此主机的显卡监控'),labels().pulse+I('next',16),'inspect')}</div></section>`
}
function table(columns,rows){
 return `<div class="scroll"><table><thead><tr>${columns.map(c=>`<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr${row.cls?` class="${row.cls}"`:''}>${row.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
}
function ledger(days){
 const rows=days.flatMap(d=>d.rows)
 const cols=[T('UTC day','账单日（UTC）'),T('Host','主机'),...heads().map((h,i)=>h+(i?tipFor(fields[i]):'')),notes().recorded[0]+tipFor('recorded')]
 const lines=[...days].reverse().flatMap(d=>hosts().flatMap(h=>(h.ledger||[]).filter(r=>r.date===d.date).map(r=>[
   d.date,e(h.model),usd(r.rent,3),...(r.pending?[badge(T('Pending','待结算'),'orange'),'—']:[usd(r.idle,3),usd(r.extra,3)]),usd(r.adj,3),usd(amount(r),3)])))
 return `<section class="panel full"><div class="spread"><h2>${T('Daily earnings','每日收益')}</h2>${periods()}</div>
 <div class="value">${rows.length?usd(sum(rows,amount)):'—'}</div>
 ${net(days)}
 <p>${T('UTC billing days. Totals include node adjustments and exclude pending rewards. This is not a payout balance.','按 UTC 账单日统计，合计含节点调整项，不含待结算奖励。实际到账以平台付款记录为准。')}</p>
 ${rows.length?table(cols,lines):T('No entries','暂无记录')}</section>`
}
// Earnings for each GPU, by day or by month. A multi-GPU host shows a split of its ledger.
function perCard(days){
 const g=cardHistory(),monthly=by==='month'&&!!g?.months
 const pick=[['day',T('Daily','按日')],['month',T('Monthly','按月')]]
 const head=`<div class="spread"><h2>${T('Per-GPU earnings','每张显卡收益')}${tipFor('split')}</h2><div class="row">${g?.months?`<div class="toggle">${pick.map(([k,s])=>button('by'+k,s,s,monthly===(k==='month')?'on':'')).join('')}</div>`:''}${monthly?'':periods()}</div></div>`
 if(!g)return `<section class="panel full percard">${head}<p>${T('Figures appear here once each host reports its GPUs. History builds up from that day on.','主机开始上报每张显卡后，这里会显示每卡收益。历史从那一天起累积。')}</p></section>`
 const mine=r=>host===-1||r.host===host
 const from=days[0].date,to=days.at(-1).date,month=day(data.time).slice(0,7)
 const rows=monthly?g.months.filter(mine):g.days.filter(r=>mine(r)&&r.date>=from&&r.date<=to)
 const slot=r=>{const i=data.hosts[r.host]?.cards.findIndex(c=>c.id===r.id);return i<0||i===undefined?99:i}
 const order=(a,b)=>a.host-b.host||slot(a)-slot(b)||a.id.localeCompare(b.id)
 const key=r=>r.host+'/'+r.id
 const cards=[...new Map(rows.map(r=>[key(r),r])).values()].sort(order)
 const shared=r=>(data.hosts[r.host]?.cards.length||0)>1||r.basis==='time'||r.basis==='even'||rows.some(x=>x.host===r.host&&x.id!==r.id)
 const title=r=>`<b>${e(r.name||data.hosts[r.host]?.model)} · ${e(r.label)}</b>`
 const hours=s=>num(s/3600,1,' h')
 const energy=t=>N(t.kwh)?(t.partial?'≈ ':'')+num(t.kwh,2,' kWh'):'—'
 const scope=monthly?T('This month','本月'):T('Last '+period+' days','近 '+period+' 天')
 const tiles=cards.map(c=>{
  const t=tally(rows.filter(r=>key(r)===key(c)&&(!monthly||r.month===month)),monthly),seen=t.rented+t.free
  const index=data.hosts[c.host]?.cards.find(x=>x.id===c.id)?.index
  return `<article class="gcard"><div class="spread"><div>${title(c)}<small>#${e(c.id)}${N(index)?' · GPU '+num(index):''}</small></div>${badge(shared(c)?T('Split','分摊'):T('Whole host','整机'),'gray')}</div>
  <div class="value">${usd(t.recorded)}</div><small>${notes().recorded[0]} · ${scope}${t.pending?T(' · rewards pending',' · 有奖励待结算'):''}</small>
  <div class="meter"><i style="width:${seen?t.rented/seen*100:0}%"></i></div>
  <small>${seen?T('Rented ','出租 ')+pct(t.rented/seen)+' · '+hours(t.rented):T('No lease samples','没有租约采样')}</small>
  <div class="stats"><span>${heads()[0]}<b>${usd(t.recorded===null?null:t.rent)}</b></span><span>${T('Rewards','奖励')}<b>${usd(t.recorded===null?null:t.idle+t.extra)}</b></span>
  <span>${T('Power','电费')}<b>${N(t.kwh)&&N(rate)?(t.partial?'≈ ':'')+usd(-t.kwh*rate):'—'}</b></span><span>${notes().net[0]}<b class="${N(t.net)?t.net<0?'orange':'green':''}">${usd(t.net)}</b></span></div></article>`
 }).join('')
 const money=(r,t)=>[usd(r.rent,3),...(r.pending&&!monthly?[badge(T('Pending','待结算'),'orange'),'—']:[usd(r.idle,3),usd(r.extra,3)]),usd(r.adj,3),usd(t.recorded,3)]
 const line=r=>{
  const t=tally([r],monthly),seen=t.rented+t.free
  return [monthly?r.month:r.date,title(r)+`<small>#${e(r.id)}</small><small class="when">${monthly?r.month:r.date}</small>`+(r.basis==='even'||r.even?` <small class="orange">${notes().even[0]}${monthly?' '+num(r.even)+T('d',' 天'):''}</small>`+tipFor('even'):''),
   ...(monthly?[num(r.days)+(r.pending?` <small class="orange">${num(r.pending)} ${T('pending','天待结算')}</small>`:'')]:[]),...money(r,t),
   monthly?(seen?pct(t.rented/seen):'—'):seen?hours(t.rented):'—',energy(t),usd(t.net,3)]
 }
 const groups=[...new Set(rows.map(r=>monthly?r.month:r.date))].sort().reverse()
 const lines=groups.flatMap(k=>{
  const set=rows.filter(r=>(monthly?r.month:r.date)===k).sort(order),out=set.map(line)
  if(monthly&&set.length>1){
   const t=tally(set,true),seen=t.rented+t.free
   out.push(Object.assign([k,`<b>${T('All GPUs','全部显卡')}</b><small class="when">${k}</small>`,'',usd(t.rent,3),usd(t.idle,3),usd(t.extra,3),usd(t.adj,3),usd(t.recorded,3),seen?pct(t.rented/seen):'—',energy(t),usd(t.net,3)],{cls:'sumrow'}))
  }
  return out
 })
 const cols=[monthly?T('Month','月份'):T('UTC day','账单日（UTC）'),'GPU',...(monthly?[T('Days','天数')]:[]),...heads().map((h,i)=>h+(i?tipFor(fields[i]):'')),notes().recorded[0]+tipFor('recorded'),
  monthly?T('Rented share','出租占比')+tipFor('hours'):notes().hours[0]+tipFor('hours'),notes().kwh[0]+tipFor('kwh'),notes().net[0]+tipFor('net')]
 return `<section class="panel full percard">${head}
 ${tiles?`<div class="gcards">${tiles}</div>`:''}
 <p>${T('On a multi-GPU host each card shows its share of the host ledger, and the cards add up to it. History starts the day per-GPU tracking began.','多卡主机上，每张卡显示的是它在主机账单里分到的部分，各卡相加等于主机账单。历史从开始按卡追踪那天算起。')}${g.months?'':' '+T('Only the last 7 days are available here.','这里只能看到最近 7 天。')}</p>
 ${lines.length?table(cols,lines):`<div class="empty">${T('No per-GPU entries in this period','这段时间没有每卡记录')}</div>`}</section>`
}
function reason(d){
 if(!d?.ok)return T('Check the pricing service','请检查调价服务')
 const r=d.reason||''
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
 return e(r.replaceAll('_',' ')||'—')
}
const decision=d=>({hold:T('Hold','保持'),lower:T('Lower','下调'),raise:T('Raise','提价')})[d?.action]||'—'
// A row of label and value. Pass a notes() key to put its explanation beside the label.
const kv=(a,b,k)=>`<div class="kv"><span>${k?notes()[k][0]+tipFor(k):a}</span><b>${b}</b></div>`
function pricing(h){
 const w=h.window||{},r=h.reference||{},d=h.last
 const values=h.market.filter(m=>N(m.price)),max=Math.max(...values.map(m=>m.price),h.ceiling||0,.01)
 const bars=values.map(m=>`<span style="height:${m.price/max*96}%" title="${clock(m.at,true)} · ${usd(m.price,3)}"></span>`).join('')
 return `<section class="panel full">${hostTitle(h)}
 <div class="spread"><div class="value">${usd(h.price)}<small> / GPU·h</small></div>
 ${h.auto&&h.sampling?badge(T('Automation on','自动调价已启用')):badge(T('Check timer','检查定时任务'),'orange')}</div>
 ${kv('',usd(h.floor)+' – '+usd(h.ceiling),'range')}
 <div class="reason"><strong>${decision(d)} · ${usd(d?.price)}</strong> ${reason(d)}<br><small>${stamp(d?.at,true)}${h.replay===true?' · '+notes().replay[0]+tipFor('replay'):h.replay===false?T(' · Check replay',' · 重算结果有差异'):''}</small></div>
 <div class="spread"><h3>${notes().market[0]}${tipFor('market')}</h3><small>${values.length} ${T('readings','条有效报价')}</small></div>
 <div class="bars">${bars||'—'}</div>
 ${kv('',num(r.yesterday_samples)+'/6 · '+usd(r.yesterday_median,3),'yesterday')}
 ${kv('',num(r.morning_samples)+'/4 · '+usd(r.morning_median,3),'morning')}
 ${kv('',usd(h.available,3)+' · '+num(h.peers)+' '+T('peers','台'),'available')}
 <h3>${T('7 days at this price','近 7 天 · 当前价')}</h3>
 ${kv('',w.coverage?pct(w.occupancy_lower_bound):'—','share')}
 ${kv('',pct(w.coverage),'coverage')}
 ${kv('',num(w.median,1,' min'),'wait')}
 ${kv('',num(w.completed_waits),'waits')}
 <details><summary>${T('Decision history','调价历史')}</summary>${h.history.map(v=>`<p>${stamp(v.at,true)} · ${decision(v)} ${usd(v.price)}<br>${reason(v)}</p>`).join('')}</details></section>`
}
function activity(h){
 const ev={lock:T('Clock limit set','已设锁'),reset:T('Clock locks released','已解除频率锁'),pearl_die:T('Pearl container exited','Pearl 容器结束'),probe:T('Platform check','平台检查'),reset_error:T('Reset error','复位异常')}
 return `<section class="panel full">${hostTitle(h)}<div class="spread"><h3>${notes().lock[0]}${tipFor('lock')}</h3>${paid(h)}</div>
 ${h.cards.map(c=>`<article><div class="spread"><div><b>GPU ${num(c.index)} · ${e(c.label)}</b>${c.name||c.id?` <small>${e(c.name||'')}${c.id?' #'+e(c.id):''}</small>`:''}</div> ${badge(modes()[c.mode],tones[c.mode])}</div>
 ${c.lease?kv('',stamp(c.lease.start,true),'created')+kv('',num(c.lease.release,3,' s'),'release')+kv('',num(c.lease.container,3,' s'),'pod')+(c.lease.relocked?'<p class="orange">'+T('A re-lock occurred during handoff.','交接时记录到重新设锁。')+'</p>':''):''}
 ${kv('',c.guard===null?'—':c.guard?T('Active','运行中'):T('Check service','需检查'),'guard')}
 ${kv('',c.locked===null?'—':c.locked?T('Present','有锁'):T('Absent','无锁'),'marker')}
 ${kv(T('Memory / core','显存 / 核心'),unit(c.mem,'MHz')+' / '+unit(c.core,'MHz'))}
 ${kv(T('Draw / limit','功耗 / 上限'),unit(c.watts,'W')+' / '+unit(c.cap,'W'))}
 ${kv(T('Temperature / fan','温度 / 风扇'),num(c.temp,0,'°C')+' / '+num(c.fan,0,'%'))}
 ${kv(T('GPU load','GPU 负载'),num(c.load,0,'%'))}
 ${kv(T('VRAM used','显存用量'),num(c.used,0,' MiB')+' / '+num(c.vram,0,' MiB'))}</article>`).join('')}
 <h3>${notes().handoff[0]}${tipFor('handoff')}</h3>
 <p>${h.observer==='archived'?T('Capture archived. Open the local report to review the timings.','已归档，请打开本地切换报告核对耗时。'):h.observer!=='running'?T('Recorder unavailable','记录器不可用'):h.order?T('Recording a rental from ','正在记录租约，开始于 ')+stamp(h.order,true):T('Waiting for the next confirmed rental','等待下一笔已确认的真实租约')}</p>
 ${table([T('Time','时间'),'GPU',T('Observed event','观测记录')],h.events.map(x=>[stamp(x.at,true),e(x.label),x.event==='lock'&&x.check?({read:T('810 MHz confirmed','已读回 810 MHz'),short:T('Released before readback','读回前已解锁'),unknown:T('Lock not verified','设锁未核实')})[x.check]:ev[x.event]||'—']))}</section>`
}
// One floating note for every term. It is positioned in the viewport, so tables and panels cannot clip it.
const tip=document.body.appendChild(Object.assign(document.createElement('div'),{id:'tip',hidden:true}))
tip.setAttribute('role','tooltip')
let noted=null,pinned=false
function showNote(el){
 if(noted!==el)pinned=false
 noted=el
 tip.replaceChildren(Object.assign(document.createElement('b'),{textContent:el.dataset.name}),el.dataset.hint)
 tip.hidden=false
 const r=el.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight
 tip.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2))+'px'
 tip.style.top=(r.top-h-8>8?r.top-h-8:r.bottom+8)+'px'
}
function hideNote(){noted=null;pinned=false;tip.hidden=true}
document.addEventListener('mouseover',event=>{
 const el=event.target.closest?.('[data-hint]')
 if(el)showNote(el)
 else if(noted&&!pinned)hideNote()
})
document.addEventListener('focusin',event=>{const el=event.target.closest?.('[data-hint]');if(el)showNote(el)})
document.addEventListener('focusout',event=>{if(event.target.closest?.('[data-hint]')&&!pinned)hideNote()})
document.addEventListener('keydown',event=>{if(event.key==='Escape')hideNote()})
addEventListener('scroll',hideNote,{passive:true,capture:true})
addEventListener('resize',hideNote)
function render(){
 const active=document.activeElement?.dataset.act
 hideNote()
 bar()
 if(!data){
  $('#app').innerHTML=`<section class="panel loader">${I(failed?'help':'refresh',26)}<h2>${failed?T('Local data unavailable','无法连接本机数据源'):T('Reading your hosts…','正在读取主机数据…')}</h2>
  <p>${failed?cloud?T('Unable to refresh. Retry when you have a connection.','暂时无法刷新，请检查网络并重试。'):T('Reopen the dashboard from the local launcher, or use its local version. No demo values are substituted.','请从电脑上的专用启动入口重新打开，或使用本地版。连接失败时不展示示例读数。'):T('Retrieving the node ledger and GPU readings.','正在获取节点账单和显卡读数。')}</p>
  ${failed?button('refresh',T('Retry','重试'),T('Retry','重试'),'inspect'):''}</section>`
  return
 }
 if(host>=data.hosts.length)host=-1
 // Skip the local-time aside for viewers already on New York time.
 const days=series(),at=review()==='13:00'?'':review()
 let view=screen==='overview'?`${liveRentals()}<div class="duo">${earnings(days)}${fleet()}</div>
 <div class="spread sub"><h2>${T('Hosts','主机')} <small>${hosts().length}</small></h2>${button('tune',T('Pricing details','查看调价'),I('tune',15)+T('Pricing details','查看调价'),'link')}</div>
 <div class="pair">${hosts().map(hostCard).join('')}</div>`:
 screen==='earn'?liveRentals()+ledger(days)+perCard(days):`<p class="explain">${screen==='tune'?T('Daily review at 13:00 ET'+(at?' ('+at+' your time)':'')+'. New leases only. Unsampled time stays in the denominator of the rental lower bound.','每天美东 13:00'+(at?'（本地时间 '+at+'）':' ')+'评估，仅调整新租约。出租率下限按完整 7 天计算，采样不全时会偏低。'):T('Live readings for each GPU, the idle clock lock and the rental handoff log.','每张显卡的实时读数、空闲锁频状态和租约切换记录。')}</p>
 <div class="pair">${hosts().map(screen==='tune'?pricing:activity).join('')}</div>`
 $('#app').innerHTML=top()+view+`<footer>${I('shield',15)} ${privateView?T('Read only · Refreshes every minute while open','只读连接 · 页面开启时每分钟自动更新'):T('Fictional data · No live machines connected','模拟数据 · 未连接真实主机')} · ${T('Times in your zone','时间为本地时间')} (${zone()}) ${button('help',T('About','说明'),T('How it works','使用说明'),'link')}</footer>`
 if(active)document.querySelector('[data-act="'+active+'"]')?.focus({preventScroll:true})
}
function glossary(){
 const n=notes(),groups=[[labels().earn,['idle','extra','adj','recorded','net','est','split','even','hours','kwh']],
  [T('GPUs and the clock lock','显卡与锁频'),['pearl','standby','lock','clock','marker','guard','eligible','ask','created','release','pod','handoff']],
  [labels().tune,['range','replay','market','yesterday','morning','available','share','coverage','wait','waits']]]
 return `<h3>${T('What the terms mean','名词解释')}</h3>`+groups.map(([name,keys])=>`<h4>${name}</h4><dl>${keys.map(k=>`<dt>${e(n[k][0])}</dt><dd>${e(n[k][1])}</dd>`).join('')}</dl>`).join('')
}
function modal(title,content,wide=false){
 const el=$('#modal')
 el.className=wide?'wide':''
 el.innerHTML=`<div class="spread"><h2>${title}</h2>${button('close',T('Close','关闭'),I('close'),'square')}</div>${content}`
 el.showModal()
}
async function refresh(){
 if(busy||!privateView)return
 busy=true
 render()
 try{
  if(!cloud&&!viewer)throw Error()
  const r=await fetch(cloud?'/api/fleet':'/fleet',{cache:'no-store',credentials:cloud?'same-origin':'omit',redirect:'error',
    headers:cloud?{}:{'X-Stelux-Viewer':viewer},signal:AbortSignal.timeout(cloud?12000:41000)})
  if(cloud&&r.status===401){data=null;location.replace(signin());return}
  if(!r.ok)throw Error()
  const next=await r.json()
  if(next.version!==1||!Array.isArray(next.hosts)||!next.hosts.length)throw Error()
  data=next
  rate??=data.rate
  failed=false
 }catch{failed=true;data=null;$('#modal').close()}
 finally{busy=false;render()}
}
document.addEventListener('click',event=>{
 const mark=event.target.closest('[data-hint]')
 if(mark){
  if(pinned&&noted===mark)hideNote()
  else{showNote(mark);pinned=true}
  return
 }
 hideNote()
 const k=event.target.closest('[data-act]')?.dataset.act
 if(!k)return
 const from=screen
 if(k==='close')return $('#modal').close()
 if(k==='refresh')return refresh()
 if(k==='logout'&&cloud){
  data=null
  document.body.textContent=T('Signing out…','正在退出…')
  fetch('/api/logout',{method:'POST',headers:{'X-Stelux':'1'}}).then(r=>{if(!r.ok)throw Error();location.replace(signin())})
   .catch(()=>{document.body.textContent=T('Sign out failed. Reload and try again.','退出失败，请刷新后重试。')})
  return
 }
 if(k==='language')zh=!zh
 else if(k==='help'){
  return modal(T('About this dashboard','看板说明'),`<p>${cloud?T('Each host sends a read-only snapshot every minute. Missing or stale readings are hidden. The controller runs on the host.','各台主机每分钟发送一次只读快照。缺失或过期的数据会隐藏。调价和锁频始终在矿机运行。'):privateView?T('Your local viewer reads only the selected metrics over SSH. Closing the viewer ends updates. Pricing and the Pearl controller keep running on the hosts.','本机通过 SSH 只读采集指定指标。关闭连接窗口停止刷新，矿机上的自动调价和 Pearl 锁频继续运行。'):T('Explore a fictional fleet. Sign in for your private fleet. This page never asks for a Lium key or an SSH password.','公开页面仅展示虚拟主机。登录后查看私人主机。网页无需输入 Lium 密钥或 SSH 密码。')}</p>
  <p>${T('Select a chart point for the daily breakdown. The ledger excludes rewards still settling. Power cost uses the metered energy of each GPU where there are readings, otherwise the current GPU readings, at your rate. It excludes the rest of the host. Times use your own zone ('+zone()+'), with UTC on hover. Ledger days are UTC days.','选择图表中的日期可查看当天明细。合计不含待结算奖励。电费优先按每张显卡的实测耗电计算，没有读数时按当前显卡读数估算，电价可自行设定，未计入主机其他部分。时间按本地时区（'+zone()+'）显示，鼠标悬停可看 UTC；账单日按 UTC 划分。')}</p>
  <a class="link" href="${href()}">${T('Pearl clock lock guide','查看 Pearl 锁频教程')} ${I('arrow')}</a>${glossary()}`,true)
 }else if(!data)return
 else if(k==='rate'){
  return modal(T('Electricity rate','电价'),`<form><label>USD / kWh<input id="rate" type="number" min="0" max="10" step="0.001" value="${rate}" required></label><p>${T('Used for estimates in this tab only. No pricing rules change.','仅影响当前页面估算，不修改矿机调价规则。')}</p><button class="inspect">${T('Apply','应用')}</button></form>`)
 }else if(k.startsWith('detail')){
  const d=series()[+k.slice(6)]
  return modal(d.date+T(' · UTC day',' · UTC 日')+(d.today?T(' · today so far',' · 今天未结束'):''),d.rows.length?heads().map((h,i)=>kv(h,(i===1||i===2)&&d.pending?T('Pending','待结算'):usd(total(d.rows,fields[i]),4))).join('')+kv(T('Recorded','已计入'),usd(d.value,4)):`<p>${T('No ledger entry on this date','当天无账单记录')}</p>`)
 }else if(k in labels()){screen=k;window.scrollTo(0,0)}
 else if(k==='byday'||k==='bymonth')by=k.slice(2)
 else if(k.startsWith('days'))period=+k.slice(4)
 else if(k.startsWith('focus')){host=+k.slice(5);screen='pulse';window.scrollTo(0,0)}
 else if(k==='all')host=-1
 else if(['area','bar'].includes(k))style=k
 // A page change adds a history entry so Back returns to the previous page. Other choices update the entry in place.
 history[screen===from?'replaceState':'pushState'](null,'',address())
 render()
})
document.addEventListener('change',e=>{if(e.target.id==='filter'){host=+e.target.value;history.replaceState(null,'',address());render()}})
addEventListener('popstate',()=>{readAddress();$('#modal').close();render()})
$('#modal').addEventListener('submit',e=>{e.preventDefault();rate=+$('#rate').value;$('#modal').close();render()})
if(location.origin==='https://stelux.ai'&&!new URLSearchParams(location.search).has('demo')){
 location.replace('https://fleet.stelux.ai/?lang='+lang())
}else if(privateView){
 refresh()
 setInterval(()=>{if(!document.hidden)refresh()},60000)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
 window.addEventListener('pageshow',event=>{if(event.persisted)refresh()})
 if(cloud)window.addEventListener('pagehide',()=>{data=null;$('#modal').close();$('#app').replaceChildren()})
}else render()
