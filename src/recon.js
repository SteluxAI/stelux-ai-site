// ---- Earnings against the ledger and the money that arrived: the one set of rules (owner, 2026-12-20) ----
// Pure functions, no page and no database in them: the page and the service both run this very file, so a day never reads
// settled in one and pending in the other. Amounts are whole millionths of a dollar (micro), days are UTC dates.
//
// Lium has two ledgers of the same money. The node ledger gives each node's day with a flag (idle_settling); the account ledger
// lists the days whose rewards, or whose rent, are not settled yet (pending_idle_days, pending_rental_days). They can disagree: a
// node's flag may already be off while the account still waits for that day. A day counts as settled only when BOTH say so, and
// where the account ledger was not read at all it is "unverified", never "settled".
// Three clocks that are never mixed (owner, 2026-12-23): LOOKBACK is how far the account's list of open days reaches back at Lium's
// API, and openState() alone uses it; RULES are the dashboard's own hours for a reminder; UNUSED is Lium's rule for a reward record
// the chain never used. None of them says when a day is booked: only Lium can name such a day, and only a booked line is a booking.
// Nothing closes by age or by absence. A day that was open and is no longer on the list, with no booked line in the ledger, is
// "unverified", after two days as after ninety. Hours without validator reports are missing readings: what Lium pays for them its
// ledger says, and until then their amount is unknown, which is neither zero nor lost.
// Six stages, never mixed: estimated, pending, booked by Lium, payout sent, received, to be reconciled. Booked is the ledger;
// sent and received need a payout record or the owner's own word. Nothing here ever infers a payment from a ledger line.
export const PARTS=['rent','idle','extra','adj']
// Hours after a UTC day ends. The dashboard's own reminder rules, not a promise of Lium's.
export const RULES={long:48,check:72,alert:168,receipt:48}
// Days the account's list of open days reaches back at the API (Lium's support, 2026-12-20; its published documents do not say so).
// For openState() and for nothing else: no date, no reminder and no claim about an amount comes from it.
export const LOOKBACK=7
// What Lium's support said of a reward record the chain never used: it counts as zero after two days, before that after seven.
// Support's word, not on Lium's published pages; it is about one record, sets no deadline for a day and says nothing of a payout.
export const UNUSED={version:2,days:2,was:{version:1,days:7},scope:'reward-record',source:'support',told:'2026-12-23',published:false}
// ---- Which basis idle work was booked on (owner, 2026-12-24) ----
// Lium's support said on 23 December 2026: idle work from 24 December, 00:00 UTC, on is booked as the chain pays it, on accounts that were
// opened with e-mail or Google. Before that Lium had a basis of its own. told: the hour of that word is not on record.
// Which basis a record has goes by when its work was done, in UTC, and by nothing else: not by the day it was booked, sent, received or
// shown. Nothing here is a factor. What two days paid is no measure for a third one, and no amount of one basis is turned into the other.
export const IDLE_BASIS={version:1,from:'2026-12-24T00:00:00Z',before:'legacy',after:'chain',scope:{part:'idle',account:'email'},source:'support',told:null,received:'2026-12-23'}
const workOf=q=>num(q.from)&&num(q.to)?q.from<q.to?[q.from,q.to]:null:q.from==null&&q.to==null&&isDay(q.day)?[startOf(q.day),startOf(q.day)+DAY]:null
const sideOf=(work,policy)=>{const at=Date.parse(policy?.from)/1000;return !work||!num(at)?'unknown':work[1]<=at?policy.before:work[0]>=at?policy.after:'mixed'}
// q: {day} (a UTC billing day is the day of the work) or {from, to} in seconds (half-open), with part and account, the kind of the account:
// 'email' (e-mail or Google) or 'hotkey', as its owner set it, never guessed. Returns 'legacy', 'chain', 'mixed' (work on both sides),
// 'other' (another kind of income, or a hotkey account: this change is not about it) or 'unknown' (no work time, or no kind set).
export function idleBasis(q,policy=IDLE_BASIS){
 const x=q&&typeof q==='object'?q:{}
 if(x.part==null)return 'unknown'
 if(x.part!==policy.scope.part||x.account==='hotkey')return 'other'
 return x.account===policy.scope.account?sideOf(workOf(x),policy):'unknown'
}
// A record as its parts: [{from, to, usd, basis}]. One over the change is taken apart only by the parts its source gave with it (parts:
// [{from, to, usd}]), and only where they lie side by side over the whole of it, none of them over the change itself, and come to its
// amount. Else it is one entry, 'mixed'.
export function basisParts(q,policy=IDLE_BASIS){
 const x=q&&typeof q==='object'?q:{},work=workOf(x),all=[{from:work?.[0]??null,to:work?.[1]??null,usd:num(x.usd)?x.usd:null,basis:idleBasis(x,policy)}]
 if(all[0].basis!=='mixed'||!Array.isArray(x.parts)||x.parts.length<2)return all
 const list=x.parts.map(p=>({from:p?.from,to:p?.to,usd:num(p?.usd)?p.usd:null})).sort((a,b)=>a.from-b.from)
 const sound=list.every((p,i)=>num(p.from)&&num(p.to)&&p.from<p.to&&p.from===(i?list[i-1].to:work[0]))&&list.at(-1).to===work[1]&&(!num(x.usd)||list.every(p=>p.usd!==null)&&list.reduce((s,p)=>s+p.usd,0)===x.usd)
 const out=sound?list.map(p=>({...p,basis:idleBasis({part:x.part,account:x.account,from:p.from,to:p.to},policy)})):[]
 return out.length&&out.every(p=>p.basis!=='mixed')?out:all
}
// What two days must have in common to be compared, for a day as the rules below take it ({day, basis?}): its basis where it is known. Where
// nobody set the kind of the account it is the side of the change the day is on: whatever the kind, the days of one side are alike.
export const basisKey=(d,policy=IDLE_BASIS)=>['legacy','chain','mixed','other'].includes(d?.basis)?d.basis:sideOf(isDay(d?.day)?[startOf(d.day),startOf(d.day)+DAY]:null,policy)
// What support expected of the first day of the new basis: seen from the 25th on, complete by the 26th. A dated note on that one day while it
// is not settled. It is no booking day of the rules (settlements(): expected), changes no state, says nothing of another day, and only the
// ledger's answer ends it. sure: the account is known to be of the kind it was said of.
export const BASIS_NOTE={day:'2026-12-24',part:'idle',account:'email',shows:'2026-12-25',full:'2026-12-26',source:'support',received:'2026-12-23'}
export function basisNote(q,note=BASIS_NOTE){
 const x=q&&typeof q==='object'?q:{}
 return x.day!==note.day||x.part!==note.part||x.settled===true||x.account==='hotkey'?null:{...note,sure:x.account===note.account}
}
const DAY=86400,HOUR=3600
const num=x=>typeof x==='number'&&Number.isFinite(x)
// Dollars (a number, or text as a statement writes it) as whole millionths. Text is read digit by digit, never through a float.
export function micro(v){
 if(num(v))return Math.abs(v)<1e9?Math.round(v*1e6)+0:null
 // No statement writes an amount in more than forty characters, and the pattern below takes far too long on a long one.
 if(typeof v!=='string'||v.length>40)return null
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
// What the account's list says of one day. listed: whether it names the day (null: the list could not be read); booked: whether the
// account ledger has a booked line of this kind for it; zero: Lium's own figure of the day is a full zero, so there is nothing to book;
// old: what was known before. 1 open, 0 settled, 2 off the list without a booked line, null not known.
// A day that was open stays unsettled until its line is there, however old it is. A day never seen open and not on the list is not known
// either: that nobody named it is no word that it was booked (until 2026-12-23 it read settled within the list's reach).
export function openState(d,{from,to,listed,booked=false,zero=false,old=null}){
 if(listed)return 1
 if(booked)return 0
 if(d>to)return old
 const reached=d>=from&&d>shift(to,-LOOKBACK)
 if(listed===null)return old===1&&!reached?2:old
 if(reached&&zero)return 0
 return old===1||old===2?2:old
}
// What the two-day rule makes of one reward record of Lium's: {state, why, usd, policy, days, edge}. rec: {unused, from, basis, final,
// usd, policy}, each as Lium says it. No amount is worked out: usd is null except for the zero Lium itself calls final.
//   'final_zero'  Lium's own reading says the figure is final and zero, at any age
//   'expired'     Lium says the chain never used the record (unused: true), the start of its clock is known (from, in seconds, with
//                 basis 'verified'), and the days of the rule are over. Counts as zero by Lium's rule, waiting for Lium's figure.
//   'open'        the same, and the days are not over: at the edge itself they are
//   'used'        Lium says the chain used it: the rule is not about it
//   'await'       anything else. why: 'unknown' (Lium does not say whether it was used), 'clock' (nobody can say since when),
//                 'policy' (judged by a version of the rule that is not known here)
// policy on a record: the version it was judged by. It keeps that one: a later version never judges it again by itself.
// No reading of today says "never used", so every record there is waits.
export function unusedState(rec,now,policy=UNUSED){
 const r=rec!==null&&typeof rec==='object'?rec:{},v=r.policy==null||r.policy===policy.version?policy:policy.was&&r.policy===policy.was.version?policy.was:null
 const out=(state,why='',more={})=>({state,why,usd:null,policy:v?v.version:r.policy,days:v?v.days:null,edge:null,...more})
 if(r.final===true&&r.usd===0)return out('final_zero','lium',{usd:0})
 if(r.unused===false)return out('used')
 if(r.unused!==true)return out('await','unknown')
 if(!v)return out('await','policy')
 if(r.basis!=='verified'||!num(r.from)||!num(now))return out('await','clock')
 const edge=r.from+v.days*DAY
 return now>=edge?out('expired','figure',{edge}):out('open','',{edge})
}
export function levelOf(d,now,rules=RULES){
 const h=ageOf(d,now)
 return h<rules.long?'normal':h<rules.check?'long':h<rules.alert?'check':'alert'
}
// The account ledger's row kinds are not listed in Lium's API reference, so a row is placed by its words, and one that fits no
// word stays 'other': shown, never compared. 'reward' is what the nodes earned as idle pay and rented extra, by the words that name one of the two:
// a bonus, a referral or any other reward is no node's, and stands on its own.
export function kindOf(k){
 const s=String(k||'').toLowerCase()
 return /^(conversion|network|gas|payout|withdraw(al)?|transfer)_fee/.test(s)?'fee':/payout|withdraw|transfer/.test(s)?'payout':/adjust|correct|compens|reimburs|recover|reversal|manual|penal|debt|credit|refund|clawback|charge/.test(s)?'adj':/bonus|referr|promo/.test(s)?'other':/emission|idle|incentive|rent(ed|al)?_?extra/.test(s)?'reward':/reward|extra/.test(s)?'other':/rent/.test(s)?'rent':'other'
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
 const book=new Map(),adj=new Map(),lines=new Map()
 // lines: the rows that are no rent, reward, fee or payout, each with its own kind (adjustments()).
 for(const [d,kind,v] of a.book||[]){const b=book.get(d)||{};const k=kindOf(kind);b[k]=(b[k]||0)+v;book.set(d,b);if(['adj','other'].includes(k)&&v)(lines.get(d)??lines.set(d,[]).get(d)).push({kind,usd:v})}
 for(const [d,v,owed] of a.adj||[]){const x=adj.get(d)||{usd:0,owed:null};x.usd+=v;if(num(owed))x.owed=owed;adj.set(d,x)}
 return {...a,book,adj,lines,row:new Map(a.days.map(([d,rent,idle,extra,ad,settling,missing,nodes,idleOpen,rentOpen])=>[d,{rent,idle,extra,adj:ad,settling,missing,nodes,idleOpen,rentOpen}]))}
}
// Whether one part of one day is settled, and on whose word. part: rent, idle or extra. v: its amount (null: Lium gives none).
// node: whether the node ledger still marks the day as settling. Lium keeps one list of open days for idle pay and rented extra
// together ("Idle pay and rented extra · Pending"), and one for rent.
//   state: 'none' (nothing earned, nothing to wait for), 'pending', 'settled', 'unverified'
//   why:   'today', 'account', 'node', 'unknown' (no amount yet); 'dropped' (off the list, no booked line seen), 'nobook'
//          (the account's ledger was read and says nothing of the day), 'node' (only the node ledger was read), 'reports' (the same,
//          and some of the day's hours have no validator reports: the node's word closes no such day, nor does time), ''
// blind: the seconds of the day without validator reports (gapIn()). They are asked about rewards only, never about rent.
export function partState(a,d,part,v,node,now,blind=0){
 if(ageOf(d,now)<0)return {state:'pending',why:'today'}
 const r=a?.row.get(d),open=part==='rent'?r?.rentOpen:r?.idleOpen,zero=v===0,silent=part!=='rent'&&blind>0&&open==null
 if(open===1)return part==='extra'&&zero?{state:'none',why:''}:{state:'pending',why:'account'}
 if(part!=='rent'&&node)return {state:'pending',why:'node'}
 // No amount: nothing to wait for once the account is done with the day; else not known, at any age. Where the account's reading covers
 // the day and says nothing of it, that is all there is; where nobody has answered yet, the amount is still to come.
 if(!num(v))return part==='rent'&&open!==2||open===0?{state:'none',why:''}:open===2?{state:'unverified',why:'dropped'}:r&&!(isDay(a.to)&&d>a.to)?{state:'unverified',why:'nobook'}:{state:'pending',why:'unknown'}
 if(zero)return silent?{state:'unverified',why:'reports'}:{state:'none',why:''}
 // A linked correction that closes the difference is the account's booking as well, also where its own line is a zero (withFixes()).
 return open===0||a?.fixed?.has(d+' '+(part==='rent'?'rent':'idle'))?{state:'settled',why:''}:{state:'unverified',why:open===2?'dropped':silent?'reports':a?'nobook':'node'}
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
// Two readings of one amount are close enough to belong together (a line of an unknown name and what is left of a day). It says nothing on
// whether Lium's two ledgers agree: that is ledgerPairs(), to the last digit.
// The moment an account's facts speak for: now, or, once its readings are over three hours old, the time of the last one. So a
// host that is silent for two days never turns into "overdue" days: what settled since is simply not known.
export const asOf=(a,now)=>a&&now-a.at>3*HOUR?a.at:now
export const near=(x,y)=>Math.abs(x-y)<=Math.max(10000,Math.round(Math.max(Math.abs(x),Math.abs(y))*.01))
// ---- Lium's two ledgers of one day, side by side (owner, 2026-12-26) ----
// The account ledger books a UTC day with one line a kind; the node ledger names what each machine earned on it. Compared are the same account,
// day and kind in whole millionths of a dollar: rent with rent, and the account's one line for rewards with idle pay and rented extra together,
// for Lium splits that line nowhere. Never a payment, its date or what is left of it after a fee.
//   state  'agrees'      both are complete and say the same. by 'nodes_adj': only with the adjustment (adj) that the node ledger itself has on that day
//          'differs'     both are complete and do not. delta: the account's line less the nodes' sum. net: that sum (node) holds the node ledger's own
//                        adjustment of the day (lineHolds()), so that total and delta together are what the account booked
//          'waiting'     the day still runs or settles ('today', 'settling')
//          'unverified'  one side is missing or not whole: 'no_line' (no booked line at hand, or a row of the day is missing that may be its adjustment),
//                        'no_nodes' (no machine reported: node is null, which is no zero), 'missing' (a machine without its figure), 'fewer' (fewer machines than the day had before, for less than a day)
//   fresh  the last reading named this day in both ledgers. Else the figures are the last ones known and prove nothing new: stale says whether the
//          day is past the reach of Lium's lists ('reach'), was merely not named in the reading ('absent'), or whether nobody has noted yet what the
//          reading named ('unread': an account kept by an older version)
//   fix    the correction that was linked to the day and closes the difference (withFixes())
// A kind of which neither side holds anything has no pair.
// Every figure arrives rounded to a millionth, so a sum of n of them is off by n halves at most: that much, a few millionths, is the only slack.
export const LEDGER_DAYS=30
// From here on a difference raises a notice. It decides nothing else: a smaller one is a difference as well, and is kept as one.
export const LEDGER_ALERT=10000
// Whether the account has the node ledger's own adjustment of a day (r.adj) as a row of its own beside the rent: its rows that are no rent, reward or fee
// come to that adjustment and the account's own entry (a.adj) together, or, without such an entry, one of them is it. Lium documents neither way.
const isAdj=(r,v,n=1)=>Math.abs(v-r.adj)<Math.abs(v)&&Math.abs(v-r.adj)<=(r.nodes||0)+n+2
function ownRow(a,d,r){
 const rows=r?.adj&&a.lines?.get(d),own=a.adj.get(d)?.usd
 return !!rows&&(isAdj(r,rows.reduce((s,x)=>s+x.usd,0)-(own||0),rows.length)||own===undefined&&rows.some(x=>isAdj(r,x.usd)))
}
// One of the account's own rows of the day is missing in the readings of the last day (gone): it may have been that adjustment.
const rowGone=(a,d)=>Object.entries(a.gone||{}).some(([id,at])=>id.startsWith('l.'+d+'.')&&!(num(at)&&a.at-at>=DAY))
// What the account's rent line holds of that adjustment: all of it, unless it has a row of its own, or the line is the rent alone (to less than a cent).
const lineHolds=(adj,off)=>!(Math.abs(off)<Math.abs(off-adj)&&Math.abs(off)<=LEDGER_ALERT)
// The same of an accountDay(), where its two rent figures were compared: the amount, or 0.
export const heldAdj=x=>{const p=x.pairs?.find(p=>p.part==='rent');return p?.net||p?.by==='nodes_adj'?p.adj:0}
export function ledgerPairs(a,d,now){
 const r=a?.row.get(d),b=a?.book.get(d),out=[]
 if(!r&&!b)return out
 const running=ageOf(d,now)<0||a.at<startOf(d)+DAY,near=d>=shift(dayOf(a.at),1-LEDGER_DAYS)&&!(isDay(a.from)&&d<a.from)
 for(const part of ['idle','rent']){
  const line=part==='rent'?b?.rent:b?.reward,own=part==='rent'?[r?.rent]:[r?.idle,r?.extra],sum=own.some(num)?own.reduce((s,v)=>s+(num(v)?v:0),0):null,nodes=r?.nodes??0,bare=!nodes&&!sum,node=bare?null:sum
  if((bare?!line:!num(line))&&!node&&!(part==='idle'&&r?.missing>0))continue
  const fresh=!running&&named(a,d,part,near),listed=(part==='rent'?r?.rentOpen:r?.idleOpen)===1||part==='idle'&&r?.settling>0,adj=part==='rent'?r?.adj||0:0,slack=Math.floor((nodes*own.length+own.length+2)/2),plain=num(line)&&Math.abs(line-node)<=slack,held=!!adj&&num(line)&&node!==null&&!ownRow(a,d,r)&&lineHolds(adj,line-node),fix=a.fixed?.get(d+' '+part)
  // While a row of the account is missing, nobody knows whether the line holds the adjustment: neither an agreement nor a difference goes by that.
  const [state,why]=running?['waiting','today']:listed?['waiting','settling']:!num(line)?['unverified','no_line']:node===null?['unverified','no_nodes']:part==='idle'&&r.missing>0?['unverified','missing']:a.few?.[d]?['unverified','fewer']:
   plain?['agrees','']:held&&rowGone(a,d)?['unverified','no_line']:held&&Math.abs(line-node-adj)<=slack?['agrees','']:['differs','']
  const all=held&&state!=='agrees'?node+adj:node
  out.push({part,day:d,node:all,book:num(line)?line:null,...part==='idle'&&{idle:!bare&&num(r?.idle)?r.idle:null,extra:!bare&&num(r?.extra)?r.extra:null},...adj&&{adj},...all!==node&&{net:1},nodes,missing:part==='idle'?r?.missing??0:0,delta:state==='differs'?line-all:state==='agrees'?0:null,state,why,...state==='agrees'&&!plain&&{by:'nodes_adj'},fresh,...!fresh&&!running&&{stale:a.cover===null?'unread':near?'absent':'reach'},at:a.at,...fix&&{fix}})
 }
 return out
}
// What one reading of an account named, a digit (0-f) for each UTC day: 1 the nodes' rent, 2 their rewards, 4 the account's rent line, 8 its line
// for rewards. An account without it (one that is not kept by the service) goes by the reach of Lium's lists alone.
const NAMED={rent:5,idle:10}
export function coverOn(from,to,has){
 let s=''
 for(let d=from;d<=to&&s.length<40;d=shift(d,1))s+=((has.rent(d)?1:0)+(has.reward(d)?2:0)+(has.rentLine(d)?4:0)+(has.rewardLine(d)?8:0)).toString(16)
 return [from,s]
}
function named(a,d,part,near){
 if(a.cover===undefined)return near
 const [from,s]=Array.isArray(a.cover)?a.cover:[],i=isDay(from)?Math.round((startOf(d)-startOf(from))/DAY):-1
 return i>=0&&typeof s==='string'&&i<s.length&&(parseInt(s[i],16)&NAMED[part])===NAMED[part]
}
// A difference between the two ledgers is kept as a case of its own, one for an account, UTC day and kind, under the key 'differs:<kind>:<day>' it
// has always had. It ends only by evidence: both ledgers, read later than the difference was, complete and equal, or a correction of Lium's ledger
// that was linked to this very day and closes the difference to the last digit. No line, no reading, an earlier reading, a day past the reach of
// Lium's lists, a payout or time gone by ends one. What a person says of its notice (read, later, ignored) stands apart and changes nothing here.
//   was    the stored case {first,last,closed,usd,sev,data}, or null.  pair: ledgerPairs() of the day
//   fix    the linked correction that closes it (fixOf()), or null.  linked: every correction linked to the day, null where the caller does not know them
// A link counts at any age of the day: it closes the last figures known. Taken back, it opens the case again. Where the account's own line is raised
// as well later, the account holds the correction twice: open again, over the correction's amount (why 'twice', data.twice: the correction).
// Gives null (nothing to write) or {what, first, closed, usd, sev, data}. what: 'opened','reopened','changed','awaiting','agreed', and without news
// 'seen' and 'proven'
//   data   {v,part,node,book,idle,extra,adj,net,nodes,at,seen,state,why,origin,log,end,again,twice,few,reasons}. at: when the evidence was read. seen: when it
//          was last found the same. origin: the first evidence. log: what changed, the newest LOG_MAX of them (fix: the correction that closed it then). end: the evidence it ended on.
//          few: fewer machines than it was found with, how many and since when: after a day of the same number they are all there are
//          why of an awaiting case may move with each reading: that is no step of the case and no news
const LOG_MAX=12,SEEN_EVERY=6*HOUR
// An account that was not read for three days is no fresh word on anything.
export const SILENT=3*DAY
export const caseKey=(part,day)=>'differs:'+part+':'+day
export const caseOf=key=>{const m=/^differs:(idle|rent):(\d{4}-\d\d-\d\d)$/.exec(String(key??''));return m&&isDay(m[2])?{part:m[1],day:m[2]}:null}
// Whether a stored case still stands. One that an older version closed because the finding was gone has no evidence, and is as open as any other.
export const caseStands=r=>!!r&&(r.closed===null||!r.data?.end)
const sides=p=>({node:p.node,book:p.book,...p.part==='idle'&&{idle:p.idle??null,extra:p.extra??null},...p.adj&&{adj:p.adj},...p.net&&{net:1},nodes:p.nodes,at:p.at})
// The account's line less the nodes' sum by the figures at hand, also while the day is listed as settling again; null where one side is not whole.
const apartBy=p=>p&&p.state!=='agrees'&&!['today','missing','fewer'].includes(p.why)&&num(p.book)&&num(p.node)?p.book-p.node:null
const idsOf=f=>f?f.ids??[f.id]:[]
// A reading of fewer machines than the case was found with has a hole in it, until it has been the same number for a day.
const holed=(d,p)=>num(d?.nodes)&&p.nodes<d.nodes&&!(p.nodes>0&&d.few?.nodes===p.nodes&&p.at-d.few.since>=DAY)
export function caseNext(was,pair,now,fix=null,linked=null){
 if(!pair)return null
 // ended: over by evidence. A row that an older version closed on nothing but the finding's absence is not (caseStands()).
 const old=was?.data&&typeof was.data==='object'?was.data:null,ended=!!was&&!caseStands(was),sev=v=>Math.abs(v)>LEDGER_ALERT?'warn':'info'
 const fresh=pair.fresh&&now-pair.at<=SILENT,fewer=holed(old,pair),few=fewer&&pair.nodes>0&&pair.stale!=='reach'&&old.few?.nodes!==pair.nodes?{nodes:pair.nodes,since:pair.at}:null
 // A row of before 26 December 2026 has its two sums only, without the time they were read.
 const from=old?.origin??(old?{node:old.node??null,book:old.book??null,at:null}:null),read=num(old?.end?.at)?old.end.at:num(old?.at)?old.at:null
 const log=(what,by)=>{const l=[...(Array.isArray(old?.log)?old.log:[]),{at:now,what,node:pair.node,book:pair.book,...by&&{fix:by.usd}}];return l.length>LOG_MAX?[l[0],...l.slice(1-LOG_MAX)]:l}
 const data=(state,why,more)=>({v:1,part:pair.part,...sides(pair),...fresh?{seen:pair.at}:{at:num(old?.at)?old.at:pair.at,seen:num(old?.seen)?old.seen:null},state,why,origin:from??sides(pair),log:old?.log??[],...old?.again&&{again:old.again},reasons:['totals'],...more})
 const known=was?.first??now,step=(what,usd,d,closed=null)=>({what,first:known,closed,usd,sev:sev(usd),data:d}),agrees=pair.state==='agrees'&&fresh&&!fewer
 const end=by=>({at:pair.at,by,node:pair.node,book:pair.book,was:was.usd,...fix&&{fix}}),has=(f,all=linked)=>!all||idsOf(f).every(id=>all.some(l=>l.id===id))
 // The link of the correction it ended by was taken back: open again on the last figures known, unless something else ends it.
 if(ended&&old.end.fix&&!has(old.end.fix)){
  if(agrees||fix&&!fewer)return {...step('proven',was.usd,data('agreed',fix?'correction':'',{end:{...end(fix?'correction':pair.by??null),was:old.end.was}}),was.closed),sev:was.sev}
  const v=fewer?null:apartBy(pair),state=v!==null&&pair.state==='differs'&&(fresh||standing({...old,state:'open'},pair,now))?'open':'awaiting',more={log:log('reopened'),again:(old.again||0)+1},{end:_,...rest}=old
  const why=state==='open'?'':pair.why||pair.stale||(fewer?'fewer':'silent')
  return step('reopened',v??old.end.was??was.usd,v!==null?data(state,why,more):{...rest,state,why,...more})
 }
 // A link closes the figures the case holds, whether or not this reading names the day; anything else needs evidence no older than the case's own.
 const linkEnds=!!fix&&pair.state==='differs'&&!fewer&&(fresh||pair.delta===was?.usd)
 if(read!==null&&pair.at<read&&!(linkEnds&&!ended&&pair.delta===was.usd))return null
 if(ended&&old.end.fix&&linked&&has(old.end.fix,linked.filter(l=>!l.gone))&&agrees&&pair.at>read)return step('reopened',old.end.fix.usd,data('open','twice',{log:log('reopened'),again:(old.again||0)+1,twice:old.end.fix}))
 if(pair.state==='differs'&&fresh&&!fix&&!fewer){
  if(!was)return step('opened',pair.delta,data('open','',{log:log('opened')}))
  if(ended)return step('reopened',pair.delta,data('open','',{log:log('reopened'),again:(old.again||0)+1}))
  const same=old&&old.node===pair.node&&old.book===pair.book&&['idle','extra'].every(k=>!(k in old)||old[k]===(pair[k]??null))
  if(!same||was.usd!==pair.delta)return step('changed',pair.delta,data('open','',{log:log('changed')}))
  return was.closed!==null||old.state!=='open'||!num(old.seen)||pair.at-old.seen>=SEEN_EVERY?step('seen',pair.delta,data('open','')):null
 }
 if(!was)return null
 // One that is over keeps only how long the nodes have been fewer.
 if(ended)return few||old.few&&!fewer&&fresh&&pair.nodes!==old.few.nodes?{...step('seen',was.usd,{...old,few:few??undefined},was.closed),sev:was.sev}:null
 if(agrees&&old?.twice&&has(old.twice))return old.state!=='open'||!num(old.seen)||pair.at-old.seen>=SEEN_EVERY?step('seen',old.twice.usd,data('open','twice',{twice:old.twice})):null
 if(agrees||linkEnds){
  // Such a row of an older version gets the evidence it lacks, once there is some; its time stays.
  if(was.closed!==null)return {...step('proven',was.usd,data('agreed',fix?'correction':'',{end:{...end(fix?'correction':pair.by??null),late:true}}),was.closed),sev:was.sev}
  // The evidence has to be of later than the difference it ends. A link is evidence of its own.
  return !linkEnds&&read!==null&&pair.at===read?null:{...step('agreed',pair.delta??0,data('agreed',linkEnds?'correction':'',{log:log('agreed',linkEnds?fix:null),end:end(linkEnds?'correction':pair.by??(old?.twice&&old.node===pair.node&&old.book===pair.book?null:old?.book!==pair.book?(old?.net?old.node-old.adj:old?.node)!==pair.node?'both':'account':'nodes'))}),now),sev:was.sev}
 }
 // Past the reach of the hosts' readings the service asks Lium itself, twice a day where it can: until that has not answered for three days, what it
 // found stands. So it does as long as nobody has noted what a reading named.
 if(standing(old,pair,now))return null
 // Nothing to go by now: the case stays with its last figures, and says why.
 // One that waits already waits on: the reason Lium's own answer gave stands while the hosts' readings merely do not reach the day.
 // One that was whole again in between and whose figures are the same says it once a day at most, in its own steps as in the history.
 const why=pair.why||pair.stale||(fewer?'fewer':'silent'),waits=was.closed===null&&old?.state==='awaiting',last=Array.isArray(old?.log)?old.log.at(-1):null,said=waits||last?.what==='awaiting'&&now-last.at<DAY
 return waits&&(old.why===why||pair.stale==='reach')&&!few?null:{...step(said?'seen':'awaiting',was.usd,{...old,v:1,part:pair.part,seen:num(old?.seen)?old.seen:null,state:'awaiting',why,origin:from,log:said?old.log??[]:log('awaiting'),...few&&{few},reasons:['totals']}),sev:was.sev}
}
const standing=(d,pair,now)=>!!pair&&(pair.stale==='unread'||d?.state==='open'&&num(d.seen)&&now-d.seen<SILENT&&(pair.stale==='reach'||num(d.at)&&pair.at<d.at))
// The corrections of Lium's account ledger that were linked to one day alone: by the owner's note that names the ledger's own entry and a period of
// that single day. Equal amounts link nothing. Gives day -> the entries, each {id, day (when Lium booked it), usd, counted (adjustments())}.
export function linkedFixes(a,notes){
 const out=new Map()
 for(const x of a?adjustments(a,{notes}):[])if(x.source==='ledger'&&x.level==='account'&&x.note?.line===x.id&&x.from&&x.from===x.to&&num(x.usd)&&x.usd!==0)(out.get(x.from)??out.set(x.from,[]).get(x.from)).push({id:x.id,day:x.day,usd:x.usd,counted:x.counted})
 return out
}
// What closes a difference exactly and would not close that of the day's other kind as well: one of the entries, {id, day, usd}, the first booked where
// several would, or, where none does, all of them together, {ids, entries, day (the last booking), usd}; else null. kept: what its case ended by, one entry
// or several: those stay what closes it, whatever else is linked later, as long as they are all there and still fit.
export function fixOf(pairs,part,list,kept=null){
 const all=(list||[]).map(({id,day,usd})=>({id,day,usd})),own=pairs.find(p=>p.part===part),other=pairs.find(p=>p.part!==part),fits=(p,usd)=>{const v=apartBy(p);return v!==null&&Math.abs(v+usd)<=p.nodes+2}
 const sum=l=>l.reduce((s,f)=>s+f.usd,0),both=l=>({ids:l.map(f=>f.id),entries:l,day:l.map(f=>f.day).sort().at(-1),usd:sum(l)}),same=kept?.ids?all.filter(f=>kept.ids.includes(f.id)):[]
 if(same.length&&same.length===kept.ids.length&&fits(own,sum(same)))return both(same)
 const one=all.filter(f=>fits(own,f.usd)).sort((x,y)=>x.day<y.day?-1:x.day>y.day?1:x.id<y.id?-1:1),usd=sum(all)
 if(one.length)return one.find(f=>f.id===kept?.id)??(fits(other,one[0].usd)?null:one[0])
 return all.length>1&&fits(own,usd)&&!fits(other,usd)&&!all.some(f=>fits(other,f.usd))?both(all):null
}
// An account with the corrections its notes link to days. linked: day -> the entries. fixed: what closes a day's difference (fixOf()), by day and kind:
// that money belongs to the day it is for, whose figures hold it already. again: by the day Lium booked it, the entries that are therefore left out of
// that day's own adjustments, {id, usd, of (the day it is for), part}; one that the day's figures never counted is not among them.
// cases: the account's kept cases, as stored or in short (caseView()). What a correction closed stays closed by it as long as the owner's note stands:
// a reading without the correction's own row (gone: its entry as the case holds it), or without one of the day's two figures, takes nothing back.
// Not for good: once the readings have named the day of its booking in both ledgers without that row for a day (a.gone: since when, by the entry), Lium has
// withdrawn it, and it closes nothing any more, from the next reading on that has the day's own two figures whole.
const withdrawn=(a,e)=>num(a.gone?.[e.id])&&a.at-a.gone[e.id]>=DAY&&(named(a,e.day,'idle',false)||named(a,e.day,'rent',false))
export function withFixes(a,notes,cases=[]){
 if(!a||!Array.isArray(notes)||!notes.some(n=>n.line&&n.from&&n.from===n.to))return a
 const linked=linkedFixes(a,notes),fixed=new Map(),again=new Map(),ended=new Map(),add=(l,f)=>l.reduce((s,x)=>s+f(x),0)
 for(const r of cases){
  const at=caseOf(r.key),f=r.slim?r.fix:r.data?.end?.fix??r.data?.twice
  if(!at||!f||!idsOf(f).every(id=>notes.some(n=>n.line===id&&n.from===at.day&&n.to===at.day)))continue
  if(r.slim?r.state==='agreed':!caseStands(r))ended.set(at.day+' '+at.part,f)
  const pair=ledgerPairs(a,at.day,a.at).find(p=>p.part===at.part),plain=['agrees','differs'].includes(pair?.state)&&(pair.fresh||pair.stale==='reach')
  const list=linked.get(at.day)??linked.set(at.day,[]).get(at.day),lost=(f.entries??[f]).filter(e=>!list.some(x=>x.id===e.id)&&!(plain&&withdrawn(a,e)))
  // Whether the sum of its booking day holds it all the same: as what the rows at hand leave of that sum, or under another name.
  for(const {id,day,usd} of lost){const own=a.adj.get(day)?.usd||0,rows=a.lines.get(day)||[];list.push({id,day,usd,gone:true,counted:own!==0&&(Math.abs(own-add(rows,r=>r.usd)-add(lost.filter(e=>e.day===day),e=>e.usd))<=2||rows.some(r=>Math.abs(r.usd-usd)<=2))})}
 }
 for(const [d,list] of linked){
  // What no correction has closed yet is closed by none while one of the two sums is not whole, and by several together only while none of those linked to
  // the day is missing: what is left of them may fit by chance.
  const pairs=ledgerPairs(a,d,a.at),lack=notes.some(n=>n.line?.startsWith('l.')&&n.from===d&&n.to===d&&!list.some(x=>x.id===n.line)&&!withdrawn(a,{id:n.line,day:n.line.split('.')[1]}))
  for(const part of ['idle','rent']){
   const was=ended.get(d+' '+part)??null,others=idsOf(ended.get(d+' '+(part==='idle'?'rent':'idle'))),state=pairs.find(p=>p.part===part)?.state,whole=['agrees','differs'].includes(state)
   const got=fixOf(pairs,part,list.filter(x=>!others.includes(x.id)),was),f=(was||['differs','waiting'].includes(state)&&!(got?.ids&&lack)?got:null)??(whole?null:was),ids=idsOf(f)
   if(f)fixed.set(d+' '+part,f)
   for(const x of list)if(x.counted&&ids.includes(x.id))(again.get(x.day)??again.set(x.day,[]).get(x.day)).push({id:x.id,usd:x.usd,of:d,part})
  }
 }
 return linked.size?{...a,linked,fixed,again}:a
}
// What the page shows of a case, from its stored row (null: the service has not written it yet, or keeps none) and the pair of the reading at hand.
//   state  'open' (a difference, both ledgers complete), 'awaiting' (kept, but nothing complete to compare with now), 'agreed'
//   why    of an awaiting one, why; 'twice' of an open one: both ledgers agree, and the correction (fix) is booked beside them
//   node, book, idle, extra, adj, delta: the newest evidence.  seen: when it was last verified.  tried: when Lium was last asked about it (the row's own
//          word, else the caller's).  fix: the linked correction, {id, day, usd} or {ids, entries, day, usd}.  end.by 'nodes_adj': the node ledger's own
//          adjustment (adj) makes up the difference
// now: the time of the answer. An account that was not read for three days before it is no fresh word.
// A row with slim (view()) is the service's own short form of an older case: its state, reason and figures are said, the rest (origin, log, end) is to
// be asked for by its key.
export function caseView(row,pair,tried=null,now=null){
 if(row?.slim)return {part:caseOf(row.key)?.part??null,day:row.day,state:row.state,why:row.why??'',node:row.node??null,book:row.book??null,idle:null,extra:null,adj:null,nodes:null,delta:row.state==='agreed'?0:row.usd,sev:row.sev,first:row.first,seen:row.seen??null,tried:row.tried??tried,origin:null,log:[],end:null,fix:null,closed:row.state==='agreed'?row.closed:null,read:row.read??null,snooze:row.snooze??null,ignored:row.ignored??null,slim:1}
 const d=row?.data&&typeof row.data==='object'?row.data:null
 // Without a row a pair speaks for itself only where the last reading named the day, or could not have.
 if(!row&&!(pair?.state==='differs'&&pair.stale!=='absent'&&!pair.fix))return null
 // Where the service has written already that the account is silent, only a reading of later than that is a fresh word, whoever asks.
 const clock=num(now)?now:pair?.at??0,quiet=d?.state==='awaiting'&&d.why==='silent'&&!!pair&&pair.at<=(d.log?.at(-1)?.at??0),fresh=!!pair?.fresh&&clock-pair.at<=SILENT&&!quiet,ended=!!row&&!caseStands(row)
 const fewer=!!row&&!!pair&&holed(d,pair),twice=!ended&&!!d?.twice&&pair?.state==='agrees'&&!fewer,live=pair?.state==='differs'&&!d?.end?.fix&&!fewer&&!(num(d?.at)&&pair.at<d.at)&&!(ended&&pair.at<=d.end.at)
 // A row that an older version closed without a word on why: over only where the ledgers do agree now.
 const over=!live&&!twice&&!!row&&row.closed!==null&&(!!d?.end||pair?.state==='agrees'),e=live||over&&!d?.end?pair:d
 const state=(live||twice)&&fresh||!over&&standing(d,pair,clock)?'open':over?'agreed':'awaiting'
 return {part:pair?.part??d?.part??null,day:pair?.day??row?.day??null,state,why:state==='awaiting'?fewer?'fewer':pair?.stale||pair?.why||(pair&&!fresh?'silent':d?.why||'no_line'):twice?'twice':'',node:e?.node??null,book:e?.book??null,idle:e?.idle??null,extra:e?.extra??null,adj:e?.adj??null,...e?.net&&{net:1},nodes:e?.nodes??null,
  delta:state==='agreed'?0:live?pair.delta:row?.usd??null,sev:Math.abs(live?pair.delta:row?.usd??0)>LEDGER_ALERT?'warn':'info',first:row?.first??null,seen:(live||twice)&&fresh?pair.at:num(d?.seen)?d.seen:num(d?.at)?d.at:null,tried:num(row?.tried)?Math.max(row.tried,tried??0):tried,
  origin:d?.origin??(d?{node:d.node??null,book:d.book??null,at:null}:null),log:Array.isArray(d?.log)?d.log:[],end:over?d?.end??{at:pair.at,by:pair.by??null,node:pair.node,book:pair.book}:null,fix:d?.end?.fix??d?.twice??null,closed:over?row.closed:null,read:row?.read??null,snooze:row?.snooze??null,ignored:row?.ignored??null}
}
// One UTC day of the whole account.
export function accountDay(a,d,now,rules=RULES){
 const r=a.row.get(d)||{rent:null,idle:null,extra:null,adj:null,settling:0,missing:0,nodes:0,idleOpen:null,rentOpen:null},node=r.settling>0
 const parts={}
 // A sum of nothing while a node has no figure yet is no zero: the amount is not known, in what is shown as in what is judged.
 for(const k of ['rent','idle','extra']){const v=r.missing&&k!=='rent'&&!r[k]?null:r[k];parts[k]={usd:num(v)?v:null,...partState(a,d,k,v,node,now)}}
 // A correction that closes an earlier day's difference is that day's money, whose figures hold it: it is left out here and named (againOf).
 const own=a.adj.get(d),againOf=a.again?.get(d)??[],again=againOf.reduce((s,x)=>s+x.usd,0),adj=(r.adj||0)+(own?.usd||0)-again
 // An adjustment waits with the rent of its day while that settles. One that the account's daily ledger has as a row of its own is booked where that rent
 // is not verified as well; any other is as sure as the rent.
 const rowed=!!own&&!r.adj&&!!a.lines.get(d)&&Math.abs(a.lines.get(d).reduce((s,x)=>s+x.usd,0)-own.usd)<5000,sure=parts.rent.state==='unverified'?rowed:parts.rent.state!=='pending'
 parts.adj={usd:adj,state:!adj?'none':sure?'settled':parts.rent.state,why:!sure&&parts.rent.state==='unverified'?parts.rent.why:''}
 const level=levelOf(d,now,rules),today=ageOf(d,now)<0,done=k=>parts[k].state==='settled'
 const pending=['rent','idle','extra','adj'].reduce((s,k)=>s+(parts[k].state==='pending'?parts[k].usd||0:0),0)
 // The account ledger's own rows for the day beside the nodes' sums. The parts keep the nodes' figures whatever the account says: a difference is no
 // machine's, no kind's and no cost, and it is in no part. wrong: those large enough for a notice.
 // fixed: the parts whose difference a linked correction closes, [{part, usd, entries: [{id, day, usd}]}]: with it the account has booked what the nodes name.
 const b=a.book.get(d),pairs=ledgerPairs(a,d,now),fixed=['idle','rent'].flatMap(part=>{const f=a.fixed?.get(d+' '+part);return f?[{part,usd:f.usd,entries:f.entries??[f]}]:[]}),left=p=>!fixed.some(f=>f.part===p.part)
 const apart=pairs.filter(p=>p.state==='differs'&&left(p)),wrong=apart.filter(p=>Math.abs(p.delta)>LEDGER_ALERT).map(p=>({part:p.part,node:p.node,book:p.book}))
 // Booked is the account's word: what is settled, by the account's own line where it has one, also where the machines name nothing or not all of it.
 // gap: how far that is from the nodes' figures for the same. Whether it is a difference is the pairs' to say, not this sum's.
 // under: what the nodes name and the account did not book, as long as no correction closes it. again, againOf: what was left out of the adjustments
 // above. It is information: every sum holds that money once already, on the day it is for.
 const none=k=>parts[k].state==='none',said=p=>p.why==='no_nodes'||(p.part==='rent'?done('rent')||none('rent'):done('idle')||done('extra')||none('idle')&&none('extra'))
 const gap=pairs.reduce((s,p)=>s+(num(p.book)&&!['agrees','waiting'].includes(p.state)&&left(p)&&said(p)?p.book-(p.node??0):0),0),under=apart.reduce((s,p)=>s+(p.delta<0&&said(p)?-p.delta:0),0)
 const booked=PARTS.reduce((s,k)=>s+(done(k)?parts[k].usd||0:0),0)+gap
 // lines: what a payout is made of. adj: the entries beside rent and rewards, with a node adjustment that is one of them.
 const entry=(own?.usd||0)+(ownRow(a,d,r)?r.adj:0)
 return {day:d,parts,booked,gap,under,fixed,again,againOf,sure,pending,level,today,lines:b?{rent:b.rent||0,reward:b.reward||0,...entry&&{adj:entry}}:null,age:ageOf(d,now),node,conflict:conflicted(a,d,node)&&!today,pairs,wrong,owed:own?.owed??null,
  status:dayStatus([...['rent','idle','extra','adj'].map(k=>parts[k].state),...pairs.some(p=>p.why==='no_nodes')?['unverified']:[]],{today,wrong:!!wrong.length,level})}
}
export const accountDays=(a,now,rules=RULES)=>[...new Set([...a.row.keys(),...a.adj.keys()])].filter(isDay).sort().map(d=>accountDay(a,d,now,rules))
// ---- What needs a look ----
// Each finding is about one part of one UTC day or one payout, under a key that stays its own: when one of two open days settles,
// the other keeps its key, its age and whatever the owner said about it. sev: 'info' shows in the tables only; 'warn' and 'high'
// raise a notice. reasons say why, in codes the page puts into words; none of them calls a delay a missed payment.
// more: {delays, hosts, before}, as settlements() takes them. Which open day needs a look is its word: one that only waits or is delayed is
// 'info' under 'open:', one that is to be checked (overdue or aged) is told under 'check:', another key, so what was said about the delay
// does not hide it. by: the day Lium named for the booking, null where it named none (said: 'lium' or null).
export function findings(a,payouts,allocations,now,rules=RULES,rate=null,more={}){
 const out=[],days=a?accountDays(a,asOf(a,now),rules):[],dayOn=new Map(days.map(x=>[x.day,x])),items=a?itemsOf([a],{now,rules,delays:more?.delays,hosts:more?.hosts,before:more?.before},dayOn).filter(i=>i.account===(a.id??null)):[]
 for(const part of ['rent','idle'])for(const i of items){
  // How long it waits goes by the last reading, as the stage does.
  const x=dayOn.get(i.day),reasons=[],level=levelOf(i.day,Math.min(asOf(a,now),a.at),rules)
  if(i.part!==part||x.today||i.reasons.includes('dropped')||!i.parts.some(p=>p.held))continue
  if(i.after)reasons.push('later')
  if(level!=='normal')reasons.push(level)
  if(part==='idle'&&x.parts.rent.state==='settled'&&level!=='normal')reasons.push('rent_first')
  for(const k of ['node_settled','announced','unbooked','overdue','aged'])if(i.reasons.includes(k))reasons.push(k)
  if(!reasons.length)continue
  const due=i.stage==='check'
  out.push({key:(due?'check:':'open:')+part+':'+i.day,type:'open',part,day:i.day,usd:i.usd,age:i.age,reasons,after:i.after,by:i.expected,said:i.by,...i.host!=null&&{host:i.host},stage:i.stage,
   sev:!due?'info':level==='alert'&&i.usd>0?'high':'warn'})
 }
 const left=new Map(items.filter(i=>i.reasons.includes('dropped')).map(i=>[i.part+i.day,i]))
 for(const x of days){
  // Off the account's list of open days, and no booked line of the account seen for it: not settled, to be looked at.
  for(const part of ['idle','rent']){const i=left.get(part+x.day);if(i)out.push({key:'dropped:'+part+':'+x.day,type:'dropped',part,day:x.day,usd:i.usd,reasons:['dropped'],stage:i.stage,sev:'warn'})}
  for(const w of x.wrong)out.push({key:'differs:'+w.part+':'+x.day,type:'differs',part:w.part,day:x.day,usd:w.book-w.node,node:w.node,book:w.book,reasons:['totals'],sev:'warn'})
  if(x.parts.adj.usd+x.again<0)out.push({key:'adjust:'+x.day,type:'adjust',part:'adj',day:x.day,usd:x.parts.adj.usd+x.again,owed:x.owed,reasons:['negative'],sev:'info'})
 }
 const live=(payouts||[]).filter(p=>!p.gone),by=allocated(allocations),paid=new Map(),rateOf=typeof rate==='function'?rate:()=>rate
 for(const l of allocations||[])paid.set(l.payout,(paid.get(l.payout)||0)+l.usd)
 // What the payments of a part leave unpaid of it, told of the last of them: a day matched for $10.00 of which $7.50 came. What the account did not book
 // of the machines' figure (less) no payment on this day owes.
 const at=new Map(live.map(p=>[p.id,p.received||p.sent||''])),lastOf=new Map(),miss=new Map()
 for(const l of allocations||[]){const k=l.day+' '+l.part,was=lastOf.get(k);if(at.has(l.payout)&&(!was||at.get(l.payout)>=at.get(was)))lastOf.set(k,l.payout)}
 for(const [k,id] of lastOf){const [d,part]=k.split(' '),x=dayOn.get(d),v=x?.parts[part],less=x?Math.min(0,awayOf(x,part)):0,gap=v?.state==='settled'&&part!=='adj'?v.usd+less-by.get(k):0;if(gap>Math.max(20000,Math.round(v?.usd*.01||0)))miss.set(id,(miss.get(id)||0)+gap)}
 const got=live.filter(p=>p.source==='lium'&&p.status==='received').map(p=>p.sent),tells=!!a?.paidFrom&&live.some(p=>p.source==='lium'),maybe=new Set(tells?more?.maybe??candidates(live).flatMap(c=>c.records):[])
 for(const p of live){
  // Lium's ledger, where it names payouts at all, names every one since paidFrom. A record of the owner's that it does not name may be one it does, counted twice.
  // One that may be about a payout of the ledger is a question of its own (candidates(); more.maybe: their ids, where the caller has every account's).
  const on=p.sent||p.received
  if(p.source!=='lium'&&p.status!=='failed'&&tells&&!maybe.has(p.id)&&on<dayOf(a.at)&&(p.sent?p.sent>a.paidFrom:p.received>=shift(a.paidFrom,4)))
   out.push({key:'stray:'+p.id,type:'stray',payout:p.id,day:p.received||p.sent,usd:p.net??p.gross,reasons:['not_in_ledger'],sev:'warn'})
  // A payout read from Lium's ledger waits for the owner's word without a reminder, unless one before it and one after it arrived.
  // Of one that arrived in part, the rest waits by the same rule.
  if((p.status==='sent'||p.by&&partly(p))&&p.sent&&now-startOf(p.sent)-DAY>=rules.receipt*HOUR&&(p.source!=='lium'||got.some(d=>d<p.sent)&&got.some(d=>d>p.sent)))
   out.push({key:'unseen:'+p.id,type:'unseen',payout:p.id,day:p.sent,usd:partly(p)?restOf(p):p.net??p.gross,age:Math.floor((now-startOf(p.sent)-DAY)/HOUR),reasons:['no_receipt'],sev:'warn'})
  if(p.status==='failed')out.push({key:'failed:'+p.id,type:'failed',payout:p.id,day:p.sent||p.received,usd:p.net??p.gross,reasons:['failed'],sev:'high'})
  // What arrived against what was expected: the payment's own gross less its fee, and the days it was matched to less the fee
  // (an estimated fee gets the wider margin). Said once for a payment, by the larger of the two. One confirmed in part is not short: the rest waits.
  if(p.status==='received'&&num(p.net)&&restOf(p)===null){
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
 // Idle pay and rented extra are one line of the account, so they are looked at together (as 'idle'), however a payout was split between the two.
 for(const x of days)for(const part of ['rent','idle','adj']){
  const paidOn=k=>by.get(x.day+' '+k)||0,kinds=part==='idle'?['idle','extra']:[part],put=kinds.reduce((s,k)=>s+paidOn(k),0),p=x.pairs?.find(p=>p.part===part),vague=['unverified','waiting'].includes(p?.state)
  // What a reading leaves out makes no payout too large: not while a row or the line of the day is missing, nor where the account's own line covers it.
  if(part==='adj'?rowGone(a,x.day):vague&&!num(p.book)&&a.book.size)continue
  const have=part==='adj'?adjDue(x,paidOn('rent')):Math.max(kinds.reduce((s,k)=>s+(x.parts[k].usd||0)+Math.max(0,awayOf(x,k)),0),vague&&num(p.book)?p.book-Math.min(0,p.adj||0):0)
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
// The payouts of Lium's ledger that records of the owner's (typed in, or from a wallet's file) may be about: [{p, rows, fits, why}], rows by
// their index, each payout and each record used once. One record goes to a payout by its transaction, or by its amount (a wallet may price
// USDT up to a hundredth off a dollar) if it arrived from the day before to four days after Lium sent it (the owner's date is a local one),
// or to a week after where the amount is the same to the cent. Else up to four records together: Lium's ledger adds up a day's payouts.
// These are CANDIDATES (owner, 2026-12-24): an amount and a day prove nothing, not even where only one payout fits, and nothing is confirmed
// by them. fits is true only where every record carries the payout's own transaction and the amounts are the payout's. why: 'reference',
// 'other-amount' (its transaction with another amount), 'amount' (to the cent), 'near-amount', 'sum' (several together), 'day', 'account' (the
// record is kept under another account). skip: records not to be looked at. account: the one the owner named, tried first.
const holds=(p,tx)=>!!tx&&(p.tx?.toLowerCase()===tx.toLowerCase()||!!p.note?.toLowerCase().includes(tx.toLowerCase()))
// What a payout of Lium's ledger brought after its fee, and what of it is not confirmed yet where a part is.
const dueOf=p=>num(p.gross)&&num(p.fee)?p.gross-p.fee:num(p.net)?p.net:p.gross??null
const restOf=p=>p.status==='received'&&num(p.credit?.open)&&p.credit.open>0?p.credit.open:null
// What of a payout is not known to have arrived: all of one that was sent, the rest of one that arrived in part, nothing of a failed one.
export const leftOf=p=>p.status==='sent'?dueOf(p)??0:restOf(p)??0
export const partly=p=>restOf(p)!==null
// A payout of the ledger with what the receipts service says of it (credit: {state, kind, usd, at}). The two are read at different times, and
// each proof is of the same money: the larger one counts, up to the payout itself, and nothing is added up. Up to a cent is the ledger's
// rounding. An exchange's address credits nothing by itself: the service then says 'unverified', and the payout stays as it is.
export function arrived(p,credit){
 if(!p||p.status==='failed'||!['confirmed','part'].includes(credit?.state))return p
 const due=dueOf(p),usd=num(credit.usd)?credit.usd:credit.usd==null&&credit.state==='confirmed'?due:null
 if(!num(due)||!num(usd)||usd<=0)return p
 const got=Math.min(due,usd),had=p.status==='received'?num(p.credit?.usd)?p.credit.usd:num(p.net)?Math.min(p.net,due):due:0
 if(got<=had)return p
 const day=num(credit.at)?dayOf(credit.at):null,open=due-got
 return {...p,status:'received',received:day,by:credit.kind,credit:{usd:got,open:open>10000?open:0,by:[{kind:credit.kind,usd:got,at:credit.at??null,day,source:null,records:[],earlier:credit.kind==='earlier'}]}}
}
export function pairUp(rows,payouts,{skip=()=>false,account=null}={}){
 const list=payouts.filter(p=>p.source==='lium'&&!p.gone&&p.status!=='failed'),all=[],out=[],used=new Set(),taken=new Set()
 const of=rows.map((r,i)=>r.status==='failed'||skip(r)?null:{i,r,usd:num(r.net)?r.net:r.gross,net:num(r.net),day:r.received||r.sent}).filter(x=>x&&x.day&&num(x.usd)).map(x=>({...x,on:startOf(x.day)})),sent=new Map(list.map(p=>[p.id,startOf(p.sent)]))
 const want=(x,p)=>restOf(p)??(x.net?p.gross-p.fee:p.gross),far=(x,p)=>(x.on-sent.get(p.id))/DAY,other=(x,p)=>{const a=x.r.account||account;return !!a&&p.account!==a}
 const put=(p,xs,by)=>{const sure=xs.every(x=>holds(p,x.r.tx));taken.add(p.id);xs.forEach(x=>used.add(x.i));out.push({p,rows:xs.map(x=>x.i),fits:sure,why:sure?['reference']:[by,'day',...xs.some(x=>other(x,p))?['account']:[]]})}
 for(const x of of)for(const p of list){
  const known=holds(p,x.r.tx),off=Math.abs(x.usd-want(x,p)),f=far(x,p),same=off<=10000
  if(p.tx&&x.r.tx&&!known||off>Math.max(10000,want(x,p)*.01)||!known&&(f<-1||f>(same?7:4)))continue
  all.push({x,p,by:(known?0:1e4)+(same?0:1e3)+(other(x,p)?100:0)+Math.abs(f)*2+(f<0?1:0),off})
 }
 all.sort((a,b)=>a.by-b.by||a.off-b.off)
 // What is the same to the cent goes first, one record or several, then what is near it.
 for(const near of [false,true]){
  for(const {x,p,off} of all)if((near||off<=10000)&&!used.has(x.i)&&!taken.has(p.id))put(p,[x],off<=10000?'amount':'near-amount')
  for(const p of list)if(!taken.has(p.id)){
   const best=sumsTo(of.filter(x=>!used.has(x.i)&&x.net&&(holds(p,x.r.tx)||far(x,p)>=-1&&far(x,p)<=4)),restOf(p)??p.gross-p.fee,near?.003:0)
   if(best)put(p,best,'sum')
  }
 }
 // A transaction the payout already has, with another amount (the day's payout has grown since): it is on record.
 for(const x of of)if(!used.has(x.i)){const p=list.find(p=>holds(p,x.r.tx));if(p){used.add(x.i);out.push({p,rows:[x.i],fits:false,why:['reference','other-amount']})}}
 return out
}
// Two to four of the first ten that come to an amount, the nearest: to the cent, or to a share of it.
function sumsTo(list,due,share=0){
 const some=list.slice(0,10),within=Math.max(10000,due*share);let best=null
 const add=(xs,sum,from)=>{
  const off=Math.abs(sum-due);if(xs.length>1&&off<=within&&(!best||off<best.off))best={xs,off}
  if(xs.length<4)for(let i=from;i<some.length;i++)if(sum+some[i].usd<=due+within)add([...xs,some[i]],sum+some[i].usd,i+1)
 }
 add([],0,0)
 return best&&best.xs
}
// The owner's records of a list of payments that may be about a payout of Lium's ledger in it and are linked to none: [{payout, records, why}],
// by their ids. A payout that a record was linked to in full, or confirmed by one before, is asked for no more. Such a record is not counted
// beside the payout (stages(): review), and is no payment of its own until the owner says so.
export function candidates(payouts){
 const live=(payouts||[]).filter(p=>!p.gone),mine=live.filter(p=>p.source!=='lium'&&p.status!=='failed')
 return mine.length?pairUp(mine,live.filter(p=>p.source==='lium'&&(restOf(p)!==null||!p.credit?.by?.some(b=>b.earlier||b.records?.length)))).map(x=>({payout:x.p.id,records:x.rows.map(i=>mine[i].id),why:x.why})):[]
}
// The open days of one kind told as one thing: "2 idle reward settlements, $1.20, Mar 3 to 4, although Mar 5 has settled".
// by: the first and the last of the days Lium named for their booking, only where it named one for each of them; else null.
export function openGroups(list){
 return ['idle','rent'].flatMap(part=>{
  const set=list.filter(f=>f.type==='open'&&f.part===part&&f.sev!=='info').sort((a,b)=>a.day<b.day?-1:1)
  return set.length?[{part,days:[...new Set(set.map(f=>f.day))],usd:set.reduce((s,f)=>s+f.usd,0),after:set.map(f=>f.after).filter(Boolean).sort().at(-1)??null,age:set[0].age,by:set.every(f=>f.by)?[set[0],set.at(-1)].map(f=>f.by):null,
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
// of rent days and for any reward days (a late reward comes with a later day's rent), and of adjustments of the account, which may come with any
// payout after their day (the last three of them are tried). By chance a sum fits now and then, so it is matched by itself only if its rent ends with the last
// one due; where several fit (the same rent every day), only if that is the day two days before, as Lium pays. Any other is offered to
// the owner. One on a day of which this reading leaves out a machine or a row waits for a whole one, for three days at most: until then it is a candidate.
// Where Lium never names all of the day, the account's own lines are what was paid (awayOf()).
function exact(p,days,by){
 if(p.source!=='lium'||!num(p.gross)||!p.sent)return null
 // The rent line may hold the node ledger's adjustment (heldAdj()), and an entry of the account may lie on the same day: each of the two may be paid without
 // the other, so what is on 'adj' already says which of them was.
 const put=(x,k)=>by.get(x.day+' '+k)||0,is=(v,w)=>!!w&&Math.abs(v-w)<=2,open=(x,kind)=>kind==='rent'?!put(x,'rent')&&(!put(x,'adj')||is(put(x,'adj'),x.lines.adj))&&x.lines.rent>heldAdj(x):kind==='adj'?put(x,'rent')&&heldAdj(x)?is(put(x,'adj'),heldAdj(x)):!put(x,'adj'):!put(x,'idle')&&!put(x,'extra')
 const free=(kind,keys)=>days.filter(x=>x.day<p.sent&&(kind==='adj'?x.lines?.adj:x.lines?.[kind]>0)&&open(x,kind)&&!keys.some(k=>x.parts[k].state==='pending')).slice(-10).map(x=>({x,kind,usd:x.lines[kind]}))
 const rents=free('rent',['rent','adj']),own=free('adj',['adj']).slice(-3),rewards=[...free('reward',['idle','extra']),...own],runs=[[]],hits=[]
 for(let i=0;i<rents.length;i++)for(let j=i;j<rents.length;j++)runs.push(rents.slice(i,j+1))
 const sets=Array.from({length:1<<rewards.length},(_,m)=>rewards.filter((_,i)=>m>>i&1)),add=l=>l.reduce((s,x)=>s+x.usd,0),sums=sets.map(add)
 for(const run of runs){const left=p.gross-add(run);sums.forEach((s,m)=>{const n=run.length+sets[m].length;if(n&&Math.abs(left-s)<=2+Math.ceil(n/2))hits.push({run,all:[...run,...sets[m]]})})}
 if(!hits.length)return null
 const {sent}=p,when=shift(sent,-2),last=rents.filter(r=>r.x.day<=when).at(-1),fits=h=>h.run.at(-1)===last&&(hits.length===1||last?.x.day===when),due=hits.filter(fits)
 // Put on the days as the nodes' amounts have them, and what the account's own row holds beyond them on the part that differs.
 const hole=({x,kind})=>{const p=kind!=='adj'&&x.pairs?.find(p=>p.part===(kind==='rent'?'rent':'idle'));return p?.state==='unverified'&&(p.why==='no_line'||Math.abs(p.book-(p.node??0))>p.nodes+2)&&startOf(x.day)+DAY+x.age*HOUR-startOf(sent)<3*DAY}
 return (due.length?due:hits).map(h=>{
  const on=new Map(),add=(x,part,usd)=>{const q=on.get(x.day+' '+part);if(q)q.usd+=usd;else on.set(x.day+' '+part,{day:x.day,part,usd})}
  for(const {x,kind} of h.all){if(kind==='adj')add(x,'adj',x.lines.adj);else for(const k of kind==='rent'?['rent']:['idle','extra'])add(x,k,(x.parts[k].usd||0)+awayOf(x,k));if(kind==='rent')add(x,'adj',heldAdj(x))}
  const parts=[...on.values()].filter(q=>q.usd).sort((x,y)=>x.day<y.day?-1:x.day>y.day?1:PARTS.indexOf(x.part)-PARTS.indexOf(y.part)),at=parts.map(q=>q.day),usd=parts.reduce((s,q)=>s+q.usd,0)
  return {name:'exact',from:at[0],to:at.at(-1),usd,off:usd-p.gross,parts,due:fits(h)&&!h.all.some(hole)}
 }).filter(c=>c.parts.length)
}
// How far what the account booked on this very day is from the machines' figure of one part: the difference of the two ledgers, also where a machine or its
// figure is missing and it is none to be told, or the correction that closes it, which is paid with the day of its own booking. The rewards are one line of the account: idle pay carries it as far as it goes, rented extra the rest.
function awayOf(x,k){
 const g=k==='rent'?'rent':'idle',p=x.pairs?.find(p=>p.part===g),v=k==='adj'?0:p?.state==='differs'?p.delta:p?.state==='unverified'&&num(p.book)?p.book-(p.node??0):-(x.fixed?.find(f=>f.part===g)?.usd||0)
 if(g==='rent'||!v)return v
 const idle=x.parts.idle.usd||0,on=v<0?Math.max(-idle,v):idle||!x.parts.extra.usd?v:0
 return k==='idle'?on:v-on
}
// What of one part was booked on this very day and is under no payment yet. A payout goes by the day Lium booked the money: a correction that belongs to
// an earlier day (accountDay(): fixed, again) is paid out with the day of its booking. Where the two ledgers differ it is the account's line that is paid.
export function bookedLeft(x,k,put=0){
 const v=x.parts[k],late=k==='adj'&&x.again&&v.state==='none'&&x.sure,away=awayOf(x,k),usd=v.state==='settled'||late||v.state==='none'&&away>0?(v.usd||0)+(k==='adj'?x.again||0:0)+away-put:0
 return k==='adj'?usd:Math.max(0,usd)
}
// What of it the owner may put a payment on by hand, on the page as in the service: of a part that is not verified the machines' figure as well, where
// the account has no line that says another one.
export function matchLeft(x,k,put=0){
 const v=x.parts[k],usd=(v.usd||0)+(k==='adj'?x.again||0:0)+awayOf(x,k)-put
 return v.state!=='unverified'?bookedLeft(x,k,put):k==='adj'?usd:Math.max(0,usd)
}
// What payouts can have paid of a day's adjustments: what the rent line holds comes with the rent, the account's own rows with any payout.
const adjDue=(x,rent)=>{const held=heldAdj(x),all=(x.parts.adj.usd||0)+x.again,l=(held&&rent?[all,held]:[all,x.lines?.adj]).filter(Boolean);return l.length?Math.max(...l):0}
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
 const left=(x,k)=>bookedLeft(x,k,by.get(x.day+' '+k)||0)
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
// payment yet. apart: records Lium's ledger does not name: they count as received, not as sent. A record that may be about a payout of the
// list counts in none of the sums but review ({n, usd}): the payout is there already, and whether the two are one is the owner's to say.
// Of a payout confirmed in part the rest still waits. evidence: whether any payout is on record at all; without one, sent and received are unknown, not zero.
export function stages(days,payouts,allocations,{from=null,to=null,rate=null,apart=null}={}){
 const t={rent:0,idle:0,extra:0,adj:0,booked:0,unverified:0,pending:0,pend:{rent:0,idle:0,extra:0},sent:0,received:0,paid:0,waiting:0,waits:0,fees:0,feesEst:0,matched:0,open:0,n:0,settledDays:0,evidence:false,sentEst:false,review:{n:0,usd:0}}
 const by=allocated(allocations),maybe=new Set(candidates(payouts).flatMap(c=>c.records)),rateOf=typeof rate==='function'?rate:()=>rate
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
   // A payment of a correction that belongs to an earlier day stands on the day Lium booked it, and pays that earlier day.
   if(v.state==='settled'||k==='adj'&&x.again||v.state==='none'&&num(x.pairs?.find(p=>p.part===(k==='rent'?'rent':'idle'))?.book))t.open+=(v.state==='settled'?v.usd||0:0)-(by.get(x.day+' '+k)||0)
  }
  t.open+=x.booked-PARTS.reduce((s,k)=>s+(x.parts[k].state==='settled'?x.parts[k].usd||0:0),0)
 }
 for(const p of payouts||[]){
  if(p.gone||p.status==='failed')continue
  t.evidence=true
  const when=p.sent||p.received,seen=p.received||p.sent
  if(maybe.has(p.id)){if((!from||seen>=from)&&(!to||seen<=to)){t.review.n++;t.review.usd+=p.net??p.gross??0}continue}
  const g=grossOf(p,rateOf(p))
  if(!apart?.has(p.id)&&(!from||when>=from)&&(!to||when<=to)){
   if(num(g.usd)){t.sent+=g.usd;t.sentEst||=g.est}else if(num(p.net)){t.sent+=p.net;t.sentEst=true}
   if(num(p.fee))t.fees+=p.fee
   else if(num(p.gross)&&num(p.net))t.fees+=p.gross-p.net
   else if(num(g.usd)&&num(p.net))t.feesEst+=g.usd-p.net
   t.paid+=p.source==='lium'?p.gross-p.fee:p.net??(num(g.usd)?g.usd:0)
   const rest=p.source==='lium'&&p.status==='sent'?p.net??0:restOf(p)
   if(rest!==null){t.waits++;t.waiting+=rest}
  }
  if(p.status==='received'&&num(p.net)&&(!from||seen>=from)&&(!to||seen<=to))t.received+=num(p.credit?.usd)?p.credit.usd:p.net
 }
 return t
}
// ---- Booked, sent, received: three answers about one line (owner, 2026-12-23) ----
// line: {account, day, part, host?}. Each answer stands on evidence of its own and none is worked out from another: a booked line may be
// unpaid, a payout sent may not have arrived. Whole millionths of a dollar, before the payout's fee (the fee is on the payment, once).
// given: {day, payouts, allocations, marks, at}
//   day          accountDay() of that account and day. at: when that account was read, in seconds
//   payouts      the payment records: {id, account, source, status, sent, received, gross, fee, net, tx, gone, reverses?}
//   allocations  what ties a payment to its days: [{payout, account?, day, part, usd, made}]; one payment may have many days
//   marks        marksNow()'s answer; a 'paid' mark is support's word and stands beside the payout as a note
// Returns {booked, sent, received}:
//   booked    {state, usd, why, source, at, scope}: 'booked' (in the account's ledger), 'open', 'unverified', 'none', 'unknown'
//   sent      {state, usd, left, why, source, at, days, link, payouts, undone, note}: 'sent', 'part', 'reversed', 'failed', 'unverified'
//   received  {state, usd, left, why, source, at, link, payouts}: 'received', 'part', 'unverified'
//   source    of a payout: 'lium_payout' (Lium's ledger names it), 'owner' (typed in), 'deposit' (from a wallet's or exchange's file)
//             of a receipt: 'owner' or 'deposit' (a file's line stands behind it: the payment's own, or one linked to it, creditOf()).
//             at: the newest payment's UTC day, null for a receipt whose day nobody named. days: whole days from the line's day to that one.
//             A payout confirmed in part leaves the receipt 'part', without an amount: which of its days the part paid nobody knows
//   link      linkOf(): what is tied by its amount alone ('candidate') proves nothing, so the state stays 'unverified'
//   undone    payments of the line that came back or failed. They pay nothing: the line is open to the next payment.
//   why       'account' where one host was asked for: a payout is the account's, and no share of it is given to a machine
//   note      {source: 'support', told, id, rev, said}, or null. It changes no state.
// One record given twice, and two records of one transaction, count once; a tie counts once for a payment, day and part.
const REVERSED=['reversed','returned']
export function payState(line,given){
 const q=line&&typeof line==='object'?line:{},g=given&&typeof given==='object'?given:{},rows=v=>Array.isArray(v)?v.filter(x=>x!==null&&typeof x==='object'):[]
 const p=g.day?.parts?.[q.part]??null,usd=p&&num(p.usd)?p.usd:null
 const booked=!p?{state:'unknown',usd:null,why:'',source:null}:{state:p.state==='settled'?'booked':p.state==='pending'?'open':p.state,usd,why:p.why||'',source:moneyOf(p).source||null}
 Object.assign(booked,{at:p&&num(g.at)?g.at:null,scope:'account'})
 const said=marksFor(g.marks,{...q,host:q.host??undefined}).find(m=>m.type==='paid'&&!markDoubt(m)&&m.state!=='revoked')??null
 const note=said&&{source:'support',told:num(said.told)?said.told:null,id:said.id,rev:said.rev??0,said:typeof said.source==='string'?said.source:null}
 const sent={state:'unverified',usd:null,left:null,why:'',source:null,at:null,days:null,link:'none',payouts:[],undone:[],note},received={state:'unverified',usd:null,left:null,why:'',source:null,at:null,link:'none',payouts:[]}
 if(q.host!=null)return {booked,sent:{...sent,why:'account'},received:{...received,why:'account'}}
 // The records of this account, each payment once: by its id, then by its transaction. Lium's own row stands for a transaction it names.
 const mine=x=>(x.account??null)===(q.account??null),one=new Map(),same=new Map(),byTx=new Map()
 for(const x of rows(g.payouts))if(mine(x)&&!x.gone&&!one.has(x.id))one.set(x.id,x)
 for(const x of [...one.values()].sort((x,y)=>(y.source==='lium')-(x.source==='lium'))){const tx=typeof x.tx==='string'&&x.tx?x.tx.toLowerCase():null,first=tx&&byTx.get(tx);same.set(x.id,first||x.id);if(tx&&!first)byTx.set(tx,x.id)}
 const back=new Set([...one.values()].filter(x=>x.reverses!=null).map(x=>same.get(x.reverses)??x.reverses)),ties=new Map()
 for(const l of rows(g.allocations)){
  const id=same.get(l.payout)
  if(id===undefined||l.day!==q.day||l.part!==q.part||!num(l.usd)||l.account!=null&&!mine(l))continue
  const was=ties.get(id)
  if(!was||l.made==='owner'&&was.made!=='owner')ties.set(id,{payout:id,usd:l.usd,made:l.made})
 }
 const of=id=>[...one.values()].filter(x=>same.get(x.id)===id),undone=l=>back.has(l.payout)||of(l.payout).some(x=>REVERSED.includes(x.status)),failed=l=>of(l.payout).every(x=>x.status==='failed')
 const all=[...ties.values()],dead=all.filter(l=>undone(l)||failed(l)),live=all.filter(l=>!dead.includes(l)),sum=list=>list.reduce((s,l)=>s+l.usd,0),wide=u=>Math.max(20000,Math.round(Math.abs(u)*.01))
 const put=(o,list,full,dayOn,from,fits=()=>true)=>{
  o.link=linkOf(list);o.payouts=list.map(l=>l.payout)
  const sure=list.filter(l=>l.made==='owner')
  if(!sure.length){if(o.link==='candidate')o.why='candidate';o.left=usd;return}
  o.usd=sum(sure);o.left=usd===null?null:usd-o.usd;o.state=o.left!==null&&o.left>wide(usd)?'part':full
  if(o.left!==null&&Math.abs(o.left)<=wide(usd)&&o.state===full)o.left=Math.abs(o.left)<=2?0:o.left
  const last=sure.flatMap(l=>of(l.payout).filter(fits).map(x=>({x,day:isDay(dayOn(x))?dayOn(x):''}))).sort((x,y)=>x.day<y.day?-1:x.day>y.day?1:0).at(-1)
  if(last){o.at=last.day||null;o.source=from(last.x)}
 }
 put(sent,live,'sent',x=>x.sent||x.received,x=>x.source==='lium'?'lium_payout':x.source==='manual'?'owner':'deposit')
 put(received,live.filter(l=>of(l.payout).some(x=>x.status==='received')),'received',x=>x.received,x=>x.credit?.by?.some(b=>b.kind==='statement')||!['manual','lium'].includes(x.source)?'deposit':'owner',x=>x.status==='received')
 if(received.state==='received'&&received.payouts.some(id=>of(id).some(x=>restOf(x)!==null)))Object.assign(received,{state:'part',usd:null,left:null})
 sent.undone=dead.map(l=>l.payout)
 if(sent.at&&isDay(q.day))sent.days=Math.round((startOf(sent.at)-startOf(q.day))/DAY)
 if(!live.length&&dead.length)sent.state=dead.some(undone)?'reversed':'failed'
 return {booked,sent,received}
}
// ---- Who confirmed a payout of Lium's ledger, and how much of it ----
// From the record's own events, oldest first ({kind, payout, usd, at, data}): payout_got (confirmed; rest: beside what was confirmed already),
// payout_ungot (taken back), payout_grew (the ledger's row changed since), payout_changed (put in by hand). Returns null for a payout that is
// not confirmed, else {usd, open, by}:
//   usd   what is confirmed, at most what the ledger says was sent. open: the rest, where a part is confirmed: the row grew after the word,
//         or the records linked to it come to less. A lower amount the owner typed in is no rest: it is what arrived (findings(): short).
//   by    [{kind, usd, at, day, source, records, earlier}]. kind: 'statement' (a line of a file) or 'owner' (the owner's word); these two are
//         never one. day: when it arrived, null where nobody said. records: the ids of the records linked to it.
//   earlier  confirmed before 24 December 2026 by joining a record of the same amount and day: "confirmed earlier, by amount and day". It stays
//         what it is, can be taken back, and is no proof of a transfer.
export function creditOf(p,events){
 if(p?.source!=='lium'||p.status!=='received')return null
 // least: from what on a rest is open. The owner's word is about the whole payout; records are about their own amounts, to the cent.
 const due=dueOf(p),near=10000;let by=[],least=Infinity
 for(const e of events||[]){
  if(e?.payout!==p.id)continue
  const d=e.data||{},entry={kind:d.kind||(d.source==='csv'||d.source==='wallet'?'statement':'owner'),usd:e.usd??null,at:e.at??null,day:d.day??null,source:d.source??null,records:Array.isArray(d.records)?d.records:[],earlier:false}
  if(e.kind==='payout_ungot'||e.kind==='payout_changed'&&d.status!=='received'){by=[];least=Infinity}
  else if(e.kind==='payout_grew')least=10000
  else if(e.kind==='payout_changed')by=by.length?by.map(b=>b.kind==='owner'?{...b,earlier:false}:b):[{...entry,kind:'owner',source:'manual'}]
  else if(e.kind==='payout_got'){
   // The owner's own press was kept with the day of sending and no transaction; a record that was joined brought its own.
   if(!d.kind)entry.earlier=entry.kind==='statement'||!(p.received===p.sent&&!p.tx)
   by=d.rest?[...by,entry]:[entry]
   least=!entry.records.length||d.rest&&least===Infinity?Infinity:near
  }
 }
 if(!by.length)by=[{kind:'owner',usd:p.net??null,at:null,day:null,source:null,records:[],earlier:false}]
 const usd=Math.min(num(p.net)?p.net:due,due),rest=due-usd
 return {usd,open:rest>least?rest:0,by}
}
// ---- Four questions about a payout, four answers (owner, 2026-12-24) ----
// Did Lium report it (booked)? Did the token reach the watched address (chain)? Is that transfer this payout's (whose)? Did the account that
// received it credit it (credit)? None is worked out from another. Everything is handed in as plain rows; nothing is read or kept here.
// payout: a record of Lium's ledger, with credit (creditOf()) and feed. given: {workspace, logs, links, records, provider, feed, entries}:
//   feed      the entries of Lium's payout history that go with it: [{id, date, usd, status, rail, tx, match, quarantine, left}] (quarantine: null, or
//             why the entry is in doubt). They are no income and no second payout: what was sent, its fee and its net are the ledger's. status
//             is Lium's own word, handed on as it is: no list of its values is known, so none has a meaning here and none closes anything
//   entries   all entries of that history, where the caller has them: a hash that stands on another one as well is no payout's reference
//   logs      verified transfers of USDT to a watched address, one row for a log: [{key, tx, index, units, at, state, kind, confirmed, ambiguous,
//             account, hint, source}]. state: 'detected', 'confirming', 'finalized' or 'orphaned'. kind: 'self' (an own wallet) or
//             'exchange'. confirmed: true where the owner confirmed the address for that account; ambiguous: the address changed around that
//             time. units: millionths of a USDT. No list at all (null): nothing can be read
//   links     [{id, log, payout, units, basis, undone, ambiguous}]: what of a transfer is a payout's by the owner's word. An undone link, and one
//             inside the time in which the address changed (ambiguous), counts nothing; one kept with the basis 'reference' is no word of the
//             owner's, and whether it is a reference is judged here anew each time
//   records   the owner's typed and imported records. provider: credit records an exchange gave with the owner's leave: [{payout, usd, at, state}]
// A row that names another workspace is nobody's here. The same row twice is one.
// Returns {booked, chain, whose, credit, feed, records, candidates, submitted, conflict}:
//   booked    {day, gross, fee, net, runs: 'unknown', reference}. One day of the ledger may hold several runs. reference: the hash Lium's history gives
//   chain     {state, units, usd, waiting, at, logs}: 'unavailable', 'none', 'detected', 'confirming', 'finalized', 'reversed'. Only what is this
//             payout's counts: units are the final ones, waiting the others. logs: each transfer that is or may be its, by itself
//   whose     {state, why}: 'reference' only where all of it holds: the hash comes from the one entry of Lium's history that is this payout's (match
//             'one', not in quarantine, rail usdt_eth), exactly one log of it went to a confirmed address of this account, and its amount is
//             the ledger's net to the cent, or a token amount given with its source (payout.token: {units, source}). 'owner': the owner's
//             link. 'candidate': anything less, also where only one transfer fits: why has the reasons and what is missing. 'none'
//   credit    {state, kind, kinds, usd, open, at, day, earlier, why}: 'confirmed', 'unverified' or 'none'. An own wallet is credited by a final transfer that
//             is the payout's ('chain'). An exchange is not: it needs a line of its statement ('statement'), its own record ('provider') or the
//             owner's word ('owner'). The kinds stay apart; the payout counts once, at most with its net. A pending deposit is not completed
//   submitted a hash the owner typed in: not verified, no proof. conflict: 'reversed', 'account', 'amount' or null
const HASH=/^0x[0-9a-f]{64}$/i,CENT=10000,FINAL=['detected','confirming','finalized'],low=v=>String(v??'').toLowerCase()
export function evidence(payout,given){
 const p=payout&&typeof payout==='object'?payout:{},g=given&&typeof given==='object'?given:{},ws=g.workspace??null
 const rows=(v,key,fits=()=>true)=>{const out=new Map();for(const x of Array.isArray(v)?v:[])if(x&&typeof x==='object'&&(ws===null||x.workspace==null||x.workspace===ws)&&fits(x)&&!out.has(key(x)))out.set(key(x),x);return [...out.values()]}
 const lium=p.source==='lium',due=dueOf(p)??0,whole=v=>Number.isSafeInteger(v)&&v>0,foreign=l=>l.account!=null&&p.account!=null&&l.account!==p.account
 const logs=rows(g.logs,l=>l.key,l=>typeof l.key==='string'&&whole(l.units)),at=new Map(logs.map(l=>[l.key,l])),links=rows(g.links,l=>l.id??JSON.stringify([l.log,l.payout]),l=>!l.undone&&!l.ambiguous&&!(l.basis==='reference'&&l.payout===p.id)&&whole(l.units)&&at.has(l.log))
 const feed=rows(g.feed??p.feed,e=>e.id),named=feed.filter(e=>e.match==='one'),ref=lium&&named.length===1&&!named[0].quarantine&&named[0].rail==='usdt_eth'&&HASH.test(named[0].tx??'')?low(named[0].tx):null
 // The links of a transfer never hold more than it: the first ones are served first.
 const put=new Map(),mine=[],why=[],conflicts=new Set()
 for(const l of links){
  const log=at.get(l.log),had=put.get(l.log)||0,units=Math.min(l.units,Math.max(0,log.units-had))
  put.set(l.log,had+units)
  if(l.payout!==p.id)continue
  if(units<l.units)conflicts.add('amount')
  mine.push({log,units,usd:units,by:'owner'})
 }
 const hit=ref?logs.filter(l=>low(l.tx)===ref&&l.state!=='orphaned'&&!foreign(l)):[]
 if(hit.length>1)why.push('several-logs')
 else if(hit.length){
  const l=hit[0],token=p.token&&Number.isSafeInteger(p.token.units)&&typeof p.token.source==='string'&&p.token.source!==''?p.token.units:null,fits=Math.abs(l.units-due)<=CENT||l.units===token
  if(!fits){why.push(Math.abs(l.units-p.gross)<=CENT?'gross':'other-amount');conflicts.add('amount')}
  if(l.confirmed!==true||l.ambiguous)why.push('address')
  if(rows(g.entries,e=>e.id).some(e=>e.id!==named[0].id&&low(e.tx)===ref))why.push('shared-hash')
  if(put.has(l.key)&&!mine.some(m=>m.log===l))why.push('linked-elsewhere')
  if(!why.length&&!mine.length){mine.push({log:l,units:l.units,usd:due,by:'reference'});put.set(l.key,l.units)}
 }
 if(mine.some(m=>m.log.state==='orphaned'))conflicts.add('reversed')
 if(mine.some(m=>foreign(m.log)))conflicts.add('account')
 const live=mine.filter(m=>FINAL.includes(m.log.state)&&!foreign(m.log)&&m.units>0),done=live.filter(m=>m.log.state==='finalized'),sum=(l,k)=>l.reduce((s,m)=>s+m[k],0)
 if(sum(live,'usd')>due+CENT)conflicts.add('amount')
 // What is left of it: the transfers that may be this, with their reasons.
 const rest=due-sum(live,'usd'),near=l=>num(l.at)&&isDay(p.sent)?(startOf(dayOf(l.at))-startOf(p.sent))/DAY:null,free=lium&&rest>CENT?logs.filter(l=>FINAL.includes(l.state)&&!foreign(l)&&!mine.some(m=>m.log===l)&&l.units>(put.get(l.key)||0)):[]
 const close=free.filter(l=>near(l)!==null&&near(l)>=-1&&near(l)<=7),sums=sumsTo(close.filter(l=>l.units<rest-CENT).map(l=>({l,usd:l.units})),rest)?.map(x=>x.l)??[]
 const maybe=free.map(l=>{
  const off=Math.abs(l.units-rest),r=[...(HASH.test(p.tx??'')&&low(l.tx)===low(p.tx)?['submitted']:[]),...(feed.some(e=>e.tx&&low(e.tx)===low(l.tx))?['lium-hash']:[])],size=off<=CENT?'amount':off<=rest*.01?'near-amount':sums.includes(l)?'sum':null
  return {l,why:[...r,...(size?[size]:[]),...(close.includes(l)&&(size||r.length)?['day']:[])],fits:r.length>0||size!==null&&close.includes(l)}
 }).filter(x=>x.fits)
 const show=(l,linked,units)=>({key:l.key,tx:l.tx??null,index:l.index??null,at:l.at??null,units:l.units,state:l.state,kind:l.kind??null,hint:l.hint??null,source:l.source??null,linked,counted:units,link:txLink(l)})
 const state=!Array.isArray(g.logs)?'unavailable':live.length?FINAL[Math.min(...live.map(m=>FINAL.indexOf(m.log.state)))]:mine.some(m=>m.log.state==='orphaned')?'reversed':'none'
 const chain={state,units:state==='unavailable'?null:sum(done,'units'),usd:Math.min(due,sum(done,'usd')),waiting:sum(live,'units')-sum(done,'units'),at:live.map(m=>m.log.at).filter(num).sort((a,b)=>a-b).at(-1)??null,logs:[...mine.map(m=>show(m.log,true,live.includes(m)?m.units:0)),...maybe.map(x=>show(x.l,false,0))]}
 const whose=live.length||mine.length?{state:mine.every(m=>m.by==='reference')?'reference':'owner',why:mine.every(m=>m.by==='reference')?['hash','address','amount']:['link']}:maybe.length||hit.length?{state:'candidate',why:[...new Set([...why,...maybe.flatMap(x=>x.why)])]}:{state:'none',why:[]}
 // The owner's records: those linked to it, and those that may be about it.
 const own=new Set((p.credit?.by||[]).flatMap(b=>b.records||[])),list=rows(g.records,r=>r.id,r=>r.id!==p.id&&r.source!=='lium'&&r.gone!==1),loose=list.filter(r=>!own.has(r.id)),asks=lium&&(restOf(p)!==null||!(p.credit?.by||[]).some(b=>b.earlier||b.records?.length)),pay=ref&&!p.tx?{...p,tx:ref}:p
 const about=new Map(asks?[...pairUp(loose,[pay]).filter(x=>x.rows.length>1).flatMap(x=>x.rows.map(i=>[loose[i].id,x.why])),...loose.flatMap(r=>pairUp([r],[pay]).map(x=>[r.id,x.why]))]:[])
 const records=list.filter(r=>own.has(r.id)||about.has(r.id)).map(r=>({id:r.id,source:r.source,at:r.received||r.sent||null,usd:r.net??r.gross??null,done:r.status==='received',linked:own.has(r.id),why:own.has(r.id)?['link']:about.get(r.id)}))
 // Who says it was credited, each kind by itself.
 const paid=rows(g.provider,x=>x.id??JSON.stringify([x.payout,x.usd,x.at]),x=>x.payout===p.id&&whole(x.usd)),kinds=[],held=done.filter(m=>m.log.kind==='self')
 if(p.status!=='failed'){
  if(held.length)kinds.push({kind:'chain',usd:Math.min(due,sum(held,'usd')),at:chain.at,day:null,source:'chain',earlier:false})
  const full=paid.filter(x=>x.state==='completed')
  if(full.length)kinds.push({kind:'provider',usd:Math.min(due,sum(full,'usd')),at:full.map(x=>x.at).filter(num).at(-1)??null,day:null,source:'provider',earlier:false})
  if(p.status==='received')for(const b of p.credit?.by||[{kind:p.source==='csv'||p.source==='wallet'?'statement':'owner',usd:p.net,at:null,day:p.received??null,source:p.source,earlier:false}])kinds.push({kind:b.kind,usd:b.usd,at:b.at??null,day:b.day??null,source:b.source??null,earlier:b.earlier===true})
 }
 const word=p.status==='received'?Math.min(due,p.credit?.usd??p.net??due):0,by=k=>kinds.find(x=>x.kind===k),best=by('chain')??by('provider')??by('statement')??by('owner')??null,usd=Math.min(due,Math.max(0,word,by('chain')?.usd??0,by('provider')?.usd??0)),open=due-usd
 const credit={state:usd>0?'confirmed':p.status!=='failed'&&(live.length||paid.length)?'unverified':'none',kind:usd>0?best?.kind??null:null,kinds,usd,open:open<=CENT||usd>0&&usd===word&&p.status==='received'&&restOf(p)===null?0:open,at:best?.at??null,day:best?.day??null,earlier:kinds.length>0&&kinds.every(k=>k.earlier),
  why:[...(live.some(m=>m.log.kind!=='self')&&!kinds.length?['exchange']:[]),...(live.length>done.length?['not-final']:[]),...(paid.some(x=>x.state!=='completed')?['pending']:[])]}
 return {booked:{day:p.sent??null,gross:p.gross??null,fee:p.fee??null,net:lium?due:p.net??null,runs:'unknown',reference:ref},chain,whose,credit,feed:feed.map(({workspace,...e})=>e),records,
  candidates:maybe.map(x=>({key:x.l.key,units:x.l.units,at:x.l.at??null,why:x.why})),submitted:HASH.test(p.tx??'')?p.tx:null,conflict:['reversed','account','amount'].find(c=>conflicts.has(c))??null}
}
// The stages of a list of payouts, [{payout, evidence}]: {sent, fees, chain, credited, review, left, n}. Each is a stage of the same money, so they are
// never added to one another. Only payouts of Lium's ledger count, each once: sent is their net, chain what is final and theirs, credited
// what is confirmed, by whatever proof and at most the net, left the rest of sent, review the rest of those with something to look at
// (a candidate, a record not linked, a transfer to an exchange, a conflict). n: how many payouts each of them is of. One transfer that is the
// reference of two payouts is counted for the first of them alone.
export function receiptTotals(list){
 const t={sent:0,fees:0,chain:0,credited:0,review:0,left:0,n:{payouts:0,chain:0,credited:0,review:0}},seen=new Set(),used=new Set()
 for(const {payout:p,evidence:e} of Array.isArray(list)?list:[]){
  if(p?.source!=='lium'||p.gone||p.status==='failed'||!e||seen.has(p.id))continue
  seen.add(p.id)
  const key=e.whose.state==='reference'?e.chain.logs.find(l=>l.linked)?.key:null,twice=!!key&&used.has(key),onChain=twice?0:e.chain.usd
  if(key)used.add(key)
  const due=dueOf(p)??0,got=Math.min(due,twice?Math.max(0,...e.credit.kinds.filter(k=>k.kind!=='chain').map(k=>k.usd)):e.credit.usd),open=twice||e.credit.open>0?due-got:0
  t.n.payouts++;t.sent+=due;t.fees+=p.fee??0;t.chain+=onChain;t.credited+=got;t.left+=due-got
  if(onChain>0)t.n.chain++
  if(got>0)t.n.credited++
  if(open>0&&(twice||e.candidates.length||e.records.some(r=>!r.linked)||e.credit.state==='unverified'||e.conflict)){t.n.review++;t.review+=open}
 }
 return t
}
// Which payouts the owner may confirm in one go, and which are left out of it: {ok: [id], out: [{id, why}]}. why: 'failed', 'confirmed' (already, in
// full), or what speaks against it: 'reversed', 'account', 'amount' (on the chain it is another amount).
export function confirmable(list){
 const ok=[],out=[]
 for(const {payout:p,evidence:e} of Array.isArray(list)?list:[]){
  if(p?.source!=='lium'||p.gone)continue
  const why=p.status==='failed'?'failed':e?.credit.state==='confirmed'&&e.credit.open===0?'confirmed':e?.conflict??(e?.chain.usd>0&&Math.abs(e.chain.usd-dueOf(p))>CENT?'amount':null)
  if(why)out.push({id:p.id,why});else ok.push(p.id)
 }
 return {ok,out}
}
// The address of a verified transfer at the one explorer that is linked to, or null: for its 32-byte hash alone. The id of a statement or of
// an exchange is no hash and never becomes a link.
export const txLink=log=>log&&FINAL.includes(log.state)&&typeof log.tx==='string'&&HASH.test(log.tx)?'https://etherscan.io/tx/'+log.tx:null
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
 // One that waits because the day settles is no question yet. Of any other that waits, the figures are said as what they are: the last ones read.
 for(const f of list.filter(f=>f.type==='differs'&&!(f.state==='awaiting'&&['settling','today'].includes(f.why)))){
  const what=f.part==='rent'?'rental earnings':'rewards (idle pay and rented extra together)',was=f.state==='awaiting'
  out.push(`For ${enDay(f.day)} (UTC), the account ledger ${was?'showed':'shows'} ${enMoney(f.book)} of ${what}, ${f.why==='twice'?`the same as my nodes, and a correction of ${enMoney(f.usd)} for that day as well.`:`while my nodes ${was?'added':'add'} up to ${enMoney(f.node)}${was?`, when I last read both${num(f.seen)?` on ${enDay(dayOf(f.seen))} (UTC)`:''}`:''}.`}\nCould you please tell me which figure is correct?`)
 }
 for(const f of list.filter(f=>f.type==='unseen'||f.type==='failed')){
  const p=payouts.find(x=>x.id===f.payout)
  out.push(`A payout of ${enMoney(f.usd)} dated ${enDay(f.day)}${p?.tx?` (transaction ${p.tx})`:''} ${f.type==='failed'?'is marked as failed on my side':'has not arrived on my side yet'}.\nCould you please confirm its status?`)
 }
 return out.length?['Hi Lium team,',...out,'Thank you!'].join('\n\n'):''
}
// ---- Hours without validator reports: how much of a day is covered ----
// Known hours without validator reports, as Lium has told them: [{from, to, ...}] in Unix seconds, each from its first second up to and
// without its last (half-open). They say that readings are missing. They do not say that nothing was earned, that the machine was at
// fault, that every GPU was idle then, or what Lium pays: for the hours of 16 and 17 December 2026 it did pay.
// The same hours told twice are the same hours: laid together, oldest first, as {from, to} alone.
export function gapsMerged(gaps){
 const out=[]
 for(const g of (Array.isArray(gaps)?gaps:[]).filter(g=>g&&num(g.from)&&num(g.to)&&g.from<g.to).map(({from,to})=>({from,to})).sort((x,y)=>x.from-y.from||x.to-y.to)){
  const last=out.at(-1)
  if(last&&g.from<=last.to)last.to=Math.max(last.to,g.to);else out.push(g)
 }
 return out
}
const shared=(list,from,to)=>list.reduce((s,g)=>s+Math.max(0,Math.min(g.to,to)-Math.max(g.from,from)),0)
// The seconds of a UTC day in them, each second once.
export const gapIn=(d,gaps)=>shared(gapsMerged(gaps),startOf(d),startOf(d)+DAY)
// One UTC day of one machine or one GPU against those hours: {day, missing, idle, touched, least, most, reported, rate, why}, in seconds.
//   runs      its idle stretches, [{from, to}] or [[from, to]]: with them everything here is counted, not guessed
//   idle      its idle seconds of the day, where the stretches are not on record
//   carry     a note says that the day's booking and the next day's hours do not belong together (carryOf())
//   missing   the day's seconds without reports. touched: the idle ones of them; null where only the bounds are known (least, most)
//   reported  the idle seconds with reports. rate: whether a rate may be worked out from the day at all. why not: 'coverage' (idle time
//             in the missing hours, or not known to be outside them, or a carry-over), 'idle-time' (no idle time on record)
export function dayCoverage(day,gaps,{idle=null,runs=null,carry=false}={}){
 const from=startOf(day),to=from+DAY,list=gapsMerged(gaps),missing=shared(list,from,to)
 const stood=Array.isArray(runs)?gapsMerged(runs.map(r=>Array.isArray(r)?{from:r[0],to:r[1]}:r)).map(r=>({from:Math.max(r.from,from),to:Math.min(r.to,to)})).filter(r=>r.from<r.to):null
 const secs=stood?shared(stood,from,to):num(idle)&&idle>=0?Math.min(idle,DAY):null
 const least=stood?stood.reduce((s,r)=>s+shared(list,r.from,r.to),0):secs===null?0:Math.max(0,secs+missing-DAY),most=stood?least:secs===null?missing:Math.min(secs,missing)
 const touched=least===most?least:null,why=touched!==0||carry?'coverage':secs===null?'idle-time':null
 return {day,missing,idle:secs,touched,least,most,reported:touched===null||secs===null?null:secs-touched,rate:why===null,why}
}
// What an open day may come to by the hours that have reports: {usd, secs, unknown, unknownUsd}. cov: dayCoverage(); perHour: the usual
// pay of an idle hour. unknown: the idle seconds without reports, whose amount is not known: it is not zero and not estimated, so
// unknownUsd is always null. usd null: nothing to go by.
export function estimateOpen(cov,perHour){
 const secs=cov?.reported??null
 return {usd:secs!==null&&num(perHour)&&perHour>=0?Math.round(perHour*secs/HOUR):null,secs,unknown:cov?.touched??null,unknownUsd:null}
}
// What a day's idle pay came to beside what its idle hours usually earn: rate in micro-dollars per idle hour, from settled days
// that are covered in full. An estimate for reading, never a sum anyone owes. null where there is nothing to go by.
export function shortfall(idleUsd,idleHours,rate){
 if(!num(idleUsd)||!num(idleHours)||!num(rate)||idleHours<=0||rate<=0)return null
 const usual=Math.round(idleHours*rate),less=usual-idleUsd
 return less>=100000&&less>=usual*.1?{usual,less}:null
}
// A difference to a reference, taken apart: {reference, booked, gap, named, rest, approx: true}, whole millionths of a dollar. given: {reference,
// booked, named: [{cause, usd, approx?, source?, told?}]}: named, the parts of the difference somebody with standing gave a cause for, for this
// very day and machine. rest is what is left by arithmetic: not explained, or a matter of the booking. It is nobody's claim and enters no
// total, no wait, no fee and no forecast. What is not known is null: without a reference gap and rest, without a named part named and rest.
export function gapParts(given){
 const x=given&&typeof given==='object'?given:{},of=v=>Number.isSafeInteger(v)&&v>=0?v:null,reference=of(x.reference),booked=of(x.booked),gap=reference===null||booked===null?null:reference-booked
 const list=(Array.isArray(x.named)?x.named:[]).filter(n=>n&&of(n.usd)!==null).map(n=>({cause:typeof n.cause==='string'?n.cause:'unknown',usd:n.usd,approx:n.approx!==false,source:typeof n.source==='string'?n.source:null,told:num(n.told)?n.told:null}))
 const named=list.length&&list.length===x.named.length?list:null
 return {reference,booked,gap,named,rest:gap===null||named===null?null:Math.max(0,gap-named.reduce((s,n)=>s+n.usd,0)),approx:true}
}
// ---- Idle pay per idle hour against the same machine's own settled days (owner, 2026-12-22) ----
// A day's idle pay is judged by its rate: Lium's own figure over the idle hours, beside the same machine's settled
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
// reports; carry: true where the day's booking holds hours of the next day, or the next day's hours were booked with it (carryOf()). In both
// the amount and the hours do not belong together, so the day has no rate at all: not over all its hours and not over the reported ones
// (reason 'coverage'). It is no part of any usual rate and no day-after that decides with a low one, and is counted (base.uncovered).
// settled: true only where every source says so (the node and the account's ledger); anything else is not settled. A final zero comes as pay 0 with settled true. over: seconds since the day ended. mining: the machine ran
// the owner's own pool that day, so its idle time was not Lium's to pay. odd: a day Lium itself declared wrong account-wide.
// tier: the rental tier that day, as a word: days of another tier are never compared. guess: the idle time was not on record in full.
const idleSecs=d=>num(d.secs)&&d.secs>=0?d.secs:null
const uncovered=d=>d.blind>0||d.carry===true
// Micro-dollars per idle hour, from the raw amount and the raw seconds. null: no figure, too little idle time to say, or a day that is
// not covered. Arithmetic only: it does not ask whether the day is settled, so for a day that is not, nobody should ask it.
export function idleRate(d,rule=IDLE){
 const secs=d?idleSecs(d):null
 return d&&!d.mining&&!uncovered(d)&&d.basis!=='mixed'&&num(d.pay)&&d.pay>=0&&secs!==null&&secs>=rule.see*HOUR?d.pay*HOUR/secs:null
}
const sameTier=(a,b)=>(a.tier??null)===(b.tier??null)
// Days that may be compared at all: of one tier, and booked on one basis (basisKey()). A rate from before the change of 24 December 2026 is
// no measure for a day after it, nor the other way round. A hotkey account's days ('other') are all of one kind.
const alike=(a,b)=>sameTier(a,b)&&basisKey(a)===basisKey(b)
// What a comparison rests on: how many days, the first and the last of them, the lowest and the highest of their rates.
const restsOn=(list,rule)=>{const r=list.map(x=>idleRate(x,rule));return {n:list.length,from:list[0]?.day??null,to:list.at(-1)?.day??null,low:r.length?Math.min(...r):null,high:r.length?Math.max(...r):null}}
// A day the usual rate may be worked out from: settled and over, nothing known to be wrong with it.
const idleFit=(d,rule)=>d.settled===true&&!d.today&&!d.mining&&!d.odd&&idleRate(d,rule)!==null
// The usual rate for days[k], from the days before it: {rate, how, n, m7, m14, m30, last, prev, moved}.
//  how 'median': the median of the newest `base` fitting days of the last `far`, `days` of them or more.
//      'last':   fewer than that: the newest fitting day alone (low confidence).
//      null:     nothing to go by. A day that still settles is never gone by.
//  m7 is that median whatever n is; m14 and m30 are the medians of the fitting days of the last 14 and 30 days.
//  prev: the newest earlier settled day with a rate: what "against the day before" is measured by.
//  moved: there are earlier days in another tier, so the usual rate started over.
//  on:    what the usual rate rests on: {n, from, to, low, high}, its days, the first and the last of them, the lowest and highest rate.
//         on14 and on30: the same of m14 and m30.
//  other: the earlier days that have a rate and were booked on another basis (there only where there are any): the rate started over there.
//  left:  with `out` only: the days of the last `far` that had a rate to compare with and were left out.
//  uncovered: the settled days of the last `far` in its tier that have no rate because of missing reports or a carry-over; there only
//         where there are any.
export function idleBase(days,k,rule=IDLE,out=null){
 const d=days[k],skip=outSet(out),from=n=>shift(d.day,-n),old=days.filter(x=>x.day<d.day&&x.day>=from(rule.far)).sort((a,b)=>a.day<b.day?-1:1)
 const rated=x=>alike(x,d)&&x.settled===true&&!x.today&&!x.odd&&idleRate(x,rule)!==null,kept=skip?old.filter(x=>!skip.has(x.day)):old
 const fit=kept.filter(x=>alike(x,d)&&idleFit(x,rule)),rates=list=>list.map(x=>idleRate(x,rule)),newest=fit.slice(-rule.base)
 const face=x=>x?{day:x.day,rate:idleRate(x,rule),secs:idleSecs(x),pay:x.pay,settled:true}:null
 const prev=face(kept.filter(rated).at(-1)),last=face(fit.at(-1))
 const m7=median(rates(newest)),m14=median(rates(fit.filter(x=>x.day>=from(14)))),m30=median(rates(fit))
 const how=newest.length>=rule.days&&m7>0?'median':last&&last.rate>0?'last':null,gone=old.filter(x=>alike(x,d)&&x.settled===true&&!x.today&&!x.mining&&uncovered(x)).length,since=n=>fit.filter(x=>x.day>=from(n)),other=old.filter(x=>sameTier(x,d)&&!alike(x,d)&&x.settled===true&&!x.today&&!x.odd&&idleRate(x,rule)!==null).length
 return {rate:how==='median'?m7:how==='last'?last.rate:null,how,n:newest.length,m7,m14,m30,last,prev,moved:old.some(x=>!sameTier(x,d)),
  on:restsOn(how==='last'?fit.slice(-1):newest,rule),on14:restsOn(since(14),rule),on30:restsOn(fit,rule),...(other&&{other}),
  ...(gone&&{uncovered:gone}),
  ...(skip&&{left:old.filter(x=>skip.has(x.day)&&rated(x)).length})}
}
const EPS=1e-9
const idleLevel=(c,rule)=>c<=-rule.major+EPS?'major':c<=-rule.warn+EPS?'warning':c<=-rule.watch+EPS?'watch':c>=rule.high-EPS?'high':'normal'
const under=l=>l==='watch'||l==='warning'||l==='major'
// What days[k] comes to. {day, pay, secs, hours, rate, settled, base, change, vs, level, kind, state, expected, less, low, notice, why}:
//  kind   'open' (the day is not over, or only just), 'mining', 'unpaid' (Lium has no figure yet; settled tells whether one can still
//         come), 'settling' (not settled in every source: pay is the part Lium shows now, which may be a provisional zero),
//         'coverage' (settled, but part of its idle time has no validator reports, or its booking and its hours are not of one day:
//         the amount stands, nothing is worked out from it), 'mixed' (its work was booked on two bases), 'unknown' (the idle time is not known), 'short' (too little idle time),
//         'new' (nothing to compare with), 'zero' (settled with no idle reward), 'low', 'high', 'ok'
//  level  'normal', 'watch', 'warning', 'major', 'high'; null where nothing can be said
//  state  'none' (nothing to say), 'normal', 'monitoring' (a little under, or under with too little to go by: watched),
//         'awaiting' (settled and low, but the day after it still settles), 'confirmed' (settled, a usual rate from enough days, idle
//         time enough and on record in full, and low with the day after added as well)
//  change the rate against the usual rate, a fraction (-0.8: 80% under). vs: against the day before, where both have a rate.
//  expected, less: what the idle hours come to at the usual rate, and that less the pay. An estimate for reading only.
//  low    confidence is low: a usual rate from one day, idle time not on record in full, a short day
//  notice the day is worth telling the owner unasked: confirmed, 30% under or more, and not known to be booked wrongly
//  why    [{k, sure}], what is known about it: 'settling', 'coverage' (hours without validator reports, or a carry-over: the day has
//         no rate), 'tier' (the tier changed, so there is little to compare with), 'basis' (Lium's basis changed, the same), 'shifted' (the day after carries the rest),
//         'level' (the day before was as low and is settled: the rate itself may have changed), 'unknown'. sure: a fact on
//         record; else no more than a possible reason.
// Lium pays idle time by verification cycle, so idle that ends near the end of a UTC day is partly paid on the next day: a
// settled day is called low only with the next day added (the rate of the two together), and waits while that day still settles.
// leave: the days left out (`out`, above). left: the usual rate's own count, 0 where the day has none. A low day whose next day is left out
// cannot be told with it: it is watched ('monitoring'), never confirmed. The same where that day has no figure, no full idle time of its
// own, or is not covered. A day whose next day is booked on another basis is told without it, and so is never confirmed either.
export function idleJudge(days,k,rule=IDLE,leave=null){
 const skip=outSet(leave),d=days[k],secs=idleSecs(d),hours=secs===null?null:secs/HOUR,settled=d.settled===true&&!d.today,rate=settled?idleRate(d,rule):null,wrong=x=>!!x.odd||!!skip?.has(x.day)
 const out={day:d.day,pay:num(d.pay)&&d.pay>=0?d.pay:null,secs,hours,rate,settled,base:null,change:null,vs:null,level:null,kind:'ok',state:'none',expected:null,less:null,low:false,notice:false,why:[],...(skip&&{left:0})}
 if(d.today||num(d.over)&&d.over<(settled?0:rule.rest*HOUR))return {...out,kind:'open'}
 if(d.mining)return {...out,kind:'mining',why:[{k:'mining',sure:true}]}
 if(out.pay===null)return {...out,kind:'unpaid',why:settled?[]:[{k:'settling',sure:true}]}
 if(!settled)return {...out,kind:'settling',why:[{k:'settling',sure:true},...(uncovered(d)?[{k:'coverage',sure:true}]:[])]}
 if(uncovered(d))return {...out,kind:'coverage',why:[{k:'coverage',sure:true}]}
 if(d.basis==='mixed')return {...out,kind:'mixed',why:[{k:'mixed',sure:true}]}
 if(secs===null)return {...out,kind:'unknown'}
 if(rate===null)return {...out,kind:'short'}
 const base=idleBase(days,k,rule,skip),why=[]
 out.base=base
 if(skip)out.left=base.left
 if(base.prev&&base.prev.rate>0)out.vs=(rate-base.prev.rate)/base.prev.rate
 if(base.moved&&base.how!=='median')why.push({k:'tier',sure:true})
 if(base.other&&base.how!=='median')why.push({k:'basis',sure:true})
 const zero=d.pay===0
 if(!base.how)return zero?{...out,kind:'zero',state:'monitoring',low:true,why:[...why,{k:'unknown',sure:false}]}:{...out,kind:'new',why}
 const change=(rate-base.rate)/base.rate,low=base.how!=='median'||!!d.guess||hours<rule.raise
 let level=idleLevel(change,rule),state=level==='normal'?'normal':level!=='watch'&&(level==='high'?base.how==='median':!low)?'confirmed':'monitoring'
 if(under(level)){
  // The day after decides with it: while that one is open nothing is final; once it has settled the two are judged together.
  const next=days.find(x=>x.day===shift(d.day,1)),ns=next&&!next.mining?idleSecs(next):null
  if(next?basisKey(next)!==basisKey(d):basisKey({day:shift(d.day,1),basis:d.basis==='other'?'other':null})!==basisKey(d)){if(state==='confirmed')state='monitoring'}
  else if(!next||next.today||next.settled!==true){if(state==='confirmed')state='awaiting'}
  else if(wrong(next)||next.guess||uncovered(next)||!(num(next.pay)&&next.pay>=0)||ns===null){if(state==='confirmed')state='monitoring'}
  else if(!under(idleLevel(((d.pay+next.pay)*HOUR/(secs+ns)-base.rate)/base.rate,rule))){level='normal';state='normal';why.push({k:'shifted',sure:true})}
 }
 if(under(level)){
  const p=base.how==='median'&&base.prev?idleLevel((base.prev.rate-base.rate)/base.rate,rule):null
  if(p==='warning'||p==='major')why.push({k:'level',sure:false})
  if(!why.some(w=>w.k==='tier'||w.k==='basis'||w.k==='level'))why.push({k:'unknown',sure:false})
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
//             this very day and part ('announced'); or the day left the account's open list with no booked line ('unbooked')
//   check     not booked and the day Lium named for it is over ('overdue'); Lium named none and the dashboard's own hours for a reminder
//             are over ('aged'); off the account's open list with no booked line and either of the two ('dropped'); or the account and the
//             nodes have different final amounts ('differs')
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
//   watch time, the day Lium named, the hours for a reminder) counts only once a reading was taken after it: the day may have been booked
//   since the last one. So nothing is told between two readings and taken back when the second one stays away.
// rules: the owner's hours; `long` is the watch time, `check` is when rent is to be looked at and `alert` when a reward is, where Lium
//   named no day. They are a reminder: they date nothing and close nothing. An hour that is no number is RULES' own.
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
//   parts     [{part, usd, state, held, expected, by, overdue, aged, delay}]. state: 'settling', 'left' (off the open list with no booked line),
//             'settled', 'unverified', 'none'. held: the item waits for this part. A rented extra of zero, or without a figure, is never held.
//   expected  the UTC day Lium named for the booking (delay is the announcement), by: 'lium'. Both null where it named none, and once a line
//             of the day is booked: a booking ends every prediction. The item's own is the earliest of its parts'. No day is ever worked
//             out here. host: the one host that day was said of, null for the whole account.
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
// A state of partState() in the words of an item. Hours without reports leave a day open until a ledger answers, whatever the node says.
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
    // Told of before, off the account's open list, and the ledger has no line for it: it left the list, no more is known.
    // A ledger row of an unknown kind that fits the amount is such a line, and so is a correction that was linked to the day and closes it. Rows older than a month are no longer read one by one.
    const past=was.has(JSON.stringify([id,f.day,g])),paid=line>0||!!a?.fixed?.has(f.day+' '+g)||f.other>0&&near(f.other,addUp(parts.map(p=>p.usd))??0)
    const lost=past&&a&&!paid&&!f.today&&!parts.some(p=>p.held)&&f.day>=shift(dayOf(read),-30)?parts.filter(p=>p.state==='settled'&&p.usd>0):[]
    for(const p of lost){p.held=true;p.state='left'}
    const open=parts.filter(p=>p.held),age=f.age,hour=ageOf(f.day,read)
    if(!open.length&&!wrong&&!past)continue
    const told=on(f.day).filter(d=>d.account==null||d.account===id),over=d=>!f.today&&read>=startOf(d)+DAY
    // A booked line ends the wait for the date, unless the account itself still lists the day. No amount is no reason to ask.
    const asks=p=>!(line>0&&!f.listed[g])&&!still&&!p.quiet&&(p.usd!==0||!!p.blank),due=(p,by=p.expected)=>asks(p)&&!!by&&over(by)
    // The dashboard's own reminder, where Lium named no day: by its hours alone, and never called overdue.
    const aged=p=>asks(p)&&!p.expected&&hour>=(p.part==='rent'?hours.check:hours.alert)
    for(const p of open){
     const about=told.filter(d=>d.part===p.part),wide=pick(about.filter(d=>d.host==null)),own=x=>x.part===p.part&&waits(x)&&(x.usd>0||x.usd===null&&x.part!=='extra')
     const inside=f.hosts.filter(h=>h.parts.some(own)),names=new Set((inside.length?inside.map(h=>h.host):about.map(d=>d.host)).filter(h=>h!=null))
     // One announcement for each single host that one names, as far as that host waits for this part.
     const named=about.length?[...names].map(h=>pick(about.filter(d=>d.host===h))).filter(Boolean):[]
     for(const h of inside){const x=h.parts.find(own);expect(x,named.find(d=>d.host===h.host)??wide,line>0);x.held=true;x.overdue=due(x);x.aged=aged(x)}
     // Together they stand for the whole part only when they cover every host that waits for it.
     const rest=p.usd===null||(addUp(inside.map(h=>h.parts.find(own).usd))??0)+5000>=p.usd
     const all=named.length>0&&(inside.length?rest&&named.length===inside.length:named.length>=(f.nodes||Infinity))&&named.every(d=>isDay(d.expected))
     expect(p,all?named.reduce((x,y)=>y.expected>x.expected?y:x):wide,line>0)
     p.told=!!wide||named.length>0
     p.overdue=due(p);p.aged=aged(p)
     // Over for one host only: the part goes by that host's day, and says of whom it was said.
     const late=p.overdue||line>0?null:named.filter(d=>isDay(d.expected)&&due(p,d.expected)).reduce((x,y)=>x===null||y.expected<x.expected?y:x,null)
     if(late){expect(p,late);p.overdue=true;p.aged=false}
    }
    const reasons=[],add=(k,yes)=>{if(yes)reasons.push(k)}
    let stage=null
    if(open.length&&f.today){stage='waiting';reasons.push('today')}
    else if(open.length&&still){stage='waiting';reasons.push('no_idle')}
    else if(open.length||wrong){
     // One that left the list is to be checked once its time is over, like any other. Until then it is delayed.
     const off=open.filter(p=>p.state==='left'),gone=off.some(p=>p.overdue||p.aged)
     add('dropped',gone);add('overdue',open.some(p=>p.overdue));add('aged',!gone&&open.some(p=>p.aged));add('differs',!!wrong)
     stage=reasons.length?'check':'waiting'
     add('unbooked',off.length&&!gone);add('announced',open.some(p=>p.told));add('later',open.length&&last>f.day);add('long',open.length&&hour>=hours.long)
     if(stage==='waiting'&&reasons.length)stage='delayed'
     add('node_settled',g==='idle'&&open.length&&f.conflict);add('node_open',g==='idle'&&open.length&&a&&!f.listed.idle&&f.node);add('part_booked',open.length&&line>0)
    }else if(past&&paid){stage='resolved';reasons.push('booked')}
    if(!stage)continue
    const inside=f.hosts.map(h=>{const own=h.parts.filter(p=>groupOf(p.part)===g),set=open.length?own.filter(waits):own;return {host:h.host,at:h.at,usd:addUp(set.map(p=>p.usd)),parts:own}}).filter(h=>h.parts.some(p=>waits(p)||p.usd>0))
    const first=open.filter(p=>p.expected).sort((x,y)=>x.expected<y.expected?-1:x.expected>y.expected?1:0)[0]??null,key=stage+':'+g+':'+f.day
    items.push({key,mark:(id??'')+' '+key,account:id,day:f.day,part:g,stage,reason:reasons[0]??null,reasons,
     usd:open.length?addUp(open.map(p=>p.usd)):wrong?wrong.node:line??addUp(parts.map(p=>p.usd)),noFigure:open.filter(p=>p.usd===null||p.blank).map(p=>p.part),
     extra:parts.some(p=>p.part==='extra'&&p.usd>0&&(p.held||!open.length)),parts:parts.map(({told,blank,quiet,...p})=>p),expected:first?.expected??null,by:first?.by??null,host:first?.by==='lium'?first.delay?.host??null:null,booked:line,node:wrong?.node??null,book:wrong?.book??null,
     after:open.length&&last>f.day?last:null,age:Math.floor(age),at:a?a.at:f.at,from:a?'account':'hosts',hosts:inside,hostUsd:addUp(inside.map(h=>h.usd))})
   }
  }
 }
 return items.sort((x,y)=>x.day<y.day?-1:x.day>y.day?1:0)
}
// The day Lium named for the booking of a part, and that it was Lium. booked: a line of the day is there, which ends the prediction.
function expect(p,delay,booked=false){
 const named=!booked&&delay&&isDay(delay.expected)?delay.expected:null
 p.delay=delay
 p.expected=named
 p.by=named?'lium':null
}
// One UTC day of one account: its parts, the account's booked lines, and its hosts. Without the account the hosts' states are taken
// together: the day waits as long as one of them does.
function factsOf(a,day,set,clock,rules,made){
 const fresh={held:false,expected:null,by:null,overdue:false,aged:false,delay:null},age=ageOf(day,clock),today=age<0
 const hosts=[...(set?.values()??[])].map(r=>({host:r.host??null,at:num(r.at)?r.at:null,idle:num(r.idle)?r.idle:null,parts:['idle','extra','rent'].filter(k=>r.parts[k]!==null&&typeof r.parts[k]==='object').map(k=>{
  const p=r.parts[k],own=figure(p.usd)
  return {part:k,usd:p.local===true?null:own,state:stand(p.state,p.why),...fresh,score:num(p.score)?p.score:null,estimate:num(p.estimate)?p.estimate:p.local===true?own:null,received:num(p.received)?p.received:null}
 })}))
 if(!a){
  const parts=['idle','extra','rent'].flatMap(k=>{
   const all=hosts.flatMap(h=>h.parts.filter(p=>p.part===k)),state=['settling','left','settled','unverified'].find(s=>all.some(p=>p.state===s))
   if(!state)return []
   const some=all.filter(p=>state==='settling'||state==='left'?waits(p):p.state===state)
   // quiet: no host has a figure and no ledger marks the day as open ('unknown'): nobody says that anything is waiting.
   const quiet=[...set.values()].every(r=>r.parts[k]==null||r.parts[k].why==='unknown'&&figure(r.parts[k].usd)===null)
   return [{part:k,usd:addUp(some.map(p=>p.usd)),state,...fresh,blank:some.some(p=>p.usd===null&&k!=='extra'),quiet}]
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
// ---- Idle pay beside its references, and idle strategies compared (owner, 2026-12-22) ----
// From here on amounts are DOLLARS as plain numbers (a rate is USD per GPU-hour unless its name says node), not millionths:
// a scored rate such as 0.4 * 10 / 11 has no whole millionth. Amounts keep the precision of their source; rounding belongs
// to the display. Times are UTC Unix seconds, days are UTC dates.
// Nothing below is an order: no value from here may reach a price, a tier, a clock or a job setting.
// What comes in may be any value a JSON text can carry: nothing below throws on it, and no figure worked out
// here is a number that is not finite. A time is any finite number of seconds from zero up to the year 9999, its fraction dropped (a page's clock
// has one). A figure (a rate, a price, a draw) is a number from zero up to the bound micro() has for an amount. Anything
// else counts as not given. Where a rule needs the time and there is none, the answer never reads better than it would
// with a clock.
const amt=x=>num(x)&&x>=0
const nat=x=>Number.isSafeInteger(x)&&x>=0
const idleObj = x => !!x && typeof x === 'object' && !Array.isArray(x)
const idleClock = t => num(t) && t >= 0 && t < 253402300800 ? Math.floor(t) : null
const idleFig = x => num(x) && x >= 0 && x < 1e9
const idleFin = x => num(x) ? x : null
// A list of reasons as short words, sixteen at most. An entry that is no short text, or a value that is there and is no
// list, stays a reason ('unknown'): what cannot be read never makes a strategy read better.
const idleWords = v => Array.isArray(v) ? v.slice(0, 16).map(x => typeof x === 'string' && x.length <= 40 ? x : 'unknown') : v ? ['unknown'] : []
// What a caller gave and a result hands on as it is (an id, a tier, a source, a day, a time): text or a finite number;
// anything else is null. idleCopy: a whole object handed on, copied six levels deep at most (deeper is null), with every
// number that is not finite null.
const idleTag = v => typeof v === 'string' || num(v) ? v : null
const idleCopy = (v, deep = 6) => typeof v === 'number' ? idleFin(v) : v === null || typeof v !== 'object' ? v : deep <= 0 ? null
  : Array.isArray(v) ? v.map(x => idleCopy(x, deep - 1)) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, idleCopy(x, deep - 1)]))
// ---------------------------------------------------------------------------------------------------------------
// 1. Scoring cycles.
// rows: [{at, kind: 'idle' | 'rented', gpus?, seconds?, target?, cap?, idle?, rate?, tier?}]
//   at       when the validator's check was made
//   kind     how the check was SCORED in the end (a check that began under a lease and was scored idle is 'idle')
//   gpus     cards of this node the check scored as idle (1 when not given). An idle row whose count is given and is
//            no whole number above zero is dropped: it is never read as one card.
//   seconds  what the check stands for: a day at most (a longer one is not taken), never more than the time to the next
//            check, and for the last check of the list never more than the usual step. When not given: the time to the
//            next check, and for the last check, or before a hole, the usual step of this list.
//   target   the full rate of the bucket at that check; cap / idle: its paid slots and its idle cards;
//   rate     the rate the check was scored at (target * min(1, cap / idle) when not given)
// A check belongs to the UTC day of its time. Two rows of one time: the later row replaces the earlier (a correction).
// The usual step is the median of the times between checks, and is taken only from four such times or more, and only
// when it is not above opt.maxGap (IDLE_GAP when not given): a few sparse checks say nothing of how long one stands
// for. A hole is a time between two checks of more than one and a half usual steps, so that one missed check is always
// a hole; the check before it counts for one usual step (a check whose own `seconds` reach the next check leaves no
// hole). Without a usual step no hole can be told and no check has a length, with or without its own `seconds`
// (unsized): the day is then not priced. A list never counts as a full day by itself.
// Each day: checks, idle, rented, full, diluted, unpriced, unsized, Hs (scored idle card-hours), rentedHours, fullUsd,
// scoredUsd, targetMin, targetMax (of every idle check that has a target and a rate), tiers (eight words at most),
// seconds, holes, holeSeconds, priced, weighted, slotUsd, coverage, and step (the list's usual step) and cards (the
// most cards one idle check of the day scored). stepWhy: 'few' or 'wide' where there is no usual step.
export const IDLE_GAP = 3600
export function idleCycles(rows, opt = {}) {
  const o = idleObj(opt) ? opt : {}, maxGap = idleFig(o.maxGap) && o.maxGap > 0 ? o.maxGap : IDLE_GAP
  const seen = new Map()
  let dropped = 0, duplicates = 0
  for (const r of Array.isArray(rows) ? rows : []) {
    const at = idleObj(r) ? idleClock(r.at) : null, idle = at !== null && r.kind === 'idle'
    const cards = !idle || r.gpus === undefined || r.gpus === null ? 1 : nat(r.gpus) && r.gpus > 0 ? r.gpus : null
    if (at === null || (!idle && r.kind !== 'rented') || cards === null) { dropped++; continue }
    if (seen.has(at)) duplicates++
    seen.set(at, {at, cards, r})
  }
  const list = [...seen.values()].sort((a, b) => a.at - b.at)
  const gaps = []
  for (let i = 1; i < list.length; i++) gaps.push(list[i].at - list[i - 1].at)
  const usual = gaps.length >= 4 ? median(gaps) : null
  const step = usual !== null && usual <= maxGap ? usual : null
  const days = new Map()
  const of = d => days.get(d) ?? days.set(d, {
    day: d, checks: 0, idle: 0, rented: 0, full: 0, diluted: 0, unpriced: 0, unsized: 0, Hs: 0, rentedHours: 0,
    fullUsd: 0, scoredUsd: 0, targetMin: null, targetMax: null, tiers: [], seconds: 0, holes: 0, holeSeconds: 0, cards: 0
  }).get(d)
  list.forEach((x, i) => {
    const r = x.r, d = of(dayOf(x.at)), gap = i + 1 < list.length ? list[i + 1].at - x.at : null
    const far = gap !== null && step !== null && gap > step * 1.5
    const own = idleFig(r.seconds) && r.seconds > 0 && r.seconds <= DAY ? r.seconds : null
    const sec = step === null ? null : own !== null ? Math.min(own, gap !== null ? gap : step) : gap !== null && !far ? gap : step
    d.checks++
    if (far && sec < gap) { d.holes++; d.holeSeconds += gap - sec }
    if (typeof r.tier === 'string' && r.tier && r.tier.length <= 32 && d.tiers.length < 8 && !d.tiers.includes(r.tier)) d.tiers.push(r.tier)
    if (r.kind === 'rented') { d.rented++; if (sec) { d.rentedHours += sec / 3600; d.seconds += sec } else d.unsized++; return }
    d.idle++
    if (x.cards > d.cards) d.cards = x.cards
    const target = idleFig(r.target) ? r.target : null
    const rate = idleFig(r.rate) ? r.rate
      : target !== null && amt(r.cap) && amt(r.idle) && r.idle > 0 ? target * Math.min(1, r.cap / r.idle) : null
    if (target !== null && rate !== null) {
      d.targetMin = d.targetMin === null ? target : Math.min(d.targetMin, target)
      d.targetMax = d.targetMax === null ? target : Math.max(d.targetMax, target)
    }
    if (!sec) { d.unsized++; return }
    const gh = x.cards * sec / 3600
    d.seconds += sec
    d.Hs += gh
    if (target === null || rate === null) { d.unpriced++; return }
    d.fullUsd += target * gh
    d.scoredUsd += rate * gh
    if (rate < target - 1e-9) d.diluted++; else d.full++
  })
  const out = [...days.values()].sort((a, b) => a.day.localeCompare(b.day)).map(d => ({
    ...d,
    // Money is known only when every idle check has a length and a rate.
    priced: d.idle > 0 && d.unpriced === 0 && d.unsized === 0,
    weighted: d.Hs > 0 && d.unpriced === 0 && d.unsized === 0 ? idleFin(d.scoredUsd / d.Hs) : null,
    slotUsd: d.unpriced === 0 && d.unsized === 0 ? d.scoredUsd - d.fullUsd : null,
    coverage: Math.min(1, d.seconds / 86400),
    step
  }))
  return {days: out, step, duplicates, dropped, stepWhy: step !== null ? null : usual === null ? 'few' : 'wide'}
}

// ---------------------------------------------------------------------------------------------------------------
// 2. One settled UTC day of one node, held against what is known of that same day.
//   booked       the ledger's idle component of the day, as the ledger gives it (M)
//   idleSeconds  idle card-seconds of the day by leases and monitoring (H); `measured` says the day was fully watched
//   book         that day's entry of idleCycles(), when the checks of the day are on file. One whose scored sum is no
//                amount (below zero, not finite) is not read as priced: it is no reference.
//   target       the public target of that day when no checks are on file (never today's price for an old day);
//   mixed        true when that public target changed within the day (refDay().mixed): the day then has no one target
// Three figures that must not be mixed, each with its own base:
//   rate      = booked / H                      settled pay per idle card-hour
//   vsTarget  = rate / target - 1               that rate against the day's target (a rate against a rate)
//   open      = booked - scored reference       money against money; openShare = open / scored reference
// `slot` is what the shared slots explain. `open` is NOT an underpayment: a score is a weight, not dollars owed.
// What is given, and when:
//   rate       only from IDLE.see idle hours on (the rule idleRate() has: a few checks decide so short a day)
//   vsTarget   only with a rate, a single target, and idle time that was measured
//   scoredUsd, openUsd, openShare (basis 'cycles', fits true): only when the checks cover the ledger's idle time: no
//              hole, a usual step, IDLE.see idle hours or more, and scored hours within one usual step for each card
//              of the ledger's idle hours. Under IDLE.see hours there is none, as there is no rate: once the hours fit,
//              openShare is the rate against the scored rate under another name, and one usual step is then no
//              small part of the idle time (it can be longer than all of it).
//              Otherwise they are null and the basis is 'cycles-partial'; weighted, fullUsd and slotUsd then describe
//              the checks on file and not the day.
//   why        the reasons a figure is not given: 'idle-time' (none, or not known), 'short', 'unmeasured',
//              'mixed-target'; the money comparison is left out for 'idle-time' and 'short' as well, and for 'holes',
//              'step' (no usual step) and 'hours' (they do not fit)
export function idleSettle(day) {
  const {booked, idleSeconds, measured, book: given, target, mixed} = idleObj(day) ? day : {}
  if (!amt(booked)) return null
  const book = idleObj(given) && amt(given.Hs) && nat(given.checks) ? given : null, n = v => num(v) ? v : null
  const secs = amt(idleSeconds) ? idleSeconds : null, H = secs !== null && secs > 0 ? secs / 3600 : null, why = []
  const rate = H !== null && secs >= IDLE.see * HOUR ? idleFin(booked / H) : null
  if (rate === null) why.push(H === null ? 'idle-time' : 'short')
  const mixedTarget = mixed === true || !!(book && num(book.targetMin) && num(book.targetMax) && book.targetMin !== book.targetMax)
  const priced = !!(book && book.priced === true && amt(book.scoredUsd))
  const one = priced && num(book.targetMin) && book.targetMin === book.targetMax ? book.targetMin : null
  const T = mixedTarget ? null : one ?? (idleFig(target) && target > 0 ? target : null)
  if (mixedTarget) why.push('mixed-target')
  if (rate !== null && T && measured !== true) why.push('unmeasured')
  const step = book && idleFig(book.step) && book.step > 0 ? book.step : null, cards = book && nat(book.cards) && book.cards > 0 ? book.cards : 1
  const part = !priced ? null : book.holes !== 0 ? 'holes' : step === null ? 'step' : H === null ? 'idle-time'
    : secs < IDLE.see * HOUR ? 'short' : Math.abs(book.Hs - H) > step / 3600 * cards + 1e-9 ? 'hours' : null
  if (part && !why.includes(part)) why.push(part)
  const fits = priced && part === null, scored = fits ? book.scoredUsd : null
  return {
    booked, hours: H, measured: measured === true, rate,
    target: T, mixedTarget,
    vsTarget: rate !== null && T && measured === true ? idleFin(rate / T - 1) : null,
    checks: book ? {all: n(book.checks), idle: n(book.idle), rented: n(book.rented), full: n(book.full), diluted: n(book.diluted),
      unpriced: n(book.unpriced), unsized: n(book.unsized), holes: n(book.holes), coverage: n(book.coverage)} : null,
    scoredHours: book ? book.Hs : null,
    hoursGap: book && H !== null ? book.Hs - H : null,
    weighted: priced ? n(book.weighted) : null,
    fullUsd: priced ? n(book.fullUsd) : null,
    scoredUsd: scored,
    slotUsd: priced ? n(book.slotUsd) : null,
    openUsd: scored !== null ? idleFin(booked - scored) : null,
    openShare: scored !== null && scored > 0 ? idleFin((booked - scored) / scored) : null,
    basis: priced ? fits ? 'cycles' : 'cycles-partial' : T ? 'target-only' : 'ledger-only',
    fits, why
  }
}

// ---------------------------------------------------------------------------------------------------------------
// 3. Idle strategies, compared. Analysis only.
// A strategy:
//   {id, cards, idle: {rate, low?, high?, at?, ttl?, source?, samples?}, rent: {rate, bonus, util, utilSource},
//    watts: {idle, rented}, kwh?, blocked?: [..], uncounted?: [..], fees?: [{name, share, on: 'idle'|'rent'}]}
//   idle.rate    pay of one card for one idle hour under this strategy; low/high when only a range is known
//   idle.ttl     seconds the rate stays current after idle.at. A rate with a ttl is current only by a clock: with no
//                opt.now it is not ('no-clock'), and with no time of its own, a time ahead of now, or one too old, it
//                is 'stale'. A ttl that is there and is no figure (text, below zero, a billion or more) is 'stale'
//                too: an age limit that cannot be read does not switch the rule off.
//   rent.rate    the PROVIDER's share for one rented card-hour; rent.bonus the rented bonus per card-hour
//   rent.util    share of card-hours rented, 0..1, from this machine's own comparable history where there is one
//   watts.idle   the WHOLE machine's draw while every card is idle under this strategy; watts.rented: every card rented.
//                Between the two the draw follows the rented share, so what the machine draws at rest is counted once.
//   kwh          measured energy of a day, used in place of watts when given (the present strategy only), and only
//                while no what-if is asked for
//   fees         share 0..1 of its own base (1 leaves nothing). A fee that cannot be read is the reason 'fee', and no
//                figure is given: a net amount without a fee that applies would read too high.
// opt: {price (USD per kWh), now, util? and watts? (a what-if for all strategies), days = 30}
//   util    a what-if only when it is a share, 0..1; watts: only when it is an object. Anything else is not used and
//           noted in `why` as 'what-if': the result then keeps the machine's own share, its label, its draw and its
//           measured energy.
// status: 'ok', 'range', or 'insufficient' (a reason in `why` that leaves no figure: 'cards', 'price', 'rate', 'watts',
// 'stale', 'no-clock', 'fee', or what the strategy itself `needs`). 'util' and 'rent' leave the hour figure standing.
const HOUR_NOTE = ['util', 'what-if']
export function idleStrategy(s, opt = {}) {
  const x = idleObj(s) ? s : {}, o = idleObj(opt) ? opt : {}
  const why = [], cards = nat(x.cards) && x.cards > 0 ? x.cards : null
  const price = idleFig(o.price) ? o.price : null
  const i = idleObj(x.idle) ? x.idle : {}, r = idleObj(x.rent) ? x.rent : {}
  const drawIf = idleObj(o.watts), w = drawIf ? o.watts : idleObj(x.watts) ? x.watts : {}
  for (const b of idleWords(x.blocked)) why.push('blocked:' + b)
  for (const need of idleWords(x.needs)) why.push(need)
  if (!cards) why.push('cards')
  if (price === null) why.push('price')
  const now = idleClock(o.now), at = idleClock(i.at), ttl = idleFig(i.ttl) ? i.ttl : null
  if (ttl !== null) {
    if (now === null) why.push('no-clock')
    else if (at === null || now < at || now - at > ttl) why.push('stale')
  } else if (i.ttl !== undefined && i.ttl !== null) why.push('stale')
  const exact = idleFig(i.rate), range = !exact && idleFig(i.low) && idleFig(i.high) && i.low <= i.high
  if (!exact && !range) why.push('rate')
  if (!idleFig(w.idle)) why.push('watts')
  const whatIf = idleFig(o.util) && o.util <= 1
  if ((o.util !== undefined && o.util !== null && !whatIf) || (o.watts !== undefined && o.watts !== null && !drawIf)) why.push('what-if')
  const util = whatIf ? o.util : idleFig(r.util) && r.util <= 1 ? r.util : null
  const feeOk = f => idleObj(f) && num(f.share) && f.share >= 0 && f.share <= 1 && (f.on === 'idle' || f.on === 'rent')
  const fees = Array.isArray(x.fees) && x.fees.length <= 32 && x.fees.every(feeOk) ? x.fees : []
  if (x.fees !== undefined && x.fees !== null && !(Array.isArray(x.fees) && x.fees.length === fees.length)) why.push('fee')
  const fee = on => fees.filter(f => f.on === on).reduce((a, f) => a * (1 - f.share), 1)
  // One card, one idle hour, the same conditions: pay after the fees that are known, less the card's part of the
  // machine's draw while all cards idle.
  const hour = v => cards && price !== null && idleFig(w.idle) && idleFig(v)
    ? {gross: v, fee: v * (1 - fee('idle')), power: w.idle / 1000 * price / cards,
       net: v * fee('idle') - w.idle / 1000 * price / cards} : null
  // The measured day stands only while nothing is asked as a what-if: neither a rented share nor a draw.
  const measured = idleFig(x.kwh) && !whatIf && !drawIf
  // The whole machine over a day at a rented share u.
  const day = v => {
    if (!cards || price === null || !idleFig(w.idle) || !idleFig(v) || util === null) return null
    if (util > 0 && (!idleFig(r.rate) || !idleFig(w.rented))) return null
    const rented = util > 0 ? cards * 24 * util * ((r.rate + (idleFig(r.bonus) ? r.bonus : 0)) * fee('rent')) : 0
    const idle = cards * 24 * (1 - util) * v * fee('idle')
    const kwh = measured ? x.kwh : 24 * (w.idle + util * ((idleFig(w.rented) ? w.rented : w.idle) - w.idle)) / 1000
    return {rented, idle, income: rented + idle, kwh, power: kwh * price, net: rented + idle - kwh * price, util,
      measuredKwh: measured}
  }
  if (util === null) why.push('util')
  else if (util > 0 && (!idleFig(r.rate) || !idleFig(w.rented))) why.push('rent')
  const blocked = why.some(y => y.startsWith('blocked:'))
  const hard = why.filter(y => !y.startsWith('blocked:') && !HOUR_NOTE.includes(y) && y !== 'rent')
  const status = hard.length ? 'insufficient' : range ? 'range' : 'ok'
  const days = nat(o.days) && o.days > 0 ? o.days : 30
  const of = v => { const d = day(v); return {hour: hour(v), day: d, month: d ? {...d, rented: d.rented * days,
    idle: d.idle * days, income: d.income * days, kwh: d.kwh * days, power: d.power * days, net: d.net * days, days} : null} }
  return {
    id: idleTag(x.id), cards, status, blocked, why,
    source: idleTag(i.source), at, samples: nat(i.samples) ? i.samples : null,
    utilSource: whatIf ? 'what-if' : idleTag(r.utilSource),
    uncounted: idleWords(x.uncounted),
    assumes: idleWords(x.assumes), tier: idleTag(x.tier), until: idleTag(x.until),
    ...(idleObj(x.minimum) ? {minimum: {state: idleTag(x.minimum.state), usd: idleFig(x.minimum.usd) ? x.minimum.usd : null}} : {}),
    ...(status === 'ok' ? of(i.rate) : status === 'range' ? {low: of(i.low), high: of(i.high)} : {})
  }
}

// The present strategy against the others. A difference of the hour is given between two strategies that are both
// 'ok'. A difference of the day and of the month is given only when both also have a day figure for the SAME rented
// share and the same kind of energy (both measured, or both worked out from the draw); the electricity price is one
// for all. diffWhy says why there is none: 'status', 'unpaid', 'no-day', 'share', 'energy'.
// A present strategy with something in its way ('blocked': Spot while no Default Job runs) is paid nothing at the moment, so its
// figures are no measure for the others: no difference is given ('unpaid') and nothing is ranked.
// Nothing is called best unless every strategy that could be switched to is 'ok' and comparable in that way; a range
// or missing data is never ranked. `ranked` is true or false, never anything else.
// A strategy that assumes something nobody can promise (another tier keeping this one's rent and rented share) gets its
// differences, marked, and is never ranked either; nor is anything ranked against a present strategy that itself
// rests on an assumption. Where two are level the present one stays the best.
// opt.reliable: how many of the machine's own days can be relied on (daysOut(): kept), where the caller says so. With fewer than a usual
// rate needs (IDLE.days) there is no difference of any kind (diffWhy: 'data') and nothing is ranked: no saving rests on too little.
export function idleCompare(current, others, opt = {}) {
  const o = idleObj(opt) ? opt : {}
  const now = idleStrategy(current, o), thin = o.reliable !== undefined && !(nat(o.reliable) && o.reliable >= IDLE.days)
  const rows = (Array.isArray(others) ? others : []).map(s => {
    const x = idleStrategy(s, o)
    const whole = now.status === 'ok' && x.status === 'ok', both = whole && !thin && !now.blocked
    const diffWhy = thin ? 'data' : !whole ? 'status' : now.blocked ? 'unpaid' : !now.day || !x.day ? 'no-day' : x.day.util !== now.day.util ? 'share'
      : x.day.measuredKwh !== now.day.measuredKwh ? 'energy' : null
    return {...x,
      hourDiff: both && now.hour && x.hour ? x.hour.net - now.hour.net : null,
      dayDiff: diffWhy === null ? x.day.net - now.day.net : null,
      monthDiff: diffWhy === null && now.month && x.month ? x.month.net - now.month.net : null,
      diffWhy}
  })
  const open = rows.filter(x => !x.blocked && !x.assumes.length)
  const ranked = now.status === 'ok' && !now.blocked && !!now.day && !now.assumes.length && open.length > 0 &&
    open.every(x => x.status === 'ok' && x.diffWhy === null)
  const best = ranked ? open.reduce((a, x) => x.day.net > a.day.net ? x : a, now) : null
  return {current: now, others: rows, ranked, best: best ? best.id : null, analysisOnly: true}
}

// ---------------------------------------------------------------------------------------------------------------
// 4. Lium's public figures: the target rate of a model and count, its paid slots and its idle cards (capacity), and
// the Spot rate of the day (spot). A quote says what the public lists say now. It is no node's pay, no eligibility
// and no settled amount.
// The two lists are OBSERVED, not documented: neither their addresses nor their fields (max_cap, unrented_count,
// hourly_rate, next_gpu_idle_rate, emission_capped, spot_usd_per_gpu_hour) are in Lium's published pages or its API
// description as saved on 2026-12-22. What is said of them here is what the service does and what the copies saved that
// day show: the service reads them without a key or an account (idle-ref.mjs); the capacity list names a model by its
// family (base_model) and, for some, by a variant of it (gpu_model); the Spot list has rows under family names;
// next_gpu_idle_rate was hourly_rate * min(1, max_cap / (unrented_count + count)) in every bucket; no bucket had
// emission_capped true, so what that flag does to a share is not known and such a bucket gives no share here.
// What the pages do document: the slots' share (Idle pay: a full tier is shared, cap / idle), the counts priced today
// (1 and 8), FLEX in the calculator, and the Spot ceiling (Node tier).
// A name is read as it is written: no model is named in this file.
export function modelKey(x) {
  if (typeof x !== 'string' || x.length > 128) return null
  const name = x.trim().toUpperCase().replace(/\s+/g, ' ').replace(/^NVIDIA /, '').replace(/^GEFORCE /, '')
  return /^[A-Z0-9][A-Z0-9 ._+/-]{0,95}$/.test(name) ? name : null
}
export const REF_SIZES = [1, 8]
export const refKey = (model, size) => { const m = modelKey(model); return m && REF_SIZES.includes(size) ? m + '|' + size : null }
// What one idle card of a bucket is scored at: the full rate while the idle cards fit the paid slots, else the slots' share.
export const slotShare = (rate, cap, idle) => amt(rate) && nat(cap) && nat(idle) ? rate * (idle > cap && idle > 0 ? cap / idle : 1) : null
// Lium's Spot rate is "never above 80% of what an idle Secure node with the same GPUs is paid" (Node tier page).
export const SPOT_CAP = 0.8
// A key of refKey()'s own form, and nothing else: such a key holds a '|' and capitals only, so it is no name an object
// has by itself.
const refKeyOk = k => { if (typeof k !== 'string') return false; const i = k.lastIndexOf('|'); return i > 0 && refKey(k.slice(0, i), +k.slice(i + 1)) === k }
// Whether name a is name b, or b with more words after it.
const refWord = (a, b) => a.startsWith(b) && (a.length === b.length || !/[A-Z0-9]/.test(a[b.length]))
// A host's model in one whole list: the row of that very name, else the ONE row of the same count whose name is the
// first words of the host's name, or begins with all of the host's name. Two such rows or more: none.
// names: the list's keys, where the caller has them at hand (one list read for many models).
const refFind = (rows, key, names) => {
  if (Object.hasOwn(rows, key)) return key
  const cut = key.lastIndexOf('|'), name = key.slice(0, cut), size = key.slice(cut)
  let hit = null, n = 0
  for (const k of names ?? Object.keys(rows)) {
    if (!k.endsWith(size)) continue
    const other = k.slice(0, k.length - size.length)
    if (refWord(name, other) || refWord(other, name)) { hit = k; n++ }
  }
  return n === 1 ? hit : null
}
// The rows of the two lists for one wanted key: {capacity, spot, open}; capacity and spot are the list's own key or null.
// A list as refFeed() returns it is whole (it has its `kind`), and names are matched on it. What a caller keeps of a
// list has no `kind`: it is read by the very key only, because on a part of a list a name could look like the only one
// of its kind when the whole list has several.
// The Spot row: of the very name; else, where the capacity list has the model, of the family that list names for it,
// and of no other name (observed on the lists saved 2026-12-22: the Spot list has rows for some cards and none for
// their nearest names, so a row of a similar name is another card's figure); only where the capacity list does not
// have the model, by the name rule.
// open: there is no Spot row, and that does not say that the Spot list has no figure for the model. That is so when
// the list holds something under the key that is no row; on a whole Spot list, when it names the model more than once;
// on a kept part of it, unless the capacity rows are a kept part too, hold the model under the very key, name no family
// for it and are not marked open (refCut() marks them).
const refPick = (feeds, key, names) => {
  const part = kind => { const f = idleObj(feeds) ? feeds[kind] : null; return idleObj(f) && idleObj(f.rows) ? f : null }
  const cf = part('capacity'), sf = part('spot'), has = (f, k) => !!f && typeof k === 'string' && Object.hasOwn(f.rows, k) && idleObj(f.rows[k])
  if (!refKeyOk(key)) return {capacity: null, spot: null, open: false}
  let capacity = has(cf, key) ? key : cf && cf.kind === 'capacity' ? refFind(cf.rows, key, names && names.capacity) : null
  if (!has(cf, capacity)) capacity = null
  const row = capacity !== null ? cf.rows[capacity] : null, size = key.slice(key.lastIndexOf('|'))
  let spot = has(sf, key) ? key : null, open = !!sf && spot === null && Object.hasOwn(sf.rows, key)
  if (spot === null && sf && !open) {
    if (sf.kind === 'spot') {
      const family = row === null ? refFind(sf.rows, key, names && names.spot) : typeof row.base === 'string' ? row.base + size : capacity
      spot = has(sf, family) ? family : null
      open = spot === null && Array.isArray(sf.twice) && (sf.twice.includes(key) || sf.twice.includes(family))
    } else open = row === null || cf.kind === 'capacity' || capacity !== key || typeof row.base === 'string' || row.open === true
  }
  return {capacity, spot, open}
}
const refCapOk = c => idleObj(c) && idleFig(c.rate) && nat(c.cap) && nat(c.idle)
const refSpotOk = s => idleObj(s) && idleFig(s.rate)
// rows: the list as Lium answers it, 5000 rows at most (a longer one is not read at all: a part of a list cannot say
// that a model is named once). Returns {kind, at, rows: {'<MODEL>|<size>': {...}}}.
// A model and count named twice is left out, also when one of the two namings has no figure that can be used or holds
// something that is no bucket at all (text, a number, a list); the keys named more than once are listed as `twice`
// (only when there are any). A row whose bucket for a count is null or absent does not name that count.
// A capacity row is named by its gpu_model where that is a text, else by its base_model; where the two differ the row
// keeps the family as `base`. A rate that is no figure leaves the row out.
export function refFeed(kind, rows, at) {
  const t = idleClock(at)
  if (t === null || !Array.isArray(rows) || rows.length > 5000 || (kind !== 'spot' && kind !== 'capacity')) return null
  const out = new Map(), named = new Map()
  const name = k => named.set(k, (named.get(k) ?? 0) + 1)
  for (const r of rows) {
    if (!idleObj(r)) continue
    if (kind === 'spot') {
      const k = refKey(r.gpu_model, r.gpu_count)
      if (!k) continue
      name(k)
      if (idleFig(r.spot_usd_per_gpu_hour)) out.set(k, {rate: r.spot_usd_per_gpu_hour})
      continue
    }
    const variant = typeof r.gpu_model === 'string' && r.gpu_model.trim() !== ''
    const model = modelKey(variant ? r.gpu_model : r.base_model), base = variant ? modelKey(r.base_model) : null
    for (const size of REF_SIZES) {
      const b = idleObj(r.buckets) ? r.buckets[size] : null, k = model ? model + '|' + size : null
      if (b === undefined || b === null || !k) continue
      name(k)
      if (!idleObj(b) || !idleFig(b.hourly_rate) || !nat(b.max_cap) || !nat(b.unrented_count)) continue
      out.set(k, {rate: b.hourly_rate, cap: b.max_cap, idle: b.unrented_count,
        next: idleFig(b.next_gpu_idle_rate) ? b.next_gpu_idle_rate : null, capped: b.emission_capped === true,
        ...(base && base !== model ? {base} : {})})
    }
  }
  const twice = [...named].filter(([, n]) => n > 1).map(([k]) => k)
  for (const k of twice) out.delete(k)
  return out.size ? {kind, at: t, rows: Object.fromEntries(out), ...(twice.length ? {twice} : {})} : null
}
// What a caller keeps of the two whole lists for its own models: {capacity, spot}, each {at, rows} or null where the
// list is not there. rows are under the WANTED keys (refKey() of the hosts' own names), each the row the name rule
// finds on the whole list, with `as` (the list's own key) where that is another name, and a capacity row with
// open: true where the Spot list names the model more than once. refQuote() reads such rows by the very key.
// Lium's limits for the asking price, from its list of models: {'<MODEL>|1': [least, most, soft limit]} for the wanted keys' models. A limit is
// a hard one, so a name has to be the very name, or differ in words that make no other card of it (PLAIN_WORD: the architecture, the edition):
// then the list's own name stands as a fourth value. A model named twice, or without a single figure, is left out; nothing is filled in.
const PLAIN_WORD = new Set(['BLACKWELL', 'GENERATION', 'GPU', 'SERVER', 'WORKSTATION', 'EDITION'])
const sameCard = (a, b) => { const x = a.split(' '), y = b.split(' '); return [...x.filter(w => !y.includes(w)), ...y.filter(w => !x.includes(w))].every(w => PLAIN_WORD.has(w)) }
export function limitsOf(rows, keys) {
  const all = {}, twice = new Set(), out = {}, fig = v => { const n = typeof v === 'string' && v.trim() ? +v : v; return typeof n === 'number' && Number.isFinite(n) && n > 0 && n < 1000 ? n : null }
  for (const r of Array.isArray(rows) ? rows.slice(0, 5000) : []) {
    const k = idleObj(r) ? refKey(r.name, 1) : null, v = k ? [fig(r.p_min), fig(r.p_max), fig(r.soft_price_limit)] : null
    if (!k) continue
    if (Object.hasOwn(all, k)) twice.add(k)
    all[k] = v
  }
  const bare = k => k.slice(0, k.lastIndexOf('|'))
  for (const key of new Set((Array.isArray(keys) ? keys : []).filter(refKeyOk).map(k => k.slice(0, k.lastIndexOf('|')) + '|1'))) {
    const hits = Object.hasOwn(all, key) ? [key] : Object.keys(all).filter(k => sameCard(bare(k), bare(key))), hit = hits.length === 1 && !twice.has(hits[0]) ? hits[0] : null
    if (hit && all[hit].some(v => v !== null)) out[key] = hit === key ? all[hit] : [...all[hit], bare(hit)]
  }
  return out
}
export function refCut(feeds, keys) {
  const want = [...new Set((Array.isArray(keys) ? keys : []).filter(refKeyOk))].slice(0, 1000)
  const part = kind => { const f = idleObj(feeds) ? feeds[kind] : null; return idleObj(f) && idleObj(f.rows) && idleClock(f.at) !== null ? f : null }
  const cf = part('capacity'), sf = part('spot'), names = {capacity: cf ? Object.keys(cf.rows) : null, spot: sf ? Object.keys(sf.rows) : null}
  const out = {capacity: cf ? {at: idleClock(cf.at), rows: {}} : null, spot: sf ? {at: idleClock(sf.at), rows: {}} : null}
  for (const k of want) {
    const pick = refPick({capacity: cf, spot: sf}, k, names), c = pick.capacity ? cf.rows[pick.capacity] : null, s = pick.spot ? sf.rows[pick.spot] : null
    const as = hit => hit !== k ? {as: hit} : {}
    // A row that does not say whether its bucket is capped is kept as capped: it then gives no share.
    if (refCapOk(c)) out.capacity.rows[k] = {rate: c.rate, cap: c.cap, idle: c.idle, next: idleFig(c.next) ? c.next : null, capped: c.capped !== false,
      ...as(pick.capacity), ...(pick.open ? {open: true} : {})}
    if (refSpotOk(s)) out.spot.rows[k] = {rate: s.rate, ...as(pick.spot)}
  }
  return out
}
// The public figures of one model and count as they stand: {key, secure, spot, flex}, each null where there is none.
// old: older than `fresh` seconds (not to be shown as current); a figure from ahead of `now` is not used, and without
// a clock there is no figure at all (why: 'no-clock').
//   secure  {rate, cap, idle, next, share, at, old}: the full rate, the slots, and what one idle card is scored at now
//   spot    {rate, at, old}: the list's Spot rate, and never more than SPOT_CAP of the Secure share of this moment:
//           where the list's figure is above that, rate is the lower one, with capped: true and feed: the list's own
//           figure (old then follows the older of the two lists). Without a Secure share the ceiling cannot be told
//           and the list's figure stands.
//   flex    {rate, half, at, old}: Lium's calculator page: "FLEX averages the Secure and Spot rates", from FULL rates
//           ("An estimate assumes full rates"), and "if the Spot feed reports no qualifying sample for a size with a
//           Secure rate, FLEX keeps half of Secure". Half is given only when the Spot list is on file, not from ahead
//           of now, not old, and is known to have no figure for the model. With the Spot list missing, from ahead of
//           now, old without a row, naming the model twice, holding a row that cannot be read, or kept in a part that
//           cannot say (refPick: open), FLEX has no figure (why: 'spot-feed'): a rate that could not be loaded is not
//           a rate of zero. No page says what FLEX is paid while a bucket's slots are shared.
// secure.as, spot.as: the list's own key, where the row was found under another name than the one asked for.
export function refQuote(feeds, model, size, now, fresh = 900) {
  const k = refKey(model, size), n = idleClock(now), limit = idleFig(fresh) ? fresh : 900
  // A list that is on file and not from ahead of now: its rows, its time, and whether it is old.
  const list = kind => {
    const f = idleObj(feeds) ? feeds[kind] : null, at = idleObj(f) && idleObj(f.rows) ? idleClock(f.at) : null
    return at !== null && n !== null && n >= at ? {rows: f.rows, at, old: n - at > limit} : null
  }
  const cf = list('capacity'), sf = list('spot'), pick = k ? refPick(feeds, k) : {capacity: null, spot: null, open: false}
  const c = cf && pick.capacity ? cf.rows[pick.capacity] : null, s = sf && pick.spot ? sf.rows[pick.spot] : null
  const as = (hit, row) => hit !== k ? {as: hit} : typeof row.as === 'string' && row.as.length <= 100 ? {as: row.as} : {}
  const secure = refCapOk(c) ? {rate: c.rate, cap: c.cap, idle: c.idle, next: idleFig(c.next) ? c.next : null,
    share: c.capped === false ? slotShare(c.rate, c.cap, c.idle) : null, at: cf.at, old: cf.old, ...as(pick.capacity, c)} : null
  const top = secure && secure.share !== null ? SPOT_CAP * secure.share : null
  const over = refSpotOk(s) && top !== null && s.rate > top + 1e-9
  const spot = refSpotOk(s) ? {rate: over ? top : s.rate, at: sf.at, old: sf.old || over && secure.old,
    ...(over ? {capped: true, feed: s.rate} : {}), ...as(pick.spot, s)} : null
  let flex = null
  if (secure && secure.share !== null) {
    if (spot) flex = {rate: (secure.rate + s.rate) / 2, half: false, at: Math.min(secure.at, spot.at), old: secure.old || sf.old}
    else if (sf && !sf.old && !pick.spot && !pick.open) flex = {rate: secure.rate / 2, half: true, at: Math.min(secure.at, sf.at), old: secure.old}
  }
  const why = k && n === null ? 'no-clock' : secure && secure.share !== null && !flex ? 'spot-feed' : null
  return {key: k, secure, spot, flex, ...(why ? {why} : {})}
}
const refDayOk = a => Array.isArray(a) && a.length === 11 && a.every(v => v === null || num(v) && v >= 0 && v <= 1e15)
// The service keeps what the public lists said, by UTC day, so that a day can later be read beside the target of THAT day.
// store: {v: 1, at, m: {'<MODEL>|<size>': {'<day>': [n, sumRate, sumShare, shared, cap, idleLo, idleHi, first, last, spotN, sumSpot]}}}
//   sumRate is null from the moment a sample's target differs from the day's earlier ones: such a day has no one target.
// One call adds one sample for each wanted key the lists of this very moment have a row for (by the name rule, kept
// under the wanted key). Days older than `keep` leave. Pure: returns a new store and leaves the one given as it was.
// The days kept under a list's own name are the days of that row. So a wanted key that the capacity list of this moment
// has under another name (and whose Spot row is the one that name has) starts with the days kept under that name, for
// every day it has none of its own: a host whose key was the list's name before keeps the days it had. The days stay
// under the list's name as well.
// Only keys of refKey()'s own form are wanted or kept, only days that are dates, only entries of eleven figures. With
// no usable `now` nothing is added and no day leaves.
export function refSample(store, feeds, now, keys, keep = 45) {
  const t = idleClock(now), span = nat(keep) && keep <= 3660 ? keep : 45, cut = t === null ? '' : dayOf(Math.max(0, t - span * DAY))
  const want = new Set((Array.isArray(keys) ? keys.slice(0, 1000) : []).filter(refKeyOk))
  const m = {}, was = idleObj(store) && idleObj(store.m) ? store.m : {}
  for (const k of Object.keys(was)) {
    if (!refKeyOk(k) || !idleObj(was[k])) continue
    const kept = {}
    for (const d of Object.keys(was[k])) if (isDay(d) && d >= cut && refDayOk(was[k][d])) kept[d] = was[k][d]
    if (want.has(k) || Object.keys(kept).length) m[k] = kept
  }
  if (t === null) return {v: 1, at: idleObj(store) ? idleClock(store.at) : null, m}
  const day = dayOf(t), ofNow = kind => { const f = idleObj(feeds) ? feeds[kind] : null; return idleObj(f) && idleObj(f.rows) && idleClock(f.at) === t ? f : null }
  const lists = {capacity: ofNow('capacity'), spot: ofNow('spot')}
  const names = {capacity: lists.capacity ? Object.keys(lists.capacity.rows) : null, spot: lists.spot ? Object.keys(lists.spot.rows) : null}
  const picks = [...want].map(k => [k, refPick(lists, k, names)])
  for (const [k, pick] of picks) {
    const from = pick.capacity !== null && pick.capacity !== k && Object.hasOwn(m, pick.capacity) ? pick.capacity : null
    if (from === null || refPick(lists, from, names).spot !== pick.spot) continue
    const mine = Object.hasOwn(m, k) ? m[k] : null
    for (const d of Object.keys(m[from])) if (!mine || !Object.hasOwn(mine, d)) (m[k] ??= {})[d] = [...m[from][d]]
  }
  for (const [k, pick] of picks) {
    const c = pick.capacity ? lists.capacity.rows[pick.capacity] : null, s = pick.spot ? lists.spot.rows[pick.spot] : null
    if (!refCapOk(c) && !refSpotOk(s)) continue
    const b = [...((m[k] ??= {})[day] ?? [0, 0, 0, 0, null, null, null, t, t, 0, 0])]
    if (refCapOk(c) && c.capped === false) {
      if (b[0] > 0 && (b[1] === null || Math.abs(b[1] / b[0] - c.rate) > 1e-9 * Math.max(1, c.rate))) b[1] = null
      else b[1] += c.rate
      b[0]++; b[2] += slotShare(c.rate, c.cap, c.idle); if (c.idle > c.cap) b[3]++
      b[4] = c.cap; b[5] = b[5] === null ? c.idle : Math.min(b[5], c.idle); b[6] = b[6] === null ? c.idle : Math.max(b[6], c.idle)
    }
    if (refSpotOk(s)) { b[9]++; b[10] += s.rate }
    b[8] = t
    m[k][day] = b
  }
  return {v: 1, at: t, m}
}
// One kept day of one model and count: {n, target, share, shared, cap, idleLo, idleHi, from, to, spot, spotN} or null.
// target and share are means of the samples; `shared` is the part of the samples in which the slots were shared.
// A day whose samples did not all have one target has target null and mixed: true: the mean of two targets is the
// target of no hour of that day. The key is read as it is written (no name rule here: another model's days are not this one's).
// out: days to leave out, a Set or a list (marksOut()), for a caller that puts days together into a usual figure. A day on it
// that is on file gives no figure (each null, n and spotN 0) and left: 1; any other day on file is as it is, with left: 0.
// What the public lists said of such a day is not in doubt: to read the day itself, ask without `out`.
export function refDay(store, key, day, out = null) {
  const kept = refKept(store, key, day), skip = outSet(out)
  if (!skip || kept === null) return kept
  return skip.has(day) ? {...Object.fromEntries(Object.keys(kept).map(k => [k, null])), n: 0, spotN: 0, left: 1} : {...kept, left: 0}
}
function refKept(store, key, day) {
  const days = idleObj(store) && idleObj(store.m) && typeof key === 'string' && Object.hasOwn(store.m, key) ? store.m[key] : null
  const a = idleObj(days) && typeof day === 'string' && Object.hasOwn(days, day) ? days[day] : null
  if (!refDayOk(a) || !(a[0] > 0 || a[9] > 0)) return null
  const n = a[0] > 0 ? a[0] : 0, mixed = n > 0 && a[1] === null
  return {n, target: n && !mixed ? idleFin(a[1] / n) : null, share: n ? idleFin(a[2] / n) : null, shared: n ? idleFin(a[3] / n) : null,
    cap: a[4], idleLo: a[5], idleHi: a[6], from: a[7], to: a[8], spot: a[9] > 0 ? idleFin(a[10] / a[9]) : null, spotN: a[9] > 0 ? a[9] : 0,
    ...(mixed ? {mixed: true} : {})}
}

// ---- The strategies of one machine, from the facts the service has of it ----
// f: {cards, tier, size, ownJob, rentedNow, free, job, tierAt, pool: {rate, at}, rent: {rate, util}, watts: {idle, rented}, ref, settled, jobPay}
//   tier      the tier the machine is rated in now: 'secure' | 'flex' | 'spot'; tierAssumed: true when that is the
//             listed tier taken in its place (idleFacts): every strategy then assumes 'tier', so nothing is ranked on it
//   size      the count its cards are priced by: 1 or 8; 0: Lium prices no count this machine fits; null: not known
//   ownJob    the owner's own job is assigned: Lium pays no idle pay while it is
//   rentedNow cards under a rental now; tierAt: when the tier last changed
//   free, job the free cards, and whether Lium's Default Job runs on them (idleStand()). A caller that says no `job` at all gets the
//             plan without a word on it; null is "not known"
//   jobPay    what Default Jobs earn, as Lium would have to state it (idleMinimum()). No list the service reads has it: null in use
//   pool      {rate, at}: the own pool's forecast for one mining card-hour, read at `at`
//   rent      rate: what the provider gets for one rented card-hour at the present price; util: its own rented share, 0..1
//   ref       refQuote() for the machine's model and count
//   settled   {rate, day, share}: the newest settled day's pay per idle card-hour, and the kept mean share of that same day
//   out       days to leave out, where the third argument names none (idleFacts() puts them here)
// Returns {current, others, realised, wait}: strategy inputs for idleCompare(). A strategy of another tier assumes the
// rent and the rented share of the present one; one with another job assumes the present draw. Both are marked.
// A public figure is a rate only for the count it was quoted for: with no priced count (size 0), or a quote for another
// count than the machine's, every Lium strategy is blocked 'no-bucket' and has no rate ("No priced tier, no idle pay").
// Secure that is not the present strategy is quoted as if the machine's cards had joined the idle cards there:
// slotShare(rate, cap, idle + cards), which is what the list's own figure for a next card showed on 2026-12-22
// (observed). That is so for another tier, and for the machine's own tier while the owner's own job runs: Lium pays
// such a machine no idle pay now, and the lists do not say whether its cards are among the idle cards counted there,
// so the lower of the two readings is given. Secure as the present strategy reads the share as it stands. The list's
// own figure for a next card is never taken as a rate. FLEX is the calculator's estimate and assumes what that
// page assumes ('full-rates'), so it is explained and never ranked. Spot comes with its ceiling already applied
// (refQuote); 'spot-ceiling' stays among what is not counted only where there was no Secure share to measure it by.
// Of a partly rented machine only the free cards join the idle ones of another tier; of any other, all its cards do.
// Spot pays only while Lium's Default Job runs on the idle node. None runs: blocked 'no-default-job' (the present strategy too: it
// is paid nothing now). Not known, on a part of the cards, or the owner's own job in its place: it assumes one ('job').
// Secure carries its 80 % minimum (idleMinimum()) as `minimum`. While that applies and its amount is not known it is among what is
// not counted ('minimum'); a figure handed in lifts the rate to it where the share of the slots is lower, and nothing else.
// Lium's rules as its pages said on 2026-12-24: a tier may change once in 24 hours; a move to Spot waits for a rental to end.
// Without a clock a wait cannot be called over: it stands (waitWhy: 'no-clock').
// out: days to leave out, a Set or a list (marksOut()): the days Lium's own books are known to be too low on. f.settled may then
// be a list of such samples as well: `realised` is taken from the newest one whose day is not left out (null when none is
// left), and the plan says `left`: how many samples were left out. No price, share or rate of the plan is changed by it.
export const TIER_WAIT = 86400
export function idlePlan(f, now, out = null) {
  const x = idleObj(f) ? f : {}, t = idleClock(now)
  const cards = nat(x.cards) && x.cards > 0 ? x.cards : null
  const tier = ['secure', 'flex', 'spot'].includes(x.tier) ? x.tier : null, assumed = x.tierAssumed === true && tier !== null
  const ref = idleObj(x.ref) ? x.ref : {}, fr = idleObj(x.rent) ? x.rent : {}, fw = idleObj(x.watts) ? x.watts : {}
  const util = idleFig(fr.util) && fr.util <= 1 ? fr.util : null
  const rent = {rate: idleFig(fr.rate) ? fr.rate : null, bonus: null, util, utilSource: util === null ? null : 'own-history'}
  const watts = {idle: idleFig(fw.idle) ? fw.idle : null, rented: idleFig(fw.rented) ? fw.rented : null}
  const nowId = x.ownJob === true ? 'own-job' : tier ? tier + '-default' : null
  const tierAt = idleClock(x.tierAt)
  const wait = tierAt === null ? null : t === null ? tierAt + TIER_WAIT : t >= tierAt && t - tierAt < TIER_WAIT ? tierAt + TIER_WAIT : null
  const sized = x.size === 0 || REF_SIZES.includes(x.size)
  const quoted = typeof ref.key === 'string' ? REF_SIZES.find(z => ref.key.endsWith('|' + z)) ?? null : null
  const noBucket = x.size === 0 || sized && quoted !== null && quoted !== x.size
  const rentedNow = nat(x.rentedNow) ? x.rentedNow : 0
  const ceiling = idleObj(ref.secure) && idleFig(ref.secure.share) && ref.secure.old === false
  const joins = nat(x.free) && x.free > 0 && cards !== null && x.free < cards ? x.free : cards
  const runs = x.job === undefined ? undefined : x.ownJob === true ? 'own' : IDLE_JOB.includes(x.job) ? x.job : null
  const lium = tt => {
    const q = idleObj(ref[tt]) ? ref[tt] : null, id = tt + '-default', other = tt !== tier, blocked = []
    if (noBucket) blocked.push('no-bucket')
    if (other && wait) blocked.push('tier-wait')
    if (other && tt === 'spot' && rentedNow > 0) blocked.push('rented')
    if (tt === 'spot' && runs === 'none') blocked.push('no-default-job')
    const use = q && q.old === false && !noBucket && quoted !== null && quoted === x.size
    const share = !use ? null : tt !== 'secure' ? q.rate : id === nowId ? q.share
      : idleFig(q.share) && cards !== null && nat(q.idle) ? slotShare(q.rate, q.cap, q.idle + joins) : null
    const minimum = tt === 'secure' ? idleMinimum({tier: tt, now: !other && !assumed, job: runs, key: ref.key, pay: x.jobPay}, now) : null
    const rate = minimum && minimum.usd !== null && idleFig(share) ? Math.max(share, minimum.usd) : share
    return {id, tier: tt, cards, idle: idleFig(rate) ? {rate, at: idleClock(q.at), ttl: 900, source: 'lium-public'} : {}, rent, watts, blocked,
      uncounted: ['payout-fee', ...(tt === 'secure' ? [...(minimum.state === 'no' || minimum.usd !== null ? [] : ['minimum']), 'rented-extra'] : tt === 'flex' ? ['rented-extra'] : ceiling ? [] : ['spot-ceiling'])],
      assumes: [...(other ? ['rent', 'util'] : []), ...(id !== nowId ? ['draw'] : []), ...(tt === 'flex' ? ['full-rates'] : []),
        ...(tt === 'spot' && runs !== undefined && runs !== 'running' && runs !== 'none' ? ['job'] : []), ...(assumed ? ['tier'] : [])],
      until: other && wait ? wait : null, needs: sized ? [] : ['size'], ...(minimum ? {minimum: {state: minimum.state, usd: minimum.usd}} : {})}
  }
  const pool = idleObj(x.pool) ? x.pool : null, per = pool && idleFig(pool.rate) ? pool.rate : null
  const job = {id: 'own-job', tier, cards, idle: per !== null ? {rate: per, at: idleClock(pool.at), ttl: 6 * 3600, source: 'pool-forecast'} : {},
    rent, watts, blocked: [], uncounted: ['pool-fee', 'pool-forecast'],
    assumes: [...(nowId === 'own-job' ? [] : ['draw']), ...(assumed ? ['tier'] : [])], until: null, needs: []}
  const all = [...['secure', 'flex', 'spot'].map(lium), job], skip = outSet(out) ?? outSet(x.out)
  const known = (skip && Array.isArray(x.settled) ? x.settled : [x.settled]).filter(s => idleObj(s) && idleFig(s.rate) && idleFig(s.share) && s.share > 0)
  const kept = skip ? known.filter(s => !skip.has(s.day)) : known, dated = s => isDay(s.day) ? s.day : ''
  // The newest day; two samples of one day: the lower rate, so that the order they come in never shows.
  const s = kept.reduce((a, b) => a === null || dated(b) > dated(a) || dated(b) === dated(a) && (b.rate < a.rate || b.rate === a.rate && b.share > a.share) ? b : a, null)
  const ratio = s ? idleFin(s.rate / s.share) : null
  return {
    current: all.find(y => y.id === nowId) ?? {id: null, tier: null, cards, idle: {}, rent, watts, blocked: [], uncounted: [], assumes: [], until: null, needs: ['tier']},
    others: all.filter(y => y.id !== nowId),
    realised: ratio !== null ? {ratio, day: idleTag(s.day)} : null,
    wait, ...(assumed ? {tierAssumed: true} : {}), ...(wait !== null && t === null ? {waitWhy: 'no-clock'} : {}), ...(skip ? {left: known.length - kept.length} : {})
  }
}

// The facts of idlePlan() from a host as the page gets it: the same object in both services, so both make the same plan.
// tier: the tier the host says it is rated in (platform.effective). A host that does not say so gives the tier it is
// listed in (platform.tier, then tiers.own) with tierAssumed: true: Lium's Node tier page has cases in which the two
// differ (a node scored as Spot while a Spot rental is open, a Secure node pinned to FLEX), so that tier is a stand-in.
// size: a machine of one card or of eight is priced by its own count; any other count is priced by its smallest split,
// which the host does not report, so it stays null until someone says it (`size` here, a what-if).
// The pool figure follows the page's own rule: an own job, the pool online, read within 15 minutes, a share within 30, priced
// within 3 hours, split over the cards mining now. None of those times may lie more than two minutes ahead of `now` (a
// machine's clock may run a little fast; later than that is no reading), and the figure's time is never after `now`.
// rent.rate: 95 % of the rental price (Lium's Payouts and calculator pages). The draw is the machine's reading now, and
// only says something while every card is idle, or every card rented.
// free, job: the cards no rental has now, and Lium's Default Job on them (idleStand()).
// ref: the quote handed in, as a copy of its own (idleCopy): the caller's object is not the result's.
// out: days to leave out, a Set or a list (marksOut()). No fact here is read from a day's booked amount, so none changes: the
// days go into the facts (out, a sorted list) for idlePlan(), which leaves them out and counts them.
export function idleFacts(h, ref, now, size = null, out = null) {
  const x = idleObj(h) ? h : {}, t = idleClock(now)
  const cards = Array.isArray(x.cards) ? x.cards : [], n = cards.length
  const word = v => typeof v === 'string' && /^[a-z][a-z_]{1,19}$/.test(v) ? v : null
  const mode = m => cards.filter(c => idleObj(c) && c.mode === m).length
  const pf = idleObj(x.platform) ? x.platform : {}, rated = word(pf.effective), listed = word(pf.tier) || word(idleObj(x.tiers) ? x.tiers.own : null)
  const p = idleObj(x.pool) ? x.pool : null, mining = mode('pearl'), own = x.ownPearl === true
  const read = v => num(v) && v <= t + 120, skip = outSet(out)
  const fresh = own && p && mining > 0 && p.online === true && t !== null && read(p.at) && t - p.at <= 900 && read(p.last) && p.last >= t - 1800 &&
    idleFig(p.usd) && read(p.quote) && t - p.quote < 10800
  const wall = idleObj(x.power_now) && idleFig(x.power_now.wall_w) ? x.power_now.wall_w : null, stand = idleStand(x)
  return {
    cards: n, tier: rated || listed, ...(!rated && listed ? {tierAssumed: true} : {}),
    size: size === 0 || REF_SIZES.includes(size) ? size : REF_SIZES.includes(n) ? n : null,
    ownJob: own, rentedNow: mode('rented'), free: stand.free, job: stand.job, tierAt: idleClock(pf.since),
    pool: fresh ? {rate: p.usd / 24 / mining, at: Math.min(t, Math.floor(p.at))} : null,
    rent: {rate: idleFig(x.price) ? x.price * 0.95 : null, util: null},
    watts: {idle: wall !== null && n > 0 && mode('rented') === 0 ? wall : null, rented: wall !== null && n > 0 && mode('rented') === n ? wall : null},
    ref: idleObj(ref) ? idleCopy(ref) : {}, ...(skip ? {out: [...skip].filter(isDay).sort()} : {})
  }
}

// ---- The optimizer's sheet: what stands now, what Lium asks for, how sure the figures are, and why. All of it is for reading. ----
// The machine now, from the host as the page gets it: {cards, rented, free, job, pay, watts, rentedWatts, set, rated, moved}
//   free     cards no rental has; null while the state of a card is not known
//   job      Lium's Default Job on the free cards: 'running' on all of them, 'part', 'none', 'own' (the owner's own job runs in its
//            place, and Lium pays no idle pay), null: not known (a silent host, a card of unknown state, nothing free)
//   pay      Lium's word on the node's idle pay: 'yes', 'no', 'held'; null: not said, a first check still to come, or every card
//            rented (its word then says nothing of an idle hour)
//   watts    the free cards' own draw, rentedWatts that of the rented ones, as read, without the rest of the machine; null where
//            one of them has no reading
//   set      the tier the owner set, rated the one Lium counts the node in; moved: Lium names another than the set one
export const IDLE_JOB = ['running', 'part', 'none', 'own']
const PAY_WORDS = {paid: 'yes', held: 'held', not_paid: 'no', unpaid: 'no', blocked: 'no', ineligible: 'no'}
export function idleStand(h) {
  const x = idleObj(h) ? h : {}, cards = (Array.isArray(x.cards) ? x.cards : []).map(c => idleObj(c) ? c : {}), n = cards.length
  const out = cards.filter(c => c.mode === 'rented'), rest = cards.filter(c => c.mode === 'pearl' || c.mode === 'standby')
  const known = n > 0 && x.online !== false && out.length + rest.length === n, free = known ? rest.length : null, mining = rest.filter(c => c.mode === 'pearl').length
  const draw = l => l.length && l.every(c => idleFig(c.watts)) ? idleFin(l.reduce((a, c) => a + c.watts, 0)) : null
  const pf = idleObj(x.platform) ? x.platform : {}, word = v => typeof v === 'string' && /^[a-z][a-z_]{1,19}$/.test(v) ? v : null, set = word(pf.tier), rated = word(pf.effective)
  return {cards: n, rented: out.length, free,
    job: x.ownPearl === true ? 'own' : !free ? null : mining === free ? 'running' : mining ? 'part' : 'none',
    pay: free && typeof x.paid === 'string' && Object.hasOwn(PAY_WORDS, x.paid) ? PAY_WORDS[x.paid] : null,
    watts: known ? draw(rest) : null, rentedWatts: known ? draw(out) : null, set, rated, moved: set !== null && rated !== null && set !== rated}
}
// The 80 % minimum of idle pay, as Lium's Idle pay page states it (read 2026-12-24): Secure only, only while a Lium Default Job runs
// on the idle node, and 80 % of what Default Jobs earn per GPU-hour on the same model AND count, once Lium has 24 GPU-hours of
// them in 24 hours. Nothing is 80 % of the target rate, of an estimate or of a booked amount; Spot and FLEX have no such minimum.
// q: {tier, now, job, key, pay}. now: Lium itself counts the node in that tier. key: refKey() of the machine. pay: {usd, hours,
// key, source, at}: what Default Jobs earned a GPU-hour, over how many GPU-hours, for which model and count, who said so and when.
// Lium publishes that nowhere the service reads, so in use there is none, and none is worked out here in its place.
// Returns {state, usd, why}. state: 'applies'; 'would' (another tier now, or the tier not confirmed); 'no' (why: 'tier', 'job',
// 'hours'); 'unknown' (why 'job'). usd: the minimum of one idle GPU-hour, only from such a figure; else null, with why:
// 'unpublished', 'source', 'other' (of another model or count), 'stale'.
export const MINIMUM = {share: 0.8, hours: 24, fresh: 86400}
export function idleMinimum(q, now) {
  const x = idleObj(q) ? q : {}, t = idleClock(now), p = idleObj(x.pay) ? x.pay : null
  if (x.tier !== 'secure') return {state: 'no', usd: null, why: 'tier'}
  if (x.job === 'none') return {state: 'no', usd: null, why: 'job'}
  if (x.job !== 'running' && x.job !== 'part') return {state: 'unknown', usd: null, why: 'job'}
  const state = x.now === true ? 'applies' : 'would', none = why => ({state, usd: null, why})
  if (!p || !idleFig(p.usd)) return none('unpublished')
  const at = idleClock(p.at)
  if (typeof p.source !== 'string' || !p.source || at === null) return none('source')
  if (typeof x.key !== 'string' || p.key !== x.key) return none('other')
  if (t === null || t < at || t - at > MINIMUM.fresh) return none('stale')
  if (!idleFig(p.hours)) return none('source')
  if (p.hours < MINIMUM.hours) return {state: 'no', usd: null, why: 'hours'}
  return {state, usd: MINIMUM.share * p.usd, why: null}
}
// What Lium asks of a machine for idle pay in any tier, as far as the host reports it: the node disk 1.5 times the GPU memory or more, the RAM
// half of it or more. Each {state: 'yes' | 'no' | 'unknown', has, need} in GB. A host reads its memory and disk in GB or in GiB (it
// does not say which), so what is met in one of the two alone is 'unknown'. The score, the ports and the price limit are not reported.
export const NEEDS = {disk: 1.5, ram: 0.5}
export function idleNeeds(h) {
  const x = idleObj(h) ? h : {}, cards = Array.isArray(x.cards) ? x.cards : [], sys = idleObj(x.sys) ? x.sys : {}
  const gpu = cards.length && cards.every(c => idleObj(c) && idleFig(c.vram) && c.vram > 0) ? cards.reduce((a, c) => a + c.vram, 0) / 1024 : null
  const one = (has, times) => {
    const need = gpu === null ? null : gpu * times, v = idleFig(has) && has > 0 ? has : null
    return {state: need === null || v === null ? 'unknown' : v >= need * 1.0737418 ? 'yes' : v < need ? 'no' : 'unknown', has: v, need}
  }
  return {disk: one(sys.disk_total, NEEDS.disk), ram: one(sys.mem_total, NEEDS.ram)}
}
// Whether the machine can be in each tier: {secure, flex, spot}, each {state, why}. state: 'now' (Lium counts it there), 'set' (the owner
// set it and Lium counts the node in another), 'yes' (Lium told the host so within `fresh` seconds), 'no' and 'unknown'. why, for 'no': 'tier-wait', 'rented', 'cluster', 'flex', 'other'.
// The tier is Lium's own word for the node (platform.effective), never the one that was set: after a move by Lium the set one is
// not taken for granted. FLEX: the host gets no answer about it, so it stays unknown unless a wait stands in its way.
// wait: idlePlan()'s (until when a tier cannot be changed), or null.
export function idleTiers(h, wait, now, fresh = 1800) {
  const x = idleObj(h) ? h : {}, t = idleClock(now), s = idleObj(x.switch) ? x.switch : {}, stand = idleStand(x), at = idleClock(s.at)
  const heard = at !== null && t !== null && t - at <= fresh && at - t <= 120
  const words = {rented: 'rented', recent_tier_change: 'tier-wait', cluster_member: 'cluster', flex_pinned: 'flex', other: 'other'}
  const one = tier => {
    if (stand.rated === tier) return {state: 'now', why: []}
    if (stand.moved && stand.set === tier) return {state: 'set', why: []}
    const said = heard && idleObj(s[tier]) ? s[tier] : null, why = []
    if (idleClock(wait) !== null) why.push('tier-wait')
    if (tier === 'spot' && stand.rented > 0) why.push('rented')
    if (said && said.ok === false) for (const w of Array.isArray(said.why) && said.why.length ? said.why : ['other']) { const k = Object.hasOwn(words, w) ? words[w] : 'other'; if (!why.includes(k)) why.push(k) }
    return {state: why.length ? 'no' : said && said.ok === true ? 'yes' : 'unknown', why}
  }
  return {secure: one('secure'), flex: one('flex'), spot: one('spot')}
}
// The plan for the free cards of a partly rented machine, as they stand now: the same rates, the free cards alone, their own draw, and
// not an hour of them rented. The machine's own draw at rest runs for the rental anyway and is not laid on them. null unless some
// cards are rented and some are free. idleCompare() reads it as any other plan.
export function idleFree(plan, stand) {
  const p = idleObj(plan) ? plan : {}, s = idleObj(stand) ? stand : {}
  if (!idleObj(p.current) || !Array.isArray(p.others) || !(nat(s.free) && s.free > 0 && nat(s.rented) && s.rented > 0)) return null
  const of = y => ({...y, cards: s.free, rent: {rate: null, bonus: null, util: 0, utilSource: null}, watts: {idle: idleFig(s.watts) ? s.watts : null, rented: null}, kwh: null,
    assumes: idleWords(y.assumes).filter(w => w !== 'rent' && w !== 'util')})
  return {...p, current: of(p.current), others: p.others.filter(idleObj).map(of)}
}
// What the machine's idle time was paid of late, from days that can be relied on: {n, from, to, low, median, high, usd, hours} or null.
// rows: its days as idleDays() takes them; cut: daysOut() of them (or its days, a Set or a list), whose days are left out, as is a day Lium itself called wrong (odd), one
// that is not settled and one without a rate. usd and hours: all of those days together. Only the idle pay of a day is read: an
// adjustment on that day (adj), a credit or a correction of earlier days, is another line of the ledger and never comes in here.
export function idleReal(rows, cut) {
  const out = outSet(idleObj(cut) && !(cut instanceof Set) ? cut.out : cut)
  const kept = (Array.isArray(rows) ? rows : []).filter(d => idleObj(d) && isDay(d.day) && d.settled === true && d.today !== true && d.odd !== true && !(out && out.has(d.day)) && idleRate(d) !== null)
    .sort((a, b) => a.day < b.day ? -1 : 1), rates = kept.map(d => usd(idleRate(d)))
  return rates.length ? {n: rates.length, from: kept[0].day, to: kept.at(-1).day, low: Math.min(...rates), median: median(rates), high: Math.max(...rates),
    usd: usd(kept.reduce((a, d) => a + d.pay, 0)), hours: kept.reduce((a, d) => a + d.secs, 0) / HOUR} : null
}
// One hour of one card, idle beside rented: {idle, rented, share}. idle and rented: {gross, power, net, perKwh}, each figure null where
// something of it is not known. s: idleStrategy()'s answer; w: {idle, rented} the draw it was worked out with, n: {idle, rented} the cards
// that draw it; rent: the provider's share of a rented card-hour. perKwh: dollars for each kWh the card's part of the draw takes.
// share: the idle hour's pay as a part of the rented one's. The rented extra and the payout fee are in neither.
export function idleHours(s, w, n, rent, price) {
  const x = idleObj(s) ? s : {}, watts = idleObj(w) ? w : {}, cards = idleObj(n) ? n : {}
  const one = (gross, draw, count) => {
    const kw = idleFig(draw) && nat(count) && count > 0 ? draw / 1000 / count : null, power = kw !== null && idleFig(price) ? kw * price : null, g = idleFig(gross) ? gross : null
    return {gross: g, power, net: g !== null && power !== null ? g - power : null, perKwh: g !== null && kw ? idleFin(g / kw) : null}
  }
  const idle = one(idleObj(x.hour) ? x.hour.gross : null, watts.idle, cards.idle), rented = one(rent, watts.rented, cards.rented)
  return {idle, rented, share: idle.gross !== null && rented.gross ? idleFin(idle.gross / rented.gross) : null}
}
// How far the estimate of the present strategy can be relied on: {level, why}, level 'high' | 'medium' | 'low' | 'none', why the
// reasons of that very level (none for 'high').
//   none    'figure'  no exact figure for an idle hour
//           'days'    fewer than IDLE.days (3) reliable settled days
//   low     'unpaid'  Lium does not pay the node's idle time now, or the strategy cannot pay now
//           'tier'    the tier is the listed one, not confirmed by Lium
//           'job'     no word that a Default Job runs, where the pay hangs on it
//           'apart'   the settled rate lies more than IDLE.warn (30 %) from the estimate
//   medium  'few'     fewer than IDLE.base (7) reliable settled days
//           'near'    the settled rate lies more than IDLE.watch (15 %) from it
//           'spread'  the settled days lie further from each other than IDLE.high (50 %) of their median
//           'full-rates'  the rate is Lium's FLEX estimate; 'draw' a part of the draw alone; 'what-if' a typed value is used
//   high    none of these
// q: {s: idleStrategy(), real: idleReal(), stand: idleStand(), part, whatIf}. part: the figures are for the free cards alone.
export function idleTrust(q) {
  const x = idleObj(q) ? q : {}, s = idleObj(x.s) ? x.s : {}, r = idleObj(x.real) ? x.real : null, n = r && nat(r.n) ? r.n : 0, takes = idleWords(s.assumes)
  const pay = s.status === 'ok' && idleObj(s.hour) && idleFig(s.hour.gross) ? s.hour.gross : null, off = pay && r && idleFig(r.median) ? Math.abs(r.median - pay) / pay : null
  const say = l => l.filter(([, on]) => on).map(([k]) => k)
  const none = say([['figure', pay === null], ['days', n < IDLE.days]])
  if (none.length) return {level: 'none', why: none}
  const low = say([['unpaid', s.blocked === true || idleObj(x.stand) && x.stand.pay === 'no'], ['tier', takes.includes('tier')], ['job', takes.includes('job')], ['apart', off === null || off > IDLE.warn]])
  if (low.length) return {level: 'low', why: low}
  const mid = say([['few', n < IDLE.base], ['near', off > IDLE.watch], ['spread', r.median > 0 && (r.high - r.low) / r.median > IDLE.high], ['full-rates', takes.includes('full-rates')], ['draw', x.part === true], ['what-if', x.whatIf === true]])
  return mid.length ? {level: 'medium', why: mid} : {level: 'high', why: []}
}
// The one sentence of the sheet, as a word: {k, id, diff}. It names no order, and nothing acts on it.
//   'unpaid'  Lium does not pay the node's idle time now: that comes before any comparison
//   'days'    fewer reliable settled days than IDLE.days: nothing is compared
//   'blank'   the present strategy has no whole figure
//   'best', 'other'  ranked by idleCompare(): the present one, or the one named, has the highest net a day
//   'more'    another one shows a higher net for an idle hour, but rests on assumptions; id, diff: the highest of them
//   'keep'    none that could be compared shows a higher one
//   'alone'   there is nothing to compare with
// c: idleCompare()'s answer; days: the reliable settled days; stand: idleStand().
export function idleWhy(c, days, stand) {
  const x = idleObj(c) ? c : {}, s = idleObj(x.current) ? x.current : {}, none = k => ({k, id: null, diff: null})
  if (s.blocked === true && idleWords(s.why).includes('blocked:no-default-job') || idleObj(stand) && stand.pay === 'no' && s.id !== 'own-job') return none('unpaid')
  if (!(nat(days) && days >= IDLE.days)) return none('days')
  if (s.status !== 'ok') return none('blank')
  if (x.ranked === true) return x.best === s.id ? none('best') : {k: 'other', id: idleTag(x.best), diff: null}
  const rows = (Array.isArray(x.others) ? x.others : []).filter(y => idleObj(y) && num(y.hourDiff))
  if (!rows.length) return none('alone')
  const top = rows.reduce((a, y) => y.hourDiff > a.hourDiff ? y : a)
  return Math.round(top.hourDiff * 1000) >= 1 ? {k: 'more', id: idleTag(top.id), diff: top.hourDiff} : none('keep')
}
// The power limit of a card and what Lium lets it be (its GPU power cap and Troubleshooting pages, read 2026-12-24): on the host not under 80 % of
// the card's default, not under 90 % while it is rented (or the limit the rental began with), and for the Pearl job its own share (POWER_RULE) of the default
// or, for some models, a figure of its own. c: a card with its limit now (cap) and, where the host reports it (none does today), its
// default (def). named: what Lium says of this very model, {base, least}, from the caller: base stands in for a default that is not
// reported, least is the Pearl job's own figure. Returns {now, base, least, most, rented, whole, state}: least the lowest limit that
// keeps every rule that can be told, most the default; whole: whether all of them could be told. state: 'below', 'least', 'room',
// 'above' (over the default), 'unknown'. It says what is allowed and nothing of what a limit would earn: the hash rate at another
// one is not known.
// The shares are whole percents of a card's default power limit: watts, never money.
export const POWER_RULE = {host: 80, rented: 90, pearl: 70}
export function powerRoom(c, named = null) {
  const x = idleObj(c) ? c : {}, own = idleObj(named) ? named : {}, watt = v => idleFig(v) && v > 0 ? v : null
  const now = watt(x.cap), base = watt(x.def) ?? watt(own.base), rented = x.mode === 'rented'
  const pearl = rented ? null : watt(own.least) ?? (base === null ? null : base * POWER_RULE.pearl / 100)
  const least = [base === null ? null : base * (rented ? POWER_RULE.rented : POWER_RULE.host) / 100, pearl].filter(v => v !== null)
  const low = least.length ? Math.max(...least) : null
  return {now, base, least: low, most: base, rented, whole: base !== null,
    // Rented and under 90 %, but not under what the host must keep: allowed where the rental began with it, which nobody reports.
    state: now === null || low === null || rented && now < low - 0.5 && now >= base * POWER_RULE.host / 100 - 0.5 ? 'unknown' : now < low - 0.5 ? 'below' : base !== null && now > base + 0.5 ? 'above' : now <= low + 0.5 ? 'least' : 'room'}
}
// ---- Marks: what someone with standing said about a day's money, kept beside the ledger (owner, 2026-12-22) ----
// A mark is content, not code: a row written by hand from Lium's own words (its support, an announcement), with where and
// when they were said. It never changes an amount, never settles a day and never opens one again: the ledger's states stay
// what they are, and a mark stands beside them as a second, separate answer (what a check of the day found). The kinds:
//   underbooked  Lium's support said its books show less than was earned (a fault in the booking). With a reference amount
//                for that very account, host, day and part (ref) the day reads "underbooked"; without one the mark only
//                says the account may be affected ("to check").
//   delay        Lium said a part of a day settles late, and about when.
//   incident     Lium said something happened in a stretch of time (from, to): information only. It states no amount and is
//                read against a host's own idle time alone (incidentCheck).
//   carry        a part of the booking of `day` belongs to hours of the days after it, up to `to` (owner, 2026-12-23). It names an account;
//                usd only where Lium gave the amount. It moves nothing: both days keep their bookings, and neither has a rate (carryOf).
//   adjust       one adjustment of one booking: an account, one day, one part, one amount (usd, below zero for one that takes back). It
//                counts for the case of its own host and day alone, once by its id, only while its state is 'corrected': made, and only
//                where Lium's ledger shows it: line, the id of the ledger's own line for it, or into: 'day', where the day's own line was
//                corrected by it. With neither it is what somebody said of an amount, and adds nothing (bookingCheck: said).
//                'open' is announced and has not come; 'declined' was refused; 'revoked' was taken back.
//   paid         Lium's support said that a day of this account was paid. A word, not a payout record: a note beside it (payState).
//   basis        the basis the idle work of these days was booked on (basisOf). With an account: days of it whose lower booking Lium's support
//                spoke of, shown as "Legacy booking basis · Adjustment undecided" while nothing is decided. Without one: a word on the basis
//                of a day alone, never on anybody's money, so it has no pay. In neither case does it hold an amount: a row with one is not read.
// carry, adjust and paid are about one account's money, so a row of them that names no account is not read: nothing is said to everyone by it.
// Rows of one id, in one workspace and about one account and host, are statements about one mark. The row with the highest
// rev stands, among equal revs the one told later (told: a number of seconds; a row without one counts as told before every
// row that has one), and a revoked mark is as if never made. That holds for rows that can be read in full: id is text, rev
// is absent (0) or a whole number, type, part and state are known words, day is a UTC day, workspace and account are each
// absent or text that is not empty, host is absent, such text or a whole number from 0 to 63 (both kinds pass the service's
// own check of a mark row, MARK.host in money.mjs), a host is named only beside an account, told is absent or a number,
// expected is absent or a UTC day, an incident has from before to, a carry has a later day as to and no amount or one from zero up, and
// an adjust has an amount other than zero and no to. A row that fails any of these is not read (marksRead
// counts it), and it is not passed over either. A mark is IN DOUBT (doubt: true, and why) when
//   'unread'  a row of its id and workspace could not be read and is not older than the row that stands (its rev is no
//             whole number, or is not below the standing one). A row whose workspace itself cannot be read counts against
//             the marks of its id in every workspace.
//   'tie'     two different rows share the highest rev and the same told.
//   'owner'   the row that stands is no revocation, and a row of its id and workspace that is about another account or
//             host is not older than it (its rev is not below the standing one). A mark keeps its account and host, so
//             such a row is a revision gone astray or an id used twice: it is never taken as this mark's revision, and it
//             makes a mark of its own.
// (why names the first of the three that holds.) A mark in doubt is never read as firm and never dropped: it comes out
// whatever its state says, and a check reads it as "to be checked". The same row given twice is one statement. An id with
// no readable row gives no mark. A row of another workspace is no statement about this workspace's mark, whatever its id.
// Nothing of a mark is ever added to a total: a gap is a difference to a reference, not money owed, and what support said
// of a cause is its word, not a finding of the dashboard's.
// row: {id, rev, type, state, day, to?, part, workspace?, account?, host?, cause?, level?, pay?, source?, told?, expected?, ref?, was?, adj?, usd?, mark?, named?, line?, into?, basis?, from?, note?}
//   state          open | corrected | declined | revoked: these four and no other
//   workspace      whose mark it is, where the marks of several workspaces can meet: never about another workspace
//   account, host  whom it is about; both absent: everyone (an event of the whole platform); an account alone: every host
//                  of that account. A host is named beside its account only, because two accounts can have a host of one
//                  name: a row that names a host and no account is not read, and is told to nobody.
//   to             underbooked, delay: the last day of a range of days. incident: the end of its stretch, in seconds.
//   from           incident: the start of its stretch, in seconds. A stretch over midnight is written as one row for each day.
//   ref            {usd, basis}: the reference for exactly that host, day and part, in dollars, and what it rests on
//   was            the amount booked when the mark was made, as the ledger had it once the day had finished settling (a
//                  day that still settles grows by itself, which is no correction). What the bill shows above it later,
//                  by more than half a cent, is a correction in the bill.
//   adj            an adjustment line Lium booked for it (a correction beside the bill): the same money, never added to it
//   named          underbooked: the parts of the difference Lium gave a cause for, [{cause, usd, approx?, source?, told?}], in dollars, for
//                  this very day and host. A correction up to them leaves nothing open; they are given to no other day and no GPU.
//   basis          basis: 'legacy' (also where it is absent) or 'chain'
//   line, into     adjust: where Lium's ledger shows it, above
//   cause          what the difference comes from, by the word of whoever made the mark, one of MARK_CAUSES:
//                  'missing-reports' (hours without validator reports), 'eligibility' (fewer hours or cards could be paid),
//                  'dilution' (shared slots, or less paid by the network), 'price' (a market or token price), 'delay' (settles
//                  late), 'accounting' (the books do not agree), 'underbooked' (Lium's books show less than was earned),
//                  'unknown'
//   level          whose word it is, one of MARK_LEVELS: 'official' (Lium's own statement), 'provider' (another provider's
//                  report), 'dashboard' (this page's own numbers)
//   pay            what was said of making it good, one of MARK_PAYS: 'undecided', 'partial', 'full', 'declined'
// cause, level and pay are optional, and a row without them reads as it did before there were any. A value that is not on its
// list is no word: it is dropped where a result hands the words on (bookingCheck, marksHistory, idleState), and never a reason
// not to read the row. Two of the words say how firm a mark is:
//   level  only Lium's own statement makes a day read "underbooked": a row without a level, 'official', or 'support', the word
//          rows carried before this list. With 'provider', with 'dashboard', and with a level that is there and is no word of
//          the list (whose word it is cannot be told), the day is "to be checked" at most, its numbers read beside that.
//   cause  a mark that names a cause outside the books (missing-reports, eligibility, dilution, price, delay) is no word on a
//          fault of the booking, and its day reads the same way.
// A later revision replaces the cause like every other field of the row. The earlier one is in marksHistory() and nowhere else:
// no check hands it on. A mark in doubt has no standing words either: which of its rows stands is not sure.
// No field of a row is a factor: a share of what was booked is a result for one host and day (bookingCheck: share), and nothing
// here takes one, keeps one, or works out another day, host or amount with one.
export const MARKS = ['underbooked', 'delay', 'incident', 'carry', 'adjust', 'paid', 'basis']
// The kinds that are about one account's money: a row of them names it.
export const MARK_OWN = ['carry', 'adjust', 'paid']
const markOwn = r => r.type === 'basis' ? r.part === 'idle' && (r.basis == null || r.basis === 'legacy' || r.basis === 'chain') && ['ref', 'was', 'adj', 'usd', 'named'].every(k => r[k] == null) && (r.account != null || r.pay == null) :
  !MARK_OWN.includes(r.type) || r.account != null && (r.mark == null || markName(r.mark)) && (r.type !== 'carry' || isDay(r.to) && r.to > r.day && (r.usd == null || amt(r.usd))) &&
  (r.type !== 'adjust' || num(r.usd) && r.usd !== 0 && r.to == null)
export const MARK_CAUSES = ['missing-reports', 'eligibility', 'dilution', 'price', 'delay', 'accounting', 'underbooked', 'unknown']
export const MARK_LEVELS = ['official', 'provider', 'dashboard']
export const MARK_PAYS = ['undecided', 'partial', 'full', 'declined']
const MARK_OUTSIDE = ['missing-reports', 'eligibility', 'dilution', 'price', 'delay']
const MARK_STATES = ['open', 'corrected', 'declined', 'revoked']
const markName = v => v == null || typeof v === 'string' && v !== ''
const markHost = v => markName(v) || Number.isSafeInteger(v) && v >= 0 && v < 64
// A time in whole seconds: any finite number, its fraction dropped. Anything else is no time.
const markTime = t => num(t) ? Math.floor(t) : null
// A row as text with its keys in order (four levels deep), to tell two rows apart and to order them whatever order they came in.
const markText = (v, deep = 0) => v === null || typeof v !== 'object' ? (typeof v === 'string' ? JSON.stringify(v) : String(v)) : deep > 3 ? '~' :
  Array.isArray(v) ? '[' + v.map(x => markText(x, deep + 1)).join() + ']' : '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + markText(v[k], deep + 1)).join() + '}'
// In doubt: marksRead said so, or the state is none of the four (a row that did not come through marksRead).
const markDoubt = m => m.doubt === true || !MARK_STATES.includes(m.state)
// The words of a row that are on their lists. The words that stand: none while the mark is in doubt.
const markWords = m => ({...(MARK_CAUSES.includes(m.cause) ? {cause: m.cause} : {}), ...(MARK_LEVELS.includes(m.level) ? {level: m.level} : {}), ...(MARK_PAYS.includes(m.pay) ? {pay: m.pay} : {})})
const markStanding = m => markDoubt(m) ? {} : markWords(m)
// Whether a mark is Lium's own statement, and whether it is one on a fault of the booking.
const markSaid = m => m.level == null || m.level === 'official' || m.level === 'support'
const markFirm = m => markSaid(m) && !MARK_OUTSIDE.includes(m.cause)
// The marks that stand, with what could not be read. dropped: rows that were not read in full (they are in no mark);
// doubt: marks that came out in doubt.
export function marksRead(rows) {
  // sets: the rows of one workspace and id, each with the rows of every account and host it names (who) and the highest rev
  // of a row that was not read (bad). lost: by id, the same for rows whose workspace could not be read.
  const sets = new Map(), lost = new Map()
  let dropped = 0, doubt = 0
  for (const r of Array.isArray(rows) ? rows : []) {
    if (r === null || typeof r !== 'object' || Array.isArray(r) || typeof r.id !== 'string' || !r.id) { dropped++; continue }
    const rev = r.rev == null ? 0 : nat(r.rev) ? r.rev : null, from = markTime(r.from), to = markTime(r.to)
    if (!markName(r.workspace)) { dropped++; lost.set(r.id, Math.max(lost.get(r.id) ?? -1, rev ?? Infinity)); continue }
    const key = JSON.stringify([r.workspace ?? null, r.id]), set = sets.get(key) ?? {id: r.id, key, bad: -1, who: new Map()}
    sets.set(key, set)
    if (rev === null || !isDay(r.day) || !MARKS.includes(r.type) || !PARTS.includes(r.part) || !MARK_STATES.includes(r.state) ||
      !markName(r.account) || !markHost(r.host) || r.host != null && r.account == null || r.told != null && !num(r.told) ||
      r.expected != null && !isDay(r.expected) || r.type === 'incident' && !(from !== null && to !== null && from < to) || !markOwn(r)) {
      dropped++; set.bad = Math.max(set.bad, rev ?? Infinity); continue
    }
    const name = JSON.stringify([r.account ?? null, r.host ?? null]), e = set.who.get(name) ?? {row: null, rev: -1, told: -Infinity, text: null, tie: false}
    set.who.set(name, e)
    const told = num(r.told) ? r.told : -Infinity
    if (rev > e.rev || rev === e.rev && told > e.told) Object.assign(e, {row: r, rev, told, text: null, tie: false})
    else if (rev === e.rev && told === e.told) {
      const a = e.text ?? markText(e.row), b = markText(r)
      if (a !== b) e.tie = true
      if (b < a) { e.row = r; e.text = b } else e.text = a
    }
  }
  const found = []
  for (const set of sets.values()) {
    const bad = Math.max(set.bad, lost.get(set.id) ?? -1)
    // top, next: the two highest revs that stand among the accounts and hosts of the id. A row about another account or
    // host is not older than the one that stands here exactly when next is not below this one's rev.
    let top = -1, next = -1
    for (const e of set.who.values()) if (e.rev > top) { next = top; top = e.rev } else if (e.rev > next) next = e.rev
    for (const [name, e] of set.who) {
      const why = bad >= e.rev ? 'unread' : e.tie ? 'tie' : next >= e.rev && e.row.state !== 'revoked' ? 'owner' : null
      if (why === null && e.row.state === 'revoked') continue
      const m = {...e.row, rev: e.rev}
      if (why !== null) { m.doubt = true; m.why = why; doubt++ }
      found.push({m, at: set.key + name})
    }
  }
  // By day, then id; marks of one day and id (other workspaces, accounts or hosts) by those names, so that the order of the rows never shows.
  found.sort((a, b) => a.m.day < b.m.day ? -1 : a.m.day > b.m.day ? 1 : a.m.id < b.m.id ? -1 : a.m.id > b.m.id ? 1 : a.at < b.at ? -1 : 1)
  return {marks: found.map(f => f.m), dropped, doubt}
}
export function marksNow(rows) { return marksRead(rows).marks }
// Every revision of one mark that can be read, oldest first (by rev, then told), each with the one it replaced: the record of what
// was said and when, for showing. who: {account?, host?, workspace?}, a mark's own names (a mark itself will do; none: a mark said
// for everyone). Another account's, host's or workspace's row of the same id is another mark's and is never in the list.
// An entry: {rev, told, status, state, cause?, level?, pay?, source, mark, replaced, by, doubt?, why?}
//   status    'standing'    the revision that stands: the only one a check may speak of
//             'superseded'  a later revision replaced it (by.state 'revoked': the mark was withdrawn with it)
//             'revoked'     the row is itself the revocation, replaced later or not
//             'doubt'       the newest rows, of which none is sure to stand (why: as marksRead() says it)
//   told      seconds, or null; source: where it was said, or null
//   mark      the row, with its rev and without words that are not on their lists. An incident's row has no amounts.
//   replaced  the revision before it: {rev, told, status, state, cause?, level?, pay?}, null for the first; by: the one after it,
//             in the same form, null for the last
// Rows that differ under one rev and told are entries side by side: neither replaced the other. The same row given twice is one.
// A row that cannot be read is no entry; where it leaves the mark in doubt, the newest entry says so.
export function marksHistory(rows, id, who) {
  const w = idleObj(who) ? who : {}, about = r => ['account', 'host', 'workspace'].every(k => (r[k] ?? null) === (w[k] ?? null))
  const mine = typeof id === 'string' && id !== '' && Array.isArray(rows) ? rows.filter(r => idleObj(r) && r.id === id) : []
  const steps = new Map()
  for (const r of mine) if (about(r) && marksRead([r]).dropped === 0) {
    const rev = r.rev ?? 0, told = r.told ?? null, at = JSON.stringify([rev, told]), step = steps.get(at) ?? {rev, told, rows: new Map()}
    step.rows.set(markText(r), r)
    steps.set(at, step)
  }
  const list = [...steps.values()].sort((a, b) => a.rev - b.rev || (a.told ?? -Infinity) - (b.told ?? -Infinity))
  const now = marksRead(mine).marks.find(about), brief = e => ({rev: e.rev, told: e.told, status: e.status, state: e.state, ...markWords(e)})
  const made = list.map((step, i) => [...step.rows].sort((a, b) => a[0] < b[0] ? -1 : 1).map(([, r]) => {
    const {cause, level, pay, ...rest} = r, words = markWords(r), newest = i === list.length - 1
    if (r.type === 'incident') for (const k of ['ref', 'was', 'adj']) delete rest[k]
    return {rev: step.rev, told: step.told, status: newest && now?.doubt ? 'doubt' : r.state === 'revoked' ? 'revoked' : newest ? 'standing' : 'superseded', state: r.state, ...words,
      source: typeof r.source === 'string' ? r.source : null, mark: {...rest, rev: step.rev, ...words}, replaced: null, by: null, ...(newest && now?.doubt ? {doubt: true, why: now.why} : {})}
  }))
  made.forEach((step, i) => step.forEach(e => { if (i > 0) e.replaced = brief(made[i - 1][0]); if (i + 1 < made.length) e.by = brief(made[i + 1][0]) }))
  return made.flat()
}
// The marks about one part of one day. q: {workspace?, account, host, day, part}. A mark that names a workspace, an account
// or a host is about that one only: a query that does not name it, or names another, matches no such mark (a host given as
// a number is another name than the same digits as text). A mark whose name is none (see the row format above), or that
// names a host and no account, matches nothing.
const markNamed = (name, asked) => name == null || typeof name === 'string' && name !== '' && asked === name
export const marksFor = (marks, q) => (Array.isArray(marks) ? marks : []).filter(m => m !== null && typeof m === 'object' && PARTS.includes(m.part) &&
  m.part === q?.part && isDay(m.day) && isDay(q?.day) && q.day >= m.day && q.day <= (isDay(m.to) && m.to >= m.day ? m.to : m.day) &&
  markNamed(m.workspace, q.workspace) && markNamed(m.account, q.account) && (m.host == null || m.account != null && markHost(m.host) && q.host === m.host))
// Said for everyone, not for one account or host: a mark that names no account (marksFor hands on no mark that names a
// host without one).
const markWide = m => m.account == null
// The UTC days whose booked amounts are no measure of a machine: those with a standing "underbooked" mark about this host, or with a "basis"
// mark that names its account and says the old basis (one said for everyone says nothing of an amount), as a Set for the `out` of idleDays(), idleThen(), idlePlan(), idleFacts() and refDay(). q: {account, host, workspace?, part?} (part:
// idle when not given). It is every such mark marksFor() finds: about the host, its account or everyone, each day of its range,
// whatever Lium said of paying (open, corrected and declined alike: the amount in the books is what misled). Only Lium's own
// statement on its booking counts (markFirm), and never a mark in doubt. A range is taken for ten years of days at most.
export function marksOut(marks, q) {
  const out = new Set(), {account, host, workspace, part} = idleObj(q) ? q : {}
  for (const m of Array.isArray(marks) ? marks : []) {
    if (!idleObj(m) || !(m.type === 'underbooked' ? markFirm(m) : m.type === 'basis' && !markWide(m) && m.basis !== 'chain' && markSaid(m)) || markDoubt(m) || m.state === 'revoked') continue
    if (!marksFor([m], {account, host, workspace, part: part ?? 'idle', day: m.day}).length) continue
    const last = isDay(m.to) && m.to > m.day ? m.to : m.day
    for (let d = m.day, n = 0; n < 3660 && isDay(d) && d <= last; d = shift(d, 1), n++) out.add(d)
  }
  return out
}
// The carry-over a day is part of: {mark, role, usd, source, told}, or null. q: {account, host, day, part?, workspace?} (part: idle when not
// given). role: 'holds' on the day whose booking has hours of later days in it, 'moved' on the days those hours are of. usd: null unless Lium
// gave the amount. Nothing is added to one day or taken from the other by it.
export function carryOf(marks, q) {
  const x = idleObj(q) ? q : {}, m = marksFor(marks, {...x, part: x.part ?? 'idle'}).find(m => m.type === 'carry' && !markDoubt(m) && m.state !== 'revoked')
  return m ? {mark: m, role: x.day === m.day ? 'holds' : 'moved', usd: amt(m.usd) ? m.usd : null, source: typeof m.source === 'string' ? m.source : null, told: num(m.told) ? m.told : null} : null
}
// The delays among the marks, as settlements() and findings() take them: Lium's own word on a delay that is still open, and not in doubt.
// This is the one way an expected booking day comes to be. workspace: whose marks they are, where several workspaces' can meet.
export const delaysOf = (marks, workspace) => (Array.isArray(marks) ? marks : []).filter(m => idleObj(m) && m.type === 'delay' && m.state === 'open' && !markDoubt(m) && markSaid(m) && isDay(m.day) &&
  ['rent', 'idle', 'extra'].includes(m.part) && (m.expected == null || isDay(m.expected)) && markNamed(m.workspace, workspace) && (m.host == null || m.account != null))
  .map(m => ({day: m.day, to: isDay(m.to) ? m.to : null, part: m.part, expected: m.expected ?? null, by: 'lium', account: m.account ?? null, host: m.host ?? null, said: num(m.told) ? m.told : null}))
// The second answer of a day's part: how what is booked stands against a reference for the same hours and cards.
// booked: dollars booked for the part, null while there is no figure. ref: {usd, fits, basis}: a reference the caller has
// for the same day, cards and coverage (fits not true, or usd not above zero: no share is worked out from it).
// What is booked wins over what a mark says:
// state: above (the bill is above the reference, with or without a mark) | corrected (an increment is on file: the bill rose
//        above the mark's `was` by more than half a cent, else an adjustment line) | match | declined (the mark says so
//        and nothing was added) | underbooked (support's word AND a reference for this very account, host and day, and no
//        increment) | below (numbers only) | check (the account may be affected, or a mark is in doubt: nothing to
//        compare) | nodata
//        Which mark is read where several fit: the first in marksNow's order that is exact (for this very account, host
//        and single day, with a reference above zero, Lium's own word on its booking (markFirm), and not in doubt); it is
//        the mark shown. With none exact: the first that is open or in doubt, else the first; among open ones Lium's own
//        word on its booking before any other.
//        A mark for this very host and day that is not Lium's word (level provider or dashboard) never reads underbooked,
//        corrected or declined. Its reference is used where the caller has none that fits, so that the day reads below, match
//        or above by the numbers, with check: true while the mark is open ("below, to be checked").
// cause, level, pay: the words of the mark shown, each only where the row has it and it is on its list; none while the mark
//        is in doubt. pay is what was said, not what the books show: see claimed, and idleState() for the answer to show.
// share = booked / reference, gap = reference - booked, left = what of the gap is still open: all from unrounded values.
// share and left are null where they would be no finite number; the state is told from the amounts all the same.
// "More than half a cent" is told in whole millionths of a dollar, the unit the service stores: each amount is rounded to
// the millionth by micro() and the whole numbers are compared, so a difference of exactly half a cent is never more than
// half a cent, whatever the two amounts are. Amounts micro() does not take (a thousand million dollars or more) are
// compared as the numbers they are.
// increment: what Lium added since the mark, counted ONCE: by the revised bill where it rose by more than half a cent, else
// by the adjustment line at its own amount (twice: both are on file; the line is the same correction and is not added
// again). outcome: full | partial (an increment came, by the amounts) | none (declined, and nothing came) | null.
// The adjustments on file as rows of their own ('adjust', for the same account, host, day and part, of no other case, made and not in
// doubt) take the place of the mark's own adj: they are added up, each id once, and beside the revised bill only what the bill does not
// show yet is counted. The bill cannot say which adjustment it holds, so of the two sums the larger one counts, never both: a day whose
// bill rose and whose adjustment is a different one still reads as partly open, until the ledger's own total says otherwise. Where the
// bill at the time of the mark (was) is not known, nobody can say whether an adjustment is in it: it is named and not added.
// Only what the ledger shows is counted (line, into: above), one ledger line once whatever ids it was told under. A row with into: 'day' is in
// the bill by its own word: where the bill rose by it, a line beside the bill is another event and counts in full. said: {n, usd}, the rows
// somebody spoke of and the ledger does not show: not counted.
// named: the parts of the gap Lium gave a cause for (the mark's own). An increment that leaves no more than they come to closes the case
// (outcome 'full'), and left then still tells the difference to the reference.
// With such rows the answer has: line, what they add beside the bill; events, their ids. apart: {n, usd}, the adjustments of this account,
// day and part that name no host: they are the account's, belong to no machine's gap, and close none.
// claimed: only where the mark's word is not what the books show: 'corrected' with no increment on file (state corrected, or
// pay partial or full), 'declined' where an increment came all the same. check: an open or doubtful mark is on the day and none is exact (a mark Lium closed
// that is not for this very host and day leaves the day as the numbers read). doubt: true where the mark shown is in doubt.
const HALF_CENT = 0.005, HALF_CENT_MICRO = 5000
// Whether a is above b + c by more than half a cent.
const markAbove = (a, b, c = 0) => {
  const x = micro(a), y = micro(b), z = micro(c)
  return x !== null && y !== null && z !== null ? x - y - z > HALF_CENT_MICRO : a - b - c > HALF_CENT
}
// The named parts of a mark, in dollars, or null where it has none that can be read in full.
const namedOf = m => Array.isArray(m?.named) && m.named.length > 0 && m.named.length <= 8 && m.named.every(n => idleObj(n) && amt(n.usd)) ? m.named : null
const inLedger = m => m.into === 'day' || typeof m.line === 'string' && m.line !== ''
export function bookingCheck(booked, ref, marks, q) {
  const all = marksFor(marks, q).filter(m => m.type === 'underbooked' && (markDoubt(m) || m.state !== 'revoked'))
  const open = all.filter(m => markDoubt(m) || m.state === 'open')
  const own = m => !markDoubt(m) && m.host != null && !(isDay(m.to) && m.to > m.day) && amt(m.ref?.usd) && m.ref.usd > 0
  const exact = all.find(m => own(m) && markFirm(m)) ?? null, fits = ref?.fits === true && amt(ref.usd) && ref.usd > 0
  // Another's word for this very host and day: the reference it names, where the caller has none.
  const other = exact || fits ? null : open.find(own) ?? all.find(own) ?? null
  const has = amt(booked), base = exact ? exact.ref.usd : fits ? ref.usd : other ? other.ref.usd : null
  const shown = exact ?? open.find(m => markDoubt(m) || markFirm(m)) ?? (open.includes(other) ? other : open[0]) ?? all[0] ?? null
  const out = {state: exact || open.length ? 'check' : 'nodata', share: null, gap: null, left: null, ref: base, booked: has ? booked : null,
    basis: base === null ? null : (exact ?? other ?? {ref}).ref.basis ?? null,
    mark: shown, check: !exact && open.length > 0, increment: 0, twice: false, outcome: null, ...(shown ? markStanding(shown) : {})}
  if (shown && markDoubt(shown)) out.doubt = true
  const told = marksFor(marks, q).filter(m => m.type === 'adjust' && !markDoubt(m) && m.state === 'corrected' && markSaid(m)), word = told.filter(m => !inLedger(m) && (m.mark == null || m.mark === exact?.id))
  const rows = told.filter(m => inLedger(m) && (m.into === 'day' || told.find(o => o.line === m.line && o.into !== 'day') === m)), loose = rows.filter(m => m.host == null)
  if (word.length) out.said = {n: word.length, usd: usd(word.reduce((s, m) => s + (micro(m.usd) ?? 0), 0))}
  if (loose.length) out.apart = {n: loose.length, usd: usd(loose.reduce((s, m) => s + (micro(m.usd) ?? 0), 0))}
  if (base === null || !has) return out
  const finite = x => Number.isFinite(x) ? x : null
  const share = finite(booked / base), gap = base - booked, above = markAbove(booked, base)
  if (!exact) return {...out, share, gap, left: gap, state: markAbove(base, booked) ? 'below' : above ? 'above' : 'match'}
  const byBill = amt(exact.was) && markAbove(booked, exact.was) ? booked - exact.was : 0, made = rows.filter(m => m.host === exact.host && (m.mark == null || m.mark === exact.id))
  // The rows the bill holds by their own word explain that much of its change; what is beside the bill is counted against the rest of it.
  const total = list => usd(list.reduce((s, m) => s + (micro(m.usd) ?? NaN), 0)), events = total(made.filter(m => m.into !== 'day')), inBill = total(made.filter(m => m.into === 'day')), change = amt(exact.was) && num(inBill) ? booked - exact.was - inBill : null
  const byRows = !made.length || change === null || !num(events) ? 0 : events > 0 ? Math.max(0, events - Math.max(0, change)) : Math.min(0, events - Math.min(0, change)), parts = namedOf(exact)
  const byLine = made.length ? Math.max(0, events) : amt(exact.adj) ? exact.adj : 0, line = made.length ? usd(micro(byRows)) ?? 0 : byBill ? 0 : byLine
  const added = byBill > 0 || (made.length ? line > 0 : byLine > 0), closed = !markAbove(base, booked, line + (parts ? parts.reduce((s, n) => s + n.usd, 0) : 0)), said = exact.state
  if (said === 'corrected' && !added || said === 'declined' && added) out.claimed = said
  else if (added ? exact.pay === 'declined' : exact.pay === 'partial' || exact.pay === 'full') out.claimed = added ? 'declined' : 'corrected'
  return {...out, share, gap, left: finite(base - booked - line), increment: made.length ? byBill + line : byBill || byLine, twice: byBill > 0 && byLine > 0, ...(made.length ? {line, events: made.map(m => m.id).sort()} : {}),
    outcome: added ? closed ? 'full' : 'partial' : said === 'declined' ? 'none' : null,
    state: above ? 'above' : added ? 'corrected' : closed ? 'match' : said === 'declined' ? 'declined' : 'underbooked'}
}
// What of a check still stands: {kind, left}, null where nothing does. left: dollars, null where there is nothing to compare with.
//   'review'    Lium's own word on its booking and an amount still open ("booked, idle booking discrepancy under review")
//   'refused'   Lium declined; the difference stays in sight
//   'variance'  the numbers alone ("a difference, not verified")
//   'check'     the account may be affected, or a mark is in doubt
// Only the ledger's own total or an adjustment of this very case ends it: no payout, no settled day, no word on other days and no time.
// It is a difference to a reference: not earned, not owed, not pending, and in no total, sum of a file or usual rate.
export function discrepancy(check) {
  const c = idleObj(check) ? check : {}, left = num(c.left) && c.left > 0 ? c.left : null
  if (c.state === 'check') return {kind: 'check', left: null}
  if (left === null || c.outcome === 'full') return null
  const kind = c.state === 'declined' ? 'refused' : c.state === 'underbooked' || c.state === 'corrected' ? 'review' : c.state === 'below' ? 'variance' : null
  return kind && {kind, left}
}
// The same difference in its parts, from a check: gapParts() of its reference, its amount and what the mark names. An adjustment line of
// the ledger beside the bill is booked money of that day, so it is counted as booked here.
export function caseParts(check) {
  const c = idleObj(check) ? check : {}, named = c.mark && !c.doubt ? namedOf(c.mark) : null
  return gapParts({reference: micro(c.ref ?? null), booked: num(c.booked) ? micro(c.booked + (num(c.line) ? c.line : 0)) : null, named: named?.map(n => ({...n, usd: micro(n.usd)}))})
}
// ---- What was decided about a past day (owner, 2026-12-24) ----
// Three things that are not one another: a decision (what Lium said it will do), an adjustment (a line of its ledger, bookingCheck()) and a
// receipt (money that arrived, evidence()). A decision changes no figure and makes no entry, and none is made by time that went by.
// Returns {state, source, told, id, rev}: 'undecided', 'approved' (Lium said it makes good, in part or in full), 'declined' or 'unknown'
// (nobody with standing said anything). q: {account, host?, workspace?, day, part?}. Of several marks the one told last speaks.
export function decisionOf(marks, q) {
  const x = {...(idleObj(q) ? q : {})}
  x.part ??= 'idle'
  const word = m => m.state === 'declined' || m.pay === 'declined' ? 'declined' : m.state === 'corrected' || m.pay === 'full' || m.pay === 'partial' ? 'approved' : m.pay === 'undecided' || m.type === 'basis' ? 'undecided' : null
  const m = marksFor(marks, x).filter(m => (m.type === 'underbooked' || m.type === 'basis') && !markWide(m) && !markDoubt(m) && m.state !== 'revoked' && markSaid(m) && word(m)).reduce((a, b) => a === null || (b.told ?? -Infinity) > (a.told ?? -Infinity) ? b : a, null)
  return m ? {state: word(m), source: typeof m.source === 'string' ? m.source : null, told: num(m.told) ? m.told : null, id: m.id, rev: m.rev ?? 0} : {state: 'unknown', source: null, told: null, id: null, rev: null}
}
// The basis of one day's idle pay with what was said of it: {basis, by, mark, review, decision}. kind: the kind of the account as its owner
// set it. by: 'mark' where a mark says it, else 'rule' (idleBasis()). A mark said for everyone speaks for accounts of the kind the
// change is about, and only of the basis. review: a mark about this very account is open: "Legacy booking basis · Adjustment undecided".
export function basisOf(marks, q, kind = null, policy = IDLE_BASIS) {
  const x = {...(idleObj(q) ? q : {}), part: 'idle'}, list = marksFor(marks, x).filter(m => m.type === 'basis' && !markDoubt(m) && m.state !== 'revoked' && markSaid(m))
  const mark = list.find(m => !markWide(m)) ?? (kind === policy.scope.account ? list[0] : null) ?? null, own = mark !== null && !markWide(mark)
  return {basis: mark ? mark.basis ?? 'legacy' : idleBasis({day: x.day, part: 'idle', account: kind}, policy), by: mark ? 'mark' : 'rule', mark, review: own && mark.state === 'open' && mark.basis !== 'chain', decision: decisionOf(marks, x)}
}
// Every day of an account that is under such a word, oldest first, however long ago: no date filter and no age takes one off the list.
// given: {account, workspace?, booked?}: booked, a function of {account, host, day, part} that gives the day's booked dollars, or null.
// An entry: {day, part, account, host, marks, basis, decision, check, open, parts}: basis as basisOf() (null: no word on the basis), check as
// bookingCheck() (null: no word on an amount), open as discrepancy(), parts as caseParts(). A word about the whole account stands with
// each of its machines the other marks name that day, and else by itself with host null.
export function reviewCases(marks, given) {
  const x = idleObj(given) ? given : {}, at = new Map(), list = (Array.isArray(marks) ? marks : []).filter(m => idleObj(m) && (m.type === 'underbooked' || m.type === 'basis') && m.account != null && m.account === x.account && markNamed(m.workspace, x.workspace) && m.state !== 'revoked')
  for (const m of [...list].sort((a, b) => (a.host == null) - (b.host == null))) {
    const last = isDay(m.to) && m.to > m.day ? m.to : m.day
    for (let d = m.day, n = 0; n < 3660 && isDay(d) && d <= last; d = shift(d, 1), n++) {
      const with_ = m.host == null ? [...at.values()].filter(e => e.day === d && e.part === m.part) : []
      if (with_.length) { for (const e of with_) e.marks.push(m); continue }
      const key = JSON.stringify([d, m.part, m.host ?? null]), e = at.get(key) ?? {day: d, part: m.part, account: m.account, host: m.host ?? null, marks: []}
      e.marks.push(m); at.set(key, e)
    }
  }
  return [...at.values()].sort((a, b) => a.day < b.day ? -1 : a.day > b.day ? 1 : String(a.host) < String(b.host) ? -1 : 1).map(e => {
    const q = {account: e.account, workspace: x.workspace, host: e.host ?? undefined, day: e.day, part: e.part}, usd = typeof x.booked === 'function' ? x.booked(q) : null
    const check = e.marks.some(m => m.type === 'underbooked') ? bookingCheck(amt(usd) ? usd : null, null, marks, q) : null, basis = e.marks.some(m => m.type === 'basis') ? basisOf(marks, q, x.kind ?? null) : null
    return {...e, basis, decision: decisionOf(marks, q), check, open: check && discrepancy(check), parts: check && caseParts(check)}
  })
}
// ---- The days nothing is compared with ----
// One set for the usual rates, the optimizer and every fallback, so that a day left out in one place is left out in all. rows: the days of
// one machine, [{day, settled, today?, secs?, runs?, blind?, carry?, guess?, tiers?, mixed?, booked?}]: settled true, 'part' or not; blind,
// carry and guess as the idle judge has them; tiers: the tiers it was rated in that day; booked: Lium's idle figure in dollars.
// given: {marks, q: {account, host, workspace?}, gaps, kind, day}. kind: of the account, 'email', 'hotkey' or null (not set). day: the UTC
// day the comparison is for, the newest of the rows where it is not said: only days booked on the basis of that day are kept, for what
// one basis paid is no measure for the other. A row may say its own basis (idleBasis()). The reasons, in this order, each day counted
// under the first that holds:
//   basis        booked on the other basis
//   mixed        its work was booked on both
//   review       Lium's word that the day was booked too low, or on the old basis with nothing decided (marksOut()). It comes back only when
//                the ledger's own total has caught up with the reference, less what Lium gave a cause for (booked): not on an adjustment
//                line, for the day's figure is still the low one, not on a decision and not on a word
//   coverage     idle time without validator reports, or idle time not on record in full
//   carry        its booking and its hours are not of one day (carryOf())
//   tier         more than one tier that day
//   partial      settled in part. unsettled: not settled, or still running
// Returns {out, n, why, all, kept, left, need, enough, from, to, basis, on}: out, the days as a Set, for the `out` of idleDays(), idlePlan()
// and the others; n, the count of each reason; why, every reason of a day; kept, the days that remain, from the first to the last of them;
// enough: whether they are as many as a usual rate needs (IDLE.days). With fewer nothing is compared: "insufficient reliable data".
// basis: the one of the days that remain, 'unknown' where nobody set the kind of the account. on: what a figure from them rests on, {n, from,
// to, low, median, high}: dollars for an idle hour of the machine, null where no kept day has its amount and its idle time.
export const OUT_REASONS = ['basis', 'mixed', 'review', 'coverage', 'carry', 'tier', 'partial', 'unsettled']
export function daysOut(rows, given) {
  const x = idleObj(given) ? given : {}, q = {...(idleObj(x.q) ? x.q : {}), part: 'idle'}, low = marksOut(x.marks, q), out = new Set(low), why = {}, n = Object.fromEntries(OUT_REASONS.map(k => [k, 0])), kept = []
  const days = new Map((Array.isArray(rows) ? rows : []).filter(d => idleObj(d) && isDay(d.day)).map(d => [d.day, d])), kind = x.kind === 'email' || x.kind === 'hotkey' ? x.kind : null
  const basis = d => basisKey({day: d.day, basis: d.basis ?? basisOf(x.marks, {...q, day: d.day}, kind).basis}), first = isDay(x.day) ? x.day : [...days.values()].filter(d => basis(d) !== 'mixed').map(d => d.day).sort().at(-1), side = first ? basis(days.get(first) ?? {day: first}) : null
  for (const [day, d] of days) {
    const right = () => { const c = bookingCheck(d.booked, null, x.marks, {...q, day}); return c.state === 'match' || c.state === 'above' || c.outcome === 'full' && !(c.line > 0) && !(c.increment > 0 && amt(c.mark?.was) && !markAbove(d.booked, c.mark.was)) }
    const own = basis(d), has = {basis: own !== side && own !== 'mixed', mixed: own === 'mixed', review: low.has(day) && !right(), coverage: d.blind > 0 || d.guess === true || Array.isArray(x.gaps) && gapIn(day, x.gaps) > 0 && dayCoverage(day, x.gaps, {idle: d.secs, runs: d.runs}).touched !== 0,
      carry: d.carry === true || carryOf(x.marks, {...q, day}) !== null, tier: d.mixed === true || Array.isArray(d.tiers) && new Set(d.tiers).size > 1,
      partial: d.settled === 'part' && d.today !== true, unsettled: d.today === true || d.settled !== true && d.settled !== 'part'}
    const list = OUT_REASONS.filter(k => has[k])
    if (!list.length) { out.delete(day); kept.push(day); continue }
    out.add(day); why[day] = list; n[list[0]]++
  }
  kept.sort()
  const paid = kept.map(d => ({day: d, rate: usd(idleRate({day: d, pay: micro(days.get(d).booked ?? null), secs: days.get(d).secs}))})).filter(d => d.rate !== null), rates = paid.map(d => d.rate)
  return {out, n, why, all: days.size, kept: kept.length, left: days.size - kept.length, need: IDLE.days, enough: kept.length >= IDLE.days, from: kept[0] ?? null, to: kept.at(-1) ?? null,
    basis: kind === null && (side === 'legacy' || side === 'chain') && !kept.some(d => basisOf(x.marks, {...q, day: d}, kind).by === 'mark' || days.get(d).basis) ? 'unknown' : side,
    on: rates.length ? {n: rates.length, from: paid[0].day, to: paid.at(-1).day, low: Math.min(...rates), median: median(rates), high: Math.max(...rates)} : null}
}
// The optimizer's one answer for a page: idlePlan() with those days left out and idleCompare() of it, analysis only. f: idleFacts(); data:
// daysOut() of the machine's days (without it nothing is known to be reliable). opt as idleCompare() has it, price above all.
// enough false: "insufficient reliable data": the strategies are shown by themselves, with no difference between them, nothing ranked and
// no saving named. It gives no order and nothing here reaches a price, a tier, a clock or a job.
export function idleAdvice(f, now, data, opt) {
  const set = idleObj(data) && data.out instanceof Set ? data : null, plan = idlePlan(f, now, set ? set.out : null), enough = set?.enough === true
  return {plan, compare: idleCompare(plan.current, plan.others, {...(idleObj(opt) ? opt : {}), now, reliable: set && nat(set.kept) ? set.kept : 0}), enough,
    kept: set ? set.kept : 0, need: IDLE.days, left: set ? set.left : 0, n: set ? set.n : null, from: set?.from ?? null, to: set?.to ?? null, basis: set?.basis ?? null, on: set?.on ?? null, analysisOnly: true}
}
// A part Lium said settles late: told at once, ahead of the dashboard's own rule of age. What is booked wins over what
// was announced (settled: no delay). wide: said for everyone, not for one account or host. A wide delay is about a host's
// day only when that day has an eligible idle part still unsettled, which the caller says with q.eligible === true: without
// it a wide mark gives null. A mark that names the account or the host needs no such word.
// now: the time in seconds (any finite number, the fraction is dropped). After the day announced the delay reads overdue:
// still open, to be checked; nothing is taken as paid and no new day is made up. Without a clock overdue is null (not
// known), never false. doubt: true where the mark is in doubt (then what it says is to be checked, its state included).
// A day announced that cannot be read (marksRead does not read such a row; this is for a row handed over as it is) is
// not "no day announced": expected is null, overdue is null (not known) and the answer is in doubt. With no day announced
// at all nothing can be overdue: overdue is false.
// Which mark is told where several fit: the first in marksNow's order that is not in doubt (Lium's own statement before a
// provider's or the dashboard's), else the first.
export function delayCheck(marks, q, settled, now) {
  if (settled) return null
  const unsure = m => markDoubt(m) || m.expected != null && !isDay(m.expected)
  const all = marksFor(marks, q).filter(m => m.type === 'delay' && (markDoubt(m) || m.state === 'open') && (!markWide(m) || q.eligible === true))
  const m = all.find(m => !unsure(m) && markSaid(m)) ?? all.find(m => !unsure(m)) ?? all[0]
  if (!m) return null
  const expected = isDay(m.expected) ? m.expected : null, clock = markTime(now)
  const out = {mark: m, expected, overdue: expected === null ? (m.expected == null ? false : null) : clock === null ? null : clock >= startOf(expected) + DAY, wide: markWide(m)}
  if (unsure(m)) out.doubt = true
  return out
}
// An incident against a host's own idle time. runs: the host's idle stretches of that day, [[from, to], ...] in seconds
// (stretches that overlap are counted once). Gives {mark, overlap} for an incident on q's day whose stretch holds some of
// that idle time (overlap: those seconds), else null: a host that was rented, or not idle then, is not touched by it. Only
// the idle part is ever asked (any other part: null). A mark that names the host or the account stands before a wide one,
// and among marks of one kind the first in marksNow's order that holds idle time.
// The result is information only: it has no amount (ref, was and adj of the row are not handed on), it changes no total and
// no state, and an incident Lium closed is still told, with its state. doubt: true where the mark is in doubt.
export function incidentCheck(marks, q, runs) {
  if (q?.part !== 'idle') return null
  const idle = []
  for (const r of Array.isArray(runs) ? runs : []) {
    const a = Array.isArray(r) ? markTime(r[0]) : null, b = Array.isArray(r) ? markTime(r[1]) : null
    if (a !== null && b !== null && a < b) idle.push([a, b])
  }
  idle.sort((x, y) => x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : 0)
  let best = null
  for (const m of marksFor(marks, q)) {
    const from = markTime(m.from), to = markTime(m.to), wide = markWide(m)
    if (m.type !== 'incident' || !markDoubt(m) && m.state === 'revoked' || from === null || to === null || !(from < to)) continue
    let overlap = 0, done = from
    for (const [a, b] of idle) {
      const lo = Math.max(a, done), hi = Math.min(b, to)
      if (hi > lo) { overlap += hi - lo; done = hi }
    }
    if (overlap > 0 && Number.isFinite(overlap) && (!best || best.wide && !wide)) best = {m, overlap, wide}
  }
  if (!best) return null
  const {ref, was, adj, ...mark} = best.m, out = {mark, overlap: best.overlap}
  if (markDoubt(best.m)) out.doubt = true
  return out
}
// ---- The state of one host-day's idle pay: the one answer for every place that shows it (owner, 2026-12-22) ----
// Cards, tables, exports and notices all ask here, so no two of them call one day by two names. Three answers that stand side by
// side and are never worked out from one another: a day can be booked, underbooked and of unverified receipt at once, and a day
// that is booked below its reference stays booked.
//   account   how far Lium's ledger is with it: 'booked' (settled), 'delayed', 'part', 'pending'. From settled, the delay marks,
//             the day and the clock.
//   check     what the amount comes to beside a reference: bookingCheck()'s state, from booked, ref and the underbooked marks
//   received  whether the money is known to have arrived: 'confirmed' only on a receipt the caller hands in as confirmed, else
//             'unverified'. A settled day is no receipt.
// Given: {booked, settled, ref, marks, q, now, rules?, receipt?}
//   booked    Lium's own idle figure of the day in dollars, null while it has none. Never an estimate.
//   settled   true: Lium's ledger is done with it; 'part': with a part of it (some of the host's lines); anything else: not
//             done. The word of the ledger alone: a figure on a day that still settles is Lium's preliminary one, and 'pending'.
//   ref       the reference as bookingCheck() takes it. While a day still settles its figure grows by itself: hand the reference
//             in with fits: false then, or the day reads below by an amount that is not final.
//   marks     marksNow()'s answer. q: {workspace?, account, host, day, eligible?}, always about the idle part.
//   now       seconds. rules: the owner's hours (RULES), of which `long` is used here
//   receipt   {confirmed: true, source?, at?}: a payment record of this very pay, or the owner's word
// delayed: Lium said so (delayCheck(), its own statement and not in doubt), ahead of the rule of age; or the day is `long` hours or
// more past its end and not settled, as moneyOf() reads it. A day settled in part is delayed only by Lium's word. Past the day
// Lium named it stays delayed, with delay.overdue: true: to be checked, nothing confirmed or moved.
// pay: where making good stands, by the books first: 'full' or 'partial' only where an increment is on file, whatever was said;
// 'declined' or 'undecided' as Lium said it and nothing came; else null (nothing said, or said by somebody else).
// sources: what the answers rest on, each {of: 'account' | 'check' | 'received', kind}:
//   'ledger'     the ledger's word {settled}         'age'      the rule of age {hours} (whole hours since the day ended)
//   'mark'       {id, rev, type, state, day, to, told, source, expected, cause?, level?, pay?, doubt?}
//   'reference'  {usd, basis}                        'receipt'  {source, at}
// booking, delay: the two checks' own answers, for the amounts, the expected day and the mark. No total takes anything from here.
// basis: basisOf() of the day, there where the caller says the kind of the account (kind) or a mark speaks of the basis. It changes none of
// the answers: a day of the old basis is booked, and what is undecided about it stands beside that.
export const IDLE_ANSWERS = {account: ['booked', 'pending', 'part', 'delayed'], check: ['underbooked', 'corrected', 'declined', 'below', 'above', 'match', 'check', 'nodata'],
  pay: [...MARK_PAYS, null], received: ['unverified', 'confirmed']}
export function idleState(given) {
  const x = idleObj(given) ? given : {}, q = {...(idleObj(x.q) ? x.q : {}), part: 'idle'}, done = x.settled === true
  const booking = bookingCheck(x.booked, x.ref, x.marks, q), delay = delayCheck(x.marks, q, done, x.now)
  const clock = idleClock(x.now), long = idleObj(x.rules) && num(x.rules.long) ? x.rules.long : RULES.long
  const hours = isDay(q.day) && clock !== null ? ageOf(q.day, clock) : null
  const said = delay !== null && delay.doubt !== true && markSaid(delay.mark), part = x.settled === 'part', aged = !done && !said && !part && hours !== null && hours >= long
  const sources = [], receipt = idleObj(x.receipt) && x.receipt.confirmed === true ? x.receipt : null
  const mark = (of, m, doubt, expected) => sources.push({of, kind: 'mark', id: idleTag(m.id), rev: nat(m.rev) ? m.rev : 0, type: idleTag(m.type), state: idleTag(m.state), day: idleTag(m.day), to: idleTag(m.to),
    told: idleTag(m.told), source: idleTag(m.source), expected, ...markStanding(m), ...(doubt ? {doubt: true} : {})})
  sources.push({of: 'account', kind: 'ledger', settled: done ? true : part ? 'part' : false})
  if (delay) mark('account', delay.mark, delay.doubt === true, delay.expected)
  if (aged) sources.push({of: 'account', kind: 'age', hours: Math.floor(hours)})
  if (booking.mark) mark('check', booking.mark, booking.doubt === true, isDay(booking.mark.expected) ? booking.mark.expected : null)
  if (booking.ref !== null) sources.push({of: 'check', kind: 'reference', usd: booking.ref, basis: idleTag(booking.basis)})
  if (receipt) sources.push({of: 'received', kind: 'receipt', source: idleTag(receipt.source), at: idleTag(receipt.at)})
  const basis = basisOf(x.marks, q, x.kind ?? null)
  const word = booking.mark && markSaid(booking.mark) && (booking.pay === 'declined' || booking.pay === 'undecided') ? booking.pay : null
  return {account: done ? 'booked' : said || aged ? 'delayed' : part ? 'part' : 'pending', check: booking.state,
    pay: booking.outcome === 'none' ? 'declined' : booking.outcome ?? word, received: receipt ? 'confirmed' : 'unverified', sources, booking, delay, ...(x.kind !== undefined || basis.by === 'mark' ? {basis} : {})}
}
// ---- Lium's own sum for chosen days ("Selected days") beside the dashboard's live estimate ----
// Lium's page adds the parts of a node's day as its ledger gives them, the part paid so far of a day that still settles
// included (it is marked with an asterisk), and leaves out idle pay that has no figure yet, which reads Pending
// (docs.lium.io, Provider Portal, Earnings, as saved 2026-12-22). selected() does the same from the node ledger as read:
//   a figure, also one written with an asterisk or spaces after it, counts
//   no figure yet (null, absent, empty text, the word Pending) waits: counted in waits, not zero and not estimated. The
//   page says Pending of idle pay; here the word is read the same way in any part, and adj has no count of waits.
//   a figure that is there and cannot be read (other text, text longer than 40 characters, another type, an amount beyond
//   what micro() takes) is neither zero nor waiting: it is counted in unread, and the result then carries ok: false,
//   because its sums miss that figure. unread and ok are there only in that case.
// Whole millionths of a dollar, the unit the service stores: each figure is rounded to a millionth before it is added, so
// a figure written with more than six decimals is not added at its full precision (up to half a millionth a figure).
// rows: [{rent, idle, extra, adj}] in dollars (a number, or text as a statement writes it).
const MARK_TEXT = 40
function markFigure(v) {
  if (v == null) return undefined
  if (typeof v === 'string') {
    v = v.trim()
    if (v === '') return undefined
    if (v.endsWith('*')) v = v.slice(0, -1).trimEnd()
    if (v.length > MARK_TEXT) return null
    if (v.toLowerCase() === 'pending') return undefined
  } else if (!num(v)) return null
  const m = micro(v)
  return Number.isSafeInteger(m) ? m : null
}
export function selected(rows) {
  const sums = {rent: 0, idle: 0, extra: 0, adj: 0}, waits = {rent: 0, idle: 0, extra: 0}, unread = {rent: 0, idle: 0, extra: 0, adj: 0}
  let ok = true
  for (const r of Array.isArray(rows) ? rows : []) for (const k of PARTS) {
    const v = markFigure(r?.[k])
    if (v === undefined) { if (k !== 'adj') waits[k]++ } else if (v === null || !Number.isSafeInteger(sums[k] + v)) { unread[k]++; ok = false } else sums[k] += v
  }
  const total = sums.rent + sums.idle + sums.extra + sums.adj, out = {...sums, total, waits}
  return ok && Number.isSafeInteger(total) ? out : {...out, unread, ok: false}
}
// Why the live estimate differs from Lium's sum, in millionths. official: selected() of the node ledger. given: the same
// parts as the dashboard's own lines carry them (Lium's figures, shared out over cards). live: the lines with the
// estimates in (no own-pool mining: that is not Lium's money).
//   rent   what the leases' rate x time say beyond the rent booked so far
//   idle   idle pay estimated where Lium has no figure yet
//   extra  rented extra estimated where Lium has no figure yet
//   adj    adjustments (the same on both sides unless one is behind)
//   rest   what none of these explains: the lines and the node ledger not being of the same moment
// A figure is a number of millionths: one with a fraction is rounded to the nearest whole, an absent one is 0. Text or any
// other type, a side that is no object or that itself says ok: false, or numbers too large to add exactly: no difference
// is given (every field null) and the result carries ok: false (only then). rent + idle + extra + adj + rest is total.
export function liveGap(official, given, live) {
  const none = {rent: null, idle: null, extra: null, adj: null, total: null, rest: null, ok: false}
  if (![official, given, live].every(o => o !== null && typeof o === 'object' && !Array.isArray(o) && o.ok !== false)) return none
  let ok = true
  const whole = x => { if (!Number.isSafeInteger(x)) ok = false; return x }
  const v = (o, k) => o[k] == null ? 0 : num(o[k]) ? whole(Math.round(o[k]) + 0) : whole(null)
  const out = {}, sum = {official: 0, given: 0, live: 0}
  let parts = 0
  for (const k of PARTS) {
    const o = v(official, k), g = v(given, k), l = v(live, k)
    out[k] = whole(l - g); parts = whole(parts + out[k])
    sum.official = whole(sum.official + o); sum.given = whole(sum.given + g); sum.live = whole(sum.live + l)
  }
  out.total = whole(sum.live - sum.official); out.rest = whole(sum.given - sum.official)
  return ok && whole(parts + out.rest) === out.total ? out : none
}

// ---- What a node's GPUs are offered at, and what they are rented at (owner, 2026-12-23) ----
// Four values, and never one for the other:
//   listing    what the node asks of a new renter, USD per GPU-hour, one for the whole node (listingOf). It says nothing of a renter
//              who is already there: a contract keeps the rate it was made at.
//   contract   what the renter of one GPU pays, USD per GPU-hour: that GPU's own lease, or the lease record of the same GPU and the
//              same start (contractRate). null: not known, and then it stays so.
//   rent now   USD an hour, gross: the known contract rates of the GPUs rented now, each GPU once, with how many are not known.
//   if full    USD an hour, an estimate: those rates plus the listing for the GPUs that are free and can be rented (ifFull).
// Idle pay is no rent and is in none of them. Sums are whole ten-thousandths of a dollar (units); a contract over several GPUs reaches
// the page as its price shared out over them, so equal rates are multiplied before they are rounded: its GPUs come to its price.
const RATE_UNIT=1e4,rateOk=v=>num(v)&&v>=0&&v<1e5
const rateUnits=rates=>{const by=new Map();for(const v of rates)by.set(v,(by.get(v)||0)+1);let s=0;for(const [v,n] of by)s+=Math.round(v*n*RATE_UNIT);return s}
export const listingOf=h=>rateOk(h?.price)&&h.price>0?h.price:null
// Rented: Lium says so, or a lease runs on it (its state could not be read this minute).
export const isRented=c=>c?.mode==='rented'||c?.lease?.running===true
// records: the node's lease records, [{gpu, start, rate}]. A start agrees within a second (both are read from the same record of Lium's).
export function contractRate(c,records=[]){
 const l=c?.lease
 if(!l||typeof l!=='object')return null
 if(rateOk(l.rate))return l.rate
 if(!num(l.start)||!c.id||!Array.isArray(records))return null
 const found=[...new Set(records.filter(r=>r&&r.gpu===c.id&&num(r.start)&&Math.abs(r.start-l.start)<2&&rateOk(r.rate)).map(r=>r.rate))]
 return found.length===1?found[0]:null
}
const gpusOf=h=>{const seen=new Set();return (Array.isArray(h?.cards)?h.cards:[]).filter(c=>{if(!c||typeof c!=='object')return false;const k=c.id??'#'+c.index;return !seen.has(k)&&!!seen.add(k)})}
// {units, usd, n, known, unknown, gpus: [{id, index, rate}]}. usd null: nothing rented, or no rate known. n: the GPUs rented now.
export function rentNow(h,records=[]){
 const gpus=gpusOf(h).filter(isRented).map(c=>({id:c.id??null,index:c.index??null,rate:contractRate(c,records)})),rates=gpus.filter(g=>g.rate!==null).map(g=>g.rate)
 const units=rates.length?rateUnits(rates):null
 return {units,usd:units===null?null:units/RATE_UNIT,n:gpus.length,known:rates.length,unknown:gpus.length-rates.length,gpus}
}
// Several nodes together: their rents, never their listings.
export function rentSum(list){
 const all=Array.isArray(list)?list:[],known=all.filter(r=>r.units!==null),add=k=>all.reduce((s,r)=>s+r[k],0),units=known.length?known.reduce((s,r)=>s+r.units,0):null
 return {units,usd:units===null?null:units/RATE_UNIT,n:add('n'),known:add('known'),unknown:add('unknown')}
}
// {units, usd, free, unknown} or null, which is "no such figure": nothing is free, no listing is known, a GPU's state is not known, the
// node takes no new rental (lium.pause), or what is free is fewer GPUs than one rental takes at least (min_gpus; a node that is only
// rented whole has as many as it has GPUs). Where no such number is known, a node with some of its GPUs out has shown that it rents in
// parts. unknown: contracts whose rate is not known; they are not in the figure.
export function ifFull(h,records=[]){
 const gpus=gpusOf(h),now=rentNow(h,records),free=gpus.length-now.n,ask=listingOf(h),least=num(h?.min_gpus)&&h.min_gpus>1?h.min_gpus:1
 if(!free||ask===null||num(h.lium?.pause)||free<least||gpus.some(c=>!isRented(c)&&c.mode!=='pearl'&&c.mode!=='standby'))return null
 const units=rateUnits([...now.gpus.filter(g=>g.rate!==null).map(g=>g.rate),...Array(free).fill(ask)])
 return {units,usd:units/RATE_UNIT,free,unknown:now.unknown}
}
// Gross rent of leases [{start, end, rate}] between two times, each at its own rate: {usd, secs, unknown, blank}. unknown: how many of them
// have no rate; blank: their seconds. They are in no sum; usd null: none with a rate.
export function leaseRent(leases,from,to){
 let usd=null,secs=0,unknown=0,blank=0
 for(const l of Array.isArray(leases)?leases:[]){
  const o=Math.min(l.end,to)-Math.max(l.start,from)
  if(!(o>0))continue
  secs+=o
  if(rateOk(l.rate))usd=(usd??0)+o/HOUR*l.rate
  else{unknown++;blank+=o}
 }
 return {usd,secs,unknown,blank}
}
// ---- Adjustments and corrections of a whole account (owner, 2026-12-24) ----
// What Lium adds to an account or takes from it beside the days' own rent and rewards: credits, corrections, refunds, penalties, a debt taken
// back. It is money of the account: never given to a GPU, a host or another day, and never a second time beside the day's total, which
// holds the booked ones already (accountDay(): parts.adj). Two of Lium's answers name such an entry (its daily ledger as a row with a kind, its
// node ledger as the account's own line): where day and amount agree they are one entry.
// A note is the owner's own word on an entry, with its source: what period a correction is for, or a correction that Lium announced and
// its ledger does not show yet. A note changes no total. Once the ledger has an entry of the same day and amount the two are one, and the
// ledger's figure is the only one that counts.
export const ADJ_TYPES=['correction','compensation','credit','refund','penalty','debt','notice','other']
export const ADJ_SOURCES=['support','announcement','email','portal','other']
const ADJ_WORDS=[['penalty',/penal|fine/],['debt',/debt|clawback|charge|recover/],['refund',/refund|reimburs/],['compensation',/compens/],['correction',/correct|adjust/],['credit',/credit|manual|bonus/]]
export const adjType=kind=>ADJ_WORDS.find(([,w])=>w.test(String(kind||'').toLowerCase()))?.[0]??'other'
const NOTE_TEXT=400
// One note as it may be stored, or null. usd: whole millionths, not zero; null for a word without an amount of its own (then it names the
// ledger's entry it is about, or is a notice). from, to: the UTC days it is for, both or neither. told: the UTC day it was said.
export function adjNote(r){
 const x=idleObj(r)?r:null,text=v=>typeof v==='string'?v.trim().slice(0,NOTE_TEXT):''
 if(!x||typeof x.id!=='string'||!/^[a-z0-9]{8,40}$/.test(x.id)||!Number.isSafeInteger(x.rev)||x.rev<0||!isDay(x.day)||!ADJ_TYPES.includes(x.type)||!ADJ_SOURCES.includes(x.source))return null
 const usd=x.usd??null,from=x.from??null,to=x.to??null,told=x.told??null,line=x.line??null
 if(usd!==null&&(!Number.isSafeInteger(usd)||usd===0||Math.abs(usd)>1e12)||usd===null&&line===null&&x.type!=='notice')return null
 if((from===null)!==(to===null)||from!==null&&(!isDay(from)||!isDay(to)||to<from||startOf(to)-startOf(from)>732*DAY)||told!==null&&!isDay(told)||line!==null&&(typeof line!=='string'||!/^l\.\d{4}-\d\d-\d\d\.[a-z0-9_]{1,40}$/.test(line)))return null
 return {id:x.id,rev:x.rev,state:x.state==='revoked'?'revoked':'stands',day:x.day,usd,type:x.type,from,to,source:x.source,told,text:text(x.text),line,at:num(x.at)?x.at:null}
}
// The notes that stand: of each id the highest revision, and of two with the same one the later written; revoked ones are out. history: every
// row of an id, oldest first.
export function adjNotes(rows){
 const by=new Map()
 for(const r of Array.isArray(rows)?rows:[]){const n=adjNote(r);if(n)(by.get(n.id)??by.set(n.id,[]).get(n.id)).push(n)}
 return [...by.values()].map(l=>{const all=l.map((n,i)=>[n,i]).sort(([a,i],[b,k])=>a.rev-b.rev||i-k).map(x=>x[0]);return {...all.at(-1),history:all}}).filter(n=>n.state==='stands')
}
// Every adjustment of an account (account()), newest first. given: {notes, payouts, allocations}. An entry:
//   id        stays its own: 'l.<day>.<kind>' for the ledger's, 'n.<note>' for a note that has no entry yet
//   level     'account', or 'nodes': what the node ledger booked on single nodes that day
//   source    'ledger' or 'owner'; status: 'booked' (it is in Lium's ledger) or 'told' (it is not)
//   counted   whether the day's total holds it. Not: a note, and a row that only the daily ledger names
//   note      the owner's note that belongs to it; from, to: the period of that note. Lium's API names none.
//   payout    {state, by, id, date}: 'awaiting', 'likely' (found by the exact sum, nobody's word), or what the owner linked: 'sent', 'received',
//             'failed'. A booked entry is never called received by itself.
//   maybe     of a note without an entry: entries of the same amount on another day, for the owner to say
export function adjustments(a,given={}){
 const g=idleObj(given)?given:{},out=[],alike=(x,y)=>Math.abs(x-y)<5000,links=(Array.isArray(g.allocations)?g.allocations:[]).filter(l=>l?.part==='adj'&&(!a||l.account==null||l.account===a.id)),pays=new Map((Array.isArray(g.payouts)?g.payouts:[]).map(p=>[p.id,p]))
 const payout=day=>{
  const l=links.filter(l=>l.day===day&&pays.has(l.payout)),own=l.filter(l=>l.made==='owner'),p=l.length?pays.get((own[0]??l[0]).payout):null
  if(!p)return {state:'awaiting',by:null,id:null,date:null}
  return {state:own.length?['received','failed'].includes(p.status)?p.status:'sent':'likely',by:own.length?'owner':'sum',id:p.id,date:p.sent??p.received??null}
 }
 const days=a?[...new Set([...a.adj.keys(),...a.lines.keys(),...[...a.row].filter(([,r])=>r.adj).map(([d])=>d)])].filter(isDay):[]
 for(const day of days){
  // A row that is the node ledger's own adjustment is told as that one, and is none of the account's entries.
  const r=a.row.get(day),all=a.lines.get(day)||[],its=ownRow(a,day,r)?all.find(x=>isAdj(r,x.usd)):null
  const own=a.adj.get(day),rows=its?all.filter(x=>x!==its):all,node=r?.adj||0,sum=rows.reduce((s,r)=>s+r.usd,0),pay=payout(day)
  const put=x=>out.push({level:'account',day,kind:null,type:'other',usd:0,currency:'USD',source:'ledger',status:'booked',counted:true,owed:null,note:null,from:null,to:null,payout:pay,maybe:[],...x})
  const row=(r,more)=>put({id:'l.'+day+'.'+r.kind,kind:r.kind,type:adjType(r.kind),usd:r.usd,...more})
  // Entries that cancel out are entries all the same: each of them is in the day's sum of nothing.
  if(own?.usd||own&&rows.length&&alike(sum,0)){
   if(rows.length&&alike(sum,own.usd))rows.forEach((r,i)=>row(r,{owed:i?null:own.owed}))
   else put({id:'l.'+day+'.account',type:own.usd<0?'debt':'other',usd:own.usd,owed:own.owed})
  }else if(rows.length&&!(node&&alike(sum,node)))for(const r of rows)row(r,{counted:false})
  if(node)put({id:'l.'+day+'.nodes',level:'nodes',type:node<0?'penalty':'other',usd:node})
 }
 // A note goes to the entry it names, else to the one entry of its day and amount. What is left has no entry yet.
 for(const n of Array.isArray(g.notes)?g.notes:[]){
  const free=out.filter(x=>x.source==='ledger'&&x.level==='account'&&!x.note),same=n.usd===null?[]:free.filter(x=>x.day===n.day&&alike(x.usd,n.usd)),e=n.line?free.find(x=>x.id===n.line):same.length===1?same[0]:null
  if(e)Object.assign(e,{note:n,from:n.from,to:n.to,type:e.type==='other'||e.type==='credit'&&['correction','compensation','refund'].includes(n.type)?n.type:e.type})
  else out.push({id:'n.'+n.id,level:'account',day:n.day,kind:null,type:n.type,usd:n.usd,currency:'USD',source:'owner',status:'told',counted:false,owed:null,note:n,from:n.from,to:n.to,payout:{state:'awaiting',by:null,id:null,date:null},maybe:n.usd===null?[]:free.filter(x=>x.day!==n.day&&alike(x.usd,n.usd)&&Math.abs(startOf(x.day)-startOf(n.day))<=92*DAY).map(x=>x.id)})
 }
 return out.sort((x,y)=>x.day<y.day?1:x.day>y.day?-1:x.id<y.id?-1:1)
}
// The one correction whose period holds this UTC day, a booked one before one that was only told. It says that the day is among those the
// correction is for, and nothing of how much of it is for this day.
export function coverOf(list,day){
 const l=(Array.isArray(list)?list:[]).filter(x=>x.level==='account'&&x.from!==null&&x.from<=day&&day<=x.to&&(x.usd??0)>0)
 return l.find(x=>x.status==='booked')??l[0]??null
}
// Where a booking that was called too low stands. check: bookingCheck(), decision: decisionOf(), cover: coverOf() of its day.
//   booked        Lium's own figure of the day rose to the reference
//   consolidated  its day lies in the period of a correction in the ledger (payout: how far that went); no amount of it is said to be this day's
//   approved, declined, undecided: what Lium said · underbooked: Lium called the day too low, no decision known
//   review        somebody else's word, or numbers that do not settle it · unresolved: a difference that nobody has explained
export const CASE_STATES=['review','underbooked','undecided','approved','booked','consolidated','paid','received','declined','unresolved']
export function caseState(check,decision=null,cover=null){
 const c=idleObj(check)?check:{},d=idleObj(decision)?decision.state:null
 if(c.outcome==='full')return 'booked'
 if(cover&&cover.status==='booked')return cover.payout?.by==='owner'&&cover.payout.state==='received'?'received':cover.payout?.by==='owner'&&cover.payout.state==='sent'?'paid':'consolidated'
 if(d==='declined'||c.state==='declined')return 'declined'
 if(d==='approved'||cover)return 'approved'
 if(d==='undecided')return 'undecided'
 return c.state==='underbooked'||c.state==='corrected'?'underbooked':c.state==='below'?'unresolved':'review'
}
// ---- The rules a figure was settled by, as records (owner, 2026-12-24) ----
// One list for every rule of Lium's that has a date: whose rule, for which accounts and which part of the income, between which UTC times, on
// whose word, and whether Lium's published pages say so (docs: the day they were read; null: they do not mention it). A figure keeps the
// rule of the time its work was done: a new version is a new entry with its own from, and no old entry is changed.
// What one customer was told of their own account is a mark or a note of that account (basisOf(), adjNote()) and never an entry here.
export const SETTLE_RULES=[
 {id:'idle-basis',version:1,provider:'lium',account:'email',part:'idle',from:null,to:IDLE_BASIS.from,says:'legacy',source:'support',received:'2026-12-23',docs:null,verification:'support-only'},
 {id:'idle-basis',version:2,provider:'lium',account:'email',part:'idle',from:IDLE_BASIS.from,to:null,says:'chain',source:'support',received:'2026-12-23',docs:null,verification:'support-only'},
 {id:'unused-record',version:1,provider:'lium',account:'any',part:'reward-record',from:null,to:'2026-12-23T00:00:00Z',says:UNUSED.was.days+' days',source:'support',received:UNUSED.told,docs:null,verification:'support-only'},
 {id:'unused-record',version:2,provider:'lium',account:'any',part:'reward-record',from:'2026-12-23T00:00:00Z',to:null,says:UNUSED.days+' days',source:'support',received:UNUSED.told,docs:null,verification:'support-only'}
]
// The rule for work done at a time (seconds, UTC), or null: none is known, and then nothing is assumed. A kind of account that is not known
// (null) gets only rules for any account.
export function settleRule(q,rules=SETTLE_RULES){
 const x=idleObj(q)?q:{}
 if(!num(x.at))return null
 return rules.find(r=>r.id===x.id&&r.provider===(x.provider??'lium')&&(r.account==='any'||r.account===x.account)&&(r.from===null||x.at>=Date.parse(r.from)/1000)&&(r.to===null||x.at<Date.parse(r.to)/1000))??null
}
// ---- Risk to a node's tier, to its rented containers and to its rentals (owner, 2026-12-24) ----
// Reading and advice only: nothing here gives an order, and nothing calls what could be charged a charge.
// The automatic move: Lium's announcement (by the owner's brief of 24 December 2026) says that a Secure node moves to Spot when its reliability is at
// most 98 % AND it was down for at least 6 hours lately, after the rental that runs, and that Secure needs more than 98.5 % again. Lium's page
// on tiers of the same day says that no node is moved by itself. So this is a risk that was announced, never a fact, and what Lium reports of a
// node always goes before it. Over which time the hours are counted is not said anywhere: only a figure of Lium's own is taken for them, never
// this dashboard's own clock.
export const TIER_POLICY={version:1,provider:'lium',from:'2026-12-24T00:00:00Z',down:{reliability:98,hours:6},back:98.5,source:'announcement',docs:{read:'2026-12-24',says:'no automatic move'},verification:'disputed'}
export const TIER_STATES=['healthy','warning','risk','pending','downgraded','recovery','eligible','unknown']
// q: {set, effective, rented, reliability, downtime, fresh}: the tier asked for and the one Lium reports, whether a rental runs, Lium's
// reliability in percent, its hours of downtime (null: not given), fresh: false where the reading is old. Returns {state, tier, missing, half,
// secure, stale}: missing: what is not known; half: one of the two conditions holds; secure: whether the figure is enough for Secure again.
//   pending     both conditions hold and a Secure rental runs: its terms stay until it ends · risk: both hold and none runs
//   downgraded  Lium reports Spot for a node its owner set to Secure: that is all it says, for a change just asked for looks the same ·
//   recovery, eligible: the same with 98 to 98.5 %, and above
export function tierRisk(q,policy=TIER_POLICY){
 const x=idleObj(q)?q:{},rel=num(x.reliability)&&x.reliability>=0&&x.reliability<=100?x.reliability:null,down=num(x.downtime)&&x.downtime>=0?x.downtime:null,tier=['secure','flex','spot'].includes(x.effective)?x.effective:null
 const missing=[...(rel===null?['reliability']:[]),...(down===null?['downtime']:[]),...(tier===null?['tier']:[])],low=rel!==null&&rel<=policy.down.reliability,long=down!==null&&down>=policy.down.hours
 const say=(state,more)=>({state,tier,missing,half:low!==long,secure:rel===null?null:rel>policy.back,stale:x.fresh===false,...more})
 if(rel===null||tier===null)return say('unknown')
 if(tier==='spot'&&x.set==='secure')return say(rel>policy.back?'eligible':low?'downgraded':'recovery')
 // The announcement is about Secure nodes only.
 if(tier!=='secure')return say(rel>policy.back?'healthy':'warning')
 if(low&&long)return say(x.rented===true?'pending':'risk')
 return say(low||long||rel<=policy.back?'warning':'healthy')
}
// What a rented container still has of what it was rented with. Lium gives a node no reward while a container has under 95 % of its CPUs. The same
// for memory stands on Lium's page as not released yet, while the announcement says it is enforced: both are warned of, each with its word.
export const POD_POLICY={version:1,share:.95,cpu:{enforced:true,source:'docs'},memory:{enforced:null,source:'announcement',docs:'not released'},code:'RENTED_POD_RESOURCES_REDUCED',read:'2026-12-24'}
// q: {rented, limit, used, oom}: what was agreed, what the container may use now (the same unit), what its renter uses, whether it ran out.
// {state, share, tenant}: 'low' under the share, 'ok', 'unknown' where one of the two is not known. tenant: 'full' where the renter uses nearly all
// of it or ran out: that is the renter's own work and never by itself a fault of the machine's setup.
export function podCheck(q,policy=POD_POLICY){
 const x=idleObj(q)?q:{},ok=v=>num(v)&&v>0,share=ok(x.rented)&&num(x.limit)&&x.limit>=0?x.limit/x.rented:null
 return {state:share===null?'unknown':share<policy.share-1e-9?'low':'ok',share,tenant:x.oom===true||num(x.used)&&ok(x.limit)&&x.used/x.limit>=policy.share?'full':null}
}
// How many GPUs a host has and how many answer: {expected, seen, missing, rented}, or null when none answers (then the reading failed, and no GPU
// is known to be gone). A program that was set up with its GPUs names a lost one without an index; the small program of an added host only lists
// those that answer, so there Lium's own count of the node stands against them, and expected is null where that is not known. rented: missing
// GPUs that are known to be rented.
export function gpuCount(h){
 const c=(Array.isArray(h?.cards)?h.cards:[]).filter(idleObj),seen=c.filter(x=>x.index!==null&&x.index!==undefined),gone=c.filter(x=>!seen.includes(x))
 const own=num(h?.lium_node?.n)?h.lium_node.n:null,all=h?.added===true?own===null?null:Math.max(own,c.length):Math.max(own??0,c.length)
 return seen.length?{expected:all,seen:seen.length,missing:all===null?0:all-seen.length,rented:gone.filter(isRented).length}:null
}
// What the end of a rental could cost while its node is down: 24 hours of its full price, whatever it earned, booked by Lium as a debt.
//   Secure  yes · Spot: never · FLEX: yes, but where its renter ends it, only after more than an hour that was the provider's doing
//   a swap of all GPUs ('move'): Secure rentals from 17 December 2026, 14:00 UTC, on
export const PENALTY={version:1,hours:24,inactive:45,swap:'2026-12-17T14:00:00Z',lead:[24,48],after:3,source:'docs',read:'2026-12-24'}
// rentals: [{rate, terms, start}]: USD an hour in full, 'secure', 'flex', 'spot' or null (its terms are not known). {usd, max, n, free, unsure,
// blank}: usd: the rentals whose terms and price are known; max: with those whose terms are not known; free: rentals that cost nothing;
// blank: rentals without a known price, in neither sum. A most, not a forecast: nothing is due where the node is back before a rental ends.
export function exposure(rentals,cause='down',policy=PENALTY){
 let usd=0,max=0,free=0,unsure=0,blank=0,n=0
 for(const r of Array.isArray(rentals)?rentals:[]){
  n++
  const terms=['secure','flex','spot'].includes(r?.terms)?r.terms:null
  if(terms==='spot'||cause==='move'&&(terms==='flex'||num(r.start)&&r.start<Date.parse(policy.swap)/1000)){free++;continue}
  if(terms===null)unsure++
  if(!rateOk(r?.rate)){blank++;continue}
  max+=r.rate*policy.hours
  if(terms!==null)usd+=r.rate*policy.hours
 }
 const cents=v=>Math.round(v*1e4)/1e4
 return {usd:cents(usd),max:cents(max),n,free,unsure,blank}
}
// The rentals of a host as exposure() takes them, one entry a rented GPU. A rental keeps the terms it began on: one that began before the node
// had its present tier has terms nobody here knows.
export function rentalsOf(h,records=[]){
 const p=idleObj(h?.platform)?h.platform:{},tier=['secure','flex','spot'].includes(p.effective)?p.effective:null,by=new Map(rentNow(h,records).gpus.map(g=>[g.id??'#'+g.index,g.rate]))
 return gpusOf(h).filter(isRented).map(c=>({rate:by.get(c.id??'#'+c.index)??null,start:num(c.lease?.start)?c.lease.start:null,terms:tier==='spot'?'spot':tier&&num(p.since)&&num(c.lease?.start)&&c.lease.start>=p.since-60?tier:tier&&!num(p.since)?tier:null}))
}
// One host's rentals at risk: {state, n, gpus, down, billing, cost, notice}. gpus: gpuCount(); down: {mins, state}: how long Lium has not
// had the node as working, by this dashboard's own clock or since Lium last saw it (null: not known): 'inactive' over 45 minutes, or at once
// where a GPU of a rented node is gone; 'unknown' where nobody says how Lium has the node (its record could not be read): that is never "up".
//   billing  'stopped' (a GPU is gone: Lium charges no renter until it sees every one again) · 'maybe' (the node does not pass) · 'running' · 'unknown'
//   state    'none' (no rental) · 'ok' · 'watch' (the node does not pass, not known to be over 45 minutes) · 'high' · 'unknown' (the host is
//            silent, or nobody says how Lium has the node, or a GPU is gone and no rental is seen: it may have been on that one)
//   notice   'notice', 'late' while it is in force, 'after': it is over, and covers a rental that ends within three hours still · null
export function rentalRisk(h,now,records=[],policy=PENALTY){
 const rentals=rentalsOf(h,records),gpus=gpuCount(h),t=idleClock(now),own=idleObj(h?.trust)&&num(h.trust.at)&&t!==null&&t-h.trust.at<HOUR?h.trust:null
 const node=typeof h?.online==='boolean'?h.online:typeof own?.ok==='boolean'?own.ok:null,off=node===false,since=num(h?.since?.offline)?h.since.offline:num(own?.seen)?own.seen:null,secs=off&&since!==null&&t!==null?Math.max(0,t-since):null,mins=secs===null?null:Math.floor(secs/60)
 const lost=(gpus?.missing??0)>0,inactive=lost||secs!==null&&secs>policy.inactive*60,none=!rentals.length,unseen=(gpus?.expected??0)>gpusOf(h).length,silent=h?.quiet===true,cost=exposure(rentals,'down',policy),k=idleObj(h?.lium?.notice)?h.lium.notice:null
 const notice=k&&num(k.start)&&num(k.end)&&k.finished!==true&&t!==null&&t>=k.start&&t<k.end+policy.after*HOUR?k.late?'late':t<k.end?'notice':'after':null
 return {state:none?unseen?'unknown':'none':silent?'unknown':inactive?'high':off?'watch':node===null?'unknown':'ok',n:rentals.length,gpus,down:{mins,state:inactive?'inactive':off?'failing':node===null?'unknown':'up'},
  billing:none?unseen?'unknown':'none':silent?'unknown':lost?'stopped':off?'maybe':node===null?'unknown':'running',cost,notice}
}
