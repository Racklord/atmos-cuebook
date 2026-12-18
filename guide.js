'use strict'
const {films,shelves,refs,demo,root}=CUEBOOK
const $=id=>document.getElementById(id)
const byKey=k=>films.find(f=>f.key===k)
const pad=n=>String(n).padStart(2,'0')
const mmss=n=>pad(Math.floor(n/60))+':'+pad(n%60)
const link=(text,href)=>'<a rel="noopener noreferrer" target="_blank" href="'+href+'">'+text+'</a>'
const references=ids=>ids.map(id=>link(...refs[id])).join(' ')
const manifest=root+'manifest.json'
let shelf,selected,remaining,deadline,interval
const duration=()=>demo[selected]||90
function halt(){
 clearInterval(interval)
 interval=deadline=null
}
function paintTimer(){
 $('timer').textContent=(interval?'Pause ':remaining===0?'Replay timer ':remaining===duration()?'Start timer ':'Resume ')+mmss(remaining||duration())
 $('reset').hidden=!interval && (remaining===duration()||remaining===0)
}
function reset(){
 halt(); remaining=duration(); paintTimer()
 $('status').textContent='Manual timer only. Seek on your player first.'
}
function tick(){
 remaining=Math.max(0,Math.ceil((deadline-Date.now())/1000))
 if(!remaining){
  halt()
  $('status').textContent='Time is up. Pause the movie on your player.'
 }
 paintTimer()
}
$('timer').onclick=()=>{
 if(interval){tick();halt();paintTimer();return}
 if(!remaining)remaining=duration()
 deadline=Date.now()+remaining*1000
 interval=setInterval(tick,250)
 paintTimer()
}
$('reset').onclick=reset
document.addEventListener('visibilitychange',()=>{if(interval)tick()})
function drawList(){
 $('shelves').value=shelf.id
 $('count').textContent=shelf.ids.length+' films'
 $('description').textContent=shelf.desc
 $('list').replaceChildren()
 shelf.ids.forEach((key,i)=>{
  const f=byKey(key),b=document.createElement('button')
  const rank=shelf.id==='threads'?f.rank:shelf.id==='vote'?1+shelf.ids.filter(k=>byKey(k).votes>f.votes).length:i+1
  const tag=shelf.id==='vote'?f.votes+' votes':shelf.id==='demo'?mmss(durationFor(f))+' · '+f.effect:f.effect
  b.innerHTML='<span class="seq">'+pad(rank)+'</span><img loading="lazy" alt="" width="44" height="66" src="'+f.poster+'"><span class="title"><b>'+f.name+'</b><small>'+f.scene+'</small></span><span class="meta"><time>'+f.time+'</time><small>'+tag+'</small></span>'
  b.className='item'
  b.dataset.key=key
  b.onclick=()=>choose(key,true)
  $('list').appendChild(b)
 })
}
const durationFor=f=>demo[f.key]||90
function choose(key,move=false){
 selected=key
 const f=byKey(key)
 const order=shelf.ids.indexOf(key)
 $('film').textContent=f.name
 $('scene').textContent=f.year+'  /  '+f.effect+'  /  '+f.scene
 $('art').src=f.background
 $('art').onerror=()=>{$('art').removeAttribute('src')}
 $('clock').textContent=f.time
 $('listen').textContent=f.listen
 $('info').open=false
 $('note').textContent=f.note
 const sources=[...new Set([...(f.votes?['poll']:[]),...f.refs])]
 $('links').innerHTML=references(sources)
 $('apps').innerHTML='<p>Open this title on this device with the app installed.</p>'+link('Nuvio','nuvio://movie/'+f.id)+' '+link('Stremio','stremio:///detail/movie/'+f.id+'/'+f.id)
 $('next').innerHTML=(order===shelf.ids.length-1?'First scene':'Next scene')+' <span aria-hidden="true">→</span>'
 reset()
 document.querySelectorAll('.item').forEach(b=>b.setAttribute('aria-pressed',b.dataset.key===key))
 const active=document.querySelector('[aria-pressed=true]')
 const list=$('list')
 if(list.scrollHeight>list.clientHeight && (active.offsetTop<list.scrollTop||active.offsetTop+active.offsetHeight>list.scrollTop+list.clientHeight))list.scrollTop=active.offsetTop
 if(location.protocol!=='file:')history.replaceState(null,'','#'+shelf.id+'/'+key)
 if(move && matchMedia('(max-width: 850px)').matches){window.scrollTo(0,0);$('film').tabIndex=-1;$('film').focus({preventScroll:true})}
}
$('next').onclick=()=>choose(shelf.ids[(1+shelf.ids.indexOf(selected))%shelf.ids.length],true)
for(const s of shelves)$('shelves').add(new Option(s.title,s.id))
$('shelves').onchange=()=>{
 shelf=shelves.find(s=>s.id===$('shelves').value)
 drawList();choose(shelf.ids[0],true)
}
function sheet(body){
 $('sheet').innerHTML=body
 $('modal').showModal()
 $('modal').scrollTop=0
}
$('about').onclick=()=>sheet(
 '<h2>How the films were chosen</h2>'+
 '<h3>Member votes</h3><p>AVForums polled 127 members on sound quality across disc formats. Multiple selections were possible. The first 15 titles in Top Atmos Movies are the Atmos selections with at least 13 votes, including all ties.</p>'+references(['poll'])+
 '<h3>Scenes people replay</h3><p>In July 2026, u/AdrianTubbly combined mentions, thread coverage and comment upvotes from 24 discussions. We show one scene per film from the first 15. Gaps in the numbers reflect repeat films.</p>'+references(['reddit','times'])+
 '<h3>AVS Forum and reviewers</h3><p>AVS Forum contributors flagged the Mad Max and Greatest Showman openings. A separate panel with Ralph Potts ranked overall home theater experiences. We added engineer picks for specific listening tests.</p>'+references(['avs','show','panel','engineers','f1'])+
 '<p>The five listening categories and six-scene order are our selections. Timers suggest listening lengths. Studio logos, versions and cuts can shift the start. Each scene has its own references.</p><a href="scenes.csv" download>Download all scene cues</a>')
$('setup').onclick=()=>{
 sheet('<h2>Set up the TV</h2><p>These catalogs organize titles. You need your own playback source with the correct soundtrack.</p>'+
 '<h3>1. Choose the home</h3><p>Install '+link('Nuvio TV stable','https://github.com/NuvioMedia/NuvioTV/releases/latest')+' on the Shield. Sign in to this household’s account. From Primary, open '+link('Profiles','https://nuvio.tv/account/profiles')+' and add a theater profile. Turn off sharing for add-ons and plugins, and leave copying settings off. Select it on both devices.</p>'+
 '<h3>2. Install the catalog</h3><p>Go to '+link('Account → Addons','https://nuvio.tv/account/addons')+', choose Add Addon, paste this address, enable it and save. Keep <strong>Nuvio Catalog Addon</strong> enabled for movie details and everyday folders. If missing, add '+link('its manifest','https://catalog.nuvio.tv/manifest.json')+' too. Confirm your playback source on the same profile.</p>'+
 '<input aria-label="Catalog URL" readonly value="'+manifest+'"><button class="gold" id="copy">Copy address</button>'+
 '<h3>3. Add the Movies folders</h3><p>Download the file below. In '+link('Collections','https://nuvio.tv/account/collections')+', export a backup, then select Import and choose <strong>Merge</strong>. For a fresh profile this creates Movies with nine demo folders and five general movie folders. An existing Movies collection with a different ID needs a matching import file first.</p><a class="download" href="movies.json" download="Movies.json">Download Movies.json</a><a href="atmos-only.json" download="Atmos-only.json">Atmos folders only</a>'+
 '<h3>4. Check playback</h3><p>Open Movies on the Shield. Choose the 10-minute demo and select the Atmos track. Check the receiver’s incoming audio before listening. Use the time here to seek manually on the TV.</p>'+
 '<h3>Using Stremio?</h3><p>Paste the same address in Add-ons. The folders appear as catalog rows. Skip the Nuvio file.</p>'+link('Open in Stremio',manifest.replace('https:','stremio:'))+' '+link('Open in Nuvio',manifest.replace('https:','nuvio:')))
 $('copy').onclick=async()=>{
  try {await navigator.clipboard.writeText(manifest);$('copy').textContent='Address copied'}
  catch { const input=$('sheet').querySelector('input');input.focus();input.select();$('copy').textContent='Selected · copy manually' }
 }
}
const [collection,initial]=location.hash.slice(1).split('/')
shelf=shelves.find(s=>s.id===collection)||shelves[1]
drawList();choose(shelf.ids.includes(initial)?initial:shelf.ids[0])
if(collection==='setup')$('setup').click()
