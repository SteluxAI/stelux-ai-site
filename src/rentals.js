import { initI18n, currentLang, onLangChange, t } from './i18n.js'
import { copy } from './rental-copy.js'

// Layout and highlights use a shared 1000 x 560 coordinate system. Only anonymized
// screenshot regions are loaded. Nothing in the player reaches into the real portal.
const $ = id => document.getElementById(id)
const frame = name => '/ai-rental/frames/' + name + '.jpg'
const views = {
  overview: ['overview','Overview', ['overview',330,213,295]],
  nodes: ['nodes','Nodes', ['nodes',310,223,620]],
  jobs: ['jobs','Default Jobs', ['profile',316,224,610]],
  assign: ['jobs','Default Jobs', ['assign',318,273,600]],
  choose: ['jobs','Default Jobs', ['choose',318,208,600]],
  activity: ['jobs','Default Jobs', ['history',313,205,459],['activity',314,300,606]],
  dates: ['earnings','Earnings', ['filters',315,205,552],['pay',330,373,582]],
  week: ['earnings','Earnings', ['week',315,205,552],['pay',330,373,582]],
}
// A lesson is a sequence of views, click targets and result targets. Add a
// lesson with its own strings and frames to populate the selector automatically.
const lessons = [{
  id:'lium', label:'LIUM · 01', translations:copy, title:'rentTitle', intro:'rentIntro',
  steps:[
    ['overview','nodes', [62,331,204,36], [462,227,140,142], 3],
    ['nodes','jobs', [62,368,204,36], [337,290,304,33], 3],
    ['assign','choose', [615,315,267,40], [617,224,261,43], 6],
    ['activity','activity', [323,213,155,33], [414,321,486,42], 5],
    ['activity','dates', [62,440,204,36], [321,268,234,57], 4],
    ['dates','week', [327,271,43,48], [611,372,100,34], 6]
  ]
}]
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
  const url = new URL('/ai-rental/',location.origin)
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

function animate(i, fraction) {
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
    const buttons = $('chapters').querySelectorAll('button')
    buttons.forEach((b,j)=>b.setAttribute('aria-current',String(i===j)))
    $('previous').disabled = index === 0
    $('next').disabled = index === stepStart.length-1
  }
  animate(i, (elapsed-stepStart[i])/guide.steps[i][4])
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
  seek(stepStart[i]+(reduce.matches?guide.steps[i][4]*.75:0),!reduce.matches)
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
  for (const id of ['steps','portal','guardrail','source']) $(id).textContent = id==='steps'?texts.chapters:texts[id]
  for (const id of ['previous','next','seek','rate','full','lessons']) label(id, texts[id] || texts.chapters)
  label('restart',texts.replay)
  $('chapters').replaceChildren(...texts.steps.map(([title],i) => {
    const li = document.createElement('li'), button = document.createElement('button')
    button.innerHTML = '<span class="num"></span><span class="chapter-copy"><span class="ch"></span><span class="summary"></span></span><time dir="ltr"></time>'
    button.querySelector('.summary').textContent = texts.steps[i][1]
    button.querySelector('.num').textContent = pad(i+1)
    button.querySelector('.ch').textContent = title
    button.querySelector('time').textContent = mmss(stepStart[i])
    button.addEventListener('click',()=>{
      jump(i)
      if (player.getBoundingClientRect().top < -10) player.scrollIntoView({behavior:reduce.matches?'instant':'smooth',block:'start'})
    })
    li.append(button)
    return li
  }))
  index = -1
  draw()
  buttonState()
}
function selectLesson() {
  guide = lessons.find(l=>l.id===location.hash.slice(1)) || lessons[0]
  $('lesson-id').textContent = guide.label
  $('lessons').value = guide.id
  $('step-count').textContent = pad(guide.steps.length)
  total = elapsed = 0
  stepStart.length = 0
  guide.steps.forEach(step=>{stepStart.push(total);total+=step[4]})
  $('seek').max = total
  language()
  play(!document.hidden && !reduce.matches)
}
$('lessons').replaceChildren(...lessons.map(l=>new Option(l.label,l.id)))
$('lessons').hidden = lessons.length < 2
$('lessons').onchange = () => { location.hash = $('lessons').value }
window.addEventListener('hashchange',()=>{
  if(location.hash==='#savings') play(false)
  else if(lessons.length>1) selectLesson()
})
$('toggle').onclick = () => play(!playing)
$('restart').onclick = () => seek(0,true)
$('previous').onclick = () => jump(index-1)
$('next').onclick = () => jump(index+1)
$('seek').oninput = e => seek(Number(e.target.value),false)
document.querySelector('.r-lab').addEventListener('toggle', e=>{if (e.target.open) play(false)})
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
selectLesson()
onLangChange(language)
