import os
import gc
os.environ["OMP_NUM_THREADS"] = "2"
os.environ["OPENBLAS_NUM_THREADS"] = "2"

import numpy as np
from PIL import Image
from rembg import remove, new_session

DIR_3X4 = "34"
OUT_DIR = "img"
os.makedirs(OUT_DIR, exist_ok=True)

HERO_PREFIXES = [
    "tut_01", "tut_02", "tut_03",
    "hero_01", "hero_02", "hero_03", "hero_04", "hero_05",
    "hero_06", "hero_07", "hero_08", "hero_09", "hero_10"
]
EMOTIONS = ["neutral", "angry", "fear", "triumph"]

MAP_3X4 = {}
for idx, prefix in enumerate(HERO_PREFIXES, start=1):
    MAP_3X4[idx] = [f"{prefix}_{emo}.png" for emo in EMOTIONS]

MAP_3X4[14] = [
    "npc_tavern_keeper.png",
    "npc_judge.png",
    "npc_surgeon.png",
    "npc_governor.png"
]

def trim_white_borders(img, threshold=235):
    rgb = img.convert("RGB")
    arr = np.array(rgb)
    mask = np.any(arr < threshold, axis=2)
    coords = np.argwhere(mask)
    if coords.size == 0:
        return img
    y0, x0 = coords.min(axis=0)
    y1, x1 = coords.max(axis=0) + 1
    return img.crop((x0, y0, x1, y1))

def slice_grid_2x2(img, inner_crop_pct=0.012):
    w, h = img.size
    mid_x, mid_y = w // 2, h // 2
    boxes = [
        (0, 0, mid_x, mid_y),
        (mid_x, 0, w, mid_y),
        (0, mid_y, mid_x, h),
        (mid_x, mid_y, w, h)
    ]
    panels = []
    for (x0, y0, x1, y1) in boxes:
        pw, ph = x1 - x0, y1 - y0
        dx = int(pw * inner_crop_pct)
        dy = int(ph * inner_crop_pct)
        dy_bottom = int(ph * 0.038)
        panels.append(img.crop((x0 + dx, y0 + dy, x1 - dx, y1 - dy_bottom)))
    return panels

def find_file(folder, num):
    for ext in [".png", ".jpg", ".jpeg", ".webp"]:
        candidate = os.path.join(folder, f"{num}{ext}")
        if os.path.exists(candidate):
            return candidate
    return None

def process_portraits():
    print("Загрузка модели isnet-anime (176 МБ) в щадящем режиме...")
    session = new_session("isnet-anime")

    for num, filenames in MAP_3X4.items():
        path = find_file(DIR_3X4, num)
        if not path:
            continue
        img = Image.open(path).convert("RGBA")
        img = trim_white_borders(img)
        panels = slice_grid_2x2(img, inner_crop_pct=0.012)
        for panel, out_name in zip(panels, filenames):
            cutout = remove(panel, session=session)
            out_path = os.path.join(OUT_DIR, out_name)
            cutout.save(out_path, "PNG")
            print(f"  [OK] {out_name}")
        gc.collect()

    print(f"\nГотово! Все 56 портретов сохранены в '{OUT_DIR}/'.")

if __name__ == "__main__":
    process_portraits()
