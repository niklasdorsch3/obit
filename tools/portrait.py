# Draws portrait.png, the faceless reader: python3 tools/portrait.py portrait.png
# Needs numpy and Pillow.
import numpy as np, sys
from PIL import Image, ImageDraw, ImageFilter
W,H=880,1000
def L(draw,blur=0):
    im=Image.new('L',(W,H),0); draw(ImageDraw.Draw(im)); 
    if blur: im=im.filter(ImageFilter.GaussianBlur(blur))
    return np.asarray(im)/255.
y,x=np.mgrid[0:H,0:W].astype(float)
img=0.62-0.22*(y/H)+0.10*np.exp(-((x-W*.5)**2+(y-700)**2)/(2*300**2))
def put(mask,val):
    global img; img=img*(1-mask)+val*mask
glow=np.exp(-((x-440)**2/(2*190**2)+(y-800)**2/(2*210**2)))
# shoulders and body, lit from the phone
body=L(lambda d:(d.ellipse((70,560,810,1300),fill=255),d.rounded_rectangle((330,470,550,680),60,fill=255)),5)
put(body,0.10+0.62*glow)
# hair behind, then face bowed down, no features
put(L(lambda d:d.ellipse((268,110,612,560),fill=255),4),0.05)
face=L(lambda d:d.ellipse((312,235,568,600),fill=255),6)
fl=0.42+0.62*np.clip((y-260)/330,0,1)-0.25*np.abs((x-440)/140)**2.5
put(face,np.clip(fl,0.08,1))
# fringe
put(L(lambda d:d.polygon([(300,330),(320,190),(440,150),(565,190),(582,330),(540,285),(470,300),(400,270),(345,300)],fill=255),7),0.05)
# light spilling round the phone
put(L(lambda d:d.rounded_rectangle((320,655,560,990),40,fill=255),26)*0.95,1.0)
# hands
for cx,s in((312,1),(568,-1)):
    put(L(lambda d:d.ellipse((cx-62,765,cx+62,985),fill=255),5),0.52+0.35*np.clip(s*(x-cx)/60,-1,1))
# phone, seen from behind
put(L(lambda d:d.rounded_rectangle((338,672,542,1040),30,fill=255),1.5),0.07)
put(L(lambda d:d.ellipse((362,696,406,740),fill=255),2),0.32)
for k in range(4):
    yy=800+k*44
    for cx in(330,550): put(L(lambda d:d.rounded_rectangle((cx-34,yy,cx+34,yy+34),16,fill=255),3),0.66)
rng=np.random.default_rng(4); img=np.clip(img+rng.normal(0,.03,img.shape),0,1)
# halftone: 45 degree dot screen
S=2; big=np.asarray(Image.fromarray((img*255).astype('uint8')).filter(ImageFilter.GaussianBlur(3)).resize((W*S,H*S)))/255.
yy,xx=np.mgrid[0:H*S,0:W*S]; p=12.5*S; a=np.pi/4
u=(xx*np.cos(a)+yy*np.sin(a))*2*np.pi/p; v=(-xx*np.sin(a)+yy*np.cos(a))*2*np.pi/p
scr=(np.cos(u)+np.cos(v))/4+.5
ink=1/(1+np.exp(-((1-big)-1+scr)*14))
small=np.asarray(Image.fromarray((ink*255).astype('uint8')).resize((660,750),Image.LANCZOS))/255.
shade=np.round(small*7).astype('uint8')
out=Image.fromarray(shade); out=out.convert('P'); paper,black=np.array([230,231,227]),np.array([25,27,28])
out.putpalette([int(round(c)) for k in range(8) for c in paper+(black-paper)*k/7])
out.save(sys.argv[1],optimize=True,bits=3)
