const categories = [
  ["🥫", "Descartáveis", ["Saquinho de alimentos", "Papel alumínio", "Papel toalha", "Guardanapo", "Carvão", "Acendedor de churrasqueira", "Fósforo", "Limpador de churrasqueira", "Palito de madeira para churrasco", "Pilha (4x AA)", "Pilha palito para teclado", "SBP aerosol"]],
  ["🧂", "Mercearia / Despensa", ["Sal", "Açúcar", "Farinha", "Vinagre", "Óleo", "Azeite", "Arroz de risoto", "Azeitona", "Maionese", "Atum", "Macarrão", "Molho de tomate", "Leite em pó", "Adoçante", "Café em cápsula", "Nescafé"]],
  ["🥛", "Geladeira / Congelados", ["Manteiga", "Margarina", "Pão de queijo", "Batata palito", "Ovos", "Leite", "Suco", "Mussarela", "Carne moída"]],
  ["🧼", "Limpeza", ["Sabão líquido", "Sabão em pó", "Vanish", "Amaciante", "Pato", "Lustra-móveis", "Desinfetante", "Esponja de louça", "Esponja mágica", "Bombril", "Veja", "Detergente", "Sabão lava-louça", "Líquido secante", "Álcool"]],
  ["🧴", "Higiene pessoal / Banheiro", ["Gel", "Papel higiênico", "Pasta de dente", "Sabonete", "Sabonete líquido", "Escova de dente", "Absorvente", "Algodão", "Cotonete", "Saco de lixo (banheiro 5 litros)"]],
];


const storageKey = "compras-mensal-periodos";
const list = document.querySelector("#list");
const empty = document.querySelector("#empty");
const progress = document.querySelector("#progress");
const count = document.querySelector("#count");
const status = document.querySelector("#status");
const month = document.querySelector("#month");
const year = document.querySelector("#year");
const reset = document.querySelector("#reset");
const resetPanel = document.querySelector("#reset-panel");
const resetPeriod = document.querySelector("#reset-period");
const cancelReset = document.querySelector("#cancel-reset");
const confirmReset = document.querySelector("#confirm-reset");
const filterButtons = Array.from(document.querySelectorAll(".filters button"));
const rowsByCategory = [];
const addForm = document.querySelector("#add-item");
const itemName = document.querySelector("#item-name");
const addStatus = document.querySelector("#add-status");
const now = new Date();
const currentMonth = String(now.getMonth() + 1).padStart(2, "0");
const currentPeriod = now.getFullYear() + "-" + currentMonth;
const monthNames = new Intl.DateTimeFormat("pt-BR", { month: "long" });
let store = { period: currentPeriod, lists: {} };
let filter = "all";
let storageFailed = false;
let offlineStatus = "";

try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved && /^[0-9]{4}-((0[1-9])|(1[0-2]))$/.test(saved.period) && saved.lists) {
    store = saved;
  } else {
    const previous = JSON.parse(localStorage.getItem("compras-mensal-marcacoes"));
    if (Array.isArray(previous)) {
      store.lists[currentPeriod] = Object.fromEntries(previous.map((item) => [item, "bought"]));
      localStorage.setItem(storageKey, JSON.stringify(store));
    }
  }
} catch {
  storageFailed = true;
}

for (let index = 0; index < 12; index++) {
  const option = document.createElement("option");
  option.value = String(index + 1).padStart(2, "0");
  option.textContent = monthNames.format(new Date(2000, index, 1));
  month.append(option);
}
[year.value, month.value] = store.period.split("-");

function showStatus() {
  status.textContent = [
    offlineStatus,
    storageFailed ? "O navegador não conseguiu salvar as marcações." : "",
  ].filter(Boolean).join(" ");
}

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(store));
    storageFailed = false;
  } catch {
    storageFailed = true;
  }
  showStatus();
}

function setItem(item, value) {
  const items = (store.lists[store.period] ??= {});
  if (value) items[item] = value;
  else delete items[item];
  save();
  updateList();
}

function createCategory(emoji, category) {
  const section = document.createElement("section");
  const heading = document.createElement("h2");
  if (emoji) {
    const icon = document.createElement("span");
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = emoji;
    heading.append(icon);
  }
  heading.append(category);
  const ul = document.createElement("ul");
  section.append(heading, ul);
  list.append(section);
  const group = { section, ul, rows: [] };
  rowsByCategory.push(group);
  return group;
}

function createRow(group, item, key = item) {
  const row = document.createElement("li");
  const label = document.createElement("label");
  const checkbox = document.createElement("input");
  const name = document.createElement("span");
  const skip = document.createElement("button");
  checkbox.type = "checkbox";
  checkbox.addEventListener("change", () => setItem(key, checkbox.checked ? "bought" : ""));
  name.textContent = item;
  skip.type = "button";
  skip.addEventListener("click", () => {
    const restore = skip.dataset.restore === "true";
    setItem(key, restore ? "" : "skipped");
    filterButtons.find((button) => button.id === (restore ? "all" : "skipped")).focus();
  });
  label.append(checkbox, name);
  row.append(label, skip);
  group.ul.append(row);
  group.rows.push({ row, checkbox, skip, item, key });
}

for (const [emoji, category, items] of categories) {
  const group = createCategory(emoji, category);
  for (const item of items) createRow(group, item);
}

const temporaryGroup = createCategory("", "Itens provisórios");
list.prepend(temporaryGroup.section);
const standardNames = categories.flatMap(([, , items]) => items);
store.temporary ??= {};

function renderTemporaryItems() {
  temporaryGroup.ul.replaceChildren();
  temporaryGroup.rows.length = 0;
  for (const [index, name] of (store.temporary[store.period] ?? []).entries()) {
    createRow(temporaryGroup, name, "temporary:" + index);
  }
}

addForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = itemName.value.trim().replace(/\s+/g, " ");
  const items = (store.temporary[store.period] ??= []);
  const duplicate = [...standardNames, ...items].some((item) =>
    item.localeCompare(name, "pt-BR", { sensitivity: "base" }) === 0
  );
  if (!name || duplicate) {
    addStatus.textContent = duplicate ? "Esse item já está na lista deste mês." : "Digite o nome do item.";
    itemName.focus();
    return;
  }
  items.push(name);
  createRow(temporaryGroup, name, "temporary:" + (items.length - 1));
  save();
  selectFilter("all");
  itemName.value = "";
  addStatus.textContent = "Item adicionado: " + name + ".";
  itemName.focus();
});

function updateList() {
  const items = store.lists[store.period] ?? {};
  let bought = 0;
  let needed = 0;
  let visible = 0;
  for (const { section, rows } of rowsByCategory) {
    let categoryVisible = false;
    for (const { row, checkbox, skip, item, key } of rows) {
      const value = items[key];
      const skipped = value === "skipped";
      checkbox.checked = value === "bought";
      checkbox.disabled = skipped;
      skip.dataset.restore = String(skipped);
      skip.textContent = skipped ? "Restaurar" : "Não preciso";
      skip.setAttribute("aria-label", skip.textContent + ": " + item);
      row.hidden = filter === "skipped" ? !skipped : skipped || (filter === "pending" && checkbox.checked);
      categoryVisible ||= !row.hidden;
      visible += Number(!row.hidden);
      bought += Number(checkbox.checked);
      needed += Number(!skipped);
    }
    section.hidden = !categoryVisible;
  }
  progress.max = Math.max(1, needed);
  progress.value = bought;
  count.textContent = bought + " de " + needed + " itens comprados";
  empty.hidden = visible > 0;
  empty.textContent = {
    all: "Todos os itens foram dispensados neste mês.",
    pending: "Nenhum item pendente neste mês.",
    skipped: "Nenhum item dispensado neste mês.",
  }[filter];
}

function selectFilter(value) {
  filter = value;
  for (const button of filterButtons) button.setAttribute("aria-pressed", String(button.id === value));
  updateList();
}

function selectPeriod() {
  if (!year.reportValidity()) {
    [year.value, month.value] = store.period.split("-");
    return;
  }
  const next = year.valueAsNumber + "-" + month.value;
  if (store.period === next) return;
  hideReset();
  store.period = next;
  itemName.value = "";
  addStatus.textContent = "";
  renderTemporaryItems();
  save();
  selectFilter("all");
}

for (const button of filterButtons) button.addEventListener("click", () => selectFilter(button.id));
month.addEventListener("change", selectPeriod);
year.addEventListener("change", selectPeriod);
function hideReset() {
  resetPanel.hidden = true;
  reset.setAttribute("aria-expanded", "false");
}

reset.addEventListener("click", () => {
  if (!resetPanel.hidden) {
    hideReset();
    return;
  }
  const period = month.selectedOptions[0].textContent + " de " + year.value;
  resetPeriod.textContent = period;
  resetPanel.hidden = false;
  reset.setAttribute("aria-expanded", "true");
  cancelReset.focus();
});
cancelReset.addEventListener("click", () => {
  hideReset();
  reset.focus();
});
confirmReset.addEventListener("click", () => {
  delete store.lists[store.period];
  save();
  selectFilter("all");
  hideReset();
  reset.focus();
});

renderTemporaryItems();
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
