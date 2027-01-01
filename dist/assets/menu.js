// Keeps group chips synchronized while leaving the entire catalogue in the document.
const root = document.getElementById("tzaki-page");
const nav = root.querySelector("[data-categories]");
const sticky = root.querySelector(".sticky-menu");
const groupTabs = nav.querySelector("[data-group-tabs]");
const buttons = [...nav.querySelectorAll("[data-group-tab]")];
const rails = [...nav.querySelectorAll("[data-category-rail]")];
const links = [...nav.querySelectorAll('a[href^="#"]')];
const sections = [...root.querySelectorAll("[data-section]")];
const info = document.getElementById("menu-info");
const allergens = document.getElementById("allergens");
const languageLinks = [...root.querySelectorAll("[data-language]")];
let selectedGroup = buttons[0].dataset.groupTab;
let active = null;
let queued = false;
let manuallySelected = false;

function showGroup(group) {
  selectedGroup = group;
  buttons.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.groupTab === group)));
  rails.forEach(r => { r.hidden = r.dataset.group !== group; });
}
function highlight(id, syncGroup = true) {
  active = id;
  for (const link of links) {
    if (link.hash === "#" + id) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
  const link = links.find(a => a.hash === "#" + id);
  const rail = link?.closest("[data-category-rail]");
  if (!rail) return;
  if (syncGroup && rail.dataset.group !== selectedGroup) showGroup(rail.dataset.group);
  if (!rail.hidden && !nav.contains(document.activeElement)) {
    const l=link.getBoundingClientRect(), r=rail.getBoundingClientRect();
    if(l.left<r.left+8 || l.right>r.right-8) rail.scrollLeft += l.left-r.left-(r.width-l.width)/2;
  }
}
function currentAnchor() {
  const edge = sticky.getBoundingClientRect().bottom + 12;
  if (allergens.getBoundingClientRect().top <= edge) return "allergens";
  if (info.getBoundingClientRect().top <= edge) return "menu-info";
  if (sections[0].getBoundingClientRect().top > edge) return "";
  let section = sections[0];
  for (const s of sections) {
    if (s.getBoundingClientRect().top > edge) break;
    section = s;
  }
  const hash = document.getElementById(location.hash.slice(1));
  if (hash?.closest("[data-section]") === section) return hash.id;
  return section.id;
}
function synchronize() {
  queued = false;
  const edge = sticky.getBoundingClientRect().bottom+12;
  if(info.getBoundingClientRect().top<=edge) {
    highlight(null,false);
  } else {
    let current=sections[0];
    for(const section of sections) {
      if(section.getBoundingClientRect().top>edge) break;
      current=section;
    }
    const rail=links.find(a=>a.hash==="#"+current.id)?.closest("[data-category-rail]");
    if(active!==current.id || (!manuallySelected && rail?.dataset.group!==selectedGroup)) highlight(current.id,!manuallySelected);
  }
  const anchor=currentAnchor();
  for(const link of languageLinks) {
    const original=link.getAttribute("href").split("#")[0];
    link.setAttribute("href",original+(anchor?"#"+anchor:""));
  }
}
function queue() {
  if(!queued){queued=true;requestAnimationFrame(synchronize);}
}

groupTabs.hidden=false;
showGroup(selectedGroup);
buttons.forEach(b=>b.addEventListener("click",()=>{
  manuallySelected=true;
  showGroup(b.dataset.groupTab);
}));
nav.addEventListener("click",event=>{
  const link=event.target.closest('a[href^="#"]');
  if(!link||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
  manuallySelected=false;
  highlight(link.hash.slice(1));
});
window.addEventListener("scroll",()=>{manuallySelected=false;queue();},{passive:true});
window.addEventListener("resize",queue);
window.addEventListener("hashchange",()=>{manuallySelected=false;queue();});

// Native detail disclosures support pointer, touch and keyboard.
const marks=[...root.querySelectorAll("[data-item-mark]")];
for(const detail of marks) {
  detail.addEventListener("pointerleave",()=>detail.removeAttribute("data-dismissed"));
  detail.addEventListener("toggle",()=>{
    if(detail.open) {
      for(const other of marks)if(other!==detail)other.open=false;
    }
  });
}
document.addEventListener("click",event=>{
  for(const detail of marks)if(detail.open&&!detail.contains(event.target))detail.open=false;
});
document.addEventListener("keydown",event=>{
  if(event.key==="Escape")for(const detail of marks){
    detail.open=false;
    detail.setAttribute("data-dismissed","");
  }
});
const target=document.getElementById(location.hash.slice(1));
if(target) {
  const section=target.closest("[data-section]");
  if(section)highlight(section.id);
  // Adjust the initial anchor after the progressive-enhancement nav collapses.
  requestAnimationFrame(()=>target.scrollIntoView({block:"start"}));
}
synchronize();
