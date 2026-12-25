import json,os,hashlib,sys
from PIL import Image
D=sys.argv[1];U=json.load(open('thumb.json'));O=json.load(open('out.json'))
for s in range(0,len(U),48):
    im=Image.new('RGB',(1920,1440),(235,231,224))
    for j,u in enumerate(U[s:s+48]):
        p='th/'+hashlib.md5(u.encode()).hexdigest()+'.jpg'
        if os.path.exists(p):im.paste(Image.open(p),(j%8*240,j//8*240))
        else:O[s+j]['nf']=1
    im.save(f'{D}/foto/{s//48}.jpg',quality=74,optimize=True)
open(D+'/seiko.json','w').write('[\n'+',\n'.join(json.dumps(o,ensure_ascii=False,separators=(',',':')) for o in O)+'\n]\n')
print(len(O),'tanpa foto',sum('nf' in o for o in O))
