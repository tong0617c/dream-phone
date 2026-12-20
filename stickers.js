const phrases=['贴贴','想你了','抱一下','晚安啦','在听呢','委屈','收到！','爱你']
const stickerMap=new Map()
function kitty(i){
 const ink='#354762',sleep=i===3,sad=i===5
 const eyes=[44,76].map(x=>sleep||i===7?`<path d="M${x-6} 55q6 ${sleep?6:-8} 12 0"/>`:`<ellipse cx="${x}" cy="54" rx="2" ry="3" fill="${ink}"/>`).join('')
 const symbols=['♡','…','♡','Zz','♪','☂','!','♥']
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 120 120">
 <g stroke="${ink}" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" fill="${['#fffdfa','#e3efff','#ffe2db','#f2eafa'][i%4]}" transform="rotate(${i%2?5:-5} 60 55)">
 <path d="M19 45Q14 5 28 17L46 30Q58 26 73 29L95 15Q104 10 101 45C120 93 3 100 19 45Z" stroke="white" stroke-width="9"/>
 <path d="M19 45Q14 5 28 17L46 30Q58 26 73 29L95 15Q104 10 101 45C120 93 3 100 19 45Z"/>
 <path d="M9 55l12 2M9 65l12-3m79-5 11-3m-11 9 11 3M54 60q3 5 6 0 3 5 6 0"/>
 ${eyes}
 <path d="M31 61h7m44 0h7" stroke="#f0a6a6" stroke-width="5"/>
 ${sad?'<path stroke="#79b1e3" d="M44 61v11m32-11v11"/>':''}
 <ellipse cx="35" cy="80" rx="10" ry="7"/><ellipse cx="85" cy="80" rx="10" ry="7"/>
 </g><g text-anchor="middle" font-family="sans-serif" font-weight="bold" paint-order="stroke" stroke="white" stroke-width="5">
 <text x="60" y="22" font-size="21" fill="#df7b90">${symbols[i]}</text>
 <text x="60" y="108" font-size="18" fill="${ink}">${phrases[i]}</text></g></svg>`
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
}
phrases.forEach((name,i)=>stickerMap.set('cat'+i,{name,url:kitty(i)}))
const packDB=new Promise((resolve,reject)=>{
 const req=indexedDB.open('dream-phone-stickers',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('pictures')
 req.onerror=()=>reject(req.error)
 req.onsuccess=()=>resolve(req.result)
})
function transaction(db,mode,action){
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(db.objectStoreNames[0],mode)
  const req=action(tx.objectStore(db.objectStoreNames[0]))
  tx.oncomplete=()=>resolve(req.result)
  tx.onabort=()=>reject(tx.error)
 })
}
const loaded=packDB.then(async db=>{
 const files=await transaction(db,'readonly',s=>s.getAll())
 for(const f of files)stickerMap.set(f.id,{url:URL.createObjectURL(f.file),name:f.name})
 for(const img of document.querySelectorAll('[data-picture]'))if(stickerMap.has(img.dataset.picture))img.src=stickerMap.get(img.dataset.picture).url
}).catch(()=>toast('此浏览器无法读取自定义表情'))
function available(){
 const hidden=new Set(get('hiddenStickers',[]))
 return [...stickerMap.keys()].filter(id=>!hidden.has(id))
}
function picture(id){
 const item=stickerMap.get(id)
 return `<img class="stickerPic" data-picture="${id}" ${item?'src="'+item.url+'"':''} alt="${item?esc(item.name).replaceAll('"','&quot;'):'[表情]'}">`
}
function response(last,id=active,input='',scene='free'){
 const pool=available()
 const cards=deck().some(c=>!c.startsWith('#'))
 if(!pool.length||(cards&&Math.random()<.85))return {text:draw(id,input,scene)}
 const choices=pool.length>1?pool.filter(id=>id!==last):pool
 return {text:'[表情]',sticker:choices[Math.floor(Math.random()*choices.length)]}
}
async function importPack(files){
 if(!files.length)return
 let n=0
 for(const file of files){
  if(!/^image\/(gif|png|jpeg|webp)$/.test(file.type))continue
  try{
   const id=crypto.randomUUID()
   const test=new Image()
   const url=URL.createObjectURL(file)
   try{
    test.src=url
    await test.decode()
    const name=file.name.slice(0,48)
    await transaction(await packDB,'readwrite',s=>s.put({id,file,name},id))
    stickerMap.set(id,{name,url})
    n++
   }catch(error){URL.revokeObjectURL(url);throw error}
  }catch{}
 }
 toast('已导入 '+n+' 张'+(n<files.length?'，其余图片无效或空间不足':''))
}
function picker(host,pick,emoji,manage=false){
 const drawPanel=()=>{
  const ids=manage?[...stickerMap.keys()]:available()
  const hidden=get('hiddenStickers',[])
  host.innerHTML=`<div class="pack"><div class="packHead"><b>表情包库</b><label>＋ 导入<input type="file" multiple accept="image/png,image/jpeg,image/webp,image/gif"></label><button data-manage>${manage?'完成':'管理'}</button><button aria-label="收起" data-hide>×</button></div>
  ${manage?'<p>点按移出或恢复。已移出的表情仍保留在历史记录里。</p>':''}
  <div class="packGrid">${ids.map(id=>`<button class="${hidden.includes(id)?'muted':''}" data-pick="${id}">${picture(id)}${manage?'<small>'+(hidden.includes(id)?'恢复':'移出')+'</small>':''}</button>`).join('')||'<p>还没有表情，点上方导入或管理。</p>'}</div>
  ${emoji&&!manage?'<div class="faces">'+Array.from('🥰🌸🤍😭🥺✨☺💌').map(x=>'<button data-face>'+x+'</button>').join('')+'</div>':''}</div>`
  host.querySelector('input').onchange=async e=>{
   e.target.disabled=true
   await importPack([...e.target.files])
   if(host.isConnected&&host.contains(e.target))drawPanel()
  }
  host.querySelector('.pack').onclick=e=>{
   const b=e.target.closest('button')
   if(!b)return
   const id=b.dataset.pick
   if(b.hasAttribute('data-hide'))return host.replaceChildren()
   if(b.hasAttribute('data-manage')){if(!pick)return host.replaceChildren();manage=!manage;return drawPanel()}
   if(b.hasAttribute('data-face'))return emoji(b.textContent)
   if(!id)return
   if(!manage)return pick(id)
   const top=host.querySelector('.packGrid').scrollTop
   if(save('hiddenStickers',hidden.includes(id)?hidden.filter(k=>k!==id):[...hidden,id])){
    drawPanel()
    host.querySelector('.packGrid').scrollTop=top
   }
  }
 }
 drawPanel()
 const panel=host.firstChild
 loaded.then(()=>{if(host.firstChild===panel)drawPanel()})
}
function feed(){
 const body=wx('朋友圈')
 let posts=get('posts',[])
 body.innerHTML=`<div class="cover">${avatar("me")}<b>${esc(myName())}</b></div><textarea id="post" placeholder="这一刻的想法…"></textarea><button class="primary" id="send">发表</button><div id="timeline"></div>`
 const timeline=$('timeline')
 function render(){
  timeline.innerHTML=posts.map((p,i)=>`<article data-post="${i}"><div class="author">${avatar(p.author||'me')}<b>${esc(lifeName(p.author))}</b><button data-del aria-label="删除动态">${pen('trash')}</button></div>
  <p>${esc(p.text)}</p>${p.photo!=null?lifePhoto(p.photo):''}<div class="reactions"><small>${stamp(p.time)}</small><button data-like>${p.like?'♥':'♡'}</button><button data-reply>评论</button></div>
  ${(p.comments||[]).map((c,j)=>`<div class="reply"><div><b>${esc(lifeName(c.author))}　</b>${esc(c.text)}${c.sticker?picture(c.sticker):''}</div><button data-drop="${j}" aria-label="删除评论">×</button></div>`).join('')}
  <div class="composer"></div></article>`).join('')
 }
 function commit(next){
  if(!save('posts',next))return false
  posts=next
  render()
  return true
 }
 timeline.updatePosts=commit
 render()
 on('send',()=>{
  const text=$('post').value.trim()
  if(!text)return
  const author=chooseOne(contacts().filter(c=>journal(c.id)&&journal(c.id).social!==false))?.id
  const time=Date.now()
  if(!commit([{text,time,comments:[]},...posts]))return
  $('post').value=''
  if(author)setTimeout(function reply(){
   if(view==='feed'&&page.querySelector('.composer input'))return setTimeout(reply,3000)
   const next=get('posts',[]),target=next.find(p=>p.time===time&&!p.author)
   if(!target||!journal(author)||journal(author).social===false)return
   target.comments.push({author,...response('',author,target.text,'comment'),time:Date.now()})
   if(view==='feed')$('timeline').updatePosts(next)
   else save('posts',next)
  },4500)
 })
 timeline.onclick=e=>{
  const b=e.target.closest('button'),post=b?.closest('article')
  if(!post)return
  const i=+post.dataset.post,next=structuredClone(posts),p=next[i]
  if(b.hasAttribute('data-del')){
   if(confirm('删除这条动态及其所有评论？')){next.splice(i,1);commit(next)}
  }else if(b.hasAttribute('data-drop')){
   if(confirm('删除这条评论？')){p.comments.splice(+b.dataset.drop,1);commit(next)}
  }else if(b.hasAttribute('data-like')){
   p.like=!p.like
   if(save('posts',next)){posts=next;b.textContent=p.like?'♥':'♡'}
  }else if(b.hasAttribute('data-reply')){
   const box=post.querySelector('.composer')
   if(box.childElementCount)return box.replaceChildren()
   box.innerHTML=`<div class="attachment"></div><div class="composeLine"><input placeholder="写评论…" maxlength="1000"><button aria-label="表情包">${pen('smile')}</button><button>发送</button></div><div class="choices"></div>`
   const [smile,submit]=box.querySelectorAll('button'),input=box.querySelector('input'),choices=box.lastElementChild
   let sticker=''
   smile.onclick=()=>{
    if(choices.childElementCount)return choices.replaceChildren()
    picker(choices,id=>{
     sticker=id
     box.firstElementChild.innerHTML=picture(id)+'<button aria-label="移除表情">×</button>'
     box.firstElementChild.querySelector('button').onclick=()=>{sticker='';box.firstElementChild.replaceChildren()}
     choices.replaceChildren()
    },face=>{input.value+=face;choices.replaceChildren()})
    choices.scrollIntoView({block:'nearest'})
   }
   submit.onclick=()=>{
    const text=input.value.trim()
    if(!text&&!sticker)return
    const updated=structuredClone(posts)
    ;(updated[i].comments??=[]).push({text,sticker,time:Date.now()})
    commit(updated)
   }
   input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)submit.click()}
   input.focus()
  }
 }
}
