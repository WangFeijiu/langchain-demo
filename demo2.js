import dotenv from "dotenv";
dotenv.config();

import { ChatOpenAI } from "@langchain/openai";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { createToolCallingAgent, AgentExecutor } from "langchain/agents";
import { BufferWindowMemory } from "langchain/memory";
import readline from "readline";

// =====================
// 1️⃣ 模型实例
// =====================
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

// =====================
// 2️⃣ 工具定义
// =====================

// 天气查询工具
const getWeather = tool(
    async ({ city }) => {
        const weatherData = {
            北京: "晴，20 度",
            上海: "多云，22 度",
            广州: "小雨，28 度",
            深圳: "晴，29 度",
        };
        return weatherData[city] || `${city} 今天天气晴朗，25 度`;
    },
    {
        name: "get_weather",
        description: "查询指定城市的天气情况",
        schema: z.object({
            city: z.string().describe("要查询的城市名称"),
        }),
    },
);

// 当前时间工具
const getCurrentTime = tool(
    async () => {
        const now = new Date();
        return `当前时间是 ${now.toLocaleString("zh-CN")}`;
    },
    {
        name: "get_current_time",
        description: "获取当前时间",
        schema: z.object({}),
    },
);

// 计算器工具
const calculator = tool(
    async ({ expression }) => {
        try {
            const sanitized = expression.replace(/[^0-9+\-*/().]/g, "");
            const result = Function(`"use strict"; return (${sanitized})`)();
            return `计算结果: ${expression} = ${result}`;
        } catch (error) {
            return `计算错误: ${error.message}`;
        }
    },
    {
        name: "calculator",
        description: "执行数学计算，支持加减乘除",
        schema: z.object({
            expression: z.string().describe("要计算的数学表达式，例如 2+3 或 10*5"),
        }),
    },
);

const tools = [getWeather, getCurrentTime, calculator];

// =====================
// 3️⃣ 内存管理
// =====================
const memory = new BufferWindowMemory({
    k: 10, // 保存最近 10 轮对话
    returnMessages: true,
    inputKey: "input",
    outputKey: "output",
});

// =====================
// 4️⃣ 创建 Agent 执行器
// =====================
async function createAgentExecutor() {
    const model = createModel().bindTools(tools);

    const agent = await createToolCallingAgent({
        llm: model,
        tools: tools,
        prompt: ChatPromptTemplate.fromMessages([
            ["system", "你是一个有用的助手，可以使用工具回答用户问题。当工具需要参数时，主动向用户询问。记住之前的对话内容。"],
            ["system", "你是一个有用的助手，可以使用工具回答用户问题。当工具需要参数时，主动向用户询问。"],
            ["human", "{input}"],
            ["placeholder", "{agent_scratchpad}"],
        ]),
    });

    return new AgentExecutor({
        agent,
        tools: tools,
        verbose: true, // 显示工具调用过程
    });
}

// =====================
// 5️⃣ 多轮对话循环
// =====================
const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
});

function askQuestion(query) {
    return new Promise((resolve) => rl.question(query, resolve));
}

async function chatLoop() {
    console.log("========================================");
    console.log("🤖 多轮对话 + 工具自动触发");
    console.log("========================================");
    console.log("\n输入 'exit' 或 'quit' 退出程序");
    console.log("输入 'clear' 清除对话历史");
    console.log("========================================\n");

    const executor = await createAgentExecutor();

    while (true) {
        try {
            const input = await askQuestion("你: ");

            if (input.toLowerCase() === "exit" || input.toLowerCase() === "quit") {
                console.log("\n👋 再见！");
                break;
            }

            if (input.toLowerCase() === "clear") {
                memory.clear();
                console.log("✓ 对话历史已清除\n");
                continue;
            }

            // 直接把用户输入交给 AgentExecutor
            const result = await executor.invoke({ input });

            console.log(`\n助手: ${result.output}\n`);
        } catch (error) {
            console.error(`❌ 错误: ${error.message}\n`);
        }
    }

    rl.close();
}

// 启动对话
chatLoop().catch(console.error);
