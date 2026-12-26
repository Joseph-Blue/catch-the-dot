import {beatTime, cue, FPS} from './time';

// Keep edit points in song time. The player and Remotion both jump to the
// first displayed sample at or after each beat, lyric or flight cue.
const marks:[number,string][]=[
  [0,'当然可以'],[beatTime(36),'铜管与琴键'],[beatTime(56),'稳稳地接住你'],[beatTime(68),'打砖块'],
  [beatTime(80.4),'这次我懂了'],[beatTime(90.78),'交给我'],[beatTime(100),'你值得'],
  [beatTime(120),'倒悬双城'],[cue(18),'如果你，如果你'],[beatTime(161),'没问题'],[beatTime(176),'唱针峡谷'],
  [beatTime(204),'穿过铜管'],[beatTime(232),'一个答案'],[beatTime(264),'你只是清醒'],[beatTime(280),'我不回避'],
  [beatTime(296),'不躲不藏'],[beatTime(320),'发条弹射'],[beatTime(328),'先说结论'],[beatTime(360),'好问题'],[beatTime(380),'原则上'],
  [beatTime(400),'一定程度上'],[beatTime(440),'票据隧道'],[beatTime(459),'七连击'],[cue(58),'我下一步可以'],[beatTime(496),'最近的你'],
  [213.47,'航灯'],[cue(65),'没关系'],[cue(69),'如果哪一天'],[beatTime(584),'我一直在等你'],
  [247.89,'如果你愿意'],[beatTime(624),'八音盒'],[beatTime(652),'落针']
];
export const chapters:[number,string][]=marks.map(([s,title])=>[Math.ceil(s*FPS)/FPS,title]);
export const getChapter=(t:number)=>Math.max(0,chapters.findLastIndex(a=>t>=a[0]));
