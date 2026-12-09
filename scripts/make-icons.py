"""Generate the app's original geometric icon, using only Python's standard library."""
import struct,zlib,math
from pathlib import Path

def png(size):
    # Supersampled silhouette of the project's vector mark.
    scale=2; n=size*scale
    pixels=[]
    poly=[(15,45),(31,15),(49,45),(37,45),(31,33),(25,45)]
    def inside(x,y):
        hit=False
        for i in range(len(poly)):
            x1,y1=poly[i];x2,y2=poly[(i+1)%len(poly)]
            if (y1>y)!=(y2>y) and x<(x2-x1)*(y-y1)/(y2-y1)+x1: hit=not hit
        return hit
    for y in range(size):
        row=bytearray([0])
        for x in range(size):
            channels=[0,0,0]
            for sy in range(scale):
                for sx in range(scale):
                    px=(x*scale+sx+.5)/n*64;py=(y*scale+sy+.5)/n*64
                    color=(227,239,172) if inside(px,py) or (px-47)**2+(py-17)**2<25 else (23,77,66)
                    for k,v in enumerate(color):channels[k]+=v
            row.extend(round(c/(scale*scale)) for c in channels)
        pixels.append(row)
    def chunk(t,data):return struct.pack('>I',len(data))+t+data+struct.pack('>I',zlib.crc32(t+data)&0xffffffff)
    return b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',size,size,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(b''.join(pixels),9))+chunk(b'IEND',b'')
for size in [192,512]:Path(f'public/icon-{size}.png').write_bytes(png(size))
