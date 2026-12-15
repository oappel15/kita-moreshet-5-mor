/* Kita · מורשת כיתה ה׳ · app.js */
(function(){
"use strict";
var LS = {
  get:function(k,d){try{var v=localStorage.getItem(k);return v===null?d:v;}catch(e){return d;}},
  set:function(k,v){try{localStorage.setItem(k,v);}catch(e){}}
};
function $(s,r){return (r||document).querySelector(s);}
function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s));}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;"}[c];});}

/* ---------- teacher email from ?t= ---------- */
try{
  var sp=new URLSearchParams(location.search);
  var t=sp.get("t");
  if(t && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(t)) LS.set("kitaTeacherEmail",t);
}catch(e){}

/* ---------- Text to speech (he-IL) ---------- */
var TTS={
  supported: ("speechSynthesis" in window) && ("SpeechSynthesisUtterance" in window),
  voice:null, queue:[], el:null,
  pick:function(){
    if(!TTS.supported) return null;
    var vs=speechSynthesis.getVoices()||[];
    for(var i=0;i<vs.length;i++){ if(/^he|^iw/i.test(vs[i].lang)) return vs[i]; }
    return null;
  },
  stop:function(){
    if(!TTS.supported) return;
    TTS.queue=[]; speechSynthesis.cancel();
    $$(".speaking").forEach(function(e){e.classList.remove("speaking");});
  },
  speak:function(blocks){
    if(!TTS.supported){ return false; }
    TTS.stop();
    TTS.voice=TTS.pick();
    blocks.forEach(function(b){
      var txt=(b.innerText||b.textContent||"").replace(/\s+/g," ").trim();
      if(!txt) return;
      // chunk by sentence (some browsers stop long utterances)
      var parts=txt.match(/[^.!?״:]+[.!?״:]*/g)||[txt];
      parts.forEach(function(p){ p=p.trim(); if(p) TTS.queue.push({el:b,text:p}); });
    });
    TTS.next();
    return true;
  },
  next:function(){
    $$(".speaking").forEach(function(e){e.classList.remove("speaking");});
    var it=TTS.queue.shift(); if(!it) return;
    it.el.classList.add("speaking");
    var u=new SpeechSynthesisUtterance(it.text);
    u.lang="he-IL"; u.rate=0.95;
    if(TTS.voice) u.voice=TTS.voice;
    u.onend=function(){TTS.next();};
    u.onerror=function(){TTS.next();};
    speechSynthesis.speak(u);
  }
};
window.KitaTTS=TTS;
if(TTS.supported && speechSynthesis.onvoiceschanged!==undefined){ speechSynthesis.onvoiceschanged=function(){TTS.voice=TTS.pick();}; }
$$("[data-tts]").forEach(function(btn){
  btn.addEventListener("click",function(){
    var sel=btn.getAttribute("data-tts");
    var blocks=$$(sel);
    var note=btn.parentNode.querySelector(".tts-note");
    if(!TTS.supported){ if(note) note.textContent="הדפדפן הזה לא תומך בהקראה. נסו Chrome, Edge או Safari."; return; }
    TTS.speak(blocks);
    btn.setAttribute("data-started","1");
    if(note){
      note.textContent = TTS.pick()? "מקריאים... אפשר לעצור בכל רגע." :
        "מקריאים. אם לא שומעים, ייתכן שאין במכשיר קול בעברית: אפשר להוסיף קול עברית בהגדרות המכשיר, או לנסות Chrome או Edge.";
    }
  });
});
$$("[data-tts-stop]").forEach(function(b){ b.addEventListener("click",function(){ TTS.stop(); }); });
window.addEventListener("beforeunload",function(){ TTS.stop(); });

/* ---------- choice board ---------- */
$$(".choice").forEach(function(c){
  var key="kitaChoice:"+c.getAttribute("data-lesson");
  var idx=c.getAttribute("data-idx");
  if(LS.get(key,"")===idx) c.setAttribute("aria-pressed","true");
  c.addEventListener("click",function(){
    $$('.choice[data-lesson="'+c.getAttribute("data-lesson")+'"]').forEach(function(o){o.setAttribute("aria-pressed","false");});
    c.setAttribute("aria-pressed","true"); LS.set(key,idx);
  });
});

/* ---------- done checkbox ---------- */
$$("input[data-done]").forEach(function(cb){
  var key="kitaDone:"+cb.getAttribute("data-done");
  cb.checked = LS.get(key,"")==="1";
  cb.addEventListener("change",function(){ LS.set(key, cb.checked?"1":""); });
});
$$("[data-done-badge]").forEach(function(b){
  if(LS.get("kitaDone:"+b.getAttribute("data-done-badge"),"")==="1"){ b.textContent="✓ סיימתי"; b.hidden=false; }
});

/* ---------- print annex ---------- */
$$("[data-print-annex]").forEach(function(b){
  b.addEventListener("click",function(){
    document.body.classList.add("print-annex");
    setTimeout(function(){ window.print(); document.body.classList.remove("print-annex"); },50);
  });
});

/* ---------- lessons filter + search ---------- */
var lessonList=$("#lesson-list");
if(lessonList){
  var cards=$$(".lesson-card",lessonList), current="all";
  var input=$("#lesson-search"), count=$("#lesson-count"), empty=$("#no-results");
  function norm(s){return (s||"").toLowerCase().replace(/[\u0591-\u05C7]/g,"").replace(/["'״׳]/g,"");}
  function apply(){
    var q=norm(input?input.value:""); var n=0;
    cards.forEach(function(c){
      var okC = current==="all" || c.getAttribute("data-ch")===current;
      var okQ = !q || norm(c.getAttribute("data-search")).indexOf(q)>-1;
      var show=okC&&okQ; c.classList.toggle("hidden",!show); if(show)n++;
    });
    if(count) count.textContent=n;
    if(empty) empty.hidden = n>0;
  }
  $$(".filters button").forEach(function(b){
    b.addEventListener("click",function(){
      current=b.getAttribute("data-filter");
      $$(".filters button").forEach(function(o){o.setAttribute("aria-pressed", o===b?"true":"false");});
      apply();
    });
  });
  if(input) input.addEventListener("input",apply);
  // allow lessons.html?ch=3 or #ch3
  var m=(location.hash||"").match(/ch(\d)/) || (location.search||"").match(/ch=(\d)/);
  if(m){ var b=$('.filters button[data-filter="'+m[1]+'"]'); if(b) b.click(); }
  var mq=(location.search||"").match(/[?&]q=([^&]+)/); if(mq&&input){ input.value=decodeURIComponent(mq[1]); }
  apply();
  window.addEventListener("hashchange",function(){ var h=(location.hash||"").match(/ch(\d)/); if(h){ if(input) input.value=""; var hb=$('.filters button[data-filter="'+h[1]+'"]'); if(hb) hb.click(); } });
  window.KitaFilter={apply:apply};
}

/* ---------- quiz ---------- */
var PRAISE=["כל הכבוד! 🎉","מצוין! ⭐","נכון מאוד! 👏","יפה מאוד! 🌟","בדיוק כך! ✅"];
var LEARN=["כמעט! זו הזדמנות ללמוד:","לא נורא, לומדים מטעויות:","שווה לבדוק שוב:","טוב שניסיתם! הנה הסבר:"];
function shuffleSeed(arr,seed){
  var a=arr.slice(), s=seed||1;
  for(var i=a.length-1;i>0;i--){ s=(s*9301+49297)%233280; var j=Math.floor(s/233280*(i+1)); var t=a[i];a[i]=a[j];a[j]=t; }
  return a;
}
$$(".quiz[data-quiz]").forEach(function(box){
  var data; try{ data=JSON.parse($("#"+box.getAttribute("data-quiz")).textContent); }catch(e){ return; }
  var title=box.getAttribute("data-title")||"בוחן";
  var N=data.length, res=[], answered=0;
  var progWrap=document.createElement("div"); progWrap.className="progress"; progWrap.innerHTML="<span></span>";
  var prog=progWrap.firstChild;
  var list=document.createElement("div");
  var sum=document.createElement("div"); sum.className="summary card";
  box.appendChild(progWrap); box.appendChild(list); box.appendChild(sum);
  function lockAll(d,q){ $$(".opt",d).forEach(function(b){ b.disabled=true; if(+b.getAttribute("data-o")===q.a) b.classList.add("correct"); }); }
  function done(qi,kind){
    res[qi]=kind; answered++;
    prog.style.width=(answered/N*100)+"%";
    if(answered===N) finish();
  }
  function build(){
    res=new Array(N); answered=0; list.innerHTML=""; sum.className="summary card"; sum.innerHTML=""; prog.style.width="0";
    data.forEach(function(q,qi){
      var d=document.createElement("div"); d.className="q"; d.setAttribute("data-q",qi);
      var html='<h4>'+(qi+1)+'. '+esc(q.q)+'</h4><div class="opts">';
      var order=shuffleSeed(q.o.map(function(_,i){return i;}), (qi+1)*7+N);
      order.forEach(function(oi){ html+='<button type="button" class="opt" data-o="'+oi+'">'+esc(q.o[oi])+'</button>'; });
      html+='</div><div class="fb" role="status" aria-live="polite"></div>';
      d.innerHTML=html; list.appendChild(d);
      var tries=0;
      $$(".opt",d).forEach(function(btn){
        btn.addEventListener("click",function(){
          var oi=+btn.getAttribute("data-o"); var fb=$(".fb",d);
          tries++;
          if(oi===q.a){
            lockAll(d,q);
            fb.className="fb show ok";
            fb.innerHTML=(tries===1?"<b>"+PRAISE[qi%PRAISE.length]+"</b> ":"<b>יפה מאוד, הרמז עזר! 💡</b> ")+esc(q.e);
            done(qi,tries===1?"first":"second");
          } else if(tries===1 && q.h){
            btn.disabled=true; btn.classList.add("wrong");
            fb.className="fb show hint";
            fb.innerHTML="<b>כמעט! 💡 רמז:</b> "+esc(q.h)+" אפשר לנסות שוב.";
          } else {
            btn.classList.add("wrong"); lockAll(d,q);
            fb.className="fb show no";
            fb.innerHTML="<b>"+LEARN[qi%LEARN.length]+"</b> התשובה הנכונה: <b>"+esc(q.o[q.a])+"</b>. "+esc(q.e);
            done(qi,"miss");
          }
        });
      });
    });
  }
  function finish(){
    var first=0, second=0, miss=[];
    res.forEach(function(r,i){ if(r==="first") first++; else if(r==="second") second++; else miss.push(i); });
    var okAll=first+second, pct=Math.round(okAll/N*100), msg;
    if(first===N) msg="וואו! כל התשובות נכונות, כל הכבוד! 🏆";
    else if(pct>=70) msg="עבודה טובה מאוד! עברו על ההסברים של השאלות שהיו קשות, ואפשר לנסות שוב.";
    else if(pct>=40) msg="התחלה טובה! כדאי לחזור לטקסט ולסרטון של השיעור, לקרוא את ההסברים ולנסות שוב. כל ניסיון מלמד.";
    else msg="זה בסדר גמור לטעות, ככה לומדים! קראו שוב את הטקסט (אפשר גם להאזין לו), ונסו שוב. כל ניסיון מלמד, ואפשר לנסות שוב.";
    var te=LS.get("kitaTeacherEmail","");
    var review=miss.length?'<p>📚 כדאי לחזור על:</p><ul>'+miss.map(function(i){return '<li>'+(i+1)+'. '+esc(data[i].q)+'</li>';}).join("")+'</ul>':'';
    sum.innerHTML='<h3>סיכום הבוחן: מה הצלחתי ומה כדאי לחזור עליו</h3>'+
      '<p>✅ נכון בניסיון הראשון: <b>'+first+'</b> מתוך '+N+'</p>'+
      '<p>💡 נכון אחרי רמז: <b>'+second+'</b></p>'+review+'<p>'+msg+'</p>'+
      '<h4>✉️ שליחת המשוב למורה</h4><p class="tts-note">ממלאים, לוחצים על הכפתור, ותוכנת המייל נפתחת עם המשוב מוכן. בודקים ולוחצים ״שליחה״.</p>'+
      '<p><label>המייל של המורה<br><input type="email" class="t-email" value="'+esc(te)+'" placeholder="teacher@example.com"></label></p>'+
      '<p><label>שם או כינוי (לא חובה)<br><input type="text" class="s-name" maxlength="40"></label></p>'+
      '<p><label>מה למדתי? מה היה לי קשה? (לא חובה)<br><textarea class="s-ref" maxlength="500"></textarea></label></p>'+
      '<p><a class="btn warm send-mail" href="#">✉️ פתיחת מייל למורה</a> <button type="button" class="btn alt retry">🔄 לנסות שוב</button></p>'+
      '<p class="err mail-err" hidden>כדי לשלוח צריך לכתוב את המייל של המורה.</p>';
    sum.classList.add("show");
    $(".retry",sum).addEventListener("click",function(){ build(); box.scrollIntoView({behavior:"smooth",block:"start"}); });
    $(".send-mail",sum).addEventListener("click",function(ev){
      var em=$(".t-email",sum).value.trim();
      if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)){ ev.preventDefault(); $(".mail-err",sum).hidden=false; return; }
      LS.set("kitaTeacherEmail",em);
      var name=$(".s-name",sum).value.trim(), ref=$(".s-ref",sum).value.trim();
      var lines=["שלום,","","זה המשוב שלי על "+title+":","נכון בניסיון הראשון: "+first+" מתוך "+N+", נכון אחרי רמז: "+second+" ("+pct+"% נכון בסך הכול)",""];
      data.forEach(function(q,qi){
        var r=res[qi], mark=r==="first"?"✓":(r==="second"?"✓ (אחרי רמז)":"✗");
        lines.push((qi+1)+". "+mark+" "+q.q+(r==="miss"?" (התשובה הנכונה: "+q.o[q.a]+")":""));
      });
      if(ref){ lines.push("","מה למדתי / מה היה לי קשה:",ref); }
      lines.push("","תודה!", name?name:"");
      var subj="משוב בוחן: "+title+(name?" · "+name:"");
      this.href="mailto:"+encodeURIComponent(em)+"?subject="+encodeURIComponent(subj)+"&body="+encodeURIComponent(lines.join("\n"));
    });
  }
  build();
});

/* ---------- Teacher gate ---------- */
var gate=$("#teacher-gate");
if(gate){
  var content=$("#teacher-content"), pw=$("#teacher-pw"), err=$("#teacher-err");
  function unlock(){
    var enc=$("#teacher-data").textContent.trim();
    var html=decodeURIComponent(escape(atob(enc)));
    content.innerHTML=html; content.hidden=false; gate.hidden=true;
    try{ sessionStorage.setItem("kitaTeacher","1"); }catch(e){}
    var te=$("#teacher-email-set");
    if(te){
      te.value=LS.get("kitaTeacherEmail","");
      $("#teacher-email-save").addEventListener("click",function(){
        var v=te.value.trim(); var out=$("#teacher-link");
        if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)){ out.textContent="נא לכתוב כתובת מייל תקינה."; return; }
        LS.set("kitaTeacherEmail",v);
        var base=location.href.replace(/teacher\.html.*$/,"");
        out.innerHTML='הקישור לכיתה שלך (המייל ימולא אוטומטית בבחנים): <br><code>'+esc(base+"index.html?t="+encodeURIComponent(v))+'</code>';
      });
    }
  }
  $("#teacher-form").addEventListener("submit",function(e){
    e.preventDefault();
    if(pw.value.trim()==="1010"){ err.hidden=true; unlock(); } else { err.hidden=false; pw.value=""; pw.focus(); }
  });
  try{ if(sessionStorage.getItem("kitaTeacher")==="1") unlock(); }catch(e){}
}

/* ---------- Games ---------- */
var gamesData=$("#games-data");
if(gamesData){
  var G=JSON.parse(gamesData.textContent);
  var stage=$("#game-stage"), titleEl=$("#game-title");
  function show(id){
    var g=G[id]; if(!g){ id=Object.keys(G)[0]; g=G[id]; }
    $$(".games-tabs .btn").forEach(function(b){ b.classList.toggle("alt", b.getAttribute("data-game")!==id); });
    titleEl.textContent=g.title;
    $("#game-instr").textContent=g.instr;
    stage.innerHTML="";
    ({memory:memory,sort:sort,seq:seq,quizcont:quizcont})[g.type](g,stage);
    if(history.replaceState) history.replaceState(null,"","#"+id);
  }
  function focusStage(){ var c=stage.closest(".card"); if(c&&c.scrollIntoView) c.scrollIntoView({block:"start"}); }
  $$(".games-tabs .btn").forEach(function(b){ b.addEventListener("click",function(){ show(b.getAttribute("data-game")); focusStage(); }); });
  function done(el,msg){ var p=document.createElement("p"); p.className="notice"; p.setAttribute("role","status"); p.innerHTML=msg+' <button type="button" class="btn alt">🔄 שוב</button>'; el.appendChild(p); $("button",p).addEventListener("click",function(){show(location.hash.slice(1));}); }
  function memory(g,el){
    var cards=[]; g.pairs.forEach(function(p,i){ cards.push({k:i,t:p[0]}); cards.push({k:i,t:p[1]}); });
    cards=shuffleSeed(cards,(Date.now()%1000)+1);
    var grid=document.createElement("div"); grid.className="memory"; el.appendChild(grid);
    var info=document.createElement("p"); info.setAttribute("aria-live","polite"); el.appendChild(info);
    var open=[], found=0, tries=0, lock=false;
    cards.forEach(function(c,i){
      var b=document.createElement("button"); b.type="button"; b.className="mcard"; b.textContent="?"; b.setAttribute("aria-label","קלף "+(i+1));
      b.addEventListener("click",function(){
        if(lock||b.classList.contains("open")||b.classList.contains("done")) return;
        b.classList.add("open"); b.textContent=c.t; open.push({b:b,c:c});
        if(open.length===2){
          tries++; lock=true;
          if(open[0].c.k===open[1].c.k){ open.forEach(function(o){o.b.classList.add("done");}); found++; open=[]; lock=false;
            info.textContent="מצאתם זוג! ("+found+"/"+g.pairs.length+")";
            if(found===g.pairs.length) done(el,"🎉 כל הכבוד! מצאתם את כל הזוגות ב-"+tries+" ניסיונות.");
          } else { info.textContent="לא זוג. נסו לזכור איפה כל קלף."; setTimeout(function(){ open.forEach(function(o){o.b.classList.remove("open");o.b.textContent="?";}); open=[]; lock=false; },900); }
        }
      });
      grid.appendChild(b);
    });
  }
  function sort(g,el){
    var items=shuffleSeed(g.items.map(function(it,i){return {t:it[0],b:it[1],i:i};}),(Date.now()%997)+3);
    var wrap=document.createElement("div"); wrap.className="sort-items"; el.appendChild(wrap);
    var bins=document.createElement("div"); bins.className="bins"; el.appendChild(bins);
    var info=document.createElement("p"); info.setAttribute("aria-live","polite"); el.appendChild(info);
    var sel=null, placed=0, right=0;
    items.forEach(function(it){
      var b=document.createElement("button"); b.type="button"; b.className="sort-item"; b.textContent=it.t; it.el=b;
      b.addEventListener("click",function(){ $$(".sort-item",wrap).forEach(function(x){x.classList.remove("sel");}); sel=it; b.classList.add("sel"); info.textContent="עכשיו בחרו לאיזו קבוצה זה שייך."; });
      wrap.appendChild(b);
    });
    g.bins.forEach(function(name,bi){
      var d=document.createElement("div"); d.className="bin"; d.setAttribute("role","button"); d.tabIndex=0; d.innerHTML="<h4>"+esc(name)+"</h4>";
      function drop(){
        if(!sel) { info.textContent="קודם בוחרים פריט למעלה."; return; }
        var s=document.createElement("span"); s.className="placed "+(sel.b===bi?"ok":"no"); s.textContent=sel.t+(sel.b===bi?" ✓":" ✗");
        d.appendChild(s); sel.el.remove(); placed++; if(sel.b===bi) right++;
        info.textContent = sel.b===bi ? "נכון!" : "לא בדיוק. זה שייך ל״"+g.bins[sel.b]+"״.";
        sel=null;
        if(placed===items.length) done(el,"סיימתם! "+right+" מתוך "+items.length+" במקום הנכון.");
      }
      d.addEventListener("click",drop); d.addEventListener("keydown",function(e){ if(e.key==="Enter"||e.key===" "){e.preventDefault();drop();} });
      bins.appendChild(d);
    });
  }
  function seq(g,el){
    var order=shuffleSeed(g.steps.map(function(s,i){return i;}),(Date.now()%991)+5);
    if(order.every(function(v,i){return v===i;})) order.reverse();
    var ol=document.createElement("ol"); ol.className="seq"; el.appendChild(ol);
    function render(){
      ol.innerHTML="";
      order.forEach(function(si,pos){
        var li=document.createElement("li");
        li.innerHTML='<b>'+(pos+1)+'.</b><span>'+esc(g.steps[si])+'</span><button type="button" aria-label="הזזה למעלה">▲</button><button type="button" aria-label="הזזה למטה">▼</button>';
        var bs=$$("button",li);
        bs[0].addEventListener("click",function(){ if(pos>0){ var t=order[pos-1]; order[pos-1]=order[pos]; order[pos]=t; render(); } });
        bs[1].addEventListener("click",function(){ if(pos<order.length-1){ var t=order[pos+1]; order[pos+1]=order[pos]; order[pos]=t; render(); } });
        ol.appendChild(li);
      });
    }
    render();
    var chk=document.createElement("button"); chk.type="button"; chk.className="btn"; chk.textContent="✔ בדיקה"; el.appendChild(chk);
    var info=document.createElement("p"); info.setAttribute("aria-live","polite"); el.appendChild(info);
    chk.addEventListener("click",function(){
      var r=0; $$("li",ol).forEach(function(li,pos){ var ok=order[pos]===pos; li.classList.toggle("ok",ok); li.classList.toggle("no",!ok); if(ok)r++; });
      if(r===order.length) done(el,"🎉 מושלם! הסדר נכון.");
      else info.textContent=r+" מתוך "+order.length+" במקום הנכון. הזיזו את השלבים המסומנים באדום ונסו שוב.";
    });
  }
  function quizcont(g,el){
    var items=shuffleSeed(g.items,(Date.now()%983)+7), i=0, right=0;
    var box=document.createElement("div"); box.className="card"; el.appendChild(box);
    function step(){
      if(i>=items.length){ box.innerHTML=""; done(el,"סיימתם! "+right+" מתוך "+items.length+" נכון."); return; }
      var it=items[i];
      box.innerHTML='<h3>באיזו יבשת נמצאת: '+esc(it[0])+'?</h3><div class="flag-row"></div><p class="fbk" aria-live="polite"></p>';
      g.choices.forEach(function(c){
        var b=document.createElement("button"); b.type="button"; b.className="btn alt"; b.textContent=c;
        b.addEventListener("click",function(){
          var ok=c===it[1]; if(ok) right++;
          $(".fbk",box).textContent = ok? "נכון! ✓" : "לא בדיוק: "+it[0]+" נמצאת ב"+it[1]+(it[2]?" ("+it[2]+")":"")+".";
          $$("button",box).forEach(function(x){x.disabled=true;});
          setTimeout(function(){ i++; step(); }, ok?700:1600);
        });
        $(".flag-row",box).appendChild(b);
      });
    }
    step();
  }
  show((location.hash||"").slice(1));
  if(G[(location.hash||"").slice(1)]) focusStage();
}
})();
