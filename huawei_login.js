// huawei_login.js —— 华为云码道「一键登录」采集器（exe 桌面版 / 本机版通用）
//
// 用法：签到中心网页点 华为卡「🔑 更新凭据」→「🌐 打开浏览器登录 · 自动获取」，
//       后端用内嵌 Node 拉起本脚本。独立 Edge 窗口登录华为云 DevCloud 后，脚本
//       把会话 cookie 写成 hw_cookie.txt（web_server 读取它签到），自动退出。
//
// 不依赖任何 python：与 huawei/ 目录那套守护工具链完全独立，小白 exe 版专用。
// 门槛：必须拿到 devclouddevuibjJ_SESSION_ID（或 J_SESSION_ID），否则不写盘，
//       避免未登录的空 cookie 骗过前端 mtime 轮询。
const { chromium } = require('./runtime_env').loadPlaywright();
const fs = require('fs');
const path = require('path');

const PROFILE    = path.join(__dirname, 'hw_login_profile');
const COOKIE_TXT = path.join(__dirname, 'hw_cookie.txt');
const HOME       = 'https://devcloud.cn-north-4.huaweicloud.com/chat/home';
// 直接开华为统一登录页：码道主页游客态没有明显登录入口，用户会找不到地方输账号（2026-11-23 反馈）。
// service 带上码道主页，登录成功后华为自己会跳回来。
const TARGET     = 'https://auth.huaweicloud.com/authui/login.html?service=' + encodeURIComponent(HOME);
const MAX_MS     = 6 * 60 * 60 * 1000;  // 6 小时：用户要求窗口别动不动就关，宁可不自动关也不让人重登

function isHw(d) {
  const x = (d || '').replace(/^\./, '').toLowerCase();
  return x === 'huaweicloud.com' || x.endsWith('.huaweicloud.com') ||
         x === 'hwcloud.com' || x.endsWith('.hwcloud.com');
}

function saveCookie(all) {
  const rows = all.filter((c) => isHw(c.domain));
  const header = rows.map((c) => c.name + '=' + c.value).join('; ');
  if (fs.existsSync(COOKIE_TXT)) {
    const ts = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
    try { fs.copyFileSync(COOKIE_TXT, COOKIE_TXT + '.bak_' + ts); } catch (e) {}
  }
  fs.writeFileSync(COOKIE_TXT, header + '\n');
  return rows.length;
}

// 用 Node 侧直接请求验登录态（不要用页面内 fetch）：
//   ① 签到接口在 /chat/PromptCenterService 前缀下，页面内写相对路径必然 404；
//   ② 还需要 cftk 请求头，HttpOnly cookie 页面 JS 读不到。
// 只有接口返回 JSON 才算真登录，避免游客态/半登录被当成成功。
const API = 'https://devcloud.cn-north-4.huaweicloud.com/chat/PromptCenterService/v1/ops/delivery';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 Edg/153.0.0.0';

async function checkCookie(all) {
  const dev = (all || []).filter((c) => 'devcloud.cn-north-4.huaweicloud.com' === (c.domain || '').replace(/^\./, ''));
  if (!dev.some((c) => c.name === 'devclouddevuibjJ_SESSION_ID')) return false;
  const m = {};
  dev.forEach((c) => { m[c.name] = c.value; });
  const header = dev.map((c) => c.name + '=' + c.value).join('; ');
  try {
    const r = await fetch(API + '?channel=WEB&_=' + Date.now(), {
      headers: {
        Cookie: header,
        cftk: m['devclouddevuibjtcftk'] || '',
        'user-agent': UA,
        'agent-type': 'PromptCenter',
        'x-language': 'zh-cn',
        language: 'zh-cn',
        'x-requested-with': 'XMLHttpRequest',
        accept: 'application/json, text/plain, */*',
        referer: 'https://devcloud.cn-north-4.huaweicloud.com/chat/home',
      },
      redirect: 'manual',
    });
    const t = (await r.text()).trim();
    return r.status === 200 && t.startsWith('{') && t.indexOf('campaign') !== -1;
  } catch (e) {
    return false;
  }
}

(async () => {
  const ctx = await chromium.launchPersistentContext(PROFILE, {
    channel: 'msedge',
    headless: false,
    viewport: { width: 1280, height: 900 },
    args: ['--no-first-run', '--no-default-browser-check', '--disable-blink-features=AutomationControlled'],
  });
  // 默认清一次旧 cookie：profile 里残留的匿名/半登录会话会让华为登录页直接跳回码道游客页，
  // 用户就找不到输入账号的地方（2026-11-23 用户反馈「这哪有登录」就是这么来的）。
  // 需要保留登录态时设 HW_KEEP_COOKIES=1。
  if (process.env.HW_KEEP_COOKIES !== '1') {
    try { await ctx.clearCookies(); } catch (e) {}
  }
  const page = ctx.pages()[0] || await ctx.newPage();
  console.log('READY: 已弹出 Edge 窗口，请在里面登录华为云 DevCloud（账号/扫码均可）。');
  console.log('       登录成功后本窗口会自动关闭，凭据自动写回，无需手动复制。');
  try {
    await page.goto(TARGET, { waitUntil: 'domcontentloaded', timeout: 60000 });
    console.log('[nav] 当前页面: ' + (page.url() || ''));
  } catch (e) {
    console.log('[nav] ' + e.message);
  }
  const deadline = Date.now() + MAX_MS;
  let done = false;
  let lastWaitLog = 0;
  let lastNav = 0;
  const startMs = Date.now();
  const tick = async () => {
    if (done) return;
    try {
      const all = await ctx.cookies();
      const authed = await checkCookie(all);
      if (authed) {
        done = true;
        clearInterval(timer);
        const n = saveCookie(all);
        console.log('OK: 已登录，写入 hw_cookie.txt（' + n + ' 个 cookie）。');
        // 顺路采集码道门户（codearts.huaweicloud.com）会话：积分余额/即将过期接口用。
        // 登录华为云后 CAS 单点登录通常自动放行；失败不影响签到，只是卡片暂无积分行。
        try {
          console.log('…正在顺路采集码道门户会话（用于「可用积分/即将过期」展示）…');
          await page.goto('https://codearts.huaweicloud.com/portal/settings/personal-usage?locale=zh-cn',
            { waitUntil: 'domcontentloaded', timeout: 60000 });
          await page.waitForTimeout(9000); // 等 SSO 跳转 + cookie 落定
          const url2 = page.url() || '';
          const onPortal = url2.indexOf('codearts.huaweicloud.com') !== -1
            && !/authui|login\.html/i.test(url2);
          if (onPortal) {
            // 只取对门户生效的 cookie（避免把 devcloud 专有的混进去重名）
            const ca = await ctx.cookies('https://codearts.huaweicloud.com/');
            const header = ca.map((c) => c.name + '=' + c.value).join('; ');
            if (ca.some((c) => c.name === 'SessionID')) {
              fs.writeFileSync(path.join(__dirname, 'hw_cookie_codearts.txt'), header + '\n');
              console.log('OK: 已写入 hw_cookie_codearts.txt（' + ca.length + ' 个 cookie）');
            } else {
              console.log('WARN: 门户会话缺 SessionID，跳过写盘（不影响签到）');
            }
          } else {
            console.log('WARN: 门户未自动登录（' + url2.slice(0, 60) + '），跳过（不影响签到）');
          }
        } catch (e) {
          console.log('[portal] ' + e.message);
        }
          console.log('OK: 全部完成（Cookie 已落盘，hw_cookie.txt 已更新）。');
        setTimeout(async () => { try { await ctx.close(); } catch (e) {} process.exit(0); }, 1500);
        return;
      }
      // 还没登录完成：每 30 秒打一次进度，绝不提前关窗
      if (Date.now() - lastWaitLog > 30000) {
        lastWaitLog = Date.now();
        let cur = '';
        try { cur = page.url() || ''; } catch (e) {}
        console.log('WAIT: 等待登录完成…（当前页面: ' + (cur ? cur.slice(0, 80) : '未知') + '）');
      }
    } catch (e) {
      console.log('[tick] ' + e.message);
    }
    if (Date.now() > deadline) {
      done = true;
      clearInterval(timer);
      console.log('TIMEOUT: 6 小时内未检测到华为登录态。请重新点一键登录并在 Edge 窗口完成登录。');
      try { await ctx.close(); } catch (e) {}
      setTimeout(() => process.exit(2), 1000);
    }
  };
  const timer = setInterval(tick, 5000);
  await tick();
})().catch((e) => { console.log('FATAL', e); process.exit(1); });
