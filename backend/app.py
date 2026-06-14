from flask import Flask, jsonify
from flask_cors import CORS
from database import query_db

app = Flask(__name__)
# Mengaktifkan CORS untuk seluruh endpoint /api/* agar dashboard frontend (Vite) 
# dapat mengakses data lintas domain (port 5173/lainnya ke 5000)
CORS(app, resources={r"/api/*": {"origins": "*"}})

@app.route('/api/indikator_sosial', methods=['GET'])
def get_indikator_sosial():
    try:
        data = query_db("SELECT * FROM indikator_sosial;")
        return jsonify(data)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

def normalize_province(name):
    if not name:
        return 'UNKNOWN'
    name = str(name).strip().upper()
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

@app.route('/api/lokasi_sekolah', methods=['GET'])
def get_lokasi_sekolah():
    try:
        # Get city coordinates
        query1 = """
        SELECT 
            city_name AS city,
            province_name AS province,
            AVG(lat)::float AS lat,
            AVG(long)::float AS lng,
            COUNT(*)::int AS total_schools,
            SUM(CASE WHEN stage = 'SD' THEN 1 ELSE 0 END)::int AS sd,
            SUM(CASE WHEN stage = 'SMP' THEN 1 ELSE 0 END)::int AS smp,
            SUM(CASE WHEN stage IN ('SMA', 'SMK') THEN 1 ELSE 0 END)::int AS sma,
            SUM(CASE WHEN status = 'N' THEN 1 ELSE 0 END)::int AS negeri,
            SUM(CASE WHEN status = 'S' THEN 1 ELSE 0 END)::int AS swasta
        FROM lokasi_sekolah
        WHERE lat IS NOT NULL AND long IS NOT NULL AND lat != 0.0 AND long != 0.0
          AND lat >= -12.0 AND lat <= 7.0 AND long >= 94.0 AND long <= 142.0
        GROUP BY province_name, city_name;
        """
        city_coords = query_db(query1)
        
        # Normalize province names in city_coords
        for item in city_coords:
            item['province'] = normalize_province(item['province'])

        # Get provincial levels
        query2 = """
        SELECT 
            province_name AS province,
            COUNT(*)::int AS total,
            SUM(CASE WHEN stage = 'SD' THEN 1 ELSE 0 END)::int AS sd,
            SUM(CASE WHEN stage = 'SMP' THEN 1 ELSE 0 END)::int AS smp,
            SUM(CASE WHEN stage IN ('SMA', 'SMK') THEN 1 ELSE 0 END)::int AS sma,
            SUM(CASE WHEN status = 'N' THEN 1 ELSE 0 END)::int AS negeri,
            SUM(CASE WHEN status = 'S' THEN 1 ELSE 0 END)::int AS swasta
        FROM lokasi_sekolah
        GROUP BY province_name;
        """
        prov_levels_raw = query_db(query2)

        # Convert to expected format and normalize province names
        provincial_school_levels = {}
        for row in prov_levels_raw:
            normalized_prov = normalize_province(row['province'])
            if normalized_prov not in provincial_school_levels:
                provincial_school_levels[normalized_prov] = {
                    'sd': 0, 'smp': 0, 'sma': 0, 'negeri': 0, 'swasta': 0, 'total': 0
                }
            p_lvl = provincial_school_levels[normalized_prov]
            p_lvl['sd'] += row['sd']
            p_lvl['smp'] += row['smp']
            p_lvl['sma'] += row['sma']
            p_lvl['negeri'] += row['negeri']
            p_lvl['swasta'] += row['swasta']
            p_lvl['total'] += row['total']

        return jsonify({
            "city_coordinates": city_coords,
            "provincial_school_levels": provincial_school_levels
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/putus_sekolah_kuntil', methods=['GET'])
def get_putus_sekolah_kuntil():
    try:
        data = query_db("SELECT * FROM putus_sekolah_kuintil;")
        return jsonify(data)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/statistik_pendidikan', methods=['GET'])
def get_statistik_pendidikan():
    try:
        data = query_db("SELECT * FROM statistik_pendidikan;")
        return jsonify(data)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    # Menjalankan Flask di port 5000 dengan debug mode aktif
    app.run(host='0.0.0.0', port=5000, debug=True)
