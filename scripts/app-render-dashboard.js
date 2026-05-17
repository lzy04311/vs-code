function renderDashboard() {
  var month = currentMonth(), s = monthlySummary(month), assetSnap = assetSnapshotSummary(month);
  var todayDate = new Date().getDate();
  var salaryRatio = s.hasPlannedIncome && s.plannedIncome > 0 ? (s.income / s.plannedIncome) : null;
  var salaryReady = !!(salaryRatio != null && salaryRatio >= 0.9);
  var monthSnapshots = state.snapshots.filter(function (x) { return x.month === month; });
  var assetStatusText = !state.snapshots.length
    ? "还没有资产快照，先记录一次当前资产作为起点。"
    : (monthSnapshots.length < 2
      ? "还没有足够快照，月底再记录一次就能看到变化。"
      : (assetSnap.monthChange > 0
        ? "这个月资产正在变厚，继续保持记录节奏。"
        : (assetSnap.monthChange < 0 ? "本月资产出现回撤，先观察，不急着判断。" : "本月资产暂时平稳，继续记录即可。")));
  var salaryStatus = !s.hasPlannedIncome ? "等待填写计划收入" : (salaryReady ? "工资已到账" : "等待工资到账");
  var salaryHint = "系统按实际流水更新中";

  byId("mainAssetValue").textContent = money(assetSnap.totalAsset || s.asset);
  byId("mainSystemStatus").textContent = assetStatusText;
  byId("mainSystemStatus").className = "cockpit-status " + (!state.snapshots.length || monthSnapshots.length < 2 ? "warning" : (assetSnap.monthChange >= 0 ? "positive" : "negative"));
  if (state.snapshots.length) byId("mainAssetTrack").innerHTML = "<div class=\"asset-track-item\"><span>累计本金</span><strong>" + money(assetSnap.totalPrincipal) + "</strong></div><div class=\"asset-track-item\"><span>累计盈亏</span><strong class=\"" + (assetSnap.pnl >= 0 ? "positive" : "negative") + "\">" + money(assetSnap.pnl) + "</strong></div><div class=\"asset-track-item\"><span>收益率</span><strong class=\"" + ((assetSnap.roi || 0) >= 0 ? "positive" : "negative") + "\">" + (assetSnap.roi == null ? "--" : assetSnap.roi.toFixed(2) + "%") + "</strong></div><div class=\"asset-track-item\"><span>本月变化</span><strong class=\"" + (assetSnap.monthChange == null ? "warning" : (assetSnap.monthChange >= 0 ? "positive" : "negative")) + "\">" + (assetSnap.monthChange == null ? "快照不足" : money(assetSnap.monthChange)) + "</strong></div>";
  else byId("mainAssetTrack").innerHTML = "<div class=\"empty-action\">还没有资产快照，先记录一次当前资产作为起点。</div>";

  byId("flowActual").textContent = money(s.income);
  byId("flowExpense").textContent = money(s.expense);
  byId("flowSurplus").textContent = money(s.surplus);
  byId("flowSurplus").className = s.surplus >= 0 ? "positive" : "negative";

  byId("salaryStatus").textContent = salaryStatus;
  byId("salaryStatus").className = !s.hasPlannedIncome ? "warning" : (salaryReady ? "positive" : "warning");
  byId("salaryRatio").textContent = money(s.income);
  byId("salaryHint").textContent = salaryHint;
  byId("salaryHint").className = "positive";

  byId("budgetTotalValue").textContent = s.hasPlannedIncome ? money(s.budget) : "待填写计划收入";
  byId("budgetExpenseValue").textContent = money(s.expense);
  byId("budgetBalanceValue").textContent = s.hasPlannedIncome ? money(s.budgetBalance) : "待填写计划收入";
  byId("budgetBalanceValue").className = !s.hasPlannedIncome ? "" : (s.budgetBalance >= 0 ? "positive" : "negative");
  renderDashboardTrend(month);
  renderDashboardPies(month);
  var displayAccounts = state.accounts.slice();
  var idxEmergency = displayAccounts.findIndex(function (a) { return a.name === "保命钱"; });
  var idxFree = displayAccounts.findIndex(function (a) { return a.name === "败家额度"; });
  if (idxEmergency >= 0 && idxFree >= 0) {
    var temp = displayAccounts[idxEmergency];
    displayAccounts[idxEmergency] = displayAccounts[idxFree];
    displayAccounts[idxFree] = temp;
  }
  byId("accountOverview").innerHTML = displayAccounts.length ? displayAccounts.map(function (account) {
    var spent = monthlyExpense(account.id, month), balance = accountBalance(account, month), target = numberValue(account.target), budget = accountBudgetAmount(account, month), hasBudget = budget != null;
    var invested = monthlyInvestment(account.id, month);
    var remain = hasBudget ? Math.max(0, budget - spent) : null;
    var distance = target > 0 ? Math.max(0, target - balance) : 0;
    var progressLabel = "本月投入完成", progressPct = 0, progressText = "待填写计划收入";
    if (account.includeExpense) {
      progressLabel = "剩余额度";
      progressPct = hasBudget && budget > 0 ? Math.max(0, Math.min(100, remain / budget * 100)) : 0;
      progressText = hasBudget && budget > 0 ? (money(remain) + " / " + money(budget)) : "待填写计划收入";
    } else if (target > 0) {
      progressLabel = "目标进度";
      progressPct = Math.min(100, balance / target * 100);
      progressText = money(balance) + " / " + money(target);
    } else {
      progressPct = hasBudget && budget > 0 ? Math.min(100, invested / budget * 100) : 0;
      progressText = hasBudget && budget > 0 ? (money(invested) + " / " + money(budget)) : "待填写计划收入";
    }
    var role = accountRole(account);
    var status = accountStatus(account, month);
    var tip = role.tip || account.note || "按你的节奏稳步推进";
    var metricHtml = "";
    if (account.includeExpense) {
      metricHtml += "<div class=\"metric-item\"><span>预算比例</span><strong>" + numberValue(account.budgetPercent).toFixed(1) + "%</strong></div>";
      metricHtml += "<div class=\"metric-item\"><span>本月预算</span><strong>" + esc(hasBudget ? money(budget) : "待填写计划收入") + "</strong></div>";
      metricHtml += "<div class=\"metric-item\"><span>已使用</span><strong>" + esc(money(spent)) + "</strong></div>";
      metricHtml += "<div class=\"metric-item\"><span>剩余额度</span><strong>" + esc(hasBudget ? money(remain) : "待填写计划收入") + "</strong></div>";
    } else {
      metricHtml += "<div class=\"metric-item\"><span>预算比例</span><strong>" + numberValue(account.budgetPercent).toFixed(1) + "%</strong></div>";
      metricHtml += "<div class=\"metric-item\"><span>本月计划投入</span><strong>" + esc(hasBudget ? money(budget) : "待填写计划收入") + "</strong></div>";
      metricHtml += "<div class=\"metric-item\"><span>当前金额</span><strong>" + esc(money(balance)) + "</strong></div>";
      metricHtml += "<div class=\"metric-item\"><span>本月已投入</span><strong>" + esc(money(invested)) + "</strong></div>";
      if (target > 0) {
        metricHtml += "<div class=\"metric-item\"><span>目标金额</span><strong>" + esc(money(target)) + "</strong></div>";
        metricHtml += "<div class=\"metric-item\"><span>距离目标</span><strong>" + esc(money(distance)) + "</strong></div>";
      }
    }
    return "<article class=\"account-card role-account-card\" style=\"--account-color:" + (role.color || "#B9A898") + "\">"
      + "<div class=\"role-card-head\">"
      + "<div class=\"role-title\">"
      + "<div class=\"role-icon\">" + esc(role.emoji || "📦") + "</div>"
      + "<div><h3>" + esc(account.name) + "</h3><p>" + esc(account.type) + "</p></div>"
      + "</div>"
      + "<span class=\"status-pill " + esc(status.className || "") + "\">" + esc(status.text) + "</span>"
      + "</div>"
      + "<p class=\"role-desc\">" + esc(role.desc || "自定义资金模块") + "</p>"
      + "<div class=\"role-metrics\">"
      + metricHtml
      + "</div>"
      + "<div class=\"role-progress-label\"><span>" + esc(progressLabel) + "</span><strong>" + esc(progressText) + "</strong></div>"
      + "<div class=\"role-progress-wrap\"><span class=\"role-progress-dot\">✦</span><div class=\"progress role-progress\"><span style=\"width:" + progressPct + "%\"></span></div></div>"
      + "<div class=\"role-tip\">" + esc(account.note || tip) + "</div>"
      + "</article>";
  }).join("") : empty("还没有账户。", "先建立几个资金角色，比如生存专项拨款、保命钱、败家额度。", "", "🧱");
}

