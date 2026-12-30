(() => {
  const $ = (s, el=document) => el.querySelector(s);
  const $$ = (s, el=document) => [...el.querySelectorAll(s)];
  const menu = $(".menu-key"), nav = $("#navigation");
  function setMenu(open) {
    menu.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("open",open);
  }
  menu.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
  document.addEventListener("click", e => { if(!menu.contains(e.target)) setMenu(false); });
  document.addEventListener("focusin", e => { if(!e.target.closest(".navbar")) setMenu(false); });
  document.addEventListener("keydown", e => {
    if(e.key === "Escape" && nav.classList.contains("open")) { setMenu(false);menu.focus(); }
  });
  const links = $$("nav a");
  let frame;
  function markSection() {
    frame = null;
    const atEnd = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 3;
    const active = atEnd ? links.at(-1) : links.filter(a => $(a.hash).getBoundingClientRect().top <= innerHeight*.29).at(-1);
    links.forEach(a=>{ if (a===active) a.setAttribute("aria-current","location"); else a.removeAttribute("aria-current"); });
  }
  addEventListener("scroll",()=> {if(!frame) frame=requestAnimationFrame(markSection);},{passive:true});
  markSection();
  const cat = $(".cat");
  let purr;
  cat.addEventListener("click",()=>{
    clearTimeout(purr);
    cat.classList.remove("purr");
    void cat.offsetWidth;
    cat.classList.add("purr");
    purr=setTimeout(()=>cat.classList.remove("purr"),1450);
  });

  const stories = portfolio.projects;
  let shown = stories;
  const filters=$$(".filters button");
  filters.forEach(btn=>btn.addEventListener("click",()=>{
    const category=btn.dataset.category;
    filters.forEach(b=>b.setAttribute("aria-pressed",String(b===btn)));
    shown=stories.filter(s=>category==="All"||s.category===category);
    $$(".card").forEach(c=>{c.hidden=category!=="All"&&c.dataset.category!==category;});
    $("#result-count").textContent=shown.length+" project"+(shown.length===1?"":"s")+" shown";
  }));
  for (const dialog of $$("dialog")){
    $("button.close",dialog).addEventListener("click",()=>dialog.close());
    dialog.addEventListener("click",e=>{if(e.target===dialog) dialog.close()});
  }
  const modal = $(".project"), host = $("#story");
  let current;
  const make=(tag,cls,text)=>{
    const el=document.createElement(tag);
    if(cls) el.className=cls;
    if(text) el.textContent=text;
    return el;
  };
  function showStory(id) {
    const s = stories.find(p=>p.id===id);
    if(!s) return;
    current=s;
    const head=make("div","story-head");
    const art=make("div","art art-"+s.art);
    art.setAttribute("role","img");
    art.setAttribute("aria-label","Pixel illustration inspired by "+s.name);
    const info=make("div");
    const name=make("h2",null,s.name);
    name.id="project-name";
    info.append(make("small",null,s.when),name,make("p",null,s.role));
    head.append(art,info);
    const detail=make("div","story-text");
    detail.append(make("h3",null,s.question),make("p",null,s.long),make("p",null,s.outcome));
    if(s.id==="lumi") mountBraille(detail);
    const tools=make("div","meta");
    tools.append(...s.stack.map(t=>make("span",null,t)));
    detail.append(tools);
    host.replaceChildren(head,detail);
    $(".pager").hidden=shown.length<2;
    if (!modal.open) modal.showModal();
    else $("button.close",modal).focus({preventScroll:true});
    modal.scrollTop=0;
  }
  function step(by){
    const index=shown.indexOf(current);
    showStory(shown[(index+by+shown.length)%shown.length].id);
  }
  $$(".card button").forEach(b=>b.addEventListener("click",()=>showStory(b.dataset.id)));
  $$("[data-step]").forEach(b=>b.addEventListener("click",()=>step(Number(b.dataset.step))));
  modal.addEventListener("keydown",e=>{
    if(e.target.tagName==="INPUT"||shown.length<2) return;
    if(e.key==="ArrowLeft") step(-1);
    if(e.key==="ArrowRight") step(1);
  });
  function mountBraille(detail) {
    // Lowercase English alphabet, BANA Guidelines for the Creation of Braille Signage, p. 2.
    const cells = "1 12 14 145 15 124 1245 125 24 245 13 123 134 1345 135 1234 12345 1235 234 2345 136 1236 2456 1346 13456 1356".split(" ");
    const demo=$("#lumi-lab").content.cloneNode(true);
    const input=$("input",demo),dots=$$(".cell i",demo),out=$("output",demo);
    function refresh() {
      const letter=input.value.toLowerCase();
      const code=cells[letter.charCodeAt(0)-97]||"";
      dots.forEach((dot,k)=>dot.classList.toggle("on",code.includes(String(k+1))));
      out.textContent=code ? (code.length===1?"Dot ":"Dots ")+[...code].join(", ") : "Use a–z";
      input.select();
    }
    input.addEventListener("input",refresh);
    input.addEventListener("click",()=>input.select());
    input.addEventListener("focus",()=>input.select());
    input.addEventListener("keydown",e=>{
      if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&/^[a-z]$/i.test(e.key)){
        e.preventDefault(); input.value=e.key.toLowerCase();refresh();
      }
    });
    refresh();
    detail.append(demo);
  }

  let timer;
  $("#copy").addEventListener("click",async()=>{
    const address=$(".address a");
    try{
      await navigator.clipboard.writeText(address.textContent);
      $("#copy-status").textContent="Email copied";
    }catch{
      const r=document.createRange();
      r.selectNodeContents(address);
      const sel=getSelection();sel.removeAllRanges();sel.addRange(r);
      $("#copy-status").textContent=document.execCommand("copy")?"Email copied":"Email selected. Copy to clipboard.";
    }
    clearTimeout(timer);
    timer=setTimeout(()=>$("#copy-status").textContent="",3000);
  });
  const clock=new Intl.DateTimeFormat("en-US",{hour:"numeric",minute:"2-digit",timeZone:"America/New_York"});
  const tick=()=>{const now=new Date();$("time").dateTime=now.toISOString();$("time").textContent=clock.format(now);};
  tick();
  setInterval(tick,15000);
})();
