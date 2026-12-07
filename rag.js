(function () {
  const queryInput = document.getElementById("ragQuery");
  const searchBtn = document.getElementById("searchBtn");
  const resultArea = document.getElementById("ragResult");
  const retrievedList = document.getElementById("retrievedList");
  const ragStatus = document.getElementById("ragStatus");
  const retrieveCount = document.getElementById("retrieveCount");
  const pipeline = document.getElementById("pipeline");
  const docSearch = document.getElementById("docSearch");
  const docItems = Array.from(document.querySelectorAll(".doc-item"));
  const strategyButtons = Array.from(document.querySelectorAll("[data-strategy]"));
  const chips = Array.from(document.querySelectorAll(".chip"));

  let strategy = "hybrid";
  let activeDoc = "all";
  let isSearching = false;

  const knowledge = [
    {
      id: "ci-waiting",
      category: "重疾险",
      product: "康惠保重大疾病保险（2026 演示版）",
      clause: "2.3 等待期",
      title: "等待期内确诊重大疾病的处理",
      text: "本合同生效后，若被保险人在等待期内因发生疾病导致首次确诊合同约定的重大疾病，保险人不承担给付重大疾病保险金的责任，并无息退还已交纳的保险费，本合同终止。",
      keywords: ["等待期", "确诊", "重大疾病", "保险费"],
      answer: "根据模拟条款，等待期内因疾病首次确诊合同约定的重大疾病，通常不承担重大疾病保险金给付责任，并按条款约定退还已交保险费。具体认定需结合等待期定义、确诊时间和合同版本，建议人工复核。",
      citations: ["康惠保重大疾病保险（2026 演示版）· 2.3 等待期", "康惠保重大疾病保险（2026 演示版）· 2.4 保险责任"]
    },
    {
      id: "medical-deductible",
      category: "医疗险",
      product: "e生保百万医疗险（2026 演示版）",
      clause: "2.2 免赔额",
      title: "一般医疗保险金的免赔额约定",
      text: "一般医疗保险金年度免赔额为人民币一万元。若被保险人从其他途径已获得补偿，补偿部分不计入合理且必要的医疗费用；免赔额部分需由被保险人自行承担。",
      keywords: ["免赔额", "一万元", "医疗费用", "补偿"],
      answer: "按模拟条款，该医疗险一般医疗保险金设有一万元年度免赔额，免赔额部分不报销；若已从其他途径获得补偿，补偿部分不再重复计入。具体是否赔付仍需结合社保结算、医院范围和责任免除条款判断。",
      citations: ["e生保百万医疗险（2026 演示版）· 2.2 免赔额", "e生保百万医疗险（2026 演示版）· 2.5 补偿原则"]
    },
    {
      id: "auto-claim",
      category: "车险",
      product: "机动车综合商业保险示范条款（2026 演示版）",
      clause: "第四章 赔偿处理",
      title: "车险理赔材料与单证要求",
      text: "被保险人申请保险赔偿时，应提供保险单、驾驶证、行驶证、事故认定书或事故证明、维修发票、施救费用票据及收款账户信息。具体材料以事故类型和保险公司要求为准。",
      keywords: ["理赔", "材料", "驾驶证", "事故认定书", "维修发票"],
      answer: "按模拟条款，车险理赔通常需准备保险单、驾驶证、行驶证、事故认定书、维修发票、施救费用票据和收款账户等材料。单方事故、人伤事故或涉水事故的材料可能不同，建议进入理赔初审流程进一步确认。",
      citations: ["机动车综合商业保险示范条款（2026 演示版）· 第四章 赔偿处理", "机动车综合商业保险示范条款（2026 演示版）· 附则 单证释义"]
    },
    {
      id: "accident-sudden",
      category: "意外险",
      product: "综合意外伤害保险（2026 演示版）",
      clause: "2.4 责任免除",
      title: "猝死与意外伤害责任的边界",
      text: "意外伤害指以外来的、突发的、非本意的和非疾病的客观事件为直接且单独原因致使身体受到的伤害。猝死属于疾病相关事件，除合同另有附加猝死保险责任外，不属于本合同约定的意外伤害范围。",
      keywords: ["猝死", "意外伤害", "疾病", "责任免除"],
      answer: "按模拟条款，猝死通常被视为疾病相关事件，不属于一般意外伤害责任；若投保了附加猝死责任，则按附加条款约定处理。不能仅凭“突然死亡”直接认定为意外，需要结合事故证明和医学材料。",
      citations: ["综合意外伤害保险（2026 演示版）· 2.1 意外伤害定义", "综合意外伤害保险（2026 演示版）· 2.4 责任免除"]
    },
    {
      id: "ci-cash",
      category: "重疾险",
      product: "康惠保重大疾病保险（2026 演示版）",
      clause: "5.2 退保与现金价值",
      title: "退保金额与现金价值",
      text: "投保人申请退保时，保险公司按合同现金价值退还金额。现金价值随保单年度变化，犹豫期内退保可按约定退还已交保险费，具体金额以保单利益演示和保险公司核算为准。",
      keywords: ["退保", "现金价值", "保险费", "犹豫期"],
      answer: "按模拟条款，退保金额通常按保单现金价值计算，犹豫期内退保可能退还已交保险费。现金价值与保单年度、交费方式有关，不能直接按已交保费全额退还，需要查询具体保单。",
      citations: ["康惠保重大疾病保险（2026 演示版）· 5.2 退保与现金价值", "康惠保重大疾病保险（2026 演示版）· 5.1 犹豫期"]
    }
  ];

  const strategyMetrics = {
    vector: { recall: "0.89", precision: "0.86", latency: "1.2s", note: "语义召回" },
    keyword: { recall: "0.84", precision: "0.81", latency: "0.7s", note: "关键词召回" },
    hybrid: { recall: "0.93", precision: "0.92", latency: "1.5s", note: "向量 + 关键词" }
  };

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function highlight(text, keywords) {
    let output = escapeHtml(text);
    keywords.forEach(function (keyword) {
      const reg = new RegExp(escapeRegExp(keyword), "g");
      output = output.replace(reg, "<mark>" + keyword + "</mark>");
    });
    return output;
  }

  function sleep(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  function findKnowledge(query) {
    const text = query.toLowerCase();
    const scored = knowledge.map(function (item) {
      let score = 0;
      item.keywords.forEach(function (keyword) {
        if (text.includes(keyword.toLowerCase())) score += 2;
      });
      if (text.includes(item.category.toLowerCase())) score += 1;
      if (activeDoc !== "all" && item.category !== activeDoc) score -= 8;
      return { item: item, score: score };
    }).sort(function (a, b) {
      return b.score - a.score;
    });

    const best = scored[0];
    if (best.score <= 0) return [];
    return scored.filter(function (entry) {
      return entry.score > 0;
    }).slice(0, 3).map(function (entry) {
      return entry.item;
    });
  }

  function resetPipeline() {
    pipeline.querySelectorAll(".pipe-step").forEach(function (step) {
      step.classList.remove("active", "done");
      step.querySelector(".pipe-time").textContent = "等待";
    });
  }

  async function runPipeline() {
    resetPipeline();
    const steps = Array.from(pipeline.querySelectorAll(".pipe-step"));
    const times = strategy === "hybrid" ? ["120ms", "680ms", "430ms", "270ms"] : strategy === "vector" ? ["90ms", "520ms", "360ms", "230ms"] : ["60ms", "280ms", "220ms", "140ms"];
    for (let i = 0; i < steps.length; i += 1) {
      steps[i].classList.add("active");
      await sleep(280 + i * 80);
      steps[i].classList.remove("active");
      steps[i].classList.add("done");
      steps[i].querySelector(".pipe-time").textContent = times[i];
    }
  }

  function renderNoResult() {
    ragStatus.textContent = "未命中";
    ragStatus.className = "badge badge-amber";
    resultArea.className = "result-empty";
    resultArea.innerHTML = `
      <div>
        <div class="empty-icon" style="color: #d97706; background: #fff4df;">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 2.8 20h18.4L12 3Z"/><path d="M12 9v4M12 16.5v.5"/></svg>
        </div>
        <p style="margin-bottom: 6px;">当前知识库未检索到明确匹配条款</p>
        <p class="small" style="margin-bottom: 0;">建议更换问题、扩大知识库范围或转人工处理。</p>
      </div>
    `;
    retrievedList.innerHTML = '<p class="muted small" style="margin-bottom: 0;">暂无召回结果</p>';
    retrieveCount.textContent = "0 条";
    retrieveCount.className = "badge badge-gray";
  }

  function renderResult(items, query) {
    const metrics = strategyMetrics[strategy];
    const main = items[0];
    ragStatus.textContent = "检索完成";
    ragStatus.className = "badge badge-green";
    retrieveCount.textContent = items.length + " 条";
    retrieveCount.className = "badge badge-blue";

    resultArea.className = "stack";
    resultArea.innerHTML = `
      <div class="answer-card">
        <div class="result-kicker" style="color: #15803d;">GROUNDED ANSWER</div>
        <div class="answer-text">${escapeHtml(main.answer)}</div>
        <div class="field-label"><span>引用来源</span><span class="field-hint">模拟条款</span></div>
        <div class="citation-list">
          ${main.citations.map(function (citation, index) {
            return `<div class="citation"><span class="citation-index">${index + 1}</span><span>${escapeHtml(citation)}</span></div>`;
          }).join("")}
        </div>
      </div>
      <div class="metric-grid">
        <div class="metric"><div class="metric-label">Recall@5</div><div class="metric-value">${metrics.recall}</div><div class="metric-note">${metrics.note}</div></div>
        <div class="metric"><div class="metric-label">Context Precision@5</div><div class="metric-value">${metrics.precision}</div><div class="metric-note">父文档级评估</div></div>
        <div class="metric"><div class="metric-label">End-to-End</div><div class="metric-value">${metrics.latency}</div><div class="metric-note">模拟检索生成耗时</div></div>
      </div>
    `;

    retrievedList.innerHTML = items.map(function (item, index) {
      const score = strategy === "hybrid" ? 0.96 - index * 0.07 : strategy === "vector" ? 0.91 - index * 0.08 : 0.87 - index * 0.09;
      return `
        <article class="retrieved-card">
          <div class="retrieved-head">
            <div>
              <div class="retrieved-title">${escapeHtml(item.product)} · ${escapeHtml(item.clause)}</div>
              <div class="doc-meta">${escapeHtml(item.title)}</div>
            </div>
            <span class="score">${score.toFixed(2)}</span>
          </div>
          <p class="retrieved-text">${highlight(item.text, item.keywords)}</p>
          <span class="badge badge-gray">父文档 ${index + 1}</span>
        </article>
      `;
    }).join("");
  }

  async function search() {
    const query = queryInput.value.trim();
    if (!query) {
      queryInput.focus();
      queryInput.style.borderColor = "#fca5a5";
      setTimeout(function () { queryInput.style.borderColor = ""; }, 900);
      return;
    }
    if (isSearching) return;

    isSearching = true;
    searchBtn.disabled = true;
    searchBtn.innerHTML = '检索中 <span class="typing"><i></i><i></i><i></i></span>';
    ragStatus.textContent = "检索中";
    ragStatus.className = "badge badge-blue";
    resultArea.className = "result-empty";
    resultArea.innerHTML = '<div><div class="empty-icon"><span class="typing"><i></i><i></i><i></i></span></div><p style="margin-bottom: 0;">正在查询改写、混合召回与精排…</p></div>';
    retrievedList.innerHTML = '<p class="muted small" style="margin-bottom: 0;">正在召回候选条款…</p>';

    await runPipeline();
    const items = findKnowledge(query);
    if (!items.length) {
      renderNoResult();
    } else {
      renderResult(items, query);
    }

    isSearching = false;
    searchBtn.disabled = false;
    searchBtn.innerHTML = '重新检索 <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg>';
  }

  searchBtn.addEventListener("click", search);

  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      queryInput.value = chip.textContent.trim();
      search();
    });
  });

  strategyButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      strategy = button.dataset.strategy;
      strategyButtons.forEach(function (item) { item.classList.remove("active"); });
      button.classList.add("active");
    });
  });

  docItems.forEach(function (item) {
    item.addEventListener("click", function () {
      activeDoc = item.dataset.doc;
      docItems.forEach(function (doc) { doc.classList.remove("active"); });
      item.classList.add("active");
    });
  });

  docSearch.addEventListener("input", function () {
    const keyword = docSearch.value.trim().toLowerCase();
    docItems.forEach(function (item) {
      const text = item.textContent.toLowerCase();
      item.style.display = text.includes(keyword) ? "" : "none";
    });
  });

  queryInput.addEventListener("keydown", function (event) {
    if (event.key === "Enter") search();
  });
})();
