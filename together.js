const pending=new Map()
const questions=[
 '今晚睡前，你想让我陪你做一件什么小事？',
 '如果现在能见面，你会先牵我的手，还是先抱我？',
 '今天有没有哪个瞬间特别想分享给我？',
 '你想把我们第一次约会的照片放在哪里？',
 '要是给今天取个歌名，你会怎么取？',
 '下次见面，我该带什么口味的蛋糕？',
 '今天的你，最想被夸哪一件事？',
 '你想和我一起过一个怎样的周末？'
]
const chooseOne=arr=>arr[Math.floor(Math.random()*arr.length)]
function togetherHeader(id){
 const title=page.querySelector('nav b')
 title.className='togetherTitle'
 title.innerHTML=`${avatar(id)}<span>${esc(person().name)}<small id="presence"></small></span>${avatar('me')}`
 presence(id)
}
function presence(id){
 if(view!=='room'||id!==active||!$('presence'))return
 $('presence').textContent=pending.get(id)?'对方正在输入…':tunes.id===id&&!audio.paused?'一起听歌中 ♫':'♡  '+get('motto-'+id,'和你在一起')
}
function scheduleResponse(id,sticker=''){
 const key=thread(id)
 pending.set(id,(pending.get(id)||0)+1)
 presence(id)
 setTimeout(async()=>{
  await loaded
  pending.set(id,pending.get(id)-1)
  presence(id)
  if(!save(key,[...get(key,[]),{...response(sticker),time:Date.now()}]))return
  if(view==='room'&&id===active)$('body').redraw()
  if(view==='chat')$('search').oninput()
 },700+Math.random()*1000)
}
function configureChat(id){
 const box=document.createElement('details')
 box.className='customChat'
 box.innerHTML=`<summary>专属聊天设置</summary>
 <label>双人签名<input id="motto" maxlength="24" placeholder="和你在一起"></label>
 <label>聊天主题<select id="styleChoice">${options([['sea','海边日记'],['soda','蓝莓汽水'],['petal','樱花信笺']],get('style-'+id,'sea'))}</select></label>
 <label>拍一拍后缀<input id="suffix" maxlength="36" placeholder="的肩膀"></label>
 <label>TA 的提问卡（每行一句）<textarea id="questions"></textarea></label>`
 $('save').before(box)
 $('motto').value=get('motto-'+id,'')
 $('suffix').value=get('suffix-'+id,'')
 $('questions').value=get('questions-'+id,questions).join('\n')
 return ()=>{
  const prompts=$('questions').value.split('\n').map(s=>s.trim()).filter(Boolean)
  return save('questions-'+id,prompts.length?prompts:questions)&&
   save('style-'+id,$('styleChoice').value)&&
   save('suffix-'+id,$('suffix').value.trim()||'的肩膀')&&
   save('motto-'+id,$('motto').value.trim()||'和你在一起')
 }
}
function dailyCard(id,host){
 const key='together-'+id
 const map=get(key,{})
 const day=dateKey()
 if(!map[day]){
  map[day]={text:draw(),checked:false}
  if(!save(key,map))return
 }
 const item=map[day]
 const paint=()=>{
  const dates=Object.keys(map).filter(d=>map[d].checked).sort().reverse()
  host.innerHTML=`<div class="dailyPane">
   <div class="dayTop"><b>今日字卡</b><small>${day.replaceAll('-',' . ')}</small></div>
   <div class="dayMessage">${avatar(id)}<span>${esc(item.text)}</span></div>
   <div class="dayTop"><small>一起打卡 ${dates.length} 天</small><button id="markDay" ${item.checked?'disabled':''}>${item.checked?'✓ 已打卡':'♡ 一起打卡'}</button></div>
   ${dates.length?`<details><summary>往日字卡</summary>${dates.map(d=>`<p><small>${d}</small>　${esc(map[d].text)}</p>`).join('')}</details>`:''}
  </div>`
  on('markDay',()=>{
   if(day!==dateKey())return dailyCard(id,host)
   if(item.checked)return
   item.checked=true
   if(save(key,map))paint()
   else item.checked=false
  })
 }
 paint()
}
function attachActions(id,body){
 const host=$('tools')
 const add=(...messages)=>{
  const key=thread(id)
  if(!save(key,[...get(key,[]),...messages.map(m=>({...m,time:Date.now()}))]))return false
  host.replaceChildren()
  body.redraw()
  return true
 }
 const pat=()=>{
  if(add({text:'我拍了拍「'+person().name+'」'+get('suffix-'+id,'的肩膀'),notice:true}))scheduleResponse(id)
 }
 body.ondblclick=e=>{if(e.target.closest('.pair:not(.reverse) .avatar'))pat()}
 const ask=()=>{
  const pool=get('questions-'+id,questions)
  const last=get(thread(id),[]).findLast(m=>m.ask)
  const other=pool.filter(t=>t!==last?.text)
  add({text:chooseOne(other.length?other:pool),ask:true})
 }
 const decide=()=>{
  host.innerHTML=`<div class="decision"><input id="choices" placeholder="输入选项，用逗号隔开" maxlength="240"><button id="decide">帮我选</button></div>`
  on('decide',()=>{
   const opts=[...new Set($('choices').value.split(/[,，、]/).map(s=>s.trim()).filter(Boolean))]
   if(opts.length<2)return toast('至少填两个不同的选项')
   add({text:'帮我选一个吧：'+opts.join('、'),me:true},{text:'我选「'+chooseOne(opts)+'」'})
  })
  $('choices').focus()
 }
 const actions=[
  ['pat','拍一拍','heart',pat],
  ['ask','TA 提问','write',ask],
  ['daily','今日字卡','day',()=>dailyCard(id,host)],
  ['pick','帮我选','dice',decide],
  ['tunes','一起听','music',()=>musicPanel(id,host,add)],
  ['letter','写信','mail',()=>{show('mail');page.querySelector('.stationery').open=true}]
 ]
 on('more',()=>{
  if(host.childElementCount)return host.replaceChildren()
  host.innerHTML=`<div class="actionsGrid">${actions.map(([key,label,glyph])=>`<button id="${key}">${pen(glyph)}${label}</button>`).join('')}</div>`
  for(const [key,,,fn] of actions)on(key,fn)
  body.scrollTop=body.scrollHeight
 })
}
lines.dice='M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2M7 7h.2m4.8 5h.2m4.8 5h.2M17 7h.2M7 17h.2'
lines.music='M10 18V6l11-3v13M10 18a4 3 0 1 1-8 0 4 3 0 1 1 8 0M21 16a4 3 0 1 1-8 0 4 3 0 1 1 8 0M10 10l11-3'
const audio=new Audio()
const tunes={id:null,url:'',name:'',seconds:0}
function syncMusic(){
 const chip=$('musicChip')
 chip.hidden=!tunes.url||view==='lock'
 chip.textContent=audio.paused?'Ⅱ':'♫'
 chip.title=tunes.name
 presence(tunes.id)
 if($('toggleSong'))$('toggleSong').textContent=audio.paused?'播放':'暂停'
}
audio.onplay=audio.onpause=audio.onended=syncMusic
audio.onerror=()=>toast('无法播放这首歌，请换一个音频文件')
function playTune(){
 audio.play().catch(()=>toast('未能播放，请重新选择音频'))
}
setInterval(()=>{
 if(!audio.paused)tunes.seconds++
 if($('listenTime'))$('listenTime').textContent=Math.floor(tunes.seconds/60)+'分'+tunes.seconds%60+'秒'
},1000)
function musicPanel(id,host,add){
 const current=tunes.id===id
 host.innerHTML=`<div class="listen">
 <label class="upload">${pen('music')} ${current?'换一首':'从本机选择歌曲'}<input id="songFile" type="file" accept="audio/*"></label>
 ${current?`<b>${esc(tunes.name)}</b><small>一起听了 <span id="listenTime">${tunes.seconds}秒</span></small><div><button id="toggleSong">播放</button><button id="shareSong">分享歌名</button><button id="endSong">结束</button></div>`:'<small>在这台小手机里模拟一起听，音频仅在本机播放。</small>'}</div>`
 $('songFile').onchange=e=>{
  const file=e.target.files[0]
  if(!file)return
  audio.pause()
  if(tunes.url)URL.revokeObjectURL(tunes.url)
  Object.assign(tunes,{id,url:URL.createObjectURL(file),name:file.name.replace(/\.[^.]+$/,''),seconds:0})
  audio.src=tunes.url
  musicPanel(id,host,add)
  playTune()
 }
 if(!current)return
 syncMusic()
 on('toggleSong',()=>audio.paused?playTune():audio.pause())
 on('shareSong',()=>{if(add({text:'♫  一起听《'+tunes.name+'》',me:true}))scheduleResponse(id)})
 on('endSong',()=>{
  audio.pause()
  audio.removeAttribute('src')
  audio.load()
  URL.revokeObjectURL(tunes.url)
  tunes.id=null
  tunes.url=''
  syncMusic()
  host.replaceChildren()
 })
}
on('musicChip',()=>{
 if(!tunes.id||view==='lock')return
 if(view!=='room'||active!==tunes.id){active=tunes.id;show('room')}
 $('tools').replaceChildren()
 $('more').click()
 $('tunes').click()
})

