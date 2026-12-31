# Skill 來源與更新

這裡的 skill 是從官方 repo 原封不動複製的，另外附上授權檔。Skill 等於給 AI 的指令，更新時要先看過 diff 再合併。

| Skill | 來源 | 版本 | 授權 |
| --- | --- | --- | --- |
| `playwright-cli` | npm 套件 [playwright](https://github.com/microsoft/playwright) 內附 | 1.66.1，與 `package.json` 相同 | Apache-2.0 |
| `ponytail`、`ponytail-review`、`ponytail-audit`、`ponytail-debt` | [DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail) 的 `skills/` | v5.4.0（`c01848810e995f356b91dfcf5d1d24fa8c5dda67`） | MIT |

- `playwright-cli` 會預先允許執行 `npx playwright` 開頭的指令，不會逐次詢問。
- 沒有放入 `ponytail-task-to-pr`：它會自動 push 與開 PR，和「每個里程碑看過再繼續」衝突。

## 更新 playwright-cli

```bash
npm install --save-dev --save-exact playwright@新版本
npx playwright cli install --skills=claude
git diff .claude/skills/playwright-cli
```

## 更新 ponytail

1. 到官方 repo 的 Releases 選擇版本，把上表四個 skill 的 `SKILL.md` 覆蓋過來。
2. 用 `git diff .claude/skills` 看過變更，再更新上表的版本。
