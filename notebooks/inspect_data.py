import pandas as pd
import json
import os

data_dir = r"c:\Users\USER\Downloads\TB BI 2026\data"
files = ["df1_clean.xls", "df2_clean.xls", "df3_clean.xls", "df4_clean.xls"]

print("--- Checking Files ---")
for f in files:
    path = os.path.join(data_dir, f)
    if os.path.exists(path):
        print(f"{f}: EXISTS, size = {os.path.getsize(path)} bytes")
    else:
        print(f"{f}: NOT FOUND at {path}")

# Load df1
df1 = pd.read_csv(os.path.join(data_dir, "df1_clean.xls"))
print("\n--- df1_clean (quintiles) shape and head ---")
print(df1.info())
print(df1)

# Load df2
df2 = pd.read_csv(os.path.join(data_dir, "df2_clean.xls"))
print("\n--- df2_clean (provincial education stats) shape and head ---")
print(df2.info())
print(df2.head(2))

# Load df4
df4 = pd.read_csv(os.path.join(data_dir, "df4_clean.xls"))
print("\n--- df4_clean (socioeconomic variables) shape and head ---")
print(df4.info())
print("Unique nama_variabel in df4:")
print(df4['nama_variabel'].unique())
print("Unique nama_tahun in df4:")
print(df4['nama_tahun'].unique())

# Load df3
df3 = pd.read_csv(os.path.join(data_dir, "df3_clean.xls"))
print("\n--- df3_clean (schools lat-long) shape and head ---")
print(df3.info())
print(df3.head(2))
print("Unique stages in df3:")
print(df3['stage'].unique())
print("Unique status in df3:")
print(df3['status'].unique())
