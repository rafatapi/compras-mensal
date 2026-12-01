const categories = [
  ["🥫", "Descartáveis", ["Saquinho de alimentos", "Papel alumínio", "Papel toalha", "Guardanapo", "Carvão", "Acendedor de churrasqueira", "Fósforo", "Limpador de churrasqueira", "Palito de madeira para churrasco", "Pilha (4x AA)", "Pilha palito para teclado", "SBP aerosol"]],
  ["🧂", "Mercearia / Despensa", ["Sal", "Açúcar", "Farinha", "Vinagre", "Óleo", "Azeite", "Arroz de risoto", "Azeitona", "Maionese", "Atum", "Macarrão", "Molho de tomate", "Leite em pó", "Adoçante", "Café em cápsula", "Nescafé"]],
  ["🥛", "Geladeira / Congelados", ["Manteiga", "Margarina", "Pão de queijo", "Batata palito", "Ovos", "Leite", "Suco", "Mussarela", "Carne moída"]],
  ["🧼", "Limpeza", ["Sabão líquido", "Sabão em pó", "Vanish", "Amaciante", "Pato", "Lustra-móveis", "Desinfetante", "Esponja de louça", "Esponja mágica", "Bombril", "Veja", "Detergente", "Sabão lava-louça", "Líquido secante", "Álcool"]],
  ["🧴", "Higiene pessoal / Banheiro", ["Gel", "Papel higiênico", "Pasta de dente", "Sabonete", "Sabonete líquido", "Escova de dente", "Absorvente", "Algodão", "Cotonete", "Saco de lixo (banheiro 5 litros)"]],
];

const storageKey = "compras-mensal-marcacoes";
const list = document.querySelector("#list");
const empty = document.querySelector("#empty");
const all = document.querySelector("#all");
const pending = document.querySelector("#pending");
const progress = document.querySelector("#progress");
const count = document.querySelector("#count");
const status = document.querySelector("#status");
let pendingOnly = false;
let storageFailed = false;
let offlineStatus = "";
let saved = [];

try {
  const data = JSON.parse(localStorage.getItem(storageKey));
  if (Array.isArray(data)) saved = data;
} catch {
  storageFailed = true;
}

const marked = new Set(saved);
const total = categories.reduce((sum, [, , items]) => sum + items.length, 0);
progress.max = total;

function showStatus() {
  status.textContent = [
    offlineStatus,
    storageFailed ? "O navegador não conseguiu salvar as marcações." : "",
  ].filter(Boolean).join(" ");
}

for (const [emoji, category, items] of categories) {
  const section = document.createElement("section");
  const heading = document.createElement("h2");
  const icon = document.createElement("span");
  icon.setAttribute("aria-hidden", "true");
  icon.textContent = emoji;
  heading.append(icon, category);
  const rows = document.createElement("ul");

  for (const item of items) {
    const row = document.createElement("li");
    const label = document.createElement("label");
    const checkbox = document.createElement("input");
    const name = document.createElement("span");
    checkbox.type = "checkbox";
    checkbox.value = item;
    checkbox.checked = marked.has(item);
    name.textContent = item;
    label.append(checkbox, name);
    row.append(label);
    rows.append(row);
  }

  section.append(heading, rows);
  list.append(section);
}

function updateList() {
  let checked = 0;
  for (const section of list.children) {
    let visible = 0;
    for (const row of section.querySelectorAll("li")) {
      const checkedItem = row.querySelector("input").checked;
      checked += Number(checkedItem);
      row.hidden = pendingOnly && checkedItem;
      visible += Number(!row.hidden);
    }
    section.hidden = visible === 0;
  }

  progress.value = checked;
  count.textContent = `${checked} de ${total} itens marcados`;
  empty.hidden = !pendingOnly || checked !== total;
}

function filter(showPending) {
  pendingOnly = showPending;
  all.setAttribute("aria-pressed", String(!showPending));
  pending.setAttribute("aria-pressed", String(showPending));
  updateList();
}

all.addEventListener("click", () => filter(false));
pending.addEventListener("click", () => filter(true));
list.addEventListener("change", ({ target }) => {
  if (target.checked) marked.add(target.value);
  else marked.delete(target.value);

  try {
    localStorage.setItem(storageKey, JSON.stringify([...marked]));
    storageFailed = false;
  } catch {
    storageFailed = true;
  }

  updateList();
  showStatus();
});

updateList();
showStatus();

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js")
    .then(() => navigator.serviceWorker.ready)
    .then(() => {
      offlineStatus = "Pronto para uso off-line";
      showStatus();
    })
    .catch(() => {
      offlineStatus = "Modo off-line indisponível neste acesso.";
      showStatus();
    });
}
