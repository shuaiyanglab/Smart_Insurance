(function () {
  const chatMessages = document.getElementById("chatMessages");
  const chatInput = document.getElementById("chatInput");
  const sendBtn = document.getElementById("sendBtn");
  const resetChat = document.getElementById("resetChat");
  const traceList = document.getElementById("traceList");
  const traceStatus = document.getElementById("traceStatus");
  const toolBox = document.getElementById("toolBox");
  const agentCards = Array.from(document.querySelectorAll(".agent-card"));
  const chips = Array.from(document.querySelectorAll(".chip"));

  let isProcessing = false;
  let lastIntent = "";
  let pendingFollowUp = false;

  const agentNames = {
    product: "产品咨询智能体",
    underwriting: "智能核保智能体",
    claim: "理赔初审智能体",
    clause: "条款解读智能体"
  };

  const toolNames = {
    product: "query_products",
    underwriting: "match_underwriting_rules",
    claim: "query_claims_process",
    clause: "search_clauses"
  };

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function sleep(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  function detectIntent(query) {
    const text = query.toLowerCase();
    const rules = [
      { intent: "claim", keywords: ["理赔", "出险", "报案", "赔付", "材料", "发票", "病例"], score: 0.96 },
      { intent: "underwriting", keywords: ["核保", "投保", "甲状腺", "结节", "体检", "加费", "拒保", "既往症", "健康告知"], score: 0.94 },
      { intent: "product", keywords: ["推荐", "产品", "对比", "买什么", "预算", "重疾险", "医疗险"], score: 0.92 },
      { intent: "clause", keywords: ["等待期", "条款", "免责", "确诊", "保什么", "不保", "现金价值", "退保"], score: 0.95 }
    ];

    if (pendingFollowUp && lastIntent) {
      if (lastIntent === "product" && /\d+\s*岁|预算|健康|医保|住址/.test(text)) {
        return { intent: "product", score: 0.93, fromContext: true };
      }
      if (lastIntent === "underwriting" && /结节|没有|正常|体检|甲状腺|毫米|mm|分级/.test(text)) {
        return { intent: "underwriting", score: 0.93, fromContext: true };
      }
    }

    for (let i = 0; i < rules.length; i += 1) {
      const matched = rules[i].keywords.some(function (keyword) {
        return text.includes(keyword.toLowerCase());
      });
      if (matched) return { intent: rules[i].intent, score: rules[i].score, fromContext: false };
    }
    return { intent: "unknown", score: 0.41, fromContext: false };
  }

  function buildResponse(query, intent) {
    const text = query.toLowerCase();
    const hasAge = /\d+\s*岁|年龄/.test(text);
    const hasBudget = /预算|\d+\s*元|\d+\s*块|万/.test(text);

    if (intent === "clause") {
      return {
        text: "按模拟条款，等待期内因疾病首次确诊合同约定的重大疾病，通常不承担重大疾病保险金给付责任，并按条款约定退还已交保险费。具体认定需结合等待期定义、确诊时间和合同版本，建议人工复核。",
        badges: ["条款解读智能体", "引用 2 条", "模拟条款"],
        citations: ["康惠保重大疾病保险（2026 演示版）· 2.3 等待期", "康惠保重大疾病保险（2026 演示版）· 2.4 保险责任"],
        toolArgs: { query: query, top_k: 3, threshold: 0.72 },
        missing: [],
        followUp: false
      };
    }

    if (intent === "claim") {
      return {
        text: "按模拟理赔流程，车险出险通常需要准备：保险单、驾驶证、行驶证、事故认定书、维修发票、施救费用票据和收款账户。若涉及人伤，还需病历、诊断证明和费用清单；具体以事故类型和保险公司要求为准。",
        badges: ["理赔初审智能体", "工具调用 1 次", "需人工复核"],
        citations: ["机动车综合商业保险示范条款（2026 演示版）· 第四章 赔偿处理"],
        toolArgs: { claim_type: "auto", materials: ["insurance_policy", "driving_license", "accident_report"] },
        missing: [],
        followUp: false
      };
    }

    if (intent === "underwriting") {
      const needDetails = !/结节|甲状腺|体检|正常|没有|毫米|mm|分级/.test(text) || !/毫米|mm|分级|ti-rads/.test(text);
      return {
        text: needDetails
          ? "甲状腺结节能否投保，通常要结合结节大小、TI-RADS 分级、是否有症状、是否做过超声和穿刺，以及具体产品的健康告知。请补充：结节大小、TI-RADS 分级和是否有异常描述，我可以继续模拟核保规则匹配。"
          : "根据模拟核保规则，甲状腺结节需要结合 TI-RADS 分级和结节大小判断：部分低风险、较小的结节可能标准承保，较高风险可能除外承保或需人工核保。最终以保险公司核保结论为准。",
        badges: ["智能核保智能体", needDetails ? "分层追问" : "规则匹配", "非最终核保结论"],
        citations: [],
        toolArgs: { condition: "thyroid_nodule", ti_rads: needDetails ? null : "待确认", size_mm: needDetails ? null : "待确认" },
        missing: needDetails ? ["结节大小", "TI-RADS 分级", "超声异常描述"] : [],
        followUp: needDetails
      };
    }

    if (intent === "product") {
      const needDetails = !hasAge || !hasBudget;
      return {
        text: needDetails
          ? "可以。为了缩小产品范围，请补充被保险人的年龄、年预算和大致健康状况。例如：30 岁，年预算 5000 元，有医保，无既往症。"
          : "根据你提供的年龄和预算，模拟推荐关注：消费型重疾险 + 百万医疗险组合。重疾险重点看保额、等待期、轻中症责任和健康告知；医疗险重点看免赔额、续保条件和医院范围。最终方案需要结合健康状况核保。",
        badges: ["产品咨询智能体", needDetails ? "分层追问" : "产品对比", "模拟推荐"],
        citations: needDetails ? [] : ["产品库模拟数据 · 消费型重疾险 A", "产品库模拟数据 · 百万医疗险 B"],
        toolArgs: { age: hasAge ? "已提供" : null, budget: hasBudget ? "已提供" : null, health: "待确认" },
        missing: needDetails ? ["年龄", "预算", "健康状况"] : ["健康状况待核保确认"],
        followUp: needDetails
      };
    }

    return {
      text: "我还不确定你想咨询哪类保险业务。可以尝试询问条款解读、产品推荐、核保注意事项或理赔材料，也可以转人工客服继续处理。",
      badges: ["低置信度", "建议转人工"],
      citations: [],
      toolArgs: { query: query, reason: "intent_confidence_below_threshold" },
      missing: ["明确意图"],
      followUp: true
    };
  }

  function addMessage(role, text, badges, citations) {
    const wrapper = document.createElement("div");
    wrapper.className = "message " + role;
    const badgeHtml = badges && badges.length
      ? '<div class="message-meta">' + badges.map(function (badge, index) {
          const cls = index === 0 ? "badge-blue" : index === 1 ? "badge-teal" : "badge-gray";
          return '<span class="badge ' + cls + '">' + escapeHtml(badge) + "</span>";
        }).join("") + "</div>"
      : "";
    const citationHtml = citations && citations.length
      ? '<div class="message-meta">' + citations.map(function (citation, index) {
          return '<span class="badge badge-green">[' + (index + 1) + "] " + escapeHtml(citation) + "</span>";
        }).join("") + "</div>"
      : "";
    wrapper.innerHTML = `
      <span class="message-avatar">${role === "user" ? "我" : "AI"}</span>
      <div class="message-bubble">${escapeHtml(text)}${badgeHtml}${citationHtml}</div>
    `;
    chatMessages.appendChild(wrapper);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    return wrapper;
  }

  function addTyping() {
    const wrapper = document.createElement("div");
    wrapper.className = "message assistant";
    wrapper.id = "typingMessage";
    wrapper.innerHTML = '<span class="message-avatar">AI</span><div class="message-bubble"><span class="typing"><i></i><i></i><i></i></span></div>';
    chatMessages.appendChild(wrapper);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function removeTyping() {
    const typing = document.getElementById("typingMessage");
    if (typing) typing.remove();
  }

  function resetAgents() {
    agentCards.forEach(function (card) {
      card.classList.remove("active", "done");
    });
  }

  function setAgentState(intent, state) {
    agentCards.forEach(function (card) {
      card.classList.remove("active", "done");
      if (card.dataset.agent === intent) card.classList.add(state);
    });
  }

  function renderTrace(steps) {
    traceList.innerHTML = steps.map(function (step, index) {
      return `
        <div class="trace-item ${step.status}" data-trace="${index}">
          <span class="trace-dot">${step.status === "done" ? "✓" : index + 1}</span>
          <div>
            <div class="trace-title">${escapeHtml(step.title)}</div>
            <div class="trace-desc">${escapeHtml(step.desc)}</div>
            ${step.tool ? '<div class="tool-box">' + escapeHtml(step.tool) + "</div>" : ""}
          </div>
        </div>
      `;
    }).join("");
  }

  function markTraceDone(index) {
    const item = traceList.querySelector('[data-trace="' + index + '"]');
    if (!item) return;
    item.classList.remove("active");
    item.classList.add("done");
    item.querySelector(".trace-dot").textContent = "✓";
  }

  async function processQuery(query) {
    if (isProcessing) return;
    const cleanQuery = query.trim();
    if (!cleanQuery) {
      chatInput.focus();
      return;
    }

    isProcessing = true;
    sendBtn.disabled = true;
    traceStatus.textContent = "执行中";
    traceStatus.className = "badge badge-blue";
    addMessage("user", cleanQuery);
    addTyping();
    resetAgents();

    const detected = detectIntent(cleanQuery);
    const intent = detected.intent;
    const response = buildResponse(cleanQuery, intent);
    const steps = [
      { title: "意图识别", desc: intent === "unknown" ? "未命中明确意图，置信度 0.41" : "识别为「" + agentNames[intent] + "」，置信度 " + detected.score.toFixed(2), status: "active" },
      { title: "条件路由", desc: intent === "unknown" ? "进入低置信度兜底流程" : "路由至 " + agentNames[intent], status: "" },
      { title: "参数检查", desc: response.missing.length ? "缺少参数：" + response.missing.join("、") : "必要参数完整，进入工具调用", status: "" },
      { title: "工具调用", desc: intent === "unknown" ? "未调用业务工具" : "调用 " + toolNames[intent], status: "", tool: intent === "unknown" ? "" : toolNames[intent] + "(" + JSON.stringify(response.toolArgs) + ")" },
      { title: response.followUp ? "分层追问" : "生成回答", desc: response.followUp ? "向用户补充必要业务参数" : response.citations.length ? "生成回答并附加条款引用" : "生成回答，标记风险与人工复核建议", status: "" }
    ];

    renderTrace(steps);
    toolBox.textContent = intent === "unknown" ? "no_tool_call" : toolNames[intent] + "(" + JSON.stringify(response.toolArgs, null, 2) + ")";

    await sleep(520);
    steps[0].status = "done";
    steps[1].status = "active";
    renderTrace(steps);

    if (intent !== "unknown") setAgentState(intent, "active");
    await sleep(520);
    steps[1].status = "done";
    steps[2].status = "active";
    renderTrace(steps);

    await sleep(480);
    steps[2].status = "done";
    steps[3].status = "active";
    renderTrace(steps);

    if (intent !== "unknown") setAgentState(intent, "done");
    await sleep(620);
    steps[3].status = "done";
    steps[4].status = "active";
    renderTrace(steps);

    await sleep(520);
    steps[4].status = "done";
    renderTrace(steps);
    removeTyping();
    addMessage("assistant", response.text, response.badges, response.citations);

    lastIntent = intent;
    pendingFollowUp = response.followUp;
    traceStatus.textContent = "完成";
    traceStatus.className = "badge badge-green";
    isProcessing = false;
    sendBtn.disabled = false;
    chatInput.focus();
  }

  function sendCurrent() {
    const query = chatInput.value;
    if (!query.trim() || isProcessing) return;
    chatInput.value = "";
    autoResize();
    processQuery(query);
  }

  function autoResize() {
    chatInput.style.height = "54px";
    chatInput.style.height = Math.min(130, chatInput.scrollHeight) + "px";
  }

  function resetConversation() {
    if (isProcessing) return;
    chatMessages.innerHTML = `
      <div class="message assistant">
        <span class="message-avatar">AI</span>
        <div class="message-bubble">
          你好，我是保险智能顾问。可以咨询产品推荐、条款解读、核保注意事项或理赔材料，我会根据问题路由到对应智能体。
          <div class="message-meta"><span class="badge badge-blue">多智能体</span><span class="badge badge-gray">模拟回答</span></div>
        </div>
      </div>
    `;
    traceList.innerHTML = '<div class="trace-item"><span class="trace-dot">1</span><div><div class="trace-title">等待用户输入</div><div class="trace-desc">发送问题后，这里会展示完整执行链路。</div></div></div>';
    toolBox.textContent = "等待工具调用…";
    traceStatus.textContent = "空闲";
    traceStatus.className = "badge badge-gray";
    resetAgents();
    lastIntent = "";
    pendingFollowUp = false;
    chatInput.value = "";
    autoResize();
    chatInput.focus();
  }

  sendBtn.addEventListener("click", sendCurrent);
  resetChat.addEventListener("click", resetConversation);

  chatInput.addEventListener("keydown", function (event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendCurrent();
    }
  });

  chatInput.addEventListener("input", autoResize);

  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      if (isProcessing) return;
      chatInput.value = chip.textContent.trim();
      autoResize();
      sendCurrent();
    });
  });
})();
