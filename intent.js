(function () {
  const input = document.getElementById("queryInput");
  const classifyBtn = document.getElementById("classifyBtn");
  const resultArea = document.getElementById("resultArea");
  const resultStatus = document.getElementById("resultStatus");
  const charCount = document.getElementById("charCount");
  const thresholdRange = document.getElementById("thresholdRange");
  const thresholdValue = document.getElementById("thresholdValue");
  const historyList = document.getElementById("historyList");
  const clearHistory = document.getElementById("clearHistory");
  const chips = Array.from(document.querySelectorAll(".chip"));

  let history = [];
  let currentResult = null;
  let isClassifying = false;

  const intentMeta = {
    "条款咨询": { route: "条款解读智能体", color: "blue" },
    "理赔咨询": { route: "理赔初审智能体", color: "teal" },
    "退保咨询": { route: "保单服务流程", color: "amber" },
    "产品咨询": { route: "产品咨询智能体", color: "blue" },
    "核保咨询": { route: "智能核保智能体", color: "teal" },
    "投诉建议": { route: "人工客服优先", color: "red" },
    "售后服务": { route: "保单服务流程", color: "amber" },
    "闲聊": { route: "通用对话流程", color: "gray" }
  };

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function updateCount() {
    charCount.textContent = input.value.length + " / 200";
  }

  function baseScores(text) {
    const scores = {
      "条款咨询": 0.06,
      "理赔咨询": 0.05,
      "退保咨询": 0.04,
      "产品咨询": 0.05,
      "核保咨询": 0.04,
      "投诉建议": 0.03,
      "售后服务": 0.04,
      "闲聊": 0.08
    };

    const rules = [
      { keywords: ["等待期", "条款", "免责", "保什么", "不保", "确诊", "现金价值", "合同"], add: 0.82, target: "条款咨询" },
      { keywords: ["理赔", "出险", "报案", "赔付", "报销", "材料", "病例", "发票"], add: 0.84, target: "理赔咨询" },
      { keywords: ["退保", "退钱", "不交了", "取消", "能退多少", "现金价值"], add: 0.88, target: "退保咨询" },
      { keywords: ["产品", "推荐", "买什么", "对比", "A款", "B款", "保障"], add: 0.7, target: "产品咨询" },
      { keywords: ["核保", "投保", "健康告知", "体检", "加费", "拒保", "除外", "既往症"], add: 0.78, target: "核保咨询" },
      { keywords: ["投诉", "太差", "欺骗", "误导", "垃圾", "银保监", "举报"], add: 0.9, target: "投诉建议" },
      { keywords: ["修改", "变更", "续保", "缴费", "保单", "地址", "电话"], add: 0.68, target: "售后服务" },
      { keywords: ["你好", "在吗", "hello", "hi", "谢谢"], add: 0.84, target: "闲聊" }
    ];

    rules.forEach(function (rule) {
      const matched = rule.keywords.some(function (keyword) {
        return text.toLowerCase().includes(keyword.toLowerCase());
      });
      if (matched) scores[rule.target] += rule.add;
    });

    if (/多少钱|费用|价格|贵|便宜/.test(text)) scores["退保咨询"] += 0.12;
    if (/买|购买|推荐|适合/.test(text)) scores["产品咨询"] += 0.16;
    if (/生病|住院|手术|治疗/.test(text)) scores["理赔咨询"] += 0.1;
    if (/之前|上次|那个|这款/.test(text)) scores["条款咨询"] += 0.08;
    if (/退保|退款/.test(text) && /多少|钱|现金/.test(text)) scores["退保咨询"] += 0.12;

    const normalized = Object.keys(scores).map(function (name) {
      return { name: name, score: Math.min(0.98, scores[name]) };
    });

    const total = normalized.reduce(function (sum, item) {
      return sum + Math.exp(item.score * 3);
    }, 0);

    return normalized.map(function (item) {
      return {
        name: item.name,
        score: Math.exp(item.score * 3) / total
      };
    }).sort(function (a, b) {
      return b.score - a.score;
    });
  }

  function renderResult(result) {
    currentResult = result;
    const threshold = Number(thresholdRange.value);
    const top = result[0];
    const meta = intentMeta[top.name];
    const routed = top.score >= threshold;
    const visible = result.slice(0, 6);

    resultStatus.textContent = routed ? "识别完成" : "低置信度";
    resultStatus.className = "badge " + (routed ? "badge-green" : "badge-amber");

    resultArea.className = "stack";
    resultArea.innerHTML = `
      <div class="result-hero">
        <div class="result-kicker">TOP 1 INTENT</div>
        <div class="result-main">
          <div>
            <h3>${escapeHtml(top.name)}</h3>
            <p>建议路由：${escapeHtml(routed ? meta.route : "人工客服 / 通用对话")}</p>
          </div>
          <div class="confidence-ring" style="--value: ${(top.score * 100).toFixed(1)}">
            <span>${(top.score * 100).toFixed(1)}%</span>
          </div>
        </div>
      </div>
      <div>
        <div class="field-label"><span>意图概率分布</span><span class="field-hint">阈值 ${threshold.toFixed(2)}</span></div>
        <div class="bar-list">
          ${visible.map(function (item) {
            const percent = (item.score * 100).toFixed(1);
            const passed = item.score >= threshold;
            return `
              <div class="bar-item">
                <span class="bar-name">${escapeHtml(item.name)}${passed ? "" : " ·"}</span>
                <div class="bar-track"><div class="bar-fill" data-width="${percent}" style="width: 0; ${passed ? "" : "opacity: .45;"}"></div></div>
                <span class="bar-value">${percent}%</span>
              </div>
            `;
          }).join("")}
        </div>
      </div>
      <div class="notice" style="${routed ? "" : "border-color: #fde68a; color: #92400e; background: #fffbeb;"}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5v.5"/></svg>
        <div>${routed ? `主意图已超过阈值，可进入「${escapeHtml(meta.route)}」。多标签场景下仍保留次级意图作为辅助特征。` : "主意图未超过阈值，建议转人工或进入通用对话，避免错误分流。"}</div>
      </div>
    `;

    requestAnimationFrame(function () {
      resultArea.querySelectorAll(".bar-fill").forEach(function (bar) {
        bar.style.width = bar.dataset.width + "%";
      });
    });
  }

  function renderHistory() {
    if (!history.length) {
      historyList.innerHTML = '<p class="muted small" style="margin-bottom: 0;">暂无识别记录</p>';
      return;
    }

    historyList.innerHTML = history.slice(0, 5).map(function (item) {
      return `
        <div class="history-item">
          <div class="history-query" title="${escapeHtml(item.query)}">${escapeHtml(item.query)}</div>
          <div class="history-meta">
            <span class="badge ${item.routed ? "badge-green" : "badge-amber"}">${escapeHtml(item.top)}</span>
            <span>${(item.score * 100).toFixed(1)}%</span>
          </div>
        </div>
      `;
    }).join("");
  }

  function classify() {
    const query = input.value.trim();
    if (!query) {
      input.focus();
      input.style.borderColor = "#fca5a5";
      setTimeout(function () { input.style.borderColor = ""; }, 900);
      return;
    }
    if (isClassifying) return;

    isClassifying = true;
    classifyBtn.disabled = true;
    classifyBtn.innerHTML = '识别中 <span class="typing"><i></i><i></i><i></i></span>';
    resultStatus.textContent = "推理中";
    resultStatus.className = "badge badge-blue";
    resultArea.className = "result-empty";
    resultArea.innerHTML = '<div><div class="empty-icon"><span class="typing"><i></i><i></i><i></i></span></div><p style="margin-bottom: 0;">正在编码文本并计算意图概率…</p></div>';

    setTimeout(function () {
      const result = baseScores(query);
      const threshold = Number(thresholdRange.value);
      const top = result[0];
      renderResult(result);
      history.unshift({
        query: query,
        top: top.name,
        score: top.score,
        routed: top.score >= threshold,
        time: new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })
      });
      history = history.slice(0, 5);
      renderHistory();
      isClassifying = false;
      classifyBtn.disabled = false;
      classifyBtn.innerHTML = '重新识别 <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>';
    }, 720);
  }

  input.addEventListener("input", updateCount);
  classifyBtn.addEventListener("click", classify);

  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      input.value = chip.textContent.trim();
      updateCount();
      chips.forEach(function (item) { item.classList.remove("active"); });
      chip.classList.add("active");
      classify();
    });
  });

  thresholdRange.addEventListener("input", function () {
    const value = Number(thresholdRange.value);
    thresholdValue.textContent = value.toFixed(2);
    if (currentResult && !isClassifying) renderResult(currentResult);
  });

  clearHistory.addEventListener("click", function () {
    history = [];
    renderHistory();
  });

  updateCount();
})();
