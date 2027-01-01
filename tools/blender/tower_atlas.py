"""Where each picture sits on the 2048 prop sheet (pixels from the top left): x, y, w, h. rect(name) gives uv with v up."""
N = 2048
AT = dict(portraits=(0, 0, 1280, 1024), clock=(1280, 0, 384, 384), gauge=(1664, 0, 384, 384), radio=(1280, 384, 768, 192), poster=(1280, 576, 384, 512), fuses=(1664, 576, 384, 256), rules=(1664, 832, 384, 256),
          map=(0, 1024, 1024, 768), log=(1024, 1088, 640, 448), book=(1664, 1088, 384, 448), tally=(0, 1792, 1024, 256), knobs=(1024, 1536, 512, 256), labels=(1536, 1536, 512, 256), list=(1024, 1792, 256, 256),
          plate=(1280, 1792, 256, 256), scratch=(1536, 1792, 512, 128), hand=(1536, 1920, 128, 128), note=(1664, 1920, 384, 128))
def rect(name, sub=None):
    """-> u0, v0, u1, v1. sub=(fx0, fy0, fx1, fy1) is a part of it, from its top left."""
    x, y, w, h = AT[name]; a = sub or (0, 0, 1, 1); return (x + a[0] * w) / N, 1 - (y + a[3] * h) / N, (x + a[2] * w) / N, 1 - (y + a[1] * h) / N
