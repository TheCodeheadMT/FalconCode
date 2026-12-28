"""Setup commands. Run: python -m server.manage --help"""
import argparse

from . import db


def main():
    p = argparse.ArgumentParser(description="FalconCode setup")
    sub = p.add_subparsers(dest="cmd", required=True)
    a = sub.add_parser("add-instructor", help="Create an instructor and print their access code once")
    a.add_argument("email")
    s = sub.add_parser("add-section", help="Add one or more sections")
    s.add_argument("names", nargs="+")
    b = sub.add_parser("backup", help="Write a safe copy of the live database")
    b.add_argument("path")
    args = p.parse_args()
    db.init()
    con = db.connect()
    if args.cmd == "add-instructor":
        print("Access code for %s: %s" % (args.email, db.add_user(con, args.email, "instructor")))
        print("Write it down now. It can't be shown again.")
    elif args.cmd == "add-section":
        con.executemany("INSERT OR IGNORE INTO sections VALUES(?)", [(n,) for n in args.names])
        print("Sections:", ", ".join(r["name"] for r in con.execute("SELECT name FROM sections ORDER BY name")))
    else:
        con.execute("VACUUM INTO ?", (args.path,))
        print("Backup written to", args.path)


if __name__ == "__main__":
    main()
