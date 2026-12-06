# 安全说明

## 凭据在哪里

所有平台凭据（token / cookie / 会话文件）都只保存在本机项目目录，由 `web_server.py` 直接读取，不经过任何中转服务器。仓库里只保留 `.env.example` 与 `config.example.json` 两个模板，真实文件均被 `.gitignore` 排除。

## 三条底线

1. **不要把凭据提交进 git**：`*.txt` / `*.json` 里可能就是账号登录态。提交前跑一次 `git status`，确认没有 `*_cookie*`、`*_token*`、`token.info*`、`*.bak`。
2. **不要把带口令的地址发出去**：网页口令走 URL 参数，泄露等于把面板交给别人；对外暴露前设置强口令，最好只在内网。
3. **不要复用同一台机器的浏览器 profile**：弹窗采集用的是独立 profile（`*_profile/`），已 gitignore；把它打包给别人等于送出登录态。

## 如果怀疑泄露

- 立即在各平台退出登录并重新登录，旧 cookie 随之失效；
- 换掉网页访问口令；
- 检查本机是否被加入开机自启/计划任务（`install.bat` 会写启动项，卸载时删除对应 VBS 即可）。

## 报告问题

请通过仓库 Issue 反馈，但**不要在 Issue 里粘贴任何 token、cookie、手机号或服务器地址**。
