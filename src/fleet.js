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
let zh=(new URLSearchParams(location.search).get('lang')??(privateView?navigator.language:'')).startsWith('zh')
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
 shield:'M12 2l8 3v6q0 7-8 11-8-4-8-11V5zM8 12l3 3 5-6',
 download:'M12 3v12m-5-5 5 5 5-5M5 21h14'}
const I=(id,w=17)=>`<svg width="${w}" height="${w}" viewBox="0 0 24 24" stroke-width="1.7" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[id]}"/></svg>`
const N=Number.isFinite
const num=(x,places=0,suffix='')=>N(x)?x.toFixed(places)+suffix:'—'
const usd=(x,p=2)=>{if(!N(x))return '—';const v=Math.abs(x).toFixed(p);return (x<0&&+v?'−':'')+'$'+v}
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
const perKwh=price
const pressed=on=>` aria-pressed="${on}"`
const modes=()=>({pearl:T('Pearl mining','Pearl 挖矿'),rented:T('AI rental','AI 出租'),standby:T('Standby','待机'),unknown:T('Unverified','未核实')})
const tones={pearl:'green',rented:'violet',standby:'gray',unknown:'orange'}
// One name per page: the tab label is also the page heading.
const labels=()=>({overview:T('Overview','总览'),earn:T('Earnings','收益'),tune:T('Auto pricing','自动调价'),pulse:T('GPU monitor','显卡监控')})
const tabs={overview:'overview',earn:'earnings',tune:'pricing',pulse:'gpus'}
// Hosts of one model are numbered, so two hosts never share a name.
const hostText=h=>{const same=data.hosts.filter(x=>x.model===h.model);return h.model+(same.length>1?' #'+(same.indexOf(h)+1):'')}
const hostName=h=>e(hostText(h))
const cardName=c=>'GPU '+num(c.index)+' · '+e(c.label)
const gpuCount=n=>T(n+' GPU'+(n===1?'':'s'),n+' 张显卡')
// Lium's own idle-pay states, in words.
const paidName=v=>({paid:T('Eligible','合格'),not_paid:T('Not paid','未计空闲奖励'),held:T('Held','暂缓发放'),unpaid:T('Unpaid','未发放'),pending:T('Pending','待定'),blocked:T('Blocked','被限制'),ineligible:T('Not eligible','不符合条件')})[v]||e(v)
const issueName=v=>({stale:T('No update for 150s','超过 150 秒未更新'),waiting:T('Waiting for first upload','等待首次上报'),sync:T('Lium is syncing rentals','Lium 正在同步订单'),
 split:T('Per-GPU split unavailable','按卡分摊暂不可用'),allocation:T('Lium lists different rented GPUs than this host has','平台登记的出租显卡与本机不一致'),platform:T('Node status unavailable','读不到节点状态'),
 pods:T('Current rentals unavailable','读不到当前租约'),clocks:T('Clock lock does not match the workload','锁频状态与实际任务不符'),sensor:T('GPU readings failed','显卡读数失败'),
 observer:T('Handoff log unavailable','读不到租约切换记录'),ledger:T('Ledger unavailable','账单暂时读不到'),pricing:T('Pricing review missing or late','调价检查缺失或延迟')})[v]||e(v)
const heads=()=>[T('Rental fees','租金'),T('Idle pay','空闲奖励'),T('Rented extra','出租奖励'),T('Adjustments','调整项')]
// Plain-language notes: shown beside each term and listed in the help dialog.
const noteCache={}
const notes=()=>noteCache[zh]??=({
 idle:[T('Idle pay','空闲奖励'),T('Lium\'s reward for GPUs that are online without a renter. It shows as pending until it settles, and pending amounts stay out of the total.','Lium 给在线但没有租客的显卡结算的奖励。结算前显示「待结算」，不计入合计。')],
 extra:[T('Rented extra','出租奖励'),T('A reward settled on top of rental fees for rented time. It shows as pending until it settles.','显卡出租期间，在租金之外结算的奖励。结算前显示「待结算」。')],
 adj:[T('Adjustments','调整项'),T('Additions or deductions the platform applies to the node ledger.','平台对节点账单做的加减修正。')],
 recorded:[T('Recorded','已记录'),T('Rental fees plus settled rewards plus adjustments. Pending rewards are left out until they settle. This is the ledger, not a payout balance.','租金 + 已结算的奖励 + 调整项。待结算的奖励暂不计入。这是账单记录，不等于已到账金额。')],
 net:[T('Net (est.)','净收益（估算）'),T('Recorded earnings minus the estimated GPU power cost for the same days.','已记录收益减去同一段时间的显卡电费估算。')],
 split:[T('Per-GPU split','按卡分摊'),T('Lium settles per host and day, never per GPU. On a host with several GPUs each figure is that card\'s share: rent in proportion to its own lease time × lease rate, rewards in proportion to its rented or free time, adjustments equally. The cards always add up to the host ledger. A single-GPU host needs no split.','Lium 按主机、按天结算，没有每张卡的数字。多卡主机上，每张卡的金额是分摊出来的：租金按它自己的租约时长 × 单价的比例分，奖励按它出租或空闲的时长分，调整项平分。各卡相加始终等于主机账单。单卡主机不需要分摊。')],
 even:[T('Equal split','均分'),T('Part of this day had no matching lease record, so that part was divided equally between the host\'s cards.','这一天有金额找不到对应的租约记录，这部分在主机的各张卡之间平均分配。')],
 hours:[T('Rented time','出租时长'),T('How long this card was under a lease, from lease samples taken every 5 minutes. Time with no valid sample is left out.','这张卡处于出租状态的时间，来自每 5 分钟一次的租约采样。没有有效采样的时间不计入。')],
 kwh:[T('Metered energy','实测耗电'),T('Each card\'s power reading is added up once a minute. Where readings are missing, the gap is filled at the average of the metered time and the figure is marked ≈.','每分钟累计一次每张卡的功耗读数。缺少读数的时间按已计量部分的平均功耗补足，数字前标 ≈。')],
 est:[T('Earned so far (est.)','本次已赚（估算）'),T('Rent on this lease up to the latest reading: elapsed time × the lease rate. It is a guide only and is never added to the ledger totals, so nothing is counted twice.','这笔租约到最近一次读数为止的租金：已运行时长 × 租约单价。只作参考，不加进账单合计，所以不会重复计算。')],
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
 market:[T('Market samples','市场采样'),T('Market prices recorded at regular intervals. Each bar is one reading, drawn between the lowest and highest price shown. The dashed line is this host\'s own asking price.','定时记录的市场报价。每根柱子是一次读数，高度按图中最低价到最高价之间的位置画。虚线是这台主机自己的挂牌价。')],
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
     observer:'running',order:null,events:[{at:time-83,event:'lock',label:cards.at(-1).label,id:cards.at(-1).id},{at:time-101,event:'reset',label:cards.at(-1).label,id:cards.at(-1).id},{at:time-102,event:'probe'}]}
 })
 return {time,hosts,rate:.12,version:1,gpus:demoCards(time,hosts)}
}
// The electricity rate the viewer chose stays in this browser only.
const savedRate=()=>{try{const s=localStorage.getItem('stelux-rate'),v=s===null?NaN:+s;return v>=0&&v<=10?v:null}catch{return null}}
let data=privateView?null:demo(), busy=false,failed=false,screen='overview',host=-1,period=7,style='area',by='day',rate=savedRate()??data?.rate
// fetched: this device's clock at the last good reply. tries, retry: back-off after a failed one. late: a redraw is owed.
// shown: the time of the readings now on screen. quiet: until when a scroll is the page's own doing.
let fetched=data?Date.now():0,tries=0,retry=0,late=false,shown=0,quiet=0,cardsAt=0,drawn='',painted=''
// The page, host filter and period live in the address, so reload, Back and bookmarks keep them. The language is the reader's choice and stays through Back.
const sample=new URLSearchParams(location.search).has('demo')
function readAddress(){
 const q=new URLSearchParams(location.search)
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
const cost=watts=>N(watts)?price(watts/1000*rate):'—'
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
 document.title=privateView?T('My GPU fleet · Stelux AI','我的 GPU 主机 · Stelux AI'):T('GPU Dashboard · AI Rentals | Stelux AI','GPU 看板 · AI 出租 | Stelux AI')
 fill($('#bar'),`<a class="brand" href="https://stelux.ai/"><span></span>Stelux AI</a><nav aria-label="${T('Pages','页面')}">${Object.entries(labels()).map(([k,s])=>button(k,s,I(k)+s,k===screen?'chosen':'',k===screen?' aria-current="page"':'')).join('')}</nav>
 <div class="row tools">${button('language',zh?'English':'中文',I('globe')+(zh?'EN':'中文'))}
 ${button('help',T('About this dashboard','看板说明'),I('help',19),'square')}
 ${cloud?button('logout',T('Sign out','退出'),T('Sign out','退出'),'doc'):!privateView?loginLink():''}
 <a class="doc guide" href="${href()}">${T('Guide','教程')} ${I('arrow',15)}</a></div>`)
}
// Where the data comes from and when the readings on screen were taken. Redrawn on its own while a refresh runs.
function status(){
 const old=privateView&&!failed&&fetched&&Date.now()-fetched>150000
 const name=privateView?(failed?T('Disconnected','连接中断'):old?T('Older readings, updating','读数较旧，正在更新'):busy?T('Refreshing','更新中'):cloud?T('Cloud','云端连接'):T('Local connection','本机连接')):T('Demo data','示例数据')
 return `<span class="state">${point(privateView&&!failed&&!old?'green':'orange')}${name}${shown?' · '+T('updated ','更新于 ')+stamp(shown):''}</span>`
}
function showStatus(){
 const s=$('.state')
 if(s)s.outerHTML=status()
 $('[data-act="refresh"]')?.classList.toggle('spin',busy)
}
const heading=()=>`<h1>${labels()[screen]}</h1>${host>-1?button('all',T('Show all hosts','显示全部主机'),T('Only ','仅看 ')+hostName(data.hosts[host])+I('close',12),'chip'):''}`
function notices(){
 const bad=hosts().filter(h=>h.issues.length)
 return `${failed?`<p class="notice" role="alert">${T('Connection lost. These are the readings from ','连接中断。下面是 ')}${stamp(shown)}${T('. Retrying.',' 的读数，正在重试。')}</p>`:''}
 ${bad.length?`<p class="notice">${T('Some readings are unavailable or need review. Totals may be partial.','部分读数不可用或需核查，合计可能不完整。')} ${bad.map(h=>hostName(h)+' · '+h.issues.map(issueName).join(T(', ','、'))).join(' / ')}</p>`:''}`
}
// The host menu is drawn once for a host list and a language. A refresh leaves it alone, so it cannot close while open.
const menu=()=>zh+'|'+data.hosts.map(hostText).join('|')
function top(){
 return `<div class="title"><div><div class="eyebrow"><i class="lium"></i>LIUM <span>/</span> ${T('AI RENTALS','AI 出租')}</div>
 <div class="row heading">${heading()}</div></div><div class="row controls">
 ${status()}
 <select aria-label="${T('Filter hosts','筛选主机')}" id="filter" data-menu="${e(menu())}" class="${host>-1?'on':''}"><option value="-1">${T('All hosts','全部主机')}</option>${data.hosts.map((h,i)=>`<option value="${i}" ${i===host?'selected':''}>${hostName(h)}</option>`).join('')}</select>
 ${privateView?button('refresh',T('Refresh data','刷新数据'),I('refresh'),'square '+(busy?'spin':'')):''}</div></div>
 <div id="notices">${notices()}</div>`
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
// The hours each selected host has ledger days for among the given dates. A host is charged for power only on the
// days its own ledger covers, so one that joined later does not pull the fleet's net below the sum of its cards.
const ledgerHours=dates=>new Map(hosts().map(h=>[h,sum((h.ledger||[]).filter(r=>dates.has(r.date)),r=>r.date===day(data.time)?data.time%86400/3600:24)]))
// Metered energy of every selected GPU over its host's ledger hours, or null when any card lacks enough readings.
function metered(dates,span){
 const g=data.gpus,cards=hosts().flatMap(h=>h.cards.map(c=>({host:data.hosts.indexOf(h),id:c.id,hours:span.get(h)}))).filter(c=>c.hours)
 if(!g||!cards.length||cards.some(c=>!c.id))return null
 let kwh=0,seen=0,all=0
 for(const c of cards){
  const t=tally(g.days.filter(r=>r.host===c.host&&r.id===c.id&&dates.has(r.date)))
  if(t.metered<3600)return null
  kwh+=t.wh/t.metered*c.hours*3.6
  seen+=Math.min(t.metered,c.hours*3600)
  all+=c.hours*3600
 }
 return {kwh,cover:seen/all,partial:seen/all<.95}
}
// Earnings minus the GPU power cost for the same days: metered where there are readings, otherwise from the current draw.
function net(days){
 const live=days.filter(d=>N(d.value)),watts=power()
 const hours=sum(live,d=>d.today?data.time%86400/3600:24)
 const dates=new Set(live.map(d=>d.date)),span=ledgerHours(dates)
 const m=N(rate)?metered(dates,span):null
 // Without enough readings: each host's present draw over its own ledger hours.
 const guess=N(watts)?sum([...span],([h,x])=>power([h])/1000*x):null
 const spend=m?m.kwh*rate:live.length&&N(guess)&&N(rate)?guess*rate:null
 const left=N(spend)?sum(live,d=>d.value)-spend:null,waiting=live.filter(d=>d.pending).length
 const name=m&&!m.partial?T('Power cost','电费'):T('Est. power cost','电费估算')
 const basis=m?T(`Metered ${num(m.kwh,1)} kWh × ${perKwh(rate)}/kWh. Each GPU's power reading is added up once a minute.${m.partial?` Readings cover ${pct(m.cover)} of this time. The rest is filled in at the metered average.`:''} GPUs only.`,`实测耗电 ${num(m.kwh,1)} kWh × ${perKwh(rate)}/kWh。每分钟累计一次每张显卡的功耗读数。${m.partial?`这段时间里有 ${pct(m.cover)} 有读数，其余按已计量部分的平均功耗补足。`:''}只算显卡。`):N(spend)?T(`Each host's current GPU draw × its hours on the ledger, ${num(guess,1)} kWh × ${perKwh(rate)}/kWh. GPUs only. Past draw may have differed, so read it as a guide, not a meter reading.`,`按每台主机当前的显卡功耗 × 它有账单的小时数估算，共 ${num(guess,1)} kWh × ${perKwh(rate)}/kWh。只算显卡，过去的实际功耗可能不同，不等于电表读数。`):T('Needs a current power reading from every GPU.','需要每张显卡的当前功耗读数。')
 return {spend,left,name,basis,waiting,daily:N(left)&&hours?left/hours*24:null}
}
// The headline of an earnings panel: net income where it can be worked out, otherwise what the ledger recorded.
// Everything else follows on one quiet line. Pass tips=false where a table below already explains the terms.
function headline(days,rows,tips=true){
 const n=net(days),gross=rows.length?sum(rows,amount):null,top=N(n.left)
 return `<div class="value${top&&n.left<0?' orange':''}">${usd(top?n.left:gross)}</div>
 <small class="cap">${top?notes().net[0]+tipFor('net'):notes().recorded[0]+(tips?tipFor('recorded'):'')} · ${T('Last '+period+' days','近 '+period+' 天')}</small>
 <div class="net">${top?`<span class="rec">${notes().recorded[0]} <b>${usd(gross)}</b></span>`:''}${fields.map((k,i)=>i===3&&!total(rows,k)?'':`<span>${heads()[i]}${i&&tips?tipFor(k):''} <b>${usd(rows.some(r=>N(r[k])&&(i===0||i===3||!r.pending))?total(rows,k):null)}</b></span>`).join('')}
 <span>${n.name}${hint(n.name,n.basis)} <b>${usd(N(n.spend)?-n.spend:null)}</b></span>
 ${top?`<span>${T('Net per day','日均净收益')} <b>${usd(n.daily)}</b></span>`:''}
 ${top&&n.waiting?`<span class="orange">${T(n.waiting+(n.waiting>1?' days have':' day has')+' rewards still settling, so net reads low',n.waiting+' 天的奖励还在结算，净收益暂时偏低')}</span>`:''}</div>`
}
function periods(){
 return `<div class="toggle">${[7,14,30].map(p=>button('days'+p,p+T(' days',' 天'),p+T('D',' 天'),period===p?'on':'',pressed(period===p))).join('')}</div>`
}
function plot(all){
 const first=all.findIndex(d=>N(d.value))
 if(first<0)return `<div class="empty">${T('No ledger entries in this period','这段时间没有账单')}</div>`
 // The axis starts at the first day with an entry, so an empty stretch before it takes no room.
 const days=all.slice(first),values=days.map(d=>d.value).filter(N),every=Math.ceil(days.length/7)
 const max=Math.max(...values,1),min=Math.min(0,...values)
 const step=Math.ceil((max-min)/4*2)/2
 const low=Math.floor(min/step)*step, high=Math.ceil(max/step)*step
 const x=i=>days.length>1?4+92*i/(days.length-1):50,y=v=>93-(v-low)/(high-low)*87
 const pts=days.map((d,i)=>N(d.value)?[x(i)*7,y(d.value)*1.8]:null)
 const bend=([a,b],[c,d])=>{const m=(a+c)/2;return ` C ${m} ${b} ${m} ${d} ${c} ${d}`}
 const pen='fill="none" stroke-width="2.5" vector-effect="non-scaling-stroke"'
 // Closed days form the solid line. A dashed orange stroke leads to a day whose rewards are still settling.
 // No line leads to today: it is unfinished, so its hollow marker stands alone and never reads as a drop.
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
  if(pts[i]&&pts[i-1]&&!d.today&&(d.open||days[i-1].open))paths+=`<path d="M${pts[i-1].join(' ')}${bend(pts[i-1],pts[i])}" stroke="var(--orange)" stroke-dasharray="5 5" ${pen}/>`
 })
 flush()
 let grid=''
 for(let v=low;v<=high;v+=step)grid+=`<div class="gridline" style="top:${y(v)}%"><span>${usd(v,v%1?1:0)}</span></div>`
 return `<div class="plot">${grid}
 <svg viewBox="0 0 700 180" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#53edc0" stop-opacity=".29"/><stop offset="1" stop-color="#53edc0" stop-opacity=".01"/></linearGradient></defs>${style==='area'?paths:''}</svg>
 ${days.map((d,i)=>{
  let h=N(d.value)?y(d.value):y(0)
  let title=dateLabel(d.date)+' · '+(N(d.value)?usd(d.value)+(d.today?T(' · today so far',' · 今天未结束'):d.pending?T(' · rewards pending',' · 奖励待结算'):''):T('No entry','无账单'))
  return `<button data-act="detail${first+i}" aria-label="${title}" class="tick ${d.open?'open':''}" style="left:${x(i)}%;width:${Math.min(8,92/days.length)}%">
  ${N(d.value)?(style==='area'?`<i style="top:${h}%"></i>`:`<b style="top:${Math.min(h,y(0))}%;height:${Math.max(.8,Math.abs(h-y(0)))}%"></b>`):''}
  ${i===days.length-1||(i%every===0&&days.length-1-i>=every)?`<small>${d.today?T('Today','今天'):dateLabel(d.date)}</small>`:''}
  <span style="top:${Math.max(4,h-8)}%" class="tip ${i===0?'left':i===days.length-1?'right':''}">${title}</span></button>`
 }).join('')}</div>`
}
function earnings(days){
 const rows=days.flatMap(d=>d.rows)
 const open=days.find(d=>d.open&&N(d.value))
 const state=!open?'':open.today?T('Today is still in progress','今天尚未结束')+(open.pending?T(', rewards pending','，奖励待结算'):''):T('Pending rewards excluded','不含待结算奖励')
 return `<section class="panel income">
 <div class="spread"><h2>${labels().earn} <small>USD</small></h2><div class="row">${periods()}<div class="toggle graph">${['area','bar'].map((k,i)=>button(k,i?T('Bar chart','柱状图'):T('Line chart','折线图'),I(i?'bars':'line',16),style===k?'on':'',pressed(style===k))).join('')}</div></div></div>
 ${headline(days,rows)}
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
   return `<div class="spread">${point(tones[k])} ${modes()[k]}${k==='pearl'?tipFor(k):''} <b>${ct}</b></div>`
 }).join('')
 return `<section class="panel fleet"><div class="spread"><h2>${T('GPU status','显卡状态')}</h2>${button('pulse',labels().pulse,labels().pulse+I('next',15),'link')}</div>
 <div class="distribution"><div class="ring">
 <svg viewBox="0 0 160 160" aria-hidden="true"><circle cx="80" cy="80" r="66" stroke="#28323a"/>${arcs}</svg>
 <strong>${cards.length}</strong><small>${T('GPUs','张显卡')}</small></div><div class="modes">${list}</div></div>
 <div class="power"><div><span>${I('bolt',15)} ${T('GPU power','显卡总功耗')}</span><strong>${num(watts,0,' W')}</strong></div>
 <div><span>${T('Est. power cost','电费估算')}</span><strong>${cost(watts)}<small>${T(' / h',' / 小时')}</small></strong>${N(watts)?'<small>'+usd(watts/1000*rate*24)+T(' / day',' / 天')+'</small>':''}</div></div>
 <div class="footnote">${T('GPU readings only','仅计算显卡')} ${button('rate',T('Change electricity rate','更改电价'),perKwh(rate)+'/kWh '+I('edit',13),'link')}</div></section>`
}
function chip(){
 const fans=[25,51].map(cx=>`<g transform="translate(${cx} 20)"><circle r="12" fill="#0c1116" stroke="#556168"/>${Array.from({length:9},(_,i)=>`<path transform="rotate(${i*40})" d="M-1-3 Q-5-8 1-11 L5-9 Q-1-7 2-3Z" fill="#87949d"/>`).join('')}<circle r="2.7" fill="#48565e"/></g>`).join('')
 return `<svg class="gpu" viewBox="0 0 74 42" aria-hidden="true"><path fill="#b9cad4" d="M2 3h6v36H5V6H2z"/><path fill="#d3a559" d="M18 33h36v4H18z"/><path fill="#3b4851" stroke="#70818b" d="M9 6h54l6 6v16l-6 6H9z"/><path d="M19 3h39" stroke="currentColor" stroke-width="2"/>${fans}</svg>`
}
const paid=h=>h.paid==='paid'?badge(T('Idle pay eligible','奖励合格')):badge(h.paid?paidName(h.paid):T('Pay unverified','奖励待核实'),'orange')
function hostTitle(h){
 return `<div class="host-title row">${chip()}<div><h2>${hostName(h)}</h2><span>${gpuCount(h.cards.length)} · Lium Spot${privateView?' · <span class="nb">'+T('reported ','上报于 ')+stamp(h.at)+'</span>':''}</span></div>
 ${h.online?badge(T('Online','在线')):badge(h.online===false?T('Check node','需检查'):T('No data','无数据'),'orange')}</div>`
}
const unit=(x,s)=>N(x)?num(x)+' '+s:'—'
function cardLine(c){
 const warning=c.locked&&c.mode!=='pearl',m=c.mode in tones?c.mode:'unknown',locked=T('Idle clock lock on','空闲锁频生效中')
 return `<div class="device"><div><strong>GPU ${num(c.index)}</strong> <small>${e(c.label)}</small></div>
 <div class="mode ${tones[m]}">${point(tones[m])} ${modes()[m]}</div>
 <div class="clocks ${warning?'hot':''}"${warning?` title="${T('The clock lock is on, but this GPU is not mining Pearl','锁频已开，但这张卡不在跑 Pearl')}"`:''}>${unit(c.mem,'MHz')} ${c.locked?`<span class="mark" role="img" title="${locked}" aria-label="${locked}">${I('shield',14)}</span>`:''}</div>
 <div${c.temp>=78?` class="hot" title="${T('High temperature','温度偏高')}"`:''}>${num(c.temp,0,'°C')}</div><div>${unit(c.watts,'W')}</div></div>`
}
function liveRentals(){
 const fleet=hosts()
 const list=fleet.flatMap(h=>h.cards.map(c=>({c,h})))
 const rents=list.filter(({c})=>c.mode==='rented')
 const incomplete=fleet.some(h=>!h.cards.length||h.cards.some(c=>c.mode==='unknown')||h.issues.some(x=>['sync','allocation','platform','pods'].includes(x)))
 const count=incomplete?T('Partial data','数据不完整'):T(rents.length+' of '+list.length+' rented',list.length+' 张中 '+rents.length+' 张在租')
 const rows=rents.map(({c,h})=>{
  const p=c.lease,elapsed=p?.running?Math.max(0,h.at-p.start):null
  const duration=N(elapsed)?T(Math.floor(elapsed/3600)+'h '+Math.floor(elapsed%3600/60)+'m',Math.floor(elapsed/3600)+' 小时 '+Math.floor(elapsed%3600/60)+' 分'):'—'
  return `<div class="lease"><div><b>${hostName(h)} · ${cardName(c)}</b><small>${p?T('since ','开始于 ')+stamp(p.start,true):'—'}</small></div>
  <div>${badge(p?.running?T('Running','运行中'):T('Allocated','已分配'),p?.running?'violet':'orange')}<small>${duration}</small></div>
  <div>${price(p?.rate)}${T(' / h',' / 小时')}<small>${T('Earned so far ≈ ','本次已赚约 ')}${N(elapsed)&&N(p.rate)?usd(elapsed*p.rate/3600):'—'}</small></div></div>`
 }).join('')
 // With nothing rented the panel is one line: its title and the count.
 return `<section class="panel leases${rows?'':' slim'}"><div class="spread"><h2>${T('Current rentals','当前出租')}</h2><strong class="${rows?'violet':'gray'}">${count}</strong></div>
 ${rows}
 ${rows?`<small>${T('Estimated at the latest reading as elapsed time × the lease rate. A guide only: it is not added to the ledger totals.','按最近一次读数时的已运行时长 × 租约单价估算，仅供参考，不加进账单合计。')}</small>`:''}</section>`
}
function hostCard(h){
 const idx=data.hosts.indexOf(h)
 return `<section class="panel host">${hostTitle(h)}
 <div class="device header"><span>GPU</span><span>${T('Workload','任务')}</span><span>${T('Memory','显存频率')}${tipFor('clock')}</span><span>${T('Temp','温度')}</span><span>${T('Power','功耗')}</span></div>
 ${h.cards.map(cardLine).join('')||`<p>${T('No telemetry','暂时没有显卡数据')}</p>`}
 <div class="host-foot"><div><span>${T('Asking price','当前挂牌')}</span><b>${price(h.price)} <small>${T('/ GPU·h','/ 卡·小时')}</small></b></div>
 <div><span>${T('Idle pay','空闲奖励')}${tipFor('eligible')}</span><b class="${h.paid==='paid'?'green':'orange'}">${h.paid?paidName(h.paid):'—'}</b></div>
 ${button('focus'+idx,T('Open the GPU monitor for this host','查看此主机的显卡监控'),labels().pulse+I('next',16),'inspect')}</div></section>`
}
// cls names a class for a column, by position: it goes on that column's heading and on each of its cells.
function table(columns,rows,cls=[]){
 const k=i=>cls[i]?` class="${cls[i]}"`:''
 return `<div class="scroll"><table><thead><tr>${columns.map((c,i)=>`<th scope="col"${k(i)}>${c}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr${row.cls?` class="${row.cls}"`:''}>${row.map((c,i)=>`<td${k(i)}>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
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
const csvButton=k=>button(k,T('Download these rows as a CSV file','把这些行下载为 CSV 文件'),I('download',15)+'CSV','link')
function ledgerFile(days){
 const rows=[['utc_day','host','rental_fees_usd','idle_pay_usd','rented_extra_usd','adjustments_usd','recorded_usd','rewards_pending']]
 for(const d of [...days].reverse())for(const h of hosts())for(const r of (h.ledger||[]).filter(r=>r.date===d.date))
  rows.push([r.date,hostText(h),exact(r.rent),r.pending?'':exact(r.idle),r.pending?'':exact(r.extra),exact(r.adj),exact(amount(r)),r.pending?'yes':'no'])
 download('stelux-daily-earnings-'+days[0].date+'-to-'+days.at(-1).date+'.csv',rows)
}
function ledger(days){
 const rows=days.flatMap(d=>d.rows),list=hosts(),adj=rows.some(r=>r.adj)
 const cols=[T('UTC day','账单日（UTC）'),T('Host','主机'),...heads().map((h,i)=>h+(i?tipFor(fields[i]):'')).filter((_,i)=>i<3||adj),notes().recorded[0]+tipFor('recorded')]
 // One line of money cells. A day whose rewards are all still settling shows that instead of an amount.
 // A day's own lines show three decimals, sums of several lines two.
 const cells=(set,value,p=3)=>{
  const open=set.every(r=>r.pending)
  // An amount nobody reported is a dash, not a zero.
  const amount=k=>set.some(r=>N(r[k]))?usd(total(set,k),p):'—'
  return [amount('rent'),...(open?[badge(T('Pending','待结算'),'orange'),'—']:[amount('idle'),amount('extra')]),...(adj?[amount('adj')]:[]),usd(value,p)]
 }
 // A phone hides the date and reward columns, so the name cell carries the date and the pending mark there.
 const named=(name,when,open)=>`${name}${when?`<small class="when">${when}</small>`:''}${open?`<small class="orange only6">${T('Pending','待结算')}</small>`:''}`
 const lines=[...days].reverse().flatMap(d=>{
  const set=list.flatMap(h=>(h.ledger||[]).filter(r=>r.date===d.date).map(r=>[h,r])),group=set.length>1
  const out=set.map(([h,r])=>[group?'':d.date,named(hostName(h),group?'':d.date,r.pending),...cells([r],amount(r))])
  // Several hosts on one day: the day's total leads as its bold line, and the date is printed once.
  if(group)out.unshift(Object.assign([d.date,named(`<b>${T('All hosts','全部主机')}</b>`,d.date,d.rows.every(r=>r.pending)),...cells(d.rows,d.value,2)],{cls:'sumrow'}))
  return out
 })
 const span=T('Last '+period+' days','近 '+period+' 天')
 if(rows.length)lines.push(Object.assign([T('Total','合计'),named(`<b>${span}</b>`,T('Total','合计')),...cells(rows,sum(rows,amount),2)],{cls:'sumrow total'}))
 return `<section class="panel full ledger"><div class="spread"><h2>${T('Daily earnings','每日收益')}</h2><div class="row">${rows.length?csvButton('csvledger'):''}${periods()}</div></div>
 ${headline(days,rows,false)}
 <p>${T('UTC billing days. Totals include node adjustments and exclude pending rewards. This is not a payout balance.','按 UTC 账单日统计，合计含节点调整项，不含待结算奖励。实际到账以平台付款记录为准。')}</p>
 ${rows.length?table(cols,lines,['','','','opt','opt']):`<div class="empty slim">${T('No ledger entries in this period','这段时间没有账单')}</div>`}</section>`
}
// Earnings for each GPU, by day or by month. A multi-GPU host shows a split of its ledger.
function perCard(days){
 const g=cardHistory(),monthly=by==='month'&&!!g?.months
 const pick=[['day',T('Daily','按日')],['month',T('Monthly','按月')]]
 const head=`<div class="spread"><h2>${T('Per-GPU earnings','每张显卡收益')}${tipFor('split')}</h2><div class="row">${g?csvButton('csvcards'):''}${g?.months?`<div class="toggle">${pick.map(([k,s])=>button('by'+k,s,s,monthly===(k==='month')?'on':'',pressed(monthly===(k==='month')))).join('')}</div>`:''}${monthly?'':periods()}</div></div>`
 if(!g)return `<section class="panel full percard">${head}<p>${T('Figures appear here once each host reports its GPUs. History builds up from that day on.','主机开始上报每张显卡后，这里会显示每卡收益。历史从那一天起累积。')}</p></section>`
 const mine=r=>host===-1||r.host===host
 const from=days[0].date,to=days.at(-1).date,month=day(data.time).slice(0,7)
 const rows=monthly?g.months.filter(mine):g.days.filter(r=>mine(r)&&r.date>=from&&r.date<=to)
 const slot=r=>{const i=data.hosts[r.host]?.cards.findIndex(c=>c.id===r.id);return i<0||i===undefined?99:i}
 const order=(a,b)=>a.host-b.host||slot(a)-slot(b)||a.id.localeCompare(b.id)
 const key=r=>r.host+'/'+r.id
 const cards=[...new Map(rows.map(r=>[key(r),r])).values()].sort(order),adj=rows.some(r=>r.adj)
 const shared=r=>(data.hosts[r.host]?.cards.length||0)>1||r.basis==='time'||r.basis==='even'||rows.some(x=>x.host===r.host&&x.id!==r.id)
 const title=r=>`<b>${e(r.name||data.hosts[r.host]?.model)} · ${e(r.label)}</b>`,when=r=>e(monthly?r.month:r.date)
 const hours=s=>num(s/3600,1,' h')
 const energy=t=>N(t.kwh)?(t.partial?'≈ ':'')+num(t.kwh,2,' kWh'):'—'
 const scope=monthly?T('This month','本月'):T('Last '+period+' days','近 '+period+' 天')
 // Every card leads with the same figure: net where all of them have one, otherwise what was recorded. The panel says which, once.
 const sums=cards.map(c=>tally(rows.filter(r=>key(r)===key(c)&&(!monthly||r.month===month)),monthly)),top=sums.length>0&&sums.every(t=>N(t.net))
 const tiles=cards.map((c,i)=>{
  const t=sums[i],seen=t.rented+t.free
  const index=data.hosts[c.host]?.cards.find(x=>x.id===c.id)?.index
  return `<article class="gcard"><div class="spread"><div>${title(c)}<small>#${e(c.id)}${N(index)?' · GPU '+num(index):''}</small></div>${badge(shared(c)?T('Split','分摊'):T('Whole host','整机'),'gray')}</div>
  <div class="value${top&&t.net<0?' orange':''}">${usd(top?t.net:t.recorded)}</div>
  <div class="meter"><i style="width:${seen?t.rented/seen*100:0}%"></i></div>
  <small>${seen?T('Rented ','出租 ')+pct(t.rented/seen)+' · '+hours(t.rented):T('No lease samples','没有租约采样')}</small>
  <div class="stats">${top?`<span>${notes().recorded[0]}<b>${usd(t.recorded)}</b></span>`:''}<span>${heads()[0]}<b>${usd(t.recorded===null?null:t.rent)}</b></span><span>${T('Rewards','奖励')}<b>${usd(t.recorded===null?null:t.idle+t.extra)}</b></span>
  <span>${t.partial?T('Est. power cost','电费估算'):T('Power cost','电费')}<b>${N(t.kwh)&&N(rate)?usd(-t.kwh*rate):'—'}</b></span>${top?'':`<span>${notes().net[0]}<b>${usd(t.net)}</b></span>`}</div></article>`
 }).join('')
 const lead=tiles?`<small class="cap">${T('Large figure: ','卡片大数字：')}${notes()[top?'net':'recorded'][0]} · ${scope}${sums.some(t=>t.pending)?T(' · rewards pending',' · 有奖励待结算'):''}</small>`:''
 // A day's line shows three decimals, a month's two.
 const p=monthly?2:3
 const money=(r,t)=>[usd(r.rent,p),...(r.pending&&!monthly?[badge(T('Pending','待结算'),'orange'),'—']:[usd(r.idle,p),usd(r.extra,p)]),...(adj?[usd(r.adj,p)]:[]),usd(t.recorded,p)]
 const line=r=>{
  const t=tally([r],monthly),seen=t.rented+t.free,even=r.basis==='even'||r.even
  // A month's marks sit on their own line under the card's name: days split equally, days whose rewards are still settling.
  const marks=[even?notes().even[0]+' '+num(r.even)+T('d',' 天')+tipFor('even'):'',r.pending?T(num(r.pending)+(r.pending>1?' days':' day')+' pending',num(r.pending)+' 天待结算'):''].filter(Boolean).join(' · ')
  return [when(r),title(r)+`<small>#${e(r.id)}</small><small class="when">${when(r)}</small>`+(monthly?marks&&`<small class="orange under">${marks}</small>`:(even?` <small class="orange">${notes().even[0]}</small>`+tipFor('even'):'')+(r.pending?`<small class="orange only6">${T('Pending','待结算')}</small>`:'')),
   ...(monthly?[num(r.days)]:[]),...money(r,t),
   monthly?(seen?pct(t.rented/seen):'—'):seen?hours(t.rented):'—',energy(t),usd(t.net,p)]
 }
 const groups=[...new Set(rows.map(r=>monthly?r.month:r.date))].sort().reverse()
 const lines=groups.flatMap(k=>{
  const set=rows.filter(r=>(monthly?r.month:r.date)===k).sort(order),out=set.map(line)
  if(monthly&&set.length>1){
   const t=tally(set,true),seen=t.rented+t.free
   out.push(Object.assign([e(k),`<b>${T('All GPUs','全部显卡')}</b><small class="when">${e(k)}</small>`,'',usd(t.rent),usd(t.idle),usd(t.extra),...(adj?[usd(t.adj)]:[]),usd(t.recorded),seen?pct(t.rented/seen):'—',energy(t),usd(t.net)],{cls:'sumrow'}))
  }
  return out
 })
 // The daily table above explains the terms the two tables share, so they carry no note here.
 const cols=[monthly?T('Month','月份'):T('UTC day','账单日（UTC）'),'GPU',...(monthly?[T('Days','天数')]:[]),...heads().filter((_,i)=>i<3||adj),notes().recorded[0],
  monthly?T('Rented share','出租占比'):notes().hours[0],notes().kwh[0]+tipFor('kwh'),notes().net[0]+tipFor('net')]
 // On a phone the card, its rent, what was recorded and the net fit; rewards, hours and energy are left to wider screens.
 const cls=cols.map((_,i)=>i===(monthly?4:3)||i===(monthly?5:4)||i===cols.length-3||i===cols.length-2?'opt':'')
 // The history is written as each host's readings arrive. When it falls behind them, the figures here are older than the rest of the page.
 const behind=N(g.updated)&&data.hosts.some(h=>h.online)&&data.time-g.updated>900
 return `<section class="panel full percard">${head}${lead}
 ${behind?`<p class="notice">${T('The per-GPU history was last written at ','每卡记录最后一次写入是 ')}${stamp(g.updated,true)}${T('. Newer readings have not been added yet.','，之后的读数还没有记进来。')}</p>`:''}
 ${tiles?`<div class="gcards">${tiles}</div>`:''}
 <p>${T('On a multi-GPU host each card shows its share of the host ledger, and the cards add up to it. History starts the day per-GPU tracking began.','多卡主机上，每张卡显示的是它在主机账单里分到的部分，各卡相加等于主机账单。历史从开始按卡追踪那天算起。')}${g.months?'':' '+T('Only the last 7 days are available here.','这里只能看到最近 7 天。')}</p>
 ${lines.length?table(cols,lines,cls):`<div class="empty slim">${T('No per-GPU entries in this period','这段时间没有每卡记录')}</div>`}</section>`
}
// The same rows as the per-GPU table, as plain numbers.
function cardsFile(days){
 const g=cardHistory(),monthly=by==='month'&&!!g?.months
 if(!g)return
 const mine=r=>host===-1||r.host===host,name=r=>data.hosts[r.host]?hostText(data.hosts[r.host]):''
 const rows=(monthly?g.months:g.days.filter(r=>r.date>=days[0].date&&r.date<=days.at(-1).date)).filter(mine)
 const out=[[monthly?'month':'utc_day','host','gpu_model','board','card_id',...(monthly?['days','days_rewards_pending','days_split_equally']:['split_basis','rewards_pending']),
  'rental_fees_usd','idle_pay_usd','rented_extra_usd','adjustments_usd','recorded_usd','rented_hours','free_hours','metered_kwh','metered_hours','net_est_usd']]
 for(const r of rows){
  const t=tally([r],monthly),open=!monthly&&r.pending
  out.push([monthly?r.month:r.date,name(r),r.name||'',r.label||'','#'+r.id,...(monthly?[r.days,r.pending,r.even]:[r.basis||'',r.pending?'yes':'no']),
   exact(r.rent),open?'':exact(r.idle),open?'':exact(r.extra),exact(r.adj),exact(t.recorded),exact(t.rented/3600),exact(t.free/3600),exact(t.kwh),exact(t.metered/3600),exact(t.net)])
 }
 download('stelux-per-gpu-'+(monthly?'by-month':days[0].date+'-to-'+days.at(-1).date)+'.csv',out)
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
 const words=e(r.replaceAll('_',' '))
 return words?T(words,'其他原因：'+words):'—'
}
const decision=d=>({hold:T('Hold','保持'),lower:T('Lower','下调'),raise:T('Raise','提价')})[d?.action]||'—'
const verdict=d=>!d?.action?'—':d.action==='hold'?T('Price stays at ','价格保持 ')+price(d.price):d.action==='raise'?T('Raise to ','提价到 ')+price(d.price):T('Lower to ','下调到 ')+price(d.price)
// A past entry says why only where its reason differs from the current one, which the decision box already gives.
const why=(h,v)=>reason(v)===reason(h.last)?'':'<br>'+reason(v)
// The next 13:00 in New York, in epoch seconds.
function nextReview(){
 try{
  const f=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hourCycle:'h23',hour:'numeric',minute:'numeric',second:'numeric'})
  const wall=t=>{const p=Object.fromEntries(f.formatToParts(t*1000).map(v=>[v.type,+v.value]));return p.hour*3600+p.minute*60+p.second}
  const now=Math.floor(Date.now()/1000)
  let at=now+(((13*3600-wall(now))%86400)+86400)%86400
  if(at===now)at+=86400
  // A clock change before then would move the answer by an hour. Read it back and correct.
  return at+13*3600-wall(at)
 }catch{return null}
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
// Market readings on their own scale, with the host's asking price drawn across them.
function marketChart(h,values){
 if(!values.length)return `<div class="empty slim">${T('No market readings yet','还没有市场报价')}</div>`
 const prices=values.map(m=>m.price),ask=N(h.price)?h.price:null,all=N(ask)?[...prices,ask]:prices
 const lo=Math.min(...all),hi=Math.max(...all),room=Math.max((hi-lo)*.18,.002),base=lo-room,span=hi+room-base
 const pos=v=>(v-base)/span*100
 const sorted=[...prices].sort((a,b)=>a-b),mid=(sorted[(sorted.length-1)>>1]+sorted[sorted.length>>1])/2,last=values.at(-1)
 const say=T(`${values.length} market readings from ${price(sorted[0])} to ${price(sorted.at(-1))}, median ${price(mid)}, latest ${price(last.price)}`,`${values.length} 次市场报价，最低 ${price(sorted[0])}，最高 ${price(sorted.at(-1))}，中位 ${price(mid)}，最新 ${price(last.price)}`)
 return `<div class="market"><div class="bars" role="img" aria-label="${say}">${values.map(m=>`<span style="height:${pos(m.price).toFixed(1)}%" title="${clock(m.at,true)} · ${price(m.price)}"></span>`).join('')}
 ${N(ask)?`<i class="ask" style="bottom:${pos(ask).toFixed(1)}%"></i>`:''}
 <small style="bottom:${pos(hi).toFixed(1)}%">${price(hi)}</small><small style="bottom:${pos(lo).toFixed(1)}%">${price(lo)}</small></div>
 <div class="legend"><span>${T('Lowest','最低')} <b>${price(sorted[0])}</b></span><span>${T('Median','中位')} <b>${price(mid)}</b></span><span>${T('Highest','最高')} <b>${price(sorted.at(-1))}</b></span><span>${T('Latest','最新')} <b>${price(last.price)}</b> <small>${stamp(last.at,true)}</small></span></div></div>`
}
// A row of label and value. Pass a notes() key to put its explanation beside the label.
const kv=(a,b,k)=>`<div class="kv"><span>${k?notes()[k][0]+tipFor(k):a}</span><b>${b}</b></div>`
function pricing(h){
 const w=h.window||{},r=h.reference||{},d=h.last,next=nextReview()
 const values=h.market.filter(m=>N(m.price))
 return `<section class="panel full">${hostTitle(h)}
 <div class="spread"><div class="value">${price(h.price)}<small> ${T('/ GPU·h','/ 卡·小时')}</small></div>
 ${h.auto&&h.sampling?badge(T('Automation on','自动调价已启用')):badge(T('Check timer','检查定时任务'),'orange')}</div>
 ${kv('',price(h.floor)+' – '+price(h.ceiling),'range')}
 <div class="reason"><strong>${verdict(d)}</strong>${reason(d)}<br><small>${T('Decided ','决定于 ')}${stamp(d?.at,true)}${h.replay===true?' · '+notes().replay[0]+tipFor('replay'):h.replay===false?T(' · Check replay',' · 重算结果有差异'):''}${next?' · '+T('Next daily review ','下次每日评估 ')+stamp(next,true):''}</small></div>
 <div class="spread"><h3>${notes().market[0]}${tipFor('market')}</h3><small>${N(h.price)?`<span class="askkey">${T('Your ask ','你的挂牌 ')}${price(h.price)}</span> · `:''}${values.length} ${T('readings','条有效报价')}</small></div>
 ${marketChart(h,values)}
 <h3>${T('7 days at this price','近 7 天 · 当前价')}</h3>
 ${kv('',w.coverage?pct(w.occupancy_lower_bound):'—','share')}
 ${kv('',pct(w.coverage),'coverage')}
 ${kv('',num(w.median,1,T(' min',' 分钟')),'wait')}
 ${kv('',num(w.completed_waits),'waits')}
 <details><summary>${T('Decision history','调价历史')}</summary>${runs(h.history).map(({v,n,a,b})=>`<p>${n>1?stamp(a,true)+' → ':''}${stamp(b,true)} · ${decision(v)} ${price(v.price)}${again(n)}${why(h,v)}</p>`).join('')||`<p>${T('No decisions yet','还没有调价记录')}</p>`}</details>
 <details><summary>${T('Reference medians','调价基准')}</summary>
 ${kv('',num(r.yesterday_samples)+'/6 · '+price(r.yesterday_median),'yesterday')}
 ${kv('',num(r.morning_samples)+'/4 · '+price(r.morning_median),'morning')}
 ${kv('',price(h.available)+' · '+num(h.peers)+' '+T('peers','台'),'available')}</details></section>`
}
// An event names its card by id where the host sends one, so two cards of one maker stay apart.
const eventCard=(h,x)=>{const c=x.id?h.cards.find(c=>c.id===x.id):null;return c?cardName(c):e(x.label)}
function activity(h){
 // Memory in GB to one decimal: 0.3 / 24 GB. A whole total drops the decimal.
 const gb=(v,whole)=>N(v)?num(v/1024,whole&&v%1024===0?0:1):'—',archived=h.observer==='archived'
 const ev={lock:T('Clock limit set','已设锁'),reset:T('Clock locks released','已解除频率锁'),pearl_die:T('Pearl container exited','Pearl 容器结束'),probe:T('Platform check','平台检查'),reset_error:T('Reset error','复位异常')}
 return `<section class="panel full">${hostTitle(h)}<div class="spread"><h3>${notes().lock[0]}${tipFor('lock')}</h3>${paid(h)}</div>
 ${h.cards.map(c=>`<article><div class="spread"><div><b>${cardName(c)}</b>${c.name||c.id?` <small>${e(c.name||'')}${c.id?' #'+e(c.id):''}</small>`:''}</div> ${badge(modes()[c.mode]||modes().unknown,tones[c.mode]||'orange')}</div>
 ${c.lease?`<div class="kvs">${kv('',stamp(c.lease.start,true),'created')+kv('',num(c.lease.release,3,T(' s',' 秒')),'release')+kv('',num(c.lease.container,3,T(' s',' 秒')),'pod')}</div>`:''}
 <div class="kvs">${kv('',c.guard===null?'—':c.guard?T('Active','运行中'):T('Check service','需检查'),'guard')}
 ${kv('',c.locked===null?'—':c.locked?T('Present','有锁'):T('Absent','无锁'),'marker')}
 ${kv(T('Memory / core','显存 / 核心'),unit(c.mem,'MHz')+' / '+unit(c.core,'MHz'))}
 ${kv(T('Draw / limit','功耗 / 上限'),unit(c.watts,'W')+' / '+unit(c.cap,'W'))}
 ${kv(T('Temperature / fan','温度 / 风扇'),num(c.temp,0,'°C')+' / '+num(c.fan,0,'%'))}
 ${kv(T('GPU load','GPU 负载'),num(c.load,0,'%'))}
 ${kv(T('VRAM used','显存用量'),gb(c.used)+' / '+gb(c.vram,true)+' GB')}</div>
 ${c.lease?.relocked?'<p class="orange">'+T('A re-lock occurred during handoff.','交接时记录到重新设锁。')+'</p>':''}</article>`).join('')}
 <h3>${notes().handoff[0]}${hint(notes().handoff[0],notes().handoff[1]+(archived?T(' Capture archived. Open the local report to review the timings.','已归档，请打开本地切换报告核对耗时。'):''))}</h3>
 ${archived?'':`<p>${h.observer!=='running'?T('Recorder unavailable','记录器不可用'):h.order?T('Recording a rental from ','正在记录租约，开始于 ')+stamp(h.order,true):T('Waiting for the next confirmed rental','等待下一笔已确认的真实租约')}</p>`}
 ${table([T('Time','时间'),'GPU',T('Observed event','观测记录')],runs(h.events,['event','check','id','label']).map(({v:x,n,a,b})=>[stamp(b,true)+(n>1&&N(a)&&a!==b?`<small class="since">${T('since ','起于 ')}${stamp(a,true)}</small>`:''),eventCard(h,x),
  ((x.event==='lock'&&x.check&&({read:T('810 MHz confirmed','已读回 810 MHz'),short:T('Released before readback','读回前已解锁'),unknown:T('Lock not verified','设锁未核实')})[x.check])||ev[x.event]||'—')+again(n)]),['','lt','lt'])}</section>`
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
addEventListener('scroll',()=>{
 if(performance.now()<quiet)return
 if(noted&&noted===document.activeElement&&noted.matches(':focus-visible'))showNote(noted)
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
function held(){
 const app=$('#app'),el=document.activeElement,act=el?.dataset?.act,term=pinned&&noted?noted:el?.dataset?.hint?el:null
 const box=el&&el!==document.body&&app.contains(el)?el.getBoundingClientRect():null,seen=box&&box.bottom>0&&box.top<innerHeight
 // The control in use stays where it is. With none on screen, the first panel still in view does.
 const panels=[...app.querySelectorAll('section')],first=seen||!scrollY?-1:panels.findIndex(s=>s.getBoundingClientRect().bottom>0)
 return {top:seen?box.top:null,first,edge:first<0?null:panels[first].getBoundingClientRect().top,key:[screen,host,by,period,zh].join(),
  open:new Set([...app.querySelectorAll('details')].filter(d=>d.open).map(place)),left:new Map([...app.querySelectorAll('.scroll')].filter(s=>s.scrollLeft).map(s=>[place(s),s.scrollLeft])),
  act,nth:act?[...document.querySelectorAll('[data-act="'+act+'"]')].indexOf(el):-1,filter:el?.id==='filter',
  term:[...app.querySelectorAll('[data-hint]')].indexOf(term),name:term?.dataset.name,pin:pinned,focus:!!el?.dataset?.hint}
}
function restore(k){
 const app=$('#app')
 if(k.key===[screen,host,by,period,zh].join()){
  app.querySelectorAll('details').forEach(d=>{if(k.open.has(place(d)))d.open=true})
  app.querySelectorAll('.scroll').forEach(s=>{const left=k.left.get(place(s));if(left){s.scrollLeft=left;quiet=performance.now()+300}})
  const term=app.querySelectorAll('[data-hint]')[k.term]
  if(term&&term.dataset.name===k.name){
   if(k.focus)term.focus({preventScroll:true})
   showNote(term)
   pinned=k.pin
  }
 }
 const same=k.act?document.querySelectorAll('[data-act="'+k.act+'"]'):[],el=k.filter?$('#filter'):same[k.nth]||same[0]
 el?.focus({preventScroll:true})
 const panel=k.first>=0&&k.key===[screen,host,by,period,zh].join()?app.querySelectorAll('section')[k.first]:null
 const moved=el&&k.top!==null&&app.contains(el)?el.getBoundingClientRect().top-k.top:panel?panel.getBoundingClientRect().top-k.edge:0
 if(Math.abs(moved)>1){quiet=performance.now()+300;scrollBy(0,moved)}
}
// Brings a part of the page up to date in place. What did not change is not touched, so an opened section, a table
// scrolled sideways, the pointer's hover and a text selection elsewhere stay as they are, and the browser lays out
// only what is new. A part whose shape changed (a row more, another element) is replaced whole.
function morph(old,next){
 if(old.nodeType===3&&next.nodeType===3){if(old.data!==next.data)old.data=next.data;return}
 if(old.isEqualNode(next))return
 if(old.nodeType!==1||next.nodeType!==1||old.localName!==next.localName||old.namespaceURI!==next.namespaceURI||old.childNodes.length!==next.childNodes.length||/^(select|input|textarea)$/.test(old.localName)){old.replaceWith(next);return}
 // Whether a section is open is the reader's choice, not the page's.
 const kept=old.localName==='details'?'open':''
 for(const a of [...old.attributes])if(a.name!==kept&&!next.hasAttribute(a.name))old.removeAttribute(a.name)
 for(const a of next.attributes)if(a.name!==kept&&old.getAttribute(a.name)!==a.value)old.setAttribute(a.name,a.value)
 const kids=[...next.childNodes]
 ;[...old.childNodes].forEach((n,i)=>morph(n,kids[i]))
}
const parts=html=>{const t=document.createElement('template');t.innerHTML=html;return [...t.content.childNodes]}
// Sets what an element holds, in place when the new content has the same outline as the old.
function fill(el,html){
 const next=parts(html),now=[...el.childNodes]
 if(next.length===now.length)now.forEach((n,i)=>morph(n,next[i]))
 else el.replaceChildren(...next)
}
function render(){
 try{draw()}
 catch(error){
  console.error(error)
  late=false
  drawn=painted=''
  $('#app').innerHTML=`<section class="panel loader">${I('help',26)}<h2>${T('This page could not be drawn','这一页显示不出来')}</h2>
  <p>${T('The data did not match what this page expects. Reload the page. If it stays like this, the host readings need a look.','数据和页面预期的格式对不上。请重新加载页面；如果还是这样，需要检查主机上报的数据。')}</p>
  ${privateView?button('refresh',T('Retry','重试'),T('Retry now','立即重试'),'inspect'):''}</section>`
 }
}
function draw(){
 const before=held()
 late=false
 hideNote()
 bar()
 if(!data){
  drawn=painted=''
  $('#app').innerHTML=`<section class="panel loader">${I(failed?'help':'refresh',26)}<h2>${failed?cloud?T('Cannot reach the dashboard service','连不上看板服务'):T('Local data unavailable','无法连接本机数据源'):T('Reading your hosts…','正在读取主机数据…')}</h2>
  <p>${failed?cloud?T('Unable to refresh. It retries by itself while this page is open.','暂时无法刷新。页面开着时会自动重试。'):T('Reopen the dashboard from the local launcher, or use its local version. No demo values are substituted.','请从电脑上的专用启动入口重新打开，或使用本地版。连接失败时不展示示例读数。'):T('Retrieving the node ledger and GPU readings.','正在获取节点账单和显卡读数。')}</p>
  ${failed?button('refresh',T('Retry','重试'),T('Retry now','立即重试'),'inspect'):''}</section>`
  return
 }
 if(host>=data.hosts.length)host=-1
 shown=data.time
 // Skip the local-time aside for viewers already on New York time.
 const days=series(),hour=screen==='tune'?review():'',at=hour==='13:00'?'':hour
 let view=screen==='overview'?`${liveRentals()}<div class="duo">${earnings(days)}${fleet()}</div>
 <div class="spread sub"><h2>${T('Hosts','主机')} <small>${hosts().length}</small></h2>${button('tune',T('Pricing details','查看调价'),I('tune',15)+T('Pricing details','查看调价'),'link')}</div>
 <div class="pair">${hosts().map(hostCard).join('')}</div>`:
 screen==='earn'?ledger(days)+perCard(days):`<p class="explain">${screen==='tune'?T('Daily review at 13:00 ET'+(at?' ('+at+' your time)':'')+'. New leases only.','每天美东 13:00'+(at?'（本地时间 '+at+'）':' ')+'评估，仅调整新租约。'):T('Live readings for each GPU, the idle clock lock and the rental handoff log.','每张显卡的实时读数、空闲锁频状态和租约切换记录。')}</p>
 <div class="pair">${hosts().map(screen==='tune'?pricing:activity).join('')}</div>`
 view+=`<footer>${I('shield',15)} ${privateView?T('Read only · Refreshes every minute while open','只读连接 · 页面开启时每分钟自动更新'):T('Fictional data · No live machines connected','模拟数据 · 未连接真实主机')} · ${T('Times in your zone','时间为本地时间')} (${zone()}) ${button('help',T('About this dashboard','看板说明'),T('About this dashboard','看板说明'),'link')}</footer>`
 const filter=$('#filter'),list=$('#notices')
 let fresh=[]
 if(filter&&list&&filter.dataset.menu===menu()){
  fill($('.heading'),heading())
  fill(list,notices())
  // The same view as last time is brought up to date in place, and left alone when nothing in it changed.
  // Another view replaces it, and eases in.
  const now=[]
  for(let n=list.nextSibling;n;n=n.nextSibling)now.push(n)
  if(before.key!==drawn||view!==painted){
   const next=parts(view)
   if(before.key===drawn&&next.length===now.length)now.forEach((n,i)=>morph(n,next[i]))
   else{
    now.forEach(n=>n.remove())
    if(drawn&&before.key!==drawn)fresh=next
    list.after(...next)
   }
  }
  filter.value=host
  filter.classList.toggle('on',host>-1)
  showStatus()
 }else $('#app').innerHTML=top()+view
 drawn=before.key
 painted=view
 restore(before)
 // The ease-in starts once the page is back in place, so its 4 px offset is never measured as a shift.
 fresh.forEach(n=>n.classList?.add('swap'))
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
 el.innerHTML=`<div class="spread"><h2 id="modal-title">${title}</h2>${button('close',T('Close','关闭'),I('close'),'square')}</div>${content}`
 el.setAttribute('aria-labelledby','modal-title')
 el.showModal()
 el.querySelector('input')?.select()
}
async function refresh(){
 if(busy||!privateView)return
 busy=true
 clearTimeout(retry)
 // The first load shows the loader. Later ones only mark the status, so the page is drawn once per refresh.
 if(data)showStatus()
 else render()
 try{
  if(!cloud&&!viewer)throw Error()
  // The per-card history changes slowly and is the larger part of the answer, so it is asked for about every fifth time.
  const live=cloud&&!!data?.gpus&&Date.now()-cardsAt<270000
  const r=await fetch(cloud?'/api/fleet'+(live?'?live=1':''):'/fleet',{cache:'no-store',credentials:cloud?'same-origin':'omit',redirect:'error',
    headers:cloud?{}:{'X-Stelux-Viewer':viewer},signal:within(cloud?12000:41000)})
  if(cloud&&r.status===401){data=null;location.replace(signin());return}
  if(!r.ok)throw Error()
  const next=await r.json()
  if(next.version!==1||!Array.isArray(next.hosts)||!next.hosts.length||!N(next.time))throw Error()
  if(next.gpus)cardsAt=Date.now()
  else{
   if(!live)cardsAt=0
   if(data?.gpus)next.gpus=data.gpus
  }
  data=next
  fetched=Date.now()
  rate??=data.rate
  failed=false
  tries=0
 }catch{
  failed=true
  tries++
  // A short outage keeps the last readings on screen, clearly marked. After 150 s they are too old to show.
  if(data&&Date.now()-fetched>150000){data=null;$('#modal').close()}
 }finally{
  busy=false
  // Redrawing drops a text selection. Let the reader finish, for one refresh at most.
  const picked=getSelection()
  if(data&&!failed&&!late&&$('.title')&&picked&&!picked.isCollapsed&&$('#app').contains(picked.anchorNode)){late=true;showStatus()}
  else render()
  if(failed&&!document.hidden)retry=setTimeout(refresh,[5,15,30][Math.min(tries,3)-1]*1000)
 }
}
// The owed redraw waits a moment after the selection clears, so the click that cleared it still lands.
let owed=0
document.addEventListener('selectionchange',()=>{
 if(!late)return
 clearTimeout(owed)
 owed=setTimeout(()=>{if(late&&getSelection().isCollapsed)render()},400)
})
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
  fetch('/api/logout',{method:'POST',headers:{'X-Stelux':'1'},signal:within(15000)}).then(r=>{if(!r.ok)throw Error();location.replace(signin())})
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
  return modal(T('Electricity rate','电价'),`<form><label>USD / kWh<input id="rate" type="number" inputmode="decimal" min="0" max="10" step="0.001" value="${N(rate)?rate:''}" required></label><p>${T('Used for the power-cost estimates on this page. It is saved in this browser only, and no pricing rule changes.','用于本页的电费估算。只保存在这个浏览器里，不修改矿机调价规则。')}</p><div class="row"><button class="inspect">${T('Apply','应用')}</button>${N(data.rate)&&savedRate()!==null?button('ratereset',T('Use the default rate','恢复默认电价'),T('Use default ','恢复默认 ')+perKwh(data.rate),'link'):''}</div></form>`)
 }else if(k==='ratereset'){
  try{localStorage.removeItem('stelux-rate')}catch{}
  rate=data.rate
  $('#modal').close()
 }else if(k==='csvledger'){
  return ledgerFile(series())
 }else if(k==='csvcards'){
  return cardsFile(series())
 }else if(k.startsWith('detail')){
  const d=series()[+k.slice(6)]
  return modal(d.date+T(' · UTC day',' · UTC 日')+(d.today?T(' · today so far',' · 今天未结束'):''),d.rows.length?heads().map((h,i)=>kv(h,(i===1||i===2)&&d.pending?(d.rows.every(r=>r.pending)?'':usd(total(d.rows,fields[i]),3)+' + ')+T('Pending','待结算'):usd(total(d.rows,fields[i]),3))).join('')+kv('',usd(d.value,3),'recorded'):`<p>${T('No ledger entry on this date','当天无账单记录')}</p>`)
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
addEventListener('popstate',()=>{readAddress();history.replaceState(null,'',address());$('#modal').close();render()})
$('#modal').addEventListener('submit',e=>{
 e.preventDefault()
 const v=+$('#rate').value
 if(!(v>=0&&v<=10))return
 rate=v
 try{localStorage.setItem('stelux-rate',v)}catch{}
 $('#modal').close()
 render()
})
if(location.origin==='https://stelux.ai'&&!new URLSearchParams(location.search).has('demo')){
 location.replace('https://fleet.stelux.ai/'+(new URLSearchParams(location.search).has('lang')?'?lang='+lang():''))
}else if(privateView){
 refresh()
 setInterval(()=>{if(!document.hidden)refresh()},60000)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
 window.addEventListener('pageshow',event=>{if(event.persisted)refresh()})
 if(cloud)window.addEventListener('pagehide',()=>{data=null;$('#modal').close();$('#app').replaceChildren()})
}else render()
