import pandas as pd
import os

data_dir = r"c:\Users\USER\Downloads\TB BI 2026\data"
df4 = pd.read_csv(os.path.join(data_dir, "df4_clean.xls"))

print("--- Unique Variable Subcategories ---")
for var in df4['nama_variabel'].unique():
    print(f"\nVariable: {var}")
    sub_df = df4[df4['nama_variabel'] == var]
    print("Unique nama_variabel_turunan:")
    print(sub_df['nama_variabel_turunan'].unique()[:10])
    print("Unique nama_turunan_tahun:")
    print(sub_df['nama_turunan_tahun'].unique()[:10])
    print("Unique nama_tahun:")
    print(sub_df['nama_tahun'].unique()[:10])
    print("Sample rows:")
    print(sub_df[['nama_variabel_turunan', 'nama_tahun', 'nama_turunan_tahun', 'data_content', 'nama_item_vertical_variabel']].head(3))
