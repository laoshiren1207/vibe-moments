# Vibe Moments

Vibe Moments 是一个结合AI技术的图片处理和内容生成平台，支持图片上传、AI描述生成等功能。

## 技术栈

### 后端
- Python 3.13
- Flask
- OpenAI SDK (支持多种AI模型)
- UV (Python包管理器)

### 前端
- React
- TypeScript
- npm

## 环境要求

- Python 3.13+
- UV (Python包管理器)
- Node.js 18+
- npm 9+

## 安装步骤

### 1. 克隆项目

```shell
git clone <项目仓库地址>
cd vibe-moments
```

### 2. 后端安装

```shell
cd backend
# 使用uv安装依赖
uv sync
```

### 3. 前端安装

```shell
cd frontend
# 安装npm依赖
npm install
```

## 环境配置

### 1. 复制环境变量模板

```shell
# 在项目根目录执行
cp .env.example .env
```

### 2. 配置.env文件

编辑生成的`.env`文件，填写以下配置：

```
## 环境变量配置文件
AI_PROVIDER_FORMAT=openai

PORT=23000
MAX_DESCRIPTION_WORKERS=5
MAX_IMAGE_WORKERS=8

# OpenAI API 配置
OPENAI_API_KEY=your_openai_api_key_here
OPENAI_API_BASE=https://api.openai.com/v1

# AI 模型配置
TEXT_MODEL=gpt-4o
IMAGE_MODEL=gpt-4o-vision-preview
```

### 配置说明

- `AI_PROVIDER_FORMAT`: AI服务提供商格式，目前支持`openai`
- `PORT`: 后端服务端口
- `OPENAI_API_KEY`: OpenAI API密钥，可从[OpenAI平台](https://platform.openai.com/account/api-keys)获取
- `OPENAI_API_BASE`: OpenAI API基础URL，默认使用官方地址
- `TEXT_MODEL`: 文本生成模型，如`gpt-4o`、`gpt-3.5-turbo`等
- `IMAGE_MODEL`: 图像识别模型，如`gpt-4o-vision-preview`等

## 运行项目

### 1. 启动后端服务

```shell
cd backend
uv run python main.py
```

后端服务将在 `http://localhost:23000` 启动

### 2. 启动前端服务

```shell
cd frontend
npm run dev
```

前端服务将在 `http://localhost:3000` 启动

## 项目结构

```
vibe-moments/
├── backend/              # 后端代码
│   ├── controllers/      # API控制器
│   ├── services/         # 业务逻辑服务
│   ├── utils/            # 工具函数
│   ├── config.py         # 配置文件
│   └── main.py           # 入口文件
├── frontend/             # 前端代码
│   ├── src/              # 源代码
│   ├── public/           # 静态资源
│   └── package.json      # 依赖配置
├── .env                  # 环境变量配置
├── .env.example          # 环境变量模板
└── README.md             # 项目说明文档
```

## 功能说明

- **图片上传**：支持多种图片格式上传
- **AI图片描述**：使用AI生成图片的文字描述
- **实时预览**：前端实时展示处理结果
- **流式响应**：AI生成过程实时反馈

## 注意事项

1. 确保正确配置OpenAI API密钥，否则AI功能将无法使用
2. 首次运行时需要耐心等待依赖安装完成
3. 开发环境下请勿将真实API密钥提交到代码仓库
4. 如需部署到生产环境，建议配置更安全的密钥管理方案

## 项目截图

![项目截图](./SCREENSHOT/ScreenShot_2026-01-14_145705_959.png)
![项目截图](./SCREENSHOT/ScreenShot_2026-01-14_145725_165.png)
![项目截图](./SCREENSHOT/ScreenShot_2026-01-14_145753_083.png)
![项目截图](./SCREENSHOT/ScreenShot_2026-01-14_145817_418.png)



## 许可证

MIT License
