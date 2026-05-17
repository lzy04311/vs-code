function renderAssets() {
  var month = currentMonth(), summary = assetSnapshotSummary(month), list = state.snapshots.filter(function (x) { return x.month === month; });
  var monthSnapshots = state.snapshots.filter(function (x) { return x.month === month; });
  var end = monthEndDate(month);
  var latest = state.snapshots.filter(function (x) { return String(x.date || "") <= end; }).sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); })[0] || null;
  var monthState = !state.snapshots.length ? "快照不足" : (monthSnapshots.length < 2 ? "快照不足" : (summary.monthChange > 0 ? "增长" : (summary.monthChange < 0 ? "回撤" : "平稳")));
  var stateText = !state.snapshots.length
    ? "还没有资产快照，先记录一次当前资产作为起点。"
    : (monthSnapshots.length < 2
      ? "快照还不够，月底再记录一次就能看到变化。"
      : (summary.monthChange > 0 ? "这个月资产正在变厚，继续保持记录节奏。" : (summary.monthChange < 0 ? "本月资产出现回撤，先观察，不急着判断。" : "本月资产暂时平稳，继续记录即可。")));
  byId("assetsOverview").innerHTML = "<article class=\"card assets-master-card\"><h3 class=\"assets-card-title\">资产总览</h3><div class=\"label\">当前总资产</div><div class=\"master-asset positive\">" + money(summary.totalAsset) + "</div><div class=\"assets-master-metrics\"><div class=\"metric\"><span>累计本金</span><strong>" + money(summary.totalPrincipal) + "</strong></div><div class=\"metric\"><span>累计盈亏</span><strong class=\"" + (summary.pnl >= 0 ? "positive" : "negative") + "\">" + money(summary.pnl) + "</strong></div><div class=\"metric\"><span>收益率</span><strong class=\"" + ((summary.roi || 0) >= 0 ? "positive" : "negative") + "\">" + (summary.roi == null ? "--" : summary.roi.toFixed(2) + "%") + "</strong></div><div class=\"metric\"><span>本月变化</span><strong class=\"" + (summary.monthChange == null ? "warning" : (summary.monthChange >= 0 ? "positive" : "negative")) + "\">" + (summary.monthChange == null ? "快照不足" : money(summary.monthChange)) + "</strong></div></div></article>";
  byId("assetsStatusCard").innerHTML = "<div class=\"assets-state-head\"><h3>资产状态</h3><span class=\"status-pill " + (monthState === "回撤" ? "negative" : (monthState === "增长" ? "positive" : "warning")) + "\">" + monthState + "</span></div><div class=\"assets-state-row\"><span>最新快照时间</span><strong>" + esc(latest ? latest.date : "--") + "</strong></div><div class=\"assets-state-row\"><span>本月资产状态</span><strong>" + esc(monthState) + "</strong></div><div class=\"assets-state-text\">" + esc(stateText) + "</div>";
  var grouped = {};
  state.snapshots.filter(function (x) { return String(x.date || "") <= end; }).forEach(function (x) {
    if (!grouped[x.date]) grouped[x.date] = { date: x.date, marketValue: 0, principal: 0 };
    grouped[x.date].marketValue += numberValue(x.marketValue);
    grouped[x.date].principal += numberValue(x.principal);
  });
  var points = Object.keys(grouped).sort().map(function (d) { return grouped[d]; });
  if (points.length < 2) {
    byId("assetsTrendCard").innerHTML = "<h3 class=\"assets-card-title\">资产收益曲线</h3>" + empty("快照还不够，至少记录两个日期后才能看到资产曲线。", "", "", "📉");
  } else {
    var w = 780, h = 220, pad = 28;
    var allVals = points.reduce(function (arr, p) { arr.push(p.marketValue, p.principal); return arr; }, []);
    var minV = Math.min.apply(null, allVals), maxV = Math.max.apply(null, allVals);
    if (maxV === minV) maxV = minV + 1;
    var dx = (w - pad * 2) / (points.length - 1);
    function y(v) { return (h - pad) - (v - minV) / (maxV - minV) * (h - pad * 2); }
    function lineFor(key) { return points.map(function (p, i) { return (pad + i * dx).toFixed(1) + "," + y(p[key]).toFixed(1); }).join(" "); }
    var up = points[points.length - 1].marketValue >= points[0].marketValue;
    var assetStroke = up ? "#6F9F70" : "#D66A5C";
    var dateLabels = points.map(function (p, i) { return (i % Math.ceil(points.length / 6) === 0 || i === points.length - 1) ? ("<span>" + esc(p.date.slice(5)) + "</span>") : "<span></span>"; }).join("");
    byId("assetsTrendCard").innerHTML = "<h3 class=\"assets-card-title\">资产收益曲线</h3><div class=\"assets-trend-legend\"><span class=\"dot asset\"></span>总资产<span class=\"dot principal\"></span>累计本金</div><div class=\"assets-trend-svg\"><svg viewBox=\"0 0 " + w + " " + h + "\" role=\"img\"><polyline points=\"" + lineFor("principal") + "\" fill=\"none\" stroke=\"#BCA88E\" stroke-width=\"2.2\" stroke-dasharray=\"5 4\"></polyline><polyline points=\"" + lineFor("marketValue") + "\" fill=\"none\" stroke=\"" + assetStroke + "\" stroke-width=\"3\"></polyline></svg></div><div class=\"assets-trend-axis\">" + dateLabels + "</div>";
  }
  var fallbackTip = summary.fallbackAccounts.length ? ("｜估算账户：" + summary.fallbackAccounts.join("、") + "（该账户使用投入净额估算）") : "";
  byId("snapshotSummary").textContent = month + " 共 " + list.length + " 条快照记录" + fallbackTip;
  byId("snapshotList").innerHTML = list.length ? list.slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); }).map(function (item) {
    var pnl = numberValue(item.marketValue) - numberValue(item.principal), roi = numberValue(item.principal) > 0 ? pnl / numberValue(item.principal) * 100 : null;
    return "<div class=\"record-card\"><div class=\"row-title\"><span>" + esc(accountName(item.accountId)) + "</span><span class=\"badge\">资产快照</span></div><div class=\"row-meta\">日期：" + esc(item.date) + "｜月份：" + esc(item.month) + "</div><div class=\"account-mini-grid\"><div class=\"account-mini\"><span>当前市值</span><strong>" + money(item.marketValue) + "</strong></div><div class=\"account-mini\"><span>累计本金</span><strong>" + money(item.principal) + "</strong></div><div class=\"account-mini\"><span>浮动盈亏</span><strong class=\"" + (pnl >= 0 ? "positive" : "negative") + "\">" + money(pnl) + "</strong></div><div class=\"account-mini\"><span>收益率</span><strong class=\"" + ((roi || 0) >= 0 ? "positive" : "negative") + "\">" + (roi == null ? "--" : roi.toFixed(2) + "%") + "</strong></div></div><div class=\"row-meta\">备注：" + esc(item.note || "无") + "</div><div class=\"row-actions\"><button class=\"btn small ghost\" data-action=\"edit\" data-type=\"snapshot\" data-id=\"" + item.id + "\">编辑</button><button class=\"btn small danger\" data-action=\"delete\" data-type=\"snapshot\" data-id=\"" + item.id + "\">删除</button></div></div>";
  }).join("") : empty("还没有资产快照。", "先记录一次当前资产，未来的变化才有坐标。", "", "📸");
}

