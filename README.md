# Smart_Insurance

> 保险大模型应用前端 Demo：意图识别、条款 RAG 与多智能体顾问。

`Smart_Insurance` 用三个可交互的前端 Demo，展示保险 AI 应用从“理解用户”到“检索知识”再到“编排业务”的完整链路。项目使用原生 HTML、CSS 和 JavaScript 构建，无外部依赖，可直接本地运行。

> 当前所有推理结果、条款内容和业务指标均为模拟数据，仅用于产品演示、面试讲解和后续接入真实模型 / 数据库。

## 功能概览

### 1. 智能客服意图识别

- 客户咨询输入与示例语句
- 多标签意图识别与概率分布
- 置信度阈值调节
- 自动分流建议与低置信度提示
- 识别历史与模型评估指标

### 2. 保险条款 RAG

- 条款知识库与文档筛选
- 向量、关键词、混合检索策略切换
- 查询改写 → 混合召回 → 精排归组 → 生成引用流程
- 带引用来源的回答
- Recall@5、Context Precision@5、耗时指标
- 召回条款与关键词高亮

### 3. 多智能体保险顾问

- 对话式保险咨询
- 意图路由与四个业务智能体状态
- 执行轨迹与 MCP 工具调用展示
- 分层追问与上下文跟随
- 条款引用和低置信度兜底

## 技术栈

- HTML5
- CSS3（Grid、Flexbox、CSS Variables、动画）
- Vanilla JavaScript
- 原生 SVG 图标
- Python HTTP Server（仅用于本地预览）

## 快速开始

### 方式一：直接打开

直接用浏览器打开 `index.html` 即可。

### 方式二：本地 HTTP 服务

在项目根目录执行：

```bash
python -m http.server 8080
```

然后访问：

```text
http://localhost:8080
```

## 目录结构

```text
Smart_Insurance/
├── docs/
│   └── screenshots/
│       ├── index.png
│       ├── intent.png
│       ├── rag.png
│       └── agent.png
├── index.html          # 项目总览
├── intent.html         # 意图识别 Demo
├── rag.html            # 条款 RAG Demo
├── agent.html          # 多智能体顾问 Demo
├── styles.css          # 共享样式
├── intent.js           # 意图识别交互
├── rag.js              # RAG 检索交互
├── agent.js            # 多智能体对话交互
├── README.md
└── LICENSE
```

## 页面截图

### 项目总览

![项目总览](docs/screenshots/index.png)

### 意图识别

![意图识别](docs/screenshots/intent.png)

### 条款 RAG

![条款 RAG](docs/screenshots/rag.png)

### 多智能体顾问

![多智能体顾问](docs/screenshots/agent.png)

## 推荐复现顺序

三个 Demo 的技术依赖顺序建议为：

1. **意图识别**：解决“用户想问什么”
2. **条款 RAG**：解决“知识从哪里来”
3. **多智能体顾问**：解决“业务怎么闭环”

具体说明见 [架构与复现思路](docs/architecture.md)。

## 后续接入真实能力

当前 Demo 已预留清晰的替换点：

- 意图识别：将 `intent.js` 中的模拟分类替换为真实 BERT / API 推理
- 条款 RAG：接入文档解析、Milvus、BGE-M3、BGE-Reranker 与真实模型
- 多智能体：接入 LangGraph、MCP 工具服务、业务数据库与监控系统
- 统一增加：鉴权、审计、日志、Token 成本、延迟与评测集

## 免责声明

本项目仅用于技术演示和学习交流，不构成投保、核保、理赔或保险投资建议。演示条款、产品名称、指标和回答均为模拟内容，实际业务以保险公司正式条款和核保 / 理赔结论为准。

## License

[MIT](LICENSE)
