# 《稳稳地接住你》MV 音频

脚本只读用户提供的 MP3，在本地生成两个对照文件和一条 MV 音轨。需要 Python 3、NumPy、支持 libfdk_aac 的 FFmpeg 和 FFprobe。

在项目根目录运行。默认读取随项目保存的 `public/audio/source.mp3`，也可在命令末尾指定同一录音的路径。

```sh
python tools/audio-master/master.py
```

| .work/audio 目录中的文件 | 内容 |
| --- | --- |
| A-original.wav | 原 MP3 解码为 48 kHz 双声道 32 位浮点 PCM |
| B-master.wav | 相同规格的增益调整版，适合继续编辑 |
| B-master.m4a | MV 音轨，AAC-LC 320 kbps，48 kHz 双声道 |
| measurements.json | 响度、峰值、分段短时响度中位数、增益和同步复核结果 |

## 听感与实测

全曲只需小幅提高音量。开头一分钟的 3 秒短时响度中位数为 −15.9 LUFS，229 至 248 秒为 −12.8 LUFS。听感差异主要来自段落。以 [Spotify 的 Normal 档](https://support.spotify.com/us/artists/article/loudness-normalization/) 为例，播放参考为 −14 LUFS。使用其他播放器或设置时实际播放音量会不同。

| FFmpeg EBU R128 | 原 MP3 解码 | 调整版 WAV | 调整版 AAC 解码 |
| --- | ---: | ---: | ---: |
| 综合响度（LUFS） | −14.6 | −13.4 | −13.4 |
| 真峰值（dBTP） | −1.0 | −1.5 | −1.3 |
| 响度范围（LU） | 5.1 | 4.9 | 4.9 |
| 最响的 3 秒（LUFS） | −11.2 | −10.4 | −10.4 |
| 前一分钟 3 秒短时中位数（LUFS） | −15.9 | −14.2 | −14.3 |
| 206 至 216 秒 3 秒短时中位数（LUFS） | −20.3 | −19.15 | −19.2 |

开头增益为 1.75 dB，中段随演唱从 1.55 dB 缓慢收至 1.15 dB，钢琴和气声段保持 1.15 dB，尾段 0.8 dB。相邻控制点之间用余弦平滑过渡。原曲的配器、音色和段落之间的动态变化保留。

峰值检测使用四倍采样率，左右声道共用一条增益曲线。仅在高峰附近预先 9 毫秒平滑压低增益，随后用 58 毫秒释放，避免削波。这次实测超过 0.5 dB 的衰减只占总时长约 0.49%。声音信号保持原采样率，未做时间伸缩、均衡或人声重混。

脚本会解码 AAC，检查真峰值、时长和七处左声道波形互相关。三个文件的每声道有效长度均为 12,994,560 个采样点，即 270.720 秒。原曲与 AAC 在片头、主歌、钢琴段、尾段等七个时间点均对齐，偏移为 0 个采样。

## 合并视频

直接复制 M4A 里的 AAC 流可保留延迟补偿等容器信息，并避免二次有损编码。将示例中的 silent.mp4 与 mv.mp4 改成实际视频路径。

```sh
ffmpeg -i silent.mp4 -i .work/audio/B-master.m4a -map 0:v:0 -map 1:a:0 -c copy -movflags +faststart mv.mp4
```
