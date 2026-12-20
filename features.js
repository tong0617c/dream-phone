function shell(title,back='home',right='',label='桌面'){
  page.innerHTML=`<section><nav><button aria-label="返回${label}" data-go="${back}">${pen("back")}</button><b>${esc(title)}</b>${right}</nav><div id="body" class="content"></div></section>`
  return $('body')
}
const on=(id,fn)=>$(id).onclick=fn
const dateKey=(d=new Date())=>[d.getFullYear(),... [d.getMonth()+1,d.getDate()].map(x=>String(x).padStart(2,'0'))].join('-')
const stamp=t=>t?new Date(t).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}):''
const options=(values,current)=>values.map(([id,label])=>`<option value="${id}" ${id==current?'selected':''}>${esc(label)}</option>`).join('')
const apps=['album','chat','mail','money','health','cards','notes','wall','theme','list','settings','lock']
function tile(k,v){
  if(!v.photo&&!v.glyph&&!v.color)return painted(k)
  if(v.photo)return `<span class="icon"><img src="${v.photo}" alt=""></span>`
  if(v.drawn)return painted(v.glyph||k,v.color)
  return `<span class="icon" style="background:${v.color||icons[k][1]}">${svg(v.glyph||k)}</span>`
}
async function thumbnail(file,size=160){
  const img=await createImageBitmap(file)
  const c=document.createElement('canvas')
  c.width=c.height=size
  const a=Math.min(img.width,img.height)
  c.getContext('2d').drawImage(img,(img.width-a)/2,(img.height-a)/2,a,a,0,0,size,size)
  img.close()
  return c.toDataURL('image/jpeg',.85)
}
function theme(k='chat'){
  const body=shell('应用外观')
  const v=get('icon-'+k,{})
  const items=apps.map(id=>[id,icons[id][0]])
  body.innerHTML=`<div id="sample"></div><label>选择应用<select id="target">${options(items,k)}</select></label>
  <label class="tint">自选底色<input id="color" type="color" value="${v.color||icons[k][1]}"></label>
  <div id="palette">${["#81a4c9","#9dc6cb","#b1afcf","#df9ca9","#e2b98a","#98b3a1","#53667c"].map(c=>`<button aria-label="选用底色${c}" style="background:${c}" data-color="${c}"></button>`).join("")}</div><div id="glyph">${items.map(([id,name])=>`<button aria-label="图案·${name}" data-symbol="${id}">${painted(id)}</button>`).join('')}</div>
  <label class="upload">${pen("photo")} 从相册选择图标<input id="file" type="file" accept="image/*"></label>
  <button class="primary" id="save">保存到桌面</button><button class="link" id="reset">恢复此应用默认外观</button>`
  $('sample').style.backgroundImage=wallpapers[get('wall',0)]||wallpapers[0]
  const preview=()=>{
    $('sample').innerHTML=tile(k,v)
    for(const b of $('glyph').children)b.setAttribute('aria-pressed',!v.photo&&(v.glyph||k)===b.dataset.symbol)
    for(const b of $('palette').children)b.setAttribute('aria-pressed',!v.photo&&v.color===b.dataset.color)
  }
  preview()
  $('target').onchange=e=>theme(e.target.value)
  $('color').oninput=()=>{v.drawn=true;v.color=$('color').value;v.photo='';preview()}
  $('palette').onclick=e=>{if(e.target.dataset.color){$('color').value=e.target.dataset.color;$('color').oninput()}}
  $('glyph').onclick=e=>{const b=e.target.closest('button');if(b){v.drawn=true;v.glyph=b.dataset.symbol;v.photo='';preview()}}
  $('file').onchange=async e=>{
    if(!e.target.files.length)return
    const btn=$('save')
    btn.disabled=true
    try{v.photo=await thumbnail(e.target.files[0]);if(btn.isConnected)preview()}
    catch{toast('无法读取图片')}
    finally{btn.disabled=false}
  }
  on('save',()=>{if(save('icon-'+k,v))show('home')})
  on('reset',()=>{if(save('icon-'+k,{}))theme(k)})
}
function cards(){
  const body=shell('字卡库')
  const [min,max]=get('range',[1,1])
  const nums=Array.from({length:7},(_,i)=>[i+1,String(i+1)])
  body.innerHTML=`<div class="spread">${[1,2,3].map(i=>'<button class="paper" aria-label="抽第'+i+'张"><span>✧</span>♡<span>✧</span></button>').join('')}</div>
  <p id="result">选一张，看看 TA 想说什么</p>
  <div id="presetPanel"></div><div class="cardhead"><b>我的字卡</b><small>${deck().filter(x=>!x.startsWith('#')).length} 张启用中</small></div>
  <p>每行一张，行首加 # 暂停使用。</p><textarea id="edit"></textarea>
  <div class="line">随机拼接<select id="min">${options(nums,min)}</select>至<select id="max">${options(nums,max)}</select>张</div>
  <button class="primary" id="save">保存</button>`
  presetPanel($('presetPanel'))
  $('edit').value=deck().join('\n')
  body.querySelectorAll('.paper').forEach(btn=>btn.onclick=()=>{
    if(btn.classList.contains('flipped')){
      btn.classList.remove('flipped')
      btn.innerHTML='<span>✧</span>♡<span>✧</span>'
      $('result').textContent='选一张，看看 TA 想说什么'
      return
    }
    const text=draw()
    btn.classList.add('flipped')
    btn.textContent=Array.from(text).length>18?Array.from(text).slice(0,17).join('')+'…':text
    $('result').textContent=text
    btn.animate([{scale:'0 1'},{scale:'1 1'}],{duration:230})
  })
  on('save',()=>{
    const rows=$('edit').value.split('\n').map(x=>x.trim()).filter(Boolean)
    if(!rows.some(x=>!x.startsWith('#')))return toast('至少启用一张字卡')
    const a=+$('min').value,b=+$('max').value
    if(a>b)return toast('最少张数不能大于最多张数')
    if(save('cards',rows)&&save('range',[a,b]))show('home')
  })
}
const contacts=()=>[{id:'main',name:get('name','心上人')},...get('friends',[])]
let active='main'
const person=()=>contacts().find(x=>x.id===active)
const thread=(id=active)=>id==='main'?'messages':'thread-'+id
const myName=()=>get('myName','我')
function avatar(id){
  const auto=autoAvatar(id)
  if(auto)return auto
  const photo=get('avatar-'+id,'')
  if(!photo&&['me','main'].includes(id))return `<span class="avatar cat ${id}"></span>`
  const name=id==='me'?myName():contacts().find(x=>x.id===id).name
  return `<span class="avatar ${id==='me'?'self':''}">${photo?`<img src="${photo}" alt="">`:esc(Array.from(name)[0])}</span>`
}
function wx(title){
  const body=shell(title,'home','<button data-go="add" aria-label="添加联系人">'+pen("plus")+'</button>')
  body.insertAdjacentHTML('afterend',`<footer>${[['chat','微信'],['list','通讯录'],['feed','朋友圈'],['me','我']].map(([k,t],i)=>`<button class="${view===k?'active':''}" data-go="${k}">${svg(['chat','list','wall','health'][i])}${t}</button>`).join('')}</footer>`)
  return body
}
function chats(){
  const list=view==='list'
  const body=wx(list?'通讯录':'微信')
  body.innerHTML=`<label class="searchbox">${pen('search')}<input type="search" id="search" placeholder="搜索联系人或聊天记录"></label><div id="threads"></div>`
  function update(){
    const q=$('search').value.trim()
    const items=contacts().map(c=>{
      const messages=get(thread(c.id),[])
      const last=messages.at(-1)
      const hit=messages.findLast(m=>m.text.includes(q))
      return {...c,time:last?.time||0,preview:hit?.text||last?.text||'轻触开始聊天',hit}
    }).filter(c=>c.name.includes(q)||(!list&&c.hit))
    if(!list)items.sort((a,b)=>b.time-a.time)
    $('threads').innerHTML=items.map(c=>`<button class="row" data-id="${c.id}">${avatar(c.id)}${lifeDot(c.id)}<div>${esc(c.name)}${list?'':'<small>'+esc(c.preview)+'</small>'}</div><small>${list?'›':stamp(c.time)}</small></button>`).join('')||'<p>没有找到联系人</p>'
  }
  update()
  $('search').oninput=update
  $('threads').onclick=e=>{
    const btn=e.target.closest('[data-id]')
    if(btn){active=btn.dataset.id;show('room')}
  }
}
function profile(){
  const me=view==='me',add=view==='add'
  const id=me?'me':add?String(Date.now()):active
  const body=me?wx('我'):shell(add?'添加联系人':'聊天设置',add?'list':'room','','返回')
  body.innerHTML=`<label class="photoPick"><span id="portrait">${add?painted("list"):avatar(id)}</span><span>${pen("photo")} 更换头像</span><input type="file" id="face" accept="image/*"></label><label>昵称<input id="nickname" maxlength="24" placeholder="输入昵称"></label>
  ${!me?`<label class="tint">我的气泡颜色<input type="color" id="bubble" value="${get('bubble-'+id,'#c9e1f5')}"></label>`:''}
  <button class="primary" id="save">保存</button>
  <button class="row" data-go="cards">字卡与随机拼接</button>`
  if(!me&&!add)body.insertAdjacentHTML('beforeend','<button class="row" data-go="lifePrefs">自主行为与概率</button>')
  const saveChat=me?null:configureChat(id)
  $('face').onchange=async e=>{
    const file=e.target.files[0],portrait=$('portrait')
    if(!file)return
    try{portrait.innerHTML='<img class="avatar" src="'+await thumbnail(file)+'" alt="新头像">'}catch{toast('无法读取头像')}
  }
  $('nickname').value=me?myName():add?'':person().name
  if(me){
    body.insertAdjacentHTML('beforeend','<button class="row" id="stickerLibrary">'+pen('smile')+'表情包库</button><div id="managePack"></div>')
    on('stickerLibrary',()=>{picker($('managePack'),null,null,true);$('managePack').scrollIntoView({block:'nearest'})})
    const fav=contacts().flatMap(c=>get(thread(c.id),[]).filter(m=>m.star).map(m=>`<div class="row"><div>${m.sticker?picture(m.sticker):esc(m.text)}<small>${esc(c.name)} · ${stamp(m.time)}</small></div></div>`))
    body.insertAdjacentHTML('beforeend','<h3>我的收藏</h3>'+(fav.join('')||'<p>轻点聊天气泡即可收藏消息。</p>'))
  }
  on('save',async()=>{
    const name=$('nickname').value.trim()
    if(!name)return toast('请输入昵称')
    const file=$('face').files[0]
    const color=$('bubble')?.value
    if(file){
      try{
        const photo=await thumbnail(file)
        if(!body.isConnected||!save('avatar-'+id,photo))return
        if(!me)clearAuto(id,'portrait')
      }catch{return toast('无法读取图片')}
    }
    if(me){if(save('myName',name))show('chat');return}
    if(!saveChat()||!save('bubble-'+id,color))return
    const friends=get('friends',[])
    if(add)friends.push({name,id})
    else if(id!=='main')friends.find(c=>c.id===id).name=name
    if(id==='main'?save('name',name):save('friends',friends)){active=id;show('room')}
  })
}
const chatDrafts=new Map()
function room(){
  markLifeRead(active)
  const id=active,key=thread()
  const body=shell(person().name,'chat','<button data-go="profile" aria-label="聊天设置">•••</button>','微信')
  togetherHeader(id)
  body.dataset.skin=get('style-'+id,'sea')
  body.insertAdjacentHTML('afterend',`<div id="tools"></div><form><button type="button" id="more" aria-label="更多互动">${pen('plus')}</button><button type="button" id="emoji" aria-label="表情">${pen("smile")}</button><input id="msg" autocomplete="off" placeholder="发消息" maxlength="1500"><button class="link" aria-label="发送">${pen("up")}</button></form>`)
  const send=page.querySelector('form button.link')
  const ready=()=>send.disabled=!$('msg').value.trim()
  $('msg').value=chatDrafts.get(id)||''
  $('msg').oninput=()=>{chatDrafts.set(id,$('msg').value);ready()}
  ready()
  let quote=''
  function render(){
    body.innerHTML=get(key,[]).map((m,i,all)=>m.songId?sharedTrackCard(m,id):m.type==='listenInvite'?`<div class="pair ${m.me?'reverse':''}" data-invite="${m.listenKey}">${avatar(m.me?'me':id)}${MindListen.card(m,i)}</div>`:m.notice?`<div class="moment notice">${esc(m.text)}</div>`:`${i===0||m.time-all[i-1].time>300000?'<div class="moment">'+stamp(m.time)+'</div>':''}<div class="pair ${m.me?'reverse':''}">${avatar(m.me?'me':id)}<button data-index="${i}" class="bubble ${m.sticker?'stickerBubble':''}" style="color:${m.me?contrast(get('bubble-'+id,'#c9e1f5')):'#253e5f'};background:${m.me?get('bubble-'+id,'#c9e1f5'):'white'}">${m.ask?'<small>TA 的提问</small>':''}${quoteMarkup(m)}${m.sticker?picture(m.sticker):esc(m.text)}${m.star?' ☆':''}</button></div>`).join('')||`<div class="hello">${avatar(id)}<b>${esc(person().name)}</b><p>说声你好吧 ♡</p></div>`
    body.scrollTop=body.scrollHeight
  }
  body.redraw=render
  attachActions(id,body)
  render()
  body.onclick=e=>{
    if(e.target.closest('[data-origin]'))return locateQuote(body,e.target.closest('[data-origin]').dataset.origin,key)
    const shared=e.target.closest('[data-shared]')
    if(shared)return listenShared(shared.dataset.shared,id)
    const b=e.target.closest('.bubble')
    if(!b)return
    const i=+b.dataset.index
    const rows=get(key,[]),m=rows[i]
    $('tools').innerHTML=`<button id="quote">引用</button><button id="star">${m.star?'取消收藏':'收藏'}</button><button id="remove">删除</button><button id="close">关闭</button>`
    on('close',()=>$('tools').replaceChildren())
    on('quote',()=>{
      quote=m.text
      $('tools').innerHTML='<button id="cancel">× 引用 · '+esc(quote.slice(0,16))+'</button>'
      on('cancel',()=>{quote='';$('tools').replaceChildren()})
      $('msg').focus()
    })
    function change(remove){
      const current=get(key,[])
      if(!current[i]||current[i].notice||current[i].time!==m.time)return $('tools').replaceChildren()
      if(remove)current.splice(i,1)
      else current[i].star=!current[i].star
      if(save(key,current)){render();$('tools').replaceChildren()}
    }
    on('star',()=>change(false))
    on('remove',()=>{if(confirm('删除这条消息？'))change(true)})
  }
  on('emoji',()=>{
    const tools=$('tools')
    if(tools.querySelector('.pack'))return tools.replaceChildren()
    picker(tools,id=>deliver(id),face=>{$('msg').value+=face;ready();tools.replaceChildren()})
    body.scrollTop=body.scrollHeight
  })
  page.querySelector('form').onsubmit=e=>{e.preventDefault();deliver('')}
  function deliver(sticker){
    const text=sticker?'[表情]':$('msg').value.trim()
    if(!text||!save(key,[...get(key,[]),{text,sticker,me:true,time:Date.now(),quote}]))return
    quote=''
    $('tools').replaceChildren()
    if(!sticker){$('msg').value='';chatDrafts.delete(id)}
    ready()
    render()
    scheduleResponse(id,sticker)
  }
}
function mail(){
  const body=shell('信箱')
  const letters=get('letters',[])
  body.innerHTML=`<details class="stationery" ${letters.length?'':'open'}><summary>${pen("write")} 写一封信</summary><div class="postage"><span>${dateKey().replaceAll("-"," . ")}</span><img src="sea.png" alt=""></div>
  <label class="recipient">收信人<select id="to">${options(contacts().map(c=>[c.id,c.name]),active)}</select></label>
  <input id="subject" placeholder="主题" maxlength="64"><textarea id="letter" placeholder="想说的话…"></textarea>
  <button class="primary" id="send">${pen("send")} 寄出这封信</button></details><h3>往来信件 · ${letters.length}</h3>${letters.length?"":`<div class="empty">${pen("mail")}寄出后，字卡回信会留在这里</div>`}`+
  letters.map(l=>`<details class="letter"><summary>${pen("mail")}<span>${esc(l.subject)}<small>${esc(l.name)} · ${stamp(l.time)}</small></span></summary><p>${esc(l.text)}</p><b>回信</b><p>${esc(l.reply)}</p></details>`).join('')
  on('send',()=>{
    const text=$('letter').value.trim()
    if(!text)return toast('请写下信件内容')
    const name=$('to').selectedOptions[0].textContent
    const subject=$('subject').value.trim()||'致'+name
    if(save('letters',[{name,subject,text,time:Date.now(),reply:draw()},...letters])){
      show('mail')
      page.querySelectorAll('details')[1].open=true
    }
  })
}
function logbook(){
  const money=view==='money',key=view
  const body=shell(icons[key][0])
  const rows=get(key,[])
  const names=money?['支出','收入']:['饮水','睡眠','步数','体重','运动']
  const iconsByType=money?['out','in']:['water','moon','step','weight','run']
  const unit=money?['元','元']:['ml','小时','步','kg','分钟']
  const quick=money?[['餐饮','交通','购物','娱乐','日用'],['工资','红包','奖金','其他']]:[[150,250,500],[6,7,8],[3000,5000,8000],[],[15,30,60]]
  let type=0
  body.innerHTML=`<div class="datepick"><input aria-label="记录日期" type="date" id="day" value="${dateKey()}"></div>
  <div id="totals"></div>
  <div class="entry">
  <div id="switch">${names.map((n,i)=>`<button data-kind="${i}">${pen(iconsByType[i])}${n}</button>`).join('')}</div>
  <label class="amount"><input type="number" inputmode="decimal" id="value" min="0" step=".01" placeholder="0.00" aria-label="记录数值"><span id="unit"></span></label>
  <div id="quick"></div>
  <input id="memo" placeholder="${money?'分类或备注':'备注（选填）'}" maxlength="100">
  <button class="primary" id="add"></button></div><div id="history"></div>`
  const fmt=n=>money?'¥'+(n/100).toFixed(2):String(n/100)
  function choose(i){
    type=i
    Array.from($('switch').children).forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
    $('unit').textContent=unit[i]
    $('value').placeholder=money?'0.00':'0'
    $('value').value=''
    if(money&&quick.flat().includes($('memo').value))$('memo').value=''
    $('quick').innerHTML=quick[i].map(t=>`<button>${t}</button>`).join('')
    $('add').innerHTML=pen('plus')+(money?'记一笔'+names[i]:'记录'+names[i])
  }
  $('switch').onclick=e=>{
    const b=e.target.closest('button')
    if(b&&type!==+b.dataset.kind)choose(+b.dataset.kind)
  }
  $('quick').onclick=e=>{
    if(e.target.tagName==='BUTTON'){
      $(money?'memo':'value').value=e.target.textContent
      for(const b of $('quick').children)b.classList.toggle('picked',b===e.target)
    }
  }
  const resetQuick=()=>Array.from($('quick').children).forEach(b=>b.classList.remove('picked'))
  $(money?'memo':'value').oninput=resetQuick
  function update(){
    const date=$('day').value
    const recent=rows.filter(r=>money?r.date.slice(0,7)===date.slice(0,7):r.date===date)
    const sum=t=>recent.reduce((s,r)=>s+(r.type===t?r.n:0),0)
    $('totals').innerHTML=money?`<div class="balance"><small>本月结余</small><strong>${fmt(sum(1)-sum(0))}</strong><div>收入　${fmt(sum(1))}　 /　支出　${fmt(sum(0))}</div></div>`:
      [0,1,2].map(i=>`<button data-stat="${i}">${pen(iconsByType[i])}${names[i]}<strong>${fmt(sum(i))}</strong><small>${unit[i]}</small></button>`).join('')
    $('history').innerHTML='<h3>全部记录</h3>'+ (rows.map((r,i)=>`<div class="row">${pen(iconsByType[r.type])}<div>${names[r.type]}　${fmt(r.n)} ${money?'':unit[r.type]}<small>${r.date}　${esc(r.memo)}</small></div><button aria-label="删除记录" data-delete="${i}">${pen('trash')}</button></div>`).join('')||`<div class="empty">${pen(money?'wallet':'heart')}${money?'记下你的第一笔收支':'还没有健康记录'}</div>`)
  }
  $('totals').onclick=e=>{
    const b=e.target.closest('[data-stat]')
    if(b)choose(+b.dataset.stat)
  }
  $('day').onchange=update
  on('add',()=>{
    const date=$('day').value,n=Math.round(+$('value').value*100)
    if(!date||n<=0||!Number.isSafeInteger(n)||!$('value').validity.valid)return toast('请填写日期和大于零的数值')
    if(!money&&type===2&&n%100)return toast('步数需为整数')
    const next=[{date,type,n,memo:$('memo').value.trim()},...rows]
    if(save(key,next)){
      rows.unshift(next[0])
      $('value').value=$('memo').value=''
      resetQuick()
      update()
      toast('已记录'+names[type])
    }
  })
  $('history').onclick=e=>{
    const index=e.target.closest('button')?.dataset.delete
    if(index!==undefined&&confirm('删除这条记录？')){
      if(save(key,rows.filter((_,i)=>i!==+index))){rows.splice(+index,1);update()}
    }
  }
  choose(0)
  update()
}
const features={radio:()=>openRadio(),album:()=>album(),theme,mail,health:logbook,money:logbook,chat:chats,list:chats,room,profile,me:profile,add:profile,feed,cards}
