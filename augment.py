import os
import random
from PIL import Image, ImageEnhance, ImageFilter

DATASET_DIR = r"C:\Users\Süheyla\OneDrive\Masaüstü\CicekTanimaProjesi\dataset"
TARGET_DEFAULT = 100
TARGET_TOP5 = 150

def augment(img):
    ops = [
        lambda i: i.rotate(90),
        lambda i: i.rotate(180),
        lambda i: i.rotate(270),
        lambda i: i.transpose(Image.FLIP_LEFT_RIGHT),
        lambda i: i.transpose(Image.FLIP_TOP_BOTTOM),
        lambda i: ImageEnhance.Brightness(i).enhance(random.uniform(0.6, 1.4)),
        lambda i: ImageEnhance.Contrast(i).enhance(random.uniform(0.7, 1.3)),
        lambda i: ImageEnhance.Color(i).enhance(random.uniform(0.7, 1.4)),
        lambda i: i.filter(ImageFilter.GaussianBlur(radius=1)),
        lambda i: i.rotate(random.randint(-20, 20)),
    ]
    chosen = random.sample(ops, k=random.randint(1, 3))
    for op in chosen:
        img = op(img)
    return img

all_folders = [(f, len([x for x in os.listdir(os.path.join(DATASET_DIR, f)) if x.lower().endswith((".jpg", ".jpeg", ".png", ".webp"))])) for f in os.listdir(DATASET_DIR) if os.path.isdir(os.path.join(DATASET_DIR, f))]
top5 = {f for f, _ in sorted(all_folders, key=lambda x: -x[1])[:5]}

for folder, count in all_folders:
    folder_path = os.path.join(DATASET_DIR, folder)
    TARGET = TARGET_TOP5 if folder in top5 else TARGET_DEFAULT

    images = [f for f in os.listdir(folder_path) if f.lower().endswith((".jpg", ".jpeg", ".png", ".webp"))]

    if count >= TARGET:
        print(f"OK {folder}: {count} foto - yeterli, atlanıyor")
        continue

    needed = TARGET - count
    print(f">> {folder}: {count} foto -> {needed} adet uretiliyor...")

    generated = 0
    while generated < needed:
        src_name = random.choice(images)
        src_path = os.path.join(folder_path, src_name)
        try:
            img = Image.open(src_path).convert("RGB")
            img = augment(img)
            new_name = f"aug_{generated+1:04d}.jpg"
            img.save(os.path.join(folder_path, new_name), "JPEG", quality=90)
            generated += 1
        except Exception as e:
            print(f"  Hata ({src_name}): {e}")

    print(f"  Tamamlandi -> toplam {count + generated} foto")

print("\nAugmentation bitti!")
