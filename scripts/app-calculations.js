"use strict";

function monthlyIncome(month) { return sum(state.incomes, function (item) { return item.month === month ? item.amount : 0; }); }
function monthlyPlan(month) { var plan = state.monthlyPlans && state.monthlyPlans[month] ? state.monthlyPlans[month] : {}; var raw = plan.plannedIncome; var has = raw !== "" && raw != null && !isNaN(Number(raw)) && Number(raw) > 0; return { plannedIncome: has ? numberValue(raw) : null, hasPlannedIncome: has, payday: plan.payday ? parseInt(plan.payday, 10) : 15 }; }
function accountBudgetAmount(account, month) { var plan = monthlyPlan(month); if (!plan.hasPlannedIncome) return null; return plan.plannedIncome * numberValue(account.budgetPercent) / 100; }
function monthlyExpense(accountId, month) { return sum(state.expenses, function (item) { return item.accountId === accountId && item.month === month ? item.amount : 0; }); }
function monthlyInvestment(accountId, month) { return sum(state.investments, function (item) { if (item.accountId !== accountId || item.month !== month) return 0; return item.type === "转出" ? -item.amount : item.amount; }); }
function accountBalance(account, month) { var expense = sum(state.expenses, function (item) { return item.accountId === account.id && item.month <= month ? item.amount : 0; }); var investment = sum(state.investments, function (item) { if (item.accountId !== account.id || item.month > month) return 0; return item.type === "转出" ? -item.amount : item.amount; }); return Math.max(0, investment - expense); }
function totalBudgetPercent() { return sum(state.accounts, function (item) { return item.budgetPercent || 0; }); }
function budgetPercentMessage() { var total = Math.round(totalBudgetPercent() * 10) / 10; if (total === 100) return { text: "预算比例合计 100%，比例刚好分配完。", className: "positive" }; if (total < 100) return { text: "预算比例合计 " + total.toFixed(1) + "% ，还有 " + (100 - total).toFixed(1) + "% 未分配。", className: "positive" }; return { text: "预算比例合计 " + total.toFixed(1) + "% ，比例超出 " + (total - 100).toFixed(1) + "% ，需要调整。", className: "negative" }; }
function monthlySummary(month) { var income = monthlyIncome(month), plan = monthlyPlan(month), budget = plan.hasPlannedIncome ? sum(state.accounts, function (item) { return accountBudgetAmount(item, month); }) : 0; var expense = sum(state.expenses, function (item) { var account = state.accounts.find(function (acc) { return acc.id === item.accountId; }); return item.month === month && (!account || account.includeExpense) ? item.amount : 0; }); var invest = sum(state.investments, function (item) { return item.month === month ? (item.type === "转出" ? -item.amount : item.amount) : 0; }); var assetNet = sum(state.accounts, function (account) { return account.includeAsset ? accountBalance(account, month) : 0; }); var snap = assetSnapshotSummary(month); return { income: income, plannedIncome: plan.plannedIncome, hasPlannedIncome: plan.hasPlannedIncome, payday: plan.payday, budget: budget, expense: expense, surplus: income - expense - invest, budgetBalance: plan.hasPlannedIncome ? budget - expense : 0, investment: invest, asset: assetNet, assetNet: assetNet, assetMarketValue: snap.totalAsset, overBudget: plan.hasPlannedIncome && expense > budget && budget > 0 }; }
function cumulativeInvestmentNet(accountId, month) { return sum(state.investments, function (item) { if (item.accountId !== accountId || item.month > month) return 0; return item.type === "转出" ? -item.amount : item.amount; }); }
function latestSnapshotForAccount(accountId) {
  return state.snapshots.filter(function (x) { return x.accountId === accountId; }).sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); })[0] || null;
}
function latestSnapshotForAccountUntil(accountId, month) {
  var end = monthEndDate(month);
  return state.snapshots.filter(function (x) { return x.accountId === accountId && String(x.date || "") <= end; }).sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); })[0] || null;
}
function accountAssetValueForMonth(account, month) {
  var snap = latestSnapshotForAccountUntil(account.id, month);
  if (snap) return { value: numberValue(snap.marketValue), principal: numberValue(snap.principal), source: "snapshot", snapshotDate: snap.date };
  return { value: accountBalance(account, month), principal: cumulativeInvestmentNet(account.id, month), source: "net" };
}
function assetSnapshotSummary(month) {
  var assetAccounts = state.accounts.filter(function (a) { return a.includeAsset; });
  var totalAsset = 0, totalPrincipal = 0;
  var fallbackAccounts = [];
  assetAccounts.forEach(function (account) {
    var row = accountAssetValueForMonth(account, month);
    totalAsset += row.value;
    totalPrincipal += row.principal;
    if (row.source !== "snapshot") fallbackAccounts.push(account.name);
  });
  var pnl = totalAsset - totalPrincipal;
  var roi = totalPrincipal > 0 ? pnl / totalPrincipal * 100 : null;
  var monthSnaps = state.snapshots.filter(function (x) { return x.month === month; }).sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
  var monthChange = null;
  if (monthSnaps.length >= 2) {
    var firstDate = monthSnaps[0].date, lastDate = monthSnaps[monthSnaps.length - 1].date;
    var firstTotal = sum(monthSnaps.filter(function (x) { return x.date === firstDate; }), function (x) { return x.marketValue; });
    var lastTotal = sum(monthSnaps.filter(function (x) { return x.date === lastDate; }), function (x) { return x.marketValue; });
    monthChange = lastTotal - firstTotal;
  }
  return { totalAsset: numberValue(totalAsset), totalPrincipal: numberValue(totalPrincipal), pnl: numberValue(pnl), roi: roi, monthChange: monthChange, fallbackAccounts: fallbackAccounts };
}
function accountName(id) { var a = state.accounts.find(function (item) { return item.id === id; }); return a ? a.name : "已删除账户"; }
function accountRole(account) {
  var roleMap = {
    "生存专项拨款": { emoji: "🍚", desc: "吃饭、交通、日常刚需", color: "#F59E0B", tip: "优先守住刚需开支节奏" },
    "自我升级基金": { emoji: "🌱", desc: "身体、技能、书籍和工具", color: "#22C55E", tip: "把投入变成长期复利" },
    "纳纳你是我的神": { emoji: "🚀", desc: "长期投资主仓，只投不短炒", color: "#8B5CF6", tip: "主仓重纪律，不追涨杀跌" },
    "流动资金（子弹）": { emoji: "🛡️", desc: "短债、现金、可调度资金", color: "#06B6D4", tip: "保持流动性，随时可调度" },
    "与大A斗智斗勇专项基金": { emoji: "🎲", desc: "兴趣仓，永远不能膨胀", color: "#EF4444", tip: "仓位可玩，但上限要硬" },
    "保命钱": { emoji: "💰", desc: "应急金、租房、安全垫", color: "#EAB308", tip: "先稳住底盘，再谈进攻" },
    "败家额度": { emoji: "☕", desc: "小确幸预算，花完就停", color: "#EC4899", tip: "放松可以，边界更重要" }
  };
  return roleMap[account.name] || { emoji: "📦", desc: "自定义资金模块", color: "#B9A898", tip: "按你的策略持续优化" };
}
function accountVisual(account) {
  var byType = { "长期投资": "#E97855", "短期储蓄": "#8FBC8F", "应急金": "#F4C95D", "生活消费": "#F0A76B", "自我投资": "#8FBC8F", "自由支配": "#DFAE72", "其他": "#7DB7D9" };
  var role = accountRole(account);
  return { color: role.color || byType[account.type] || byType["其他"], emoji: role.emoji };
}
function accountStatus(account, month) {
  var plan = monthlyPlan(month);
  var budget = accountBudgetAmount(account, month);
  var spent = monthlyExpense(account.id, month);
  var current = accountBalance(account, month);
  var target = numberValue(account.target);
  var investNet = monthlyInvestment(account.id, month);
  if (account.includeExpense) {
    if (!plan.hasPlannedIncome) return { text: "待填写计划收入", className: "warning" };
    if (budget > 0) {
      var ratio = spent / budget;
      if (ratio >= 1) return { text: "已超支", className: "negative" };
      if (ratio >= 0.7) return { text: "接近上限", className: "warning" };
    }
    return { text: "正常", className: "positive" };
  }
  if (target > 0) {
    if (current >= target) return { text: "目标已达成", className: "positive" };
    return { text: "目标推进中", className: "warning" };
  }
  if (numberValue(account.budgetPercent) > 0 && investNet === 0) return { text: "待执行", className: "warning" };
  if (investNet > 0) return { text: "已投入", className: "positive" };
  return { text: "继续积累", className: "" };
}

