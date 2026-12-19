// Player bridge for papercardforHUIT's OnlineMusic and MindListen modules.
const state={
 musicLibrary:get('library',{songs:[]}),
 get dreams(){return contacts()},
 get currentChatId(){return view==='room'?active:''}
}
let floating=false
const library=state.musicLibrary
const songs=library.songs
const musicPlayer=new Audio()
musicPlayer.preload='metadata'
let musicBack='home', currentMusicIndex=songs.findIndex(s=>s.id===library.lastSong)
let playingURL='',playToken=0,playError='',buffering=false
const nowPlaying=()=>songs[currentMusicIndex]
const saveState=()=>save('library',library)
const musicStore=new Promise((resolve,reject)=>{
 const req=indexedDB.open('dream-phone-music',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('tracks')
 req.onsuccess=()=>resolve(req.result)
 req.onerror=()=>reject(req.error)
})
musicStore.catch(()=>{})
const durationText=t=>Number.isFinite(t)?Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0'):'0:00'
function refreshConversation(id){
 if(view==='room'&&active===id)$('body').redraw()
 if(view==='chat')$('search').oninput()
}
function musicMessage(id,m){
 save(thread(id),[...get(thread(id),[]),m])
 refreshConversation(id)
}
function playbackFailure(message){
 buffering=false
 playError=message
 syncMusic()
 toast(message)
}
function resetAudio(){
 playToken++
 musicPlayer.onerror=null
 musicPlayer.pause()
 musicPlayer.removeAttribute('src')
 musicPlayer.load()
 if(playingURL)URL.revokeObjectURL(playingURL)
 playingURL=''
 buffering=false
 playError=''
}
async function playMusic(index){
 const s=songs[index]
 if(!s)return
 if(view==='radio'&&$('body'))$('body').scrollTop=0
 resetAudio()
 const token=playToken
 currentMusicIndex=index
 updateLyrics()
 library.lastSong=s.id
 MindListen.newTrack()
 $('lt-song').value=s.id
 saveState()
 buffering=true
 syncMusic()
 try{
  if(s.onlineId){
   OnlineMusic.prepare(musicPlayer,s)
   musicPlayer.src=s.dataUrl
  }else{
   const file=await transaction(await musicStore,'readonly',store=>store.get(s.id))
   if(token!==playToken)return
   if(!file)throw Error('文件已丢失')
   playingURL=URL.createObjectURL(file)
   musicPlayer.onerror=()=>playbackFailure('无法播放该文件，请尝试其他格式')
   musicPlayer.src=playingURL
  }
  await musicPlayer.play()
 }catch(err){
  if(token!==playToken||err.name==='AbortError'||s.onlineId&&err.name==='NotSupportedError')return
  playbackFailure(err.name==='NotAllowedError'?'轻点播放键继续听歌':'播放失败，请重新选择歌曲')
 }
}
function skip(dir,ended=false){
 if(!songs.length)return toast('请先添加歌曲')
 if(ended&&library.mode===1)return playMusic(currentMusicIndex)
 const jump=library.mode===2&&songs.length>1?1+Math.floor(Math.random()*(songs.length-1)):dir
 playMusic(currentMusicIndex<0?0:(currentMusicIndex+jump+songs.length)%songs.length)
}
function progress(){
 const t=musicPlayer.currentTime,d=musicPlayer.duration
 highlightLine(t)
 $('elapsed').textContent=durationText(t)
 $('lengthLabel').textContent=durationText(d||nowPlaying()?.duration)
 $('seek').disabled=!Number.isFinite(d)||d<=0
 $('seek').value=d?t/d*1000:0
 $('seek').style.setProperty('--at',($('seek').value/10)+'%')
}
function trackRows(list,editable=false){
 return list.map(s=>{
  const i=songs.indexOf(s)
  return `<div class="track ${i===currentMusicIndex?'currentTrack':''}"><button data-track="${i}"><i>${i===currentMusicIndex?'♫':i+1}</i><span>${esc(s.title)}<small>${esc(s.artist)}</small></span><small>${s.duration?durationText(s.duration):'播放'}</small></button>${editable?`<button aria-label="移除歌曲" data-forget="${i}">${pen('trash')}</button>`:''}</div>`
 }).join('')
}
function drawLists(){
 const d=library.listenRoom
 $('musicList').innerHTML=trackRows(songs,true)||'<button id="emptyLibrary">＋ 从本机导入歌曲</button>'
 const fav=ids=>trackRows(songs.filter(s=>ids.includes(s.id)))||'<p>还没有收藏</p>'
 $('favorites').innerHTML='<h3>我的收藏</h3>'+fav(d.mine)+'<h3>TA 的收藏</h3>'+fav(d.favs[$('lt-person').value]||[])
}
function renderMusicList(){
 MindListen.draw()
 drawLists()
}
function syncMusic(){
 const chip=$('musicChip'),d=library.listenRoom,s=nowPlaying()
 if(!d)return
 const id=d.active||d.pending?.id||$('lt-person')?.value||'main'
 const live=!musicPlayer.paused&&!buffering
 chip.hidden=view==='lock'||view==='radio'||!musicPlayer.src&&!d.active&&!d.pending
 chip.textContent=d.pending?'♫ ···':live?'♫':'Ⅱ'
 chip.title=s?.title||'一起听'
 $('miniPlayer').hidden=!floating||!s||view==='lock'||view==='radio'
 $('miniText').textContent=s?.title||''
 presence(active)
 const shortcut=$('radioShortcut')
 if(shortcut)shortcut.querySelector('span').textContent=s&&musicPlayer.src?s.title:'一起听'
 if(!$('lt-person'))return
 $('listeningPair').innerHTML=avatar('me')+'<i>♡</i>'+avatar(id)
 $('musicDeck').classList.toggle('spinning',live)
 $('songTitle').textContent=s?.title||'一起听点什么？'
 $('songArtist').textContent=playError||(buffering?'加载中…':s?.artist||'从本机导入，或去在线点歌')
 $('songArtist').classList.toggle('warning',!!playError)
 $('toggleSong').innerHTML=musicPlayer.paused?'<svg viewBox="0 0 24 24"><path d="M6 3v18l15-9z"/></svg>':'<svg viewBox="0 0 24 24"><path d="M5 4h5v16H5zm9 0h5v16h-5z"/></svg>'
 $('toggleSong').setAttribute('aria-label',musicPlayer.paused?'播放':'暂停')
 $('miniPlay').innerHTML=$('toggleSong').innerHTML
 $('floatSong').disabled=!s
 $('love').classList.toggle('loved',d.mine.includes(s?.id))
 $('love').disabled=!s
 $('loop').textContent=['顺序','单曲','随机'][library.mode||0]
 $('lt-song').disabled=!!d.pending
 $('shareTrack').disabled=!s
 progress()
 drawLists()
}
function openRadio(){
 const body=shell('一起听',musicBack,'<button id="importSong" aria-label="导入音乐">'+pen('plus')+'</button>',musicBack==='room'?'聊天':'桌面')
 body.append($('musicDeck'))
 if(!$('words').hidden)updateLyrics()
 $('dragDisc').querySelector('img').src=$('sleeve').src=get('snapshot','cats.png')
 on('importSong',()=>$('songFile').click())
 MindListen.draw()
}
function showPane(pane){
 for(const button of document.querySelectorAll('[data-pane]')){
  const selected=button.dataset.pane===pane
  button.setAttribute('aria-pressed',selected)
  $(button.dataset.pane).hidden=!selected
 }
 if(pane==='online')OnlineMusic.open()
 if(view==='radio'&&pane==='online')$('net-search').scrollIntoView({block:'center'})
}
async function removeTrack(index){
 const s=songs[index],d=library.listenRoom
 if(!s||!confirm('从曲库移除《'+s.title+'》？'))return
 if(d.pending?.track===s.id)MindListen.end()
 if(currentMusicIndex===index){resetAudio();currentMusicIndex=-1;library.lastSong='';updateLyrics()}
 else if(currentMusicIndex>index)currentMusicIndex--
 songs.splice(index,1)
 for(const ids of [d.mine,...Object.values(d.favs)]){
  const n=ids.indexOf(s.id)
  if(n>=0)ids.splice(n,1)
 }
 saveState()
 renderMusicList()
 if(s.hasWords)await transaction(await musicStore,'readwrite',st=>st.delete('lrc:'+s.id)).catch(()=>{})
 if(!s.onlineId)try{await transaction(await musicStore,'readwrite',st=>st.delete(s.id))}catch{toast('音频文件未能清理')}
}
$('songFile').onchange=async e=>{
 const files=[...e.target.files]
 e.target.value=''
 const added=[]
 const lyrics=files.filter(file=>/\.lrc$/i.test(file.name))
 const tracks=files.filter(file=>!lyrics.includes(file))
 if(!tracks.length)return toast('请同时选择音频文件，或从歌词页单独导入')
 for(const file of tracks){
  const id=crypto.randomUUID()
  try{
   await transaction(await musicStore,'readwrite',store=>store.put(file,id))
   const title=file.name.replace(/\.[^.]+$/,'')
   const s={id,title,artist:'本地音乐',addedAt:Date.now()}
   const match=lyrics.find(f=>f.name.slice(0,-4)===title)
   if(match)await storeWords(s,match)
   songs.push(s)
   if(!saveState()){songs.pop();await transaction(await musicStore,'readwrite',store=>store.delete(id));continue}
   added.push(s)
  }catch{toast('无法保存音频，请检查浏览器可用空间')}
 }
 if(!added.length)return
 renderMusicList()
 showPane('library')
 toast('已导入 '+added.length+' 首'+(added.length<tracks.length?'，部分导入失败':''))
 if(!musicPlayer.src&&view==='radio')playMusic(songs.indexOf(added[0]))
}
$('musicDeck').addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b)return
 if(b.dataset.pane)showPane(b.dataset.pane)
 if(b.dataset.track!==undefined)playMusic(+b.dataset.track)
 if(b.dataset.forget!==undefined)removeTrack(+b.dataset.forget)
 if(b.id==='emptyLibrary')$('songFile').click()
})
$('seek').oninput=()=>{musicPlayer.currentTime=musicPlayer.duration*$('seek').value/1000}
musicPlayer.ontimeupdate=progress
musicPlayer.onloadedmetadata=()=>{
 const song=nowPlaying()
 if(song&&Number.isFinite(musicPlayer.duration)){
  song.duration=Math.floor(musicPlayer.duration)
  saveState()
 }
 progress()
}
musicPlayer.onplaying=()=>{buffering=false;playError='';MindListen.playing();syncMusic()}
musicPlayer.onpause=syncMusic
musicPlayer.onended=()=>{if(!MindListen.ended())skip(1,true)}
on('toggleSong',()=>{
 if(!songs.length)return $('songFile').click()
 if(!musicPlayer.src||playError)return playMusic(currentMusicIndex<0?0:currentMusicIndex)
 if(musicPlayer.paused)musicPlayer.play().catch(()=>toast('请重新选择曲目'))
 else musicPlayer.pause()
})
on('next',()=>skip(1))
on('prev',()=>skip(-1))
on('loop',()=>{library.mode=((library.mode||0)+1)%3;saveState();syncMusic()})
on('love',()=>$('lt-fav').click())
on('musicChip',()=>{
 if(view==='lock')return
 if(nowPlaying()&&view!=='home'&&view!=='room'){
  floating=!floating
  syncMusic()
 }else MindListen.open()
})
function initRadio(){
 $('prev').innerHTML='<svg viewBox="0 0 24 24"><path d="M4 5h3v14H4zm16 0v14L8 12z"/></svg>'
 $('miniNext').innerHTML=$('next').innerHTML=$('prev').innerHTML
 on('floatSong',()=>{floating=true;show(musicBack)})
 on('miniPlay',()=>$('toggleSong').click())
 on('miniNext',()=>skip(1))
 on('miniClose',()=>{floating=false;syncMusic()})
 const handle=$('dragDisc'),mini=$('miniPlayer')
 let dragging=null,moved=false
 handle.onpointerdown=e=>{
  moved=false
  dragging={x:e.clientX,y:e.clientY,left:mini.offsetLeft,top:mini.offsetTop}
  handle.setPointerCapture(e.pointerId)
 }
 function position(x,y){
  mini.style.left=Math.max(6,Math.min(innerWidth-mini.offsetWidth-6,x))+'px'
  mini.style.top=Math.max(52,Math.min(innerHeight-mini.offsetHeight-30,y))+'px'
 }
 handle.onpointermove=e=>{
  if(!dragging)return
  const dx=e.clientX-dragging.x,dy=e.clientY-dragging.y
  if(Math.abs(dx)+Math.abs(dy)>5)moved=true
  if(moved)position(dragging.left+dx,dragging.top+dy)
 }
 handle.onlostpointercapture=()=>dragging=null
 handle.onclick=()=>{if(!moved)MindListen.open()}
 window.addEventListener('resize',()=>{if(!mini.hidden)position(mini.offsetLeft,mini.offsetTop)})
 $('love').innerHTML=pen('heart')
 $('listen-room').insertAdjacentHTML('afterend','<button id="shareTrack">分享歌名</button><div id="listenTime"></div>')
 MindListen.init()
 const actions=$('listen-room').querySelector('.lt-actions')
 actions.append($('shareTrack'))
 $('lt-status').after($('listenTime'))
 $('lt-fav').hidden=true
 on('shareTrack',()=>{
  const id=$('lt-person').value,s=nowPlaying()
  if(!s||!id)return
  musicMessage(id,{me:true,songId:s.id,songTitle:s.title,artist:s.artist,time:Date.now(),text:'♫ 一起听《'+s.title+'》'})
  scheduleResponse(id)
  toast('已分享给'+$('lt-person').selectedOptions[0].textContent)
 })
 showPane('library')
 if(nowPlaying())$('lt-song').value=nowPlaying().id
}
let dirtyTime=false
function flushListenTime(){if(dirtyTime){saveState();dirtyTime=false}}
window.addEventListener('pagehide',flushListenTime)
document.addEventListener('visibilitychange',()=>{if(document.hidden)flushListenTime()})
setInterval(()=>{
 const d=library.listenRoom
 if(!d)return
 const id=d.active
 if(id&&!musicPlayer.paused&&!buffering&&musicPlayer.readyState>=3){
  d.seconds??={}
  d.seconds[id]=(d.seconds[id]||0)+1
  dirtyTime=true
  if(d.seconds[id]%15===0)flushListenTime()
 }
 const seconds=d.seconds?.[id||$('lt-person').value]||0
 $('listenTime').textContent=seconds?'累计一起听 '+Math.floor(seconds/60)+' 分 '+seconds%60+' 秒':''
},1000)
function sharedTrackCard(m,id){
 return `<div class="pair reverse">${avatar('me')}<button class="songShare" data-shared="${m.songId}"><span>${pen('music')}</span><div>${esc(m.songTitle)}<small>${esc(m.artist)} · 一起听</small></div>▷</button></div>`
}
function listenShared(songId,id){
 const index=songs.findIndex(s=>s.id===songId)
 if(index<0)return toast('歌曲已移出本机曲库')
 MindListen.open(id)
 if(index!==currentMusicIndex||musicPlayer.paused)playMusic(index)
}
let wordsRequest=0,lineIndex=-1,lyricLines=[]
function parseWords(text){
 const lines=[]
 const offset=Number(text.match(/\[offset:([+-]?\d+)\]/i)?.[1]||0)/1000
 for(const row of text.split(/\r?\n/)){
  const words=row.replace(/\[[^\]]*\]/g,'').trim()
  if(!words)continue
  for(const [,min,sec] of row.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)){
   lines.push({at:Math.max(0,Number(min)*60+Number(sec)-offset),words})
  }
 }
 return lines.sort((a,b)=>a.at-b.at)
}
async function storeWords(s,file){
 if(file.size>500000)return false
 const text=await file.text()
 if(!parseWords(text).length)return false
 await transaction(await musicStore,'readwrite',st=>st.put(text,'lrc:'+s.id))
 s.hasWords=true
 return true
}
function highlightLine(t){
 if(view!=='radio'||$('words').hidden||!lyricLines.length)return
 const i=lyricLines.findLastIndex(line=>line.at<=t)
 if(i===lineIndex)return
 const panel=$('words')
 panel.children[lineIndex]?.classList.remove('singing')
 lineIndex=i
 if(i<0)return
 const current=panel.children[i]
 current.classList.add('singing')
 panel.scrollTo({top:current.offsetTop-(panel.clientHeight-current.offsetHeight)/2,behavior:'smooth'})
}
async function updateLyrics(){
 const s=nowPlaying(),panel=$('words'),token=++wordsRequest
 lyricLines=[]
 lineIndex=-1
 if(panel.hidden)return
 if(!s){panel.textContent='先选择一首歌曲';return}
 panel.textContent='正在读歌词…'
 let text=''
 try{
  if(s.hasWords)text=await transaction(await musicStore,'readonly',st=>st.get('lrc:'+s.id))
  else if(s.lrc){
   const r=await fetch(s.lrc,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(8000)})
   if(r.ok)text=await r.text()
  }
 }catch{}
 if(token!==wordsRequest||s!==nowPlaying())return
 lyricLines=parseWords(text||'')
 panel.replaceChildren()
 if(!lyricLines.length)panel.textContent='暂时没有同步歌词'
 for(const line of lyricLines){
  const b=document.createElement('button')
  b.textContent=line.words
  b.onclick=()=>{
   if(!musicPlayer.src)playMusic(currentMusicIndex)
   musicPlayer.currentTime=line.at
  }
  panel.append(b)
 }
 const upload=document.createElement('button')
 upload.textContent='＋ 导入 LRC 歌词'
 upload.onclick=()=>$('lyricFile').click()
 panel.append(upload)
 panel.scrollTop=0
 highlightLine(musicPlayer.currentTime)
}
$('lyricFile').onchange=async e=>{
 const file=e.target.files[0],s=nowPlaying()
 e.target.value=''
 if(!s||!file)return
 try{
  if(!await storeWords(s,file))return toast('请使用带时间标签的 LRC 文件')
  saveState()
  updateLyrics()
 }catch{toast('歌词导入失败')}
}
function flipWords(){
 const hidden=!$('words').hidden
 $('words').hidden=hidden
 $('vinyl').hidden=!hidden
 $('showWords').textContent=hidden?'歌词':'唱片'
 updateLyrics()
}
on('showWords',flipWords)
on('vinyl',flipWords)
