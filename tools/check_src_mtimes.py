import os
import time

for root, dirs, files in os.walk('src'):
    for f in files:
        p = os.path.join(root, f)
        mtime = os.path.getmtime(p)
        print(f"{time.strftime('%Y-%m-%d %H:%M:%S', time.localtime(mtime))}  {p}")
