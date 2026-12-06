# 多平台签到中心（本地版）

一个跑在自己电脑上的签到面板：把各 AI 平台的每日签到/登录奖励集中到一个网页里，支持一键全部签到、定时执行、过期预警。

纯 Python 标准库实现（`web_server.py` 单文件服务），无数据库、无 Docker；Node.js 只用于「弹窗采集登录态」和豆包本地签名服务，都是可选的。

## 它怎么工作

```
凭据（token/cookie，只存在本机）
        │
        ├─ web_server.py  ← 网页 UI + 各平台适配器 + 定时线程
        │        │
        │        └─ 调用各平台签到接口 → 结果渲染成卡片
        │
        └─ 可选：Node 采集脚本（Playwright + 本机 Edge）负责「点一下就把登录态导出来」
```

- 凭据只落在本目录的文本文件里，`web_server.py` 直接读，不发往任何第三方。
- 网页默认监听 `8765`，手机连同一 WiFi 打开 `http://<电脑IP>:8765` 即可看状态。

## 支持平台

| 平台 | 奖励 | 凭据文件 | 获取方式 |
|---|---|---|---|
| WorkBuddy | 100 积分/天 | `token.info` | 开一次客户端后运行 `wb_token_sync.py` 生成本地明文 |
| 百度千帆 | 签到积分 | `qf_token.txt` | 控制台复制 token |
| MiniMax Code | 400 智点 | `mm_web_token.json` | 网页登录后复制 token |
| Qoder | 100 Credits | `qoder_token.txt` | 网页一键登录采集 |
| Link AI | 随机积分 | `linkai_token.txt` | 控制台 token |
| WPS 灵犀 | 100 智点 | `lx_cookie.txt` | 弹窗采集 |
| Trae Work | 150+50 积分 | `trae_cookie.txt` | 弹窗采集（约 14 天需重登） |
| Coze 扣子 | 60 积分/天 | `coze_cookie.txt` | 浏览器复制 Cookie |
| 华为码道 | 活动积分 | `hw_cookie.txt` | 网页一键登录采集 |
| 豆包 | 签到+任务 | `doubao_cookie.json` | 弹窗采集（签到需官方客户端） |

只配自己在用的平台即可，其余在设置页关掉。

## 快速开始（Windows）

1. 装 Python 3.8+（安装时勾选 Add Python to PATH）。
2. 双击 `install.bat`：检测 Python → 启动服务 → 打开 `http://localhost:8765`。
3. 进右上角设置页，按「凭据向导」逐个平台配置：
   - 有「弹窗采集」的平台点一下，弹出的 Edge 窗口里登录，登录完成窗口会自动关闭并写盘；
   - 没有按钮的平台按提示手动粘贴 token / Cookie。
4. 回首页点某张卡的「签到」试一次，变绿即通。

macOS / Linux：

```bash
python3 web_server.py
```

端口用 `WB_PORT` 覆盖；访问口令用 `WB_ACCESS_KEY` 设置（见 `.env.example`）。

## 可选：Node 采集

```bash
npm i playwright-core
```

采集脚本复用本机 Edge，不需要额外下载浏览器。没装 Node 也能用，只是只能手动粘贴凭据。

## 安全模型

- 所有凭据都是本机文件，`.gitignore` 已覆盖常见命名；**不要把 `*.txt` / `*.json` 凭据提交进仓库**。
- 服务默认不设访问口令。要让手机/局域网访问，请设置 `WB_ACCESS_KEY`，否则同一网段任何人都能打开面板。
- 面板的「更新凭据」接口只受口令保护，别把带口令的地址发到群里。
- 更细的说明见 `SECURITY.md`。

## 已知限制

- **Trae**：网页登录态里的 `X-Cloudide-Session` 固定 14 天寿命，没有免登录续期接口，到期需在弹窗里重登一次。
- **豆包**：服务端脚本化签到会被风控（710010702），只有官方客户端里点「立即签到」有效；本项目的签名服务就是驱动客户端完成这一步。
- **华为码道**：会话失效后需要重新登录一次（会弹浏览器）。
- **WorkBuddy 多账号**：同一出口 IP 登录多个账号容易触发平台风控，属平台策略，与脚本无关。

## 免责声明

本项目仅用于个人学习与自用，通过自动化方式访问各平台接口可能违反其用户协议，存在账号被限制或封禁的风险。使用即表示你自行承担全部后果，作者不对任何账号损失负责。请勿用于批量养号、代签等场景。

## License

MIT，见 `LICENSE`。
