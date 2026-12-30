"""SQLite storage, access codes and sessions."""
import hashlib
import os
import pathlib
import secrets
import sqlite3
import time

ROOT = pathlib.Path(__file__).resolve().parent.parent
CODE_ALPHABET = "ABCDEFGHJKMNPQRSTVWXYZ23456789"
SESSION_DAYS = 30

SCHEMA = """
CREATE TABLE IF NOT EXISTS sections(name TEXT PRIMARY KEY);
CREATE TABLE IF NOT EXISTS users(
  id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, code_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'cadet', callsign TEXT, section TEXT REFERENCES sections(name),
  opt_in INTEGER NOT NULL DEFAULT 0, xp INTEGER NOT NULL DEFAULT 0, credits INTEGER NOT NULL DEFAULT 0,
  avatar TEXT NOT NULL DEFAULT '{}', registered_at REAL, last_seen REAL);
CREATE UNIQUE INDEX IF NOT EXISTS callsigns ON users(lower(callsign));
CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), expires REAL NOT NULL);
CREATE TABLE IF NOT EXISTS progress(
  user_id INTEGER NOT NULL REFERENCES users(id), item TEXT NOT NULL, passed_at REAL,
  launches INTEGER NOT NULL DEFAULT 0, fails INTEGER NOT NULL DEFAULT 0, errors INTEGER NOT NULL DEFAULT 0,
  hints INTEGER NOT NULL DEFAULT 0, stars INTEGER NOT NULL DEFAULT 0, tier INTEGER NOT NULL DEFAULT 1, code TEXT,
  PRIMARY KEY(user_id, item));
CREATE TABLE IF NOT EXISTS events(
  id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), ts REAL NOT NULL, item TEXT NOT NULL,
  kind TEXT NOT NULL, passed INTEGER NOT NULL DEFAULT 0, tag TEXT, error TEXT, line INTEGER, code TEXT);
CREATE INDEX IF NOT EXISTS events_tag ON events(tag, user_id);
CREATE INDEX IF NOT EXISTS events_ts ON events(ts);
CREATE INDEX IF NOT EXISTS events_hard ON events(user_id, item) WHERE kind='hard';
CREATE TABLE IF NOT EXISTS owned(user_id INTEGER NOT NULL REFERENCES users(id), item TEXT NOT NULL, equipped INTEGER NOT NULL DEFAULT 1, PRIMARY KEY(user_id, item));
CREATE TABLE IF NOT EXISTS earned(user_id INTEGER NOT NULL REFERENCES users(id), achievement TEXT NOT NULL, ts REAL NOT NULL, PRIMARY KEY(user_id, achievement));
CREATE TABLE IF NOT EXISTS plans(user_id INTEGER PRIMARY KEY REFERENCES users(id), ts REAL NOT NULL, plan TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS other_plans(user_id INTEGER NOT NULL REFERENCES users(id), scenario TEXT NOT NULL, plan TEXT NOT NULL, PRIMARY KEY(user_id, scenario));
CREATE TABLE IF NOT EXISTS login_failures(who TEXT NOT NULL, ts REAL NOT NULL);
CREATE INDEX IF NOT EXISTS failures_who ON login_failures(who, ts);
"""


def db_path():
    return os.environ.get("FALCON_DB", str(ROOT / "data" / "falcon.db"))


def connect():
    con = sqlite3.connect(db_path(), timeout=15, isolation_level=None, check_same_thread=False)
    con.row_factory = sqlite3.Row
    con.execute("PRAGMA foreign_keys=ON")
    con.execute("PRAGMA synchronous=NORMAL")
    return con


def init():
    pathlib.Path(db_path()).parent.mkdir(parents=True, exist_ok=True)
    con = connect()
    con.execute("PRAGMA journal_mode=WAL")
    con.executescript(SCHEMA)
    con.close()


def clean_code(code):
    return "".join(c for c in code.upper() if c.isalnum())


def new_code():
    raw = "".join(secrets.choice(CODE_ALPHABET) for _ in range(10))
    return raw[:5] + "-" + raw[5:]


def hash_code(code, salt=None):
    salt = salt or secrets.token_hex(16)
    digest = hashlib.scrypt(clean_code(code).encode(), salt=bytes.fromhex(salt), n=2**12, r=8, p=1).hex()
    return salt + "$" + digest


def check_code(code, stored):
    return secrets.compare_digest(hash_code(code, stored.split("$")[0]), stored)


def token_hash(token):
    return hashlib.sha256(token.encode()).hexdigest()


def new_session(con, user_id):
    token = secrets.token_urlsafe(32)
    now = time.time()
    con.execute("DELETE FROM sessions WHERE expires < ?", (now,))
    con.execute("INSERT INTO sessions VALUES(?,?,?)", (token_hash(token), user_id, now + SESSION_DAYS * 86400))
    return token


def add_user(con, email, role="cadet"):
    """Create a user and return their access code, which is not stored."""
    code = new_code()
    con.execute("INSERT INTO users(email, code_hash, role) VALUES(?,?,?)", (email.strip().lower(), hash_code(code), role))
    return code
