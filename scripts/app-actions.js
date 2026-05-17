"use strict";

function resetForm(prefix) { byId(prefix + "Form").reset(); byId(prefix + "Id").value = ""; if (byId(prefix + "Date")) byId(prefix + "Date").value = today(); if (byId(prefix + "Month")) byId(prefix + "Month").value = currentMonth(); var title = byId(prefix + "FormTitle"); if (title) title.textContent = title.textContent.replace("编辑", "新增"); }
function formCard(prefix) { return byId(prefix + "FormCard"); }
function openForm(prefix) { var card = formCard(prefix); if (card) card.classList.add("open"); }
function closeForm(prefix) { var card = formCard(prefix); if (card) card.classList.remove("open"); }
function closeQuickModal() {
  var modal = byId("quickModal");
  if (!modal) return;
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
  activeQuickType = "";
  document.querySelectorAll(".quick-form").forEach(function (form) { form.classList.remove("active"); });
}
function openQuickEntry(type) {
  var modal = byId("quickModal");
  if (!modal) return;
  var titleMap = { expense: "记一笔花销", income: "记一笔收入", investment: "记一笔投入" };
  var formMap = { expense: "quickFormExpense", income: "quickFormIncome", investment: "quickFormInvestment" };
  var amountMap = { expense: "quickExpenseAmount", income: "quickIncomeAmount", investment: "quickInvestmentAmount" };
  var formId = formMap[type];
  if (!formId) return;
  activeQuickType = type;
  byId("quickModalTitle").textContent = titleMap[type];
  document.querySelectorAll(".quick-form").forEach(function (form) { form.classList.remove("active"); });
  byId(formId).classList.add("active");

  byId("quickIncomeSource").innerHTML = optionHtml(incomeSources, byId("quickIncomeSource").value);
  byId("quickInvestmentType").innerHTML = optionHtml(investmentTypes, byId("quickInvestmentType").value);
  byId("quickExpenseAccount").innerHTML = accountOptions(byId("quickExpenseAccount").value, function (acc) { return acc.includeExpense; });
  byId("quickInvestmentAccount").innerHTML = accountOptions(byId("quickInvestmentAccount").value, function (acc) { return acc.includeAsset || !acc.includeExpense; });

  ["quickIncomeDate", "quickExpenseDate", "quickInvestmentDate"].forEach(function (id) { byId(id).value = today(); });
  ["quickIncomeMonth", "quickExpenseMonth", "quickInvestmentMonth"].forEach(function (id) { byId(id).value = currentMonth(); });

  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  var target = byId(amountMap[type]);
  if (target) target.focus();
}
function bindQuickModalSubmit() {
  byId("quickFormIncome").addEventListener("submit", function (e) {
    e.preventDefault();
    if (!upsert(state.incomes, {
      id: uid(),
      date: byId("quickIncomeDate").value,
      month: byId("quickIncomeMonth").value,
      source: byId("quickIncomeSource").value,
      amount: numberValue(byId("quickIncomeAmount").value),
      note: byId("quickIncomeNote").value.trim()
    })) return;
    this.reset();
    closeQuickModal();
    renderAll();
  });
  byId("quickFormExpense").addEventListener("submit", function (e) {
    e.preventDefault();
    if (!upsert(state.expenses, {
      id: uid(),
      date: byId("quickExpenseDate").value,
      month: byId("quickExpenseMonth").value,
      accountId: byId("quickExpenseAccount").value,
      category: byId("quickExpenseCategory").value.trim(),
      amount: numberValue(byId("quickExpenseAmount").value),
      note: byId("quickExpenseNote").value.trim()
    })) return;
    this.reset();
    closeQuickModal();
    renderAll();
  });
  byId("quickFormInvestment").addEventListener("submit", function (e) {
    e.preventDefault();
    if (!upsert(state.investments, {
      id: uid(),
      date: byId("quickInvestmentDate").value,
      month: byId("quickInvestmentMonth").value,
      accountId: byId("quickInvestmentAccount").value,
      type: byId("quickInvestmentType").value,
      amount: numberValue(byId("quickInvestmentAmount").value),
      product: byId("quickInvestmentProduct").value.trim(),
      note: byId("quickInvestmentNote").value.trim()
    })) return;
    this.reset();
    closeQuickModal();
    renderAll();
  });
}
function upsert(list, item) {
  var index = list.findIndex(function (row) { return row.id === item.id; });
  var previous = index >= 0 ? list[index] : null;
  if (index >= 0) list[index] = item; else list.push(item);
  if (save()) return true;
  if (index >= 0) list[index] = previous; else list.pop();
  return false;
}
function handleSubmit() {
  byId("incomeForm").addEventListener("submit", function (e) { e.preventDefault(); if (!upsert(state.incomes, { id: byId("incomeId").value || uid(), date: byId("incomeDate").value, month: byId("incomeMonth").value, source: byId("incomeSource").value, amount: numberValue(byId("incomeAmount").value), note: byId("incomeNote").value.trim() })) return; resetForm("income"); closeForm("income"); renderAll(); });
  byId("accountForm").addEventListener("submit", function (e) { e.preventDefault(); if (!upsert(state.accounts, { id: byId("accountId").value || uid(), name: byId("accountName").value.trim(), type: byId("accountType").value, budgetPercent: numberValue(byId("accountBudgetPercent").value), fixedBudget: byId("accountFixed").checked, includeExpense: byId("accountExpense").checked, includeAsset: byId("accountAsset").checked, target: numberValue(byId("accountTarget").value), note: byId("accountNote").value.trim() })) return; resetForm("account"); closeForm("account"); renderAll(); });
  byId("expenseForm").addEventListener("submit", function (e) { e.preventDefault(); if (!upsert(state.expenses, { id: byId("expenseId").value || uid(), date: byId("expenseDate").value, month: byId("expenseMonth").value, accountId: byId("expenseAccount").value, category: byId("expenseCategory").value.trim(), amount: numberValue(byId("expenseAmount").value), note: byId("expenseNote").value.trim() })) return; resetForm("expense"); closeForm("expense"); renderAll(); });
  byId("investmentForm").addEventListener("submit", function (e) { e.preventDefault(); if (!upsert(state.investments, { id: byId("investmentId").value || uid(), date: byId("investmentDate").value, month: byId("investmentMonth").value, accountId: byId("investmentAccount").value, type: byId("investmentType").value, amount: numberValue(byId("investmentAmount").value), product: byId("investmentProduct").value.trim(), note: byId("investmentNote").value.trim() })) return; resetForm("investment"); closeForm("investment"); renderAll(); });
  byId("snapshotForm").addEventListener("submit", function (e) { e.preventDefault(); if (!upsert(state.snapshots, { id: byId("snapshotId").value || uid(), date: byId("snapshotDate").value, month: byId("snapshotMonth").value, accountId: byId("snapshotAccount").value, marketValue: numberValue(byId("snapshotMarketValue").value), principal: numberValue(byId("snapshotPrincipal").value), note: byId("snapshotNote").value.trim() })) return; resetForm("snapshot"); closeForm("snapshot"); renderAll(); });
}
function bindClicks() {
  document.addEventListener("click", function (event) {
    var tab = event.target.closest(".tab");
    if (tab) { document.querySelectorAll(".tab").forEach(function (x) { x.classList.remove("active"); }); document.querySelectorAll(".view").forEach(function (x) { x.classList.remove("active"); }); tab.classList.add("active"); byId(tab.dataset.view).classList.add("active"); return; }
    var openViewBtn = event.target.closest("[data-action=\"open-view\"]");
    if (openViewBtn) {
      var targetView = openViewBtn.dataset.view;
      if (!targetView || !byId(targetView)) return;
      document.querySelectorAll(".tab").forEach(function (x) { x.classList.remove("active"); });
      document.querySelectorAll(".view").forEach(function (x) { x.classList.remove("active"); });
      var targetTab = document.querySelector(".tab[data-view=\"" + targetView + "\"]");
      if (targetTab) targetTab.classList.add("active");
      byId(targetView).classList.add("active");
      return;
    }
    var addBtn = event.target.closest("[data-open-form]");
    if (addBtn) { var p = addBtn.dataset.openForm; resetForm(p); openForm(p); return; }
    var quick = event.target.closest("[data-quick-action]");
    if (quick) { openQuickEntry(quick.dataset.quickAction); return; }
    if (event.target.closest("[data-quick-close]")) { closeQuickModal(); return; }
    if (event.target.closest("[data-action=\"set-expense-view\"]")) { expenseViewMode = event.target.closest("[data-action=\"set-expense-view\"]").dataset.viewMode || "list"; renderExpenses(); return; }
    if (event.target.closest("[data-action=\"open-expense-day\"]")) { selectedExpenseDate = event.target.closest("[data-action=\"open-expense-day\"]").dataset.date || ""; renderExpenses(); return; }
    var btn = event.target.closest("[data-action]"); if (!btn) return;
    if (btn.dataset.action === "delete") removeRecord(btn.dataset.type, btn.dataset.id);
    if (btn.dataset.action === "edit") editRecord(btn.dataset.type, btn.dataset.id);
  });
  byId("currentMonth").addEventListener("change", function () { ["income", "expense", "investment", "snapshot"].forEach(function (p) { var el = byId(p + "Month"); if (el && !byId(p + "Id").value) el.value = currentMonth(); }); renderAll(); });
  ["income", "expense", "investment", "snapshot"].forEach(function (p) { byId(p + "Date").addEventListener("change", function () { if (this.value) byId(p + "Month").value = monthOf(this.value); }); byId("cancel" + p.charAt(0).toUpperCase() + p.slice(1) + "Edit").addEventListener("click", function () { resetForm(p); closeForm(p); }); });
  byId("cancelAccountEdit").addEventListener("click", function () { resetForm("account"); closeForm("account"); });
  byId("saveRules").addEventListener("click", function () { var previous = state.rules; state.rules = byId("rulesText").value; if (save()) { renderAll(); alert("规则已保存"); } else { state.rules = previous; } });
  byId("saveMonthlyPlan").addEventListener("click", function () { var month = currentMonth(), incomeRaw = byId("plannedIncome").value.trim(), payday = parseInt(byId("plannedPayday").value, 10) || 15, previousPlans = Object.assign({}, state.monthlyPlans || {}); if (!state.monthlyPlans) state.monthlyPlans = {}; state.monthlyPlans[month] = { plannedIncome: incomeRaw === "" ? "" : numberValue(incomeRaw), payday: Math.min(31, Math.max(1, payday)) }; if (save()) { renderAll(); alert("本月计划已保存"); } else { state.monthlyPlans = previousPlans; } });
  byId("exportData").addEventListener("click", exportData); byId("importData").addEventListener("click", importData);
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && activeQuickType) closeQuickModal();
  });
}
function removeRecord(type, id) { if (!confirm("确定删除这条数据吗？")) return; var map = { income: "incomes", expense: "expenses", investment: "investments", snapshot: "snapshots", account: "accounts" }, key = map[type]; if (!key) return; if (type === "account") { var used = state.expenses.some(function (x) { return x.accountId === id; }) || state.investments.some(function (x) { return x.accountId === id; }) || state.snapshots.some(function (x) { return x.accountId === id; }); if (used && !confirm("这个账户已有记录，删除后历史记录会显示为已删除账户。继续吗？")) return; } var previous = state[key]; state[key] = state[key].filter(function (item) { return item.id !== id; }); if (save()) renderAll(); else state[key] = previous; }
function editRecord(type, id) {
  if (type === "income") { var income = state.incomes.find(function (x) { return x.id === id; }); if (!income) return; openForm("income"); byId("incomeFormTitle").textContent = "编辑收入"; byId("incomeId").value = income.id; byId("incomeDate").value = income.date; byId("incomeMonth").value = income.month; byId("incomeSource").value = income.source; byId("incomeAmount").value = income.amount; byId("incomeNote").value = income.note || ""; }
  if (type === "account") { var account = state.accounts.find(function (x) { return x.id === id; }); if (!account) return; openForm("account"); byId("accountFormTitle").textContent = "编辑账户"; byId("accountId").value = account.id; byId("accountName").value = account.name; byId("accountType").value = account.type; byId("accountBudgetPercent").value = account.budgetPercent || ""; byId("accountTarget").value = account.target || ""; byId("accountFixed").checked = !!account.fixedBudget; byId("accountExpense").checked = !!account.includeExpense; byId("accountAsset").checked = !!account.includeAsset; byId("accountNote").value = account.note || ""; }
  if (type === "expense") { var expense = state.expenses.find(function (x) { return x.id === id; }); if (!expense) return; openForm("expense"); byId("expenseFormTitle").textContent = "编辑支出"; byId("expenseId").value = expense.id; byId("expenseDate").value = expense.date; byId("expenseMonth").value = expense.month; byId("expenseAccount").value = expense.accountId; byId("expenseCategory").value = expense.category; byId("expenseAmount").value = expense.amount; byId("expenseNote").value = expense.note || ""; }
  if (type === "investment") { var inv = state.investments.find(function (x) { return x.id === id; }); if (!inv) return; openForm("investment"); byId("investmentFormTitle").textContent = "编辑投资/储蓄"; byId("investmentId").value = inv.id; byId("investmentDate").value = inv.date; byId("investmentMonth").value = inv.month; byId("investmentAccount").value = inv.accountId; byId("investmentType").value = inv.type; byId("investmentAmount").value = inv.amount; byId("investmentProduct").value = inv.product || ""; byId("investmentNote").value = inv.note || ""; }
  if (type === "snapshot") { var snap = state.snapshots.find(function (x) { return x.id === id; }); if (!snap) return; openForm("snapshot"); byId("snapshotFormTitle").textContent = "编辑资产快照"; byId("snapshotId").value = snap.id; byId("snapshotDate").value = snap.date; byId("snapshotMonth").value = snap.month; byId("snapshotAccount").value = snap.accountId; byId("snapshotMarketValue").value = snap.marketValue; byId("snapshotPrincipal").value = snap.principal; byId("snapshotNote").value = snap.note || ""; }
}
function downloadStateBackup(payload, fileName) { var blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }), url = URL.createObjectURL(blob), a = document.createElement("a"); a.href = url; a.download = fileName; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url); }
function exportData() { downloadStateBackup(state, "money-os-backup_" + backupTimestamp() + ".json"); }
function importData() {
  var file = byId("importFile").files[0];
  if (!file) { alert("请先选择 JSON 文件"); return; }
  var reader = new FileReader();
  reader.onload = function () {
    var next;
    try {
      next = normalizeState(JSON.parse(reader.result));
    } catch (err) {
      alert("导入失败：JSON 文件格式不正确");
      return;
    }
    downloadStateBackup(state, "money-os-backup-before-import_" + backupTimestamp() + ".json");
    if (!confirm("已准备导入备份文件。系统会先导出当前数据作为安全备份。确认继续导入吗？")) return;
    var previous = state;
    state = next;
    if (save()) {
      renderAll();
      alert("导入完成");
    } else {
      state = previous;
    }
  };
  reader.readAsText(file, "UTF-8");
}
function init() { renderTodayWidget(); setInterval(renderTodayWidget, 30000); byId("currentMonth").value = monthOf(today()); ["income", "expense", "investment", "snapshot"].forEach(function (p) { byId(p + "Date").value = today(); byId(p + "Month").value = currentMonth(); }); syncSelects(); handleSubmit(); bindQuickModalSubmit(); bindClicks(); renderAll(); }
init();

