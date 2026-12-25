# 发布校验与部署防护 | Security boundary

**0.4.1 属于本地静态演示，不是生产服务。** 不接收真实材料、签名、投诉或资金。请勿把任何身份、诊疗、联署、财务资料或举报材料贴到公开代码仓库。

## 当前版本已实现

- `index.html` 是单文件离线页面。地图、界面、图片和语言包均内置，不加载 CDN、远程翻译、统计脚本或外部模型。只尝试在浏览器中保存界面语言。演示记录在内存，刷新清空；主动下载的模拟回执由用户在本机管理。
- 构建时核对语言字段和占位符。HTML 中的 CSP 分别固定脚本与样式的 SHA-384 摘要，关闭未授权脚本、样式、网络连接、表单发送、插件、外部框架、工作线程和基址重写。姓名、证件号、陈述及文件名不再写回页面记录。入库规则不依赖这些演示输入。
- 演示只允许模拟证件号。选中的文件不转发、不执行、不预览、不保存原件。文档格式示例为 PDF、JPEG、PNG，最多 10 MB；检测文件头并非恶意文件扫描，更不构成真伪判定。只有内置样例能模拟 AI 与当地复核。JSON 样例回执限 1 KB，核对示例标记、申请、签发方、版本和编号。替换材料会使上一版本回执失效。匹配样例不等于真实数字签名验证。
- 从独立可信来源取得版本和校验值。Windows 可用 `Get-FileHash -Algorithm SHA256 -LiteralPath .\index.html` 比对。由可信源码执行 `node tools/build.cjs --check` 重算页面及响应头，随后执行 `node --test tests/rules.test.cjs tests/site.test.cjs`。不要把在可疑包中运行其自带校验脚本当作独立验证。

## 上线前必须另行完成

1. **发布信任链。** 维护者强制多因素认证；代码和部署凭据分离；受保护分支、双人复核、最小写权限、不可变发布版本、独立签名与外部校验值留存。独立监测线上网页、响应头和域名配置漂移；异常时停止发布、回滚到可信版本、复核日志。CSP 不能防止攻击者同时替换 HTML 和策略。
2. **托管与边缘。** `_headers` 为支持该格式的静态托管配置模板；其他服务器需转换为等效响应头。只将 `index.html` 和对应头部配置交付静态托管。要求可信 HTTPS，在确认 HTTPS 持续可用后启用 HSTS。拒绝跨站嵌入，关闭不必要的设备能力，禁用边缘自动改写脚本和样式；验证实际响应头及错误页。配置防护网关、速率与成本限制、异常访问报警、流量清洗和可演练的故障恢复。打开本地文件不能使这些服务端控制生效。
3. **身份与数据。** 正式服务需有独立责任主体和分区数据保护方案，身份、病历、请愿、资助准入、违规案件和支付分开授权。服务端逐人逐单鉴权和计限，留存最小必要数据，加密存储、密钥独立管理、脱敏日志、备份恢复、保留与删除流程。不得把明文敏感资料写进 URL、公开链、客户端持久存储或分析系统。
4. **材料和回执。** 经合法授权后，以隔离存储、文件安全检查、私密审阅、有效期及撤销机制处理原件；模型只能提示风险。当地机构独立核验，通过受信机构接口或可验证签名校验签发主体、申请归属、时效、材料版本、撤销和唯一使用状态，服务端原子确认并留审计记录。前端无法独自证明身份、收到药品或履约。不得通过简单放宽本演示的 CSP 接入真实接口。
5. **支付与事件。** 锁定对公收款单位及订单版本，变更必须暂停并双人复核。服务端执行金额和身份限额、幂等支付及逐笔对账。设独立事故报告和应急联络人，确定适用的通知义务并完成恢复演练。演示未部署上述服务，也未通过生产级安全评估。

参考：[W3C CSP](https://www.w3.org/TR/CSP3/) · [浏览器嵌入限制须通过响应头下发](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/frame-ancestors)。

**English:** This is a standalone fictional demo. Its embedded content policy pins the supplied script and stylesheet, but does not authenticate a replaced HTML file. Verify a release digest via a separate trusted channel. `_headers` requires a compatible HTTPS host. Live identity, medical screening, payment, case authorization, incident response and infrastructure controls require independent implementation and approval before use.
