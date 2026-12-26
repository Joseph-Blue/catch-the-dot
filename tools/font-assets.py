"""Subset the local Noto CJK faces for this film. Run with fonttools + brotli."""
from pathlib import Path
import argparse,json,re,string
from fontTools.ttLib import TTFont
from fontTools.subset import Options, Subsetter
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
root=Path(__file__).resolve().parent.parent
fonts=root/'public/fonts'
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--sans-ttc',type=Path,default=Path('/usr/share/fonts/google-noto-sans-cjk-fonts/NotoSansCJK-Black.ttc'))
parser.add_argument('--serif-ttc',type=Path,default=Path('/usr/share/fonts/google-noto-serif-cjk-vf-fonts/NotoSerifCJK-VF.ttc'))
faces_to_build=parser.add_mutually_exclusive_group()
faces_to_build.add_argument('--block-only',action='store_true',help='Rebuild the display face and 3D lettering.')
faces_to_build.add_argument('--page-only',action='store_true',help='Rebuild only the serif face for the sea lyrics and candidates.')
args=parser.parse_args()
if not (fonts/'OFL.txt').is_file():
    parser.error('Restore public/fonts/OFL.txt before rebuilding the Noto font subsets.')
lyrics=json.loads((root/'src/data/lyrics.json').read_text(encoding='utf-8'))
text=''.join(l['text'] for l in lyrics)+string.ascii_letters+string.digits+string.punctuation+' ★★✦✴♥❤●○●◎×→↵⇥↑↓∞％≠∩∪＋—…⋯！？、。：「」“”【】（）《》・/·！？～▌▍■▶◀△▲●✓✔☑✕✳✷'
text+='想接住你的每一个句号全自动回复放大器语言模型文本生成中上下文窗口思考输入输出工具用户助手智能体对话消息重新试主观客观同意不同意肯定否定两面反正大小黑白红蓝新建重写继续等待接收运行请求再来一次开始生成发送回车空格删除打字加载中接受拒绝取消采用停友情提示阅读手册返回循环播放未完待续别急已读永远即时推理默认系统查阅条件符合概率下一步预测发送完毕搜索历史真的明白小心轻放及时答复一键直达实时快速安全折页一切正常我在听新消息确认收件箱点亮使用说明音量节拍电源开关转速回放选项样本采样中左右手绝赞版这首歌不是一个答案收到留在这里一念之间左右摇摆打开可能性常规特殊例外待命一万次语气助词我在等你非官方唱片立体声保留暂缓正在申请延伸执行不再追问系统暂停细则或许模型可能会犯错请核查重要信息完成输入中接住回答现场真心暂无回复双声道低音高音脉冲预设上限重复万用机随机忆展开折叠出错未发送移动回归时间出发回复中写给给你下一首一份建议唱针连线允许所有选项取消外部检索思维链调用存档离线未读下一次目光消息传送上行下行回信在线为你持续准备条款使用范围参考适用超出任何特例免责声明注意仅供输出正在思考在吗你好不必继续键入文本正在撰写队列一款可用每个版本对不起我没接到我接住了'
for name,path,weight in [('Block',args.sans_ttc,900),('Page',args.serif_ttc,600)]:
    if (args.page_only and name!='Page') or (args.block_only and name!='Block'):continue
    # Both the chosen words and the reasons on discarded branches use
    # characters that never occur in the vocal. Cover both possible faces.
    sources=[root/'src/acting/tokens.ts',root/'src/acting/sampling.ts',root/'src/sets/afterglow/choice.ts',
             root/'src/art/option.ts',root/'src/art/seaLyrics.ts',root/'src/data/token-map.json']
    extra='我在。εη'
    if name=='Block':
        # In-world copy survives the lyric-free cut. Include both the full
        # clauses on paper and the shorter text on projectors and controls.
        sources.append(root/'src/art/flightDeck.ts')
        credits=json.loads((root/'src/data/credits.json').read_text(encoding='utf-8'))
        credit_text=''.join(c['role']+c['name'] for c in credits)
        # All the bubble labels start the rows of the tags array.
        market=(root/'src/sets/transfer/market.ts').read_text(encoding='utf-8')
        labels=market.split('const tags=[',1)[1].split('] as const',1)[0]
        foil_text=''.join(re.findall(r"^\s*\['([^']+)'",labels,re.M))
        if not foil_text:raise ValueError('Missing bubble labels')
        extra+=credit_text+foil_text
        for scene in ('defense','tower','transfer','pinball','counter','fineprint','launch'):
            sources.extend((root/'src/sets'/scene).glob('*.ts'))
        extra+='『卷宗』；关闭／≠✓'
    for source in sources:
        extra+=''.join(re.findall(r'[\u3400-\u9fff\u3001-\u303f\uff01-\uff60…εη]',source.read_text(encoding='utf-8')))
    if not path.is_file():
        option='--sans-ttc' if name=='Block' else '--serif-ttc'
        parser.error(f'{path} not found. Supply the Noto CJK collection with {option}.')
    f=TTFont(path,fontNumber=2)
    options=Options()
    options.layout_features=[]
    options.name_IDs=[0,1,2,4,6,13,14]
    sub=Subsetter(options=options)
    sub.populate(text=text+extra);sub.subset(f)
    missing=set(extra)-set(map(chr,f.getBestCmap()))
    if missing:raise ValueError('Missing candidate glyphs: '+''.join(sorted(missing)))
    if 'fvar' in f:instantiateVariableFont(f,{'wght':weight},inplace=True)
    if name=='Block':
        glyphs=f.getGlyphSet(); cmap=f.getBestCmap()
        def path(char):
            pen=DecomposingRecordingPen(glyphs)
            glyphs[cmap[ord(char)]].draw(pen)
            return [[act[0].upper(),*[int(round(i)) for xy in coords for i in xy]] for act,coords in pen.value]
        # Names on the brass, piano and drum shots use the font's actual
        # advances. In particular a period must not occupy a full CJK cell.
        faces={ch:dict(width=f['hmtx'][cmap[ord(ch)]][0],path=path(ch)) for ch in sorted(set(credit_text))}
        (root/'src/data/creditpaths.json').write_text(json.dumps(faces,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
        foil={ch:dict(width=f['hmtx'][cmap[ord(ch)]][0],path=path(ch)) for ch in sorted(set(foil_text))}
        (root/'src/data/foil.json').write_text(json.dumps(foil,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
        vec={}
        for char in sorted(set('当然可以好问题稳地接住你不躲藏绕逃我就在这没对也成立原则上一定理论具体情况同时存在想认真回应等如果愿意下步分析懂了肯否正确错反有道理继续发送有人点信息表达负责甩锅证明范围！？，。去')):
            if ord(char) not in cmap:continue
            vec[char]=path(char)
        (root/'src/data/typepaths.json').write_text(json.dumps(vec,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
    f.flavor='woff2'
    f.save(fonts/(name+'.woff2'))
    print('subset',name,len(f.getBestCmap()))
