import json, os, hashlib, subprocess
from PIL import Image
OUT='site/assets/img'; os.makedirs(OUT, exist_ok=True); os.makedirs('site/assets/video', exist_ok=True)
media=json.load(open('src/media.json')); manifest={}
def conv(src, kind):
    key=hashlib.md5((src+kind).encode()).hexdigest()[:8]
    name=os.path.splitext(os.path.basename(src))[0].replace('/','-')+'-'+key
    im=Image.open(src).convert('RGB'); res={}
    widths=[1280,720] if kind=='d' else [560]
    for w in widths:
        r=im.copy(); 
        if r.width>w: r=r.resize((w, round(im.height*w/im.width)), Image.LANCZOS)
        fn=f'{name}-{w}.webp'; r.save(f'{OUT}/{fn}','WEBP',quality=80,method=6); res[w]=(fn, r.width, r.height)
    return res
for slug,m in media.items():
    e={'card':conv(m['card'],'d'),'phone':conv(m['phone'],'m'),'hero':conv(m['hero'],'d'),'gallery':[]}
    for src,cap,k in m['gallery']: e['gallery'].append({'img':conv(src,k),'cap':cap,'kind':k})
    if 'embed' in m: e['embed']=m['embed']
    manifest[slug]=e
for v in ['sntry','heirloom','lastword']:
    o=f'site/assets/video/{v}.mp4'
    if not os.path.exists(o):
        subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f'/workspace/project-videos/{v}.mp4','-an','-vf','scale=960:-2','-c:v','libx264','-crf','30','-preset','slow','-pix_fmt','yuv420p','-movflags','+faststart',o],check=True)
        subprocess.run(['ffmpeg','-y','-loglevel','error','-ss','6','-i',o,'-frames:v','1','-q:v','4',f'site/assets/video/{v}.jpg'],check=True)
json.dump(manifest,open('src/manifest.json','w'),indent=1)
print('images',len(os.listdir(OUT)),'videos',os.listdir('site/assets/video'))
