// Fictional local journals. Entries and posts keep stable story IDs.
const vignettes=[
 [0,'两瓶汽水','弹珠汽水 怎么把弹珠拿出来','下次带个小袋子。想把两颗玻璃珠都留着，一人一颗。','明明一个人来的，顺手拿了两瓶。','你喝汽水的时候，也会想把里面那颗弹珠拿出来吗？'],
 [1,'去海边的慢车','海边站 末班车 时刻表','18:06 那班靠左坐，过隧道就能看到海。回程别赶末班。','今天这趟车开得好慢。还好。','找到一条能一路看海的线路，要不要挑个周末去坐？'],
 [2,'绕远一点','小雏菊 花期有多长','街角花店周一休息。老板说可以先寄放，等见面再去取。','回家的路绕远了，车筐里多了一点春天。','如果我骑车去接你，车筐里放花还是放你爱吃的？'],
 [3,'第七首','老式 CD 机 单曲循环','从 02:14 听。第二遍副歌前，有一声很轻的笑。','把第七首听了七遍。','刚听到一段特别像你的旋律。把左耳耳机分给你好不好？'],
 [1,'留一张票','车票 褪色 怎么保存','买个透明票夹。左边放车票，右边空着，等一张合照。','相册里舍不得删的一张。','你会留着一起出去玩的车票吗？我好像已经攒了一小盒了。'],
 [0,'海风有点咸','拍海面反光 怎么对焦','照片洗两张，小的塞进手机壳。背面记得写日期。','翻到一张一看就觉得口渴的照片。','刚翻到海边的照片，突然好想跟你吹一会儿风。'],
 [3,'一张私藏歌单','空白光盘 可以录多少分钟','歌单还差一首。开头要热闹一点，最后一首想听你选的。','整理耳机线花了半首歌。','给我一首歌吧，想放到我们歌单的最后。'],
 [2,'留住今天','雏菊 压花 书签','挑最平整的一朵，夹在第 52 页。两周后记得打开。','借了一点阳光，藏在书里。','你最近在读什么？想给你做一枚书签。']
]
const lifeKey=id=>'life-'+id
const journal=id=>get(lifeKey(id),null)
const lifeName=id=>id?contacts().find(c=>c.id===id)?.name||'TA':myName()
const lifePhoto=i=>`<span class="lifePhoto" role="img" aria-label="${['海边汽水','落日列车','车筐里的花','随身听'][i]}" style="background-position:${i%2*100}% ${i>1?100:0}%"></span>`
function newDay(id){
 const now=Date.now(),j=journal(id)||{entries:[],hours:2,quiet:true,last:now,unread:false}
 if(j.entries[0]?.day===dateKey())return j
 const recent=j.entries.slice(0,2).map(e=>vignettes[e.story][0])
 const story=chooseOne(vignettes.map((_,i)=>i).filter(i=>!recent.includes(vignettes[i][0])&&!j.entries.slice(0,4).some(e=>e.story===i)))
 const [photo,,,,text]=vignettes[story]
 j.entries=[{day:dateKey(),story,time:now},...j.entries].slice(0,60)
 if(save(lifeKey(id),j)&&j.social!==false)save('posts',[{author:id,photo,text,time:now,comments:[]},...get('posts',[])])
 return j
}
function lifeDot(id){return journal(id)?.unread?'<i class="lifeDot" aria-label="新消息"></i>':''}
function lifeBadges(){
 const dock=page.querySelector('.dock [data-go="chat"]')
 if(!dock)return
 dock.querySelector('.lifeDot')?.remove()
 if(contacts().some(c=>journal(c.id)?.unread))dock.insertAdjacentHTML('beforeend','<i class="lifeDot" aria-label="新消息"></i>')
}
function markLifeRead(id){
 const j=journal(id)
 if(j?.unread)save(lifeKey(id),{...j,unread:false})
}
function reachOut(id,j){
 const entry=j.entries[0],first=!entry.sent
 const message=first?{text:vignettes[entry.story][5]}:response('',id,'','active')
 const time=Date.now()
 if(!save(thread(id),[...get(thread(id),[]),{...message,time}]))return
 entry.sent=true
 j.last=time
 j.unread=!(view==='room'&&active===id)
 save(lifeKey(id),j)
 refreshConversation(id)
 lifeBadges()
 toast(lifeName(id)+' 发来了一条微信')
}
function lifeTick(){
 if(document.hidden||['lock','feed'].includes(view))return
 const now=Date.now(),h=new Date().getHours()
 let sent=now-get('lifeLast',0)<600000
 for(const {id} of contacts()){
  if(!journal(id))continue
  const j=newDay(id)
  if(sent||!j.hours||j.unread||pending.get(id)||(j.quiet&&(h>=23||h<8))||now-j.last<j.hours*3600000)continue
  if(now-(get(thread(id),[]).at(-1)?.time||0)<600000)continue
  reachOut(id,j)
  save('lifeLast',now)
  sent=true
 }
}
setInterval(lifeTick,30000)
document.addEventListener('visibilitychange',lifeTick)
const lifeApps=[
 ['lifeNotes','notes','备忘录'],['lifeSearch','journalSearch','搜索记录'],['lifeAlbum','album','相册'],
 ['lifePosts','wall','朋友圈'],['lifeMusic','journalMusic','音乐喜好'],['lifePrefs','settings','主动消息']
]
function otherPhone(){
 if(!person())active='main'
 const j=newDay(active),e=j.entries[0],[photo,title,,note]=vignettes[e.story]
 const body=shell('TA 的手机','home',`<button data-go="lifePrefs" aria-label="日常设置">${pen('heart')}</button>`)
 body.innerHTML=`<div class="lifeOwner">${avatar(active)}<select id="owner" aria-label="切换联系人">${options(contacts().map(c=>[c.id,c.name]),active)}</select><small>模拟日常</small></div>
 <button class="lifePrint" data-go="lifeAlbum">${lifePhoto(photo)}<em>${e.day.replaceAll('-',' . ')}　♡</em></button>
 <button class="lifePaper" data-go="lifeNotes"><small>TODAY　/　${title}</small>${note}</button>
 <div class="lifeGrid">${lifeApps.map(([key,icon,label])=>`<button data-go="${key}">${painted(icon)}${label}</button>`).join('')}</div>
 <button class="lifeChat" data-go="room">${pen('heart')} 去微信找 TA</button>`
 $('owner').onchange=()=>{active=$('owner').value;otherPhone()}
}
function lifePage(){
 const id=active,j=journal(id),name=lifeApps.find(a=>a[0]===view)[2]
 const body=shell(name,'otherPhone','','TA 的手机')
 body.classList.add('lifePage')
 const entries=j.entries.map(e=>({...e,v:vignettes[e.story]}))
 const heading=`<div class="lifeOwner">${avatar(id)}${esc(lifeName(id))}<small>模拟日常</small></div>`
 if(view==='lifePrefs'){
  body.innerHTML=heading+`<div class="lifePanel"><label>主动微信<select id="pace">${options([[0,'关闭'],[1,'每小时'],[2,'每 2 小时'],[4,'每 4 小时'],[12,'每 12 小时']],j.hours)}</select></label>
  <label>夜间免打扰　23:00 – 08:00<input id="quiet" type="checkbox" ${j.quiet?'checked':''}></label><label>发朋友圈和评论<input id="social" type="checkbox" ${j.social!==false?'checked':''}></label></div>
  <p>每天首次打开或回到小手机时更新日常。关闭朋友圈互动后保留旧动态。只有访问过 TA 手机的联系人会参与。</p>
  <p>主动微信仅在网页可见、已解锁时触发。正在聊天或上一条还没读时会等一等。当天第一条跟日常有关，之后从字卡和表情包里抽取。</p>
  <button class="lifeChat" id="tryLife">现在收一条微信</button>`
  $('pace').onchange=()=>save(lifeKey(id),{...journal(id),hours:+$('pace').value,last:Date.now()})
  $('social').onchange=()=>save(lifeKey(id),{...journal(id),social:$('social').checked})
  $('quiet').onchange=()=>save(lifeKey(id),{...journal(id),quiet:$('quiet').checked})
  on('tryLife',()=>{reachOut(id,journal(id));show('room')})
 }else if(view==='lifeMusic'){
  const d=library.listenRoom,favs=songs.filter(s=>d?.favs?.[id]?.includes(s.id)),past=d?.history?.filter(h=>h.id===id)||[]
  body.innerHTML=heading+'<h3>TA 收藏的歌</h3>'+ (favs.map((s,i)=>`<button class="lifePanel" data-track="${i}">♫　${esc(s.title||s.name||'未命名')}　▷</button>`).join('')||'<p>一起听时，TA 收藏的歌会留在这里。</p>')+'<button class="lifeChat" id="duet">打开一起听</button><h3>一起听过</h3>'+ (past.map(h=>`<div class="lifePanel"><small>${stamp(h.time)}</small>${esc(h.title)}</div>`).join('')||'<p>还没有一起听过歌</p>')
  on('duet',()=>MindListen.open(id))
  body.querySelectorAll('[data-track]').forEach(b=>b.onclick=()=>listenShared(favs[b.dataset.track].id,id))
 }else if(view==='lifePosts'){
  body.innerHTML=heading+'<button class="lifeChat" data-go="feed">去朋友圈评论</button>'+ (get('posts',[]).filter(p=>p.author===id).map(p=>`<div class="lifePanel"><small>${stamp(p.time)} ${p.like?'♥':''}</small>${esc(p.text)}${lifePhoto(p.photo)}${p.comments.map(c=>`<p>${esc(lifeName(c.author))}：${esc(c.text)}${c.sticker?picture(c.sticker):''}</p>`).join('')}</div>`).join('')||'<p>还没有动态</p>')
 }else if(view==='lifeAlbum'){
  body.innerHTML=heading+'<div id="largePrint"></div><div class="filmRoll">'+entries.map((e,i)=>`<button aria-label="${e.day}" data-film="${i}">${lifePhoto(e.v[0])}</button>`).join('')+'</div>'
  function focusFilm(i){const e=entries[i];$('largePrint').innerHTML=lifePhoto(e.v[0])+`<em>${e.day}　/　${e.v[1]}</em>`}
  focusFilm(0)
  body.querySelectorAll('[data-film]').forEach(b=>b.onclick=()=>focusFilm(b.dataset.film))
 }else body.innerHTML=heading+entries.map(({day,v})=>`<div class="lifePanel"><small>${day}</small>${view==='lifeNotes'?`<b>${v[1]}</b>${v[3]}`:pen('search')+'　'+v[2]}</div>`).join('')
}
features.otherPhone=otherPhone
for(const [key] of lifeApps)features[key]=lifePage
