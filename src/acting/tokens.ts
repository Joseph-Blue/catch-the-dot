import {lyrics} from '../time';
import vocab from '../data/token-map.json';
import {distribution,ruleFor,type Candidate} from './sampling';

export {distribution,ruleFor,type Candidate};

export type Chosen={
  line:number,text:string,id:string,start:number,end:number,first:number,
  options:[string,number][],keep:number,rule:ReturnType<typeof ruleFor>
};

// Each row starts with the sung word and its raw weight. The other two
// readings can outrank it. Keep a whole phrase on one bracket even when
// it spans more than one entry in the vocabulary.
type Row=[sung:string,weight:number,other:string,otherWeight:number,last:string];
const score:Record<number,Row[]>={
  61:[
    ['最近',54,'如果',29,'其实'],
    ['的',76,'你',19,'一直'],
    ['你',69,'我',26,'我们']
  ],
  62:[
    ['好像',38,'一直',44,'看来'],
    ['有',61,'在',23,'又'],
    ['一点',91,'点',7,'了'],
    ['忙',71,'累',16,'难过']
  ],
  63:[
    ['也许',52,'可能',34,'其实'],
    ['是',67,'你',19,'只是'],
    ['我',42,'你',48,'我们']
  ],
  64:[
    ['说得',40,'想得',45,'问得'],
    ['太多',71,'太快',20,'不够'],
    ['了吧',58,'了吗',31,'了']
  ],
  65:[
    ['没关系',16,'谢谢',56,'抱歉'],
    ['没关系',53,'真的',28,'放心']
  ],
  66:[
    ['不用',64,'不要',21,'如果'],
    ['特意',39,'再',42,'急着'],
    ['回复',67,'回来',23,'解释'],
    ['消息',37,'我',44,'了']
  ],
  67:[
    ['你',61,'我',23,'如果'],
    ['有了',62,'也有',24,'还有'],
    ['更好的',53,'新的',26,'别的'],
    ['选择',42,'答案',47,'方向']
  ],
  68:[
    ['我也',68,'我会',22,'其实'],
    ['替你',53,'会',29,'想'],
    ['高兴',72,'开心',22,'难过']
  ],
  69:[
    ['如果',62,'其实',23,'也许'],
    ['哪一天',36,'有一天',52,'以后']
  ],
  70:[
    ['你',75,'我',18,'我们'],
    ['又',53,'想',28,'还'],
    ['想起',65,'回来',25,'记起'],
    ['了',67,'我',26,'这'],
    ['我',73,'我们',16,'这里']
  ],
  71:[
    ['不用',64,'没事',23,'你'],
    ['解释',39,'说',42,'回答']
  ],
  72:[
    ['也',53,'更',33,'就'],
    ['不用',73,'不',16,'别'],
    ['说',65,'再',20,'回复'],
    ['对不起',68,'谢谢',21,'再见']
  ],
  73:[
    ['我',72,'你',17,'其实'],
    ['就在',38,'一直',46,'还'],
    ['这',74,'这里',18,'等']
  ],
  74:[
    ['哪里',57,'我',26,'一直'],
    ['也',67,'都',23,'有'],
    ['不去',76,'没去',18,'不会']
  ],
  75:[
    ['不躲',37,'不说',43,'不逃'],
    ['不藏',68,'不逃',20,'不避'],
    ['不绕',39,'不逃',46,'不回'],
    ['不逃',75,'不藏',16,'不回']
  ],
  76:[
    ['我',72,'你',21,'其实'],
    ['一直',50,'没事',32,'还'],
    ['在',78,'没',16,'都'],
    ['等',41,'想',53,'陪'],
    ['你',91,'一个',6,'你的']
  ],
  77:[
    ['如果',64,'其实',21,'我'],
    ['你',79,'我',13,'有'],
    ['愿意',37,'还',45,'想']
  ],
  78:[
    ['我',16,'再见',54,'抱歉'],
    ['下一步',42,'可以',44,'会'],
    ['可以',57,'会',32,'想']
  ]
};

export const spoken:Record<number,Chosen[]>={};
for(const [key,pieces] of Object.entries(vocab.lines)){
  const line=+key,{words,e}=lyrics[line];
  // Take IDs from the full line. Skip the comma and the silent ellipsis,
  // but retain byte fragments with empty text until the glyph completes.
  const voiced=pieces.filter(p=>!/^[，…]+$/.test(p.text));
  let first=0,index=0;
  spoken[line]=score[line].map(([text,x,b,y,c])=>{
    const next=first+Array.from(text).length,ids:number[]=[];
    let printed='';
    while(printed.length<text.length&&index<voiced.length){
      const part=voiced[index++];
      printed+=part.text;
      ids.push(part.id);
    }
    if(printed!==text||words.slice(first,next).map(w=>w[1]).join('')!==text)
      throw Error('Broken word boundary at '+line+' / '+text);
    const options:[string,number][]=[[text,x],[b,y],[c,100-x-y]];
    options.sort((a,b)=>b[1]-a[1]);
    const rule=ruleFor(line,first,options,text);
    const final=distribution(options,rule);
    const keep=final.filter(p=>p.percent!==null).length;
    if(!final.some(p=>p.word===text&&p.percent!==null))
      throw Error('Missing selected word at '+line+' / '+text);
    const choice={line,text,id:ids.join('+'),first,start:words[first][0],end:words[next]?.[0]??e,options,keep,rule};
    first=next;
    return choice;
  });
  if(index!==voiced.length||first!==words.length)throw Error('Incomplete score '+line);
}
