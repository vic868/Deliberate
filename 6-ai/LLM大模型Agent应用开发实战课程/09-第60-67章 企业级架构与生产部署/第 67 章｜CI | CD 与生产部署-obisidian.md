---
title: "第 67 章｜CI/CD 与生产部署"
chapter: "67"
source: "第 67 章｜CI | CD 与生产部署.md"
type: obsidian-note
created: 2026-11-22
status: 整理中
tags:
  - course/llm-agent
  - 企业级
  - ci-cd
  - 生产部署
---

# 第 67 章｜CI/CD 与生产部署

> [!abstract] 本章重点
>
> - ==把手动上线变成可重复执行的流水线== — 测试 → 构建镜像 → 推送 → 部署 → 验证。
> - ==AI Agent 项目更需要 CI/CD== — 提示词、模型配置、工具注册变了也要能回归验证。
> - ==环境与密钥分层设计== — 开发 / 预发 / 生产各一套，密钥不落仓库。
> - ==生产目录结构与回滚方案提前定== — 出问题时能快速切回上一个版本。
> - ==流水线里跑核心链路测试== — Chat、RAG、Tool、MCP 至少各有一条冒烟用例。

> [!note] 大白话
>
> - **CI/CD**：持续集成与持续部署：提交代码后自动测试、自动打包、自动上线。

> [!info] 导航与来源
> - 原始讲义：`第 67 章｜CI | CD 与生产部署.md`
> - [[第 66 章｜Docker 化部署|上一章｜第 66 章]]
> - [[第 68 章｜企业级 AI Agent 平台需求分析|下一章｜第 68 章]]
> - 本章所有内容均保留，未删改原文。

## 本章导航

- [[#一、本章定位]]
- [[#CI/CD 与生产部署]]
- [[#二、本章一句话结论]]
- [[#三、CI/CD 到底解决什么问题]]
- [[#四、AI Agent 项目为什么更需要 CI/CD]]
- [[#五、本章最终效果]]
- [[#六、生产部署总体架构]]
- [[#七、生产服务器目录结构]]
- [[#八、本章新增文件]]
- [[#九、CI/CD 流水线分层]]
- [[#十、环境与密钥设计]]
- [[#十一、生产环境变量文件]]
- [[#十二、生产 docker-compose.yml]]
- [[#十三、部署脚本 deploy.sh]]

---

## 一、本章定位

> [!abstract] 本节定位
> 先看清这一节要解决什么问题。

上一章我们讲了：

```bash
第 66 章｜Docker 化部署
```

上一章解决的是：

```text
本地怎么一键启动？
Dockerfile 怎么写？
docker-compose 怎么编排？
PostgreSQL + pgvector 怎么启动？
Redis 怎么启动？
Nginx 怎么反向代理？
```

这一章继续往生产环境走：

## CI/CD 与生产部署
这一章解决的是：

```bash
代码提交以后，怎么自动测试？
怎么自动构建 Docker 镜像？
怎么把镜像推送到镜像仓库？
怎么让服务器拉取新镜像？
怎么自动 docker compose up？
怎么做健康检查？
失败怎么回滚？
发布结果怎么通知？
```

GitHub Actions 的工作流由一个或多个 Job 组成，每个 Job 在 Runner 上执行多个 Step；这套机制很适合把测试、构建、推送镜像、部署这些动作串成自动化流水线。

---

## 二、本章一句话结论
一句话：

```bash
CI/CD 的核心不是“写一个 YAML”，而是把测试、构建、推送、部署、健康检查、回滚和通知变成一条可重复、可追踪、可回滚的发布流水线。
```

口语化一点：

```bash
以前我们部署项目，可能是：
登录服务器，
git pull，
pip install，
重启服务，
打开页面看一眼。

企业级项目不能这样。

企业级项目要做到：
提交代码自动跑测试，
测试通过自动构建镜像，
镜像推送到仓库，
服务器拉取镜像，
自动重启服务，
自动健康检查，
失败自动回滚，
成功失败都有通知。
```

---

## 三、CI/CD 到底解决什么问题
CI 是 Continuous Integration，持续集成。

主要解决：

```bash
1. 代码提交后自动检查
2. 自动安装依赖
3. 自动运行单元测试
4. 自动执行 lint
5. 自动构建 Docker 镜像
6. 尽早发现问题
```

CD 是 Continuous Delivery / Continuous Deployment。

主要解决：

```text
1. 自动推送镜像
2. 自动部署服务器
3. 自动执行数据库迁移
4. 自动健康检查
5. 自动回滚
6. 自动通知发布结果
```

---

## 四、AI Agent 项目为什么更需要 CI/CD
AI Agent 项目不像普通 Web 项目。

它依赖更多东西：

```text
1. FastAPI 后端服务
2. PostgreSQL + pgvector
3. Redis
4. Nginx
5. RAG 文档解析
6. Tool Calling
7. MCP Server
8. Multi-Agent Runtime
9. 权限 / 成本 / 安全 / 可观测模块
10. 大量环境变量和 API Key
```

如果每次都手动部署，风险很高：

```text
依赖忘记更新
环境变量漏配
镜像版本不一致
数据库迁移没执行
服务重启失败
健康检查没人看
失败后不知道怎么回滚
```

CI/CD 的意义就是把这些动作标准化。

---

## 五、本章最终效果
最终我们要做到：

```bash
开发者 push main
 ↓
GitHub Actions 触发
 ↓
test job：安装依赖 + 代码检查 + 测试
 ↓
build job：构建 Docker 镜像
 ↓
push job：推送到 GHCR
 ↓
deploy job：SSH 到服务器
 ↓
docker compose pull
 ↓
docker compose up -d
 ↓
health check
 ↓
success / rollback
 ↓
发送通知
```

Docker 官方文档推荐在 GitHub Actions 里使用官方 Docker Actions 组合，例如 `docker/login-action`、`docker/setup-buildx-action`、`docker/metadata-action` 和 `docker/build-push-action` 来完成镜像登录、Buildx 初始化、元数据标签和镜像构建推送。

---

## 六、生产部署总体架构
```bash
GitHub Repository
      │
      │ push main
      ▼
GitHub Actions
      │
      ├── Test
      ├── Build Docker Image
      ├── Push Image to GHCR
      └── Deploy via SSH
                 │
                 ▼
           Production Server
                 │
                 ├── docker compose pull
                 ├── docker compose up -d
                 ├── health check
                 └── rollback if failed
```

---

## 七、生产服务器目录结构
服务器上建议放成这样：

```text
/opt/enterprise-ai-agent/
├── docker-compose.yml
├── docker-compose.prod.yml
├── .env
├── releases/
│   ├── 20260825-001/
│   ├── 20260825-002/
│   └── current -> 20260825-002
├── logs/
├── storage/
├── backups/
└── scripts/
    ├── deploy.sh
    ├── healthcheck.sh
    └── rollback.sh
```

简化版也可以：

```text
/opt/enterprise-ai-agent/
├── docker-compose.yml
├── .env
├── logs/
├── storage/
└── deploy.log
```

课程里先用简化版，方便学员跑通。

---

## 八、本章新增文件
```text
.github/
└── workflows/
    └── ci-cd.yml

deploy/
├── production/
│   └── docker-compose.yml
└── scripts/
    ├── deploy.sh
    ├── healthcheck.sh
    ├── rollback.sh
    └── notify.sh
```

---

## 九、CI/CD 流水线分层
==企业级流水线建议分 5 个阶段：==

```bash
1. Quality Gate：代码质量门禁
2. Test：自动测试
3. Build：构建 Docker 镜像
4. Release：推送镜像和生成版本
5. Deploy：生产部署和健康检查
```

对应到 GitHub Actions：

```text
jobs:
  test
  build-and-push
  deploy-production
```

GitHub Actions 支持在 Job 上声明 `needs` 依赖，让后一个 Job 等前一个 Job 成功后再执行；这正好可以表达“测试通过后才能构建，构建成功后才能部署”。

---

## 十、环境与密钥设计
CI/CD 里不能把密钥写到代码里。

需要放到 GitHub Secrets。

推荐 Secrets：

```text
GHCR_USERNAME
GHCR_TOKEN

PROD_HOST
PROD_PORT
PROD_USER
PROD_SSH_KEY
PROD_APP_DIR

PROD_ENV_FILE

DINGTALK_WEBHOOK
FEISHU_WEBHOOK
```

GitHub Environments 可以为生产环境配置环境变量、Secrets 和审批保护规则；如果环境要求审批，引用该环境的 Job 在审批完成前无法访问环境 Secrets。

---

## 十一、生产环境变量文件
服务器上的 `.env` 不建议每次流水线都覆盖。

推荐：

```text
第一次手动放到服务器
后续只更新镜像版本
```

服务器：

```bash
sudo mkdir -p /opt/enterprise-ai-agent
sudo chown -R $USER:$USER /opt/enterprise-ai-agent
cd /opt/enterprise-ai-agent
vim .env
```

`.env` 示例：

```text
APP_ENV=production
APP_DEBUG=false
APP_PORT=8000

POSTGRES_DB=agent_db
POSTGRES_USER=agent_user
POSTGRES_PASSWORD=strong_password_here

DATABASE_URL=postgresql+asyncpg://agent_user:strong_password_here@postgres:5432/agent_db
SYNC_DATABASE_URL=postgresql+psycopg://agent_user:strong_password_here@postgres:5432/agent_db

REDIS_URL=redis://redis:6379/0

OPENAI_API_KEY=replace_me
DEEPSEEK_API_KEY=replace_me

IMAGE_TAG=latest
```

注意：

```text
.env 不提交 Git。
.env 不打入镜像。
.env 只存在服务器或安全的密钥系统里。
```

---

## 十二、生产 docker-compose.yml
创建：

```text
deploy/production/docker-compose.yml
```

写入：

```yaml
services:
  api:
    image: ghcr.io/${GHCR_OWNER}/${IMAGE_NAME}:${IMAGE_TAG}
    container_name: enterprise-ai-agent-api
    env_file:
      - .env
    expose:
      - "8000"
    volumes:
      - ./logs:/app/logs
      - ./storage:/app/storage
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
    networks:
      - enterprise-ai-agent-network
    restart: unless-stopped

  postgres:
    image: pgvector/pgvector:0.8.6-pg16-bookworm
    container_name: enterprise-ai-agent-postgres
    environment:
      POSTGRES_DB: ${POSTGRES_DB:-agent_db}
      POSTGRES_USER: ${POSTGRES_USER:-agent_user}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:-agent_password}
    volumes:
      - postgres-data:/var/lib/postgresql/data
      - ./deploy/postgres/init.sql:/docker-entrypoint-initdb.d/01-init.sql:ro
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${POSTGRES_USER:-agent_user} -d ${POSTGRES_DB:-agent_db}"]
      interval: 10s
      timeout: 5s
      retries: 5
    networks:
      - enterprise-ai-agent-network
    restart: unless-stopped

  redis:
    image: redis:7.4-alpine
    container_name: enterprise-ai-agent-redis
    command: ["redis-server", "--appendonly", "yes"]
    volumes:
      - redis-data:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5
    networks:
      - enterprise-ai-agent-network
    restart: unless-stopped

  nginx:
    image: nginx:1.27-alpine
    container_name: enterprise-ai-agent-nginx
    ports:
      - "80:80"
    volumes:
      - ./deploy/nginx/default.conf:/etc/nginx/conf.d/default.conf:ro
    depends_on:
      api:
        condition: service_healthy
    networks:
      - enterprise-ai-agent-network
    restart: unless-stopped

volumes:
  postgres-data:
  redis-data:

networks:
  enterprise-ai-agent-network:
    driver: bridge
```

Docker Compose 官方文档说明，`docker compose up --detach` 会在后台启动容器；`--pull` 可以在启动前按策略拉取镜像，这在部署新镜像时很常用。

---

## 十三、部署脚本 deploy.sh
创建：

```text
deploy/scripts/deploy.sh
```

写入：

```bash
#!/usr/bin/env bash

set -euo pipefail

APP_DIR="${APP_DIR:-/opt/enterprise-ai-agent}"
IMAGE_TAG="${IMAGE_TAG:-latest}"
GHCR_OWNER="${GHCR_OWNER:?GHCR_OWNER is required}"
IMAGE_NAME="${IMAGE_NAME:?IMAGE_NAME is required}"

cd "$APP_DIR"

echo "开始部署 Enterprise AI Agent Platform"
echo "APP_DIR=$APP_DIR"
echo "IMAGE_TAG=$IMAGE_TAG"

echo "写入当前版本标记"
echo "$IMAGE_TAG" > .current_image_tag

echo "拉取最新镜像"
GHCR_OWNER="$GHCR_OWNER" IMAGE_NAME="$IMAGE_NAME" IMAGE_TAG="$IMAGE_TAG" \
docker compose pull api

echo "启动服务"
GHCR_OWNER="$GHCR_OWNER" IMAGE_NAME="$IMAGE_NAME" IMAGE_TAG="$IMAGE_TAG" \
docker compose up -d

echo "等待服务启动"
sleep 10

echo "执行健康检查"
bash ./scripts/healthcheck.sh

echo "部署完成"
```

赋权：

```bash
chmod +x deploy/scripts/deploy.sh
```

---

## 十四、健康检查脚本 healthcheck.sh
创建：

```text
deploy/scripts/healthcheck.sh
```

写入：

```bash
#!/usr/bin/env bash

set -euo pipefail

HEALTH_URL="${HEALTH_URL:-http://127.0.0.1/api/v1/docker-deploy/health}"
MAX_RETRIES="${MAX_RETRIES:-20}"
SLEEP_SECONDS="${SLEEP_SECONDS:-3}"

echo "Health check: $HEALTH_URL"

for i in $(seq 1 "$MAX_RETRIES"); do
  echo "第 $i 次健康检查..."

  if curl -fsS "$HEALTH_URL" | grep -q '"status"'; then
    BODY="$(curl -fsS "$HEALTH_URL")"

    if echo "$BODY" | grep -q '"ok"'; then
      echo "健康检查通过"
      exit 0
    fi
  fi

  sleep "$SLEEP_SECONDS"
done

echo "健康检查失败"
exit 1
```

赋权：

```bash
chmod +x deploy/scripts/healthcheck.sh
```

---

## 十五、回滚脚本 rollback.sh
创建：

```text
deploy/scripts/rollback.sh
```

写入：

```bash
#!/usr/bin/env bash

set -euo pipefail

APP_DIR="${APP_DIR:-/opt/enterprise-ai-agent}"

cd "$APP_DIR"

if [ ! -f ".previous_image_tag" ]; then
  echo "没有找到 .previous_image_tag，无法自动回滚"
  exit 1
fi

PREVIOUS_TAG="$(cat .previous_image_tag)"

echo "准备回滚到版本：$PREVIOUS_TAG"

export IMAGE_TAG="$PREVIOUS_TAG"

docker compose pull api
docker compose up -d

sleep 10

bash ./scripts/healthcheck.sh

echo "$PREVIOUS_TAG" > .current_image_tag

echo "回滚完成：$PREVIOUS_TAG"
```

赋权：

```bash
chmod +x deploy/scripts/rollback.sh
```

---

## 十六、通知脚本 notify.sh
创建：

```text
deploy/scripts/notify.sh
```

写入：

```bash
#!/usr/bin/env bash

set -euo pipefail

STATUS="${1:-success}"
MESSAGE="${2:-Enterprise AI Agent 发布完成}"

if [ -n "${DINGTALK_WEBHOOK:-}" ]; then
  curl -sS "$DINGTALK_WEBHOOK" \
    -H "Content-Type: application/json" \
    -d "{
      \"msgtype\": \"text\",
      \"text\": {
        \"content\": \"[${STATUS}] ${MESSAGE}\"
      }
    }" > /dev/null
fi

if [ -n "${FEISHU_WEBHOOK:-}" ]; then
  curl -sS "$FEISHU_WEBHOOK" \
    -H "Content-Type: application/json" \
    -d "{
      \"msg_type\": \"text\",
      \"content\": {
        \"text\": \"[${STATUS}] ${MESSAGE}\"
      }
    }" > /dev/null
fi

echo "通知发送完成：$STATUS"
```

---

## 十七、GitHub Actions 主流程
创建：

```text
.github/workflows/ci-cd.yml
```

写入：

```yaml
name: Enterprise AI Agent CI/CD

on:
  push:
    branches:
      - main
    tags:
      - "v*.*.*"
  pull_request:
    branches:
      - main
  workflow_dispatch:

env:
  IMAGE_NAME: enterprise-ai-agent
  REGISTRY: ghcr.io
  PYTHON_VERSION: "3.12"

jobs:
  test:
    name: Test
    runs-on: ubuntu-latest

    permissions:
      contents: read

    steps:
      - name: Checkout repository
        uses: actions/checkout@v5

      - name: Set up Python
        uses: actions/setup-python@v6
        with:
          python-version: ${{ env.PYTHON_VERSION }}
          cache: pip

      - name: Install dependencies
        run: |
          python -m pip install --upgrade pip
          pip install -r requirements.txt

      - name: Compile check
        run: |
          python -m compileall app scripts

      - name: Run tests
        run: |
          if [ -d "tests" ]; then
            python -m pytest tests -q
          else
            echo "tests 目录不存在，跳过 pytest"
          fi

  build-and-push:
    name: Build and Push Docker Image
    runs-on: ubuntu-latest
    needs:
      - test

    if: github.event_name != 'pull_request'

    permissions:
      contents: read
      packages: write

    outputs:
      image-tag: ${{ steps.meta.outputs.version }}
      image-ref: ${{ steps.image.outputs.image-ref }}

    steps:
      - name: Checkout repository
        uses: actions/checkout@v5

      - name: Set up Docker Buildx
        uses: docker/setup-buildx-action@v4

      - name: Login to GitHub Container Registry
        uses: docker/login-action@v4
        with:
          registry: ${{ env.REGISTRY }}
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}

      - name: Generate image metadata
        id: meta
        run: |
          SHORT_SHA="${GITHUB_SHA::7}"

          if [[ "${GITHUB_REF}" == refs/tags/* ]]; then
            VERSION="${GITHUB_REF_NAME}"
          else
            VERSION="main-${SHORT_SHA}"
          fi

          IMAGE_REF="${REGISTRY}/${GITHUB_REPOSITORY_OWNER}/${IMAGE_NAME}:${VERSION}"

          echo "version=${VERSION}" >> "$GITHUB_OUTPUT"
          echo "image-ref=${IMAGE_REF}" >> "$GITHUB_OUTPUT"

          echo "IMAGE_REF=${IMAGE_REF}"
          echo "VERSION=${VERSION}"

      - name: Build and push image
        uses: docker/build-push-action@v7
        with:
          context: .
          file: ./Dockerfile
          push: true
          tags: |
            ${{ steps.meta.outputs.image-ref }}
            ${{ env.REGISTRY }}/${{ github.repository_owner }}/${{ env.IMAGE_NAME }}:latest
          cache-from: type=gha
          cache-to: type=gha,mode=max

  deploy-production:
    name: Deploy Production
    runs-on: ubuntu-latest
    needs:
      - build-and-push

    if: github.ref == 'refs/heads/main' || startsWith(github.ref, 'refs/tags/v')

    environment:
      name: production

    permissions:
      contents: read

    steps:
      - name: Checkout repository
        uses: actions/checkout@v5

      - name: Prepare SSH key
        run: |
          mkdir -p ~/.ssh
          chmod 700 ~/.ssh

          echo "${{ secrets.PROD_SSH_KEY }}" > ~/.ssh/deploy_key
          chmod 600 ~/.ssh/deploy_key

          ssh-keyscan -p "${{ secrets.PROD_PORT || 22 }}" "${{ secrets.PROD_HOST }}" >> ~/.ssh/known_hosts

      - name: Upload deployment files
        env:
          PROD_HOST: ${{ secrets.PROD_HOST }}
          PROD_PORT: ${{ secrets.PROD_PORT || 22 }}
          PROD_USER: ${{ secrets.PROD_USER }}
          PROD_APP_DIR: ${{ secrets.PROD_APP_DIR }}
        run: |
          ssh -i ~/.ssh/deploy_key -p "$PROD_PORT" "$PROD_USER@$PROD_HOST" \
            "mkdir -p '$PROD_APP_DIR'/deploy/nginx '$PROD_APP_DIR'/deploy/postgres '$PROD_APP_DIR'/scripts '$PROD_APP_DIR'/logs '$PROD_APP_DIR'/storage"

          scp -i ~/.ssh/deploy_key -P "$PROD_PORT" deploy/production/docker-compose.yml \
            "$PROD_USER@$PROD_HOST:$PROD_APP_DIR/docker-compose.yml"

          scp -i ~/.ssh/deploy_key -P "$PROD_PORT" deploy/nginx/default.conf \
            "$PROD_USER@$PROD_HOST:$PROD_APP_DIR/deploy/nginx/default.conf"

          scp -i ~/.ssh/deploy_key -P "$PROD_PORT" deploy/postgres/init.sql \
            "$PROD_USER@$PROD_HOST:$PROD_APP_DIR/deploy/postgres/init.sql"

          scp -i ~/.ssh/deploy_key -P "$PROD_PORT" deploy/scripts/deploy.sh \
            "$PROD_USER@$PROD_HOST:$PROD_APP_DIR/scripts/deploy.sh"

          scp -i ~/.ssh/deploy_key -P "$PROD_PORT" deploy/scripts/healthcheck.sh \
            "$PROD_USER@$PROD_HOST:$PROD_APP_DIR/scripts/healthcheck.sh"

          scp -i ~/.ssh/deploy_key -P "$PROD_PORT" deploy/scripts/rollback.sh \
            "$PROD_USER@$PROD_HOST:$PROD_APP_DIR/scripts/rollback.sh"

          ssh -i ~/.ssh/deploy_key -p "$PROD_PORT" "$PROD_USER@$PROD_HOST" \
            "chmod +x '$PROD_APP_DIR'/scripts/*.sh"

      - name: Deploy over SSH
        env:
          PROD_HOST: ${{ secrets.PROD_HOST }}
          PROD_PORT: ${{ secrets.PROD_PORT || 22 }}
          PROD_USER: ${{ secrets.PROD_USER }}
          PROD_APP_DIR: ${{ secrets.PROD_APP_DIR }}
          IMAGE_TAG: ${{ needs.build-and-push.outputs.image-tag }}
          GHCR_OWNER: ${{ github.repository_owner }}
          IMAGE_NAME: ${{ env.IMAGE_NAME }}
          GHCR_USER: ${{ github.actor }}
          GHCR_TOKEN: ${{ secrets.GITHUB_TOKEN }}
        run: |
          ssh -i ~/.ssh/deploy_key -p "$PROD_PORT" "$PROD_USER@$PROD_HOST" << EOF
            set -euo pipefail

            cd "$PROD_APP_DIR"

            if [ -f ".current_image_tag" ]; then
              cp .current_image_tag .previous_image_tag
            fi

            echo "$GHCR_TOKEN" | docker login ghcr.io -u "$GHCR_USER" --password-stdin

            export IMAGE_TAG="$IMAGE_TAG"
            export GHCR_OWNER="$GHCR_OWNER"
            export IMAGE_NAME="$IMAGE_NAME"
            export APP_DIR="$PROD_APP_DIR"

            bash ./scripts/deploy.sh
          EOF

      - name: Deployment summary
        run: |
          echo "部署完成"
          echo "image=${{ needs.build-and-push.outputs.image-ref }}"
```

`docker/build-push-action` 当前示例中搭配 `docker/login-action@v4`、`docker/setup-buildx-action@v4` 和 `docker/build-push-action@v7` 使用；`actions/checkout` 当前主版本为 v5，`actions/setup-python` 当前主版本已经到 v6。

---

## 十八、这个 workflow 在做什么
### 1. 触发条件
```yaml
on:
  push:
    branches:
      - main
    tags:
      - "v*.*.*"
  pull_request:
    branches:
      - main
  workflow_dispatch:
```

含义：

```text
push main：提交到 main 自动发布
push tag：打版本 tag 自动发布
pull_request：只跑测试，不部署
workflow_dispatch：允许手动触发
```

---

### 2. test job
```bash
checkout
setup-python
pip install
compileall
pytest
```

这一层叫质量门禁。

只要失败，后面就不会构建镜像。

---

### 3. build-and-push job
```text
setup buildx
login ghcr
生成 image tag
build image
push image
```

GitHub 官方发布 Docker 镜像示例中也使用 Docker 官方 Actions 登录仓库、生成镜像元数据、构建并推送镜像到 GitHub Packages / GHCR。

---

### 4. deploy-production job
```bash
准备 SSH Key
上传 compose 和脚本
SSH 到服务器
docker login ghcr.io
docker compose pull
docker compose up -d
healthcheck
```

---

## 十九、GitHub Secrets 配置
进入 GitHub 仓库：

```text
Settings
  → Secrets and variables
  → Actions
  → New repository secret
```

需要添加：

```text
PROD_HOST=你的服务器 IP
PROD_PORT=22
PROD_USER=deploy
PROD_SSH_KEY=私钥内容
PROD_APP_DIR=/opt/enterprise-ai-agent
```

如果使用钉钉或飞书通知：

```text
DINGTALK_WEBHOOK=...
FEISHU_WEBHOOK=...
```

注意：

```text
PROD_SSH_KEY 是私钥，不是公钥。
公钥要放到服务器 ~/.ssh/authorized_keys。
```

---

## 二十、创建部署用户
在服务器执行：

```bash
sudo adduser deploy
sudo usermod -aG docker deploy
```

切换用户：

```bash
su - deploy
```

创建目录：

```bash
sudo mkdir -p /opt/enterprise-ai-agent
sudo chown -R deploy:deploy /opt/enterprise-ai-agent
```

准备 SSH 公钥：

```bash
mkdir -p ~/.ssh
chmod 700 ~/.ssh
vim ~/.ssh/authorized_keys
chmod 600 ~/.ssh/authorized_keys
```

---

## 二十一、服务器安装 Docker
服务器需要提前安装：

```bash
Docker Engine
Docker Compose Plugin
```

验证：

```bash
docker version
docker compose version
```

Docker Compose 文档说明，Compose 可以用于开发、测试、生产和 CI 工作流，并且可以用一个命令从配置创建并启动多个服务。

---

## 二十二、第一次手动初始化服务器
第一次部署前，先在服务器执行：

```bash
cd /opt/enterprise-ai-agent

mkdir -p logs storage deploy/nginx deploy/postgres scripts

vim .env
```

`.env` 里至少包含：

```text
APP_ENV=production
APP_DEBUG=false

POSTGRES_DB=agent_db
POSTGRES_USER=agent_user
POSTGRES_PASSWORD=replace_strong_password

DATABASE_URL=postgresql+asyncpg://agent_user:replace_strong_password@postgres:5432/agent_db
SYNC_DATABASE_URL=postgresql+psycopg://agent_user:replace_strong_password@postgres:5432/agent_db

REDIS_URL=redis://redis:6379/0

OPENAI_API_KEY=replace_me

GHCR_OWNER=你的_GitHub_用户名或组织名
IMAGE_NAME=enterprise-ai-agent
IMAGE_TAG=latest
```

---

## 二十三、镜像 tag 设计
推荐 tag：

```text
main-短SHA
v1.0.0
latest
```

比如：

```text
ghcr.io/dawei/enterprise-ai-agent:main-a1b2c3d
ghcr.io/dawei/enterprise-ai-agent:v1.0.0
ghcr.io/dawei/enterprise-ai-agent:latest
```

生产部署推荐使用：

```text
main-a1b2c3d 或 v1.0.0
```

不要只依赖：

```text
latest
```

原因：

```text
latest 不利于回滚，也不利于排查问题。
```

---

## 二十四、数据库迁移策略
生产部署不能忘记数据库迁移。

推荐流程：

```bash
1. 备份数据库
2. 拉取新镜像
3. 执行 alembic upgrade head
4. 启动新容器
5. 健康检查
6. 失败回滚
```

可以在 deploy.sh 里加：

```bash
echo "执行数据库迁移"
docker compose run --rm api alembic upgrade head
```

但是要注意：

```text
如果迁移不可逆，回滚镜像也不一定能回滚数据库。
```

所以生产建议：

```text
上线前审查 migration
先备份
避免破坏性变更
大表变更分阶段
```

---

## 二十五、改造 deploy.sh：加入迁移
可以改成：

```bash
#!/usr/bin/env bash

set -euo pipefail

APP_DIR="${APP_DIR:-/opt/enterprise-ai-agent}"
IMAGE_TAG="${IMAGE_TAG:-latest}"
GHCR_OWNER="${GHCR_OWNER:?GHCR_OWNER is required}"
IMAGE_NAME="${IMAGE_NAME:?IMAGE_NAME is required}"

cd "$APP_DIR"

echo "开始部署 image tag=$IMAGE_TAG"

if [ -f ".current_image_tag" ]; then
  cp .current_image_tag .previous_image_tag
fi

echo "$IMAGE_TAG" > .current_image_tag

echo "拉取镜像"
GHCR_OWNER="$GHCR_OWNER" IMAGE_NAME="$IMAGE_NAME" IMAGE_TAG="$IMAGE_TAG" \
docker compose pull api

echo "执行数据库迁移"
GHCR_OWNER="$GHCR_OWNER" IMAGE_NAME="$IMAGE_NAME" IMAGE_TAG="$IMAGE_TAG" \
docker compose run --rm api alembic upgrade head || {
  echo "数据库迁移失败"
  exit 1
}

echo "启动服务"
GHCR_OWNER="$GHCR_OWNER" IMAGE_NAME="$IMAGE_NAME" IMAGE_TAG="$IMAGE_TAG" \
docker compose up -d

sleep 10

echo "健康检查"
bash ./scripts/healthcheck.sh

echo "部署成功"
```

---

## 二十六、健康检查策略
生产部署健康检查至少检查：

```text
1. API 是否返回 200
2. PostgreSQL 是否可连接
3. Redis 是否可连接
4. 关键接口是否正常
5. Nginx 反代是否正常
```

健康检查失败应该：

```text
1. 输出日志
2. 标记部署失败
3. 执行 rollback
4. 发送通知
```

---

## 二十七、GitHub Actions 加入失败回滚
可以给 deploy job 增加失败回滚 Step：

```yaml
- name: Rollback if deploy failed
        if: failure()
        env:
          PROD_HOST: ${{ secrets.PROD_HOST }}
          PROD_PORT: ${{ secrets.PROD_PORT || 22 }}
          PROD_USER: ${{ secrets.PROD_USER }}
          PROD_APP_DIR: ${{ secrets.PROD_APP_DIR }}
        run: |
          ssh -i ~/.ssh/deploy_key -p "$PROD_PORT" "$PROD_USER@$PROD_HOST" << EOF
            set -e
            cd "$PROD_APP_DIR"
            if [ -f "./scripts/rollback.sh" ]; then
              bash ./scripts/rollback.sh
            else
              echo "rollback.sh 不存在，跳过自动回滚"
            fi
          EOF
```

说明：

```text
这个回滚是镜像回滚。
数据库迁移如果已经做了破坏性修改，需要单独设计数据回滚方案。
```

---

## 二十八、GitHub Actions 加入通知
成功通知：

```yaml
- name: Notify success
        if: success()
        env:
          DINGTALK_WEBHOOK: ${{ secrets.DINGTALK_WEBHOOK }}
          FEISHU_WEBHOOK: ${{ secrets.FEISHU_WEBHOOK }}
        run: |
          bash deploy/scripts/notify.sh success "Enterprise AI Agent 发布成功：${{ needs.build-and-push.outputs.image-ref }}"
```

失败通知：

```yaml
- name: Notify failure
        if: failure()
        env:
          DINGTALK_WEBHOOK: ${{ secrets.DINGTALK_WEBHOOK }}
          FEISHU_WEBHOOK: ${{ secrets.FEISHU_WEBHOOK }}
        run: |
          bash deploy/scripts/notify.sh failed "Enterprise AI Agent 发布失败，请查看 GitHub Actions 日志"
```

---

## 二十九、完整增强版 deploy-production job
```yaml
deploy-production:
    name: Deploy Production
    runs-on: ubuntu-latest
    needs:
      - build-and-push

    if: github.ref == 'refs/heads/main' || startsWith(github.ref, 'refs/tags/v')

    environment:
      name: production

    steps:
      - name: Checkout repository
        uses: actions/checkout@v5

      - name: Prepare SSH key
        run: |
          mkdir -p ~/.ssh
          chmod 700 ~/.ssh

          echo "${{ secrets.PROD_SSH_KEY }}" > ~/.ssh/deploy_key
          chmod 600 ~/.ssh/deploy_key

          ssh-keyscan -p "${{ secrets.PROD_PORT || 22 }}" "${{ secrets.PROD_HOST }}" >> ~/.ssh/known_hosts

      - name: Upload deployment files
        env:
          PROD_HOST: ${{ secrets.PROD_HOST }}
          PROD_PORT: ${{ secrets.PROD_PORT || 22 }}
          PROD_USER: ${{ secrets.PROD_USER }}
          PROD_APP_DIR: ${{ secrets.PROD_APP_DIR }}
        run: |
          ssh -i ~/.ssh/deploy_key -p "$PROD_PORT" "$PROD_USER@$PROD_HOST" \
            "mkdir -p '$PROD_APP_DIR'/deploy/nginx '$PROD_APP_DIR'/deploy/postgres '$PROD_APP_DIR'/scripts '$PROD_APP_DIR'/logs '$PROD_APP_DIR'/storage"

          scp -i ~/.ssh/deploy_key -P "$PROD_PORT" deploy/production/docker-compose.yml \
            "$PROD_USER@$PROD_HOST:$PROD_APP_DIR/docker-compose.yml"

          scp -i ~/.ssh/deploy_key -P "$PROD_PORT" deploy/nginx/default.conf \
            "$PROD_USER@$PROD_HOST:$PROD_APP_DIR/deploy/nginx/default.conf"

          scp -i ~/.ssh/deploy_key -P "$PROD_PORT" deploy/postgres/init.sql \
            "$PROD_USER@$PROD_HOST:$PROD_APP_DIR/deploy/postgres/init.sql"

          scp -i ~/.ssh/deploy_key -P "$PROD_PORT" deploy/scripts/*.sh \
            "$PROD_USER@$PROD_HOST:$PROD_APP_DIR/scripts/"

          ssh -i ~/.ssh/deploy_key -p "$PROD_PORT" "$PROD_USER@$PROD_HOST" \
            "chmod +x '$PROD_APP_DIR'/scripts/*.sh"

      - name: Deploy over SSH
        env:
          PROD_HOST: ${{ secrets.PROD_HOST }}
          PROD_PORT: ${{ secrets.PROD_PORT || 22 }}
          PROD_USER: ${{ secrets.PROD_USER }}
          PROD_APP_DIR: ${{ secrets.PROD_APP_DIR }}
          IMAGE_TAG: ${{ needs.build-and-push.outputs.image-tag }}
          GHCR_OWNER: ${{ github.repository_owner }}
          IMAGE_NAME: ${{ env.IMAGE_NAME }}
          GHCR_USER: ${{ github.actor }}
          GHCR_TOKEN: ${{ secrets.GITHUB_TOKEN }}
        run: |
          ssh -i ~/.ssh/deploy_key -p "$PROD_PORT" "$PROD_USER@$PROD_HOST" << EOF
            set -euo pipefail

            cd "$PROD_APP_DIR"

            echo "$GHCR_TOKEN" | docker login ghcr.io -u "$GHCR_USER" --password-stdin

            export IMAGE_TAG="$IMAGE_TAG"
            export GHCR_OWNER="$GHCR_OWNER"
            export IMAGE_NAME="$IMAGE_NAME"
            export APP_DIR="$PROD_APP_DIR"

            bash ./scripts/deploy.sh
          EOF

      - name: Rollback if deploy failed
        if: failure()
        env:
          PROD_HOST: ${{ secrets.PROD_HOST }}
          PROD_PORT: ${{ secrets.PROD_PORT || 22 }}
          PROD_USER: ${{ secrets.PROD_USER }}
          PROD_APP_DIR: ${{ secrets.PROD_APP_DIR }}
        run: |
          ssh -i ~/.ssh/deploy_key -p "$PROD_PORT" "$PROD_USER@$PROD_HOST" << EOF
            set -e
            cd "$PROD_APP_DIR"
            bash ./scripts/rollback.sh || true
          EOF

      - name: Notify success
        if: success()
        env:
          DINGTALK_WEBHOOK: ${{ secrets.DINGTALK_WEBHOOK }}
          FEISHU_WEBHOOK: ${{ secrets.FEISHU_WEBHOOK }}
        run: |
          bash deploy/scripts/notify.sh success "Enterprise AI Agent 发布成功：${{ needs.build-and-push.outputs.image-ref }}"

      - name: Notify failure
        if: failure()
        env:
          DINGTALK_WEBHOOK: ${{ secrets.DINGTALK_WEBHOOK }}
          FEISHU_WEBHOOK: ${{ secrets.FEISHU_WEBHOOK }}
        run: |
          bash deploy/scripts/notify.sh failed "Enterprise AI Agent 发布失败，请查看 GitHub Actions 日志"
```

---

## 三十、生产发布流程
推荐发布流程：

```text
1. feature 分支开发
2. 提交 PR
3. GitHub Actions 跑 test
4. Code Review
5. 合并 main
6. 自动构建镜像
7. 自动部署测试环境
8. 人工确认
9. 打 tag
10. 部署生产
```

更严格一点：

```text
main -> staging
tag v1.0.0 -> production
```

---

## 三十一、GitHub Environment 保护生产部署
可以在 GitHub 里设置：

```text
Settings
  → Environments
  → New environment
  → production
```

配置：

```text
Required reviewers
Environment secrets
Deployment branches
```

这样生产发布需要审批。

适合企业：

```text
测试通过后，不能直接上线。
需要 Leader 或运维审批。
```

GitHub Environments 支持 required reviewers、deployment branches、environment secrets 等能力，可以把生产部署从“只要 push main 就上线”升级成“需要保护规则通过后才能访问生产 Secrets 并执行部署”。

---

## 三十二、蓝绿部署思路
当前课程实现的是：

```text
滚动替换 / 单机 compose 部署
```

更高级可以做蓝绿部署：

```text
Blue：当前线上版本
Green：新版本
```

流程：

```text
1. 启动 Green
2. Green 健康检查
3. Nginx 切到 Green
4. 观察
5. 停掉 Blue
```

优点：

```text
回滚快
线上风险小
```

缺点：

```text
需要更多资源
Nginx 配置更复杂
数据库兼容要求更高
```

---

## 三十三、灰度发布思路
灰度发布适合：

```text
新模型
新 Agent
新 RAG 策略
新 Prompt
新 Tool
```

可以按：

```text
租户灰度
用户灰度
部门灰度
流量比例灰度
Agent 版本灰度
```

AI Agent 平台尤其适合按 Agent 版本灰度：

```toml
agent_id=customer_service_agent
version=v1：90%
version=v2：10%
```

---

## 三十四、AI Agent 发布特别注意事项

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

AI Agent 发布不只是接口发布。

还可能影响：

```text
1. Prompt 版本
2. Tool Schema
3. RAG Chunk 切分策略
4. Embedding 模型
5. Rerank 策略
6. Agent Workflow
7. MCP Server 版本
8. 权限策略
9. 安全规则
10. 成本策略
```

所以生产发布前要检查：

```text
接口测试
Agent 回归测试
RAG 检索测试
Tool 权限测试
安全测试集
成本预算
Trace 是否正常
```

---

## 三十五、AI Agent 回归测试集
建议准备：

```text
tests/e2e/
├── test_chat_basic.py
├── test_rag_refund_policy.py
├── test_tool_query_order.py
├── test_permission_denied.py
├── test_prompt_injection_block.py
├── test_cost_control.py
└── test_health.py
```

测试重点：

```text
1. 正常问答能回答
2. RAG 能查到正确来源
3. 无权限文档不能查
4. 工具调用参数正确
5. 高风险工具必须审批
6. Prompt Injection 被拦截
7. 成本统计正常
8. Trace 记录完整
```

---

## 三十六、CI 里加入 Agent 回归测试
在 test job 里增加：

```yaml
- name: Run agent regression tests
        run: |
          if [ -d "tests/e2e" ]; then
            python -m pytest tests/e2e -q
          else
            echo "tests/e2e 目录不存在，跳过 Agent 回归测试"
          fi
```

还可以加：

```yaml
- name: Run security regression tests
        run: |
          if [ -d "tests/security" ]; then
            python -m pytest tests/security -q
          else
            echo "tests/security 目录不存在，跳过安全测试"
          fi
```

---

## 三十七、生产发布检查清单
上线前检查：

```bash
1. test job 是否通过
2. Docker 镜像是否构建成功
3. 镜像 tag 是否正确
4. 镜像是否推送到 GHCR
5. 服务器 Docker 是否正常
6. 服务器 .env 是否完整
7. PostgreSQL 是否可连接
8. Redis 是否可连接
9. pgvector 是否启用
10. Nginx 配置是否正确
11. SSE 是否正常流式返回
12. 健康检查是否通过
13. 回滚脚本是否存在
14. 通知是否配置
15. 数据库迁移是否安全
```

---

## 三十八、线上排查命令
查看容器：

```bash
docker compose ps
```

查看 API 日志：

```bash
docker compose logs -f api
```

查看 Nginx 日志：

```bash
docker compose logs -f nginx
```

进入 API 容器：

```bash
docker compose exec api bash
```

检查健康接口：

```bash
curl -fsS http://127.0.0.1/api/v1/docker-deploy/health
```

查看当前镜像：

```bash
docker compose images
```

手动回滚：

```bash
bash ./scripts/rollback.sh
```

---

## 三十九、常见问题一：GitHub Actions 没有权限推送 GHCR
报错：

```text
permission_denied: write_package
```

检查 workflow 权限：

```yaml
permissions:
  contents: read
  packages: write
```

还要检查仓库设置：

```text
Settings
  → Actions
  → General
  → Workflow permissions
```

---

## 四十、常见问题二：服务器拉不到私有镜像
报错：

```text
denied: denied
unauthorized
```

排查：

```bash
1. docker login ghcr.io 是否成功
2. GHCR_TOKEN 是否有 package read 权限
3. 镜像路径是否正确
4. image tag 是否存在
5. GitHub Package 可见性是否允许
```

解决：

```bash
echo "$GHCR_TOKEN" | docker login ghcr.io -u "$GHCR_USER" --password-stdin
```

---

## 四十一、常见问题三：SSH 连接失败
报错：

```text
Permission denied (publickey)
```

排查：

```text
1. PROD_SSH_KEY 是否是私钥
2. 服务器 authorized_keys 是否有对应公钥
3. PROD_USER 是否正确
4. PROD_PORT 是否正确
5. 私钥格式是否完整
```

---

## 四十二、常见问题四：部署成功但服务没更新
排查：

```bash
1. IMAGE_TAG 是否变化
2. docker compose pull api 是否拉到新镜像
3. docker compose up -d 是否执行
4. docker compose images 是否显示新 tag
5. 浏览器是否有缓存
```

建议：

```text
生产部署使用不可变 tag，比如 main-a1b2c3d 或 v1.0.0。
不要只依赖 latest。
```

---

## 四十三、常见问题五：数据库迁移失败
处理：

```bash
1. 停止继续发布
2. 查看 alembic 日志
3. 检查 migration 是否破坏性变更
4. 必要时恢复数据库备份
5. 修复 migration 后重新发布
```

注意：

```text
镜像回滚不等于数据库回滚。
数据库迁移要单独设计回滚方案。
```

---

## 四十四、常见问题六：健康检查失败
排查：

```text
1. api 容器是否 running
2. api logs 是否报错
3. postgres 是否 healthy
4. redis 是否 healthy
5. Nginx 是否反代正确
6. .env 是否缺少关键配置
7. API Key 是否格式错误
```

命令：

```bash
docker compose ps
docker compose logs --tail=100 api
docker compose logs --tail=100 postgres
docker compose logs --tail=100 redis
```

---

## 四十五、项目难点一：CI/CD 不是只写 YAML
面试可以这样讲：

```bash
CI/CD 的难点不是单纯写一个 GitHub Actions YAML，而是把发布流程拆成质量门禁、测试、构建、推送、部署、健康检查、回滚和通知几个阶段。

我会让 pull request 只跑测试，不做生产部署；main 分支合并后构建镜像并推送到 GHCR；生产部署则通过 GitHub Environment 做审批保护，审批后 SSH 到服务器执行 docker compose pull 和 docker compose up。部署后跑健康检查，失败则自动回滚到上一个镜像版本。
```

---

## 四十六、项目难点二：镜像版本管理
可以这样讲：

```text
生产部署不能只用 latest，因为 latest 不利于回滚和排查问题。

我的做法是每次构建镜像时生成不可变 tag，比如 main-短SHA 或 v1.0.0，同时也推 latest。部署时记录 .current_image_tag 和 .previous_image_tag，如果健康检查失败，就用 previous tag 回滚。

这样可以明确知道当前线上跑的是哪个提交。
```

---

## 四十七、项目难点三：生产 Secrets 管理
可以这样讲：

```bash
CI/CD 里不能把数据库密码、API Key、SSH 私钥写到代码里。

我会把生产服务器地址、SSH 私钥、镜像仓库凭证、通知 webhook 放到 GitHub Secrets。生产环境的 .env 文件放在服务器，不提交 Git，也不打进镜像。如果需要更严格，可以用 GitHub Environment Secrets，并配置 required reviewers，只有审批通过后部署 Job 才能访问生产 Secrets。
```

---

## 四十八、项目难点四：健康检查与回滚
可以这样讲：

```bash
部署不是 docker compose up 成功就结束了，还要做健康检查。

我会在部署后访问 /api/v1/docker-deploy/health，检查 API、PostgreSQL、Redis 是否都正常。如果健康检查失败，GitHub Actions 会执行 rollback.sh，把 api 镜像切回 previous tag，然后重新 docker compose up，并再次健康检查。

这样可以避免坏版本一直挂在线上。
```

---

## 四十九、项目难点五：AI Agent 回归测试
可以这样讲：

```text
AI Agent 项目发布不能只测接口 200。

我会准备 Agent 回归测试集，包括普通问答、RAG 来源命中、无权限文档过滤、Tool 参数校验、高风险工具审批、Prompt Injection 拦截、成本统计和 Trace 记录。每次发布前自动跑一遍，避免 Prompt、RAG、Tool 或安全策略改动导致线上行为异常。
```

---

## 五十、简历亮点怎么写
```bash
AI Agent 平台 CI/CD 与生产部署：
负责企业级 AI Agent 平台 CI/CD 流水线设计与落地，基于 GitHub Actions 构建自动化发布流程，覆盖代码检查、依赖安装、单元测试、Agent 回归测试、Docker 镜像构建、镜像推送、SSH 远程部署、健康检查、失败回滚和发布通知。

在工程实现上，设计 test、build-and-push、deploy-production 三阶段 Job。test 阶段执行 compileall、pytest 和 Agent 安全回归测试；build 阶段使用 Docker Buildx 构建镜像并推送到 GHCR，按 main-短SHA / tag / latest 生成镜像版本；deploy 阶段通过 SSH 登录生产服务器，执行 docker compose pull、docker compose up -d、alembic upgrade head 和健康检查。

在生产可靠性上，设计 GitHub Environment 生产审批、Secrets 管理、镜像版本记录、previous tag 回滚、部署后健康检查和钉钉 / 飞书通知机制，保证 AI Agent 平台发布过程可追踪、可回滚、可审计。
```

---

## 五十一、面试回答：你怎么设计 CI/CD
```bash
我会把 CI/CD 拆成三个核心阶段。

第一阶段是 test，pull request 和 main 分支都会触发，主要做 Python 依赖安装、compileall、pytest、Agent 回归测试和安全测试。

第二阶段是 build-and-push，只有 main 或 tag 触发。这个阶段使用 Docker Buildx 构建镜像，生成 main-短SHA 或 v1.0.0 这种不可变 tag，然后推送到 GHCR。

第三阶段是 deploy-production，通过 GitHub Environment 做生产审批，审批通过后用 SSH 登录服务器，执行 docker compose pull、docker compose up -d、数据库迁移和健康检查。健康检查失败就执行 rollback.sh 回滚到 previous image tag，并发送失败通知。
```

---

## 五十二、面试回答：为什么不用手动部署
```bash
手动部署最大的问题是不可重复、不可追踪、容易漏步骤。

比如忘记执行数据库迁移、忘记更新环境变量、拉错分支、重启失败没人知道，这些在线上都很危险。

CI/CD 可以把部署流程固化下来，每次发布都走同一套流程：测试、构建、推送、部署、健康检查、通知。出现问题也能通过 GitHub Actions 日志追踪到具体失败步骤。
```

---

## 五十三、面试回答：怎么做失败回滚
```bash
我会在服务器记录当前镜像版本和上一个镜像版本，比如 .current_image_tag 和 .previous_image_tag。

部署新版本前，先把 current 复制成 previous。新镜像启动后执行健康检查。如果健康检查失败，就读取 previous_image_tag，把 IMAGE_TAG 设置回上一个版本，重新 docker compose pull 和 docker compose up -d。

这属于镜像级回滚。数据库迁移如果涉及破坏性变更，需要单独的数据库备份和 migration 回滚方案。
```

---

## 五十四、面试回答：AI Agent 发布和普通后端发布有什么区别
```text
AI Agent 发布除了接口本身，还会影响 Prompt、RAG、Tool、MCP、权限、安全和成本策略。

所以我不会只跑普通接口测试，还会准备 Agent 回归测试集。比如测试 RAG 是否能命中正确文档，无权限 Chunk 是否被过滤，Tool 参数是否正确，高风险工具是否进入审批，Prompt Injection 是否被拦截，Trace 和 CostRecord 是否正常记录。

因为 AI Agent 的线上问题不一定是接口挂了，也可能是回答质量、权限、安全或成本出了问题。
```

---

## 五十五、常见错误一：PR 直接部署生产

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

错误：

```text
pull_request 触发部署生产。
```

正确：

```text
PR 只跑测试。
main 或 tag 才部署。
生产部署最好加 Environment 审批。
```

---

## 五十六、常见错误二：只推 latest
错误：

```text
每次只推 enterprise-ai-agent:latest
```

正确：

```text
同时推 main-短SHA / v1.0.0 / latest。
生产部署使用不可变 tag。
```

---

## 五十七、常见错误三：密钥写进 YAML
错误：

```yaml
password: "my-real-password"
```

正确：

```yaml
password: ${{ secrets.PROD_PASSWORD }}
```

---

## 五十八、常见错误四：部署后不健康检查

> [!warning] 易错点
> 这一节是易错点，动手时对照检查。

错误：

```bash
docker compose up -d 成功就认为上线成功。
```

正确：

```bash
up 成功后必须 curl health，确认 API、DB、Redis 都正常。
```

---

## 五十九、常见错误五：数据库迁移和代码不兼容
错误：

```text
新代码先上线，但数据库结构没变。
或者数据库先改了，旧代码不兼容。
```

正确：

```text
迁移要分阶段设计，避免破坏性变更。
发布前备份。
失败时有数据库回滚方案。
```

---

## 六十、本章完整复习
这一章我们完成了：

```bash
1. 理解 CI/CD 在 AI Agent 项目里的意义
2. 设计 test / build / deploy 三阶段流水线
3. 设计生产部署架构
4. 设计服务器目录结构
5. 设计 GitHub Secrets
6. 设计 GitHub Environment 生产审批
7. 编写生产 docker-compose.yml
8. 编写 deploy.sh
9. 编写 healthcheck.sh
10. 编写 rollback.sh
11. 编写 notify.sh
12. 编写 GitHub Actions ci-cd.yml
13. 实现 Python 依赖安装
14. 实现 compileall 检查
15. 实现 pytest 测试
16. 实现 Docker Buildx 构建
17. 实现 GHCR 登录
18. 实现 Docker 镜像推送
19. 实现 SSH 部署
20. 实现 docker compose pull
21. 实现 docker compose up -d
22. 实现部署后健康检查
23. 实现失败回滚
24. 实现发布通知
25. 设计数据库迁移策略
26. 设计镜像 tag 策略
27. 设计 Agent 回归测试
28. 设计生产发布检查清单
29. 总结线上排查命令
30. 准备简历亮点
31. 准备面试话术
32. 总结常见错误
```

---

## 六十一、课后任务一：创建 GitHub Actions
要求：

```text
1. 创建 .github/workflows/ci-cd.yml
2. push 到 GitHub
3. 打开 Actions 页面
4. 查看 test job 是否运行
5. 故意制造一个语法错误，观察流水线失败
```

---

## 六十二、课后任务二：配置 GHCR 镜像推送
要求：

```text
1. 配置 permissions packages: write
2. push main
3. 查看 build-and-push job
4. 到 GitHub Packages 查看镜像
5. 确认 main-短SHA 和 latest 两个 tag
```

---

## 六十三、课后任务三：配置生产服务器
要求：

```text
1. 创建 deploy 用户
2. 安装 Docker
3. 创建 /opt/enterprise-ai-agent
4. 写入 .env
5. 配置 SSH 公钥
6. 本地 ssh deploy@server 测试登录
```

---

## 六十四、课后任务四：配置 GitHub Secrets
要求：

```text
1. PROD_HOST
2. PROD_PORT
3. PROD_USER
4. PROD_SSH_KEY
5. PROD_APP_DIR
6. DINGTALK_WEBHOOK 或 FEISHU_WEBHOOK
```

---

## 六十五、课后任务五：跑通自动部署
要求：

```bash
1. push main
2. 等待 test 通过
3. 等待 build-and-push 通过
4. 等待 deploy-production 通过
5. 打开服务器域名 /docs
6. curl /api/v1/docker-deploy/health
```

---

## 六十六、课后任务六：模拟发布失败和回滚
要求：

```text
1. 故意让 healthcheck 返回失败
2. 触发部署
3. 查看 Rollback if deploy failed step
4. 服务器查看 .previous_image_tag
5. 确认服务回到上一版本
```

---

## 六十七、课后任务七：增加 Agent 回归测试
要求：

```text
1. 创建 tests/e2e
2. 写普通问答测试
3. 写 RAG 命中测试
4. 写权限拒绝测试
5. 写 Prompt Injection 拦截测试
6. 在 CI test job 中执行
```

---

## 六十八、课后任务八：配置生产审批
要求：

```yaml
1. 创建 GitHub Environment production
2. 配置 Required reviewers
3. 把 deploy-production job 绑定 environment: production
4. push main
5. 观察部署是否等待审批
```

---

## 六十九、本章总结

> [!success] 复盘要点
> 复盘时重点看这一节。

### 【重点内容】
好了，到这里，第 67 章我们就讲完了。

这一章我们完成了企业级 AI Agent 平台的：

## CI/CD 与生产部署
大家要记住：

```bash
CI/CD 不是写一个 YAML 就完事。
它是一整套发布工程体系。
```

完整链路包括：

```bash
代码检查
自动测试
Agent 回归测试
Docker 镜像构建
镜像推送
服务器部署
数据库迁移
健康检查
失败回滚
发布通知
```

本章我们实现了：

```text
.github/workflows/ci-cd.yml
deploy/production/docker-compose.yml
deploy/scripts/deploy.sh
deploy/scripts/healthcheck.sh
deploy/scripts/rollback.sh
deploy/scripts/notify.sh
```

面试里你可以这样总结：

```bash
我设计 AI Agent 平台 CI/CD 时，会把流水线拆成 test、build-and-push、deploy-production 三个阶段。test 阶段跑 Python 编译检查、pytest、Agent 回归测试和安全测试；build 阶段用 Docker Buildx 构建镜像，并推送到 GHCR，生成 main-短SHA、tag 和 latest；deploy 阶段通过 GitHub Environment 做生产审批，通过 SSH 登录服务器执行 docker compose pull、docker compose up -d、数据库迁移和健康检查。如果健康检查失败，就读取 previous image tag 自动回滚，并发送发布通知。这样可以保证发布过程可重复、可追踪、可回滚。
```

==这就是企业级 AI Agent 的 CI/CD 与生产部署。==

---

---

> [!success] 一句话带走
> ==生产部署的成熟度，看的是「能不能一键回滚」和「密钥有没有离开仓库」。==

> [!quote] 关于本文档
> 由原始讲义 `第 67 章｜CI | CD 与生产部署.md` 转换为 Obsidian 风格笔记；原文完整保留，未做任何删改。
> 整理日期：2026-11-22
