# Global Medicine Mutual Aid | 全球药品互助平台

**0.4.1 · Noncommercial review prototype · Fictional data only**

No one should lose their chance to live because a lifesaving medicine is beyond their means.

**This project does not collect money or real patient data.** It has no authorized donation address, payment agent or token. Free, noncommercial evaluation and contributions are welcome under the [review terms](LICENSE). No commercial deployment, patient fees, donation cuts, data sales or fundraising are authorized. This is source-available, not an unrestricted open-source release.

[Public-benefit commitments](PUBLIC-BENEFIT.md) · [English overview](#english) · [Pilot invitation](PARTNERSHIP.md)

**谁都不该因为买不起救命药，失去活下去的机会。** 本项目仅供非商业评审和协作，不授权收费运营、换牌牟利、捐款抽成、患者数据变现或借项目名义募款。请阅读[使用条款](LICENSE)与[公益承诺](PUBLIC-BENEFIT.md)。

让世界看见每一个尚未得到满足的药品需求。先了解哪些人拿不到所需药品、还差多少、为什么，再请有资质的合作伙伴核实供给和交付。用确认收到药品的人数衡量成果，而不是用募款额代替。

**本项目未开放真实登记、请愿、捐款、采购或供药。没有已签约的承接方。** 请勿提交身份、健康、金融或举报资料。地图、人数、模拟账户、审查结果与订单均为演示，不是医疗数据或用药建议。

## 打开演示

直接用现代浏览器打开 [index.html](index.html)，资源已内嵌。不需要联网、安装依赖或使用密钥。首次默认英语，页首地球图标切换语言。提供英语、简体中文、繁体中文、西班牙语、法语、葡萄牙语、德语、阿拉伯语、印地语、孟加拉语、俄语、日语、韩语、印度尼西亚语及斯瓦希里语，共 15 个界面选项。只记住语言偏好。译文用于原型评审，正式使用前须经本地母语和医疗专业人员审校。

| 体验 | 路径 |
| --- | --- |
| 需求与供给 | 全球概览 → 选择月份或药品 → 点击有颜色的地区，或搜索地名 |
| 需求登记 | 登记需求 → 新增需求 → 填入示例 → 提交材料 → 使用示例处方 → 模拟 AI 初核 → 模拟授权和当地机构复核 → 上传并核验示例回执。只有最后一步核对通过后才确认模拟资格 |
| 查看进度 | 我的记录 → 查看进度。可在当前页面会话内继续或撤回申请。刷新清空演示业务信息 |
| 公民请愿 | 选择国家 → 模拟支持或撤回。只变动支持账号数，不增加核验公民数 |
| 多药认捐 | 药品需求 → 模拟认捐 → 勾选多种药品 → 提交 → 模拟核价 → 合并确认一次 |
| 大额捐助人资质 | 透明治理 → 大额捐助人资质 → 模拟大额预审。只返回不准入、暂缓或待独立审核 |
| 平台违规调查 | 透明治理 → 平台违规与申诉。说明调查、申诉和移送程序，不接受真实举报 |
| 患者反馈 | 登记需求 → 患者反馈，或从「我的记录」跳转。模拟本人订单的未收到、部分领取和记录不符；不会创建重复需求 |

每个个人每天每种药上限 1 美元，普通机构每天每种药上限 1,000 美元，均可多选、一天合一单。承诺不等于扣款。正式方案要求逐项核价后统一确认，余款不扣。演示中 80% 的分摊比例仅为算例，与单一供应商的价格门槛不是一回事。

## 交接资料

- [七阶段建设与运营方案](PLAN.zh-CN.md)：网站倡议原文、需求统计、身份边界、采购、授权交付与权责。
- [大额捐助人资质审查办法](SPONSORS.zh-CN.md)：只决定是否接受资助，不是对行为的定性。
- [平台欺诈、违规处置与申诉办法](INTEGRITY.zh-CN.md)：面向任何参与者的具体行为，独立调查、处置与复核。
- [English pilot and partnership brief](PARTNERSHIP.md)：面向潜在承接方的简短说明，无现有机构背书。
- [贡献与资料保护](CONTRIBUTING.md) · [第三方素材说明](NOTICES.md)。
- [发布校验与部署防护](SECURITY.md) · [站点建议响应头](_headers)。

## 技术范围

`data.js` 用固定参数生成 86 个国家或地区、8 种药品的模拟数据。中国香港、中国澳门和中国台湾归入中国，同一统计单位。`app.js`、`intake.js`、`rules.js` 分别负责界面、材料演示与状态规则，语言目录在 `locales/`。`index.html` 由源码构建，不要直接手改。安装 Node.js 后执行：

```sh
node tools/build.cjs --check
node --test tests/rules.test.cjs tests/site.test.cjs
```

经审批改动源码后，用 `node tools/build.cjs` 重建网页及 `_headers`，再复验。部署时仅发布生成的 HTML 及相应响应头设置，不要公开整个工作目录。

这是单页面内存演示，没有实名、真实模型、签名机构、支付或医院接口。文件留在设备上；只做大小、格式或示例回执一致性检查，不证明真伪。提交第一步后姓名、编号和陈述不会进入业务记录。样例凭证不具备法律效力，不能将客户端状态当作授权、支付或审计证据。不得提交真实资料、启动真实募款或用于临床决策。

## English

Open `index.html` locally. English is the default; the globe menu offers 15 offline locale choices. Use **Report need → New need → Use example** for the three-step demo. AI screening and the local partner are simulated only. A matching sample receipt completes a demo case, never a real eligibility decision. **Report need → Patient feedback** links a delivery issue to the existing demo order. Only fictional data may be used. No real enrollment, signatures, donations, procurement, payments or deliveries take place. No organization has endorsed the project.

The proposed platform collects voluntary evidence of unmet medicine needs without ranking countries. A daily basket covers multiple medicines, capped at **US$1 per medicine per individual** or **US$1,000 per medicine per ordinary organization**. A pledge is not a payment. Final pricing must be verified before one combined confirmation. Major sponsorship requires separate due diligence. The platform would not hold the donations, and patients would receive medicines rather than cash.

We welcome proposals for a limited, independently supervised pilot. Read the [partnership brief](PARTNERSHIP.md) first. Never place personal information, health records, payment instructions or allegations in a public repository.
