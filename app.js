// Paste your values from Supabase (Project Settings -> API). Only the anon key!
const SUPABASE_URL = "https://ngrafzyqgxowvzzdkkwy.supabase.co"
const SUPABASE_ANON_KEY ="sb_publishable_...твой ключ целиком..."
const db = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const $ = id => document.getElementById(id);
let accounts = [];   // {id, type, acc}
let selected = null;

function setStatus(kind, msg) {
  const s = $("status");
  s.className = kind || "";
  s.textContent = msg || "";
}

function makeAcc(row) {
  const a = row.type === "savings"
    ? new SavingsAccount(row.owner, Number(row.balance))
    : new Account(row.owner, Number(row.balance));
  return { id: row.id, type: row.type, acc: a };
}

async function loadAccounts() {
  setStatus("loading", "Loading...");
  const { data, error } = await db.from("accounts").select("*").order("created_at");
  if (error) return setStatus("error", "Error: " + error.message);
  accounts = data.map(makeAcc);
  setStatus("");
  renderAccounts();
  if (selected) selectAccount(selected.id);
}

function renderAccounts() {
  const ul = $("accounts");
  ul.innerHTML = "";
  if (!accounts.length) {
    ul.innerHTML = '<li class="empty">No accounts yet. Create one above.</li>';
    return;
  }
  accounts.forEach(x => {
    const li = document.createElement("li");
    li.textContent = `${x.acc.owner} (${x.type}): ${x.acc.balance}`;
    if (selected && selected.id === x.id) li.className = "active";
    li.onclick = () => selectAccount(x.id);
    ul.appendChild(li);
  });
}

async function selectAccount(id) {
  selected = accounts.find(x => x.id === id);
  if (!selected) return;
  renderAccounts();
  $("operations").hidden = false;
  $("selTitle").textContent = `${selected.acc.owner} (${selected.type})`;
  $("selBalance").textContent = selected.acc.balance;
  $("interestBtn").hidden = selected.type !== "savings";
  const { data, error } = await db.from("transactions").select("*")
    .eq("account_id", id).order("created_at");
  const body = $("history");
  body.innerHTML = "";
  if (error) return setStatus("error", "Error: " + error.message);
  if (!data.length) {
    body.innerHTML = '<tr><td colspan="4" class="empty">No transactions yet.</td></tr>';
    return;
  }
  data.forEach(t => {
    const tr = document.createElement("tr");
    const bal = Number(t.balance_after);
    tr.innerHTML = `<td>${new Date(t.created_at).toLocaleString()}</td><td>${t.kind}</td><td>${t.amount}</td><td class="${bal < 0 ? "neg" : ""}">${bal}</td>`;
    body.appendChild(tr);
  });
}

async function createAccount() {
  const owner = $("owner").value.trim();
  if (!owner) return setStatus("error", "Enter owner name");
  setStatus("loading", "Saving...");
  const { error } = await db.from("accounts").insert({ owner, type: $("type").value, balance: 0 });
  if (error) return setStatus("error", "Error: " + error.message);
  $("owner").value = "";
  await loadAccounts();
  setStatus("success", "Account created");
}

async function operate(fn) {
  if (!selected) return;
  const acc = selected.acc;
  const before = acc.history.length;
  try {
    fn(acc);
  } catch (e) {
    return setStatus("error", e.message);
  }
  setStatus("loading", "Saving...");
  const rows = acc.history.slice(before).map(h => ({
    account_id: selected.id, kind: h.kind, amount: h.amount, balance_after: h.balanceAfter
  }));
  const r1 = await db.from("transactions").insert(rows);
  const r2 = await db.from("accounts").update({ balance: acc.balance }).eq("id", selected.id);
  if (r1.error || r2.error) return setStatus("error", "Error: " + (r1.error || r2.error).message);
  await loadAccounts();
  setStatus("success", "Done");
}

$("createBtn").onclick = createAccount;
$("depositBtn").onclick = () => operate(a => a.deposit(Number($("amount").value)));
$("withdrawBtn").onclick = () => operate(a => a.withdraw(Number($("amount").value)));
$("interestBtn").onclick = () => operate(a => a.addInterest());

loadAccounts();
