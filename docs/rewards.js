(() => {
'use strict';

// Wallet data belongs to the server. The desk only displays confirmed balances.
const menu=[
  {id:'tea',name:'유자차',price:5,xp:0,title:'새싹 여행자',tint:'#ffe5b4',
    mark:'M12 20V9Q5 10 5 4Q12 3 12 9M12 15Q12 7 20 7Q20 15 12 15M8 20H16'},
  {id:'latte',name:'달빛 라테',price:10,xp:60,title:'등불지기',tint:'#f9d8c9',
    mark:'M9 6V5A3 3 0 0 1 15 5V6M6 6H18L16 9L18 18H6L8 9ZM8 9H16M8 21H16M12 12V15'},
  {id:'soda',name:'은하 소다',price:15,xp:150,title:'별길 탐험가',tint:'#bfe7e6',
    mark:'M12 2L15 9L22 10L17 15L18 22L12 18L6 22L7 15L2 10L9 9Z'},
  {id:'cocoa',name:'별밤 코코아',price:25,xp:300,title:'달빛 항해사',tint:'#e5d7fb',
    mark:'M21 14A10 10 0 0 1 10 2A10 10 0 1 0 21 14ZM17 3V9M14 6H20'},
  {id:'milky',name:'별고래 우유',price:40,xp:450,title:'고래의 벗',tint:'#c6dff8',
    mark:'M3 15Q3 7 10 9Q18 14 19 7L16 4L20 5L22 3Q23 8 21 9Q20 20 12 20Q4 20 3 15ZM8 13H8.2M10 6Q10 3 7 3M12 6L14 4'}
];
const units={routes:'조수의 군도',wall:'살아 있는 여백',merge:'두 물길의 축제',dp:'기억의 천문대'};
const tasks=[['read','HTML 자료 읽기',15,5],['solve','실습 해결',60,20],['mission','과제 미션 완료',40,15]];
const drink=id=>menu.find(item=>item.id===id);
const level=xp=>menu.filter(item=>xp>=item.xp).length;
const amount=n=>Number.isSafeInteger(n)&&n>0?n:0;
const fmt=n=>n.toLocaleString('ko-KR');
const symbol=i=>`<svg class="rw-symbol" viewBox="0 0 24 24" aria-hidden="true"><path d="${menu[i].mark}"/></svg>`;
const coin='<svg class="rw-coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#ffd476" stroke="#995329"/><circle cx="12" cy="12" r="8.5" fill="#f6b544" stroke="#ffe699"/><path d="M12 4L14 10 19 12 14 14 12 20 10 14 5 12 10 10Z" fill="#915125"/></svg>';
window.cafeDrinkLabel=id=>drink(id)?.name||'';

// Fixed SVG paths only. Guest names are rendered separately as text nodes.
const illustrations={
  tea:`
    <path d="M120 60Q158 46 150 75Q145 89 124 90L125 80Q145 76 141 65L126 69" fill="#fff4d3"/>
    <path d="M38 55Q38 107 84 107Q130 109 131 55" fill="#fffbef"/>
    <path d="M44 68Q56 99 94 101Q51 110 44 68" fill="#f5c368" stroke="none"/>
    <ellipse cx="84.5" cy="55" rx="46.5" ry="14" fill="#fff8e9"/>
    <ellipse cx="84.5" cy="56" rx="40" ry="10" fill="#e79721" stroke="#ad501d"/>
    <g transform="translate(106,48) rotate(-25)">
      <path d="M-20 0A20 20 0 0 1 20 0Z" fill="#ffd03f"/>
      <path d="M-16 -2A16 16 0 0 1 16 -2ZM0 -2V-17M0 -2L-11 -13M0 -2L12 -13" fill="#ffb336" stroke="#fff9bb"/>
    </g>
    <path d="M71 55Q51 55 52 43Q67 41 71 55ZM72 55Q70 42 83 41Q85 51 72 55Z" fill="#8ea157"/>
    <path d="M61 61Q70 64 85 61" stroke="#ffeb8f"/>
    <path d="M83 76L86 83 93 86 86 89 83 96 80 89 73 86 80 83Z" fill="#ffbb3b" stroke="#b57034"/>
    <path class="rw-steam" d="M64 38Q53 31 65 21M77 34Q84 28 77 18" stroke="#fff" stroke-width="4"/> `,
  latte:`
    <path d="M48 57Q18 41 21 68Q23 85 49 87L49 77Q30 74 30 62Q31 58 46 67" fill="#3e847a"/>
    <path d="M42 52Q41 93 75 105H106Q134 94 138 52" fill="#286266"/>
    <path d="M49 65Q58 94 82 98L91 98Q61 85 61 68" fill="#63968a" stroke="none"/>
    <path d="M50 78Q88 95 131 78" stroke="#dfa968"/>
    <ellipse cx="90" cy="52" rx="48" ry="19" fill="#f8efd6"/>
    <ellipse cx="90" cy="52" rx="42" ry="14" fill="#b76a3d" stroke="#e5aa6d"/>
    <path d="M90 63Q53 51 71 44Q81 41 90 48Q100 40 110 44Q128 51 90 63Z" fill="#fff4ce" stroke="none"/>
    <path d="M68 48Q78 54 88 55Q75 47 86 47Q90 48 90 54Q99 45 103 49Q105 51 94 56L112 48Q102 59 91 59" stroke="#b1673d" stroke-width="2"/>
    <path class="rw-steam" d="M91 28Q84 24 92 14M104 30Q112 22 104 17" stroke="#fffcdf" stroke-width="4"/>`,
  soda:`
    <path d="M102 67L122 14H137" stroke="#653879" stroke-width="8"/><path d="M102 67L122 14H137" stroke="#ff85a8" stroke-width="4"/>
    <path d="M54 33H126L114 107Q90 114 66 107Z" fill="#f2ffff" fill-opacity=".7"/>
    <path d="M60 48Q80 56 120 47L110 103Q90 109 70 103Z" fill="url(#rw-soda)" stroke="none"/>
    <ellipse cx="90" cy="35" rx="36" ry="8" fill="#b0fdee" fill-opacity=".55"/>
    <g stroke="#e5fff8" stroke-width="2" fill="#c3f9ff" fill-opacity=".58">
      <path d="M68 33L85 29L88 45L72 49ZM91 43L108 37L113 50L96 55ZM78 59L91 54L95 67L82 72Z"/>
      <circle cx="77" cy="83" r="3"/><circle cx="90" cy="92" r="2"/><circle cx="102" cy="64" r="3"/>
    </g>
    <path d="M99 72L102 79L109 82L102 85L99 92L95 85L88 82L95 79Z" fill="#ffeb86" stroke="none"/>
    <circle cx="65" cy="26" r="10" fill="#fa736b"/><path d="M65 24Q63 11 74 7" stroke="#468354"/>
    <path d="M64 54L69 83" stroke="white" stroke-width="4"/>`,
  cocoa:`
    <path d="M124 56Q154 43 154 67Q155 89 125 90L126 79Q143 77 144 66Q144 60 126 67" fill="#b94742"/>
    <path d="M46 47H130L126 94Q125 108 89 108Q50 108 50 94Z" fill="#b84643"/>
    <path d="M57 59L60 90Q62 98 76 98" stroke="#f28664" stroke-width="5"/>
    <ellipse cx="88" cy="47" rx="42" ry="12" fill="#fff1cb"/>
    <ellipse cx="88" cy="48" rx="37" ry="8" fill="#6c321e"/>
    <path d="M56 47Q50 34 69 32Q65 25 81 23Q91 20 87 13Q104 14 106 29Q123 29 119 43Q104 53 56 47Z" fill="#fff9e4"/>
    <path d="M68 33Q101 39 106 28M59 39Q73 49 97 39" stroke="#c67743" stroke-width="3"/>
    <path d="M83 22L70 4L60 13L72 29" fill="#8d482b"/>
    <g fill="#ffda84" stroke="none"><path d="M88 66L92 76L103 77L95 85L97 96L88 90L78 96L81 85L73 77L84 76Z"/><circle cx="68" cy="77" r="2"/><circle cx="108" cy="77" r="2"/></g>`,
  milky:`
    <path d="M69 26V38Q55 49 55 61V99Q55 110 90 110Q125 110 125 99V61Q125 49 111 38V26" fill="#ecfaff"/>
    <path d="M60 59Q83 47 120 58V98Q105 112 60 100Z" fill="url(#rw-milky)" stroke="none"/>
    <path d="M66 16Q89 11 114 16V27H66Z" fill="#ecc171"/>
    <path d="M73 18V23M80 18V23M87 18V23M94 18V23M101 18V23M108 18V23" stroke="#a1562c" stroke-width="2"/>
    <path d="M71 39Q100 47 111 35L118 39L107 47L119 55L107 56L99 46L70 46Z" fill="#e26557"/>
    <path d="M69 82Q68 67 82 69Q103 80 106 68L99 62L109 64L115 58Q119 80 96 88Q82 94 69 82Z" fill="#343e83" stroke="#292546"/>
    <path d="M72 82Q82 90 96 84" stroke="#ffe2a3"/><circle cx="78" cy="77" r="2" fill="#fff9c6" stroke="none"/>
    <path d="M80 63L74 59M84 63L88 58M64 61V85" stroke="white" stroke-width="4"/>`
};
function cup(item){
  return `<svg viewBox="0 0 180 132" class="rw-cup" aria-hidden="true">
    <defs><linearGradient id="rw-${item.id}" x2="0%" y2="100%"><stop stop-color="${item.id==='soda'?'#3cdbce':'#fff6d4'}"/><stop offset="1" stop-color="${item.id==='soda'?'#4f58c7':'#9e93e4'}"/></linearGradient></defs>
    <ellipse cx="91" cy="116" rx="62" ry="9" fill="#581b29" opacity=".13"/>
    <g fill="none" stroke="#512e32" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5">
      <ellipse cx="90" cy="105" rx="62" ry="13" fill="#fff7db"/><ellipse cx="90" cy="105" rx="44" ry="8" stroke="#cea663" stroke-width="1.8"/>
      ${illustrations[item.id]}
    </g>
    <path fill="#fffbe2" d="M32 18L35 27L43 30L35 33L32 42L29 33L21 30L29 27ZM148 36L150 42L156 44L150 46L148 52L146 46L140 44L146 42Z"/>
  </svg>`;
}

window.initRewards=({send,people,getMe,pause,announce})=>{
  const trigger=document.getElementById('rewards');
  const dialog=document.createElement('dialog');
  dialog.id='rewardBook';
  dialog.setAttribute('aria-labelledby','rw-title');
  dialog.innerHTML=`<div class="rw-head">
      <div class="rw-top"><h2 id="rw-title">등불 카페 보상</h2><button data-action="close" aria-label="보상 창 닫기">×</button></div>
      <div class="rw-meter"></div>
      <div class="rw-glitter" aria-hidden="true">${Array.from({length:11},(_,i)=>'<i style="--rw-i:'+i+'">✦</i>').join('')}</div>
    </div>
    <nav class="rw-nav" aria-label="보상 메뉴"><button data-tab="menu">음료 주문</button><button data-tab="awards">획득 기록</button><button data-tab="rank">실시간 순위</button></nav>
    <div class="rw-notice" role="status" aria-live="polite"></div>
    <div class="rw-content" tabindex="-1"></div>`;
  document.body.append(dialog);
  const find=selector=>dialog.querySelector(selector);
  const panel=find('.rw-content'), notice=find('.rw-notice');
  // The cafe HUD is inert behind showModal(). Keep live feedback in the active dialog.
  const banner=document.createElement('div');
  banner.className='rw-banner';
  banner.setAttribute('role','status');
  banner.setAttribute('aria-live','polite');
  banner.setAttribute('aria-atomic','true');
  let tab='menu', wallet=null, waiting='', timer, bannerTimer;
  function message(text){
    notice.textContent=text;
    clearTimeout(bannerTimer);
    banner.textContent='';
    if(!text)return;
    const host=document.activeElement?.closest('dialog[open]')||document.querySelector('dialog[open]');
    if(dialog.open&&(!host||host===dialog))return;
    if(!host)return announce(text);
    if(banner.parentNode!==host)host.append(banner);
    // Mount the empty live region before updating it so readers can announce the change.
    bannerTimer=setTimeout(()=>{
      if(!host.open)return announce(text);
      banner.textContent=text;
      bannerTimer=setTimeout(()=>{banner.textContent=''},4300);
    },40);
  }
  function flash(){
    const el=find('.rw-glitter');
    el.classList.remove('celebrate');void el.offsetWidth;el.classList.add('celebrate');
  }
  function header(){
    const xp=wallet?.xp||0, balance=wallet?.coins||0, lv=level(xp);
    const here=menu[lv-1], next=menu[lv];
    const percent=next?100*(xp-here.xp)/(next.xp-here.xp):100;
    document.getElementById('rankLevel').textContent='Lv.'+lv;
    document.getElementById('balance').textContent=wallet?fmt(balance):'–';
    trigger.setAttribute('aria-label',wallet?'레벨 '+lv+' · '+balance+'코인 · 음료 주문과 순위':'보상과 음료 주문');
    find('.rw-meter').innerHTML=`<span class="rw-crest">${symbol(lv-1)}</span>
      <div class="rw-xp"><div><b>Lv.${lv}　${here.title}</b><small>${fmt(xp)}${next?' / '+next.xp:''} XP</small></div>
      <div class="rw-track" role="progressbar" aria-label="레벨 진행도" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.floor(percent)}"><i style="width:${percent}%"></i></div>
      <small>${next?next.title+'까지 '+(next.xp-xp)+' XP':'최고 레벨에 도달했어요.'}</small></div>
      <strong class="rw-wallet">${coin}${fmt(balance)}<small>코인</small></strong>`;
  }
  function catalog(){
    const mine=drink(wallet.drink);
    panel.innerHTML=`<p class="rw-lead">${mine?'지금 마시는 음료는 <b>'+mine.name+'</b>예요. 다른 음료를 주문하면 바뀝니다.':'음료를 주문하면 캐릭터 이름 옆에 표시돼요.'}</p>
      <div class="rw-cards">${menu.map((item,i)=>{
        const locked=wallet.xp<item.xp, short=item.price-wallet.coins, held=item.id===mine?.id;
        const caption=waiting===item.id?'주문 중…':held?'마시는 중':locked?'Lv.'+(i+1)+'에 열림':short>0?short+'코인 부족':'주문하기';
        return `<article class="rw-card ${held?'held':''}" style="--rw-tint:${item.tint}">
          <div class="rw-picture">${cup(item)}</div>
          <h3>${item.name}</h3><span class="rw-price">${coin}${item.price}코인</span>
          <button type="button" data-buy="${item.id}" aria-label="${item.name} ${item.price}코인 ${caption}" ${waiting||held||locked||short>0?'disabled':''}>${caption}</button>
        </article>`;
      }).join('')}</div>
      <p class="rw-hint">의자에 앉아 공부하면 5분마다 5 XP와 2코인을 받아요. 음료를 주문해도 XP는 그대로예요.</p>`;
  }
  function awards(){
    const unlocked=level(wallet.xp);
    const rows=Object.entries(units).map(([key,name])=>
      '<tr><th scope="row">'+name+'</th>'+tasks.map(([kind])=>wallet.earned.has(kind+':'+key)?
        '<td class="rw-earned"><span aria-hidden="true">✦</span> 획득</td>':'<td>미획득</td>').join('')+'</tr>').join('');
    panel.innerHTML=`<h3>레벨별 누적 XP와 새 음료</h3>
      <ol class="rw-levels">${menu.map((item,i)=>`<li class="${i<unlocked?'reached':''}" ${i+1===unlocked?'aria-current="step"':''}>
        ${symbol(i)}<b>Lv.${i+1} · ${item.xp} XP</b><span>${item.title}</span><small>${item.name}</small></li>`).join('')}</ol>
      <h3>섬별 첫 보상</h3>
      <p class="rw-hint">각 섬에서 항목마다 한 번씩 받아요. 의자에 앉아 공부하면 별도로 5분마다 5 XP와 2코인을 받아요.</p>
      <table class="rw-table"><thead><tr><th scope="col">학습 섬</th>${tasks.map(([,label,xp,c])=>'<th scope="col">'+label+'<small>'+xp+' XP · '+c+'코인</small></th>').join('')}</tr></thead><tbody>${rows}</tbody></table>`;
  }
  function ranking(){
    const players=Array.from(people.values()).sort((a,b)=>amount(b.xp)-amount(a.xp)||String(a.name).localeCompare(String(b.name),'ko'));
    const me=getMe()?.id;
    const list=document.createElement('ol');
    list.className='rw-ranks';
    let position=0,mine=0;
    for(const [i,p] of players.entries()){
      const xp=amount(p.xp), lv=level(xp);
      if(!i||xp!==amount(players[i-1].xp))position=i+1;
      if(p.id===me)mine=position;
      const row=document.createElement('li');
      row.className=p.id===me?'rw-self':'';
      row.innerHTML=`<span class="rw-number">${position}위</span>${symbol(lv-1)}
        <div><b></b><small>Lv.${lv} · ${menu[lv-1].title}${p.seat?' · 공부 중':''}</small></div>
        <span class="rw-order">${window.cafeDrinkLabel(p.drink)}</span><strong>${fmt(xp)} XP</strong>`;
      row.querySelector('b').textContent=p.name+(p.id===me?' (나)':'');
      list.append(row);
    }
    panel.innerHTML=`<h3>접속 중 ${players.length}명${mine?'　·　내 순위 '+mine+'위':''}</h3>
      <p class="rw-hint">지금 이 방의 두 카페와 섬에 있는 친구들을 XP순으로 보여 줍니다. 같은 XP는 공동 순위예요.</p>
      <p class="rw-hint">XP와 코인은 수업 방마다 따로 쌓여요. 같은 브라우저에 남은 학습 기록이 보여도 다른 방에서 받은 보상은 옮겨지지 않아요.</p>`;
    panel.append(list);
  }
  function render(){
    const scroll=panel.scrollTop, prev=document.activeElement?.dataset?.buy;
    for(const b of dialog.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',String(tab===b.dataset.tab));
    if(!wallet && tab!=='rank')panel.innerHTML='<p class="rw-hint">보상 정보를 기다리고 있어요. 카페 연결 상태를 확인해 주세요.</p>';
    else if(tab==='menu')catalog();
    else if(tab==='awards')awards();
    else ranking();
    panel.scrollTop=scroll;
    if(prev) (find('[data-buy="'+prev+'"]:enabled')||panel).focus({preventScroll:true});
  }
  function clearOrder(){clearTimeout(timer);waiting=''}
  function error(reason){
    const alerts={coins:'코인이 부족해요. 학습을 마치고 다시 주문하세요.',locked:'아직 이 음료의 레벨에 도달하지 않았어요.',reward:'보상을 확인하지 못했어요. 잠시 후 다시 시도하세요.',slow:'잠시 기다렸다 다시 주문해 주세요.'};
    if(!Object.hasOwn(alerts,reason)||(reason==='slow'&&!waiting))return false;
    clearOrder();message(alerts[reason]);
    if(dialog.open)render();
    return true;
  }
  function order(id){
    const item=drink(id);
    if(!wallet||!item||waiting||wallet.drink===id)return;
    if(wallet.xp<item.xp)return error('locked');
    if(wallet.coins<item.price)return error('coins');
    waiting=id;
    if(!send({type:'buy',drink:id})){
      clearOrder();message('카페에 연결한 뒤 다시 주문해 주세요.');return;
    }
    if(!waiting)return;
    timer=setTimeout(()=>{if(waiting===id){clearOrder();message('주문 확인이 늦어지고 있어요. 잔액을 확인해 주세요.');if(dialog.open)render()}},9000);
    message('음료를 준비하고 있어요.');render();
  }
  function update(data) {
    const old=wallet;
    wallet={xp:amount(data.xp),coins:amount(data.coins),earned:new Set(Array.isArray(data.earned)?data.earned:[]),drink:drink(data.drink)?.id||''};
    const bought=waiting && waiting===wallet.drink;
    const leveled=old && level(wallet.xp)>level(old.xp);
    const xp=wallet.xp-(old?.xp??wallet.xp), diff=wallet.coins-(old?.coins??wallet.coins);
    header();
    if(bought)clearOrder();
    if(dialog.open)render();
    if(bought)message(drink(wallet.drink).name+' 주문 완료　·　'+drink(wallet.drink).price+'코인 사용');
    else if(xp>0)message((leveled?'레벨 업! '+menu[level(wallet.xp)-1].title+'　·　':'')+'+'+xp+' XP'+(diff>0?'　+'+diff+'코인':''));
    if(dialog.open && (leveled||bought))flash();
  }
  trigger.onclick=()=>{
    pause();tab='menu';notice.textContent='';
    if(!dialog.open)dialog.showModal();
    panel.scrollTop=0;render();
  };
  dialog.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(b&&!b.disabled){
      if(b.dataset.action==='close')dialog.close();
      else if(b.dataset.tab){tab=b.dataset.tab;panel.scrollTop=0;render()}
      else if(b.dataset.buy)order(b.dataset.buy);
    }else if(e.target===dialog){
      const r=dialog.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
    }
  });
  header();
  return {wallet:update,rank(){if(dialog.open&&tab==='rank')render()},error};
};
})();
