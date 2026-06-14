import os
import psycopg2
from psycopg2.extras import RealDictCursor

def get_db_connection():
    """
    Menjalin koneksi ke database PostgreSQL.
    Konfigurasi dibaca dari Environment Variables atau menggunakan nilai default.
    """
    conn = psycopg2.connect(
        host=os.environ.get('DB_HOST', 'localhost'),
        port=os.environ.get('DB_PORT', '5432'),
        database=os.environ.get('DB_NAME', 'pendidikan_indonesia'),
        user=os.environ.get('DB_USER', 'postgres'),
        password=os.environ.get('DB_PASSWORD', 'Anggun123')
    )
    return conn

def query_db(query, args=(), one=False):
    """
    Fungsi pembantu untuk menjalankan SQL query dan mengembalikan data 
    dalam bentuk list of dictionaries (RealDictCursor).
    """
    conn = get_db_connection()
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(query, args)
            rv = cur.fetchall()
            return (rv[0] if rv else None) if one else rv
    finally:
        conn.close()
