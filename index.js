import dotenv from "dotenv";
dotenv.config();

import { ChatOpenAI } from "@langchain/openai";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { createToolCallingAgent, AgentExecutor } from "langchain/agents";

// 创建模型实例，支持 OpenAI 或 GLM
const createModel = () => {
    const provider = process.env.API_PROVIDER || "openai";

    if (provider === "glm") {
        // GLM（智谱AI）配置
        return new ChatOpenAI({
            model: process.env.GLM_MODEL || "glm-4-flash",
            temperature: 0,
            configuration: {
                baseURL: process.env.GLM_BASE_URL || "https://open.bigmodel.cn/api/paas/v4/",
                apiKey: process.env.GLM_API_KEY || process.env.OPENAI_API_KEY,
            },
        });
    } else {
        // OpenAI 配置
        return new ChatOpenAI({
            model: "gpt-4o-mini",
            temperature: 0,
        });
    }
};

// ============================================
// 示例 1: 最基础的 Prompt + LLM
// ============================================
async function example1_Basic() {
    console.log("\n=== 示例 1: 基础 Prompt + LLM ===\n");

    const model = createModel();

    const prompt = ChatPromptTemplate.fromTemplate("用一句话解释什么是 {concept}");

    const chain = prompt.pipe(model);

    const res = await chain.invoke({
        concept: "扩散模型",
    });

    console.log(res.content);
}

// ============================================
// 示例 2: 定义和使用 Tool
// ============================================
// 定义工具
const getWeather = tool(
    async ({ city }) => {
        return `${city} 今天晴，25 度`;
    },
    {
        name: "get_weather",
        description: "获取城市天气",
        schema: z.object({
            city: z.string(),
        }),
    },
);

async function example2_Tool() {
    console.log("\n=== 示例 2: Tool 调用 ===\n");

    const model = createModel().bindTools([getWeather]);

    const res = await model.invoke("北京今天天气怎么样？");

    console.log("LLM 返回的 tool_calls:");
    console.log(JSON.stringify(res.tool_calls, null, 2));
}

// ============================================
// 示例 3: 完整 Agent 流程
// ============================================
async function example3_Agent() {
    console.log("\n=== 示例 3: Agent 完整流程 ===\n");

    const model = createModel();

    // 创建 Agent
    const agent = await createToolCallingAgent({
        llm: model,
        tools: [getWeather],
        prompt: ChatPromptTemplate.fromMessages([
            ["system", "你是一个有用的助手，可以使用工具来回答问题。"],
            ["human", "{input}"],
            ["placeholder", "{agent_scratchpad}"],
        ]),
    });

    const executor = new AgentExecutor({
        agent,
        tools: [getWeather],
    });

    const result = await executor.invoke({
        input: "帮我查一下上海天气",
    });

    console.log("Agent 最终输出:");
    console.log(result.output);
}

// ============================================
// 运行所有示例
// ============================================
async function main() {
    try {
        await example1_Basic();
        await example2_Tool();
        await example3_Agent();
    } catch (error) {
        console.error("运行出错:", error.message);
        console.error("\n提示：请检查 .env 文件中的 API Key 配置");
    }
}

main();
