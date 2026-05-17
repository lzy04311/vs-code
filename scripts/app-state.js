"use strict";

var STORAGE_KEY = "general_money_manager_v1";
var CURRENT_SCHEMA_VERSION = 2;
var incomeSources = ["工资", "奖金", "副业", "其他"];
var accountTypes = ["生活消费", "自我投资", "长期投资", "短期储蓄", "应急金", "自由支配", "其他"];
var investmentTypes = ["投资", "储蓄", "转入", "转出"];
var accountNameMigration = { "生活费": "生存专项拨款", "自我投资": "自我升级基金", "纳斯达克": "纳纳你是我的神", "短债/现金": "流动资金（子弹）", "A股玩耍仓": "与大A斗智斗勇专项基金", "租房/应急金": "保命钱", "自由支配": "败家额度" };
var defaultBudgetPercents = { "生存专项拨款": 25.8, "自我升级基金": 14.5, "纳纳你是我的神": 16.1, "流动资金（子弹）": 4.8, "与大A斗智斗勇专项基金": 1.6, "保命钱": 30.6, "败家额度": 6.5 };
var defaultRules = ["应急金达到目标前，结余优先进入应急金。", "自由支配账户不能透支。", "长期投资账户不用于生活消费。", "兴趣仓不能污染主仓。"].join("\n");
var state = loadState();
var expenseViewMode = "list";
var selectedExpenseDate = "";
var activeQuickType = "";
var lastSavedAt = null;

function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
function byId(id) { return document.getElementById(id); }
function today() { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
function backupTimestamp() { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0") + "_" + String(d.getHours()).padStart(2, "0") + String(d.getMinutes()).padStart(2, "0"); }
function savedTimeText(d) { if (!d) return "--"; return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0") + " " + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0") + ":" + String(d.getSeconds()).padStart(2, "0"); }
function updateSaveStatusUI() {
  var text = savedTimeText(lastSavedAt);
  var topEl = byId("saveStatusText");
  var dataEl = byId("dataLastSavedText");
  if (topEl) topEl.textContent = "已保存到本机 · " + text;
  if (dataEl) dataEl.textContent = text;
}
function monthOf(date) { return String(date || today()).slice(0, 7); }
function currentMonth() { return byId("currentMonth").value || monthOf(today()); }
function monthText(month) { var parts = String(month || currentMonth()).split("-"); return (parts[0] || "----") + "年" + (parts[1] || "--") + "月"; }
function updateMonthText() { var el = byId("currentMonthText"); if (el) el.textContent = monthText(currentMonth()); }
function money(n) { return "¥" + (Number(n) || 0).toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
function numberValue(n) { return Math.round((Number(n) || 0) * 100) / 100; }
function esc(str) { return String(str == null ? "" : str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;"); }
function sum(list, picker) { return list.reduce(function (total, item) { return total + numberValue(picker(item)); }, 0); }
function ensureId(item) { if (!item || typeof item !== "object") return item; if (!item.id) item.id = uid(); return item; }
function monthEndDate(month) { var y = parseInt(String(month).slice(0, 4), 10), m = parseInt(String(month).slice(5, 7), 10); if (!y || !m) return "9999-12-31"; var d = new Date(y, m, 0); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }

function loadState() { try { var raw = localStorage.getItem(STORAGE_KEY); if (raw) return normalizeState(JSON.parse(raw)); } catch (err) {} return normalizeState(null); }
function normalizeState(data) {
  var base = data && typeof data === "object" ? data : {};
  return { schemaVersion: Number(base.schemaVersion) || CURRENT_SCHEMA_VERSION, accounts: Array.isArray(base.accounts) && base.accounts.length ? base.accounts.map(normalizeAccount) : defaultAccounts(), incomes: Array.isArray(base.incomes) ? base.incomes.map(ensureId) : [], expenses: Array.isArray(base.expenses) ? base.expenses.map(ensureId) : [], investments: Array.isArray(base.investments) ? base.investments.map(ensureId) : [], snapshots: Array.isArray(base.snapshots) ? base.snapshots.map(ensureId) : [], monthlyPlans: base.monthlyPlans && typeof base.monthlyPlans === "object" ? base.monthlyPlans : {}, rules: typeof base.rules === "string" ? base.rules : defaultRules };
}
function normalizeAccount(account) {
  var normalizedName = accountNameMigration[account.name] || account.name;
  var budgetPercent = account.budgetPercent;
  if ((budgetPercent == null || budgetPercent === "") && account.budget != null) budgetPercent = Math.round((numberValue(account.budget) / 6200 * 100) * 10) / 10;
  if ((!budgetPercent || numberValue(budgetPercent) === 0) && defaultBudgetPercents[normalizedName] != null) budgetPercent = defaultBudgetPercents[normalizedName];
  return { id: account.id || uid(), name: normalizedName || "未命名账户", type: accountTypes.indexOf(account.type) >= 0 ? account.type : "其他", budgetPercent: numberValue(budgetPercent), fixedBudget: !!account.fixedBudget, includeExpense: !!account.includeExpense, includeAsset: !!account.includeAsset, target: numberValue(account.target), note: account.note || "" };
}
function defaultAccounts() {
  return [
    { id: uid(), name: "生存专项拨款", type: "生活消费", budgetPercent: defaultBudgetPercents["生存专项拨款"], fixedBudget: true, includeExpense: true, includeAsset: false, target: 0, note: "" },
    { id: uid(), name: "自我升级基金", type: "自我投资", budgetPercent: defaultBudgetPercents["自我升级基金"], fixedBudget: true, includeExpense: true, includeAsset: false, target: 0, note: "" },
    { id: uid(), name: "纳纳你是我的神", type: "长期投资", budgetPercent: defaultBudgetPercents["纳纳你是我的神"], fixedBudget: true, includeExpense: false, includeAsset: true, target: 0, note: "" },
    { id: uid(), name: "流动资金（子弹）", type: "短期储蓄", budgetPercent: defaultBudgetPercents["流动资金（子弹）"], fixedBudget: true, includeExpense: false, includeAsset: true, target: 0, note: "" },
    { id: uid(), name: "与大A斗智斗勇专项基金", type: "长期投资", budgetPercent: defaultBudgetPercents["与大A斗智斗勇专项基金"], fixedBudget: true, includeExpense: false, includeAsset: true, target: 0, note: "兴趣仓" },
    { id: uid(), name: "保命钱", type: "应急金", budgetPercent: defaultBudgetPercents["保命钱"], fixedBudget: true, includeExpense: false, includeAsset: true, target: 25000, note: "" },
    { id: uid(), name: "败家额度", type: "自由支配", budgetPercent: defaultBudgetPercents["败家额度"], fixedBudget: true, includeExpense: true, includeAsset: false, target: 0, note: "" }
  ];
}
function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    lastSavedAt = new Date();
    updateSaveStatusUI();
    return true;
  } catch (err) {
    alert("保存失败：浏览器本地存储空间可能已满，请先导出备份。");
    return false;
  }
}


