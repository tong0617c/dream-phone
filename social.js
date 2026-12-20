const scheduleKeys=['portrait','signature','post']
const defaultIntervals={portrait:720,signature:360,post:180}
const periods=[[0,'关闭'],[1,'1 – 3 分钟'],[5,'5 – 15 分钟'],[15,'15 – 45 分钟'],[30,'30 – 90 分钟'],[60,'1 – 3 小时'],[180,'3 – 9 小时'],[360,'6 – 18 小时'],[720,'12 – 36 小时'],[1440,'1 – 3 天']]
function intervalFor(id,k){return get('intervals-'+id,{})[k]??defaultIntervals[k]}
function planActivity(id,reset=[]){
 const times=get('due-'+id,{})
 let dirty=false
 for(const key of scheduleKeys){
  if(times[key]!=null&&!reset.includes(key))continue
  const min=intervalFor(id,key)
  times[key]=min?Date.now()+Math.floor(60000*min*(1+2*Math.random())):0
  dirty=true
 }
 if(dirty)save('due-'+id,times)
 return times
}
function activityControls(id,k,sliders){
 return sliders([k])+`<label class="periodLine">随机间隔<select data-every="${k}">${options(periods,intervalFor(id,k))}</select></label>`
}
function bindIntervals(body,id){
 body.querySelectorAll('[data-every]').forEach(el=>el.onchange=()=>{
  const k=el.dataset.every
  if(save('intervals-'+id,{...get('intervals-'+id,{}),[k]:+el.value}))planActivity(id,[k])
 })
}
function likeNames(p){
 const names=[...(p.like?[myName()]:[]),...(p.likes||[]).map(lifeName)]
 return `<div class="likedBy">${names.length?'♥　'+esc(names.join('、')):''}</div>`
}
function commentName(c){
 return esc(lifeName(c.author))+(c.toUser?' 回复 '+esc(myName()):'')
}
function commentContext(p,c){
 if(!c.parent)return ''
 const source=p.comments.find(x=>x.time===c.parent&&!x.author)
 return '<small class="replyContext">'+(source?esc(source.sticker?'[表情]':source.text.slice(0,55)):'原评论已删除')+'</small>'
}
function saveTimeline(posts){
 return view==='feed'&&$('timeline')?$('timeline').updatePosts(posts):save('posts',posts)
}
function scheduleReactions(postTime,commentTime,owner){
 const items=get('reactions',[])
 for(const {id} of contacts()){
  if(!journal(id)||journal(id).social===false||owner&&owner!==id)continue
  for(const kind of commentTime?['reply']:['like','comment']){
   if(!chance(id,kind))continue
   items.push({id,kind,postTime,commentTime,at:Date.now()+Math.floor(2500+Math.random()*13000)})
  }
 }
 save('reactions',items)
}
function react(now){
 const items=get('reactions',[])
 if(!items.some(x=>x.at<=now))return
 const posts=get('posts',[]),keep=[],done=new Set()
 let changed=false
 for(const item of items){
  const {id,kind,postTime,commentTime,at}=item
  if(at>now||done.has(id)){keep.push(item);continue}
  const p=posts.find(p=>p.time===postTime)
  if(!p||!journal(id)||journal(id).social===false||!rates(id)[kind])continue
  if(kind==='like'){
   if((p.likes||=[]).includes(id))continue
   p.likes.push(id)
  }else{
   if(commentTime&&!p.comments.some(c=>c.time===commentTime&&!c.author))continue
   p.comments.push({author:id,...response('',id),time:now,toUser:!!commentTime,parent:commentTime})
  }
  changed=true
  done.add(id)
 }
 if(!changed||saveTimeline(posts))save('reactions',keep)
}
function socialTick(){
 if(document.hidden||view==='lock'||(view==='feed'&&page.querySelector('.composer input')))return
 const now=Date.now()
 react(now)
 for(const {id} of contacts()){
  const j=journal(id)
  if(!j)continue
  const times=planActivity(id)
  const due=scheduleKeys.filter(k=>times[k]&&times[k]<=now)
  if(!due.length)continue
  planActivity(id,due)
  const events=dailyActivity(id,j,due)
  if(active===id&&view==='lifePrefs')$('body').refreshProfile?.()
  if(active===id&&events.length&&['lifePosts','otherPhone'].includes(view))features[view]()
  if(events.length&&view==='chat')$('search').oninput()
  if(events.length&&view==='feed'&&!events.includes('发了朋友圈'))saveTimeline(get('posts',[]))
 }
}
setInterval(socialTick,2500)
