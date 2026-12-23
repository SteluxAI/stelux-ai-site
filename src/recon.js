// ---- Earnings against the ledger and the money that arrived: the one set of rules (owner, 2026-12-20) ----
// Pure functions, no page and no database in them: the page and the service both run this very file, so a day never reads
// settled in one and pending in the other. Amounts are whole millionths of a dollar (micro), days are UTC dates.
//
// Lium has two ledgers of the same money. The node ledger gives each node's day with a flag (idle_settling); the account ledger
// lists the days whose rewards, or whose rent, are not settled yet (pending_idle_days, pending_rental_days). They can disagree: a
// node's flag may already be off while the account still waits for that day. A day counts as settled only when BOTH say so, and
// where the account ledger was not read at all it is "unverified", never "settled".
// The account's list of open days looks back seven days only (Lium's support, 2026-12-20; its published documents do not say so).
// So a day that is no longer on it has settled only if the list still reaches that day, or the ledger has a booked line for it. An
// older day that just dropped off the list with no such line is "unverified" too. The same answer: hours for which no validator
// report came in count as zero and are not paid later, and a day with such hours is closed seven days on, then booked, and paid
// with the next daily payout.
// Six stages, never mixed: estimated, pending, booked by Lium, payout sent, received, to be reconciled. Booked is the ledger;
// sent and received need a payout record or the owner's own word. Nothing here ever infers a payment from a ledger line.
export const PARTS=['rent','idle','extra','adj']
// Hours after a UTC day ends. The dashboard's own reminder rules, not a promise of Lium's.
export const RULES={long:48,check:72,alert:168,receipt:48}
export const LOOKBACK=7
const DAY=86400,HOUR=3600
const num=x=>typeof x==='number'&&Number.isFinite(x)
// Dollars (a number, or text as a statement writes it) as whole millionths. Text is read digit by digit, never through a float.
export function micro(v){
 if(num(v))return Math.abs(v)<1e9?Math.round(v*1e6)+0:null
 if(typeof v!=='string')return null
 const m=/^\s*([+-])?\$?\s*([+-])?(\d{1,3}(?:,\d{3})+|\d{1,9})?(?:\.(\d*))?\s*(?:USDT|USD)?\s*$/i.exec(v)
 if(!m||m[1]&&m[2]||m[3]===undefined&&!m[4])return null
 const part=(m[4]||'').padEnd(7,'0'),whole=+(m[3]||'0').replaceAll(',','')*1e6+ +part.slice(0,6)+(part[6]>='5'?1:0)
 return ((m[1]||m[2])==='-'?-whole:whole)+0
}
export const usd=m=>num(m)?m/1e6:null
export const isDay=v=>typeof v==='string'&&/^\d{4}-\d\d-\d\d$/.test(v)&&!Number.isNaN(Date.parse(v+'T00:00:00Z'))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v
export const dayOf=t=>new Date(Math.floor(t)*1000).toISOString().slice(0,10)
export const startOf=d=>Date.parse(d+'T00:00:00Z')/1000
export const shift=(d,n)=>dayOf(startOf(d)+n*DAY)
// Hours since the UTC day ended; under zero while it runs.
export const ageOf=(d,now)=>(now-startOf(d)-DAY)/HOUR
// Lium's published payout time for a day: 17:00 UTC two days later (docs.lium.io, Payouts, read 2026-12-20).
export const payTime=d=>startOf(d)+2*DAY+17*HOUR
// The UTC date by which a day with missing reports is closed and booked: seven days after it ended (the 16th -> the 24th).
export const bookBy=d=>shift(d,LOOKBACK+1)
// What the account's list says of one day. listed: whether it names the day; booked: whether the account ledger has a booked line of
// this kind for it; old: what was known before. 1 open, 0 settled, 2 dropped off the list without a booked line, null not known.
export function openState(d,{from,to,listed,booked=false,old=null}){
 if(listed)return 1
 if(booked)return 0
 if(d<from||d>to)return old
 if(d>shift(to,-LOOKBACK))return 0
 return old===1||old===2?2:old
}
export function levelOf(d,now,rules=RULES){
 const h=ageOf(d,now)
 return h<rules.long?'normal':h<rules.check?'long':h<rules.alert?'check':'alert'
}
// The account ledger's row kinds are not listed in Lium's API reference, so a row is placed by its words, and one that fits no
// word stays 'other': shown, never compared.
export function kindOf(k){
 const s=String(k||'').toLowerCase()
 return /^(conversion|network|gas|payout|withdraw(al)?|transfer)_fee/.test(s)?'fee':/payout|withdraw|transfer/.test(s)?'payout':/adjust|penal|debt|credit|refund|clawback|charge/.test(s)?'adj':/emission|idle|incentive|reward|extra|bonus/.test(s)?'reward':/rent/.test(s)?'rent':'other'
}
// The payouts of an account ledger's rows ([[day,kind,usd]]), oldest first: what left on each UTC day, one row a day, for the ledger adds a
// day's payouts up. Its row is what was sent on after the fees, which are rows of their own. converted: a conversion fee was taken.
export function sentOf(book){
 const by=new Map()
 for(const [d,kind,v] of book||[]){
  const k=kindOf(kind)
  if(k!=='payout'&&k!=='fee')continue
  const x=by.get(d)||{net:0,fee:0,converted:false}
  if(k==='payout')x.net-=v
  else{x.fee-=v;if(v<0&&/^conversion/i.test(kind))x.converted=true}
  by.set(d,x)
 }
 return [...by].filter(([,x])=>x.net>0).map(([sent,x])=>({sent,gross:x.net+Math.max(0,x.fee),fee:Math.max(0,x.fee),net:x.net,converted:x.converted})).sort((x,y)=>x.sent<y.sent?-1:1)
}
// An account as the service keeps it -> with its days ready for look-ups. null: this account's ledger was never read.
//   {at, from, to, days:[[day,rent,idle,extra,adj,settling,missing,nodes,idleState,rentState]], book:[[day,kind,usd]], adj:[[day,usd,owed]]}
// idleState, rentState: openState() of the day. Amounts are null for a day only the account's lists name.
export function account(a){
 if(!a||!num(a.at)||!Array.isArray(a.days))return null
 const book=new Map(),adj=new Map()
 for(const [d,kind,v] of a.book||[]){const b=book.get(d)||{};const k=kindOf(kind);b[k]=(b[k]||0)+v;book.set(d,b)}
 for(const [d,v,owed] of a.adj||[]){const x=adj.get(d)||{usd:0,owed:null};x.usd+=v;if(num(owed))x.owed=owed;adj.set(d,x)}
 return {...a,book,adj,row:new Map(a.days.map(([d,rent,idle,extra,ad,settling,missing,nodes,idleOpen,rentOpen])=>[d,{rent,idle,extra,adj:ad,settling,missing,nodes,idleOpen,rentOpen}]))}
}
// Whether one part of one day is settled, and on whose word. part: rent, idle or extra. v: its amount (null: Lium gives none).
// node: whether the node ledger still marks the day as settling. Lium keeps one list of open days for idle pay and rented extra
// together ("Idle pay and rented extra · Pending"), and one for rent.
//   state: 'none' (nothing earned, nothing to wait for), 'pending', 'settled', 'unverified'
//   why:   'today', 'account', 'node', 'unknown' (no amount yet); 'dropped' (off the list by age, no booked line seen), 'nobook'
//          (the account's ledger was read and says nothing of the day), 'node' (only the node ledger was read), ''
export function partState(a,d,part,v,node,now){
 if(ageOf(d,now)<0)return {state:'pending',why:'today'}
 const r=a?.row.get(d),open=part==='rent'?r?.rentOpen:r?.idleOpen,zero=v===0
 if(open===1)return part==='extra'&&zero?{state:'none',why:''}:{state:'pending',why:'account'}
 if(part!=='rent'&&node)return {state:'pending',why:'node'}
 // No amount: nothing to wait for once the account is done with the day; still to come while the day is young; else not known.
 if(!num(v))return part==='rent'&&open!==2||open===0?{state:'none',why:''}:ageOf(d,now)<LOOKBACK*24?{state:'pending',why:'unknown'}:{state:'unverified',why:open===2?'dropped':'nobook'}
 if(zero)return {state:'none',why:''}
 return open===0?{state:'settled',why:''}:{state:'unverified',why:open===2?'dropped':a?'nobook':'node'}
}
// How sure one amount is: the one rule every figure goes by, wherever it stands (the head, the bars, the tables, a sheet, a file).
// It is final only once it is booked: settled by the account's ledger or, where that ledger was never read, closed by the node's.
// Everything else is an estimate, Lium's own preliminary figure as much as one worked out on the page.
//   key:    'none', 'settled', 'pending', 'delayed' (pending past Lium's usual time: a part of what is pending, never beside it),
//           'today' (the day still runs), 'unverified'
//   source: 'lium_ledger' (booked), 'lium_node_ledger' (the node's word alone), 'lium_estimate' (Lium's figure, not settled),
//           'local_estimate' (worked out here), '' (no amount)
export const isFinal=p=>p.state==='none'||p.state==='settled'||p.state==='unverified'&&p.why==='node'
export function moneyOf(p,{today=false,level='normal'}={}){
 const final=isFinal(p),there=num(p.usd)&&p.usd!==0
 return {final,est:!final&&there,key:p.state!=='pending'?p.state:today?'today':level==='normal'?'pending':'delayed',
  source:!there?'':p.state==='settled'?'lium_ledger':p.local?'local_estimate':p.state==='pending'?'lium_estimate':'lium_node_ledger'}
}
// What ties a payment to its days: 'chosen' by the owner, or 'candidate', found by the amount alone. A candidate says which days the
// payment may be for. It settles no day, closes no finding and makes nothing received; nor does a payment that arrived.
export const linkOf=list=>!list?.length?'none':list.every(l=>l.made==='owner')?'chosen':'candidate'
// The account's ledger says a day is open that the nodes' flags call settled.
export const conflicted=(a,d,node)=>!node&&a?.row.get(d)?.idleOpen===1
// How a day reads as a whole, from its parts' states.
export function dayStatus(states,{today=false,wrong=false,level='normal'}={}){
 if(wrong)return 'discrepancy'
 const live=states.filter(s=>s!=='none')
 if(today)return 'pending'
 const pend=live.filter(s=>s==='pending').length,done=live.filter(s=>s==='settled').length
 if(pend&&(done||live.length>pend))return 'partial'
 if(pend)return level==='normal'?'pending':'delayed'
 return live.includes('unverified')?'unverified':'settled'
}
// Two readings of one amount agree within a cent or one per cent: Lium says its node splits are its own reconstruction and may
// differ slightly from the settled total.
// The moment an account's facts speak for: now, or, once its readings are over three hours old, the time of the last one. So a
// host that is silent for two days never turns into "overdue" days: what settled since is simply not known.
export const asOf=(a,now)=>a&&now-a.at>3*HOUR?a.at:now
export const near=(x,y)=>Math.abs(x-y)<=Math.max(10000,Math.round(Math.max(Math.abs(x),Math.abs(y))*.01))
// One UTC day of the whole account.
export function accountDay(a,d,now,rules=RULES){
 const r=a.row.get(d)||{rent:null,idle:null,extra:null,adj:null,settling:0,missing:0,nodes:0,idleOpen:null,rentOpen:null},node=r.settling>0
 const parts={}
 for(const k of ['rent','idle','extra'])parts[k]={usd:num(r[k])?r[k]:null,...partState(a,d,k,r.missing&&k!=='rent'&&!r[k]?null:r[k],node,now)}
 const own=a.adj.get(d)
 parts.adj={usd:(r.adj||0)+(own?.usd||0),state:(r.adj||0)+(own?.usd||0)?['pending','unverified'].includes(parts.rent.state)?parts.rent.state:'settled':'none',why:parts.rent.state==='unverified'?parts.rent.why:''}
 const level=levelOf(d,now,rules),today=ageOf(d,now)<0,done=k=>parts[k].state==='settled'
 const pending=['rent','idle','extra','adj'].reduce((s,k)=>s+(parts[k].state==='pending'?parts[k].usd||0:0),0)
 // The account ledger's own rows for the day against the nodes' sums, for what is no longer waiting. Nothing at the nodes against
 // an amount at the account is a difference too.
 const b=a.book.get(d),wrong=[]
 if(!today&&b){
  const rent=r.rent||0
  if(num(b.rent)&&num(r.rent)&&parts.rent.state!=='pending'&&!near(b.rent,rent)&&!near(b.rent,rent+(r.adj||0)))wrong.push({part:'rent',node:rent,book:b.rent})
  const nodes=(parts.idle.usd||0)+(parts.extra.usd||0),open=parts.idle.state==='pending'||parts.extra.state==='pending'
  if(num(b.reward)&&(num(r.idle)||num(r.extra))&&!open&&!near(b.reward,nodes))wrong.push({part:'idle',node:nodes,book:b.reward})
 }
 // Booked: what is settled, and where the two ledgers differ on it, the account's figure.
 const booked=PARTS.reduce((s,k)=>s+(done(k)?parts[k].usd||0:0),0)+wrong.reduce((s,w)=>s+((w.part==='rent'?done('rent'):done('idle')||done('extra'))?w.book-w.node:0),0)
 return {day:d,parts,booked,pending,level,today,lines:b?{rent:b.rent||0,reward:b.reward||0}:null,age:ageOf(d,now),node,conflict:conflicted(a,d,node)&&!today,wrong,owed:own?.owed??null,
  status:dayStatus(['rent','idle','extra','adj'].map(k=>parts[k].state),{today,wrong:!!wrong.length,level})}
}
export const accountDays=(a,now,rules=RULES)=>[...new Set([...a.row.keys(),...a.adj.keys()])].filter(isDay).sort().map(d=>accountDay(a,d,now,rules))
// ---- What needs a look ----
// Each finding is about one part of one UTC day or one payout, under a key that stays its own: when one of two open days settles,
// the other keeps its key, its age and whatever the owner said about it. sev: 'info' shows in the tables only; 'warn' and 'high'
// raise a notice. reasons say why, in codes the page puts into words; none of them calls a delay a missed payment.
// more: {delays, hosts, before}, as settlements() takes them. Which open day needs a look is its word: one that only waits or is delayed is
// 'info' under 'open:', one that is overdue is told under 'check:', another key, so what was said about the delay does not hide it.
export function findings(a,payouts,allocations,now,rules=RULES,rate=null,more={}){
 const out=[],days=a?accountDays(a,asOf(a,now),rules):[],dayOn=new Map(days.map(x=>[x.day,x])),items=a?itemsOf([a],{now,rules,delays:more?.delays,hosts:more?.hosts,before:more?.before},dayOn).filter(i=>i.account===(a.id??null)):[]
 for(const part of ['rent','idle'])for(const i of items){
  // How long it waits goes by the last reading, as the stage does.
  const x=dayOn.get(i.day),reasons=[],level=levelOf(i.day,Math.min(asOf(a,now),a.at),rules)
  if(i.part!==part||x.today||i.reasons.includes('dropped')||!i.parts.some(p=>p.held))continue
  if(i.after)reasons.push('later')
  if(level!=='normal')reasons.push(level)
  if(part==='idle'&&x.parts.rent.state==='settled'&&level!=='normal')reasons.push('rent_first')
  for(const k of ['node_settled','announced','unbooked','overdue'])if(i.reasons.includes(k))reasons.push(k)
  if(!reasons.length)continue
  const due=i.stage==='check'
  out.push({key:(due?'check:':'open:')+part+':'+i.day,type:'open',part,day:i.day,usd:i.usd,age:i.age,reasons,after:i.after,by:i.expected,said:i.by,...i.host!=null&&{host:i.host},stage:i.stage,
   sev:!due?'info':level==='alert'&&i.usd>0?'high':'warn'})
 }
 const left=new Map(items.filter(i=>i.reasons.includes('dropped')).map(i=>[i.part+i.day,i]))
 for(const x of days){
  // Off the account's seven-day list, and no booked line of the account seen for it: not settled, to be looked at.
  for(const part of ['idle','rent']){const i=left.get(part+x.day);if(i)out.push({key:'dropped:'+part+':'+x.day,type:'dropped',part,day:x.day,usd:i.usd,reasons:['dropped'],stage:i.stage,sev:'warn'})}
  for(const w of x.wrong)out.push({key:'differs:'+w.part+':'+x.day,type:'differs',part:w.part,day:x.day,usd:w.book-w.node,node:w.node,book:w.book,reasons:['totals'],sev:'warn'})
  if(x.parts.adj.usd<0)out.push({key:'adjust:'+x.day,type:'adjust',part:'adj',day:x.day,usd:x.parts.adj.usd,owed:x.owed,reasons:['negative'],sev:'info'})
 }
 const live=(payouts||[]).filter(p=>!p.gone),by=allocated(allocations),paid=new Map(),rateOf=typeof rate==='function'?rate:()=>rate
 for(const l of allocations||[])paid.set(l.payout,(paid.get(l.payout)||0)+l.usd)
 // What the payments of a part leave unpaid of it, told of the last of them: a day matched for $10.00 of which $7.50 came.
 const at=new Map(live.map(p=>[p.id,p.received||p.sent||''])),lastOf=new Map(),miss=new Map()
 for(const l of allocations||[]){const k=l.day+' '+l.part,was=lastOf.get(k);if(at.has(l.payout)&&(!was||at.get(l.payout)>=at.get(was)))lastOf.set(k,l.payout)}
 for(const [k,id] of lastOf){const [d,part]=k.split(' '),v=dayOn.get(d)?.parts[part],gap=v?.state==='settled'&&part!=='adj'?v.usd-by.get(k):0;if(gap>Math.max(20000,Math.round(v?.usd*.01||0)))miss.set(id,(miss.get(id)||0)+gap)}
 const got=live.filter(p=>p.source==='lium'&&p.status==='received').map(p=>p.sent),tells=!!a?.paidFrom&&live.some(p=>p.source==='lium')
 for(const p of live){
  // Lium's ledger, where it names payouts at all, names every one since paidFrom. A record of the owner's that it does not name may be one it does, counted twice.
  const on=p.sent||p.received
  if(p.source!=='lium'&&p.status!=='failed'&&tells&&on<dayOf(a.at)&&(p.sent?p.sent>a.paidFrom:p.received>=shift(a.paidFrom,4)))
   out.push({key:'stray:'+p.id,type:'stray',payout:p.id,day:p.received||p.sent,usd:p.net??p.gross,reasons:['not_in_ledger'],sev:'warn'})
  // A payout read from Lium's ledger waits for the owner's word without a reminder, unless one before it and one after it arrived.
  if(p.status==='sent'&&p.sent&&now-startOf(p.sent)-DAY>=rules.receipt*HOUR&&(p.source!=='lium'||got.some(d=>d<p.sent)&&got.some(d=>d>p.sent)))
   out.push({key:'unseen:'+p.id,type:'unseen',payout:p.id,day:p.sent,usd:p.net??p.gross,age:Math.floor((now-startOf(p.sent)-DAY)/HOUR),reasons:['no_receipt'],sev:'warn'})
  if(p.status==='failed')out.push({key:'failed:'+p.id,type:'failed',payout:p.id,day:p.sent||p.received,usd:p.net??p.gross,reasons:['failed'],sev:'high'})
  // What arrived against what was expected: the payment's own gross less its fee, and the days it was matched to less the fee
  // (an estimated fee gets the wider margin). Said once for a payment, by the larger of the two.
  if(p.status==='received'&&num(p.net)){
   const put=paid.get(p.id),gap=now-startOf(p.received||p.sent)-DAY>=rules.receipt*HOUR?miss.get(p.id)||0:0,fee=num(p.fee)?p.fee:num(p.gross)?p.gross-p.net:null,est=fee===null
   // A payout of Lium's own ledger has its amounts from there: its days are not asked for them.
   const own=num(p.gross)&&num(p.fee)?p.gross-p.fee:null,all=(put||0)+gap,due=!put||p.source==='lium'?null:!est?all-fee:num(rateOf(p))?Math.round(all*(1-rateOf(p))):p.net<all*.9?all:null
   // More arrived than the matched days hold: some of its days are not matched yet, which is no shortfall.
   const wide=Math.max(20000,Math.round(p.net*(est?.006:.002))),off=[own,due!==null&&(est||due>p.net)?due:null].filter(num).sort((x,y)=>Math.abs(y-p.net)-Math.abs(x-p.net))[0]
   if(num(off)&&Math.abs(off-p.net)>wide)
    out.push({key:'short:'+p.id,type:'short',payout:p.id,day:p.received||p.sent,usd:p.net-off,want:off,reasons:[est?'net_differs_est':'net_differs'],sev:'warn'})
  }
 }
 // Two records that look like one payment, and a day's money put under more than one payment.
 const pairs=live.flatMap((p,i)=>live.slice(i+1).filter(q=>same(p,q)).map(q=>({p,q,hand:hand(p,q)?p.tx?q.id:p.id:null,far:Math.abs(startOf(p.received||p.sent)-startOf(q.received||q.sent))}))).sort((x,y)=>x.far-y.far),told=new Set()
 for(const {p,q,hand} of pairs){
  if(hand&&told.has(hand))continue
  if(hand)told.add(hand)
  out.push({key:'twice:'+[p.id,q.id].sort().join('+'),type:'twice',payout:q.id,day:q.received||q.sent,usd:q.net??q.gross,reasons:['same_payment'],sev:'warn'})
 }
 for(const x of days)for(const part of PARTS){
  const put=by.get(x.day+' '+part)||0,have=x.parts[part].state==='pending'?0:(x.parts[part].usd||0)+Math.max(0,...x.wrong.filter(w=>w.part===part).map(w=>w.book-w.node))
  if(put>0&&put>have+20000)out.push({key:'over:'+part+':'+x.day,type:'over',part,day:x.day,usd:put-have,reasons:['counted_twice'],sev:'warn'})
 }
 return out
}
// One payment entered twice: the same transaction, or, where one of the two has none, the same amount on the same date. Where one
// has only the day it was sent and the other only the day it arrived, a day apart is the same; so it is where one was typed by hand
// and the other came from a file with its transaction (a hand writes the local date). A host rented all day is paid the
// same amount every day, so equal amounts on neighbouring days are two payments. A failed one is never the double of its repeat.
const hand=(p,q)=>p.source!==q.source&&!p.tx!==!q.tx
const same=(p,q)=>{
 if(p.tx&&q.tx)return p.tx===q.tx
 // One of Lium's own beside one of the owner's is told by the ledger (stray), not by the look of the two.
 if(p.source==='lium'||q.source==='lium')return false
 if(p.status==='failed'||q.status==='failed')return false
 const a=p.net??p.gross,b=q.net??q.gross
 if(!num(a)||!num(b)||Math.abs(a-b)>10000)return false
 if(!hand(p,q)&&p.sent&&q.sent)return p.sent===q.sent
 if(!hand(p,q)&&p.received&&q.received)return p.received===q.received
 const d=p.received||p.sent,f=q.received||q.sent
 return !!d&&!!f&&Math.abs(startOf(d)-startOf(f))<=DAY
}
// The payouts of Lium's ledger that records of the owner's (typed in, or from a wallet's file) are about: [{p, rows, fits}], rows by their
// index, each payout and each record used once. One record is one payout by its transaction, or by its amount (a wallet may price USDT up to
// a hundredth off a dollar) if it arrived from the day before to four days after Lium sent it (the owner's date is a local one), or to a
// week after where the amount is the same to the cent. Else up to four records together are one: Lium's ledger adds up a day's payouts.
// fits: whether the amounts are the payout's. skip: records not to be looked at. account: the one the owner named, tried first.
const holds=(p,tx)=>!!tx&&(p.tx?.toLowerCase()===tx.toLowerCase()||!!p.note?.toLowerCase().includes(tx.toLowerCase()))
export function pairUp(rows,payouts,{skip=()=>false,account=null}={}){
 const list=payouts.filter(p=>p.source==='lium'&&!p.gone&&p.status!=='failed'),all=[],out=[],used=new Set(),taken=new Set()
 const of=rows.map((r,i)=>r.status==='failed'||skip(r)?null:{i,r,usd:num(r.net)?r.net:r.gross,net:num(r.net),day:r.received||r.sent}).filter(x=>x&&x.day&&num(x.usd))
 const want=(x,p)=>x.net?p.gross-p.fee:p.gross,far=(x,p)=>(startOf(x.day)-startOf(p.sent))/DAY,put=(p,xs,fits)=>{taken.add(p.id);xs.forEach(x=>used.add(x.i));out.push({p,rows:xs.map(x=>x.i),fits})}
 for(const x of of)for(const p of list){
  const known=holds(p,x.r.tx),off=Math.abs(x.usd-want(x,p)),f=far(x,p),same=off<=10000
  if(p.tx&&x.r.tx&&!known||off>Math.max(10000,want(x,p)*.01)||!known&&(f<-1||f>(same?7:4)))continue
  all.push({x,p,by:(known?0:1e4)+(same?0:1e3)+(account&&p.account!==account?100:0)+Math.abs(f)*2+(f<0?1:0),off})
 }
 all.sort((a,b)=>a.by-b.by||a.off-b.off)
 // What is the same to the cent goes first, one record or several, then what is near it.
 for(const near of [false,true]){
  for(const {x,p,off} of all)if((near||off<=10000)&&!used.has(x.i)&&!taken.has(p.id))put(p,[x],true)
  for(const p of list)if(!taken.has(p.id)){
   const some=of.filter(x=>!used.has(x.i)&&x.net&&(holds(p,x.r.tx)||far(x,p)>=-1&&far(x,p)<=4)).slice(0,10),due=p.gross-p.fee
   let best=null
   for(let m=1;m<1<<some.length;m++){
    const xs=some.filter((_,i)=>m>>i&1);if(xs.length<2||xs.length>4)continue
    const off=Math.abs(xs.reduce((t,x)=>t+x.usd,0)-due);if(off<=(near?Math.max(10000,due*.003):10000)&&(!best||off<best.off))best={xs,off}
   }
   if(best)put(p,best.xs,true)
  }
 }
 // A transaction the payout already has, with another amount (the day's payout has grown since): it is on record.
 for(const x of of)if(!used.has(x.i)){const p=list.find(p=>holds(p,x.r.tx));if(p){used.add(x.i);out.push({p,rows:[x.i],fits:false})}}
 return out
}
// The open days of one kind told as one thing: "2 idle reward settlements, $1.20, Mar 3 to 4, although Mar 5 has settled".
export function openGroups(list){
 return ['idle','rent'].flatMap(part=>{
  const set=list.filter(f=>f.type==='open'&&f.part===part&&f.sev!=='info').sort((a,b)=>a.day<b.day?-1:1)
  return set.length?[{part,days:[...new Set(set.map(f=>f.day))],usd:set.reduce((s,f)=>s+f.usd,0),after:set.map(f=>f.after).filter(Boolean).sort().at(-1)??null,age:set[0].age,by:part==='idle'?[set[0],set.at(-1)].map(f=>f.by??bookBy(f.day)):null,
   sev:set.some(f=>f.sev==='high')?'high':'warn',set}]:[]
 })
}
export function allocated(allocations){
 const by=new Map()
 for(const l of allocations||[])by.set(l.day+' '+l.part,(by.get(l.day+' '+l.part)||0)+l.usd)
 return by
}
// ---- Payouts and the days they pay for ----
// The fee of a payout, by what is known, best first: the fee on its record; the average of the last ten fees on record for its method; the
// rate the owner set or, for a method Lium publishes one for, Lium's own (est: not from this payout's record).
export const FEES={usdt_eth:.05,alpha:0,bank:null,other:null}
export function feeRate(payouts,method,set=null){
 const known=(payouts||[]).filter(p=>!p.gone&&p.status!=='failed'&&p.method===method&&num(p.fee)&&num(p.gross)&&p.gross>0).sort((x,y)=>(y.received||y.sent||'')<(x.received||x.sent||'')?-1:1).slice(0,10)
 if(known.length)return {rate:Math.round(known.reduce((s,p)=>s+p.fee,0)/known.reduce((s,p)=>s+p.gross,0)*1e4)/1e4,from:'records',n:known.length}
 if(num(set))return {rate:set,from:'set',n:0}
 return num(FEES[method])?{rate:FEES[method],from:'published',n:0}:{rate:null,from:'unknown',n:0}
}
export const rates=(payouts,set)=>p=>feeRate(payouts,p.method,set?.[p.method]).rate
// What a payment was before its fee: on record, else worked out from the net and a fee rate (null when neither is known).
export function grossOf(p,rate){
 if(num(p.gross))return {usd:p.gross,est:false}
 if(num(p.net)&&num(p.fee))return {usd:p.net+p.fee,est:false}
 return num(p.net)&&num(rate)&&rate<1?{usd:Math.round(p.net/(1-rate)),est:true}:{usd:null,est:true}
}
// The days of a payout read from Lium's ledger, to the millionth of a dollar: such a payout is the sum of the ledger's own rows for a run
// of rent days and for any reward days (a late reward comes with a later day's rent). By chance a sum fits now and then, so it is matched by itself only if its rent ends with the last
// one due; where several fit (the same rent every day), only if that is the day two days before, as Lium pays. Any other is offered to
// the owner.
function exact(p,days,by){
 if(p.source!=='lium'||!num(p.gross)||!p.sent)return null
 const free=(kind,keys)=>days.filter(x=>x.day<p.sent&&x.lines?.[kind]>0&&!keys.some(k=>by.get(x.day+' '+k)||x.parts[k].state==='pending')).slice(-10).map(x=>({x,keys,usd:x.lines[kind]}))
 const rents=free('rent',['rent','adj']),rewards=free('reward',['idle','extra']),runs=[[]],hits=[]
 for(let i=0;i<rents.length;i++)for(let j=i;j<rents.length;j++)runs.push(rents.slice(i,j+1))
 const sets=Array.from({length:1<<rewards.length},(_,m)=>rewards.filter((_,i)=>m>>i&1)),add=l=>l.reduce((s,x)=>s+x.usd,0),sums=sets.map(add)
 for(const run of runs){const left=p.gross-add(run);sums.forEach((s,m)=>{const n=run.length+sets[m].length;if(n&&Math.abs(left-s)<=2+Math.ceil(n/2))hits.push({run,all:[...run,...sets[m]]})})}
 if(!hits.length)return null
 const when=shift(p.sent,-2),last=rents.filter(r=>r.x.day<=when).at(-1),fits=h=>h.run.at(-1)===last&&(hits.length===1||last?.x.day===when),due=hits.filter(fits)
 // Put on the days as the nodes' amounts have them, and what the account's own row holds beyond them on the part that differs.
 return (due.length?due:hits).map(h=>{
  const parts=h.all.flatMap(({x,keys})=>{const adj=x.parts.adj.usd||0,rent=x.parts.rent.usd||0;if(keys[0]==='rent'&&adj&&Math.abs(rent-x.lines.rent)<=Math.abs(rent+adj-x.lines.rent))keys=['rent'];const w=x.wrong.find(w=>w.part===keys[0]);return keys.map(k=>({day:x.day,part:k,usd:(x.parts[k].usd||0)+(w&&k===keys[0]?w.book-w.node:0)})).filter(q=>q.usd)}).sort((x,y)=>x.day<y.day?-1:x.day>y.day?1:PARTS.indexOf(x.part)-PARTS.indexOf(y.part)),at=parts.map(q=>q.day),usd=parts.reduce((s,q)=>s+q.usd,0)
  return {name:'exact',from:at[0],to:at.at(-1),usd,off:usd-p.gross,parts,due:fits(h)}
 }).filter(c=>c.parts.length)
}
// Which booked, not yet matched amounts add up to a payment: a run of up to 14 consecutive days, of everything booked on them, of
// their rent alone, or of their rewards alone. A payout may cover several days, and one day may be paid in two payouts (rent first,
// idle pay later). Any amount fits some run of sixty days by chance, so a payment is matched by itself only when there is one
// candidate and it ends on the day a payment of that date is for (two days before, or three for rewards). Else the owner decides.
export function suggest(p,days,allocations,rate,limit=6){
 const g=grossOf(p,rate)
 if(!num(g.usd)||g.usd<=0)return {gross:g,list:[],only:null}
 const by=allocated((allocations||[]).filter(l=>l.payout!==p.id)),hits=exact(p,days,by)
 if(hits)return {gross:g,list:hits.slice(0,limit),only:hits.length===1&&hits[0].due?hits[0]:null}
 const tol=Math.max(20000,Math.round(g.usd*(g.est?.004:.001))),when=p.sent||p.received
 const left=(x,k)=>{const v=x.parts[k],usd=v.state==='settled'?(v.usd||0)-(by.get(x.day+' '+k)||0):0;return k==='adj'?usd:Math.max(0,usd)}
 const pool=days.filter(x=>!x.today&&(!when||x.day<when)).slice(-60),found=new Map()
 for(const [name,keys] of [['all',PARTS],['rent',['rent','adj']],['rewards',['idle','extra']]])for(let i=pool.length-1;i>=0;i--){
  let sum=0
  const parts=[]
  for(let j=i;j>=0&&i-j<14;j--){
   if(j<i&&shift(pool[j].day,1)!==pool[j+1].day)break
   const mine=keys.map(k=>({day:pool[j].day,part:k,usd:left(pool[j],k)})).filter(q=>q.usd)
   if(!mine.length&&j===i)break
   sum+=mine.reduce((s,q)=>s+q.usd,0)
   parts.push(...mine)
   if(mine.length&&Math.abs(sum-g.usd)<=tol){
    const key=parts.map(q=>q.day+q.part).sort().join()
    if(!found.has(key))found.set(key,{name,from:pool[j].day,to:pool[i].day,usd:sum,off:sum-g.usd,parts:parts.slice().sort((x,y)=>x.day<y.day?-1:x.day>y.day?1:PARTS.indexOf(x.part)-PARTS.indexOf(y.part))})
   }
  }
 }
 // Lium pays a day's rent two days later: among candidates, the one that ends there is listed first. It does not decide.
 const due=when?shift(when,-2):null,list=[...found.values()].sort((x,y)=>(y.to===due)-(x.to===due)||Math.abs(x.off)-Math.abs(y.off))
 return {gross:g,list:list.slice(0,limit),only:p.source!=='lium'&&list.length===1&&due&&(list[0].to===due||list[0].to===shift(due,-1))?list[0]:null}
}
// What one payment covers of the parts the owner chose for it: all of them, or, when they come to more than the payment was, the
// oldest first up to its amount. The rest stays open for the next payment, so a day's rent paid in two transfers is two matches.
export function cover(p,parts,rate){
 // With no fee rate known, half is the most a fee could be: a payment never covers more than twice what arrived.
 let g=grossOf(p,rate)
 if(!num(g.usd)&&num(p.net))g={usd:p.net*2,est:true}
 const total=parts.reduce((s,x)=>s+x.usd,0)
 if(!num(g.usd)||total<=g.usd+Math.max(20000,Math.round(g.usd*(g.est?.006:.001))))return parts
 const less=parts.filter(x=>x.usd<0)
 let rest=g.usd-less.reduce((s,x)=>s+x.usd,0)
 return [...less,...parts.filter(x=>x.usd>0).sort((x,y)=>x.day<y.day?-1:x.day>y.day?1:PARTS.indexOf(x.part)-PARTS.indexOf(y.part)).map(x=>{const usd=Math.min(x.usd,rest);rest-=usd;return {...x,usd}}).filter(x=>x.usd>0)]
}
// ---- The stages, added up ----
// days: accountDay()s to count (each account's own; an account seen by several hosts is one account and is counted once).
// Payments are counted by their own dates in [from, to]. matched and open follow the days: what is settled on them and under no
// payment yet. apart: records Lium's ledger does not name: they count as received, not as sent. evidence: whether any payout is on record at all; without one, sent and received are unknown, not zero.
export function stages(days,payouts,allocations,{from=null,to=null,rate=null,apart=null}={}){
 const t={rent:0,idle:0,extra:0,adj:0,booked:0,unverified:0,pending:0,pend:{rent:0,idle:0,extra:0},sent:0,received:0,paid:0,waiting:0,waits:0,fees:0,feesEst:0,matched:0,open:0,n:0,settledDays:0,evidence:false,sentEst:false}
 const by=allocated(allocations),rateOf=typeof rate==='function'?rate:()=>rate
 for(const x of days){
  t.n++
  if(x.status==='settled')t.settledDays++
  t.booked+=x.booked
  t.pending+=x.pending
  for(const k of PARTS){
   const v=x.parts[k]
   t[k]+=v.usd||0
   if(v.state==='unverified')t.unverified+=v.usd||0
   if(v.state==='pending'&&k!=='adj')t.pend[k]+=v.usd||0
   t.matched+=by.get(x.day+' '+k)||0
   if(v.state==='settled')t.open+=(v.usd||0)-(by.get(x.day+' '+k)||0)
  }
  t.open+=x.booked-PARTS.reduce((s,k)=>s+(x.parts[k].state==='settled'?x.parts[k].usd||0:0),0)
 }
 for(const p of payouts||[]){
  if(p.gone||p.status==='failed')continue
  t.evidence=true
  const when=p.sent||p.received,seen=p.received||p.sent
  const g=grossOf(p,rateOf(p))
  if(!apart?.has(p.id)&&(!from||when>=from)&&(!to||when<=to)){
   if(num(g.usd)){t.sent+=g.usd;t.sentEst||=g.est}else if(num(p.net)){t.sent+=p.net;t.sentEst=true}
   if(num(p.fee))t.fees+=p.fee
   else if(num(p.gross)&&num(p.net))t.fees+=p.gross-p.net
   else if(num(g.usd)&&num(p.net))t.feesEst+=g.usd-p.net
   t.paid+=p.source==='lium'?p.gross-p.fee:p.net??(num(g.usd)?g.usd:0)
   if(p.status==='sent'&&p.source==='lium'){t.waits++;t.waiting+=p.net??0}
  }
  if(p.status==='received'&&num(p.net)&&(!from||seen>=from)&&(!to||seen<=to))t.received+=p.net
 }
 return t
}
// ---- A payment statement as a file ----
// Reads the CSV an exchange or a wallet gives, or Lium's own statement: comma, semicolon or tab, quoted cells, any order of
// columns. A row needs a date and an amount above zero; the rest is optional. Nothing is guessed about a row that lacks them: it
// is reported back with its line number. Rows that say they are something else (a trade, a withdrawal, a buy) are left out.
const HEAD={date:/^(utc )?(date|time|timestamp|day|payment date|created|created at|date\(utc\)|utc_day|日期|时间)$/,net:/^(net|net amount|amount|quantity transacted|quantity|received|credit|value|amount_usd|amount usd|usd|net_usd|到账|金额|净额)$/,
 gross:/^(gross|gross amount|gross_usd|total before fee|毛额)$/,fee:/^(fee|fees|network fee|conversion fee|fee_usd|fees and\/or spread|手续费)$/,tx:/^(tx|txid|tx hash|tx_hash|transaction id|transaction hash|hash|id|交易号|交易哈希)$/,
 kind:/^(type|transaction type|kind|category|row_type|类型)$/,status:/^(status|state|状态)$/,asset:/^(asset|currency|coin|币种)$/}
function cells(text){
 const first=text.split(/\r?\n/).find(l=>l.trim())||'',sep=[',',';','\t'].map(s=>[s,first.split(s).length]).sort((a,b)=>b[1]-a[1])[0][0]
 const rows=[[]]
 let cell='',quoted=false
 for(let i=0;i<text.length;i++){
  const c=text[i]
  if(quoted){if(c==='"'){if(text[i+1]==='"'){cell+='"';i++}else quoted=false}else cell+=c}
  else if(c==='"'&&!cell)quoted=true
  else if(c===sep){rows.at(-1).push(cell.trim());cell=''}
  else if(c==='\n'){rows.at(-1).push(cell.trim());cell='';rows.push([])}
  else if(c!=='\r')cell+=c
 }
 rows.at(-1).push(cell.trim())
 return rows.map((r,i)=>({line:i+1,r})).filter(x=>x.r.some(Boolean))
}
export function csvDay(v){
 const s=String(v||'').trim()
 let m=/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T ]\S.*)?$/.exec(s)
 if(m){
  const plain=`${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`
  if(!isDay(plain))return null
  // A moment with a zone belongs to its UTC day. One without is taken as written.
  const z=/[T ](\d\d?:\d\d(?::\d\d)?)(?:\.\d+)?\s*(Z|UTC|GMT|([+-]\d\d):?(\d\d))$/i.exec(s)
  const at=z?Date.parse(plain+'T'+z[1].padStart(z[1].split(':').length*3-1,'0')+(z[3]?z[3]+':'+z[4]:'Z')):NaN
  return Number.isNaN(at)?plain:dayOf(at/1000)
 }
 // 12/18/2026: month first, the exchanges' American form. 18/12/2026 can only be day first. One that fits both ways is refused.
 m=/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\D.*)?$/.exec(s)
 if(m){
  const [a,b]=[+m[1],+m[2]]
  if(a<=12&&b<=12&&a!==b)return 'ambiguous'
  const [mo,d]=a>12?[b,a]:[a,b],v2=`${m[3]}-${String(mo).padStart(2,'0')}-${String(d).padStart(2,'0')}`
  return isDay(v2)?v2:null
 }
 return null
}
export function readCsv(text,{limit=500,monthFirst=null}={}){
 const all=cells(String(text||'').replace(/^\ufeff/,'')),out={rows:[],skipped:[],columns:null,ambiguous:false}
 // Some exchanges put notes above the heading: the heading is the first line that names a date and an amount.
 let at=-1,cols=null
 for(const [i,x] of all.slice(0,30).entries()){
  const c={}
  x.r.forEach((h,k)=>{const n=h.toLowerCase().replace(/\s+/g,' ').trim();for(const [name,re] of Object.entries(HEAD))if(!(name in c)&&re.test(n))c[name]=k})
  if('date' in c&&('net' in c||'gross' in c)){at=i;cols=c;break}
 }
 if(!cols)return out
 out.columns=Object.keys(cols)
 for(const {line,r} of all.slice(at+1)){
  if(out.rows.length>=limit){out.skipped.push({line,why:'limit'});break}
  const get=k=>k in cols?r[cols[k]]??'':''
  const kind=get('kind'),status=get('status').toLowerCase()
  if(kind&&!/receiv|deposit|payout|credit|transfer in|incoming|reward|到账|充值|收款/i.test(kind)){out.skipped.push({line,why:'kind'});continue}
  if(/fail|cancel|reject/.test(status)){out.skipped.push({line,why:'status'});continue}
  let day=csvDay(get('date'))
  if(day==='ambiguous'){
   out.ambiguous=true
   const m=/^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(get('date').trim())
   day=monthFirst===null?null:`${m[3]}-${(monthFirst?m[1]:m[2]).padStart(2,'0')}-${(monthFirst?m[2]:m[1]).padStart(2,'0')}`
   if(!day){out.skipped.push({line,why:'date_order'});continue}
  }
  if(!day){out.skipped.push({line,why:'date'});continue}
  const net=micro(get('net')),gross=micro(get('gross')),fee=micro(get('fee')),value=net??(gross!==null&&fee!==null?gross-Math.abs(fee):null)
  if(value===null&&gross===null||(value??gross)<=0){out.skipped.push({line,why:'amount'});continue}
  const tx=get('tx').replace(/\s/g,'')
  out.rows.push({line,date:day,net:value,gross,fee:fee===null||'fee' in cols&&get('fee')===''?null:Math.abs(fee),tx:/^[\w:-]{6,100}$/.test(tx)?tx:null})
 }
 return out
}
// ---- A message to Lium's support, in English ----
// Built from the ledger's own figures and nothing else: what is open, on which days, and what settled after them. It asks; it
// never says a payment is missing. It is only ever copied by the person: nothing here sends it.
const EN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
export const enDay=d=>EN[+d.slice(5,7)-1]+' '+ +d.slice(8,10)
const and=list=>list.length<2?list.join(''):list.slice(0,-1).join(', ')+' and '+list.at(-1)
export const enMoney=m=>(m<0?'-':'')+'$'+(Math.abs(m)/1e6).toFixed(2)
export function ticket(list,payouts=[]){
 const open=openGroups(list),out=[]
 for(const g of open){
  const what=g.part==='idle'?'idle rewards':'rental earnings',one=g.days.length===1
  out.push(`I noticed that my ${what} for ${and(g.days.map(enDay))} are still pending${g.after?`, while ${enDay(g.after)} has already settled`:`, ${Math.floor(g.age/24)} days after ${one?'that UTC day':'the first of these UTC days'} ended`}.`,
   [...g.set.map(f=>enDay(f.day)+': '+(num(f.usd)?enMoney(f.usd):'no figure yet')),...(one?[]:['Total pending: '+enMoney(g.usd)+' before fees.'])].join('\n'),
   'Could you please check whether these '+(g.part==='idle'?'rewards':'earnings')+' are still being processed or require further action?')
 }
 for(const f of list.filter(f=>f.type==='dropped'))
  out.push(`My ${f.part==='rent'?'rental earnings':'idle rewards'} for ${enDay(f.day)} (UTC, ${num(f.usd)?enMoney(f.usd):'no figure yet'}) are no longer listed as pending, but I do not see a booked entry for them.\nCould you please confirm whether that day has been booked?`)
 for(const f of list.filter(f=>f.type==='differs'))
  out.push(`For ${enDay(f.day)} (UTC), the account ledger shows ${enMoney(f.book)} of ${f.part==='rent'?'rental earnings':'idle rewards'}, while my nodes add up to ${enMoney(f.node)}.\nCould you please tell me which figure is correct?`)
 for(const f of list.filter(f=>f.type==='unseen'||f.type==='failed')){
  const p=payouts.find(x=>x.id===f.payout)
  out.push(`A payout of ${enMoney(f.usd)} dated ${enDay(f.day)}${p?.tx?` (transaction ${p.tx})`:''} ${f.type==='failed'?'is marked as failed on my side':'has not arrived on my side yet'}.\nCould you please confirm its status?`)
 }
 return out.length?['Hi Lium team,',...out,'Thank you!'].join('\n\n'):''
}
// ---- Hours Lium does not pay ----
// Known hours without validator reports, as Lium has told them: [{from, to, ...}] in Unix seconds. The seconds of a UTC day in them.
export const gapIn=(d,gaps)=>(gaps||[]).reduce((s,g)=>s+Math.max(0,Math.min(g.to,startOf(d)+DAY)-Math.max(g.from,startOf(d))),0)
// What a day's idle pay came to beside what its idle hours usually earn: rate in micro-dollars per idle hour, from settled days
// without such hours. An estimate for reading, never a sum anyone owes. null where there is nothing to go by.
export function shortfall(idleUsd,idleHours,rate){
 if(!num(idleUsd)||!num(idleHours)||!num(rate)||idleHours<=0||rate<=0)return null
 const usual=Math.round(idleHours*rate),less=usual-idleUsd
 return less>=100000&&less>=usual*.1?{usual,less}:null
}
// ---- Idle pay per idle hour against the same machine's own settled days (owner, 2026-12-22) ----
// A day's idle pay is judged by its rate: Lium's own figure over the idle hours it could pay, beside the same machine's settled
// days. What this says is an observation ("lower than its own earlier days"), never that Lium owes anything, and the difference
// from the usual rate is an estimate for reading that enters no total.
// A day that is not settled in every source is not judged. What Lium shows of it is a part of the amount, and nobody knows of which
// hours: held against the whole idle time it would read far too low. So it has no rate, no level and no notice, and it is nothing
// another day is measured by.
// see: idle hours a rate needs at all. raise: idle hours a notice needs (a 1.7-hour day once was a false alarm: a few verification
// cycles decide so short a day). days: settled days a usual rate needs. base: the newest settled days it is the median of.
// watch, warn, major: how far under the usual rate; high: how far over. far: the days looked back. rest: hours after a day ended
// before its preliminary figure is looked at.
// A notice (the owner is told unasked) needs all of this: a settled day with `raise` idle hours or more, on record in full; warn or
// more under a usual rate that is the median of `days` settled days or more; the next day settled too, and the two together still
// low; and no word that the day was booked wrongly. With less than that the analysis shows what there is as too little to judge
// (low: true), and nothing is raised, whatever the percentage. The same holds for a day settled with no idle reward at all.
export const IDLE={see:2,raise:6,days:3,base:7,watch:.15,warn:.3,major:.5,high:.5,far:30,rest:1}
// Days to leave out (owner, 2026-12-22): the rules below take one more argument, `out`, a Set or a list of UTC days whose booked
// amounts say nothing of the machine: the days Lium's own books are known to be wrong on (where a line has marks: marksOut()). Such a
// day is still judged, and its amount is what Lium booked; it is no part of what any other day is judged by: not of the usual rate,
// not "the day before", not the day after that decides with a low day. The answer then says `left`: how many days with a rate were
// left out. No low rate is told of such a day: its record says what is wrong with it. Without the argument (or with one that is neither a Set nor a list) nothing is left out and there is no `left`.
const outSet=v=>v instanceof Set?v:Array.isArray(v)?new Set(v.filter(isDay)):null
export const median=xs=>{const v=xs.filter(num).sort((a,b)=>a-b),n=v.length;return n?n%2?v[(n-1)/2]:(v[n/2-1]+v[n/2])/2:null}
// A day here: {day, pay, secs, blind, settled, today, over, mining, odd, tier, guess}. pay: Lium's own figure of the idle reward in
// micro-dollars (null: it has none yet; an amount worked out by this dashboard is never given here). secs: the idle seconds
// (null: not known, which is not the same as none). blind: those of them for which Lium is known to have got no validator
// reports: it pays nothing for them, so they are no part of the rate. settled: true only where every source says so (the node and the
// account's ledger); anything else is not settled. A final zero comes as pay 0 with settled true. over: seconds since the day ended. mining: the machine ran
// the owner's own pool that day, so its idle time was not Lium's to pay. odd: a day Lium itself declared wrong account-wide.
// tier: the rental tier that day, as a word: days of another tier are never compared. guess: the idle time was not on record in full.
const idleSecs=d=>num(d.secs)&&d.secs>=0?Math.max(0,d.secs-(num(d.blind)&&d.blind>0?d.blind:0)):null
// Micro-dollars per idle hour, from the raw amount and the raw seconds. null: no figure, or too little idle time to say. Arithmetic
// only: it does not ask whether the day is settled, so for a day that is not, nobody should ask it.
export function idleRate(d,rule=IDLE){
 const secs=d?idleSecs(d):null
 return d&&!d.mining&&num(d.pay)&&d.pay>=0&&secs!==null&&secs>=rule.see*HOUR?d.pay*HOUR/secs:null
}
const sameTier=(a,b)=>(a.tier??null)===(b.tier??null)
// A day the usual rate may be worked out from: settled and over, nothing known to be wrong with it.
const idleFit=(d,rule)=>d.settled===true&&!d.today&&!d.mining&&!d.odd&&!(d.blind>0)&&idleRate(d,rule)!==null
// The usual rate for days[k], from the days before it: {rate, how, n, m7, m14, m30, last, prev, moved}.
//  how 'median': the median of the newest `base` fitting days of the last `far`, `days` of them or more.
//      'last':   fewer than that: the newest fitting day alone (low confidence).
//      null:     nothing to go by. A day that still settles is never gone by.
//  m7 is that median whatever n is; m14 and m30 are the medians of the fitting days of the last 14 and 30 days.
//  prev: the newest earlier settled day with a rate: what "against the day before" is measured by.
//  moved: there are earlier days in another tier, so the usual rate started over.
//  left:  with `out` only: the days of the last `far` that had a rate to compare with and were left out.
export function idleBase(days,k,rule=IDLE,out=null){
 const d=days[k],skip=outSet(out),from=n=>shift(d.day,-n),old=days.filter(x=>x.day<d.day&&x.day>=from(rule.far)).sort((a,b)=>a.day<b.day?-1:1)
 const rated=x=>sameTier(x,d)&&x.settled===true&&!x.today&&!x.odd&&idleRate(x,rule)!==null,kept=skip?old.filter(x=>!skip.has(x.day)):old
 const fit=kept.filter(x=>sameTier(x,d)&&idleFit(x,rule)),rates=list=>list.map(x=>idleRate(x,rule)),newest=fit.slice(-rule.base)
 const face=x=>x?{day:x.day,rate:idleRate(x,rule),secs:idleSecs(x),pay:x.pay,settled:true}:null
 const prev=face(kept.filter(rated).at(-1)),last=face(fit.at(-1))
 const m7=median(rates(newest)),m14=median(rates(fit.filter(x=>x.day>=from(14)))),m30=median(rates(fit))
 const how=newest.length>=rule.days&&m7>0?'median':last&&last.rate>0?'last':null
 return {rate:how==='median'?m7:how==='last'?last.rate:null,how,n:newest.length,m7,m14,m30,last,prev,moved:old.some(x=>!sameTier(x,d)),
  ...(skip&&{left:old.filter(x=>skip.has(x.day)&&rated(x)).length})}
}
const EPS=1e-9
const idleLevel=(c,rule)=>c<=-rule.major+EPS?'major':c<=-rule.warn+EPS?'warning':c<=-rule.watch+EPS?'watch':c>=rule.high-EPS?'high':'normal'
const under=l=>l==='watch'||l==='warning'||l==='major'
// What days[k] comes to. {day, pay, secs, hours, rate, settled, base, change, vs, level, kind, state, expected, less, low, notice, why}:
//  kind   'open' (the day is not over, or only just), 'mining', 'unpaid' (Lium has no figure yet; settled tells whether one can still
//         come), 'settling' (not settled in every source: pay is the part Lium shows now, which may be a provisional zero),
//         'unknown' (the idle time is not known), 'short' (too little idle time), 'new' (nothing to compare with), 'zero' (settled
//         with no idle reward), 'low', 'high', 'ok'
//  level  'normal', 'watch', 'warning', 'major', 'high'; null where nothing can be said
//  state  'none' (nothing to say), 'normal', 'monitoring' (a little under, or under with too little to go by: watched),
//         'awaiting' (settled and low, but the day after it still settles), 'confirmed' (settled, a usual rate from enough days, idle
//         time enough and on record in full, and low with the day after added as well)
//  change the rate against the usual rate, a fraction (-0.8: 80% under). vs: against the day before, where both have a rate.
//  expected, less: what the idle hours come to at the usual rate, and that less the pay. An estimate for reading only.
//  low    confidence is low: a usual rate from one day, idle time not on record in full, a short day
//  notice the day is worth telling the owner unasked: confirmed, 30% under or more, and not known to be booked wrongly
//  why    [{k, sure}], what is known about it: 'settling', 'reports' (hours without validator reports, already left out of the
//         rate), 'tier' (the tier changed, so there is little to compare with), 'shifted' (the day after carries the rest),
//         'level' (the day before was as low and is settled: the rate itself may have changed), 'unknown'. sure: a fact on
//         record; else no more than a possible reason.
// Lium pays idle time by verification cycle, so idle that ends near the end of a UTC day is partly paid on the next day: a
// settled day is called low only with the next day added (the rate of the two together), and waits while that day still settles.
// leave: the days left out (`out`, above). left: the usual rate's own count, 0 where the day has none. A low day whose next day is left out
// cannot be told with it: it is watched ('monitoring'), never confirmed. The same where that day has no figure or no full idle time of its own.
export function idleJudge(days,k,rule=IDLE,leave=null){
 const skip=outSet(leave),d=days[k],secs=idleSecs(d),hours=secs===null?null:secs/HOUR,settled=d.settled===true&&!d.today,rate=settled?idleRate(d,rule):null,wrong=x=>!!x.odd||!!skip?.has(x.day)
 const out={day:d.day,pay:num(d.pay)&&d.pay>=0?d.pay:null,secs,hours,rate,settled,base:null,change:null,vs:null,level:null,kind:'ok',state:'none',expected:null,less:null,low:false,notice:false,why:[],...(skip&&{left:0})}
 if(d.today||num(d.over)&&d.over<(settled?0:rule.rest*HOUR))return {...out,kind:'open'}
 if(d.mining)return {...out,kind:'mining',why:[{k:'mining',sure:true}]}
 if(out.pay===null)return {...out,kind:'unpaid',why:settled?[]:[{k:'settling',sure:true}]}
 if(!settled)return {...out,kind:'settling',why:[{k:'settling',sure:true},...(d.blind>0?[{k:'reports',sure:true}]:[])]}
 if(secs===null)return {...out,kind:'unknown'}
 if(rate===null)return {...out,kind:'short',why:d.blind>0?[{k:'reports',sure:true}]:[]}
 const base=idleBase(days,k,rule,skip),why=[]
 out.base=base
 if(skip)out.left=base.left
 if(base.prev&&base.prev.rate>0)out.vs=(rate-base.prev.rate)/base.prev.rate
 if(d.blind>0)why.push({k:'reports',sure:true})
 if(base.moved&&base.how!=='median')why.push({k:'tier',sure:true})
 const zero=d.pay===0
 if(!base.how)return zero?{...out,kind:'zero',state:'monitoring',low:true,why:[...why,{k:'unknown',sure:false}]}:{...out,kind:'new',why}
 const change=(rate-base.rate)/base.rate,low=base.how!=='median'||!!d.guess||hours<rule.raise
 let level=idleLevel(change,rule),state=level==='normal'?'normal':level!=='watch'&&(level==='high'?base.how==='median':!low)?'confirmed':'monitoring'
 if(under(level)){
  // The day after decides with it: while that one is open nothing is final; once it has settled the two are judged together.
  const next=days.find(x=>x.day===shift(d.day,1)),ns=next&&!next.mining?idleSecs(next):null
  if(!next||next.today||next.settled!==true){if(state==='confirmed')state='awaiting'}
  else if(wrong(next)||next.guess||!(num(next.pay)&&next.pay>=0)||ns===null){if(state==='confirmed')state='monitoring'}
  else if(!under(idleLevel(((d.pay+next.pay)*HOUR/(secs+ns)-base.rate)/base.rate,rule))){level='normal';state='normal';why.push({k:'shifted',sure:true})}
 }
 if(under(level)){
  const p=base.how==='median'&&base.prev?idleLevel((base.prev.rate-base.rate)/base.rate,rule):null
  if(p==='warning'||p==='major')why.push({k:'level',sure:false})
  if(!why.some(w=>w.k==='reports'||w.k==='tier'||w.k==='level'))why.push({k:'unknown',sure:false})
 }
 const told=under(level)||level==='high',expected=told?Math.round(base.rate*hours):null
 return {...out,change,level,kind:under(level)?zero?'zero':'low':level==='high'?'high':'ok',state,expected,less:expected===null?null:expected-d.pay,low,
  notice:state==='confirmed'&&(level==='major'||level==='warning')&&!wrong(d),why}
}
// Every day of one machine judged, oldest first. Days that are no dates are left out. out: see above; those days are judged as well.
export const idleDays=(days,rule=IDLE,out=null)=>{const list=days.filter(d=>isDay(d?.day)).sort((a,b)=>a.day<b.day?-1:1),skip=outSet(out);return list.map((_,k)=>idleJudge(list,k,rule,skip))}
// The same day as it read with another figure of Lium's: the first one it showed for the day, which the service keeps. That day
// was not settled then, so it is not judged either: what it is good for is the amount (idleLife(): moved).
export function idleThen(days,day,pay,rule=IDLE,out=null){
 const list=days.filter(d=>isDay(d?.day)).sort((a,b)=>a.day<b.day?-1:1),k=list.findIndex(d=>d.day===day)
 if(k<0||!num(pay))return null
 list[k]={...list[k],pay,settled:false,today:false,over:null}
 return idleJudge(list,k,rule,out)
}
// Where a day stands, from what it reads now and what it read at first (idleThen; null where no first figure was kept):
// 'monitoring', 'awaiting', 'confirmed' as now's state; 'resolved' once a day that was worth telling reads normal (told by its final
// amount, which Lium then changed: a first figure is never judged); else 'none'.
// moved: Lium's figure is another than the first one ('up' or 'down'), which is a correction of Lium's own.
// left: handed on where now was judged with days left out.
export function idleLife(now,then=null){
 const told=j=>!!j&&(j.kind==='low'||j.kind==='zero')
 const moved=then&&num(then.pay)&&num(now.pay)&&then.pay!==now.pay?now.pay>then.pay?'up':'down':null
 return {state:told(now)?now.state:told(then)&&then.notice&&now.state==='normal'?'resolved':'none',moved,...(num(now.left)&&{left:now.left})}
}
// ---- Settlement progress ----
// How far Lium is with a day's money, as one item for each account, UTC day and group: 'idle' (the idle reward with the rented extra,
// which Lium settles together) and 'rent'. Every place that speaks of a settlement takes its stage from here.
//   waiting   not settled, and nothing unusual about it
//   delayed   not settled, and a later day of the group is booked ('later'), the watch time is over ('long'), or Lium announced a delay for
//             this very day and part ('announced'); or a day told of before left the open list early, with no booked line ('unbooked')
//   check     not booked and the expected day is over ('overdue'); off the account's open list with no booked line ('dropped'); or the
//             account and the nodes have different final amounts ('differs')
//   resolved  it was delayed or to be checked before, and the account has a booked line for it now ('booked')
// A provisional zero is never to be checked: there is no amount to ask about. A day on which no machine stood idle waits for no idle
// reward ('no_idle'): without an amount above zero it stays 'waiting'.
// A stage says where a settlement stands. It never says that something will be paid, and nothing here changes an amount or a total.
//
// accounts: account()s. An account that was read decides by itself; the host rows show what is inside. They have a say in the stage in
//   two cases only: an announcement that names a single host, and a day without an amount on which nothing stood idle. In these two the
//   page and the service both hand them over, so they come to the same stage.
//   A host row of a day that account does not have makes no item.
// now: seconds. An account whose last reading is over three hours old is judged as of that reading (asOf()). A time that is over (the
//   watch time, the expected day, the hours for rent) counts only once a reading was taken after it: the day may have been booked since
//   the last one. So nothing is told between two readings and taken back when the second one stays away.
// rules: the owner's hours; `long` is the watch time, `check` is when rent is to be checked. An hour that is no number is RULES' own.
// hosts: [{account, host, day, at, idle, parts: {idle, extra, rent}}], a part as partState() has it: {usd, state, why}. usd is the node's own
//   figure (null: none). idle: the seconds that machine stood idle that day, where they are known. A part with local: true is worked out by the dashboard: it is an estimate, never Lium's figure.
//   score, estimate and received of a part are handed on as they are. None of them is ever worked out from another.
//   Rows of an account that is not in `accounts` make items by themselves: their states are then all there is.
// delays: [{day, to, part, expected, by, account, host, said}]: what Lium announced. part: 'idle', 'extra' or 'rent', and it says nothing
//   of any other part. to: the last day of a range. by: only 'lium' counts. No account: said for everyone; a host is named with its
//   account. said: when. Of several about one part the last one with a day stands.
// before: [{account, day, part}]: what was delayed or to be checked earlier. Only such a day can be resolved.
//
// An item: {key, mark, account, day, part, stage, reason, reasons, usd, noFigure, extra, parts, expected, by, host, booked, node, book, after,
//   age, at, from, hosts, hostUsd}
//   key       stage, group and day. Another stage is another key: a line closed while delayed comes back when it is to be checked.
//   mark      the account and the key, for a place that holds several accounts
//   reasons   why this stage, the deciding one first. Besides those above: 'today' (the day still runs), 'node_settled' (the node calls
//             settled what the account still lists), 'node_open' (the other way round), 'part_booked' (a line is booked, the rest is open)
//   usd       what waits, by Lium's provisional figures; on a booked item what is booked. null: no figure. A zero is a provisional zero.
//   noFigure  the parts that wait without a figure, so usd may be too small. extra: rented extra is in the item.
//   parts     [{part, usd, state, held, expected, by, overdue, delay}]. state: 'settling', 'left' (off the open list with no booked line),
//             'settled', 'unverified', 'none'. held: the item waits for this part. A rented extra of zero, or without a figure, is never held.
//   expected  the UTC day by which it should be booked. by: 'lium' (announced, delay is the announcement) or 'rule' (worked out here from
//             the seven-day look-back). Rent has neither unless Lium names a day. The item's own is the earliest of its parts'.
//             host: the one host that day was said of, null for the whole account.
//   booked    the account's booked line for the group, null where none was seen. node, book: the two amounts where they differ.
//   after     the newest later day that is booked. age: whole hours since the day ended. at: when the figures were read.
//   from      whose figures usd rests on: 'account' or 'hosts'. hostUsd is the hosts' own sum: never add it to usd.
export const STAGES=['waiting','delayed','check','resolved']
const GROUPS={idle:['idle','extra'],rent:['rent']}
const groupOf=p=>p==='rent'?'rent':p==='idle'||p==='extra'||p==='reward'?'idle':null
const figure=v=>num(v)&&v>=0?v:null
const addUp=list=>{const v=list.filter(num);return v.length?v.reduce((s,x)=>s+x,0):null}
const listOf=v=>Array.isArray(v)?v.filter(x=>x!==null&&typeof x==='object'):[]
const waits=p=>p.state==='settling'||p.state==='left'
// A state of partState() in the words of an item. Hours without reports leave a day open until it is booked, whatever the node says.
const stand=(state,why)=>state==='pending'||why==='reports'?'settling':why==='dropped'?'left':['settled','unverified'].includes(state)?state:'none'
export const settlements=(accounts,given={})=>itemsOf(accounts,given)
// made: the accountDay()s of the one account by their day, where the caller has worked them out already.
function itemsOf(accounts,{now=null,rules=RULES,delays=[],hosts=[],before=[]},made=null){
 const hours=Object.fromEntries(Object.keys(RULES).map(k=>[k,num(rules?.[k])&&rules[k]>=0?rules[k]:RULES[k]])),items=[]
 const said=listOf(delays).filter(d=>isDay(d.day)&&d.by==='lium'&&(d.host==null||d.account!=null)),saidOn=new Map()
 const on=day=>{if(!said.length)return said;if(!saidOn.has(day))saidOn.set(day,said.filter(d=>day>=d.day&&day<=(isDay(d.to)&&d.to>d.day?d.to:d.day)));return saidOn.get(day)}
 // Among several announcements those with a day stand first, and of these the one said last.
 const when=d=>num(d.said)?d.said:-Infinity,last1=list=>list.reduce((x,y)=>x===null||when(y)>when(x)?y:x,null),pick=list=>last1(list.filter(d=>isDay(d.expected)))??last1(list)
 const was=new Set(listOf(before).map(b=>JSON.stringify([b.account??null,b.day,groupOf(b.part)])))
 // The host rows by account and day. A second row of one host and day replaces the first: it is the same money.
 const rows=new Map()
 for(const r of listOf(hosts)){
  if(!isDay(r.day)||r.parts===null||typeof r.parts!=='object')continue
  const id=r.account??null,days=rows.get(id)??rows.set(id,new Map()).get(id),set=days.get(r.day)??days.set(r.day,new Map()).get(r.day)
  set.set(r.host??null,r)
 }
 const known=new Map()
 for(const a of listOf(accounts))if(a.row instanceof Map&&num(a.at)&&!known.has(a.id??null))known.set(a.id??null,a)
 for(const id of new Set([...known.keys(),...rows.keys()])){
  const a=known.get(id)??null,mine=rows.get(id)??new Map(),newest=a?a.at:Math.max(...[...mine.values()].flatMap(s=>[...s.values()].map(r=>num(r.at)?r.at:-Infinity)))
  const seen=Number.isFinite(newest)?{at:newest}:null,clock=num(now)?asOf(seen,now):seen?.at??null
  if(clock===null)continue
  // What is known goes as far as the last reading: a time that ended after it is not over yet for this account.
  const read=seen?Math.min(clock,seen.at):clock
  const days=[...(a?a.row:mine).keys()].filter(d=>isDay(d)&&startOf(d)<=clock).sort()
  const facts=days.map(day=>factsOf(a,day,mine.get(day),clock,hours,made))
  for(const g of ['idle','rent']){
   const last=facts.filter(f=>!f.today&&(f.lines[g]>0||f.parts.some(p=>groupOf(p.part)===g&&p.state==='settled'&&p.usd!==0))).at(-1)?.day??null
   for(const f of facts){
    const parts=f.parts.filter(p=>groupOf(p.part)===g),line=f.lines[g],wrong=f.wrong.find(w=>w.part===g)??null
    // An idle reward nobody earned: every machine of the account is known to have had no idle second that day.
    const still=g==='idle'&&f.hosts.length>0&&f.hosts.length>=f.nodes&&f.hosts.every(h=>h.idle===0)&&!parts.some(p=>p.usd>0)
    // What the item waits for: every part with money in it, and the idle reward without a figure. A zero alone is held for the idle
    // reward only: it may still become an amount, while no rent and no rented extra are nothing to wait for.
    for(const p of parts)p.held=waits(p)&&(p.usd>0||p.usd===null&&p.part!=='extra')
    if(g==='idle'&&!parts.some(p=>p.held)){const p=parts.find(p=>p.part==='idle'&&p.state==='settling');if(p)p.held=true}
    // Told of before, off the account's open list before its time, and the ledger has no line for it: it left the list, no more is known.
    // A ledger row of an unknown kind that fits the amount is such a line. Rows older than a month are no longer read one by one.
    const past=was.has(JSON.stringify([id,f.day,g])),paid=line>0||f.other>0&&near(f.other,addUp(parts.map(p=>p.usd))??0)
    const lost=past&&a&&!paid&&!f.today&&!parts.some(p=>p.held)&&f.day>=shift(dayOf(read),-30)?parts.filter(p=>p.state==='settled'&&p.usd>0):[]
    for(const p of lost){p.held=true;p.state='left'}
    const open=parts.filter(p=>p.held),age=f.age,hour=ageOf(f.day,read)
    if(!open.length&&!wrong&&!past)continue
    const told=on(f.day).filter(d=>d.account==null||d.account===id),over=d=>!f.today&&read>=startOf(d)+DAY
    // A booked line ends the wait for the date, unless the account itself still lists the day. No amount is no reason to ask.
    const due=(p,by=p.expected)=>!(line>0&&!f.listed[g])&&!still&&(p.usd!==0||!!p.blank)&&(by?over(by):hour>=hours.check)
    for(const p of open){
     const about=told.filter(d=>d.part===p.part),wide=pick(about.filter(d=>d.host==null)),own=x=>x.part===p.part&&waits(x)&&(x.usd>0||x.usd===null&&x.part!=='extra')
     const inside=f.hosts.filter(h=>h.parts.some(own)),names=new Set((inside.length?inside.map(h=>h.host):about.map(d=>d.host)).filter(h=>h!=null))
     // One announcement for each single host that one names, as far as that host waits for this part.
     const named=about.length?[...names].map(h=>pick(about.filter(d=>d.host===h))).filter(Boolean):[]
     for(const h of inside){const x=h.parts.find(own);expect(x,named.find(d=>d.host===h.host)??wide,f.day);x.held=true;x.overdue=due(x)}
     // Together they stand for the whole part only when they cover every host that waits for it.
     const rest=p.usd===null||(addUp(inside.map(h=>h.parts.find(own).usd))??0)+5000>=p.usd
     const all=named.length>0&&(inside.length?rest&&named.length===inside.length:named.length>=(f.nodes||Infinity))&&named.every(d=>isDay(d.expected))
     expect(p,all?named.reduce((x,y)=>y.expected>x.expected?y:x):wide,f.day)
     p.told=!!wide||named.length>0
     p.overdue=due(p)
     // Over for one host only: the part goes by that host's day, and says of whom it was said.
     const late=p.overdue?null:named.filter(d=>isDay(d.expected)&&due(p,d.expected)).reduce((x,y)=>x===null||y.expected<x.expected?y:x,null)
     if(late){expect(p,late,f.day);p.overdue=true}
    }
    const reasons=[],add=(k,yes)=>{if(yes)reasons.push(k)}
    let stage=null
    if(open.length&&f.today){stage='waiting';reasons.push('today')}
    else if(open.length&&still){stage='waiting';reasons.push('no_idle')}
    else if(open.length||wrong){
     // One that left the list early is to be checked once its time is over, like any other.
     const gone=!lost.length||open.some(p=>p.overdue)
     add('dropped',gone&&open.some(p=>p.state==='left'));add('overdue',open.some(p=>p.overdue));add('differs',!!wrong)
     stage=reasons.length?'check':'waiting'
     add('unbooked',!gone);add('announced',open.some(p=>p.told));add('later',open.length&&last>f.day);add('long',open.length&&hour>=hours.long)
     if(stage==='waiting'&&reasons.length)stage='delayed'
     add('node_settled',g==='idle'&&open.length&&f.conflict);add('node_open',g==='idle'&&open.length&&a&&!f.listed.idle&&f.node);add('part_booked',open.length&&line>0)
    }else if(past&&paid){stage='resolved';reasons.push('booked')}
    if(!stage)continue
    const inside=f.hosts.map(h=>{const own=h.parts.filter(p=>groupOf(p.part)===g),set=open.length?own.filter(waits):own;return {host:h.host,at:h.at,usd:addUp(set.map(p=>p.usd)),parts:own}}).filter(h=>h.parts.some(p=>waits(p)||p.usd>0))
    const first=open.filter(p=>p.expected).sort((x,y)=>x.expected<y.expected?-1:x.expected>y.expected?1:0)[0]??null,key=stage+':'+g+':'+f.day
    items.push({key,mark:(id??'')+' '+key,account:id,day:f.day,part:g,stage,reason:reasons[0]??null,reasons,
     usd:open.length?addUp(open.map(p=>p.usd)):wrong?wrong.node:line??addUp(parts.map(p=>p.usd)),noFigure:open.filter(p=>p.usd===null||p.blank).map(p=>p.part),
     extra:parts.some(p=>p.part==='extra'&&p.usd>0&&(p.held||!open.length)),parts:parts.map(({told,blank,...p})=>p),expected:first?.expected??null,by:first?.by??null,host:first?.by==='lium'?first.delay?.host??null:null,booked:line,node:wrong?.node??null,book:wrong?.book??null,
     after:open.length&&last>f.day?last:null,age:Math.floor(age),at:a?a.at:f.at,from:a?'account':'hosts',hosts:inside,hostUsd:addUp(inside.map(h=>h.usd))})
   }
  }
 }
 return items.sort((x,y)=>x.day<y.day?-1:x.day>y.day?1:0)
}
// The day a part should be booked by, and whose word that is.
function expect(p,delay,day){
 const named=delay&&isDay(delay.expected)?delay.expected:null
 p.delay=delay
 p.expected=named??(p.part==='rent'?null:bookBy(day))
 p.by=named?'lium':p.expected?'rule':null
}
// One UTC day of one account: its parts, the account's booked lines, and its hosts. Without the account the hosts' states are taken
// together: the day waits as long as one of them does.
function factsOf(a,day,set,clock,rules,made){
 const fresh={held:false,expected:null,by:null,overdue:false,delay:null},age=ageOf(day,clock),today=age<0
 const hosts=[...(set?.values()??[])].map(r=>({host:r.host??null,at:num(r.at)?r.at:null,idle:num(r.idle)?r.idle:null,parts:['idle','extra','rent'].filter(k=>r.parts[k]!==null&&typeof r.parts[k]==='object').map(k=>{
  const p=r.parts[k],own=figure(p.usd)
  return {part:k,usd:p.local===true?null:own,state:stand(p.state,p.why),...fresh,score:num(p.score)?p.score:null,estimate:num(p.estimate)?p.estimate:p.local===true?own:null,received:num(p.received)?p.received:null}
 })}))
 if(!a){
  const parts=['idle','extra','rent'].flatMap(k=>{
   const all=hosts.flatMap(h=>h.parts.filter(p=>p.part===k)),state=['settling','left','settled','unverified'].find(s=>all.some(p=>p.state===s))
   if(!state)return []
   const some=all.filter(p=>state==='settling'||state==='left'?waits(p):p.state===state)
   return [{part:k,usd:addUp(some.map(p=>p.usd)),state,...fresh,blank:some.some(p=>p.usd===null&&k!=='extra')}]
  }),ats=hosts.map(h=>h.at).filter(num)
  return {day,age,today,parts,hosts,lines:{idle:null,rent:null},other:null,wrong:[],listed:{idle:false,rent:false},node:false,conflict:false,nodes:hosts.length,at:ats.length?Math.min(...ats):null}
 }
 const x=made?.get(day)??accountDay(a,day,clock,rules),r=a.row.get(day),b=a.book.get(day)
 const parts=['idle','extra','rent'].map(k=>{
  const p=x.parts[k],listed=k==='rent'?r?.rentOpen:r?.idleOpen,none=k!=='rent'&&r?.missing>0
  // The sum over nodes of which one has no figure yet: a zero there is no figure, and an amount is not all of it.
  const usd=none&&!(r[k]>0)?null:figure(r?.[k])
  const state=x.parts[k].state==='pending'&&listed===2?'left':p.state==='none'&&usd===0?listed===1?'settling':listed===0?'settled':'none':stand(p.state,p.why)
  return {part:k,usd,state,...fresh,blank:k==='idle'&&none}
 })
 return {day,age,today,parts,hosts,lines:{idle:num(b?.reward)?b.reward:null,rent:num(b?.rent)?b.rent:null},other:num(b?.other)?b.other:null,wrong:x.wrong,listed:{idle:r?.idleOpen===1,rent:r?.rentOpen===1},node:x.node,conflict:x.conflict,nodes:r?.nodes??0,at:a.at}
}
