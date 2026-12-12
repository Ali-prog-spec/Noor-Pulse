import json, subprocess, sys
sc=json.load(open('scenes.json',encoding='utf-8'))
out={}
for s in sc:
    f=f"{s['id']}.mp3"
    subprocess.run([sys.executable,"-m","edge_tts","--voice","en-US-AvaMultilingualNeural","--rate=-4%","--text",s['text'],"--write-media",f],check=True,capture_output=True)
    d=float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",f]).decode().strip())
    out[s['id']]=d; print(s['id'],round(d,1))
json.dump(out,open('durations.json','w'))
print("total",round(sum(out.values()),1))
