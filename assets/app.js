(function(){
  var KEY='mdl-course-progress-v1', OKEY='mdl-owner-v1', ROOT=window.SITE_ROOT||'';
  function load(){try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return{}}}
  function save(d){try{localStorage.setItem(KEY,JSON.stringify(d))}catch(e){}}
  var b=document.getElementById('burger'),nav=document.getElementById('nav');
  if(b){b.addEventListener('click',function(){var o=nav.classList.toggle('open');b.setAttribute('aria-expanded',o)})}
  var data=load();
  function weekDone(n){var a=data[n];return a&&a.total&&a.checked&&a.checked.length>=a.total}

  /* ---- 週頁檢核 ---- */
  var wp=document.getElementById('weekpage');
  if(wp){
    var n=wp.dataset.week,total=+wp.dataset.total;
    var boxes=[].slice.call(wp.querySelectorAll('.cl input'));
    var rec=data[n]||{total:total,checked:[]};rec.total=total;
    boxes.forEach(function(c){c.checked=rec.checked.indexOf(+c.dataset.i)>-1});
    function upd(){
      rec.checked=boxes.filter(function(c){return c.checked}).map(function(c){return +c.dataset.i});
      data[n]=rec;save(data);
      document.getElementById('pfill').style.width=(rec.checked.length/total*100)+'%';
      document.getElementById('ptxt').textContent=rec.checked.length+' / '+total+' 完成'+(rec.checked.length===total?' 🎉':'');
    }
    boxes.forEach(function(c){c.addEventListener('change',upd)});
    document.getElementById('reset').addEventListener('click',function(){boxes.forEach(function(c){c.checked=false});upd()});
    upd();
  }
  var done=0;
  [].forEach.call(document.querySelectorAll('[data-week]'),function(el){
    if(el.id==='weekpage')return;
    if(weekDone(el.dataset.week)){el.classList.add('done');if(el.classList.contains('dot'))done++}
  });
  var ring=document.getElementById('ring');
  if(ring){
    var pct=Math.round(done/16*100);
    ring.style.setProperty('--p',pct);
    document.getElementById('ringtxt').textContent=pct+'%';
    document.getElementById('ringsub').textContent='已完成 '+done+' / 16 次上課';
  }
  var grid=document.getElementById('wkgrid');
  if(grid){
    var f='all',q='',cards=[].slice.call(grid.children);
    function apply(){
      var shown=0;
      cards.forEach(function(c){
        var ok=(f==='all'||c.dataset.stage===f)&&(!q||c.dataset.text.indexOf(q)>-1||('第'+c.dataset.week+'週').indexOf(q)>-1);
        c.hidden=!ok;if(ok)shown++;
      });
      document.getElementById('count').textContent='顯示 '+shown+' 週';
      document.getElementById('empty').hidden=shown>0;
    }
    [].forEach.call(document.querySelectorAll('.f'),function(btn){
      btn.addEventListener('click',function(){
        document.querySelectorAll('.f').forEach(function(x){x.classList.remove('on')});
        btn.classList.add('on');f=btn.dataset.f;apply();
      });
    });
    document.getElementById('q').addEventListener('input',function(e){q=e.target.value.trim().toLowerCase();apply()});
  }

  /* ---- 範本顯示／隱藏（學生端） ---- */
  var MDL=window.MDL=window.MDL||{};
  MDL.root=ROOT;
  MDL.lockEl=function(a){
    var s=document.createElement('span');
    s.className=a.className+' locked';s.setAttribute('aria-disabled','true');s.textContent='🔒 尚未開放';
    s.dataset.lockedKey=a.dataset.release;
    a.parentNode.replaceChild(s,a);
    var f=s.closest('.file');if(f)f.classList.add('is-locked');
  };
  MDL.gate=function(items){
    [].forEach.call(document.querySelectorAll('a[data-release]'),function(a){
      if(items[a.dataset.release]!==true)MDL.lockEl(a);
    });
    document.documentElement.classList.add('gated');
  };
  var hasOwner=false;
  try{hasOwner=!!localStorage.getItem(OKEY)}catch(e){}
  function loadOwner(items){
    var s=document.createElement('script');s.src=ROOT+'assets/owner.js';
    s.onload=function(){window.MDLOwner.init(items)};
    s.onerror=function(){MDL.gate(items)};
    document.body.appendChild(s);
  }
  if(!document.getElementById('ownerlogin')&&document.querySelector('a[data-release]')||hasOwner){
    if(document.getElementById('ownerlogin')){/* 登入頁自行處理 */}
    else{
      fetch(ROOT+'data/visibility.json?t='+Date.now(),{cache:'no-store'})
        .then(function(r){return r.ok?r.json():{items:{}}}).catch(function(){return{items:{}}})
        .then(function(j){var items=(j&&j.items)||{};hasOwner?loadOwner(items):MDL.gate(items)});
    }
  } else { document.documentElement.classList.add('gated'); }
})();
