import json, subprocess, os
D=os.path.dirname(os.path.abspath(__file__))
m=json.load(open(D+'/marks.json')); marks=m['marks']; wall=m['wall']
vd=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',D+'/raw_fixed.mp4']).decode().strip())
ratio=vd/wall; print('video',vd,'wall',wall,'ratio',ratio)
ids=sorted(marks)
cmd=['ffmpeg','-y','-i',D+'/raw_fixed.mp4']
for i in ids: cmd+=['-i',f'{D}/{i}.mp3']
fl=[]
for n,i in enumerate(ids,1):
    ms=int(max(0,marks[i]*ratio+0.25)*1000)
    fl.append(f'[{n}:a]adelay={ms}|{ms},apad[a{n}]')
fl.append(''.join(f'[a{n}]' for n in range(1,len(ids)+1))+f'amix=inputs={len(ids)}:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11[aout]')
cmd+=['-filter_complex',';'.join(fl),'-map','0:v','-map','[aout]','-c:v','libx264','-preset','medium','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-t',str(vd),'-movflags','+faststart',D+'/NoorPulse_Demo.mp4']
subprocess.run(cmd,check=True)
