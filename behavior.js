// Independent local rolls. No message text is passed into the card draw.
const behaviorDefaults={initiate:100,burst:32,recall:4,quote:16,portrait:20,signature:30,post:65,comment:60,like:65,reply:55}
const behaviorLabels={initiate:'主动来找我',burst:'连发消息',recall:'撤回刚发的消息',quote:'引用以前的消息',portrait:'换头像',signature:'改签名',post:'发朋友圈',comment:'评论我的动态',like:'点赞我的动态',reply:'回复我的评论'}
const rates=id=>({...behaviorDefaults,...get('rates-'+id,{})})
const chance=(id,key)=>Math.random()*100<rates(id)[key]
const sequences=new Map()
const sayings=['刚把耳机线解开。','等一场太阳雨','在找昨天落下的半首歌','今天想慢一点','靠窗的位置留给你','在路上，回头聊','晚点去买花','最近常常忘记看时间','收藏了一小片蓝','开着窗听风','想见面。','一些不着边际的想念']
const visibleMotto=id=>get('auto-'+id,{}).signature||get('motto-'+id,'和你在一起')
function clearAuto(id,key){
 const state=get('auto-'+id,{})
 delete state[key]
 return save('auto-'+id,state)
}
function saveMotto(id,value){
 if(value!==get('motto-'+id,'和你在一起')&&!clearAuto(id,'signature'))return false
 return save('motto-'+id,value)
}
const faceCache=new Map()
function autoAvatar(id){
 if(id==='me')return ''
 const index=get('auto-'+id,{}).portrait
 if(index==null)return ''
 if(!faceCache.has(id))faceCache.set(id,get('portraits-'+id,[]))
 const file=faceCache.get(id)[index]
 if(file)return `<span class="avatar"><img src="${file}" alt=""></span>`
 return `<span class="avatar filmAvatar">${lifePhoto(index%4)}</span>`
}
function dailyActivity(id,j,keys=['portrait','signature','post']){
 const state=get('auto-'+id,{}),events=[]
 if(keys.includes('portrait')&&chance(id,'portrait')){
  const count=get('portraits-'+id,[]).length||4
  const choices=Array.from({length:count},(_,i)=>i).filter(i=>i!==state.portrait)
  state.portrait=chooseOne(choices)
  events.push('换了头像')
 }
 if(keys.includes('signature')&&chance(id,'signature')){
  const lines=get('sayings-'+id,[])
  const choices=(lines.length?lines:sayings).filter(t=>t!==visibleMotto(id))
  if(choices.length){state.signature=chooseOne(choices);events.push('改了签名')}
 }
 if(keys.includes('post')&&j.social!==false&&chance(id,'post')){
  const posts=get('posts',[]),last=posts.find(p=>p.author===id)
  const story=chooseOne(vignettes.filter(v=>v[4]!==last?.text))
  const [photo,,,,text]=story
  if(saveTimeline([{author:id,photo,text,time:Date.now(),comments:[]},...posts]))events.push('发了朋友圈')
 }
 state.update={time:Date.now(),events}
 save('auto-'+id,state)
 if(view==='room'&&id===active){togetherHeader(id);refreshConversation(id)}
 if(view==='home'&&id==='main'){
  const pair=$('duo')?.querySelector('span')
  if(pair)pair.innerHTML=avatar('me')+'<i>♡</i>'+avatar('main')
 }
 return events
}
function quoteMarkup(m){
 if(!m.quote)return ''
 return m.origin?`<small class="oldQuote" data-origin="${m.origin}">${esc(m.quote)}</small>`:'<small>'+esc(m.quote)+'</small>'
}
function locateQuote(body,origin,key){
 const i=get(key,[]).findIndex(m=>m.time===Number(origin)&&!m.notice)
 const el=body.querySelector(`[data-index="${i}"]`)
 if(!el)return toast('原消息已删除或撤回')
 el.scrollIntoView({block:'center',behavior:'smooth'})
 el.animate([{boxShadow:'0 0 0 4px #85b5e8'},{boxShadow:'none'}],{duration:1700})
}
function recallDue(id){
 const key=thread(id),history=get(key,[]),now=Date.now()
 let changed=false
 for(let i=0;i<history.length;i++){
  const m=history[i]
  if(!m.recallAt||m.me||m.recallAt>now)continue
  history[i]={notice:true,text:lifeName(id)+' 撤回了一条消息',time:m.time}
  changed=true
 }
 if(changed&&save(key,history))refreshConversation(id)
}
function scheduleRecall(id,at){
 setTimeout(()=>recallDue(id),Math.max(0,at-Date.now())+30)
}
for(const {id} of contacts()){
 const times=get(thread(id),[]).filter(m=>m.recallAt).map(m=>m.recallAt)
 if(times.length)recallDue(id)
 for(const at of times)if(at>Date.now())scheduleRecall(id,at)
}
function stopSequence(id){
 clearTimeout(sequences.get(id))
 sequences.delete(id)
 presence(id)
}
function sendSequence(id,proactive,lastSticker=''){
 stopSequence(id)
 const key=thread(id),settings=rates(id)
 const limit=Math.max(2,Math.min(5,settings.limit||3))
 const count=chance(id,'burst')?2+Math.floor(Math.random()*(limit-1)):1
 const quoted=new Set()
 const prior=get(key,[]).filter(m=>!m.notice&&!m.songId&&!m.type&&m.text&&!m.recallAt)
 if(!proactive&&prior.length>1&&prior.at(-1).me)prior.pop()
 function send(index){
  if(index&&(document.hidden||view==='lock'||pending.has(id)))return
  const history=get(key,[]),time=Date.now()
  const m={...response(lastSticker,id),time}
  lastSticker=m.sticker||''
  if(prior.length&&chance(id,'quote')){
   const times=new Set(history.filter(h=>!h.notice).map(h=>h.time))
   const possible=prior.filter(old=>times.has(old.time))
   const fresh=possible.filter(old=>!quoted.has(old.time))
   const origin=chooseOne(fresh.length?fresh:possible)
   if(origin){
    quoted.add(origin.time)
    m.origin=origin.time
    m.quote=(origin.me?myName():lifeName(id))+'：'+origin.text
   }
  }
  if(chance(id,'recall'))m.recallAt=time+3000+Math.floor(Math.random()*5000)
  history.push(m)
  if(!save(key,history))return false
  if(m.recallAt)scheduleRecall(id,m.recallAt)
  if(proactive||journal(id)){
   const j=journal(id)
   save(lifeKey(id),{...j,last:proactive?time:j.last,unread:!(view==='room'&&active===id)})
   lifeBadges()
   if(proactive&&!index)toast(lifeName(id)+' 发来了微信')
  }
  refreshConversation(id)
  if(index+1<count){
   const timer=setTimeout(()=>{
    if(sequences.get(id)!==timer)return
    stopSequence(id)
    if(rates(id).burst>0)send(index+1)
   },1050+Math.random()*2200)
   sequences.set(id,timer)
   presence(id)
  }
  return true
 }
 return send(0)
}
function behaviorPanel(body,id,j){
 const prefs=rates(id)
 const sliders=keys=>keys.map(k=>`<label class="chanceLine"><span>${behaviorLabels[k]}</span><input type="range" data-rate="${k}" min="0" max="100" step="1" value="${prefs[k]}"><output>${prefs[k]}%</output></label>`).join('')
 body.innerHTML=`<div id="profileNow"></div>
 <div class="lifePanel"><h3>微信消息</h3>
 <label>主动联系间隔<select id="pace">${options([[0,'关闭'],[0.25,'15 分钟'],[0.5,'30 分钟'],[1,'1 小时'],[2,'2 小时'],[4,'4 小时'],[12,'12 小时']],j.hours)}</select></label>
 <label>夜间免打扰　23:00 – 08:00<input id="quiet" type="checkbox" ${j.quiet?'checked':''}></label>
 ${sliders(['initiate','burst','recall','quote'])}
 <label>连发条数<select id="limit">${options([[2,'2 条'],[3,'2 – 3 条'],[4,'2 – 4 条'],[5,'2 – 5 条']],prefs.limit||3)}</select></label>
 <p>每到间隔抽一次主动联系。每轮抽一次连发，每条独立抽引用和撤回。引用随机选历史消息，点引文可回看。撤回在发送后 3 – 8 秒发生。</p>
 <button class="lifeChat" id="tryLife">现在让 TA 发一轮微信</button></div>
 <div class="lifePanel"><h3>随机日常</h3><p>每次在所选时间范围内随机安排下一次尝试，再按概率决定是否行动。离开网页期间不会连续补发。</p>
 ${activityControls(id,'portrait',sliders)}${activityControls(id,'signature',sliders)}
 <label>朋友圈互动<input id="social" type="checkbox" ${j.social!==false?'checked':''}></label>
 <div id="socialRates">${activityControls(id,'post',sliders)}${sliders(['like','comment','reply'])}</div>
 <p>你发表动态或评论后，TA 可能稍后点赞、留言或回复。评论内容随机抽取。手动更新会实际保存变化。</p>
 <button class="lifeChat" id="tryDay">现在更新一次日常</button></div>
 <div class="lifePanel"><h3>TA 可用的头像和签名</h3>
 <p>默认从四张胶片照中抽选。可换成自己的图片，至少选两张，最多八张。</p>
 <div id="portraits"></div><label class="pickFaces">选择头像<input type="file" multiple accept="image/*" id="facePool"></label>
 <button id="defaultFaces">使用默认照片</button>
 <textarea id="sayings" rows="4" placeholder="一行一句，留空使用默认签名"></textarea>
 <button id="saveSayings">保存签名库</button>
 <button id="restoreProfile">恢复我设置的头像与签名</button></div>
 <p>概率自动保存，仅对 ${esc(lifeName(id))} 生效。网页可见且已解锁时才会主动联系，未读或刚聊过时会等一等。所有消息均随机抽卡。</p>
 <button class="lifeChat" id="resetOdds">恢复默认概率</button>`
 function preview(){
  const update=get('auto-'+id,{}).update
  $('profileNow').innerHTML=`${avatar(id)}<div><b>${esc(lifeName(id))}</b><div>${esc(visibleMotto(id))}</div><small>${update?stamp(update.time)+' · '+(update.events.join('、')||'日常无变化'):'仅保存在本机'}</small></div>`
  const photos=get('portraits-'+id,[])
  $('portraits').innerHTML=photos.length?photos.map(src=>`<img alt="" src="${src}">`).join(''):[0,1,2,3].map(lifePhoto).join('')
 }
 preview()
 body.refreshProfile=preview
 bindIntervals(body,id)
 body.querySelectorAll('[data-rate]').forEach(el=>el.oninput=()=>{
  if(save('rates-'+id,{...rates(id),[el.dataset.rate]:+el.value}))el.nextElementSibling.textContent=el.value+'%'
 })
 $('limit').onchange=e=>save('rates-'+id,{...rates(id),limit:+e.target.value})
 $('pace').onchange=e=>save(lifeKey(id),{...journal(id),hours:+e.target.value,last:Date.now()})
 $('quiet').onchange=e=>save(lifeKey(id),{...journal(id),quiet:e.target.checked})
 $('socialRates').hidden=j.social===false
 $('social').onchange=e=>{
  if(save(lifeKey(id),{...journal(id),social:e.target.checked}))$('socialRates').hidden=!e.target.checked
 }
 on('tryLife',()=>{if(pending.has(id))return toast('TA 正在打字，稍等一下');if(reachOut(id))show('room')})
 on('tryDay',()=>{
  const events=dailyActivity(id,journal(id))
  preview()
  toast(events.join('、')||'这次没有抽中变化')
 })
 $('sayings').value=get('sayings-'+id,[]).join('\n')
 on('saveSayings',()=>{
  const lines=[...new Set($('sayings').value.split('\n').map(t=>t.trim()).filter(Boolean))]
  if(lines.some(t=>t.length>40))return toast('每句签名最多 40 个字符')
  if(save('sayings-'+id,lines))toast(lines.length?'签名库已保存':'已使用默认签名')
 })
 $('facePool').onchange=async e=>{
  const files=[...e.target.files]
  if(files.length<2||files.length>8)return toast('请选择 2 – 8 张图片')
  try{
   const images=[]
   for(const f of files)images.push(await thumbnail(f))
   if(body.isConnected&&save('portraits-'+id,images)){faceCache.delete(id);clearAuto(id,'portrait');preview();toast('头像库已保存')}
  }catch{toast('有图片无法读取')}
 }
 on('defaultFaces',()=>{if(save('portraits-'+id,[])){faceCache.delete(id);clearAuto(id,'portrait');preview()}})
 on('restoreProfile',()=>{
  if(save('auto-'+id,{})){preview();toast('已恢复，设为 0% 可停止自动更换')}
 })
 on('resetOdds',()=>{if(save('rates-'+id,{})){behaviorPanel(body,id,journal(id));body.scrollTop=0;toast('已恢复默认概率')}})
}
