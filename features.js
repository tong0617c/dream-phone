function shell(title,back='home',right='',label='桌面'){
  page.innerHTML=`<section><nav><button data-go="${back}">‹ ${label}</button><b>${esc(title)}</b>${right}</nav><div id="body" class="content"></div></section>`
  return $('body')
}
const on=(id,fn)=>$(id).onclick=fn
const dateKey=(d=new Date())=>[d.getFullYear(),... [d.getMonth()+1,d.getDate()].map(x=>String(x).padStart(2,'0'))].join('-')
const stamp=t=>t?new Date(t).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}):''
const options=(values,current)=>values.map(([id,label])=>`<option value="${id}" ${id==current?'selected':''}>${esc(label)}</option>`).join('')
const apps=['album','chat','mail','money','health','cards','notes','wall','theme','list','settings','lock']
function tile(k,v){
  if(!v.photo&&!v.glyph&&!v.color)return painted(k)
  return `<span class="icon" style="background:${v.color||icons[k][1]}">${v.photo?`<img src="${v.photo}" alt="">`:svg(v.glyph||k)}</span>`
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
  body.innerHTML=`<button class="row" data-go="album">照片与纪念日 ›</button><div id="sample"></div><label>选择应用<select id="target">${options(items,k)}</select></label>
  <label>图标底色<input id="color" type="color" value="${v.color||icons[k][1]}"></label>
  <label>图标图案<select id="glyph">${options(items,v.glyph||k)}</select></label>
  <label>或者上传整张图标<input id="file" type="file" accept="image/*"></label>
  <button class="primary" id="save">保存到桌面</button><button class="link" id="reset">恢复此应用默认外观</button>`
  const preview=()=>$('sample').innerHTML=tile(k,v)
  preview()
  $('target').onchange=e=>theme(e.target.value)
  $('color').oninput=()=>{v.color=$('color').value;v.photo='';preview()}
  $('glyph').onchange=()=>{v.glyph=$('glyph').value;v.photo='';preview()}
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
function draw(){
  const pool=deck().filter(x=>!x.startsWith('#'))
  const [min,max]=get('range',[1,1])
  const count=Math.min(pool.length,min+Math.floor(Math.random()*(max-min+1)))
  const result=[]
  while(result.length<count)result.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0])
  return result.join('，')||'…'
}
function cards(){
  const body=shell('字卡库')
  const [min,max]=get('range',[1,1])
  const nums=Array.from({length:7},(_,i)=>[i+1,String(i+1)])
  body.innerHTML=`<div class="spread">${[1,2,3].map(i=>'<button class="paper" aria-label="抽第'+i+'张"><span>✧</span>♡<span>✧</span></button>').join('')}</div>
  <p id="result">选一张，看看 TA 想说什么</p>
  <div class="cardhead"><b>我的字卡</b><small>${deck().filter(x=>!x.startsWith('#')).length} 张启用中</small></div>
  <p>每行一张，行首加 # 暂停使用。微信和信箱共用这个卡库。</p><textarea id="edit"></textarea>
  <div class="line">随机拼接<select id="min">${options(nums,min)}</select>至<select id="max">${options(nums,max)}</select>张</div>
  <button class="primary" id="save">保存</button>`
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
  const photo=get('avatar-'+id,'')
  if(!photo&&['me','main'].includes(id))return `<span class="avatar cat ${id}"></span>`
  const name=id==='me'?myName():contacts().find(x=>x.id===id).name
  return `<span class="avatar ${id==='me'?'self':''}">${photo?`<img src="${photo}" alt="">`:esc(Array.from(name)[0])}</span>`
}
function wx(title){
  const body=shell(title,'home','<button data-go="add">＋ 添加</button>')
  body.insertAdjacentHTML('afterend',`<footer>${[['chat','微信'],['list','通讯录'],['feed','朋友圈'],['me','我']].map(([k,t],i)=>`<button class="${view===k?'active':''}" data-go="${k}">${svg(['chat','list','wall','health'][i])}${t}</button>`).join('')}</footer>`)
  return body
}
function chats(){
  const list=view==='list'
  const body=wx(list?'通讯录':'微信')
  body.innerHTML='<input type="search" id="search" placeholder="搜索联系人或聊天记录"><div id="threads"></div>'
  function update(){
    const q=$('search').value.trim()
    const items=contacts().map(c=>{
      const messages=get(thread(c.id),[])
      const last=messages.at(-1)
      const hit=messages.findLast(m=>m.text.includes(q))
      return {...c,time:last?.time||0,preview:hit?.text||last?.text||'轻触开始聊天',hit}
    }).filter(c=>c.name.includes(q)||(!list&&c.hit))
    if(!list)items.sort((a,b)=>b.time-a.time)
    $('threads').innerHTML=items.map(c=>`<button class="row" data-id="${c.id}">${avatar(c.id)}<div>${esc(c.name)}${list?'':'<small>'+esc(c.preview)+'</small>'}</div><small>${list?'›':stamp(c.time)}</small></button>`).join('')||'<p>没有找到联系人</p>'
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
  body.innerHTML=`<label>昵称<input id="nickname" maxlength="24"></label><label>更换头像<input type="file" id="face" accept="image/*"></label>
  ${!me?`<label>我的气泡颜色<input type="color" id="bubble" value="${get('bubble-'+id,'#c9e1f5')}"></label>`:''}
  <button class="primary" id="save">保存</button>
  <button class="row" data-go="cards">字卡与随机拼接 ›</button>`
  $('nickname').value=me?myName():add?'':person().name
  if(me){
    const fav=contacts().flatMap(c=>get(thread(c.id),[]).filter(m=>m.star).map(m=>`<div class="row"><div>${esc(m.text)}<small>${esc(c.name)} · ${stamp(m.time)}</small></div></div>`))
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
      }catch{return toast('无法读取图片')}
    }
    if(me){if(save('myName',name))show('chat');return}
    if(!save('bubble-'+id,color))return
    const friends=get('friends',[])
    if(add)friends.push({name,id})
    else if(id!=='main')friends.find(c=>c.id===id).name=name
    if(id==='main'?save('name',name):save('friends',friends)){active=id;show('room')}
  })
}
function room(){
  const id=active,key=thread()
  const body=shell(person().name,'chat','<button data-go="profile">设置</button>','微信')
  body.insertAdjacentHTML('afterend',`<div id="tools"></div><form><button type="button" id="emoji">☺</button><input id="msg" autocomplete="off" placeholder="发消息" maxlength="1500"><button class="link">发送</button></form>`)
  let quote=''
  function render(){
    body.innerHTML=get(key,[]).map((m,i,all)=>`${i===0||m.time-all[i-1].time>300000?'<div class="moment">'+stamp(m.time)+'</div>':''}<div class="pair ${m.me?'reverse':''}">${avatar(m.me?'me':id)}<button data-index="${i}" class="bubble" style="background:${m.me?get('bubble-'+id,'#c9e1f5'):'white'}">${m.quote?'<small>'+esc(m.quote)+'</small>':''}${esc(m.text)}${m.star?' ☆':''}</button></div>`).join('')||'<p>轻触下方输入框，给 TA 发第一条消息。</p>'
    body.scrollTop=body.scrollHeight
  }
  body.redraw=render
  render()
  body.onclick=e=>{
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
      if(remove)current.splice(i,1)
      else current[i].star=!current[i].star
      if(save(key,current)){render();$('tools').replaceChildren()}
    }
    on('star',()=>change(false))
    on('remove',()=>{if(confirm('删除这条消息？'))change(true)})
  }
  on('emoji',()=>{
    $('tools').innerHTML=Array.from('🥰🌸🤍😭🥺✨☺💌').map(x=>'<button>'+x+'</button>').join('')
    for(const b of $('tools').children)b.onclick=()=>{$('msg').value+=b.textContent;$('tools').replaceChildren()}
  })
  page.querySelector('form').onsubmit=e=>{
    e.preventDefault()
    const text=$('msg').value.trim()
    if(!text||!save(key,[...get(key,[]),{text,me:true,time:Date.now(),quote}]))return
    quote=''
    $('tools').replaceChildren()
    $('msg').value=''
    render()
    setTimeout(()=>{
      if(!save(key,[...get(key,[]),{text:draw(),time:Date.now()}]))return
      if(view==='room'&&id===active)$('body').redraw()
      if(view==='chat')$('search').oninput()
    },700+Math.random()*1000)
  }
}
function feed(){
  const body=wx('朋友圈')
  const posts=get('posts',[])
  body.innerHTML=`<textarea id="post" placeholder="这一刻的想法…"></textarea><button class="primary" id="send">发表</button>`+
    posts.map((p,i)=>`<div class="row">${avatar('me')}<div>${esc(myName())}<p>${esc(p.text)}</p><small>${stamp(p.time)}</small></div><button data-like="${i}">${p.like?'♥':'♡'}</button></div>`).join('')
  on('send',()=>{
    const text=$('post').value.trim()
    if(text&&save('posts',[{text,time:Date.now()},...posts]))show('feed')
  })
  body.querySelectorAll('[data-like]').forEach(b=>b.onclick=()=>{
    const p=posts[b.dataset.like]
    p.like=!p.like
    if(save('posts',posts))show('feed')
  })
}
function mail(){
  const body=shell('信箱')
  const letters=get('letters',[])
  body.innerHTML=`<details ${letters.length?'':'open'}><summary>写一封信</summary>
  <label>收信人<select id="to">${options(contacts().map(c=>[c.id,c.name]),active)}</select></label>
  <input id="subject" placeholder="主题" maxlength="64"><textarea id="letter" placeholder="想说的话…"></textarea>
  <button class="primary" id="send">寄出并抽取回信</button></details><p>信件和字卡回信仅保存在本机。</p>`+
  letters.map(l=>`<details><summary>${esc(l.subject)}<small>${esc(l.name)} · ${stamp(l.time)}</small></summary><p>${esc(l.text)}</p><b>回信</b><p>${esc(l.reply)}</p></details>`).join('')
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
  const units=money?['支出','收入']:['饮水 (ml)','睡眠 (小时)','步数','体重 (kg)','运动 (分钟)']
  body.innerHTML=`<label>日期<input type="date" id="day" value="${dateKey()}"></label>
  <div id="totals"></div><div class="line"><select id="type">${options(units.map((x,i)=>[i,x]),0)}</select>
  <input type="number" id="value" min="0" step=".01" placeholder="${money?'金额 (¥)':'数值'}"></div>
  <input id="memo" placeholder="${money?'分类或备注，如餐饮':'备注（选填）'}" maxlength="100">
  <button class="primary" id="add">${money?'记一笔':'添加记录'}</button><div id="history"></div>`
  const fmt=n=>money?'¥'+(n/100).toFixed(2):String(n/100)
  function update(){
    const date=$('day').value
    const recent=rows.filter(r=>money?r.date.slice(0,7)===date.slice(0,7):r.date===date)
    const sum=t=>recent.reduce((s,r)=>s+(r.type===t?r.n:0),0)
    $('totals').innerHTML=money?`<p>当月收入 ${fmt(sum(1))}　支出 ${fmt(sum(0))}　结余 ${fmt(sum(1)-sum(0))}</p>`:`<p>当日饮水 ${fmt(sum(0))} ml　睡眠 ${fmt(sum(1))} 小时　步数 ${fmt(sum(2))}</p>`
    $('history').innerHTML='<h3>全部记录</h3>'+ (rows.map((r,i)=>`<div class="row"><div>${units[r.type]}　${fmt(r.n)}<small>${r.date}　${esc(r.memo)}</small></div><button data-delete="${i}">删除</button></div>`).join('')||'<p>还没有记录</p>')
  }
  $('day').onchange=update
  on('add',()=>{
    const date=$('day').value,type=+$('type').value,n=Math.round(+$('value').value*100)
    if(!date||n<=0||!Number.isSafeInteger(n)||!$('value').validity.valid||(!money&&type===2&&n%100))return toast('请填写有效日期和正数，步数为整数')
    const next=[{date,type,n,memo:$('memo').value.trim()},...rows]
    if(save(key,next)){rows.unshift(next[0]);$('value').value=$('memo').value='';update()}
  })
  $('history').onclick=e=>{
    const index=e.target.dataset.delete
    if(index!==undefined&&confirm('删除这条记录？')){
      if(save(key,rows.filter((_,i)=>i!==+index))){rows.splice(+index,1);update()}
    }
  }
  update()
}
const features={album:()=>album(),theme,mail,health:logbook,money:logbook,chat:chats,list:chats,room,profile,me:profile,add:profile,feed,cards}
