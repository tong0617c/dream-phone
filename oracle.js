// Original symbolic readings. The chat draw and the two divination decks are independent.
const decks=[tarotRows,lenormandRows].map(rows=>rows.split('\n').map(row=>row.split('|')))
const spreadNames=['梦女的状态','梦角的状态','链接的状态','梦角在哪里','梦角第一句话想说什么？']
const spreadXY=[[2,3],[2,1],[2,2],[1,1],[3,1]]
const deckName=['韦特塔罗','雷诺曼']
const rwsFile=i=>'rws/'+(i<22?'m' : 'wcsp'[Math.floor((i-22)/14)])+String(i<22?i:(i-22)%14+1).padStart(2,'0')+'.jpg'
const allowsReverse=r=>r.deck?!!r.lenReverse:r.tarotReverse!==false
const isReversed=(run,n)=>!!run.reversed?.[n]
function orientation(run,n){
 return isReversed(run,n)?'逆位':run.deck&&!allowsReverse(run)?'':'正位'
}
function cardRow(run,n){
 const base=decks[run.deck][run.cards[n]]
 return isReversed(run,n)?[base[0],...reversedReadings[run.deck].get(base[0])]:base
}
function drawLabel(run,n){
 const side=orientation(run,n)
 return cardRow(run,n)[0]+(side?' · '+side:'')
}
function cardArt(d,i,reverse=false){
 const name=decks[d][i][0]
 if(!d)return `<img class="readingArt ${reverse?'reversed':''}" src="${rwsFile(i)}" alt="${name}">`
 // Cropping coordinates on the six-by-six historical print.
 const x=[20,98,177,255,334,413][i%6],y=[17,119,221,322,421,524][Math.floor(i/6)]
 return `<span class="readingArt lenArt ${reverse?'reversed':''}" role="img" aria-label="${name}" style="background-position:${x/435*100}% ${y/540*100}%"></span>`
}
function readCard(run,n){
 const [name,state,link,advice,place,voice]=cardRow(run,n)
 const focus=[
  `你此刻${state}。这份感受值得被看见。${advice}。`,
  `从这张牌的角色视角看，TA ${state}。若要给 TA 留一点回应空间，可以试着这样做：${advice}。`,
  `${link}。牌面给这段链接的练习是，${advice}。`,
  `画面落在${place}。这里象征一种“${state}”的心境。它提供的是想象中的场景，无法判断现实位置。`,
  `「${voice}」这句话里的 TA ${state}。放在你们之间看，${link}。`
 ]
 const meaning=run.spread?focus[n]:`这张牌里的角色${state}。放在关系里，${link}。可以试着${advice}。`
 return `<section-card id="reading${n}"><div class="readingTop">${cardArt(run.deck,run.cards[n],isReversed(run,n))}<div><small>${run.spread?spreadNames[n]:'第 '+(n+1)+' 张'}</small><b>${name}</b><span class="${isReversed(run,n)?'reverseLabel':''}">${run.deck?'No. '+(run.cards[n]+1)+'　':''}${orientation(run,n)}</span></div></div><p>${meaning}</p></section-card>`
}
function fullReading(run){
 const rows=run.cards.map((_,n)=>cardRow(run,n))
 const [a,b,c,d,e]=rows
 const summary=run.spread?
 `你${a[1]}，而 TA ${b[1]}。把两张状态牌放在一起看，中间的「${c[0]}」点出了相处的关键：${c[2]}。如果把「${d[0]}」当成相遇的背景，想象 TA 在${d[4]}说出「${e[5]}」，你最想回应哪一句？可以从这一步开始：${c[3]}。`:
 rows.length===1?`「${a[0]}」的画面可以想象成${a[4]}。试着把自己放进去，感受一下此刻最想改变的是什么。`:
 `从「${a[0]}」出发，起初的心情是${a[1]}。${rows.slice(1,-1).map(r=>`「${r[0]}」又提示，${r[2]}。`).join('')}最后的「${rows.at(-1)[0]}」把注意力带回现实：${rows.at(-1)[3]}。`
 return `<div class="interpretation"><h3>逐牌解读</h3>${rows.map((_,n)=>readCard(run,n)).join('')}<section-card><h3>${run.spread?'五张牌合读':'整体解读'}</h3><p>${summary}</p></section-card>
 ${run.spread?'':`<section-card class="monologue"><h3>换成我的口吻</h3>${rows.map((r,i)=>`<p>${i===0?'我在'+r[4]+'。':''}${r[5]}</p>`).join('')}</section-card>`}
 <small>以上是牌面联想与虚构独白，供自我探索。</small></div>`
}
function readingBoard(run){
 const cells=Array(run.spread?9:run.count).fill(-1)
 if(run.spread)spreadXY.forEach(([x,y],i)=>cells[run.byRow?(x-1)*3+y-1:(y-1)*3+x-1]=i)
 else cells.forEach((_,i)=>cells[i]=i)
 return `<div class="readingBoard ${run.spread?'nine':'freeCards'}">${cells.map(i=>{
  if(i<0)return '<div class="emptyCell">✧</div>'
  const taken=run.cards[i]!=null
  const title=run.spread?spreadNames[i]:'第 '+(i+1)+' 张'
  return `<button class="slot ${i===run.cards.length?'nextSlot':''}" data-slot="${i}" aria-label="${taken?title+' · '+drawLabel(run,i):title}" ${i>run.cards.length?'disabled':''}>${taken?cardArt(run.deck,run.cards[i],isReversed(run,i)):`<span class="cardBack"><i>✧</i>${i+1}<i>✧</i></span>`}<small class="${isReversed(run,i)?'reverseLabel':''}">${taken?drawLabel(run,i):run.spread?['梦女状态','梦角状态','链接状态','TA 在哪里','第一句话'][i]:title}</small></button>`
 }).join('')}</div>`
}
function oracle(){
 const body=shell('占卜','home','<button id="pastReadings" aria-label="占卜记录">'+pen('day')+'</button>')
 let config=get('oraclePrefs',{deck:0,spread:true,byRow:false,free:1})
 let run=get('oracleRun',null),past=false
 function create(){return {...config,cards:[],reversed:[],count:config.spread?5:config.free}}
 if(!run)run=create()
 function render(){
  const complete=run.cards.length===run.count,empty=!run.cards.length
  body.innerHTML=`<div class="oracleSheet">
   <div class="oracleHead"><i>✧</i> ${deckName[run.deck]} · ${decks[run.deck].length} 张 <i>✧</i></div>
   ${empty?`<div class="readingChoice"><button data-deck="0" aria-pressed="${!run.deck}">韦特塔罗 78</button><button data-deck="1" aria-pressed="${!!run.deck}">雷诺曼 36</button></div>
   <div class="readingChoice"><button data-mode="1" aria-pressed="${run.spread}">九宫格 · 五张</button><button data-mode="0" aria-pressed="${!run.spread}">无牌阵</button></div>
   <div class="orientOptions"><label class="readOption">${run.spread?`坐标顺序<select id="gridOrder">${options([[0,'先列后行 · 横纵'],[1,'先行后列 · 行列']],+run.byRow)}</select>`:`抽取张数<select id="freeCount">${options([1,2,3,4,5].map(n=>[n,n+' 张']),run.count)}</select>`}</label><label class="directionSwitch"><input type="checkbox" id="reverseMode" ${allowsReverse(run)?'checked':''}>${run.deck?'自选正逆位':'随机正逆位'}</label></div>`:
   `<div class="oracleMeta">${run.spread?'九宫格 · 五张':'无牌阵'}　${run.cards.length} / ${run.count}　${run.time?stamp(run.time):''}</div>`}
   ${readingBoard(run)}
   ${complete?fullReading(run):`<p class="readingHint">${run.spread?`第 ${run.cards.length+1} 张　(${spreadXY[run.cards.length].join(', ')})　${spreadNames[run.cards.length]}`:'抽完后将按顺序解读，并转换成第一人称。'}</p>
   <button id="takeCard">${empty?'洗牌，抽第一张':'抽下一张'}</button>${run.count-run.cards.length>1?'<button id="takeRest">一次抽完</button>':''}`}
   ${!empty?' <button id="clearRun">'+(past?'回到本次占卜':complete?'重新占卜':'重新选牌')+'</button>':''}
   <div class="deckNote">${allowsReverse(run)?(run.deck?'雷诺曼自选玩法 · ':'')+'每张独立抽取，正位和逆位各 50%':(run.deck?'雷诺曼 · 不分方向':'韦特塔罗 · 仅正位')}<br>随机不放回 · 最近 20 次结果保存在本机</div></div>`
  }
 function pick(all){
  if(run.cards.length===run.count)return
  const left=decks[run.deck].map((_,i)=>i).filter(i=>!run.cards.includes(i))
  run.reversed??=Array(run.cards.length).fill(false)
  do{
   run.cards.push(left.splice(Math.floor(Math.random()*left.length),1)[0])
   run.reversed.push(allowsReverse(run)&&Math.random()<.5)
  }while(all&&run.cards.length<run.count)
  if(run.cards.length===run.count){
   run.time=Date.now()
   save('readingHistory',[run,...get('readingHistory',[])].slice(0,20))
  }
  save('oracleRun',run)
  render()
  body.querySelector('.slot img,.slot .lenArt')?.closest('.readingBoard')?.scrollIntoView({block:'nearest'})
 }
 function update(changes){
  config={...config,...changes}
  save('oraclePrefs',config)
  run=create();render()
 }
 body.onchange=e=>{
  if(e.target.id==='reverseMode')update({[run.deck?'lenReverse':'tarotReverse']:e.target.checked})
  if(e.target.id==='gridOrder')update({byRow:!!+e.target.value})
  if(e.target.id==='freeCount')update({free:+e.target.value})
 }
 body.onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  const {deck,mode,slot,record}=b.dataset
  if(deck!=null)return update({deck:+deck})
  if(mode!=null)return update({spread:!!+mode})
  if(record!=null){
   run=get('readingHistory',[])[+record];past=true;render();body.scrollTop=0;return
  }
  if(b.id==='takeRest'||b.id==='takeCard'||+slot===run.cards.length)return pick(b.id==='takeRest')
  if(slot!=null){
   if($('reading'+slot))$('reading'+slot).scrollIntoView({block:'center',behavior:'smooth'})
   else toast(spreadNames[slot]||'第 '+(+slot+1)+' 张')
  }
  if(b.id==='clearRun'){
   if(!past)save('oracleRun',null)
   run=get('oracleRun',null)||create();past=false;render();body.scrollTop=0
  }
 }
 on('pastReadings',()=>{
  const list=get('readingHistory',[])
  body.innerHTML=`<div class="oracleSheet"><h3>占卜记录</h3>${list.map((r,i)=>`<button class="pastReading" data-record="${i}"><small>${stamp(r.time)}　${deckName[r.deck]} · ${r.spread?'九宫格':'无牌阵'}</small>${r.cards.map((_,n)=>drawLabel(r,n)).join(' · ')}</button>`).join('')||'<p>完成抽牌后，结果会留在这里。</p>'}<button data-go="oracle" id="backRead">回到占卜</button></div>`
  body.scrollTop=0
 })
 render()
}
features.oracle=oracle
