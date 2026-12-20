// Mochi 字卡 · 小红书 @言序（1842523578）. Only load data on request.
// Parse literal data without executing third-party code.
const presetSource='https://raw.githubusercontent.com/GUO0228/mochi/afc7ec44da42caa8803725b375dd50c12bc2a882/js/default-cards-data.js'
const presetLabels={main:'主字卡',kaomoji:'颜文字',emoji:'Emoji',touch:'拍一拍',interact:'互动',fish:'摸鱼',garden:'花园',sync:'同频',reach:'伸手',water:'喝水',piggy:'存钱罐',eat:'吃饭',period:'经期',room:'房间',cjian:'空间',drift:'漂流',deskcheck:'查岗',music:'音乐',dict:'语录词库'}
function readPresets(raw){
 const data=JSON.parse(raw.match(/^window\.DEFAULT_CARD_DATA = (.*);$/m)[1])
 for(const [,key,block] of raw.matchAll(/^window\.DEFAULT_CARD_DATA\.(\w+) = ([\s\S]*?);\s*$/gm)){
  if(Object.hasOwn(presetLabels,key))data[key]=JSON.parse(block.replace(/^\s*\/\/.*$/gm,''))
 }
 for(const [,row] of raw.matchAll(/^\s*window\.DEFAULT_CARD_DATA\.main\.push\((.*)\);/gm)){
  if(row.startsWith("['")&&data.main.some(g=>g[0]==='兜底通用语'))continue
  data.main.push(JSON.parse(row.startsWith("['")?row.replaceAll("'",'"'):row))
 }
 return Object.keys(presetLabels).flatMap(key=>(data[key]||[]).map(([name,lines],i)=>{
  if(typeof name!=='string'||!Array.isArray(lines)||lines.some(t=>typeof t!=='string'))throw Error('format')
  return {key,name,lines,id:key+i}
 }))
}
let presets=get('mochiData',[]),muted=new Set(get('mochiMuted',[]))
function liveGroups(){
 return get('mochiEnabled',true)?presets.filter(g=>!muted.has(g.id)):[]
}
const themes=[
 [/睡不着|失眠/,'睡不着'],[/晚安|要睡了|先睡/,'晚安'],[/早安|早上好|早呀|刚醒/,'早安'],
 [/生日/,'生日'],[/累|加班|好疲惫/,'你累的时候'],[/生病|发烧|感冒/,'你生病了'],
 [/不开心|难过|委屈|想哭|心情不好|好烦|焦虑/,'安慰'],[/抱抱|抱我|陪我/,'陪你'],
 [/想你|想我|想念/,'想念'],[/在吗|在不在|人呢/,'我在'],[/在干嘛|在做什么|在干什么/,'正在做'],
 [/下雨/,'下雨了'],[/饿|吃饭|吃了没/,'吃饭'],[/开心|好耶/,'一起开心'],[/对不起|抱歉/,'原谅你'],
 [/回来了|到家/,'回来'],[/你好|哈喽/,'问候'],[/加油|考试/,'鼓励'],[/今天怎么样|过得怎么样/,'我的一天']
]
function draw(id=active,input='',scene='free'){
 const custom=deck().filter(x=>!x.startsWith('#'))
 const groups=liveGroups(),main=groups.filter(g=>g.key==='main')
 const recentKey='recentDraw-'+id,recent=get(recentKey,[])
 let picks=main
 if(get('contextDraw',true)&&scene!=='free'){
  const topic=input.split('\n').reverse().map(line=>themes.find(([re])=>re.test(line))?.[1]).find(Boolean)
  const focused=topic?main.filter(g=>g.name===topic):[]
  const general=scene==='active'?['看到想告诉你','日常报备','生活碎片','想分享小事','刚想到你','想听你说']:['认真听你说','随口回应','想听你说','小小关心','我在','兜底通用语']
  const related=scene==='pat'?groups.filter(g=>g.key==='touch'&&g.name==='默认拍一拍'):focused.length?focused:main.filter(g=>general.includes(g.name))
  if(related.length&&(focused.length||scene==='pat'||scene==='active'||Math.random()<.72))picks=related
 }
 const own=[...new Set(custom)],pool=[...new Set(picks.flatMap(g=>g.lines))]
 const ownWeight=get('cards',null)?.length?0.28:0.025
 const [min,max]=get('range',[1,1]),n=min+Math.floor(Math.random()*(max-min+1)),out=[]
 for(let i=0;i<n;i++){
  const available=a=>a.filter(t=>!out.includes(t))
  const fresh=a=>available(a).filter(t=>!recent.includes(t))
  const a=fresh(own),b=fresh(pool)
  const focused=picks!==main&&pool.length>0
  let source=focused?b:a.length&&(!b.length||Math.random()<ownWeight)?a:b
  if(!source.length){
   const rest=available(focused?pool:[...own,...pool])
   source=rest.length>1?rest.filter(t=>t!==recent.at(-1)):rest
  }
  if(!source.length)break
  out.push(chooseOne(source))
 }
 if(out.length)save(recentKey,[...recent,...out].slice(-12))
 return out.join('，')||'…'
}
function presetPanel(host){
 host.innerHTML=`<div class="cardhead"><b>系统预设 · Mochi</b><small id="presetCount"></small></div>
 <p>原作者　小红书 @言序（1842523578）<br>仅供个人非商业使用 · 随机模拟互动</p>
 <div id="getLibrary"><button id="loadLibrary">从公开副本载入本机</button><label>选取本地文件<input hidden type="file" id="cardFile" accept=".js,.txt"></label></div>
 <div id="libraryInfo" role="status"></div>
 <div id="presetOptions"><label>启用系统字卡<input type="checkbox" id="presetSwitch"></label>
 <label>聊天优先抽相关主题<input type="checkbox" id="topicSwitch"></label>
 <details><summary>查看与管理分组</summary>
 <p>聊天和手抽使用主字卡，拍一拍优先用专属卡。其余分组可浏览，不混入聊天。设置即时保存。</p>
 <select id="poolType"></select><input id="searchCard" placeholder="搜分组或卡片原文" type="search"><div id="groupList"></div>
 <button id="forgetLibrary">移除本机预设</button></details></div>`
 const info=$('libraryInfo'),type=$('poolType'),list=$('groupList'),load=$('loadLibrary')
 function count(){
  const n=liveGroups().filter(g=>g.key==='main').reduce((a,g)=>a+g.lines.length,0)
  $('presetCount').textContent=presets.length?n+' 张主卡启用中':'未载入'
 }
 function update(){
  const q=$('searchCard').value.trim()
  const shown=presets.filter(g=>g.key===type.value&&(!q||g.name.includes(q)||g.lines.some(t=>t.includes(q))))
  list.innerHTML=shown.map(g=>`<div><details><summary>${esc(g.name)} · ${g.lines.length}</summary></details>${g.key==='main'||g.key==='touch'?`<input type="checkbox" aria-label="启用分组" data-group="${g.id}" ${muted.has(g.id)?'':'checked'}>`:''}</div>`).join('')||'<p>没有找到字卡</p>'

  list.querySelectorAll('details').forEach((el,i)=>el.ontoggle=()=>{
   if(el.open&&!el.querySelector('p'))el.insertAdjacentHTML('beforeend',shown[i].lines.map(t=>'<p>'+esc(t)+'</p>').join(''))
  })
 }
 function render(){
  count()
  $('getLibrary').hidden=!!presets.length
  $('presetOptions').hidden=!presets.length
  if(!presets.length){info.textContent='载入后仅保存在此浏览器，不会覆盖我的字卡。';return}
  info.textContent=presets.length+' 组 · 共 '+presets.reduce((a,g)=>a+g.lines.length,0)+' 张，已保存在本机'
  $('presetSwitch').checked=get('mochiEnabled',true)
  $('topicSwitch').checked=get('contextDraw',true)
  type.innerHTML=options(Object.entries(presetLabels).filter(([key])=>presets.some(g=>g.key===key)),'main')
  update()
 }
 async function install(read){
  load.disabled=true
  info.textContent='正在核对字卡…'
  try{
   const data=readPresets(await read())
   if(!data.some(g=>g.key==='main'))throw Error()
   if(!save('mochiData',data)){info.textContent='本机空间不足';return}
   presets=data
   if(host.isConnected)render()
  }catch{info.textContent='载入失败。请重试，或选择 Mochi 的 default-cards-data.js 文件。'}
  finally{load.disabled=false}
 }
 load.onclick=()=>install(async()=>{
  const r=await fetch(presetSource,{referrerPolicy:'no-referrer',signal:AbortSignal.timeout(18000)})
  if(!r.ok)throw Error()
  return r.text()
 })
 $('cardFile').onchange=e=>{const file=e.target.files[0];if(file)install(()=>file.text())}
 $('presetSwitch').onchange=e=>{save('mochiEnabled',e.target.checked);count()}
 $('topicSwitch').onchange=e=>save('contextDraw',e.target.checked)
 type.onchange=update
 $('searchCard').oninput=update
 list.onchange=e=>{
  const k=e.target.dataset.group
  if(e.target.checked)muted.delete(k);else muted.add(k)
  save('mochiMuted',[...muted]);count()
 }
 $('forgetLibrary').onclick=()=>{
  if(!confirm('移除本机的系统字卡？你的自定义字卡和聊天记录会保留。'))return
  localStorage.removeItem(prefix+'mochiData')
  presets=[];muted.clear();save('mochiMuted',[]);save('mochiEnabled',true);render()
 }
 render()
}
