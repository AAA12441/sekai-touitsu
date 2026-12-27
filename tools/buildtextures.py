# 紙と金属の地肌を作る。python3 tools/buildtextures.py  外部の素材は使わない
import random,os
from PIL import Image,ImageFilter
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../game/assets/textures');N=128;random.seed(7)
def noise(blur):
    im=Image.new('L',(N*3,N*3));t=[random.randrange(256) for _ in range(N*N)];b=Image.new('L',(N,N));b.putdata(t)
    for i in range(3):
        for j in range(3):im.paste(b,(i*N,j*N))
    if blur:im=im.filter(ImageFilter.GaussianBlur(blur))
    return im.crop((N,N,2*N,2*N))
def norm(im):
    d=list(im.getdata());a,b=min(d),max(d);return[(v-a)/(b-a)*2-1 for v in d]
def save(name,v,dark,light,amax):
    im=Image.new('RGBA',(N,N));im.putdata([(*(dark if x<0 else light),int(min(1,abs(x))*amax)) for x in v]);im.quantize(24,method=2).save(os.path.join(R,name),optimize=True)
# 紙:細かいざらつきと、短い繊維
a,b=norm(noise(.6)),norm(noise(5));v=[x*.45+y*.55 for x,y in zip(a,b)]
for _ in range(70):
    x,y=random.random()*N,random.random()*N;dx,dy=random.uniform(-1,1),random.uniform(-.5,.5);s=random.choice([-.55,.6])
    for _ in range(random.randrange(5,14)):
        v[int(y)%N*N+int(x)%N]+=s;x+=dx;y+=dy;dx+=random.uniform(-.2,.2)
save('paper.png',v,(74,60,30),(255,250,232),30)
# 金属:横に長い研ぎ目
v=[]
for y in range(N):
    r=random.uniform(-.5,.5);row=[random.uniform(-1,1) for _ in range(N)]
    for x in range(N):v.append(r*.6+sum(row[(x+k)%N] for k in range(18))/18*1.8)
save('metal.png',v,(0,0,0),(214,224,208),22)
