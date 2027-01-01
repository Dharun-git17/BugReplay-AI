import {addScreenshotButton} from './capture.mjs'
import {icon} from './icons.mjs'
import {time,review,testText,markdown,scriptFor,money} from './analysis.mjs'
import {extract,recognize} from './video.mjs'
const $=s=>document.querySelector(s), $$=s=>document.querySelectorAll(s)
const video=$('#movie'), seek=$('#seek'), main=$('#analyze'), dialog=$('#modal')
const sample=video.canPlayType('video/mp4; codecs="avc1.42E01E"')?'cart.mp4':'cart.webm'
const fields=['steps','expected','actual']
const notes=()=>Object.fromEntries(fields.map(id=>[id,$('#'+id).value]))
let clip, result, evidence, busy=false, currentPanel='notes', lastField='steps', noteTimer
function toast(text) {
  $('#toast').textContent=text; $('#toast').hidden=false
  clearTimeout(noteTimer); noteTimer=setTimeout(()=>$('#toast').hidden=true,4200)
}
function modal(title,html){
  $('#modalTitle').textContent=title; $('#body').innerHTML=html;dialog.showModal()
}
addScreenshotButton({button: $('#capture'), video, modal, toast})
$('#close').onclick=()=>dialog.close()
$('#help').onclick=()=>modal('How it works','<ol><li>Play the sample or open a screen recording (up to 2 minutes, 100 MB). Use a clip without personal details.</li><li>Pause at a useful moment. Choose Capture screenshot and then Download PNG to save a separate image.</li><li>Note your actions, what you expected and what you saw. You can also skip ahead.</li><li>Analyze the clip. An on-device English text recognition model reads five frames. A rule checks single-product carts for price mismatches. Other clips get a text timeline and an error check.</li><li>Review the draft and your notes. Select Test to check the sample cart or get a manual test for your recording.</li></ol><p class="muted">This version does not infer hidden clicks or root causes. Short events can be missed. Notes stay in this tab until you change clips or reload. Download the report to keep them.</p>')
$('#source').onclick=()=>modal('Developer kit','<p>See README.md for setup, project files and tests. Start with python api.py for local storage.</p><a href="lib/licenses.txt">Third-party licenses</a>')
function button(el,ico,name){el.innerHTML=(ico?icon(ico):'')+name}
function sync(){
  const t=video.currentTime||0,d=video.duration||clip?.duration||15
  seek.max=d;seek.value=t;seek.style.setProperty('--fill',100*t/d+'%')
  $('#elapsed').textContent=time(t);$('#length').textContent=time(Math.round(d))
  const on=clip?.frames.reduce((i,f,j)=>t+.02>=f.t?j:i,0)
  $$('.frame').forEach((el,i)=>el.classList.toggle('on',i===on))
}
function showState(){
  const stopped=video.paused||video.ended
  button($('#play'),stopped?'play':'pause','')
  $('#play').ariaLabel=stopped?'Play':'Pause'
  $('.cover').hidden=!(stopped&&(video.currentTime<.05||video.ended))
}
function play(){
  if(!clip)return
  if(video.paused)video.play().catch(()=>toast('Playback unavailable. Try an MP4 in Chrome or Safari.'))
  else video.pause()
}
function jump(t){video.pause();video.currentTime=Number(t);sync();showState()}
$('#play').onclick=video.onclick=$('.cover').onclick=play
$('#replay').onclick=()=>{jump(0);play()}
seek.oninput=()=>{if(clip)video.currentTime=Number(seek.value);sync()}
video.ontimeupdate=video.onloadedmetadata=sync
video.onplay=video.onpause=video.onended=video.onseeked=showState
$('#sound').onclick=()=>{video.muted=!video.muted;button($('#sound'),video.muted?'mute':'sound','')}
$('#rate').onclick=()=>{
  const rates=[1,1.5,2,.5,.75];video.playbackRate=rates[(rates.indexOf(video.playbackRate)+1)%rates.length]
  $('#rate').textContent=video.playbackRate+'×'
}
$('#expand').onclick=async()=>{
  const p=$('#player')
  if(document.fullscreenElement)return document.exitFullscreen()
  if(p.classList.contains('big'))return p.classList.remove('big')
  try{await p.requestFullscreen()}catch{p.classList.add('big')}
}
document.addEventListener('keydown',e=>{
  if(dialog.open||e.target.closest('textarea,button,input,a'))return
  if(e.key==='Escape')$('#player').classList.remove('big')
  if(e.code==='Space'){e.preventDefault();play()}
})
function setBusy(yes,label=''){
  busy=yes
  for(const el of [main,$('#next'),$('#restore'),$('#open'),$('#capture')])el.disabled=yes
  main.innerHTML=yes?'<i class="loader"></i>'+label:icon(result?'file':'scan')+(result?'View report':'Analyze clip')
  $('#next').textContent=yes?label:result?'Compare notes':'Analyze clip'
}
function message(text,progress){
  const el=$('#notice');el.hidden=!text;el.textContent=text
  if(progress!==undefined){const bar=document.createElement('progress');bar.max=6;bar.value=progress;el.append(bar)}
}
// A small local Blob remains seekable even on a basic static server
// that does not support byte ranges. Reuse this URL until the tab closes.
let demoURL
async function sampleURL() {
  if (!demoURL) {
    const response = await fetch(sample)
    if (!response.ok) throw Error('The sample file is missing. Open a local video instead.')
    demoURL = URL.createObjectURL(await response.blob())
  }
  return demoURL
}
async function load(file){
  if(busy)return
  if(file&&file.size>100*1024*1024)return toast('Choose a smaller clip, up to 100 MB.')
  if(file&&!file.type.startsWith('video/')&&!/\.(mp4|mov|webm)$/i.test(file.name))return toast('Please choose a video file.')
  let src
  setBusy(true,'Reading…');video.pause()
  try{
    src=file?URL.createObjectURL(file):await sampleURL()
    const data=await extract(src)
    if(clip&&!clip.demo)URL.revokeObjectURL(clip.src)
    clip={...data,demo:!file,src,name:file?.name||'cart-quantity.mp4'}
    result=evidence=null;message('')
    video.poster=clip.frames[0].pic;video.src=src;video.playbackRate=1;video.muted=true
    $('#rate').textContent='1×';button($('#sound'),'mute','');$('#sound').hidden=!file
    $('#fileName').textContent=clip.name;$('#resolution').textContent=data.w+' × '+data.h
    $('#headline').textContent=file?file.name.replace(/\.[^.]+$/,''):'Cart quantity'
    $('#tag').textContent=file?'Local':'Sample';$('#restore').hidden=!file;$('#download').hidden=!!file
    $('#framecount').textContent='5 keyframes';$('#frames').replaceChildren()
    clip.frames.forEach(f=>{
      const el=document.createElement('button');el.className='frame';el.ariaLabel='Jump to '+time(f.t)
      el.innerHTML='<img alt="" src="'+f.pic+'"><span class="stamp">'+time(f.t)+'</span>'
      el.onclick=()=>jump(f.t);$('#frames').append(el)
    })
    fields.forEach(id=>$('#'+id).value='');lastField='steps';tab('notes');sync();showState()
  }catch(e){
    if(file)URL.revokeObjectURL(src)
    toast(e.message)
    if(!clip)message('Sample unavailable in this browser. Open a short MP4 or WebM to start.')
  }finally{setBusy(false)}
}
function replaceClip(file){
  if(!result&&!fields.some(k=>$('#'+k).value))return load(file)
  modal('Switch recording?','<p>Your current notes and analysis will be cleared. Download your report first if you want to keep them.</p><div class="row"><button class="outline" id="cancel">Cancel</button><button class="primary" id="switch">Switch recording</button></div>')
  $('#cancel').onclick=()=>dialog.close()
  $('#switch').onclick=()=>{dialog.close();load(file)}
}
$('#open').onclick=()=>$('#filePicker').click()
$('#filePicker').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)replaceClip(f)}
$('#restore').onclick=()=>replaceClip()
document.ondragover=e=>e.preventDefault()
document.ondrop=e=>{e.preventDefault();if(!busy&&e.dataTransfer.files.length)replaceClip(e.dataTransfer.files[0])}
fields.forEach(id=>$('#'+id).onfocus=()=>lastField=id)
$('#addTime').onclick=()=>{
  const f=$('#'+lastField);video.pause()
  f.setRangeText('['+time(video.currentTime)+'] ',f.selectionStart,f.selectionEnd,'end');f.focus()
}
function focusPanel(){
  if(matchMedia('(max-width: 800px)').matches)$('#right').scrollIntoView({block:'start',behavior:'instant'})
}
function tab(name){
  currentPanel=name
  $$('.panel').forEach(el=>el.hidden=el.id!==name)
  $$('[data-tab]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.tab===name)))
  if(name==='notes')return
  const panel=$('#'+name)
  if(!result){
    panel.innerHTML=busy?'<h2>Reading the recording</h2><p class="intro">You can add notes while the analysis runs.</p>':
    '<h2>'+(name==='report'?'Build a bug report':'Create a regression test')+'</h2><p class="intro">Analyze the recording first. We’ll check five frames for visible changes and possible errors.</p><button class="soft" id="go">'+icon('scan')+'Analyze clip</button>'
    if($('#go'))$('#go').onclick=analyze
    return
  }
  panel.replaceChildren()
  if(name==='report')showReport(panel);else showTest(panel)
}
$$('[data-tab]').forEach(el=>el.onclick=()=>tab(el.dataset.tab))
async function analyze(){
  if(busy)return
  if(!clip)return $('#filePicker').click()
  if(result){tab('report');focusPanel();return}
  video.pause();setBusy(true,'Analyzing…');message('Loading the on-device text reader…',0)
  tab('report');focusPanel()
  try{
    evidence=await recognize(clip.frames,i=>message('Reading frame '+(i+1)+' of 5…',i+1))
    result=review(evidence);message('');tab('report')
    if(result.target)jump(result.target.t)
  }catch(err){
    message('Text recognition didn’t finish. Try again in Chrome with a short, clear recording. Your notes are still here.')
    console.warn('Local text recognition failed:',err.message)
  }finally{setBusy(false);if(!result)tab(currentPanel)}
}
main.onclick=$('#next').onclick=analyze
// All user-provided text, including OCR, goes into textContent, never HTML.
function add(parent,tag,text,cls){
  const el=document.createElement(tag);if(cls)el.className=cls;el.textContent=text;parent.append(el);return el
}
function btn(p,title,fn,cls='soft',ico){
  const el=add(p,'button',title,cls);el.onclick=fn;if(ico)el.insertAdjacentHTML('afterbegin',icon(ico));return el
}
function stamp(el,t){
  btn(el,time(t),()=>{jump(t);if(matchMedia('(max-width: 800px)').matches)$('#player').scrollIntoView({block:'center'})},'second')
}
function save(name,text,type='text/plain'){
  const a=document.createElement('a');a.download=name
  const url=URL.createObjectURL(new Blob([text],{type}));a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)
}
async function copy(t){
  try{await navigator.clipboard.writeText(t);toast('Copied to clipboard.')}catch{
    modal('Copy text','<textarea aria-label="Report" rows="9" readonly></textarea>')
    const f=$('#body textarea');f.value=t;f.select()
  }
}
function showReport(p){
  const r=result,n=notes()
  add(p,'h2',r.title);add(p,'p','Local OCR · 5 frames · Review draft','muted')
  const s=add(p,'div','','output');add(s,'h3',r.kind==='cart'?'Steps to reproduce':'Frame evidence')
  for(const step of r.steps){const line=add(s,'p','');stamp(line,step.t);line.append(step.label)}
  if(!r.steps.length)add(s,'p','Add the observed steps in Notes.')
  if(n.steps)add(s,'div','Your steps: '+n.steps,'note')
  for(const key of ['expected','actual']){
    const box=add(p,'div','','pair'+(key==='actual'&&(r.kind!=='cart'||r.target.qty*r.target.unit!==r.target.total)?' bad':''))
    add(box,'b',key==='expected'?'Expected':'Actual');box.append(r[key])
    if(n[key])add(p,'div','Your note: '+n[key],'note')
  }
  add(p,'p',r.why,'muted')
  const d=add(p,'details','');add(d,'summary','Inspect the extracted text')
  for(const f of evidence){const line=add(d,'div','','proof');stamp(line,f.t);add(line,'p',f.text||'No text found.')}
  const actions=add(p,'div','','row outputs')
  btn(actions,'Copy',()=>copy(markdown(clip.name,r,n)),'outline','copy')
  btn(actions,'Report',()=>save('bug-report.md',markdown(clip.name,r,n),'text/markdown'),'outline','save')
  btn(actions,'View test',()=>tab('test'))
  if(document.body.dataset.storage==='sqlite')btn(actions,'Save to SQLite',async()=>{
    try{
      const x=await fetch('/api/reports',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({title:r.title,markdown:markdown(clip.name,r,n)})})
      if(x.status!==201)throw Error()
      toast('Saved report #'+(await x.json()).id+'. See /docs on this computer.')
    }catch{toast('Start the local Python API to save reports. See README.md.')}
  },'outline','save')
  const bottom=add(p,'div','','row outputs')
  btn(bottom,'Edit notes',()=>tab('notes'),'textbtn','notes')
  btn(bottom,'Export JSON',()=>save('bug-report.json',JSON.stringify({file:clip.name,review:r,notes:n,evidence},null,2),'application/json'),'textbtn','braces')
}
function showTest(p){
  add(p,'h2','Regression test')
  const test=testText(result,notes());add(p,'p',test,'output')
  const script=clip.demo&&scriptFor(result)
  if(!script){
    add(p,'p','Manual test draft. A video alone cannot identify your site’s exact buttons and selectors.','muted')
    btn(p,'Copy test',()=>copy(test),'outline','copy');return
  }
  const qty=result.target.qty, target=money(result.target.unit*qty)
  const box=add(p,'div','','testbox');add(box,'h3','Run the sample cart')
  add(box,'p','Try the same check on the original and the corrected cart.','muted')
  const row=add(box,'div','','row'),status=add(box,'p','','runresult')
  status.role='status'
  const frame=add(box,'iframe','');frame.title='Interactive demo cart';frame.style='width:100%;height:170px;border:none;display:block';frame.hidden=true
  function run(fixed){
    const version=fixed?'Fixed':'Original'
    status.textContent='Checking…'
    frame.hidden=false
    frame.onload=()=>{
      try{
        const doc=frame.contentDocument
        for(let i=1;i<qty;i++)doc.querySelector('#inc').click()
        const value=doc.querySelector('#total').textContent
        const ok=value===target&&Number(doc.querySelector('#qty').textContent)===qty
        status.textContent=version+' · '+(ok?'PASS':'FAIL')+'\nExpected '+target+' at quantity '+qty+'; saw '+value+'.'
        status.style.color=ok?'#076648':'#b13c16'
      }catch{status.textContent='Unable to run this cart in your browser. Try the local test instead.'}
    }
    frame.src='cart.html?fixed='+(fixed?1:0)
  }
  btn(row,'Original',()=>run(false),'outline');btn(row,'Fixed',()=>run(true))
  const d=add(p,'details','');add(d,'summary','Playwright test · sample only');add(d,'pre',script)
  const actions=add(p,'div','','row outputs');btn(actions,'Copy code',()=>copy(script),'outline','copy')
  btn(actions,'Test file',()=>save('cart.spec.mjs',script),'soft','save')
  add(p,'p','The buttons run a browser check on the included cart. Run the Playwright script separately with the developer kit.','muted')
}
load()
