import json,io,os,urllib.request,glob
from concurrent.futures import ThreadPoolExecutor
from PIL import Image,ImageOps
D='/home/user/cari-cari/simulasi/';G=json.load(open('galeri.json'));os.makedirs(D+'galeri',exist_ok=True)
for f in glob.glob(D+'galeri/*.jpg'):os.remove(f)
def g(u):
    for _ in range(2):
        try:
            b=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=12).read()
            return ImageOps.pad(ImageOps.exif_transpose(Image.open(io.BytesIO(b))).convert('RGB'),(600,600),color=(226,231,233))
        except Exception as e:err=e
    print('gagal',repr(err)[:90])
O=json.load(open(D+'seiko.json'));P={o['id']:o for o in O}
for o in O:o.pop('g',None)
with ThreadPoolExecutor(12) as ex:
    F={i:[ex.submit(g,u) for u in us] for i,us in G.items()}
    for k,(i,fs) in enumerate(F.items()):
        im=[x for x in (f.result() for f in fs) if x]
        if not im:continue
        s=Image.new('RGB',(2400,600*((len(im)+3)//4)),(226,231,233))
        for j,x in enumerate(im):s.paste(x,(j%4*600,j//4*600))
        s.save(f'{D}galeri/{k}.jpg',quality=70,optimize=True);P[i]['g']=[k,len(im)]
open(D+'seiko.json','w').write('[\n'+',\n'.join(json.dumps(o,ensure_ascii=False,separators=(',',':')) for o in O)+'\n]\n')
print('galeri',sum('g' in o for o in O))
