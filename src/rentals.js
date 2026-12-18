import { initI18n, currentLang, onLangChange, t } from './i18n.js'
import { copy } from './rental-copy.js'

// Layout and highlights use a shared 1000 x 560 coordinate system. Only anonymized
// screenshot regions are loaded. Nothing in the player reaches into the real portal.
const $ = id => document.getElementById(id)
const frame = name => '/gpu-rental/frames/' + name + '.jpg'
const views = {
  choose: ['jobs','Default Jobs', ['choose',318,208,600]],
  activity: ['jobs','Default Jobs', ['history',313,205,459],['activity',314,300,606]],
}
const lessons = [{
  id:'lium', label:'LIUM · 01', translations:copy, title:'rentTitle', intro:'rentIntro',
  steps:[
    ['choose','activity',[617,224,261,43],[414,321,486,42],4],
    ['check',4],['trial',5],['status',5],['stop',4],['watch',5]
  ]
}]
const duration = step => step.at(-1)
const digest = $('hash').textContent
const verify = "printf '%s  %s\\n' " + digest + " pearl_guard.py | sha256sum -c -"
const python = '/usr/bin/python3 -I -B pearl_guard.py'
const run = mode => verify + ' &&\n' + (mode==='check'?'':'sudo ') + python + ' ' + mode
const gpu = 'nvidia-smi --query-gpu=index,name,clocks.mem,clocks.gr,power.draw,power.limit,temperature.gpu --format=csv'
const commands = {
  gpu,
  get: 'folder=$(mktemp -d) && cd "$folder" &&\ncurl -fsS --proto "=https" https://stelux.ai/gpu-rental/pearl_guard.py.txt -o pearl_guard.py &&\n' + verify,
  check:run('check'), trial:run('trial'), watch:run('watch'),
  status:'systemctl status pearl-eco-v1 --no-pager\n' + gpu,
  stop:'sudo systemctl stop pearl-eco-v1',
  log:'sudo journalctl -u pearl-eco-v1 -n 25 --no-pager\nsudo ls -la /run/pearl-eco-v1/\n' + gpu
}
const profiles = [
  ['1–2 × RTX 3090 · 350 / 420 W',1350,'245 / 294 W',76],
  ['1 × RTX 5070 Ti · 300 W',2400,'250 W',72]
]
let chosen = 0
function profile(i) {
  chosen=i
  const [model,core,cap,heat]=profiles[i]
  $('core').textContent = '≤ '+core+' MHz'
  $('temp').textContent = heat+' °C'
  $('power').textContent = cap
  $('factory').textContent = model
  document.querySelectorAll('.models button').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)))
  if(guide) { view=null; draw() }
}
document.querySelectorAll('.models button').forEach((b,i)=>b.onclick=()=>profile(i))
function setup(){
  document.querySelectorAll('#steps article').forEach((el,i)=>{
    if(!el.querySelector('h3')){
      const head=document.createElement('h3'), tip=document.createElement('p')
      head.innerHTML='<bdi>'+pad(i+1)+'</bdi><span></span>'
      tip.className='help'
      el.prepend(head,tip)
    }
    el.querySelector('h3 span').textContent=texts.steps[i][0]
    el.querySelector('.help').textContent=texts.steps[i][1]
  })
  for (const box of document.querySelectorAll('[data-command]')) {
    const code=document.createElement('code'), btn=document.createElement('button')
    code.dir='ltr'
    code.textContent=commands[box.dataset.command]
    btn.textContent=texts.copyCmd
    btn.setAttribute('aria-label',texts.copyCmd+' · '+box.dataset.command)
    btn.onclick=async()=>{
      play(false)
      try {
        await navigator.clipboard.writeText(code.textContent)
        btn.textContent=texts.copied
        setTimeout(()=>{btn.textContent=texts.copyCmd},1700)
      } catch {window.prompt(texts.copyCmd,code.textContent)}
    }
    box.replaceChildren(code,btn)
  }
}
const stepStart = []
let guide, texts, total, index, view, playing, elapsed, last, speed = 1
let edited = false
function calculate() {
  const fields = ['before','after','hours','price'].map($)
  const [from,to,hours,price] = fields.map(el=>el.valueAsNumber)
  const watts = from-to
  const energy = watts * hours * 30 / 1000
  const saved = energy * price
  const valid = fields.every(e=>e.validity.valid) && Number.isFinite(saved)
  const amount = valid ? new Intl.NumberFormat(currentLang(),{currency:'USD',style:'currency'}).format(saved) : '—'
  document.querySelectorAll('.cost').forEach(el=>el.textContent=amount)
  document.querySelectorAll('.r-estimate').forEach(el=>el.textContent=edited?texts.estimate:texts.sample)
  document.querySelector('.formula').textContent = valid ? Number(watts.toFixed(2))+' W × '+hours+' h/d · $'+price+'/kWh' : '—'
  document.querySelector('.r-math').textContent = valid ? '('+from+' − '+to+') W × '+hours+' h × 30 ÷ 1000 = '+Number(energy.toFixed(4))+' kWh   →   '+Number(energy.toFixed(4))+' kWh × $'+price+'/kWh = '+amount : '—'
}
$('savings').addEventListener('input',()=>{ edited=true;calculate() })
$('share').onclick = async ()=>{
  const url = new URL('/gpu-rental/',location.origin)
  url.searchParams.set('lang',currentLang())
  if(guide!==lessons[0]) url.hash=guide.id
  try {
    await navigator.clipboard.writeText(url.href)
    $('share').textContent = texts.copied
    setTimeout(()=>{ $('share').textContent = texts.share },1800)
  } catch { window.prompt(texts.share,url.href) }
}
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const player = document.querySelector('.r-player')
const camera = player.querySelector('.camera')
const rail = player.querySelector('.rail')
const pad = n => String(n).padStart(2,'0')
const mmss = t => Math.floor(t / 60) + ':' + pad(Math.floor(t % 60))
const clamp = v => Math.min(1,Math.max(0,v))
const ease = v => .5 - .5 * Math.cos(Math.PI * clamp(v))
const tween = (a,b,t) => a + (b-a)*t
const center = ([x,y,w,h]) => [x+w/2,y+h/2]
const locate = (el,[x,y,w,h]) => {
  el.style.left = x/10 + '%'
  el.style.top = y/5.6 + '%'
  if (w) el.style.width = w/10 + '%'
  if (h) el.style.height = h/5.6 + '%'
}

function setView(key) {
  if (view === key) return
  view = key
  const [side, heading, ...pictures] = views[key]
  rail.src = frame('nav-' + side)
  const title = document.createElement('div')
  title.className = 'view-title'
  title.textContent = heading
  locate(title, [329,128])
  $('view').replaceChildren(title, ...pictures.map(([name,...box]) => {
    const img = new Image()
    img.src = frame(name)
    img.alt = ''
    locate(img, box)
    return img
  }))
}

function terminal(i,p){
  const key=guide.steps[i][0]
  if (view!==key) {
    view=key
    const [model,core]=profiles[chosen]
    const slides=[
      null,
      ['SHA-256','sha256sum pearl_guard.py','pearl_guard.py  OK',python+' check','CHECK'],
      ['15 min', 'sudo '+python+' trial','YES','VRAM   810 MHz','GPU   ≤ '+core+' MHz'],
      ['ECO', 'systemctl status pearl-eco-v1','nvidia-smi','clocks.mem   810 MHz','power.draw   W'],
      ['DEFAULT',commands.stop,'VRAM  →  AUTO','GPU  →  AUTO','journalctl -u pearl-eco-v1'],
      ['WATCH','sudo '+python+' watch','YES','PEARL   →   810 MHz','RENTAL  →   AUTO']
    ]
    const [state,line,a,b,c]=slides[i]
    const screen=$('screen')
    screen.innerHTML='<div class="term-head"><i></i><span></span><bdi></bdi></div><strong></strong><div class="cmd"></div><div class="result"></div><div class="result"></div><div class="result"></div>'
    screen.querySelector('span').textContent=texts.demo
    screen.querySelector('bdi').textContent=model.split(' · ')[0]
    screen.querySelector('strong').textContent=state
    screen.querySelector('.cmd').textContent='$ '+line
    screen.querySelectorAll('.result').forEach((el,j)=>el.textContent=[a,b,c][j])
  }
  const f=reduce.matches?1:p
  $('screen').querySelector('.cmd').style.clipPath='inset(0 '+(100*(1-clamp(f*4)))+'% 0 0)'
  $('screen').querySelectorAll('.result').forEach((el,j)=>{
    const fade=ease((f-.21-.17*j)*6)
    el.style.opacity=fade
    el.style.transform='translateY('+(1-fade)*10+'px)'
  })
}

function animate(i, fraction) {
  const demo=guide.steps[i].length===2
  if($('screen').hidden===demo){
    $('screen').hidden=!demo
    for(const el of [camera,$('ripple'),$('pointer')]) el.style.visibility=demo?'hidden':'visible'
  }
  if(demo) return terminal(i,fraction)
  const [from,to,a,b] = guide.steps[i]
  const still = reduce.matches
  const p = still ? (fraction < .48 ? .33 : .92) : fraction
  const before = p < .48
  const target = before ? a : b
  setView(before ? from : to)
  const [ax,ay] = center(a), [bx,by] = center(b)
  const q = ease((p-.48)/.29)
  const click = before && from !== to
  // Track the cursor between the two targets. Narrow screens zoom farther.
  const reach = ease((p-.035)/.245)
  const leave = 1-ease((p-.89)/.11)
  const zoomA = Math.min(2.65, 735/a[2])
  const zoomB = Math.min(2.85, 860/b[2])
  const zoom = 1 + (tween(zoomA,zoomB,q)-1) * reach * leave
  const cx = tween(ax,bx,q), cy = tween(ay,by,q)
  const x = Math.max(1000*(1-zoom),Math.min(0, 500-cx*zoom))
  const y = Math.max(560*(1-zoom),Math.min(0, 280-cy*zoom))
  camera.style.transform = 'translate('+x/10+'%,'+y/5.6+'%) scale('+zoom+')'
  $('view').firstChild.style.opacity = clamp(1-(zoom-1.25)*3)
  locate($('highlight'),target)
  $('highlight').style.opacity = still ? 1 : before ? clamp((p-.13)*7) : clamp((p-.56)*7)
  const px = tween(690,ax+a[2]*.11,ease(p/.32))
  const py = tween(425,ay,ease(p/.32))
  const dest = [x + zoom*tween(px,bx+b[2]*.27,q),y + zoom*tween(py,by+b[3]*.32,q)]
  locate($('pointer'),dest)
  const pulse = clamp((p-.36)/.12)
  $('pointer').style.transform = 'translate(-6%,-5%) scale('+(click ? 1-.26*Math.sin(pulse*Math.PI) : 1)+')'
  locate($('ripple'),dest)
  $('ripple').style.opacity = click && pulse>0 && !still ? (1-pulse) : 0
  $('ripple').style.transform = 'translate(-50%,-50%) scale('+(.35+pulse)+')'
}

function label(id, text) {
  $(id).setAttribute('aria-label',text)
  $(id).title = text
}
function buttonState() {
  const end = elapsed >= total
  label('toggle',playing ? texts.pause : end ? texts.replay : texts.play)
  $('glyph').setAttribute('d',playing?'M5 4h5v16H5z M14 4h5v16h-5z':'M7 4v16l13-8z')
}
function draw() {
  const i = stepStart.filter(start => start <= elapsed).length - 1
  if (index !== i) {
    index = i
    $('n').textContent = pad(i+1)
    $('caption').textContent = texts.steps[i][0]
    $('instruction').textContent = texts.steps[i][1]
    $('previous').disabled = index === 0
    $('next').disabled = index === stepStart.length-1
  }
  animate(i, (elapsed-stepStart[i])/duration(guide.steps[i]))
  $('clock').textContent = mmss(elapsed)+' / '+mmss(total)
  $('seek').value = elapsed
  $('seek').style.setProperty('--fill',elapsed/total*100+'%')
  $('seek').setAttribute('aria-valuetext',mmss(elapsed)+' / '+mmss(total))
}
let raf
function tick(now) {
  if (!playing) return
  if (last) elapsed = Math.min(total,elapsed+Math.min(.15,(now-last)/1000)*speed)
  last = now
  draw()
  if (elapsed>=total) return play(false)
  raf = requestAnimationFrame(tick)
}
function play(want) {
  cancelAnimationFrame(raf)
  if (want && elapsed>=total) elapsed = 0
  playing = want
  last = 0
  buttonState()
  if (playing) raf = requestAnimationFrame(tick)
}
function seek(time, autoplay) {
  elapsed = Math.min(Math.max(time,0),total)
  draw()
  play(autoplay && elapsed<total)
}
function jump(i) {
  if (i<0 || i>=guide.steps.length) return
  seek(stepStart[i]+(reduce.matches?duration(guide.steps[i])*.75:0),!reduce.matches)
}
function language() {
  const lang = currentLang()
  texts = guide.translations[lang] || guide.translations.en
  calculate()
  for (const el of document.querySelectorAll('[data-copy]')) el.textContent = texts[el.dataset.copy]
  $('guide-title').textContent = t(guide.title)
  $('deck').textContent = t(guide.intro)
  document.title = t('rentName')+' · '+t(guide.title)+' | Stelux AI'
  for (const tag of document.querySelectorAll('meta[name="twitter:title"],meta[property="og:title"]')) tag.content = document.title
  for (const tag of document.querySelectorAll('meta[name="description"],meta[name="twitter:description"],meta[property="og:description"]')) tag.content = t(guide.intro)
  $('source').textContent=texts.source
  for (const id of ['previous','next','seek','rate','full','lessons']) label(id, texts[id] || texts.setup)
  label('restart',texts.replay)
  setup()
  view=null
  index = -1
  draw()
  buttonState()
}
function selectLesson() {
  guide = lessons.find(l=>l.id===location.hash.slice(1)) || lessons[0]
  $('lesson-id').textContent = guide.label
  $('lessons').value = guide.id
  total = elapsed = 0
  stepStart.length = 0
  guide.steps.forEach(step=>{stepStart.push(total);total+=duration(step)})
  $('seek').max = total
  language()
  play(!document.hidden && !reduce.matches)
}
$('lessons').replaceChildren(...lessons.map(l=>new Option(l.label,l.id)))
$('lessons').hidden = lessons.length < 2
$('lessons').onchange = () => { location.hash = $('lessons').value }
window.addEventListener('hashchange',()=>{
  if(['#savings','#setup','#reset'].includes(location.hash)) play(false)
  else if(lessons.length>1) selectLesson()
})
$('toggle').onclick = () => play(!playing)
$('restart').onclick = () => seek(0,true)
$('previous').onclick = () => jump(index-1)
$('next').onclick = () => jump(index+1)
$('seek').oninput = e => seek(Number(e.target.value),false)
document.querySelectorAll('a[href^="#"]').forEach(link=>link.addEventListener('click',()=>play(false)))
$('rate').onclick = () => {
  speed = ({1:1.5,1.5:2,2:.75,.75:1})[speed]
  $('rate').textContent = speed+'×'
}
$('full').onclick = async () => {
  if (document.fullscreenElement) return document.exitFullscreen()
  if (!player.classList.contains('is-wide') && player.requestFullscreen) {
    try { await player.requestFullscreen(); return } catch { /* Browser may require inline playback. */ }
  }
  player.classList.toggle('is-wide')
}
document.addEventListener('keydown',e=>{
  if(e.key==='Escape') player.classList.remove('is-wide')
})
document.addEventListener('visibilitychange',()=>{if(document.hidden)play(false)})
reduce.addEventListener('change',()=>{play(false);draw()})
for (const name of new Set(Object.values(views).flatMap(([nav,,...imgs])=>['nav-'+nav,...imgs.map(x=>x[0])]))) {
  new Image().src = frame(name)
}
initI18n()
profile(0)
selectLesson()
onLangChange(language)
