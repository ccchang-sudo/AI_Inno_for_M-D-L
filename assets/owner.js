/* 擁有人模式：只有持有「對此倉庫有寫入權限」token 的人才會看到開關。
   開關狀態存放在倉庫的 data/visibility.json，透過 GitHub API 提交更新。 */
(function(){
  var OKEY='mdl-owner-v1', API='https://api.github.com';
  function getCfg(){try{return JSON.parse(localStorage.getItem(OKEY))}catch(e){return null}}
  function setCfg(c){localStorage.setItem(OKEY,JSON.stringify(c))}
  function clearCfg(){try{localStorage.removeItem(OKEY)}catch(e){}}
  function hdr(c){return{'Authorization':'Bearer '+c.token,'Accept':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'}}
  function b64e(s){return btoa(unescape(encodeURIComponent(s)))}
  function b64d(s){return decodeURIComponent(escape(atob(s.replace(/\n/g,''))))}
  function api(c,path,opt){
    opt=opt||{};opt.headers=Object.assign(hdr(c),opt.headers||{});
    return fetch(API+path,opt).then(function(r){
      return r.json().catch(function(){return{}}).then(function(j){
        if(!r.ok){var e=new Error((j&&j.message)||('HTTP '+r.status));e.status=r.status;throw e}
        return j;
      });
    });
  }
  function verify(c){
    return api(c,'/repos/'+c.owner+'/'+c.repo).then(function(j){
      if(!(j.permissions&&j.permissions.push))throw new Error('此 token 對這個倉庫沒有寫入權限（請確認 Contents 為 Read and write）');
      c.branch=c.branch||j.default_branch;return c;
    });
  }
  function filePath(c){return '/repos/'+c.owner+'/'+c.repo+'/contents/'+c.path.split('/').map(encodeURIComponent).join('/')}
  function readState(c){
    return api(c,filePath(c)+'?ref='+encodeURIComponent(c.branch)+'&t='+Date.now(),{cache:'no-store'}).then(function(j){
      var o={};try{o=JSON.parse(b64d(j.content))}catch(e){}
      return{sha:j.sha,doc:o};
    });
  }
  function writeKeys(c,changes){
    return readState(c).then(function(s){
      var doc=s.doc||{};doc.items=doc.items||{};
      Object.keys(changes).forEach(function(k){doc.items[k]=changes[k]});
      var body={message:'更新範本顯示設定（擁有人模式）',content:b64e(JSON.stringify(doc,null,2)+'\n'),sha:s.sha,branch:c.branch};
      return api(c,filePath(c),{method:'PUT',body:JSON.stringify(body),headers:{'Content-Type':'application/json'}});
    });
  }

  /* ---------- 登入頁 ---------- */
  function loginPage(){
    var $=function(i){return document.getElementById(i)};
    var base=(location.pathname.replace(/[^\/]*$/,'')).split('/').filter(Boolean);
    var host=location.hostname,m=host.match(/^(.+)\.github\.io$/);
    if(m){$('o').value=m[1];$('r').value=base[0]||(m[1]+'.github.io')}
    var cfg=getCfg();
    if(cfg){$('o').value=cfg.owner;$('r').value=cfg.repo;$('p').value=cfg.path||'data/visibility.json';$('lout').hidden=false;$('who').textContent=cfg.owner+'/'+cfg.repo}
    $('lf').addEventListener('submit',function(e){
      e.preventDefault();
      var c={owner:$('o').value.trim(),repo:$('r').value.trim(),token:$('t').value.trim(),path:$('p').value.trim()||'data/visibility.json',branch:$('b').value.trim()};
      var msg=$('lmsg');msg.textContent='驗證中…';msg.className='lmsg';
      verify(c).then(function(c){return readState(c).then(function(){return c})}).then(function(c){
        setCfg(c);msg.textContent='✅ 驗證成功！已啟用擁有人模式，請到各頁面使用開關。';msg.className='lmsg ok';
        $('t').value='';$('lout').hidden=false;$('who').textContent=c.owner+'/'+c.repo;
      }).catch(function(err){
        msg.className='lmsg bad';
        msg.textContent='❌ '+(err.status===401?'Token 無效或已過期':err.status===404?'找不到倉庫或檔案（請確認帳號、倉庫名、路徑，以及 token 已授權此倉庫）':err.message);
      });
    });
    $('logout').addEventListener('click',function(){clearCfg();location.reload()});
  }

  /* ---------- 擁有人面板 ---------- */
  var state={},reg={},pending={},chain=Promise.resolve(),cfg,statusEl;
  function setStatus(t,cls){if(statusEl){statusEl.textContent=t;statusEl.className='ow-status '+(cls||'')}}
  function mkSwitch(key,small){
    var l=document.createElement('label');l.className='ow-sw'+(small?' sm':'');
    var i=document.createElement('input');i.type='checkbox';i.setAttribute('role','switch');
    var t=document.createElement('span');t.className='ow-t';
    l.appendChild(i);l.appendChild(t);
    function paint(){i.checked=state[key]===true;t.textContent=i.checked?'學生可見':'已隱藏'}
    i.addEventListener('change',function(){set(key,i.checked)});
    (reg[key]=reg[key]||[]).push(paint);paint();return l;
  }
  function repaint(){Object.keys(reg).forEach(function(k){reg[k].forEach(function(p){p()})})}
  function set(key,val){
    state[key]=val;pending[key]=val;repaint();setStatus('儲存中…','busy');
    chain=chain.then(function(){
      var ch=pending;pending={};if(!Object.keys(ch).length)return;
      return writeKeys(cfg,ch).then(function(){setStatus('✅ 已提交到 GitHub，學生端約 1–2 分鐘後生效','ok')});
    }).catch(function(err){
      setStatus('❌ 儲存失敗：'+(err.status===401?'token 已失效，請重新登入':err.message),'bad');
      readState(cfg).then(function(s){state=(s.doc&&s.doc.items)||{};repaint()}).catch(function(){});
    });
  }
  function build(){
    var items=window.COURSE_ITEMS||[];
    // 頁面內：每個範本連結旁加開關
    [].forEach.call(document.querySelectorAll('a[data-release]'),function(a){
      var k=a.dataset.release;
      var w=document.createElement('span');w.className='ow-inline';w.appendChild(mkSwitch(k,true));
      a.parentNode.insertBefore(w,a.nextSibling);
    });
    // 浮動面板
    var box=document.createElement('div');box.className='ow-panel';
    var btn=document.createElement('button');btn.type='button';btn.className='ow-fab';btn.textContent='👑 擁有人';
    var pnl=document.createElement('div');pnl.className='ow-body';pnl.hidden=true;
    var h='<div class="ow-h"><b>範本顯示／隱藏</b><button type="button" class="ow-x" aria-label="關閉">✕</button></div><p class="ow-s">只有你看得到這個面板。開啟＝學生可下載。</p><div class="ow-b"><button type="button" data-a="all1">全部顯示</button><button type="button" data-a="all0">全部隱藏</button></div><ul class="ow-l"></ul><div class="ow-status" id="owst"></div><div class="ow-f"><span>'+cfg.owner+'/'+cfg.repo+'</span><button type="button" data-a="out">登出</button></div>';
    pnl.innerHTML=h;box.appendChild(btn);box.appendChild(pnl);document.body.appendChild(box);
    var ul=pnl.querySelector('.ow-l'),g='';
    items.forEach(function(it){
      if(it.group!==g){g=it.group;var gh=document.createElement('li');gh.className='ow-g';gh.textContent=g;ul.appendChild(gh)}
      var li=document.createElement('li');var sp=document.createElement('span');sp.textContent=it.label;li.appendChild(sp);li.appendChild(mkSwitch(it.key,true));ul.appendChild(li);
    });
    statusEl=pnl.querySelector('#owst');
    btn.addEventListener('click',function(){pnl.hidden=!pnl.hidden});
    pnl.querySelector('.ow-x').addEventListener('click',function(){pnl.hidden=true});
    pnl.addEventListener('click',function(e){
      var a=e.target.dataset&&e.target.dataset.a;if(!a)return;
      if(a==='out'){clearCfg();location.reload();return}
      var v=a==='all1';var ch={};items.forEach(function(it){state[it.key]=v;ch[it.key]=v;pending[it.key]=v});repaint();
      set(items[0].key,v);
    });
  }
  function ownerInit(items){
    cfg=getCfg();
    if(!cfg){window.MDL.gate(items);return}
    verify(cfg).then(function(){return readState(cfg)}).then(function(s){
      state=(s.doc&&s.doc.items)||{};
      document.documentElement.classList.add('gated');document.documentElement.classList.add('owner');
      build();
    }).catch(function(err){
      if(err.status===401||err.status===403||err.status===404||/寫入權限/.test(err.message)){clearCfg()}
      window.MDL.gate(items);
    });
  }
  window.MDLOwner={init:ownerInit};
  if(document.getElementById('ownerlogin'))loginPage();
})();
