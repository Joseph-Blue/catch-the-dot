// Dated snapshots. Keep each printed label, unit and source together.
// These links also appear in the player's About page.
export const publications = {
 intelligence:'https://artificialanalysis.ai/leaderboards/models',
 funding:'https://openai.com/index/accelerating-the-next-phase-ai/',
 arena:'https://arena.ai/leaderboard/chat/text',
 arenaScores:'https://arena.ai/leaderboard/chat/text/models/gpt-6.3-astra-max-uaqj',
 tests:'https://openai.com/index/introducing-gpt-6-3-astra/',
 q1:'https://investor.nvidia.com/news/press-release-details/2026/NVIDIA-Announces-Financial-Results-for-First-Quarter-Fiscal-2027/default.aspx',
 q2:'https://investor.nvidia.com/news/press-release-details/2026/NVIDIA-Announces-Financial-Results-for-Second-Quarter-Fiscal-2027/default.aspx',
 q3:'https://investor.nvidia.com/news/press-release-details/2026/NVIDIA-Announces-Financial-Results-for-Third-Quarter-Fiscal-2027/default.aspx',
};
export const hardware = {
 dates:['06','07','08','09','10','11','12'],
 lines:[
  {name:'内存',spec:'32 GB 套装',prices:[2504.55,3035.04,3369.05,3649.05,4090,3599,3599]},
  {name:'显卡',spec:'8 GB 显存',prices:[2549,2699,2699,2699,2749,2749,2749]},
  {name:'机械硬盘',spec:'8 TB',prices:[2215,2599,2599,2599,2499,2499,2369]},
  {name:'固态硬盘',spec:'1 TB',prices:[879,949,978,989,999,999,849]},
 ],
};
type Sheet = {
 title:string, subtitle:string, source:string, note:string, unit:string,
 rows:[string,number][],barScale?:number,
};
export const paperFacts:Sheet[]=[
 {
  title:'融资计划书',subtitle:'OpenAI · 本轮融资',source:'OpenAI 公告 · 2026.03.31',
  note:'投后估值 8520 亿美元',unit:'亿美元',
  rows:[['承诺出资总额',1220]],
 },
 {
  title:'模型排行榜',subtitle:'Arena 文本总榜 · 前四名',source:'Arena · 2026.12.24',
  note:'匿名对战偏好评分',unit:'分',barScale:1600,
  rows:[['GPT-6.3 Astra (Max)',1552],['Gemini 4 Carbon (High)',1529],['Gemini 4 Argon (High)',1523],['Gemini 4 Neon (xHigh)',1518]],
 },
 {
  title:'基准测试成绩单',subtitle:'GPT-6.3 Astra · 发布评测',source:'OpenAI · 2026.12.11',
  note:'四项基准 · 分项得分',unit:'%',
  rows:[['Vals Index v2.3',71.7],['Terminal-Bench 4.1',67.3],['FrontierCode-AA 2.0',48.4],['Vals 代码迁移 v1.1',89.6]],
 },
 {
  title:'增长曲线',subtitle:'英伟达 · 各财季总营收',source:'英伟达 · 2026.11.17',
  note:'公司整体营收 · 财季',unit:'亿美元',
  // In millions of US dollars. One 亿 = 100 million.
  rows:[['26财年Q4',68127/100],['27财年Q1',81615/100],['27财年Q2',96221/100],['27财年Q3',115844/100]],
 },
 {
  title:'硬件价格走势',subtitle:'单品样本 · 月最低券后价',source:'国内零售 · 2026.12.26',
  note:'2026 年 6 月至 12 月 26 日',unit:'元',rows:[],
 },
 {
  title:'智能指数榜',subtitle:'Artificial Analysis · 四款选摘',source:'智能指数 · 2026.12.26 采录',
  note:'按各模型所列推理档位',unit:'分',barScale:100,
  rows:[['Claude Opus 5.6 Max',65],['Claude Fable 5.2 Max',62],['GPT-6.3 Astra Max',61],['Gemini 4 Neon Xhigh',59]],
 },
];
