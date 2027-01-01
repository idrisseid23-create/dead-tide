"""The hands that hold the logbook: shadow on the page, a colder lamp, the sleeve lost in the dark. After tools/blender/book_hand.py.
python tools/ui_grip.py <folder with f_coat.png and f_bare.png>   -> assets/images/grip_coat.webp, grip_bare.webp. In both the edge of the book is at 40% across and its foot at 60% down."""
import sys
from PIL import Image, ImageFilter, ImageChops, ImageEnhance
import numpy as np
for w in ('coat','bare'):
    im=Image.open(f'{sys.argv[1]}/f_{w}.png').convert('RGBA'); W,H=im.size; ex,ey=int(W*.4),int(H*.6)
    a=np.asarray(im.split()[3],'f')/255; book=np.zeros((H,W),'f'); book[:ey,:ex]=1
    sh=Image.fromarray((a*book*255).astype('u1')).filter(ImageFilter.GaussianBlur(W*.014)); sh=ImageChops.offset(sh,-int(W*.012),int(W*.022)); s=np.asarray(sh,'f')/255*book*.62
    rgb=np.asarray(im.convert('RGB'),'f')/255; lum=rgb@np.array([.3,.55,.15]); rgb=rgb*.86+lum[...,None]*np.array([.92,1.,1.02])*.14      # the lamp of a cold kitchen
    rgb=rgb*.92; yy,xx=np.mgrid[0:H,0:W]; d=np.hypot((xx-ex)/W*1.0,(yy-ey)/H*1.15); fade=np.clip((.60-d)/.26,0,1); fade=fade*fade*(3-2*fade); inside=book>0; fade=np.where(inside,1,fade)
    dark=np.clip((.66-d)/.38,0,1); rgb=rgb*(.25+.75*np.where(inside,1,dark))[...,None]
    al=a*fade; out=al+s*(1-al); col=np.where(out[...,None]>1e-4, rgb*al[...,None]/np.maximum(out,1e-4)[...,None],0)
    o=Image.fromarray((np.dstack([np.clip(col,0,1),out])*255).astype('u1'),'RGBA'); b=o.getbbox(); print(w,o.size,b); o.resize((W*3//4,H*3//4),Image.LANCZOS).save(f'assets/images/grip_{w}.webp',quality=84,method=6,alpha_quality=90)
