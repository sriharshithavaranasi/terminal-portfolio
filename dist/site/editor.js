// Optional portfolio editor. All commands read local content only.
(() => {
const $ = (s,root=document)=>root.querySelector(s);
const key = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g,"");
const content = portfolio;
const THEME_KEY = content.identity.storagePrefix+".scheme";
const palettes = new Map(content.palettes.map(t=>[key(t.name),t]));
const editor=$(".console"), input=$("#cmd"), buffer=$(".buffer"), wheelHost=$(".wheel");
const mix=(a,b,t)=>"#"+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,"0")).join("");
const terminal = createTerminal(buffer,{onTyping:on=>buffer.setAttribute("aria-busy", String(on))});
let wheel, currentTheme="indigo", history=[],cursor=0,previous, synchronizing=false;
function applyTheme(name, remember=false){
  const theme=palettes.get(key(name));
  if(!theme) return false;
  const fg=theme.fg||theme.kinds.text;
  const vars={"--bg":theme.bg,"--ink":fg,"--dim":mix(fg,theme.bg,.24),"--accent":mix(theme.accent,fg,.18),"--line":mix(fg,theme.bg,.84),"--fn":theme.kinds.function,"--ty":theme.kinds.type,"--kw":theme.kinds.keyword,"--chip":mix(fg,theme.bg,.94)};
  for(const [name,value] of Object.entries(vars)) editor.style.setProperty(name,value);
  editor.style.colorScheme=theme.light?"light":"dark";
  currentTheme=key(name);
  wheel?.recolor();
  if(remember) try{localStorage.setItem(THEME_KEY,currentTheme)}catch{}
  return true;
}
const items=[{id:"whoami",label:"whoami",tile:"about"},
  ...content.projects.map(p=>({id:p.id,label:p.id,art:p.art})),
  {id:"work",label:"experience",tile:"work"},{id:"theme",label:"themes",tile:"themes"}];
const findProject=s=>content.projects.find(p=>key(p.id)===key(s)||key(p.name)===key(s));
const line = (...segments)=>({segments});
const action = (label,cmd,selected=false)=>({node:()=>{
  const btn=document.createElement("button");
  btn.textContent=label;
  btn.className="cmd-link";
  btn.dataset.cmd=cmd;
  if(selected) btn.setAttribute("aria-pressed","true");
  return btn;
}});
function render(cmd,out,instant=false) {
  terminal.show({cwd:"~/portfolio",instant,blocks:[{cmd,out}]});
}
function aboutSpec(){
  return [
    line([content.identity.name,"highlight"]),
    line(content.identity.tagline+" · "+content.identity.location),
    line(content.about.bio),
    line(content.about.extra),
    line(action("Explore projects","ls"),"    ",action("See commands","help"))
  ];
}
function workSpec(){
  return content.work.map(w=>line([w.org,"highlight"]," · "+w.when+"\n"+w.title));
}
function projectSpec(p){
  return [line([p.name,"highlight"]," · "+p.when),line(p.long),line(p.outcome),line([p.stack.join(" · "),"t-path"]),line(action("Browse all projects","ls"))];
}
function themesSpec(){
  return [line("Choose a terminal theme."),...content.palettes.map(t=>line(action(t.name,"theme "+t.name,currentTheme===key(t.name)),["  "+t.description,"t-dim"]))];
}
function helpSpec(){
  return [
    line([ "Tap any command, or type it below.","highlight"]),
    line(action("whoami","whoami"),"   About me"),
    line(action("ls","ls"),"       Projects"),
    line(action("cd lumi","cd lumi"),"  Read a project by name"),
    line(action("work","work"),"     Experience"),
    line(action("stack","stack"),"    Technical skills"),
    line(action("contact","contact"),"  Email and profiles"),
    line(action(":theme","theme"),"   Terminal colors"),
    line(action("clear","clear"),"    Clear the terminal"),
    line(action(":q",":q"),"       Close"),
    ...(wheelHost.offsetWidth?[line(["Use j and k on the wheel to move between entries.","t-dim"])]:[])
  ];
}
function select(id) {
  if(!wheel) return;
  const i=items.findIndex(item=>item.id===id);
  if(i===-1) return;
  synchronizing=true;
  wheel.select(i);
  wheel.commitNow();
  synchronizing=false;
}
function run(command,instant=false) {
  const raw=command.trim();
  const [name,...rest]=raw.replace(/^[:>]/,"").toLowerCase().trim().split(/\s+/);
  const arg=rest.join(" ").replace(/^~?\/?(projects|portfolio)\//,"").replace(/\/?(readme\.md|\.md|\.txt|\/)$/i,"");
  if(!name) return;
  if(["q","q!","quit","close","exit","wq","x"].includes(name)){editor.close();return}
  if(name==="clear"){terminal.destroy();buffer.replaceChildren();return}
  const lookup=["open","cat","e","edit","cd"].includes(name)?arg:raw;
  const p=findProject(lookup);
  const which=key(lookup);
  let out,dest;
  if(p){out=projectSpec(p);dest=p.id}
  else if(["whoami","about","home","readme"].includes(which)||(["cd","e"].includes(name)&&!arg)){out=aboutSpec();dest="whoami"}
  else if(["theme","themes","colorscheme","colo"].includes(name)){
    const missing=arg&&!applyTheme(arg,true);
    out=themesSpec();
    if(missing) out.unshift(line("Choose one of the themes below."));
    dest="theme";
  }
  else if(["ls","projects"].includes(name)||which==="projects"||arg===".."){
    out=[line(["Select a project.","highlight"]),...content.projects.map(p=>line(action(p.name,p.id),["  "+p.tag,"t-dim"]))];
  }
  else if(["work","experience"].includes(which)){out=workSpec();dest="work"}
  else if(["contact","links","email","github","linkedin"].includes(which)){
    out=content.links.map(l=>line([l.url.replace("mailto:",""),"md-link",l.url]));
    out.push(line(["Résumé PDF","md-link",content.identity.resume]));
  }
  else if(["skills","stack"].includes(which)){out=Object.entries(content.skills).map(([k,v])=>line([k+"\n","highlight"],v))}
  else if(name==="help"||name==="?") out=helpSpec();
  else out=[line("Unknown command. Try ",action("help","help")," or ",action("ls","ls"),".")];
  if(dest)select(dest);
  render(raw,out,instant);
}
function openEditor() {
  if(editor.open||document.querySelector("dialog[open]"))return;
  previous=document.activeElement;
  editor.showModal();
  let saved;
  try{saved=localStorage.getItem(THEME_KEY)}catch{}
  applyTheme(palettes.has(saved)?saved:"indigo");
  if (!wheel) {
    wheel=createWheel(wheelHost,{items,palettes:content.palettes,
      onCommit(item){if(!synchronizing&&editor.open)run(item.id)},
      onPick(item){if(wheel.current().item===item)run(item.id)}
    });
  }
  wheel.layout();
  input.value="";
  cursor=history.length;
  run("whoami");
  if(matchMedia("(pointer:fine)").matches) input.focus({preventScroll:true});
  else $("button.close",editor).focus({preventScroll:true});
}
editor.addEventListener("click",e=>{
  const b=e.target.closest("[data-cmd]");
  if(b)run(b.dataset.cmd);
});
editor.addEventListener("close",()=>{
  terminal.destroy();
  previous?.focus({preventScroll:true});
});
$(".cmdline").addEventListener("submit",e=>{
  e.preventDefault();
  const text=input.value.trim();
  if(!text) return;
  history.push(text);cursor=history.length;
  input.value="";
  run(text,true);
  if(editor.open)input.focus();
});
input.addEventListener("keydown",e=>{
  if(!["ArrowUp","ArrowDown"].includes(e.key))return;
  e.preventDefault();
  cursor=Math.max(0,Math.min(history.length,cursor+(e.key==="ArrowUp"?-1:1)));
  input.value=history[cursor]||"";
});
document.querySelectorAll("[data-terminal]").forEach(b=>b.addEventListener("click",openEditor));
document.addEventListener("keydown",e=>{
  if(e.key!=="`"||e.metaKey||e.altKey||e.ctrlKey||e.target.matches("input,textarea"))return;
  e.preventDefault();
  if(editor.open)editor.close();else openEditor();
});
})();
