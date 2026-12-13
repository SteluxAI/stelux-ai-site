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
 shield:'M12 2l8 3v6q0 7-8 11-8-4-8-11V5zM8 12l3 3 5-6'}
const I=(id,w=17)=>`<svg width="${w}" height="${w}" viewBox="0 0 24 24" stroke-width="1.7" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[id]}"/></svg>`
const N=Number.isFinite
const num=(x,places=0,suffix='')=>N(x)?x.toFixed(places)+suffix:'—'
const usd=(x,p=2)=>N(x)?(x<0?'−':'')+'$'+Math.abs(x).toFixed(p):'—'
const pct=x=>N(x)?num(x*100,1,'%'):'—'
const sum=(rows,fn)=>rows.reduce((a,r)=>a+(N(fn(r))?fn(r):0),0)
const day=t=>new Date(t*1000).toISOString().slice(0,10)
const dateLabel=d=>d.slice(5).replace('-','/')
const stamp=(t,full=false)=>t?new Date(t*1000).toISOString().slice(full?5:11,full?19:19).replace('T',' '):'—'
const e=s=>String(s??'—').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]))
const point=(color='green')=>`<i class="dot ${color}"></i>`
const badge=(name,color='green')=>`<span class="badge ${color}">${point(color)}${name}</span>`
const button=(action,name,body,cls='')=>`<button type="button" data-act="${action}" class="${cls}" title="${name}" aria-label="${name}">${body}</button>`
const modes=()=>({pearl:T('Pearl mining','Pearl 挖矿'),rented:T('AI rental','AI 出租'),standby:T('Standby','待机'),unknown:T('Unverified','未核实')})
const tones={pearl:'green',rented:'violet',standby:'gray',unknown:'orange'}
const labels=()=>({overview:T('Overview','总览'),earn:T('Earnings','收益'),tune:T('Auto pricing','自动调价'),pulse:T('GPU activity','调频记录')})
const titles=()=>({overview:T('Fleet overview','主机总览'),earn:T('Earnings ledger','收益明细'),tune:T('Auto pricing','自动调价'),pulse:T('GPU activity','逐卡调频')})
const heads=()=>[T('Rental fees','租金'),T('Idle pay','空闲奖励'),T('Rented extra','出租奖励'),T('Adjustments','调整项')]
const fields=['rent','idle','extra','adj']
const amount=r=>sum(fields,k=>r.pending&&['idle','extra'].includes(k)?0:r[k])
const total=(rows,k)=>sum(rows,r=>r.pending&&['idle','extra'].includes(k)?0:r[k])
function demo(){
 const time=Math.floor(Date.now()/1000)
 const hosts=['RTX 4090','RTX 5080'].map((model,i)=>{
   const floor=i?.24:.31
   const ledger=Array.from({length:30},(_,k)=>({date:day(time-86400*k),
     rent:((i?2:4)+[.9,3.2,1.8,2.65,.55,1.34,.24,2.1][(k+i)%8])*(k===0?.6:1),
     adj:0,idle:k===0?null:.52+.15*((k+i)%4),extra:k===0?null:.13,pending:k===0}))
   const cards=Array.from({length:i?1:2},(_,index)=>{
     const ai=!i&&!index
     return {index,label:['NVIDIA','MSI'][index],temp:ai?67:i?54:56,mem:ai?10501:810,core:ai?2520:i?2240:1785,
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
 return {time,hosts,rate:.12,version:1}
}
let data=privateView?null:demo(), busy=false,failed=false,screen='overview',host=-1,period=7,style='area',rate=data?.rate
const hosts=()=>data.hosts.filter((_,i)=>host===-1||i===host)
const cost=watts=>N(watts)?usd(watts/1000*rate,3):'—'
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
 <h1>${titles()[screen]}</h1></div><div class="row controls">
 ${button('help',status,point(privateView&&!failed?'green':'orange')+status+(privateView?' · '+stamp(data.time)+' UTC':''),'state')}
 <select aria-label="${T('Filter hosts','筛选主机')}" id="filter"><option value="-1">${T('All hosts','全部主机')}</option>${data.hosts.map((h,i)=>`<option value="${i}" ${i===host?'selected':''}>${e(h.model)}</option>`).join('')}</select>
 ${privateView?button('refresh',T('Refresh data','刷新数据'),I('refresh'),'square '+(busy?'spin':'')):''}</div></div>
 ${!privateView?'':failed||Date.now()/1000-data.time>125?`<p class="notice">${T('Refresh failed. Live figures are hidden.','刷新失败，已隐藏实时读数。')}</p>`:''}
 ${hosts().some(h=>h.issues.length)?`<p class="notice">${T('Some readings are unavailable or need review. Totals may be partial.','部分读数不可用或需核查，合计可能不完整。')} ${hosts().filter(h=>h.issues.length).map(h=>e(h.model)+' · '+e(h.issues.map(v=>v==='stale'?T('No update for 150s','超过 150 秒未更新'):v==='waiting'?T('Waiting for first upload','等待首次上报'):v==='sync'?T('Lium is syncing rentals','Lium 正在同步订单'):v).join(', '))).join(' / ')}</p>`:''}`
}
function series(){
 return Array.from({length:period},(_,i)=>{
  const date=day(data.time-(period-1-i)*86400)
  const rows=hosts().flatMap(h=>h.ledger||[]).filter(r=>r.date===date)
  return {date,rows,value:rows.length?sum(rows,amount):null,pending:rows.some(r=>r.pending)}
 })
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
 const parts=[]
 days.forEach((d,i)=>{if(!N(d.value))return;if(i===0||!N(days[i-1].value))parts.push([]);parts.at(-1).push([x(i)*7,y(d.value)*1.8])})
 const paths=parts.map(pts=>{
  let path='M'+pts[0].join(' ')
  for(let i=1;i<pts.length;i++){
   const [a,b]=pts[i-1],[c,d]=pts[i],m=(a+c)/2
   path+=` C ${m} ${b} ${m} ${d} ${c} ${d}`
  }
  return `<path d="${path} L ${pts.at(-1)[0]} ${y(0)*1.8} H ${pts[0][0]} Z" fill="url(#fade)"/><path d="${path}" fill="none" stroke="var(--mint)" stroke-width="2.5" vector-effect="non-scaling-stroke"/>`
 }).join('')
 let grid=''
 for(let v=low;v<=high;v+=step)grid+=`<div class="gridline" style="top:${y(v)}%"><span>${usd(v,v%1?1:0)}</span></div>`
 return `<div class="plot">${grid}
 <svg viewBox="0 0 700 180" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#53edc0" stop-opacity=".29"/><stop offset="1" stop-color="#53edc0" stop-opacity=".01"/></linearGradient></defs>${style==='area'?paths:''}</svg>
 ${days.map((d,i)=>{
  let h=N(d.value)?y(d.value):y(0)
  let title=dateLabel(d.date)+' · '+(N(d.value)?usd(d.value):T('No entry','无账单'))
  return `<button data-act="detail${i}" aria-label="${title}" class="tick ${d.pending?'pending':''}" style="left:${x(i)}%;width:${Math.min(8,92/days.length)}%">
  ${N(d.value)?(style==='area'?`<i style="top:${h}%"></i>`:`<b style="top:${Math.min(h,y(0))}%;height:${Math.max(.8,Math.abs(h-y(0)))}%"></b>`):''}
  ${i===days.length-1||((i%Math.ceil(period/7))===0&&days.length-1-i>=Math.ceil(period/7))?`<small>${dateLabel(d.date)}</small>`:''}
  <span style="top:${Math.max(4,h-8)}%" class="tip ${i===0?'left':i===days.length-1?'right':''}">${title}</span></button>`
 }).join('')}</div>`
}
function earnings(days){
 const rows=days.flatMap(d=>d.rows)
 return `<section class="panel income">
 <div class="spread"><h2>${T('Recorded earnings','已记录收益')} <small>USD</small></h2><div class="row">${periods()}<div class="toggle graph">${['area','bar'].map((k,i)=>button(k,i?T('Bar chart','柱状图'):T('Line chart','折线图'),I(i?'bars':'line',16),style===k?'on':'')).join('')}</div></div></div>
 <div class="value">${usd(rows.length?sum(rows,amount):null)}</div>
 <div class="legend">${fields.slice(0,3).map((k,i)=>`<span>${heads()[i]} <b>${usd(rows.some(r=>N(r[k])&&(k==='rent'||!r.pending))?total(rows,k):null,3)}</b></span>`).join('')}</div>
 ${plot(days)}
 <div class="footnote">${point('orange')} ${days.some(d=>d.pending)?T('Pending rewards excluded','不含待结算奖励'):T('Node ledger','节点账单')} · UTC ${T('days','自然日')} ${screen==='overview'?button('earn',T('Details','明细'),T('View ledger','查看明细')+I('next',15),'link'):''}</div>
 </section>`
}
function fleet(){
 const a=hosts(),cards=a.flatMap(h=>h.cards)
 const watts=cards.length&&a.every(h=>h.cards.length)&&cards.every(g=>N(g.watts))?sum(cards,c=>c.watts):null
 let start=0,arcs=''
 const list=['rented','pearl','standby','unknown'].map(k=>{
   const ct=cards.filter(g=>g.mode===k).length
   if(k==='unknown'&&!ct)return ''
   if(ct){
    let len=ct/cards.length*100
    arcs+=`<circle cx="80" cy="80" r="66" stroke="var(--${tones[k]})" pathLength="100" stroke-dasharray="${len===100?100:len-1.5} 100" stroke-dashoffset="${-start}" />`
    start+=len
   }
   return `<div class="spread">${point(tones[k])} ${modes()[k]} <b>${ct}</b></div>`
 }).join('')
 return `<section class="panel fleet"><div class="spread"><h2>${T('GPU status','显卡状态')}</h2>${button('pulse',T('GPU activity','调频记录'),I('arrow',19),'square')}</div>
 <div class="distribution"><div class="ring">
 <svg viewBox="0 0 160 160" aria-hidden="true"><circle cx="80" cy="80" r="66" stroke="#28323a"/>${arcs}</svg>
 <strong>${cards.length}</strong><small>${T('GPUs','张显卡')}</small></div><div class="modes">${list}</div></div>
 <div class="power"><div><span>${I('bolt',15)} ${T('GPU power','显卡总功耗')}</span><strong>${num(watts,0,' W')}</strong></div>
 <div><span>${T('Est. power cost','显卡电费估算')}</span><strong>${cost(watts)}<small> / h</small></strong></div></div>
 <div class="footnote">${T('GPU readings only','仅计算显卡')} ${button('rate',T('Change electricity rate','更改电价'),usd(rate,rate*100%1?3:2)+'/kWh '+I('edit',13),'link')}</div></section>`
}
function chip(){
 const fans=[25,51].map(cx=>`<g transform="translate(${cx} 20)"><circle r="12" fill="#0c1116" stroke="#556168"/>${Array.from({length:9},(_,i)=>`<path transform="rotate(${i*40})" d="M-1-3 Q-5-8 1-11 L5-9 Q-1-7 2-3Z" fill="#87949d"/>`).join('')}<circle r="2.7" fill="#48565e"/></g>`).join('')
 return `<svg class="gpu" viewBox="0 0 74 42" aria-hidden="true"><path fill="#b9cad4" d="M2 3h6v36H5V6H2z"/><path fill="#d3a559" d="M18 33h36v4H18z"/><path fill="#3b4851" stroke="#70818b" d="M9 6h54l6 6v16l-6 6H9z"/><path d="M19 3h39" stroke="currentColor" stroke-width="2"/>${fans}</svg>`
}
const paid=h=>h.paid==='paid'?badge(T('Idle pay eligible','奖励合格')):badge(h.paid?e(h.paid):T('Pay unverified','奖励待核实'),'orange')
function hostTitle(h){
 return `<div class="host-title row">${chip()}<div><h2>${e(h.model)}</h2><span>${h.cards.length} GPU${h.cards.length===1?'':'s'} · Lium Spot${privateView?' · '+stamp(h.at)+' UTC':''}</span></div>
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
  return `<div class="lease"><div><b>${e(h.model)} · ${e(c.label)}</b><small>${p?stamp(p.start,true)+' UTC':'—'}</small></div>
  <div>${badge(p?.running?T('Running','运行中'):T('Allocated','已分配'),p?.running?'violet':'orange')}<small>${duration}</small></div>
  <div>${usd(p?.rate)} / h<small>${T('Est. ','估算 ')}${N(elapsed)&&N(p.rate)?usd(elapsed*p.rate/3600,3):'—'}</small></div></div>`
 }).join('')
 return `<section class="panel leases"><div class="spread"><h2>${T('Current rentals','当前出租')}</h2><strong class="violet">${count}</strong></div>
 ${rows||`<p>${incomplete?T('Waiting for rental details','等待租约数据'):T('No GPUs allocated','目前没有在租显卡')}</p>`}
 ${rows?`<small>${T('At sample time · Estimated from elapsed hours and the lease rate. Estimates are separate from the ledger.','时间为 UTC。按采样时已运行时长和租约单价估算，实际以平台账单为准，未重复计入收益。')}</small>`:''}</section>`
}
function hostCard(h){
 const idx=data.hosts.indexOf(h)
 return `<section class="panel host">${hostTitle(h)}
 <div class="device header"><span>GPU</span><span>${T('Workload','任务')}</span><span>${T('Memory','显存频率')}</span><span>${T('Temp','温度')}</span><span>${T('Power','功耗')}</span></div>
 ${h.cards.map(cardLine).join('')||`<p>${T('No telemetry','暂时没有显卡数据')}</p>`}
 <div class="host-foot"><div><span>${T('Asking price','当前挂牌')}</span><b>${usd(h.price)} <small>/ GPU·h</small></b></div>
 <div><span>${T('Idle pay','空闲奖励')}</span><b class="${h.paid==='paid'?'green':'orange'}">${h.paid==='paid'?T('Eligible','合格'):e(h.paid)}</b></div>
 ${button('focus'+idx,T('Inspect host','查看此主机'),T('Inspect','详情')+I('next',16),'inspect')}</div></section>`
}
function table(columns,rows){
 return `<div class="scroll"><table><thead><tr>${columns.map(c=>`<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
}
function ledger(days){
 const rows=days.flatMap(d=>d.rows)
 const cols=['UTC',T('Host','主机'),...heads(),T('Recorded','计入合计')]
 const lines=[...days].reverse().flatMap(d=>hosts().flatMap(h=>(h.ledger||[]).filter(r=>r.date===d.date).map(r=>[
   d.date,e(h.model),usd(r.rent,3),...(r.pending?[badge(T('Pending','待结算'),'orange'),'—']:[usd(r.idle,3),usd(r.extra,3)]),usd(r.adj,3),usd(amount(r),3)])))
 return `<section class="panel full"><div class="spread"><h2>${T('Daily earnings','每日收益')}</h2>${periods()}</div>
 <div class="value">${rows.length?usd(sum(rows,amount)):'—'}</div>
 <p>${T('UTC billing days. Totals include node adjustments and exclude pending rewards. This is not a payout balance.','按 UTC 账单日统计，合计含节点调整项，不含待结算奖励。实际到账以平台付款记录为准。')}</p>
 ${rows.length?table(cols,lines):T('No entries','暂无记录')}</section>`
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
const kv=(a,b)=>`<div class="kv"><span>${a}</span><b>${b}</b></div>`
function pricing(h){
 const w=h.window||{},r=h.reference||{},d=h.last
 const values=h.market.filter(m=>N(m.price)),max=Math.max(...values.map(m=>m.price),h.ceiling||0,.01)
 const bars=values.map(m=>`<span style="height:${m.price/max*96}%" title="${stamp(m.at,true)} UTC · ${usd(m.price,3)}"></span>`).join('')
 return `<section class="panel full">${hostTitle(h)}
 <div class="spread"><div class="value">${usd(h.price)}<small> / GPU·h</small></div>
 ${h.auto&&h.sampling?badge(T('Automation on','自动调价已启用')):badge(T('Check timer','检查定时任务'),'orange')}</div>
 ${kv(T('New lease range','新租约区间'),usd(h.floor)+' – '+usd(h.ceiling))}
 <div class="reason"><strong>${decision(d)} · ${usd(d?.price)}</strong> ${reason(d)}<br><small>${stamp(d?.at,true)} UTC ${h.replay===true?T(' · Replay matched',' · 重算一致'):h.replay===false?T(' · Check replay',' · 重算结果有差异'):''}</small></div>
 <div class="spread"><h3>${T('Market samples','市场采样')}</h3><small>${values.length} ${T('readings','条有效报价')}</small></div>
 <div class="bars">${bars||'—'}</div>
 ${kv(T('Prior day median','昨日中位数'),num(r.yesterday_samples)+'/6 · '+usd(r.yesterday_median,3))}
 ${kv(T('Morning median','今日调价前中位数'),num(r.morning_samples)+'/4 · '+usd(r.morning_median,3))}
 ${kv(T('Available median at review','调价时可租中位数'),usd(h.available,3)+' · '+num(h.peers)+' '+T('peers','台'))}
 <h3>${T('7 days at this price','近 7 天 · 当前价')}</h3>
 ${kv(T('Rental share lower bound','出租率下限'),w.coverage?pct(w.occupancy_lower_bound):'—')}
 ${kv(T('Observation coverage','有效采样覆盖'),pct(w.coverage))}
 ${kv(T('Median rebooking wait','再出租等待中位数'),num(w.median,1,' min'))}
 ${kv(T('Completed waits','再出租次数'),num(w.completed_waits))}
 <details><summary>${T('Decision history','调价历史')}</summary>${h.history.map(v=>`<p>${stamp(v.at,true)} UTC · ${decision(v)} ${usd(v.price)}<br>${reason(v)}</p>`).join('')}</details></section>`
}
function activity(h){
 const ev={lock:T('Clock limit set','已设锁'),reset:T('Clocks released','已解除双锁'),pearl_die:T('Pearl container exited','Pearl 容器结束'),probe:T('Platform check','平台检查'),reset_error:T('Reset error','复位异常')}
 return `<section class="panel full">${hostTitle(h)}<div class="spread"><h3>${T('Idle clock control','空闲调频')}</h3>${paid(h)}</div>
 ${h.cards.map(c=>`<article><div class="spread"><b>GPU ${num(c.index)} · ${e(c.label)}</b> ${badge(modes()[c.mode],tones[c.mode])}</div>
 ${c.lease?kv(T('Order created','平台创建'),stamp(c.lease.start,true)+' UTC')+kv(T('Release after order','接单后解除锁定'),num(c.lease.release,3,' s'))+kv(T('Pod after order','接单后容器启动'),num(c.lease.container,3,' s'))+(c.lease.relocked?'<p class="orange">'+T('A re-lock occurred during handoff.','交接时记录到重新设锁。')+'</p>':''):''}
 ${kv(T('Guard service','调频服务'),c.guard===null?'—':c.guard?T('Active','运行中'):T('Check service','需检查'))}
 ${kv(T('Memory lock marker','显存锁定标记'),c.locked===null?'—':c.locked?T('Present','有锁'):T('Absent','无锁'))}
 ${kv(T('Memory / core','显存 / 核心'),unit(c.mem,'MHz')+' / '+unit(c.core,'MHz'))}
 ${kv(T('Draw / limit','功耗 / 上限'),unit(c.watts,'W')+' / '+unit(c.cap,'W'))}
 ${kv(T('Temperature / fan','温度 / 风扇'),num(c.temp,0,'°C')+' / '+num(c.fan,0,'%'))}
 ${kv(T('GPU load','GPU 负载'),num(c.load,0,'%'))}
 ${kv(T('VRAM used','显存用量'),num(c.used,0,' MiB')+' / '+num(c.vram,0,' MiB'))}</article>`).join('')}
 <h3>${T('Rental handoff','租约切换')}</h3>
 <p>${h.observer==='archived'?T('Capture archived. Open the local report to review the timings.','已归档，请打开本地切换报告核对耗时。'):h.observer!=='running'?T('Recorder unavailable','记录器不可用'):h.order?T('Recording a rental from ','正在记录租约，开始于 ')+stamp(h.order,true)+' UTC':T('Waiting for the next confirmed rental','等待下一笔已确认的真实租约')}</p>
 ${table(['UTC','GPU',T('Observed event','观测记录')],h.events.map(x=>[stamp(x.at,true),e(x.label),x.event==='lock'&&x.check?({read:T('810 MHz confirmed','已读回 810 MHz'),short:T('Released before readback','读回前已解锁'),unknown:T('Lock not verified','设锁未核实')})[x.check]:ev[x.event]||'—']))}</section>`
}
function render(){
 const active=document.activeElement?.dataset.act
 bar()
 if(!data){
  $('#app').innerHTML=`<section class="panel loader">${I(failed?'help':'refresh',26)}<h2>${failed?T('Local data unavailable','无法连接本机数据源'):T('Reading your hosts…','正在读取主机数据…')}</h2>
  <p>${failed?cloud?T('Unable to refresh. Retry when you have a connection.','暂时无法刷新，请检查网络并重试。'):T('Reopen the dashboard from the local launcher, or use its local version. No demo values are substituted.','请从电脑上的专用启动入口重新打开，或使用本地版。连接失败时不展示示例读数。'):T('Retrieving the node ledger and GPU readings.','正在获取节点账单和显卡读数。')}</p>
  ${failed?button('refresh',T('Retry','重试'),T('Retry','重试'),'inspect'):''}</section>`
  return
 }
 const days=series()
 let view=screen==='overview'?`${liveRentals()}<div class="duo">${earnings(days)}${fleet()}</div>
 <div class="spread sub"><h2>${T('Hosts','主机')} <small>${hosts().length}</small></h2>${button('tune',T('Pricing details','查看调价'),I('tune',15)+T('Pricing details','查看调价'),'link')}</div>
 <div class="pair">${hosts().map(hostCard).join('')}</div>`:
 screen==='earn'?liveRentals()+ledger(days):`<p class="explain">${screen==='tune'?T('Daily review at 13:00 ET. New leases only. Unsampled time stays in the denominator of the rental lower bound.','每天美东 13:00 评估，仅调整新租约。出租率下限按完整 7 天计算，采样不全时会偏低。'):T('Events include platform checks. A clock reset alone does not confirm a rental.','这里也包括平台自检。单独的解除锁定记录不能证明发生了出租。')}</p>
 <div class="pair">${hosts().map(screen==='tune'?pricing:activity).join('')}</div>`
 $('#app').innerHTML=top()+view+`<footer>${I('shield',15)} ${privateView?T('Read only · Refreshes every minute while open','只读连接 · 页面开启时每分钟自动更新'):T('Fictional data · No live machines connected','模拟数据 · 未连接真实主机')} ${button('help',T('About','说明'),T('How it works','使用说明'),'link')}</footer>`
 if(active)document.querySelector('[data-act="'+active+'"]')?.focus({preventScroll:true})
}
function modal(title,content){
 const el=$('#modal')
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
 const k=event.target.closest('[data-act]')?.dataset.act
 if(!k)return
 if(k==='close')return $('#modal').close()
 if(k==='refresh')return refresh()
 if(k==='logout'&&cloud){
  data=null
  document.body.textContent=T('Signing out…','正在退出…')
  fetch('/api/logout',{method:'POST',headers:{'X-Stelux':'1'}}).then(r=>{if(!r.ok)throw Error();location.replace(signin())})
   .catch(()=>{document.body.textContent=T('Sign out failed. Reload and try again.','退出失败，请刷新后重试。')})
  return
 }
 if(k==='language'){
  zh=!zh
  history.replaceState(null,'',location.pathname+'?lang='+(zh?'zh-CN':'en')+(local?'&local=1':''))
 }else if(k==='help'){
  return modal(T('About this dashboard','看板说明'),`<p>${cloud?T('Each host sends a read-only snapshot every minute. Missing or stale readings are hidden. The controller runs on the host.','各台主机每分钟发送一次只读快照。缺失或过期的数据会隐藏。调价和调频始终在矿机运行。'):privateView?T('Your local viewer reads only the selected metrics over SSH. Closing the viewer ends updates. Pricing and the Pearl controller keep running on the hosts.','本机通过 SSH 只读采集指定指标。关闭连接窗口停止刷新，矿机上的自动调价和 Pearl 调频继续运行。'):T('Explore a fictional fleet. Sign in for your private fleet. This page never asks for a Lium key or an SSH password.','公开页面仅展示虚拟主机。登录后查看私人主机。网页无需输入 Lium 密钥或 SSH 密码。')}</p>
  <p>${T('Select a chart point for the daily breakdown. The ledger excludes rewards still settling. Power cost uses current GPU readings and your rate, excluding the rest of the host.','选择图表中的日期可查看当天明细。合计不含待结算奖励。电费按当前显卡读数和设定电价估算，未计入主机其他部分。')}</p>
  <a class="link" href="${href()}">${T('Pearl tuning guide','查看 Pearl 调频教程')} ${I('arrow')}</a>`)
 }else if(!data)return
 else if(k==='rate'){
  return modal(T('Electricity rate','电价'),`<form><label>USD / kWh<input id="rate" type="number" min="0" max="10" step="0.001" value="${rate}" required></label><p>${T('Used for estimates in this tab only. No pricing rules change.','仅影响当前页面估算，不修改矿机调价规则。')}</p><button class="inspect">${T('Apply','应用')}</button></form>`)
 }else if(k.startsWith('detail')){
  const d=series()[+k.slice(6)]
  return modal(d.date+' · UTC',d.rows.length?heads().map((h,i)=>kv(h,(i===1||i===2)&&d.pending?T('Pending','待结算'):usd(total(d.rows,fields[i]),4))).join('')+kv(T('Recorded','已计入'),usd(d.value,4)):`<p>${T('No ledger entry on this date','当天无账单记录')}</p>`)
 }else if(k in labels()){screen=k;window.scrollTo(0,0)}
 else if(k.startsWith('days'))period=+k.slice(4)
 else if(k.startsWith('focus')){host=+k.slice(5);screen='pulse';window.scrollTo(0,0)}
 else if(['area','bar'].includes(k))style=k
 render()
})
document.addEventListener('change',e=>{if(e.target.id==='filter'){host=+e.target.value;render()}})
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
