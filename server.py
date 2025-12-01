import os
import json
import datetime
import hashlib
import secrets
from functools import wraps
from flask import Flask, render_template, request, jsonify, session, redirect, url_for, send_from_directory

# --- CONFIG ---
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
STATIC_DIR = os.path.join(BASE_DIR, 'static')
TEMPLATE_DIR = os.path.join(BASE_DIR, 'templates')
DATA_DIR = os.path.join(BASE_DIR, 'data')

app = Flask(__name__, static_folder=STATIC_DIR, template_folder=TEMPLATE_DIR)
app.secret_key = os.environ.get('FLASK_SECRET_KEY', 'tech-sunya-secure-v5')

FILES = {
    'content': os.path.join(DATA_DIR, 'site_data.json'),
    'creds': os.path.join(DATA_DIR, 'credentials.json'),
    'logs': os.path.join(DATA_DIR, 'audit_logs.json'),
    'inbox': os.path.join(DATA_DIR, 'inbox.json')
}
os.makedirs(DATA_DIR, exist_ok=True)

# --- UTILS ---
def load_json(filepath, default=None):
    if not os.path.exists(filepath):
        save_json(filepath, default if default else {})
        return default if default else {}
    try:
        with open(filepath, 'r') as f: return json.load(f)
    except: return default if default else {}

def save_json(filepath, data):
    with open(filepath, 'w') as f: json.dump(data, f, indent=4)

def log_action(user, action, details=""):
    logs = load_json(FILES['logs'], [])
    logs.insert(0, {
        "timestamp": datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "user": user, "action": action, "details": details, "ip": request.remote_addr
    })
    save_json(FILES['logs'], logs)

def hash_password(pw): return hashlib.sha256(pw.encode()).hexdigest()

def login_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        if 'user' not in session: return redirect(url_for('admin_login'))
        return f(*args, **kwargs)
    return decorated

# --- INIT DATA (Squad Fix Included) ---
if not os.path.exists(FILES['creds']):
    save_json(FILES['creds'], {"admin": hash_password("admin123")})

if not os.path.exists(FILES['content']):
    initial_data = {
        "config": {"open_for_work": True},
        "stats": {"launch": "Aug '24", "uptime": 99.9, "modules": 5, "devs": 4},
        "team": [
            {"name": "Kshitij Soni", "role": "Team Initiator", "linkedin": "", "github": ""},
            {"name": "Sameer Beniwal", "role": "Core Developer", "linkedin": "", "github": ""},
            {"name": "Aryan Gaikwad", "role": "Core Developer", "linkedin": "", "github": ""},
            {"name": "Mohit Kumar", "role": "Core Developer", "linkedin": "", "github": ""}
        ],
        "projects": [
            {
                "title": "Library Management System", "tag": "Enterprise ERP",
                "desc": "Complete 3-tier architecture system for university library.",
                "stack": ["React", "Node", "Mongo"], "updates": []
            }
        ]
    }
    save_json(FILES['content'], initial_data)

# --- ROUTES ---
@app.route('/')
def index(): return send_from_directory(BASE_DIR, 'index.html')

@app.route('/static/<path:filename>')
def serve_static(filename): return send_from_directory(STATIC_DIR, filename)

@app.route('/admin')
def admin_login():
    if 'user' in session: return redirect(url_for('admin_dashboard'))
    return render_template('admin_login.html')

@app.route('/admin/dashboard')
@login_required
def admin_dashboard(): return render_template('admin_panel.html', user=session['user'])

# --- API ---
@app.route('/api/login', methods=['POST'])
def api_login():
    d = request.json
    c = load_json(FILES['creds'])
    if d['username'] in c and c[d['username']] == hash_password(d['password']):
        session['user'] = d['username']
        log_action(d['username'], "Login")
        return jsonify({"success": True})
    return jsonify({"success": False}), 401

@app.route('/api/logout', methods=['POST'])
def logout():
    session.pop('user', None)
    return jsonify({"success": True})

@app.route('/api/data', methods=['GET'])
def get_data(): return jsonify(load_json(FILES['content']))

@app.route('/api/update', methods=['POST'])
@login_required
def update_data():
    save_json(FILES['content'], request.json)
    log_action(session['user'], "Update Content")
    return jsonify({"success": True})

@app.route('/api/inbox', methods=['GET'])
@login_required
def get_inbox(): return jsonify(load_json(FILES['inbox'], []))

@app.route('/api/inbox/delete/<msg_id>', methods=['DELETE'])
@login_required
def delete_message(msg_id):
    i = load_json(FILES['inbox'], [])
    save_json(FILES['inbox'], [m for m in i if m.get('id') != msg_id])
    return jsonify({"success": True})

@app.route('/api/logs', methods=['GET'])
@login_required
def get_logs(): return jsonify(load_json(FILES['logs'], []))

@app.route('/api/submit_form', methods=['POST'])
def submit_form():
    m = request.json
    m['id'], m['timestamp'] = secrets.token_hex(4), datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    i = load_json(FILES['inbox'], [])
    i.insert(0, m)
    save_json(FILES['inbox'], i)
    return jsonify({"success": True})

@app.route('/api/add_user', methods=['POST'])
@login_required
def add_user():
    d = request.json
    c = load_json(FILES['creds'])
    if d['username'] in c: return jsonify({"success": False}), 400
    c[d['username']] = hash_password(d['password'])
    save_json(FILES['creds'], c)
    log_action(session['user'], "Security", f"Added user {d['username']}")
    return jsonify({"success": True})

@app.route('/api/change_password', methods=['POST'])
@login_required
def change_password():
    d, u = request.json, session['user']
    c = load_json(FILES['creds'])
    if c.get(u) == hash_password(d['current_password']):
        c[u] = hash_password(d['new_password'])
        save_json(FILES['creds'], c)
        return jsonify({"success": True})
    return jsonify({"success": False}), 401

if __name__ == '__main__':
    app.run(debug=True, port=5001)