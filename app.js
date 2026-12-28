// Vorschau-Daten. Werden später durch die beiden Excel-Listen ersetzt.
const data = {
  snacks: [
    {name:"Datteln im Speckmantel", amount:"12 Stück", category:"Herzhaft", taken:true},
    {name:"Freier Beitrag", amount:"12 Stück", category:"Herzhaft", taken:false},
    {name:"Freier Beitrag", amount:"12 Stück", category:"Herzhaft", taken:false},
    {name:"Freier Beitrag", amount:"12 Stück", category:"Herzhaft", taken:false}
  ],
  salads: [
    {name:"Salatbuffet – Einträge folgen", amount:"", category:"Salat", taken:false, placeholder:true}
  ]
};
let current = "snacks";
const list = document.querySelector("#list");
const search = document.querySelector("#search");
function render(){
  const q = search.value.trim().toLocaleLowerCase("de");
  const rows = data[current].filter(x => !q || `${x.name} ${x.category}`.toLocaleLowerCase("de").includes(q));
  list.innerHTML = "";
  if(!rows.length){list.innerHTML='<div class="empty">Keine passenden Beiträge gefunden.</div>';return;}
  rows.forEach(x=>{
    const el=document.createElement("article"); el.className="item";
    const left=document.createElement("div");
    const title=document.createElement("div");title.className="item-title";title.textContent=x.name;
    const meta=document.createElement("div");meta.className="item-meta";meta.textContent=[x.category,x.amount].filter(Boolean).join(" · ");
    left.append(title,meta);
    const status=document.createElement("span");status.className="status"+(x.taken?" taken":"");status.textContent=x.taken?"Bereits vergeben":"Frei";
    el.append(left,status);list.append(el);
  });
}
document.querySelectorAll(".tab").forEach(btn=>btn.addEventListener("click",()=>{
  current=btn.dataset.list;
  document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b===btn));
  search.value="";render();
}));
search.addEventListener("input",render);
const dialog=document.querySelector("#entryDialog");
document.querySelector("#addBtn").addEventListener("click",()=>dialog.showModal());
document.querySelector("#closeDialog").addEventListener("click",()=>dialog.close());
document.querySelector("#entryForm").addEventListener("submit",e=>{
  e.preventDefault();
  // Vorschau-Modus: keine Daten werden an Excel oder einen Server übertragen.
  const name=document.querySelector("#dish").value.trim();
  const amount=document.querySelector("#amount").value.trim();
  const category=document.querySelector("#category").value;
  data[current].push({name,amount,category,taken:false});
  e.target.reset();dialog.close();render();
  alert("In der Vorschau hinzugefügt. Dieser Eintrag wird noch nicht in Excel gespeichert.");
});
render();
