const $=id=>document.getElementById(id)
const page=$('page')
const prefix='dream-phone:'
const get=(key,fallback)=>JSON.parse(localStorage.getItem(prefix+key)??'null')??fallback
function save(key,value){
  try{localStorage.setItem(prefix+key,JSON.stringify(value));return true}
  catch{toast('本机存储不足，未能保存');return false}
}
let timer
function toast(t){
  clearTimeout(timer)
  $('toast').textContent=t
  timer=setTimeout(()=>$('toast').textContent='',2300)
}
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function tick(){
  const d=new Date()
  $('clock').textContent=d.toTimeString().slice(0,5)
  if($('time')){
    $('time').textContent=$('clock').textContent
    $('date').textContent=d.toLocaleDateString('zh-CN',{month:'long',day:'numeric',weekday:'long'})
  }
}
setInterval(tick,1000)
const wallpapers=['url("sea.png")','linear-gradient(155deg,#464e40,#848d79 55%,#c1bdab)','linear-gradient(145deg,#765549,#ab8072 60%,#d8c5b1)']
const custom=get('photo','')
if(custom)wallpapers[3]='url("'+custom+'")'
wallpapers[4]='url("cosmos.png")'
function paint(){ $('wall').style.backgroundImage=wallpapers[get('wall',0)]||wallpapers[0] }
paint()
let view='',digits='',busy=false
const icons={
  album:['相册','#fff','<rect x="3" y="4" width="18" height="16" rx="2"/>'],
  lock:['锁屏','#575a50','<rect x="5" y="10" width="14" height="12" rx="3" fill="white" stroke="none"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'],
  chat:['微信','#789271','<path d="M12 16H8l-4 2 1-4C-3 6 10-2 16 6l1 2"/><path d="M20 19l1 3-4-2c-10 1-10-12 0-11 7 0 8 7 3 10Z"/><path d="M6 8h.1M11 8h.1m3 5h.1m4 0h.1"/>'],
  mail:['信箱','#ab8c76','<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m3 6 9 7 9-7"/>'],
  money:['记账','#c1a06b','<rect x="2" y="6" width="20" height="15" rx="3"/><path d="M3 7l14-5v4m5 5h-6v5h6"/>'],
  theme:['外观','#948599','<path d="M11 22a10 10 0 1 1 11-11c0 8-11 0-9 7 1 3 0 4-2 4Z"/><circle cx="7" cy="10" r="1"/><circle cx="11" cy="6" r="1"/><circle cx="17" cy="9" r="1"/>'],
  list:['通讯录','#b3a18e','<circle cx="12" cy="8" r="4"/><path d="M4 21a8 7 0 0 1 16 0Z"/>'],
  cards:['字卡库','#999f89','<rect x="7" y="3" width="13" height="17" rx="2" transform="rotate(10 14 12)"/><path d="M4 6L2 20l10 2m-2-12h7m-7 4h4"/>'],
  wall:['壁纸','#737e72','<rect x="2" y="3" width="20" height="18" rx="4"/><circle cx="8" cy="9" r="2"/><path d="m3 18 6-5 3 3 5-6 5 6"/>'],
  settings:['设置','#99968c','<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="10" stroke-dasharray="2 2"/>'],
  notes:['备忘录','#c8ad83','<rect x="4" y="2" width="16" height="20" rx="3"/><path d="M8 8h8m-8 4h8m-8 4h5"/>'],
  health:['健康','#bb8d7d','<path fill="white" stroke="none" d="M12 21C-9 7 7-2 12 6c5-8 21 1 0 15"/>']
}
const svg=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[k][2]}</svg>`
const icon=k=>tile(k,get('icon-'+k,{}))
const app=(k,label=true)=>`<button aria-label="${icons[k][0]}" data-go="${k}">${icon(k)}${label?icons[k][0]:''}</button>`
function key(k){
  if(view!=='lock'||busy)return
  if(k==='Backspace')digits=digits.slice(0,-1)
  else if(/^\d$/.test(k))digits+=k
  else return
  page.classList.add('typing')
  $('prompt').textContent='输入密码'
  Array.from($('dots').children).forEach((el,i)=>el.classList.toggle('on',i<digits.length))
  if(digits.length===4){
    busy=true
    setTimeout(()=>{
      busy=false
      if(digits===get('pin','0520'))return show('home')
      digits=''
      key('Backspace')
      $('prompt').textContent='密码错误，请重试'
      $('dots').animate([-9,9,-6,6,0].map(x=>({transform:'translateX('+x+'px)'})),260)
    },170)
  }
}
document.onkeydown=e=>key(e.key)
$('bar').onclick=()=>{if(view==='lock')key('Backspace');else show('home')}
page.onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  const {go,key:k,bg}=b.dataset
  if(go)show(go)
  if(k)key(k)
  if(bg&&save('wall',+bg)){paint();show('home')}
}
const deck=()=>get('cards',['我在，慢慢说。','刚才也在想你。','今天有没有遇到开心的事？','好想隔着屏幕抱抱你。','今晚的月亮很好看，想和你一起看。','再陪我聊一会儿吧。'])
function show(next){
  if(view==='radio')$('musicParking').append($('musicDeck'))
  if(next==='radio'&&view!=='radio')musicBack=view==='room'?'room':'home'
  view=next
  syncMusic()
  page.className=next
  $('screen').dataset.view=next
  page.scrollTop=0
  toast('')
  $('screen').className=['home','lock'].includes(view)?'':'light'
  if(view==='lock'){
    digits=''
    page.innerHTML=`<div class="lock"><button id="wake" aria-label="打开密码键盘"><span>上滑解锁</span></button>${svg('lock')}<div id="date"></div><div id="time"></div><div id="prompt">输入密码</div><div id="dots">${'<i></i>'.repeat(4)}</div>
    <div class="keys">${['','ABC','DEF','GHI','JKL','MNO','PQRS','TUV','WXYZ',null].map((a,i)=>`<button data-key="${(i+1)%10}">${(i+1)%10}${a===null?'':'<small>'+(a||'&nbsp;')+'</small>'}</button>`).join('')}</div>
    <div class="actions"><button id="hint">密码提示</button><button data-key="Backspace">删除</button></div></div>`
    $('wake').onclick=()=>key('Backspace')
    $('hint').onclick=()=>toast(get('pin','0520')==='0520'?'初始密码为 0520':'请输入你设置的四位密码')
    return tick()
  }
  if(view==='home'){
    desktop()
    return tick()
  }
  if(features[view])return features[view]()
  shell(icons[view][0])
  const body=$('body')
  if(view==='settings'){
    body.innerHTML=`<label for="name">TA 的名字</label><input id="name" maxlength="24" value=""><label for="pin">新密码（留空保留原密码）</label><input id="pin" type="password" inputmode="numeric" maxlength="4" placeholder="四位数字"><button class="primary" id="save">保存</button><button class="row" id="full">浏览器全屏</button><button class="row" data-go="theme">${painted("theme")}应用颜色与图标</button><button class="row" data-go="wall">${painted("wall")}更换壁纸</button><button class="row" data-go="lock">${painted("lock")}立即锁屏</button><p>数据只保存在此浏览器。密码仅用于锁屏，没有加密功能，请勿使用真实手机密码。</p>`
    const full=$('full')
    if(!document.fullscreenEnabled)full.remove()
    else {
      const update=()=>full.textContent=document.fullscreenElement?'退出浏览器全屏':'进入浏览器全屏'
      update()
      document.onfullscreenchange=update
      full.onclick=async()=>{
        try{
          if(document.fullscreenElement)await document.exitFullscreen()
          else await document.documentElement.requestFullscreen()
        }catch{toast('当前浏览器无法切换全屏')}
      }
    }
    $('name').value=get('name','心上人')
    $('save').onclick=()=>{
      const pin=$('pin').value
      if(pin&&!/^\d{4}$/.test(pin))return toast('密码需要四位数字')
      if(save('name',$('name').value.trim()||'心上人')&&(!pin||save('pin',pin)))show('home')
    }
  }else if(view==='wall'){
    body.innerHTML=wallpapers.map((w,i)=>`<button aria-label="壁纸 ${i+1}" data-bg="${i}" class="sample ${i===get('wall',0)?'selected':''}"></button>`).join('')+'<input hidden type="file" id="file" accept="image/*"><button id="upload" class="primary">从相册选择</button><p>轻点图片即可同时更换锁屏和桌面壁纸。</p>'
    body.querySelectorAll('.sample').forEach((b,i)=>b.style.backgroundImage=wallpapers[b.dataset.bg])
    $('upload').onclick=()=>$('file').click()
    $('file').onchange=async e=>{
      const f=e.target.files[0]
      if(!f)return
      try{
        const img=await createImageBitmap(f)
        const canvas=document.createElement('canvas')
        const ratio=Math.min(1,1800/Math.max(img.width,img.height))
        canvas.width=img.width*ratio
        canvas.height=img.height*ratio
        canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height)
        img.close()
        const url=canvas.toDataURL('image/jpeg',.86)
        if(view==='wall'&&save('photo',url)&&save('wall',3)){
          wallpapers[3]='url("'+url+'")'
          paint()
          show('home')
        }
      }catch{toast('无法读取图片，请换一张')}
    }
  }else{
    body.innerHTML=`<div class="notepaper"><div>${pen('write')} ${dateKey().replaceAll('-',' . ')}</div><textarea id="edit" placeholder="写下想留给自己的话…"></textarea></div><button id="save" class="primary">保存备忘录</button>`
    $('edit').value=get('notes','')
    $('save').onclick=()=>{if(save('notes',$('edit').value))show('home')}
  }
}
