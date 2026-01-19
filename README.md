# LangChain 演示项目

这个项目展示了 LangChain 的核心概念和基本用法，从最简单的 Prompt + LLM 到完整的 Agent 流程。

## 安装依赖

```bash
pnpm install
```

## 配置

在 `.env` 文件中配置 API Key，支持 OpenAI 或 GLM（智谱AI）。

### 使用 GLM（智谱AI）

```env
API_PROVIDER=glm
GLM_API_KEY=your_glm_api_key_here
GLM_MODEL=glm-4-flash
```

### 使用 OpenAI

```env
API_PROVIDER=openai
OPENAI_API_KEY=your_openai_api_key_here
```

## 运行示例

```bash
pnpm test
```

或者直接运行：

```bash
node index.js
```

## 示例说明

### 示例 1: 基础 Prompt + LLM

展示最基础的 LangChain 用法：Prompt 模板 + LLM 调用。

```javascript
Prompt → LLM → 输出
```

### 示例 2: Tool 调用

展示如何定义一个 Tool，并让 LLM 决定是否调用它。

```javascript
Tool = 函数 + Schema(Zod);
```

### 示例 3: Agent 完整流程

展示完整的 Agent 循环，LLM 会自动判断何时调用工具，处理结果，并返回最终答案。

```
while (not done) {
  Thought → Tool Call → Observation → 再思考
}
```

## 项目结构

```
langchain-demo/
├── package.json       # 项目配置和依赖
├── .env              # 环境变量（需要配置 API Key）
├── index.js          # 主程序，包含三个示例
└── README.md         # 说明文档
```

## 核心概念

1. **PromptTemplate**: 提示词模板，支持变量替换
2. **LLM**: 大语言模型封装
3. **Tool**: 可被 LLM 调用的函数，带有 Schema 定义
4. **Agent**: 自动决策的工具调用者，包含推理循环
5. **Chain**: 将多个组件串联起来

## 注意事项

- 支持 OpenAI 和 GLM（智谱AI）两种 API
- 默认使用 GLM 的 glm-4-flash 模型（免费）
- 如果使用 OpenAI，会使用 gpt-4o-mini 模型
- Tool 定义使用 Zod 进行 Schema 验证
- GLM 的 baseURL 默认为 `https://open.bigmodel.cn/api/paas/v4/`

## 获取 GLM API Key

1. 访问智谱AI开放平台：https://open.bigmodel.cn/
2. 注册并登录账号
3. 进入 API Key 管理页面创建 API Key
4. 将 API Key 填入 `.env` 文件中的 `GLM_API_KEY`
