# 英文單字練習網頁 english-vocab-practice

給國中小英文老師（特教、一般班都可以）的 AI Agent Skill：貼上一組單字，做出一個可以直接打開的互動練習網頁。

| 模式 | 學生做什麼 |
|---|---|
| 單字總覽 | 看圖、看字，點一下聽發音；可只練前半段或後半段 |
| 看中選英 | 看中文和圖，四選一，最後重做錯題 |
| 聽力 | 聽英文選圖卡，老師可以把英文藏起來 |
| 拼字 | 用字母方塊排單字，先提示部分字母 |
| 字卡翻牌 | 正面圖和英文，背面中文 |

另外可以下載 PDF 測驗卷。成品是一個 HTML 檔，雙擊就能開，電腦、平板、手機都能用，不用登入，也不會收集學生資料。

適用 Claude Code、Codex、Gemini CLI 等能讀 `SKILL.md` 並執行指令的 Agent。

## 安裝

1. 把整個資料夾放進 Agent 的 skills 資料夾（Claude Code：`~/.claude/skills/english-vocab-practice`）。
2. 電腦要有 Node.js 18 以上，安裝套件：
   ```bash
   cd english-vocab-practice/scripts
   npm install
   ```

目前只在 Windows 上測試過。

## 使用

對 Agent 說：

> 把這 12 個單字做成英文單字練習網頁，6 個一組

## 插圖怎麼來

Agent 會先問你要用哪一種：Antigravity CLI、Codex CLI、Google Flow CLI，或不生圖直接用 emoji（不用安裝、不花額度）。生圖時一次生 6 格拼圖再自動裁開，12 個字只要生 2 張。做法見 [references/images.md](references/images.md)。

## 自己跑腳本

```bash
node scripts/build_practice.mjs scripts/examples/words.json out
```

## 授權

僅供教學使用。老師可以免費用來備課、上課，也可以依教學需要調整。

其他情形（例如參加比賽、公開改作、商業使用），請先來信取得同意：spedmix2025@gmail.com

詳見 [LICENSE](LICENSE) 與[使用條款](https://spedmix.com/terms)。
