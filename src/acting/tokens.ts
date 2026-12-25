import {lyrics} from '../time';
import vocab from '../data/token-map.json';

export type Chosen={
 text:string,id:string,start:number,end:number,first:number,options:[string,number][],keep:number
};

// The score supplies the top three as whole percentages. Include the first
// row that reaches p. Only the retained mass is used for display.
const topK=3,topPPercent=90;
export function nucleusSize(options:Chosen['options']){
 let total=0,keep=0;
 while(keep<Math.min(topK,options.length)&&total<topPPercent){
  total+=options[keep][1];
  keep++;
 }
 return keep;
}

export type Candidate =
 | {word:string,percent:number,reason:null}
 | {word:string,percent:null,reason:'超出 Top-p'|'超出 Top-k'};

// The beacons have fixed positions. Rank a copy, then put the results back
// in their original slots. Award leftover points in order of largest remainder.
export function distribution(options:Chosen['options']):Candidate[]{
 if(!options.length)return [];
 const ranked=options.map(([word,weight],slot)=>({word,weight,slot}))
  .sort((a,b)=>b.weight-a.weight);
 const keep=nucleusSize(ranked.map(({word,weight})=>[word,weight]));
 const active=ranked.slice(0,keep);
 const mass=active.reduce((sum,row)=>sum+row.weight,0);
 if(!(mass>0))throw Error('Empty candidate mass');
 const result:Candidate[]=[];
 const parts=active.map(({word,slot,weight})=>({
  word,slot,percent:Math.floor(100*weight/mass),remainder:100*weight%mass
 }));
 const spare=100-parts.reduce((sum,row)=>sum+row.percent,0);
 parts.sort((a,b)=>b.remainder-a.remainder);
 parts.forEach(({word,slot,percent},j)=>{
  result[slot]={word,percent:percent+(j<spare?1:0),reason:null};
 });
 for(let i=keep;i<ranked.length;i++){
  const {word,slot}=ranked[i];
  result[slot]={word,percent:null,reason:i>=topK?'超出 Top-k':'超出 Top-p'};
 }
 return result;
}

// Each row is ordered by probability. The word that survives is always
// determined by the vocal, even when it isn't the likeliest continuation.
type Row=[string,number,string,number,string];
const score:Record<number,Row[]>={
 61:[
  ['最近',54,'如果',29,'其实'],
  ['的',76,'你',19,'一直'],
  ['你',69,'我',26,'我们']
 ],
 62:[
  ['一直',44,'好',38,'看来'],
  ['像',75,'忙',17,'久'],
  ['有',61,'在',23,'又'],
  ['一点',91,'点',7,'了'],
  ['忙',71,'急',16,'不']
 ],
 63:[
  ['也',52,'可能',34,'其实'],
  ['许',66,'有',21,'会'],
  ['是',67,'你',19,'只是'],
  ['你',48,'我',42,'我们']
 ],
 64:[
  ['想',45,'说',40,'等'],
  ['了',47,'得',36,'的'],
  ['太',71,'很',20,'不'],
  ['多',90,'快',7,'少'],
  ['了',85,'吧',10,'吗'],
  ['吧',58,'还是',31,'…']
 ],
 65:[
  ['没',79,'其实',13,'谢谢'],
  ['关系',72,'事',16,'问题'],
  ['没',53,'真的',28,'放心'],
  ['关系',94,'时间',4,'回']
 ],
 66:[
  ['不用',64,'不要',21,'如果'],
  ['再',42,'特',39,'等'],
  ['意',92,'地',6,'为'],
  ['回复',67,'回来',23,'解释'],
  ['我',44,'消息',37,'了']
 ],
 67:[
  ['你',61,'我',23,'如果'],
  ['有',62,'也',24,'还'],
  ['了',55,'时间',35,'更'],
  ['更',53,'新的',26,'一个'],
  ['好的',74,'重要',18,'需要'],
  ['答案',47,'选择',42,'方向']
 ],
 68:[
  ['我',68,'你',22,'也'],
  ['会',45,'也',37,'还'],
  ['替',53,'会',29,'想'],
  ['你',82,'我',12,'我们'],
  ['高',56,'开心',32,'想'],
  ['兴',97,'歌',2,'声']
 ],
 69:[
  ['如果',62,'其实',23,'也'],
  ['你',52,'哪',36,'我'],
  ['一天',77,'天',17,'次']
 ],
 70:[
  ['你',75,'我',18,'我们'],
  ['又',53,'想',28,'还'],
  ['想',65,'回来',25,'有'],
  ['我',46,'起',34,'说'],
  ['了',67,'我',26,'这'],
  ['我',73,'我们',16,'这里']
 ],
 71:[
  ['不用',64,'没',23,'你'],
  ['说',42,'解释',39,'回答']
 ],
 72:[
  ['也',53,'更',33,'就'],
  ['不用',73,'不',16,'别'],
  ['说',65,'再',20,'回复'],
  ['对',68,'谢谢',21,'我'],
  ['不起',96,'错',3,'不']
 ],
 73:[
  ['我',72,'你',17,'其实'],
  ['一直',46,'就在',38,'还'],
  ['这',74,'这里',18,'等']
 ],
 74:[
  ['哪里',57,'我',26,'一直'],
  ['也',67,'都',23,'有'],
  ['不',76,'没',18,'会'],
  ['去',72,'想',16,'回']
 ],
 75:[
  ['不',62,'我',21,'也'],
  ['说',43,'躲',37,'逃'],
  ['不',73,'也',17,'只'],
  ['藏',68,'逃',20,'避'],
  ['不',82,'也',11,'还'],
  ['逃',46,'绕',39,'回'],
  ['不',86,'就',9,'也'],
  ['逃',75,'藏',16,'回']
 ],
 76:[
  ['我',72,'你',21,'其实'],
  ['一直',62,'还',25,'就在'],
  ['在',78,'没',16,'都'],
  ['想',53,'等',41,'陪'],
  ['你',91,'一个',6,'你的']
 ],
 77:[
  ['如果',64,'其实',21,'我'],
  ['你',79,'我',13,'有'],
  ['还',45,'愿',37,'想'],
  ['意',94,'为',4,'听']
 ],
 78:[
  ['我',76,'我们',16,'就'],
  ['可以',44,'下一',42,'会'],
  ['步',81,'次',13,'句'],
  ['可以',57,'会',32,'想']
 ]
};

export const spoken:Record<number,Chosen[]>={};
for(const [key,pieces] of Object.entries(vocab.lines)){
 const line=+key,{words,e}=lyrics[line],seq:Chosen[]=[];
 let first=0;
 const ids:number[]=[];
 for(const {id,text} of pieces){
  if(/^[，…]+$/.test(text))continue;
  ids.push(id);
  if(!text)continue; // Two byte fragments share the same sung 躲.
  const next=first+Array.from(text).length;
  const [a,x,b,y,c]=score[line][seq.length];
  const options:[string,number][]=[[a,x],[b,y],[c,100-x-y]];
  const keep=nucleusSize(options);
  if(words.slice(first,next).map(w=>w[1]).join('')!==text||!options.slice(0,keep).some(([word])=>word===text))
   throw Error('Out of sync at '+line+' / '+text);
  seq.push({text,id:ids.join('+'),first,start:words[first][0],end:words[next]?.[0]??e,options,keep});
  first=next;
  ids.length=0;
 }
 if(ids.length||first!==words.length||score[line].length!==seq.length)throw Error('Incomplete score '+line);
 spoken[line]=seq;
}
