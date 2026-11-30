from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from concurrent.futures import ThreadPoolExecutor
import subprocess, json, hashlib

import argparse
p=argparse.ArgumentParser()
p.add_argument("--ids",type=int,nargs="*");p.add_argument("--fonts",required=True);p.add_argument("--music",required=True);p.add_argument("--output",required=True)
a=p.parse_args()
ROOT = Path(a.output).resolve()
ROOT.mkdir(parents=True,exist_ok=True)
BASE = ROOT.parent
FONT = Path(a.fonts) / 'NotoSansCJKjp-Regular.otf'
BOLD = FONT.with_name('NotoSansCJKjp-Bold.otf')
MUSIC = Path(a.music)
W = H = 1080
INK, BLUE, GRAY, BG = '#13264a', '#3157d8', '#536279', '#f4f7fc'
DURATIONS = [6,8,8,9,10,10,8,9,10]
# Explanatory diagrams, not recordings of browser or server operations.
# Each scene: kicker, title, body, card, two timed captions.
def font(size,bold=False):
 return ImageFont.truetype(str(BOLD if bold else FONT),size)

def text(d,x,y,value,size=38,color=INK,bold=False,spacing=18):
 for line in value.split('\n'):
  f=font(size,bold)
  assert d.textlength(line,font=f)<=W-x-64, (line,size)
  assert y+size+12<=H, (line,y)
  d.text((x,y),line,font=f,fill=color)
  y+=size+spacing

def build(lesson):
 number,slug,name,scenes=lesson['id'],lesson['slug'],lesson['title'],lesson['scenes']
 out=ROOT/slug
 frames=out/'frames'
 frames.mkdir(parents=True,exist_ok=True)
 entries=[]
 durations=lesson.get("durations",DURATIONS)
 assert len(scenes)==len(durations), "Every scene needs a duration"
 total=sum(durations)
 for i,((kicker,title,body,card,captions),duration) in enumerate(zip(scenes,durations)):
  im=Image.new('RGB',(W,H),BG);d=ImageDraw.Draw(im)
  d.rectangle((0,0,W,122),fill=INK)
  text(d,60,34,f'Manifelator  |  使い方 {number}',32,'white',True)
  text(d,64,164,kicker,34,BLUE,True)
  size=48
  while d.textlength(title,font=font(size,True))>952:size-=1
  assert size>=38
  text(d,64,236,title,size,INK,True)
  text(d,64,340,body,39,GRAY)
  d.rounded_rectangle((64,520,1016,790),radius=24,fill='white',outline='#bac6da',width=2)
  text(d,94,538,'要点 / 操作説明図',26,BLUE,True)
  size=36
  while max(d.textlength(line,font=font(size,True)) for line in card.split('\n'))>858 or len(card.split('\n'))*(size+14)>204:size-=1
  assert size>=26,(slug,card,size)
  text(d,94,580,card,size,INK,True,spacing=14)
  d.rectangle((64,980,1016,988),fill='#d8e0ef')
  d.rectangle((64,980,64+int(952*(i+1)/len(scenes)),988),fill=BLUE)
  text(d,64,1013,f"字幕ガイド / β{lesson['version']} / {lesson.get('date','2026-10-05')}",24,GRAY)
  text(d,929,1013,f'{i+1} / {len(scenes)}',24,GRAY)
  for j,caption in enumerate(captions):
   frame=im.copy();cd=ImageDraw.Draw(frame)
   cd.rounded_rectangle((40,818,1040,965),radius=20,fill=INK)
   size=37
   while max(cd.textlength(line,font=font(size,True)) for line in caption.split('\n'))>936:
    size-=1
   assert size>=32,(caption,size)
   for k,line in enumerate(caption.split('\n')):
    width=cd.textlength(line,font=font(size,True))
    cd.text(((W-width)/2,839+k*54),line,font=font(size,True),fill='white')
   p=frames/f'{i:02}_{j}.png';frame.save(p);entries.append((p,duration/2))
 concat=out/'frames.ffconcat'
 concat.write_text('ffconcat version 1.0\n'+''.join(f"file '{p}'\nduration {t}\n" for p,t in entries)+f"file '{entries[-1][0]}'\n")
 contact=Image.new('RGB',(1440,240*((len(entries)+5)//6)),'white')
 for i,(p,_) in enumerate(entries):
  contact.paste(Image.open(p).resize((240,240)),((i%6)*240,(i//6)*240))
 contact.save(out/'contact-sheet.jpg',quality=92)
 Image.open(entries[0][0]).save(ROOT/f'{slug}.jpg',quality=88)
 final=ROOT/f"Manifelator_{number}_{slug}_v{lesson['version'].replace('.','')}.mp4"
 subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-safe','0','-i',str(concat),'-stream_loop','-1','-i',str(MUSIC),'-map','0:v:0','-map','1:a:0','-t',str(total),'-vf','fps=24','-c:v','libx264','-threads','2','-preset','veryfast','-crf','24','-pix_fmt','yuv420p','-c:a','copy','-movflags','+faststart',str(final)],check=True)
 probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration:stream=codec_name,width,height','-of','json',str(final)]))
 assert abs(float(probe['format']['duration'])-total)<0.05
 assert len(probe['streams'])==2 and probe['streams'][0]['width']==1080
 original=subprocess.check_output(['ffmpeg','-v','error','-i',str(MUSIC),'-map','0:a:0','-c','copy','-f','adts','-'])
 actual=subprocess.check_output(['ffmpeg','-v','error','-i',str(final),'-map','0:a:0','-c','copy','-f','adts','-'])
 assert (hashlib.sha256(original).digest()==hashlib.sha256(actual).digest() if total==78 else actual.startswith(original)), 'Music must match previous lesson'
 subprocess.run(['ffmpeg','-v','error','-i',str(final),'-f','null','-'],check=True)
 print(json.dumps({'file':str(final),'title':name,'duration':total,'frames':len(entries),'same_music':True,'decode_ok':True},ensure_ascii=False),flush=True)
 return str(final)

if __name__=='__main__':
 with ThreadPoolExecutor(max_workers=3) as pool:
  lessons=json.loads((Path(__file__).parent/'tutorial-lessons.json').read_text())
  list(pool.map(build,[l for l in lessons if (l['id'] in a.ids if a.ids else l['version']=='0.22.0')]))
