import shutil
import os

os.chdir(r'C:\Users\admin\Documents\kimi\workspace\worktime-tracker')
shutil.make_archive('worktime-tracker-dist', 'zip', root_dir='.', base_dir='dist')
print('Done: worktime-tracker-dist.zip')
