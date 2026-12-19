# quick composite of the painted cards at ref scale (for checking the BG art only)
import sys
from PIL import Image
d = sys.argv[1]; W, H, S = 1920, 1080, 2
can = Image.new('RGBA', (W, H))
def put(name, x0, y0):
    im = Image.open(f'{d}/{name}').convert('RGBA'); im = im.resize((im.width // S, im.height // S), Image.LANCZOS)
    crop = im.crop((max(0, -int(x0)), max(0, -int(y0)), im.width, im.height)); can.alpha_composite(crop, (max(0, int(x0)), max(0, int(y0))))
put('sky.png', -120, -120); put('far.png', -120, 200); put('mid.png', -120, 300); put('roof.png', 1100, 480); put('bricks.png', -120, 826)
can.convert('RGB').save(sys.argv[2])
