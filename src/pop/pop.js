
(function(){
  "use strict";
  var doc = document.documentElement, body = document.body;
  body.classList.remove('no-js');
  var RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function(s, c){ return (c||document).querySelector(s); };
  var $$ = function(s, c){ return Array.prototype.slice.call((c||document).querySelectorAll(s)); };
  var clamp = function(v,a,b){ return v<a?a:v>b?b:v; };
  var vh = innerHeight, vw = innerWidth;

  /* ---- star paths ---- */
  $$('[data-star]').forEach(function(p){
    var a = p.getAttribute('data-star').split(',').map(Number), n=a[0], R=a[1], r=a[2], d='';
    for (var i=0;i<n*2;i++){ var ang = Math.PI*i/n - Math.PI/2, rad = i%2?r:R; d += (i?'L':'M') + (Math.cos(ang)*rad).toFixed(2)+' '+(Math.sin(ang)*rad).toFixed(2); }
    p.setAttribute('d', d+'Z');
  });

  /* ---- intro ---- */
  var startIntro = function(){ body.classList.add('go'); };
  if (document.fonts && document.fonts.ready) { Promise.race([document.fonts.ready, new Promise(function(r){ setTimeout(r, 900); })]).then(startIntro); } else startIntro();

  /* ---- menu ---- */
  var ov = $('#overlay'), mb = $('.menu-btn');
  function setMenu(o){ if(o){ ov.hidden=false; requestAnimationFrame(function(){ requestAnimationFrame(function(){ ov.classList.add('open'); }); }); } else { ov.classList.remove('open'); setTimeout(function(){ if(!ov.classList.contains('open')) ov.hidden=true; }, 600); } mb.setAttribute('aria-expanded', o); }
  mb.addEventListener('click', function(){ setMenu(true); });
  $('.close', ov).addEventListener('click', function(){ setMenu(false); });
  $$('a', ov).forEach(function(a){ a.addEventListener('click', function(){ setMenu(false); }); });
  addEventListener('keydown', function(e){ if(e.key==='Escape') setMenu(false); });

  /* ---- hero shapes: spring physics + pointer repel + drag ---- */
  var burst = $('.burst'), shapes = [], mouse = {x:-9999,y:-9999}, released = RM, heroOn = true;
  function layoutShapes(){
    var W = burst.clientWidth, H = burst.clientHeight, base = Math.min(W, H*1.25);
    shapes.forEach(function(s){
      s.w = base * s.fw; s.el.style.width = s.w + 'px';
      s.hx = s.fx*W - s.w/2; s.hy = s.fy*H - s.w/2;
      if (!released) { s.x = W/2 - s.w/2; s.y = H/2 - s.w/2; }
      if (RM) { s.x = s.hx; s.y = s.hy; }
    });
  }
  $$('.s', burst).forEach(function(el, i){
    shapes.push({el:el, fx:+el.dataset.x, fy:+el.dataset.y, fw:+el.dataset.w, spin:+el.dataset.spin, x:0,y:0,vx:0,vy:0, rot:(i*37)%60-30, vr:0, ph:i*1.7, drag:false, sc:RM?1:0});
  });
  layoutShapes();
  if (!RM) setTimeout(function(){ released = true; shapes.forEach(function(s,i){ var a = i/shapes.length*Math.PI*2; s.vx = Math.cos(a)*28; s.vy = Math.sin(a)*28 - 6; }); }, 1500);
  burst.addEventListener('pointermove', function(){}, {passive:true});
  addEventListener('pointermove', function(e){ var r = burst.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; }, {passive:true});
  shapes.forEach(function(s){
    var ox, oy, lx, ly;
    s.el.addEventListener('pointerdown', function(e){ if(RM) return; s.drag = true; s.el.setPointerCapture(e.pointerId); s.el.style.cursor='grabbing'; var r = burst.getBoundingClientRect(); ox = e.clientX - r.left - s.x; oy = e.clientY - r.top - s.y; lx=e.clientX; ly=e.clientY; });
    s.el.addEventListener('pointermove', function(e){ if(!s.drag) return; var r = burst.getBoundingClientRect(); s.x = e.clientX - r.left - ox; s.y = e.clientY - r.top - oy; s.vx = (e.clientX-lx); s.vy = (e.clientY-ly); lx=e.clientX; ly=e.clientY; });
    var up = function(){ s.drag=false; s.el.style.cursor=''; };
    s.el.addEventListener('pointerup', up); s.el.addEventListener('pointercancel', up);
  });
  var t0 = performance.now();
  function heroTick(now){
    var t = (now - t0)/1000;
    shapes.forEach(function(s){
      if (!RM) {
        if (released && !s.drag){
          var tx = s.hx + Math.sin(t*0.9 + s.ph)*9, ty = s.hy + Math.cos(t*0.7 + s.ph)*11;
          s.vx += (tx - s.x)*0.045; s.vy += (ty - s.y)*0.045;
          var cx = s.x + s.w/2, cy = s.y + s.w/2, dx = cx - mouse.x, dy = cy - mouse.y, d = Math.sqrt(dx*dx+dy*dy), R = s.w*0.5 + 110;
          if (d < R && d > 0.1){ var f = (R-d)/R*4.2; s.vx += dx/d*f; s.vy += dy/d*f; s.vr += (dx>0?1:-1)*f*0.6; }
          s.vx *= 0.86; s.vy *= 0.86; s.x += s.vx; s.y += s.vy;
          var BW = burst.clientWidth, BH = burst.clientHeight;
          if (s.y < -s.w*0.1){ s.y = -s.w*0.1; s.vy = Math.abs(s.vy)*0.5; }
          if (s.x > BW - s.w*0.5){ s.x = BW - s.w*0.5; s.vx = -Math.abs(s.vx)*0.5; }
          if (s.y > BH + 40){ s.y = BH + 40; s.vy = -Math.abs(s.vy)*0.5; }
        }
        s.vr *= 0.9; s.rot += s.spin*0.016 + s.vr*0.1 + s.vx*0.05;
        s.sc += ((released?1:0) - s.sc)*0.16;
      }
      s.el.style.transform = 'translate3d('+s.x.toFixed(1)+'px,'+s.y.toFixed(1)+'px,0) rotate('+s.rot.toFixed(1)+'deg) scale('+s.sc.toFixed(3)+')';
    });
  }

  /* ---- marquee bands ---- */
  var words = ['Idée','Design','Site vitrine','<i>sur mesure</i>','Application','Strasbourg','Alsace','<i>de l\'idée à la réalisation</i>'];
  var starSvg = '<svg viewBox="-50 -50 100 100"><use href="#star"/></svg>';
  var tracks = $$('.band .tr').map(function(tr, k){
    var chunk = '';
    var w = k%2 ? words.slice().reverse() : words;
    w.forEach(function(x){ chunk += '<span>'+x+' '+starSvg+'</span>'; });
    tr.innerHTML = chunk + chunk + chunk;
    return {el:tr, sp:+tr.dataset.speed, x:0, w:0};
  });
  function measureTracks(){ tracks.forEach(function(t){ t.w = t.el.scrollWidth/3; }); }
  measureTracks();
  var lastY = scrollY, vel = 0;

  /* ---- sequence ---- */
  var seq = $('.seq'), steps = $$('.step'), bars = $$('.track b i'), sheet = $('.sheet');
  var L1 = $('#L1'), L2 = $('#L2'), L3 = $('#L3'), L4 = $('#L4'), vit = $('.vit');
  var d1 = $$('.d', L1), d2 = $$('.d', L2), blocks = $$('.b', L3), bigword = $('.bigword', L2), notes = $('.notes', L2), note1 = $('text', L1);
  var curStep = -1;
  function seg(p, a, b){ return clamp((p-a)/(b-a), 0, 1); }
  function ease(x){ return 1 - Math.pow(1-x, 3); }
  function drawSet(list, p, spread){ list.forEach(function(el,i){ var n = list.length, a = i/n*spread, lp = clamp((p - a)/(1 - spread + 0.0001), 0, 1); el.style.strokeDasharray = '1'; el.style.strokeDashoffset = (1 - lp).toFixed(3); }); }
  function seqUpdate(){
    var r = seq.getBoundingClientRect(), total = seq.offsetHeight - vh, p = clamp(-r.top/total, 0, 1);
    // step index
    var si = Math.min(3, Math.floor(p*4 + 0.0001));
    if (si !== curStep){
      steps.forEach(function(s,i){ s.classList.toggle('on', i===si); s.classList.toggle('past', i<si); });
      sheet.style.setProperty('--sr', [-1.5, 1.2, -0.8, 1.6][si] + 'deg');
      curStep = si;
    }
    bars.forEach(function(b,i){ b.style.setProperty('--p', seg(p, i/4, (i+1)/4).toFixed(3)); });
    // layer 1: talk (0 - .22), fades during .25-.35
    var p1 = ease(seg(p, 0.0, 0.2));
    drawSet(d1, p1, 0.6);
    var f1 = 1 - seg(p, 0.25, 0.33);
    L1.style.opacity = f1; note1.style.opacity = seg(p, 0.12, 0.2);
    L1.style.transform = 'scale('+(1 - (1-f1)*0.15)+') rotate('+((1-f1)*-6)+'deg)';
    // layer 2: sketch (.27 - .48)
    var p2 = ease(seg(p, 0.27, 0.47));
    drawSet(d2, p2, 0.55);
    bigword.style.opacity = seg(p, 0.36, 0.46);
    notes.style.opacity = seg(p, 0.42, 0.48) * (1 - seg(p, 0.52, 0.58));
    L2.style.opacity = seg(p, 0.26, 0.28) * (1 - 0.85*seg(p, 0.62, 0.72));
    // layer 3: blocks (.52 - .72)
    var p3 = seg(p, 0.52, 0.72), n = blocks.length;
    blocks.forEach(function(b, i){
      var a = i/n*0.6, lp = clamp((p3 - a)/0.4, 0, 1), e = lp<1 ? 1 - Math.pow(1-lp,3)*Math.cos(lp*5) : 1;
      b.style.opacity = lp>0 ? 1 : 0;
      b.style.transformBox = 'fill-box'; b.style.transformOrigin = 'center';
      b.style.transform = 'scale('+ (i===0 ? 1 : Math.max(0, 0.2 + 0.8*e)).toFixed(3) +')';
    });
    L3.style.opacity = i0op(p3);
    // layer 4: image (.77 - .92)
    var p4 = ease(seg(p, 0.77, 0.92));
    L4.style.setProperty('--cr', (p4*75).toFixed(2) + '%');
    var live = p > 0.9;
    vit.classList.toggle('on', live); vit.classList.toggle('wob', live && !RM);
  }
  function i0op(p3){ return p3 > 0 ? 1 : 0; }

  /* ---- reveal ---- */
  var io = new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } }); }, {rootMargin:'0px 0px -8% 0px', threshold:0.08});
  $$('.rv').forEach(function(el){ io.observe(el); });
  var heroIO = new IntersectionObserver(function(es){ heroOn = es[0].isIntersecting; }); heroIO.observe($('.hero'));

  /* ---- études: drag & throw physics ---- */
  var board = $('.board'), cards = $$('.card'), mqMob = matchMedia('(max-width:860px)'), phys = !mqMob.matches, zTop = 10, entered = false;
  var C = cards.map(function(el){ return {el:el, fx:+el.dataset.x, fy:+el.dataset.y, r:+el.dataset.r, x:0,y:0,vx:0,vy:0,rot:0,vr:0,drag:false,w:0,h:0, dropY:0}; });
  function layoutCards(){
    phys = !mqMob.matches;
    if (!phys){ C.forEach(function(c){ c.el.style.transform=''; }); return; }
    var W = board.clientWidth, H = board.clientHeight;
    C.forEach(function(c){ c.w = c.el.offsetWidth; c.h = c.el.offsetHeight; c.x = clamp(c.fx*W, 10, W - c.w - 10); c.y = clamp(c.fy*H, 10, H - c.h - 10); c.rot = c.r; c.vx=c.vy=c.vr=0; });
    renderCards();
  }
  function renderCards(){ C.forEach(function(c){ c.el.style.transform = 'translate3d('+c.x.toFixed(1)+'px,'+(c.y + c.dropY).toFixed(1)+'px,0) rotate('+c.rot.toFixed(2)+'deg)'; }); }
  var cardsMoving = false;
  function cardsTick(){
    if (!phys) return false;
    var W = board.clientWidth, H = board.clientHeight, any = false;
    C.forEach(function(c){
      if (c.dropY){ c.dropY *= 0.86; if (Math.abs(c.dropY) < 0.5) c.dropY = 0; else any = true; }
      if (c.drag){ any = true; return; }
      if (Math.abs(c.vx) + Math.abs(c.vy) + Math.abs(c.vr) < 0.05) { c.vx=c.vy=c.vr=0; return; }
      any = true;
      c.x += c.vx; c.y += c.vy; c.rot = clamp(c.rot + c.vr, -30, 30);
      c.vx *= 0.94; c.vy *= 0.94; c.vr *= 0.92;
      if (c.x < 0){ c.x = 0; c.vx = -c.vx*0.6; c.vr += c.vy*0.05; }
      if (c.x > W - c.w){ c.x = W - c.w; c.vx = -c.vx*0.6; c.vr -= c.vy*0.05; }
      if (c.y < 0){ c.y = 0; c.vy = -c.vy*0.6; }
      if (c.y > H - c.h){ c.y = H - c.h; c.vy = -c.vy*0.6; c.vr += c.vx*0.04; }
    });
    renderCards();
    return any;
  }
  C.forEach(function(c){
    var ox, oy, hist = [];
    c.el.addEventListener('pointerdown', function(e){
      if (!phys) return;
      e.preventDefault(); c.drag = true; c.el.classList.add('drag'); c.el.style.zIndex = ++zTop; c.el.setPointerCapture(e.pointerId);
      var r = board.getBoundingClientRect(); ox = e.clientX - r.left - c.x; oy = e.clientY - r.top - c.y; hist = [{x:e.clientX,y:e.clientY,t:performance.now()}];
      c.vx = c.vy = 0; kick();
    });
    c.el.addEventListener('pointermove', function(e){
      if (!c.drag) return;
      var r = board.getBoundingClientRect(), nx = e.clientX - r.left - ox, ny = e.clientY - r.top - oy;
      c.rot = clamp(c.rot + (nx - c.x)*0.06, -28, 28);
      c.x = nx; c.y = ny; hist.push({x:e.clientX,y:e.clientY,t:performance.now()}); if (hist.length > 6) hist.shift();
      renderCards();
    });
    var up = function(){
      if (!c.drag) return; c.drag = false; c.el.classList.remove('drag');
      if (!RM && hist.length > 1){ var a = hist[0], b = hist[hist.length-1], dt = Math.max(16, b.t - a.t); c.vx = clamp((b.x-a.x)/dt*16, -60, 60); c.vy = clamp((b.y-a.y)/dt*16, -60, 60); c.vr = clamp(c.vx*0.08, -3, 3); }
      kick();
    };
    c.el.addEventListener('pointerup', up); c.el.addEventListener('pointercancel', up);
    /* clic ou glisser ? (> 6 px = glisser, on n'ouvre pas) */
    var slug = c.el.getAttribute('data-case');
    if (!slug) return;
    var sx = 0, sy = 0, moved = 0;
    c.el.addEventListener('pointerdown', function(e){ sx = e.clientX; sy = e.clientY; moved = 0; });
    c.el.addEventListener('pointermove', function(e){ if (e.buttons || e.pointerType !== 'mouse'){ moved = Math.max(moved, Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy)); } });
    c.el.addEventListener('click', function(){ if (moved > 6) return; goCase(c.el.getAttribute('data-kind') || 'etude', slug, c.el); });
    c.el.addEventListener('keydown', function(e){ if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar'){ e.preventDefault(); goCase(c.el.getAttribute('data-kind') || 'etude', slug, c.el); } });
  });
  var etIO = new IntersectionObserver(function(es){
    if (es[0].isIntersecting && !entered && phys){
      entered = true;
      if (!RM){ C.forEach(function(c,i){ c.dropY = -vh*0.9 - i*120; c.vr = (i%2?1:-1)*0.6; }); kick(); }
    }
  }, {threshold:0.25});
  etIO.observe(board);
  function kick(){ if (!cardsMoving){ cardsMoving = true; } }

  /* ---- études de cas : panneaux plein écran + hash (#etude/slug, #realisation/slug) ---- */
  var wipe = $('.case-wipe'), curCase = null, caseOpener = null, pendingOpener = null, casePushed = false;
  var bgEls = [$('.top'), $('#overlay'), $('.fab'), $('main'), $('footer')];
  var FOCUSABLE = 'a[href],button:not([disabled]),[tabindex]:not([tabindex="-1"])';
  function caseFromHash(){ var m = location.hash.match(/^#(etude|realisation)\/([a-z0-9-]+)$/); return m ? document.getElementById('cas-' + m[2]) : null; }
  function setInert(on){ bgEls.forEach(function(el){ if (!el) return; if (on) el.setAttribute('inert', ''); else el.removeAttribute('inert'); }); }
  function loadCaseFonts(c){
    if (c.getAttribute('data-fl')) return; c.setAttribute('data-fl', '1');
    var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?' + c.getAttribute('data-fonts') + '&display=swap'; document.head.appendChild(l);
  }
  function focusCase(c){ var h = $('.cs-name', c); if (h) h.focus({preventScroll:true}); }
  function goCase(kind, slug, el){
    var target = '#' + kind + '/' + slug;
    if (location.hash === target){ var c = caseFromHash(); if (c) openCase(c, el); return; }
    pendingOpener = el || null; casePushed = true; location.hash = target;
  }
  function openCase(c, fromEl){
    if (!c || c === curCase) return;
    loadCaseFonts(c);
    var swap = !!curCase;
    if (swap){ curCase.classList.remove('on'); curCase.hidden = true; }
    else { caseOpener = fromEl || null; doc.classList.add('case-open'); setInert(true); setMenu(false); }
    curCase = c; c.classList.remove('off'); c.hidden = false; c.scrollTop = 0;
    if (RM || swap){ requestAnimationFrame(function(){ c.classList.add('on'); focusCase(c); }); return; }
    /* le polaroid (ou le bouton) grandit en aplat de couleur jusqu'au plein écran */
    var r = fromEl && fromEl.getBoundingClientRect ? fromEl.getBoundingClientRect() : null, W = innerWidth, Hh = innerHeight;
    var from = r && r.width ? 'inset(' + Math.max(0, r.top) + 'px ' + Math.max(0, W - r.right) + 'px ' + Math.max(0, Hh - r.bottom) + 'px ' + Math.max(0, r.left) + 'px)' : 'inset(100% 0 0 0)';
    wipe.style.background = c.getAttribute('data-c');
    wipe.style.transition = 'none'; wipe.style.clipPath = from; wipe.classList.add('on');
    void wipe.offsetWidth;
    wipe.style.transition = 'clip-path .55s cubic-bezier(.7,0,.2,1)'; wipe.style.clipPath = 'inset(0px 0px 0px 0px)';
    setTimeout(function(){ if (curCase === c){ c.classList.add('on'); focusCase(c); } }, 420);
    setTimeout(function(){ wipe.classList.remove('on'); }, 950);
  }
  function closeCase(noFocus){
    if (!curCase) return;
    var c = curCase; curCase = null;
    c.classList.remove('on'); c.classList.add('off');
    setTimeout(function(){ if (curCase !== c){ c.hidden = true; c.classList.remove('off'); } }, RM ? 0 : 320);
    wipe.classList.remove('on');
    doc.classList.remove('case-open'); setInert(false);
    if (!noFocus && caseOpener && document.contains(caseOpener)) caseOpener.focus({preventScroll:true});
    caseOpener = null;
  }
  function requestClose(){
    if (!curCase) return;
    if (casePushed){ casePushed = false; history.back(); return; }
    var back = '#realisations';
    history.replaceState(null, '', location.pathname + location.search + back);
    if (!caseOpener){ var sec = $(back); if (sec) sec.scrollIntoView({behavior:'auto'}); }
    closeCase();
  }
  addEventListener('hashchange', function(){
    var c = caseFromHash();
    if (c) openCase(c, pendingOpener);
    else if (curCase){ casePushed = false; closeCase(); }
    pendingOpener = null;
  });
  /* liens vers une étude depuis la page (section Réalisations) */
  document.addEventListener('click', function(e){
    var a = e.target.closest && e.target.closest('a[href^="#etude/"],a[href^="#realisation/"]');
    if (!a || a.closest('.case')) return;
    e.preventDefault(); var m = a.getAttribute('href').match(/^#(etude|realisation)\/([a-z0-9-]+)$/);
    if (m) goCase(m[1], m[2], a);
  });
  $$('.case').forEach(function(c){
    $('.cs-close', c).addEventListener('click', requestClose);
    var nx = $('[data-next]', c);
    nx.addEventListener('click', function(e){
      e.preventDefault();
      var n = document.getElementById('cas-' + nx.getAttribute('data-next'));
      history.replaceState(null, '', location.pathname + location.search + nx.getAttribute('href'));
      openCase(n);
    });
    $('[data-contact]', c).addEventListener('click', function(e){
      e.preventDefault(); casePushed = false;
      history.replaceState(null, '', location.pathname + location.search + '#contact');
      closeCase(true);
      var ct = $('#contact'); ct.scrollIntoView({behavior: RM ? 'auto' : 'smooth'});
      ct.setAttribute('tabindex', '-1'); ct.focus({preventScroll:true});
    });
  });
  addEventListener('keydown', function(e){
    if (!curCase) return;
    if (e.key === 'Escape'){ e.preventDefault(); requestClose(); return; }
    if (e.key === 'Tab'){
      var f = $$(FOCUSABLE, curCase).filter(function(el){ return el.offsetParent !== null || el === document.activeElement; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || !curCase.contains(document.activeElement))){ e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (document.activeElement === last || !curCase.contains(document.activeElement))){ e.preventDefault(); first.focus(); }
    }
  });
  /* arrivée directe sur une adresse d'étude */
  (function(){ var c = caseFromHash(); if (c){ casePushed = false; openCase(c, null); } })();

  /* ---- main loop ---- */
  var lastTick = 0;
  function frame(now){
    // scroll velocity for marquee
    var y = scrollY; vel += ((y - lastY) - vel)*0.2; lastY = y;
    doc.style.setProperty('--sc', (y*0.06).toFixed(2));
    if (!RM){
      tracks.forEach(function(t){
        var boost = 1 + Math.min(6, Math.abs(vel)*0.12);
        t.x -= t.sp * boost;
        if (t.w){ if (t.x <= -t.w) t.x += t.w; if (t.x > 0) t.x -= t.w; }
        t.el.style.transform = 'translate3d('+t.x.toFixed(1)+'px,0,0)';
      });
      if (heroOn) heroTick(now);
    }
    if (cardsMoving) cardsMoving = cardsTick();
    requestAnimationFrame(frame);
  }
  if (RM){ heroTick(performance.now()); tracks.forEach(function(t){ t.el.style.transform='translate3d(-120px,0,0)'; }); }
  requestAnimationFrame(frame);

  /* ---- shapes rotate with scroll ---- */
  $$('.sv .shape svg, .ct-shape.spinme').forEach(function(s){ s.style.transform = 'rotate(calc(var(--sc,0) * ' + (s.style.getPropertyValue('--rs') || 1) + ' * 1deg))'; });

  /* ---- projets accordion ---- */
  $$('.pj button').forEach(function(b){
    b.addEventListener('click', function(){
      var li = b.parentNode, open = !li.classList.contains('open');
      $$('.pj').forEach(function(o){ o.classList.remove('open'); $('button', o).setAttribute('aria-expanded', 'false'); });
      if (open){ li.classList.add('open'); b.setAttribute('aria-expanded', 'true'); }
    });
  });

  /* ---- fab ---- */
  var fab = $('.fab'), contact = $('#contact');
  function onScroll(){
    var hb = $('.hero').getBoundingClientRect().bottom, cb = contact.getBoundingClientRect();
    fab.classList.toggle('on', hb < vh*0.4 && cb.top > vh*0.6);
    seqUpdate();
  }
  addEventListener('scroll', onScroll, {passive:true});
  addEventListener('resize', function(){ vh = innerHeight; vw = innerWidth; layoutShapes(); measureTracks(); layoutCards(); onScroll(); });
  if (document.fonts) document.fonts.ready.then(function(){ measureTracks(); layoutCards(); });
  addEventListener('load', function(){ layoutCards(); });
  layoutCards(); onScroll();
})();

/* ---------- formulaire de contact ---------- */
(function(){
  var form = document.getElementById('cform');
  if (!form) return;
  var done = document.getElementById('cf-done');
  var status = form.querySelector('.cf-status');
  var btn = form.querySelector('button[type=submit]');
  var MAIL = '<a href="mailto:thomas.cunin@outlook.fr">thomas.cunin@outlook.fr</a>';
  form.elements.t.value = String(Date.now());
  function track(name, data){ try { if (window.umami && umami.track) umami.track(name, data); } catch(e){} }

  // Contexte joint au message, calculé dans la page uniquement (aucun cookie, aucun stockage).
  var ctx = { start: Date.now(), visibleMs: 0, visSince: document.hidden ? 0 : Date.now(),
    pasted: 0, typed: 0, maxScroll: 0, seen: [], ref: '', utm: '' };
  try {
    if (document.referrer && new URL(document.referrer).host !== location.host) ctx.ref = new URL(document.referrer).host;
  } catch(e){}
  ctx.utm = ['utm_source','utm_medium','utm_campaign'].map(function(k){
    var v = new URLSearchParams(location.search).get(k); return v ? k.slice(4) + '=' + v : '';
  }).filter(Boolean).join(' ');
  document.addEventListener('visibilitychange', function(){
    if (document.hidden){ if (ctx.visSince){ ctx.visibleMs += Date.now() - ctx.visSince; ctx.visSince = 0; } }
    else ctx.visSince = Date.now();
  });
  addEventListener('scroll', function(){
    var h = document.documentElement.scrollHeight - innerHeight;
    if (h > 0) ctx.maxScroll = Math.max(ctx.maxScroll, Math.round(scrollY / h * 100));
  }, {passive:true});
  function noteProject(){
    var m = location.hash.match(/^#(?:realisation|etude)\/([\w-]+)/);
    if (!m) return;
    track('projet-ouvert', { projet: m[1] });
    var t = document.getElementById('cas-' + m[1] + '-t');
    var name = t ? t.textContent.replace(/\s+/g,' ').trim() : m[1];
    if (ctx.seen.indexOf(name) < 0) ctx.seen.push(name);
  }
  addEventListener('hashchange', noteProject); noteProject();
  var started = false;
  form.addEventListener('focusin', function(){ if (!started){ started = true; track('formulaire-commence'); } });
  var msgField = form.elements.message;
  msgField.addEventListener('paste', function(e){
    var txt = (e.clipboardData || window.clipboardData);
    txt = txt ? txt.getData('text') : '';
    ctx.pasted += txt.length;
  });
  msgField.addEventListener('input', function(e){
    if (e.inputType === 'insertText' || e.inputType === 'insertLineBreak' || e.inputType === 'insertCompositionText') ctx.typed += (e.data || ' ').length;
  });
  function context(){
    var now = Date.now();
    return { timeOnPageMs: now - ctx.start, visibleMs: ctx.visibleMs + (ctx.visSince ? now - ctx.visSince : 0),
      pastedChars: ctx.pasted, typedChars: ctx.typed, maxScroll: ctx.maxScroll, projectsSeen: ctx.seen.slice(0, 10),
      referrer: ctx.ref, utm: ctx.utm, viewport: innerWidth + 'x' + innerHeight };
  }

  function say(msg, isErr){ status.innerHTML = msg; status.classList.toggle('err', !!isErr); }
  function mark(el, bad){ if (bad) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid'); }

  function check(){
    var f = form.elements, first = null, msgs = [];
    var name = f.name.value.trim(), email = f.email.value.trim(), message = f.message.value.trim();
    mark(f.name, !name); if (!name){ first = first || f.name; msgs.push('votre nom'); }
    var okMail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
    mark(f.email, !okMail); if (!okMail){ first = first || f.email; msgs.push('un e-mail valide'); }
    var okMsg = message.length >= 10;
    mark(f.message, !okMsg); if (!okMsg){ first = first || f.message; msgs.push('quelques mots sur votre idée'); }
    if (first){ say('Il manque ' + msgs.join(', ') + '.', true); first.focus(); track('formulaire-incomplet', { manque: msgs.join(', ') }); return false; }
    return true;
  }

  ['name','email','message'].forEach(function(n){
    form.elements[n].addEventListener('input', function(){ this.removeAttribute('aria-invalid'); });
  });

  form.addEventListener('submit', function(e){
    e.preventDefault();
    if (!check()) return;
    var f = form.elements;
    var data = {
      name: f.name.value.trim(), email: f.email.value.trim(), phone: f.phone.value.trim(),
      message: f.message.value.trim(), website: f.website.value, t: f.t.value,
      type: [].slice.call(form.querySelectorAll('input[name=type]:checked')).map(function(i){ return i.value; }),
      context: context()
    };
    btn.disabled = true; say('Envoi en cours…');
    fetch('/api/contact', { method:'POST', headers:{ 'Content-Type':'application/json', 'Accept':'application/json' }, body: JSON.stringify(data) })
      .then(function(r){ return r.json().catch(function(){ return { ok:false }; }).then(function(j){ return { status:r.status, j:j }; }); })
      .then(function(res){
        if (res.j && res.j.ok){
          document.getElementById('cf-who').textContent = data.name ? ' ' + data.name.split(' ')[0] : '';
          form.hidden = true; done.hidden = false; done.focus();
          track('formulaire-envoye', { types: data.type.join(', ') || 'non précisé', colle: data.context.pastedChars > 0 ? 'oui' : 'non' });
          return;
        }
        track('formulaire-erreur', { statut: String(res.status) });
        var m = (res.j && res.j.error) || "L'envoi n'a pas marché.";
        say(m + ' Vous pouvez aussi m’écrire à ' + MAIL + '.', true);
        btn.disabled = false;
      })
      .catch(function(){
        track('formulaire-erreur', { statut: 'reseau' });
        say("Impossible d'envoyer le message pour l'instant. Écrivez-moi à " + MAIL + '.', true);
        btn.disabled = false;
      });
  });

  if (/[?&]envoye=1/.test(location.search)){ form.hidden = true; done.hidden = false; }
})();
