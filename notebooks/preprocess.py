import pandas as pd
import json
import os
import numpy as np

data_dir = r"c:\Users\USER\Downloads\TB BI 2026\data"
output_dir = r"c:\Users\USER\Downloads\TB BI 2026\src"
os.makedirs(output_dir, exist_ok=True)

print("Starting Preprocessing...")

def normalize_province(name):
    if not isinstance(name, str):
        return "UNKNOWN"
    name = name.strip().upper()
    mapping = {
        'DKI JAKARTA': 'D.K.I. JAKARTA',
        'DKI': 'D.K.I. JAKARTA',
        'D.K.I JAKARTA': 'D.K.I. JAKARTA',
        'DI YOGYAKARTA': 'D.I. YOGYAKARTA',
        'DIY': 'D.I. YOGYAKARTA',
        'D.I YOGYAKARTA': 'D.I. YOGYAKARTA',
        'YOGYAKARTA': 'D.I. YOGYAKARTA',
        'KEP. BANGKA BELITUNG': 'KEPULAUAN BANGKA BELITUNG',
        'KEP. RIAU': 'KEPULAUAN RIAU',
        'BANGKA BELITUNG': 'KEPULAUAN BANGKA BELITUNG',
        'RIAU KEPULAUAN': 'KEPULAUAN RIAU',
        'KEPULAUAN BANGKA BELITUNG': 'KEPULAUAN BANGKA BELITUNG',
        'KEPULAUAN RIAU': 'KEPULAUAN RIAU'
    }
    return mapping.get(name, name)

# 1. Process df1_clean.xls (ATS Quintiles)
print("Processing df1_clean.xls...")
df1 = pd.read_csv(os.path.join(data_dir, "df1_clean.xls"))
df1_data = []
for idx, row in df1.iterrows():
    df1_data.append({
        "kuintil": str(row["Kuintil"]),
        "sd": float(row["SD_Sederajat"]),
        "smp": float(row["SMP_Sederajat"]),
        "sma": float(row["SMA_Sederajat"])
    })

# 2. Process df2_clean.xls (Provincial statistics)
print("Processing df2_clean.xls...")
df2 = pd.read_csv(os.path.join(data_dir, "df2_clean.xls"))

# Compute National KPIs
total_sekolah = int(df2["sekolah"].sum())
total_siswa = int(df2["siswa"].sum())
total_putus_sekolah = int(df2["putus_sekolah"].sum())
total_mengulang = int(df2["mengulang"].sum())

# Exclude 'LUAR NEGERI' for province count
unique_provinces = [p for p in df2["provinsi"].unique() if normalize_province(p) != 'LUAR NEGERI']
total_provinsi = len(unique_provinces)

# National Facilities & Staff Ratios
total_guru_lt_s1 = int(df2["guru_lt_s1"].sum())
total_guru_ge_s1 = int(df2["guru_ge_s1"].sum())
total_guru = total_guru_lt_s1 + total_guru_ge_s1
guru_s1_ratio = round((total_guru_ge_s1 / total_guru) * 100, 2) if total_guru > 0 else 0

total_tendik_sm = int(df2["tendik_sm"].sum())
total_tendik_gt_sm = int(df2["tendik_gt_sm"].sum())
total_tendik = total_tendik_sm + total_tendik_gt_sm
tendik_gt_sm_ratio = round((total_tendik_gt_sm / total_tendik) * 100, 2) if total_tendik > 0 else 0

total_ruang_baik = int(df2["ruang_baik"].sum())
total_ruang_rusak_ringan = int(df2["ruang_rusak_ringan"].sum())
total_ruang_rusak_sedang = int(df2["ruang_rusak_sedang"].sum())
total_ruang_rusak_berat = int(df2["ruang_rusak_berat"].sum())
total_ruang = total_ruang_baik + total_ruang_rusak_ringan + total_ruang_rusak_sedang + total_ruang_rusak_berat
ruang_rusak_ratio = round(((total_ruang_rusak_ringan + total_ruang_rusak_sedang + total_ruang_rusak_berat) / total_ruang) * 100, 2) if total_ruang > 0 else 0

national_summary = {
    "total_sekolah": total_sekolah,
    "total_siswa": total_siswa,
    "total_putus_sekolah": total_putus_sekolah,
    "total_mengulang": total_mengulang,
    "total_provinsi": total_provinsi,
    "total_guru": total_guru,
    "guru_s1_ratio": guru_s1_ratio,
    "total_tendik": total_tendik,
    "tendik_gt_sm_ratio": tendik_gt_sm_ratio,
    "total_ruang": total_ruang,
    "ruang_baik": total_ruang_baik,
    "ruang_rusak_ringan": total_ruang_rusak_ringan,
    "ruang_rusak_sedang": total_ruang_rusak_sedang,
    "ruang_rusak_berat": total_ruang_rusak_berat,
    "ruang_rusak_ratio": ruang_rusak_ratio
}

df2_data = []
for idx, row in df2.iterrows():
    p_norm = normalize_province(row["provinsi"])
    std_rate = round((row["putus_sekolah"] / row["siswa"]) * 100, 4) if row["siswa"] > 0 else 0
    df2_data.append({
        "provinsi_raw": str(row["provinsi"]),
        "provinsi": p_norm,
        "sekolah": int(row["sekolah"]),
        "siswa": int(row["siswa"]),
        "mengulang": int(row["mengulang"]),
        "putus_sekolah": int(row["putus_sekolah"]),
        "dropout_rate": std_rate,
        "guru_lt_s1": int(row["guru_lt_s1"]),
        "guru_ge_s1": int(row["guru_ge_s1"]),
        "tendik_sm": int(row["tendik_sm"]),
        "tendik_gt_sm": int(row["tendik_gt_sm"]),
        "rombongan_belajar": int(row["rombongan_belajar"]),
        "ruang_baik": int(row["ruang_baik"]),
        "ruang_rusak_ringan": int(row["ruang_rusak_ringan"]),
        "ruang_rusak_sedang": int(row["ruang_rusak_sedang"]),
        "ruang_rusak_berat": int(row["ruang_rusak_berat"])
    })

# Sort by putus_sekolah for top/bottom lists
df2_data_sorted = sorted(df2_data, key=lambda x: x["putus_sekolah"], reverse=True)
# Exclude LUAR NEGERI from top/bottom lists
prov_only_sorted = [x for x in df2_data_sorted if x["provinsi"] != 'LUAR NEGERI']

top_10_dropout = prov_only_sorted[:10]
bottom_10_dropout = sorted(prov_only_sorted, key=lambda x: x["putus_sekolah"])[:10]

# 3. Process df3_clean.xls (School locations & levels - 24MB)
print("Processing df3_clean.xls (this may take a few seconds)...")
df3 = pd.read_csv(os.path.join(data_dir, "df3_clean.xls"))

# Normalize province in df3
df3['normalized_province'] = df3['province_name'].apply(normalize_province)

# Clean coordinates: filter out lat == 0 or long == 0, and nulls
df3_valid_geo = df3[(df3['lat'] != 0.0) & (df3['long'] != 0.0) & (df3['lat'].notna()) & (df3['long'].notna())]

# Keep only within standard coordinate bounding box of Indonesia (approx: Lat -11 to 6, Lng 95 to 141)
df3_valid_geo = df3_valid_geo[
    (df3_valid_geo['lat'] >= -12.0) & (df3_valid_geo['lat'] <= 7.0) & 
    (df3_valid_geo['long'] >= 94.0) & (df3_valid_geo['long'] <= 142.0)
]

print(f"Total schools: {len(df3)}, schools with valid geo: {len(df3_valid_geo)}")

# Group by City and Province to get coordinates & aggregated counts
print("Aggregating school coordinates by city/kabupaten...")
city_groups = df3_valid_geo.groupby(['normalized_province', 'city_name'])

city_data = []
for (prov, city), group in city_groups:
    avg_lat = float(group['lat'].mean())
    avg_lng = float(group['long'].mean())
    
    total = len(group)
    sd = int((group['stage'] == 'SD').sum())
    smp = int((group['stage'] == 'SMP').sum())
    # Count SMA, SMK as high school (SMA)
    sma = int(group['stage'].isin(['SMA', 'SMK']).sum())
    
    negeri = int((group['status'] == 'N').sum())
    swasta = int((group['status'] == 'S').sum())
    
    city_data.append({
        "city": str(city),
        "province": str(prov),
        "lat": avg_lat,
        "lng": avg_lng,
        "total_schools": total,
        "sd": sd,
        "smp": smp,
        "sma": sma,
        "negeri": negeri,
        "swasta": swasta
    })

# Also compute school levels count by province
print("Aggregating school counts by province...")
prov_school_counts = {}
for idx, row in df3.iterrows():
    p = row['normalized_province']
    if p not in prov_school_counts:
        prov_school_counts[p] = {"sd": 0, "smp": 0, "sma": 0, "negeri": 0, "swasta": 0, "total": 0}
    
    prov_school_counts[p]["total"] += 1
    if row['stage'] == 'SD':
        prov_school_counts[p]["sd"] += 1
    elif row['stage'] == 'SMP':
        prov_school_counts[p]["smp"] += 1
    elif row['stage'] in ['SMA', 'SMK']:
        prov_school_counts[p]["sma"] += 1
        
    if row['status'] == 'N':
        prov_school_counts[p]["negeri"] += 1
    elif row['status'] == 'S':
        prov_school_counts[p]["swasta"] += 1

# 4. Process df4_clean.xls (Socioeconomic stats)
print("Processing df4_clean.xls...")
df4 = pd.read_csv(os.path.join(data_dir, "df4_clean.xls"))

# Extract metrics
# Normalize province names in df4
df4['normalized_province'] = df4['nama_item_vertical_variabel'].apply(normalize_province)

# Pivot data to get structured history per province
all_provinces = df4['normalized_province'].unique()
se_history = {}

# We want to pull:
# 1. Tingkat Pengangguran Terbuka
# 2. Persentase Penduduk Miskin (P0)
# 3. Tingkat Penyelesaian Pendidikan (SD / Sederajat, SMP / Sederajat, SMA / Sederajat)

for prov in all_provinces:
    se_history[prov] = {}

# Filter sets
unemp_df = df4[(df4['nama_variabel'] == 'Tingkat Pengangguran Terbuka Menurut Provinsi') & 
                (df4['nama_variabel_turunan'] == 'Tidak Ada') & 
                (df4['nama_turunan_tahun'] == 'Februari')]

poverty_df = df4[(df4['nama_variabel'] == 'Persentase Penduduk Miskin (P0) Menurut Provinsi dan Daerah') & 
                  (df4['nama_variabel_turunan'] == 'Jumlah') & 
                  (df4['nama_turunan_tahun'] == 'Semester 1 (Maret)')]

comp_df = df4[df4['nama_variabel'] == 'Tingkat Penyelesaian Pendidikan Menurut Jenjang Pendidikan dan Provinsi']

# Build historical maps
for idx, row in unemp_df.iterrows():
    p = row['normalized_province']
    y = int(row['nama_tahun'])
    val = float(row['data_content'])
    if y not in se_history[p]:
        se_history[p][y] = {}
    se_history[p][y]["pengangguran"] = val

for idx, row in poverty_df.iterrows():
    p = row['normalized_province']
    y = int(row['nama_tahun'])
    val = float(row['data_content'])
    if y not in se_history[p]:
        se_history[p][y] = {}
    se_history[p][y]["kemiskinan"] = val

for idx, row in comp_df.iterrows():
    p = row['normalized_province']
    y = int(row['nama_tahun'])
    level = row['nama_variabel_turunan'] # 'SD / Sederajat', etc.
    val = float(row['data_content'])
    
    if y not in se_history[p]:
        se_history[p][y] = {}
        
    if "penyelesaian" not in se_history[p][y]:
        se_history[p][y]["penyelesaian"] = {}
        
    key = "sd" if "SD" in level else ("smp" if "SMP" in level else "sma")
    se_history[p][y]["penyelesaian"][key] = val

# Format into clean lists per province
se_formatted = {}
for prov, years in se_history.items():
    history_list = []
    for y, metrics in sorted(years.items()):
        # Fill missing values with None or defaults
        history_list.append({
            "year": y,
            "pengangguran": metrics.get("pengangguran", None),
            "kemiskinan": metrics.get("kemiskinan", None),
            "penyelesaian_sd": metrics.get("penyelesaian", {}).get("sd", None),
            "penyelesaian_smp": metrics.get("penyelesaian", {}).get("smp", None),
            "penyelesaian_sma": metrics.get("penyelesaian", {}).get("sma", None)
        })
    se_formatted[prov] = history_list

# Combine all into JavaScript file
print("Writing data to JS file...")
output_data = {
    "national_kpi": national_summary,
    "provinces_list": df2_data,
    "top_10_dropout": top_10_dropout,
    "bottom_10_dropout": bottom_10_dropout,
    "ats_quintiles": df1_data,
    "city_coordinates": city_data,
    "provincial_school_levels": prov_school_counts,
    "socioeconomic_data": se_formatted
}

js_content = f"// Consolidated data for BI Dashboard\nwindow.DashboardData = {json.dumps(output_data, indent=2)};\n"

with open(os.path.join(output_dir, "data.js"), "w") as f:
    f.write(js_content)

print("Preprocessing Completed Successfully! Data saved in src/data.js")
