# 将軍のポートレートのシート(1254×1254のPNG 30枚)を、同じ大きさのまま WebP にする
# python3 tools/buildportraits.py <PNGを置いたフォルダ>
import sys,glob,os
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','game','assets','generals');os.makedirs(out,exist_ok=True)
def one(f):
    i=Image.open(f).convert('RGB');assert i.size==(1254,1254),f
    o=os.path.join(out,os.path.basename(f)[:-4]+'.webp');i.save(o,quality=86,method=6);return os.path.getsize(o)
L=sorted(glob.glob(os.path.join(sys.argv[1],'*.png')));assert len(L)==30,len(L)
with ThreadPoolExecutor(3) as p:print(len(L),'枚',sum(p.map(one,L)),'バイト')
