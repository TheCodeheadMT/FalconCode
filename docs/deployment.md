# Running FalconCode

| Where | Use it for | Accounts | Updates |
|---|---|---|---|
| [This computer](#this-computer) | Trying things out, with made-up cadets | Test accounts | Restart it |
| [mimir](#mimir-kubernetes) | The class server | Real | Automatic after each push to `main` |
| [Docker Compose](#docker-compose) | Any other server | Real | By hand |
| [Python only](#python-only) | A Linux server without Docker | Real | By hand |
| [GitHub Pages](#github-pages-demo) | A public demo | None | Automatic after each push to `main` |

After a new install, do the [first setup](#first-setup). Before real cadets sign in, read [Before class use](#before-class-use).

## What a push to `main` does

1. `.github/workflows/ci.yml` runs the tests, builds a container image and tells mimir to use it.
2. `.github/workflows/pages.yml` runs the tests and publishes the public demo.

If a test fails, neither one deploys. Pushes to other branches deploy nothing.

## This computer

    python -m venv .venv
    .venv/Scripts/python -m pip install -r requirements.txt
    .venv/Scripts/python -m server.demo

On Linux or macOS, use `.venv/bin/python`.

Open http://localhost:8110 for the game, or http://localhost:8110/instructor for the instructor page. Test accounts, including an instructor, are listed at the top of `server/demo.py`. Set `PORT` to use another port. To start over, stop the demo and delete `data/demo.db`.

## mimir (Kubernetes)

mimir runs the image from GitHub's container registry. Its Kubernetes files are in the private `mimir-gitops` repository, under `workloads/falconcode`. After the tests pass, `ci.yml` writes the new image tag there, and Argo CD updates the server. This needs a repository secret named `GITOPS_TOKEN` that can push to `mimir-gitops`.

Run setup commands from any computer where `kubectl` reaches mimir:

    kubectl -n falconcode exec deploy/falconcode -- python -m server.manage add-section M1A M3C
    kubectl -n falconcode exec deploy/falconcode -- python -m server.manage add-instructor you@school.edu

Check which version is running, and whether it is healthy:

    kubectl -n falconcode get pods
    kubectl -n falconcode get deploy falconcode -o jsonpath='{.spec.template.spec.containers[0].image}'

The end of the image name is the commit it was built from.

- **Settings:** change them in `mimir-gitops`, in `workloads/falconcode/deployment.yaml`. Argo CD undoes changes made directly on the server.
- **Undo an update:** revert the latest `falconcode: deploy` commit in `mimir-gitops` and push. The next push to `main` here deploys again.
- **Database:** it is on the `falcon-data` volume, so updates keep it. Keep `replicas: 1` and `type: Recreate`, because only one server may use the database.
- **Lesson numbers:** lessons were once numbered 11 to 21 and are now 1 to 10. The server moves saved progress to the new numbers when it starts. An older version of the server can't read the new numbers, so back up the database before this update if you might go back.

## Docker Compose

    docker compose up -d --build
    docker compose exec falconcode python -m server.manage add-section M1A M3C
    docker compose exec falconcode python -m server.manage add-instructor you@school.edu

The game is on port 8000. Change settings in `compose.yaml`. To update:

    git pull
    docker compose up -d --build

The database is on the `falcon-data` volume, so updates keep it. `docker compose down -v` deletes it.

## Python only

This needs Python 3.10 or newer.

    python3 -m venv .venv
    .venv/bin/pip install -r requirements.txt
    .venv/bin/python -m server.manage add-section M1A M3C
    .venv/bin/python -m server.manage add-instructor you@school.edu
    .venv/bin/uvicorn server.app:app --host 0.0.0.0 --port 8000 --proxy-headers

The last command stops when you close the terminal, so run it as a system service on a real server. To update, run `git pull` and the `pip install` line again, then restart it. The database is `data/falcon.db`.

## GitHub Pages demo

    .venv/Scripts/python -m server.pages site

This builds a version that needs no server, in the `site` folder. To publish it from GitHub, choose **GitHub Actions** as the source under Settings > Pages.

The demo has no accounts, instructor page or shared leaderboard, and progress stays in the visitor's browser. It doesn't check callsigns, because nobody else sees them. **Explore with everything unlocked** opens instructor mode: every lesson is finished, every upgrade is free but none is installed yet, and all training levels and campaign games are open. The site is public, so it leaves out the course answers and the **Show answer** button. Games use built-in results for any program the visitor hasn't written.

## First setup

`server.manage` has three commands. Run them the way your server's section above shows.

| Command | What it does |
|---|---|
| `add-section M1A M3C` | Adds sections. Everyone needs one to choose a callsign, instructors included |
| `add-instructor you@school.edu` | Creates an instructor and prints their access code once |
| `backup data/backup-DATE.db` | Writes a safe copy of the live database. The file must not exist yet |

Then sign in at `/instructor`. The Roster tab enrolls cadets, adds sections and replaces a cadet's lost code. Choose **Play the game** for instructor mode, where everything is open.

There is no way to replace an instructor's lost code yet. `add-instructor` stops with an error if the email is already in use, so add a new account with a different email.

## Settings

| Variable | Default | Meaning |
|---|---|---|
| `FALCON_HTTPS` | `0` | Set to `1` once the site is served over HTTPS. Sign-in cookies then travel only over HTTPS, so sign-in stops working on a plain `http://` address |
| `FORWARDED_ALLOW_IPS` | `127.0.0.1,::1` | Addresses of the proxies to trust. See the note on sign-in limits below |
| `FALCON_DB` | `data/falcon.db` | Where the database is |

## Before class use

- **Use HTTPS.** Without it, access codes and progress cross the network unprotected. The setting is `0` in `compose.yaml` and was `0` in mimir's files when this was written.
- **Set up the proxy.** It must pass the original Host header, or the server refuses every sign-in.
- **Check sign-in limits.** The server allows 300 wrong codes from one address in 15 minutes. If the proxy isn't in `FORWARDED_ALLOW_IPS`, everyone behind it counts as one address.
- **Run one server only.** The database is a single SQLite file.
- **Back up daily**, and keep copies on another computer.

## Back up and restore

Each backup needs a new file name. On mimir:

    kubectl -n falconcode exec deploy/falconcode -- python -m server.manage backup data/backup-DATE.db
    kubectl -n falconcode exec deploy/falconcode -- cat data/backup-DATE.db > backup-DATE.db

Run the second line in Bash. Windows PowerShell can damage the file.

With Docker Compose:

    docker compose exec falconcode python -m server.manage backup data/backup-DATE.db
    docker compose cp falconcode:/app/data/backup-DATE.db .

With Python only, run `.venv/bin/python -m server.manage backup data/backup-DATE.db`, then copy the file.

Restoring replaces everything since that backup and can't be undone, so back up the current database first. Run this in the same place as `server.manage`, with the backup in the `data` folder:

    python -c "import sqlite3; sqlite3.connect('data/backup-DATE.db').backup(sqlite3.connect('data/falcon.db'))"

Backups hold cadet emails and progress. Store them as you would other student records.
