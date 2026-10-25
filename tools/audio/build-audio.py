"""Prepare licensed imported audio, preserving every original. No custom recording or synthesized input."""
from pathlib import Path
import hashlib,json,subprocess,shutil,argparse
import numpy as np
ROOT=Path(__file__).resolve().parents[2]
parser=argparse.ArgumentParser();parser.add_argument('--ffmpeg');args=parser.parse_args()
ffmpeg=args.ffmpeg or shutil.which('ffmpeg')
if not ffmpeg:
 import imageio_ffmpeg
 ffmpeg=imageio_ffmpeg.get_ffmpeg_exe()
source=ROOT/'assets/third-party/audio';out=ROOT/'assets/art/audio';out.mkdir(exist_ok=True)
clips=[
 ('music-day','day-overworld/overworld.mp3',2,None,0,None),
 ('music-night','night-forest/Forest_Ambience.mp3',2,None,0,None),
 ('river','river/VistulaShort_0.mp3',1,17,60,None),
 ('birds','birds/birds-isaiah658_0.ogg',1,17,0,None),
 ('crickets','crickets/crickets_1.mp3',1,17,0,None),
 ('tavern','crowd/crowd_shouting_0.ogg',1,17,0,'lowpass=f=1200'),
 ('ui-click','kenney-interface/originals/click_001.ogg',1,None,0,None),
 ('panel-open','kenney-interface/originals/open_001.ogg',1,None,0,None),
 ('panel-close','kenney-interface/originals/close_001.ogg',1,None,0,None),
 ('new-clue','kenney-interface/originals/confirmation_001.ogg',1,None,0,None),
 ('pickup','kenney-interface/originals/drop_001.ogg',1,None,0,None),
 ('speech-blip','kenney-interface/originals/select_001.ogg',1,0.055,0,None),
]
rows=[]
for key,name,channels,seconds,offset,audio_filter in clips:
 original=source/name
 command=[ffmpeg,'-v','error','-ss',str(offset),'-i',str(original)]
 if seconds is not None:command+=['-t',str(seconds)]
 if audio_filter:command+=['-af',audio_filter]
 command+=['-ar','44100','-ac',str(channels),'-f','f32le','pipe:1']
 raw=subprocess.check_output(command)
 pcm=np.frombuffer(raw,dtype='<f4').reshape(-1,channels).copy()
 assert len(pcm)>0 and np.isfinite(pcm).all(),key
 operations=['Resampled to44.1kHz',f'{channels}channel(s)', 'peak-normalized to0.45']
 if key in ['river','birds','crickets','tavern']:
  overlap=min(44100,len(pcm)//4)
  weight=np.linspace(0,1,overlap,dtype=np.float32)[:,None]
  seam=pcm[-overlap:]*(1-weight)+pcm[:overlap]*weight
  pcm=np.concatenate([pcm[overlap:-overlap],seam])
  operations+=['Cyclic end/start blend (at most1second)']
 if key=='speech-blip':
  ramp=min(220,len(pcm)//4);pcm[:ramp]*=np.linspace(0,1,ramp)[:,None];pcm[-ramp:]*=np.linspace(1,0,ramp)[:,None]
  operations+=['At most55ms excerpt with up to5ms edge fades']
 peak=float(np.max(np.abs(pcm)));assert peak>1e-5,key
 pcm*=0.45/peak
 target=out/f'{key}.ogg'
 subprocess.run([ffmpeg,'-v','error','-y','-f','f32le','-ar','44100','-ac',str(channels),'-i','pipe:0','-c:a','libvorbis','-q:a','5',str(target)],input=pcm.astype('<f4').tobytes(),check=True)
 if offset:operations+=[f'Excerpt from{offset}s']
 if seconds:operations+=[f'At most{seconds}s input']
 if audio_filter:operations+=[audio_filter]
 row={'id':key,'source':name,'sourceSha256':hashlib.sha256(original.read_bytes()).hexdigest(),'file':target.name,'sha256':hashlib.sha256(target.read_bytes()).hexdigest(),'durationSeconds':round(len(pcm)/44100,4),'sampleRate':44100,'channels':channels,'rmsBeforeEncoding':round(float(np.sqrt(np.mean(pcm**2))),5),'peakBeforeEncoding':round(float(np.max(np.abs(pcm))),5),'operations':operations,'license':'CC0-1.0'}
 rows.append(row);print(key,row['durationSeconds'],row['rmsBeforeEncoding'],flush=True)
(out/'manifest.json').write_text(json.dumps(rows,indent=2)+'\n')
