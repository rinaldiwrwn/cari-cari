import json,io,os,sys,urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image,ImageOps
U=json.load(open('thumb.json'));os.makedirs('th',exist_ok=True)
import hashlib
P=lambda u:'th/'+hashlib.md5(u.encode()).hexdigest()+'.jpg'
def g(u):
    p=P(u)
    if os.path.exists(p):return 1
    for _ in range(2):
        try:
            b=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=12).read()
            ImageOps.fit(Image.open(io.BytesIO(b)).convert('RGB'),(240,240)).save(p,quality=80);return 1
        except Exception as e:err=e
    return repr(err)[:80]
with ThreadPoolExecutor(12) as ex:r=list(ex.map(g,U))
from collections import Counter
print(Counter(r).most_common(4))
