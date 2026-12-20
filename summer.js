const art={
 journalSearch:'<circle cx="25" cy="24" r="14" fill="#d9eaff"/><path d="M35 34l13 13q4 4 0 6l-16-16M17 24q1-6 6-7" /><path fill="#fff" d="M44 8l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/>',
 journalMusic:'<path d="M11 32C9 4 51 3 49 32"/><rect x="8" y="28" width="10" height="18" rx="5" fill="#bbd5ef"/><rect x="42" y="28" width="10" height="18" rx="5" fill="#bbd5ef"/><path d="M32 39V24l6 4"/><ellipse cx="28" cy="40" rx="4" ry="3" fill="#395579"/>',
 chat:'<path fill="#fff" d="M8 43l3-9C-5 14 26 0 39 16C52 35 29 43 18 39Z"/><path fill="#d1e3f9" d="M54 52l-8-4C20 54 16 22 40 22Q61 22 53 42Z"/><path stroke-width="4" d="M16 23h.1m11-1h.1m8 12h.1m10-1h.1"/>',
 mail:'<path fill="#fff" d="M6 17l47-3 2 32-46 2Z"/><path d="M7 18l24 17 21-20M9 47l15-17m30 15L39 30"/><path fill="#d88288" stroke="none" d="M30 38q-17-14-6-15 5 0 6 4 4-8 9-3t-9 14"/>',
 money:'<path fill="#e6edf9" d="M10 21l32-13 3 11m-35 2 43-3 1 31-44 1Z"/><path fill="white" d="M55 28Q32 26 38 39l17-1Z"/><circle cx="43" cy="33" r="1"/><path d="M16 26v18" stroke-dasharray="2 4"/>',
 health:'<path fill="#f3a9af" stroke="#c16a75" d="M30 51C-16 24 17-4 30 20 44-5 77 20 30 51Z"/><path stroke="white" d="M13 30h10l4-7 5 14 4-8h11"/>',
 notes:'<path fill="white" d="M13 12l35-1 1 42-36-1Z"/><path d="M19 8v8m8-8v7m7-7v7m8-8v8M19 25l23-1m-23 9 16-1m-16 9h10"/>',
 cards:'<path fill="#a8c5e9" d="M9 15l27-6 8 36-28 6Z"/><path fill="white" d="M24 8l28 6-8 39-29-7Z"/><path fill="#91b9e8" d="M35 21q0 8 6 10-7 1-10 9 1-9-6-12 8 1 10-7Z"/>',
 album:'<path fill="white" d="M10 9l43 5-6 40-42-5Z"/><path fill="#bbdaf7" d="M15 15l32 4-3 24-33-4Z"/><path fill="white" d="M12 34l12-8 7 10 7-5 6 9v3l-33-4Z"/><circle cx="38" cy="25" r="2"/>',
 theme:'<path fill="white" d="M28 27Q0-5 10 40l19-9M32 27Q62-5 52 40L31 31M28 31Q16 36 18 51m14-19q9 3 11 17"/><circle cx="30" cy="29" r="4" fill="#bfd4f0"/><path d="M18 25l8 4m8 0 8-4"/>',
 list:'<path fill="white" d="M13 14l1-6 12 8 12-1 11-8 1 14C72 60-9 62 12 22Z"/><path d="M20 28v3m20-3v3m-15 5q3 5 5 0 3 5 6 0M3 31l8 2m-7 7 7-2m38-5 8-2m-8 7 8 2"/>',
 lock:'<path d="M18 28V18c0-15 24-15 24 0v9"/><rect x="11" y="24" width="38" height="28" rx="7" fill="white"/><path stroke-width="5" d="M30 36v6"/>',
 settings:'<circle cx="30" cy="30" r="18" fill="#fff"/><circle cx="30" cy="30" r="21" stroke-width="5" stroke-dasharray="5 6"/><circle cx="30" cy="30" r="8"/>',
 wall:'<path fill="white" d="M14 44c-15 0-14-19-2-20 2-18 31-22 34 1 15-3 17 20-1 19Z"/><path d="M20 48l-2 5m14-5-2 5m14-5-2 5"/>'
}
function painted(k,color){
 return `<span style="${color?'background:'+color:''}" class="icon ink ${k==="lock"?"padlock":k}"><svg viewBox="0 0 60 60" stroke="#395579" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" fill="none">${art[k]}</svg></span>`
}
function desktop(){
 const d=new Date(),first=new Date(d.getFullYear(),d.getMonth(),1).getDay()
 const dates=Array.from({length:new Date(d.getFullYear(),d.getMonth()+1,0).getDate()},(_,i)=>`<span class="${i+1===d.getDate()?'now':''}">${i+1}</span>`).join('')
 const since=get('since','')
 const days=Math.round((Date.parse(dateKey())-Date.parse(since))/86400000)+1
 const caption=since?`相识第 ${days} 天`:esc(myName()+' & '+contacts()[0].name)
 page.innerHTML=`<section>
 <div class="grid">
 <div class="month"><strong>${d.toLocaleDateString('en-US',{month:'long'})}</strong><div>${[...'SMTWTFS'].map(t=>'<b>'+t+'</b>').join('')}${'<i></i>'.repeat(first)}${dates}</div></div>
 <button data-go="album" class="print"><img src="${get('snapshot','cats.png')}" alt="更换照片"><em>${esc(get('caption','you & me ♡'))}</em></button>
 ${['mail','cards','money','health'].map(k=>app(k)).join('')}
 <button id="duo" data-go="album"><span>${avatar('me')}<i>♡</i>${avatar('main')}</span><strong>${caption}</strong><small>${since?since.replaceAll('-',' . '):'编辑纪念日'}</small></button>
 ${['notes','album','wall','theme'].map(k=>app(k)).join('')}
 </div>
 <div class="shortcuts"><button id="radioShortcut" data-go="radio">${pen("music")}<span>一起听</span><i>♪</i></button><button data-go="otherPhone">${pen("heart")} TA 的手机</button><button data-go="oracle">✧ 占卜</button></div>
 <div class="dock">${['chat','list','settings','lock'].map(k=>app(k,false)).join('')}</div></section>`
 syncMusic()
 lifeTick()
 lifeBadges()
}
function album(){
 const body=shell('照片与纪念日')
 body.innerHTML=`<label class="photoPick"><img class="square" src="${get('snapshot','cats.png')}" alt="桌面照片">
 <span>${pen("photo")} 更换桌面照片</span><input type="file" id="snap" accept="image/*"></label>
 <label>照片题字<input id="caption" maxlength="18"></label>
 <label>相识日期<input type="date" id="since" max="${dateKey()}" value="${get('since','')}"></label>
 <button class="primary" id="save">保存到桌面</button><button class="row" data-go="me">我的头像和昵称</button><button class="row" id="other">TA 的头像和昵称</button>`
 $('caption').value=get('caption','you & me ♡')
 on('other',()=>{active='main';show('profile')})
 let pic=get('snapshot','cats.png')
 $('snap').onchange=async e=>{
  if(!e.target.files.length)return
  const btn=$('save')
  btn.disabled=true
  try{pic=await thumbnail(e.target.files[0],480);body.querySelector('img').src=pic}
  catch{toast('图片读取失败')}
  finally{btn.disabled=false}
 }
 on('save',()=>{
  if(!$('since').validity.valid)return toast('请选择今天或之前的日期')
  if(save('snapshot',pic)&&save('caption',$('caption').value)&&save('since',$('since').value))show('home')
 })
}
let start
page.addEventListener('touchstart',e=>start=e.touches[0].clientY,{passive:true})
page.addEventListener('touchend',e=>{
 const end=e.changedTouches[0].clientY
 if(start-end<38)return
 if(view==='lock'&&!page.classList.contains('typing'))key('Backspace')
 else if(view!=='lock'&&start>innerHeight-35)show('home')
})
initRadio()
show('lock')
