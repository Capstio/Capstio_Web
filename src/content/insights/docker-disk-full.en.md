---
title: "Free up a disk Docker filled without breaking production"
slug: "docker-disk-full"
date: "2026-12-16"
updated: "2026-12-16"
author: "The Capstio Authors"
category: "guides"
readingTime: 9
description: "Docker filled your VPS disk. Find what is using the space, then clean up from the safest command to the most dangerous, knowing what each one deletes."
lang: "en"
---

One container is stuck in a restart loop and the app returns errors nobody can explain. You SSH in, run `df -h`, and the root disk says 100%. It does not say who ate it.

The tempting fix is the one every forum answer gives: `docker system prune -a`. This post takes the slower road. Read-only commands come first, destructive ones come last, and each one says what it deletes before you run it.

## How do you know the disk is the problem?

A full disk rarely announces itself. You see the side effects instead.

A database refuses writes and the app above it starts failing health checks. A container that writes a PID file or a cache on start crashes, restarts and crashes again. Logs stop growing, so the one place you would look for the error is empty.

If several unrelated things broke at the same time, check the disk before you check the code.

## Which part of the disk is full?

Start with the whole machine. This only reads.

```bash
df -h
```

On our demo server the output looked like this (shortened, and the disk was far from full):

```text
Filesystem                Size      Used Available Use% Mounted on
overlay                  86.1G     29.9G     56.2G  35% /
tmpfs                    64.0M         0     64.0M   0% /dev
shm                       3.9G         0      3.9G   0% /dev/shm
/dev/vdb1                86.1G     29.9G     56.2G  35% /var/lib/docker
```

Look at the `Use%` of the line mounted on `/`, and of `/var/lib/docker` if it has its own line. If either is near 100%, ask Docker how much of that is its own.

```bash
docker system df
```

```text
TYPE            TOTAL     ACTIVE    SIZE      RECLAIMABLE
Images          7         4         879.1MB   166.7MB (18%)
Containers      5         2         12.29kB   0B (0%)
Local Volumes   2         2         80.62MB   0B (0%)
Build Cache     7         0         13.79MB   12.39kB
```

Three numbers matter on each row:

- **TOTAL and ACTIVE**: how many objects exist, and how many a container is using. Seven images, four in use.
- **SIZE**: the disk space that type takes today.
- **RECLAIMABLE**: what Docker thinks it could free without touching anything in use. It is an estimate, not a promise.

Add `-v` to see the same table object by object: every image, container, volume and build cache entry with its size.

```bash
docker system df -v
```

## What is actually taking the space?

Four things fill a Docker host, plus one that `docker system df` does not show.

**Old images.** Every deploy pulls a new image and leaves the previous one behind. On the demo server, `nginx:1.25-alpine` and `nginx:1.26-alpine` sat next to the `1.27` that was running.

**Stopped containers.** One-off migrations, debug shells, a staging stack someone stopped months ago. Each one also keeps its image marked as in use.

**Volumes nobody mounts.** A volume outlives the container that created it. Some are throwaway caches. Some are the only copy of a database.

**Build cache.** If you build images on the server, BuildKit keeps layers so the next build is faster.

**Container logs.** By default Docker writes each container's output to a JSON file and never rotates it. `docker system df` does not count these files. On the demo server, one chatty container had a 39.6 MB log while the Containers row still said 12.29kB.

```bash
sudo sh -c 'du -sh /var/lib/docker/containers/*/*-json.log'
```

```text
39.6M	/var/lib/docker/containers/23ef052096c024564d843d5f61045485a2c2a579f3d3f406b6d17d6ffd25e1df/23ef052096c024564d843d5f61045485a2c2a579f3d3f406b6d17d6ffd25e1df-json.log
8.0K	/var/lib/docker/containers/25ca58ba306a25f4780c7d60a175ab7da9ef69ba62c56d1d62c3a566b8e083a0/25ca58ba306a25f4780c7d60a175ab7da9ef69ba62c56d1d62c3a566b8e083a0-json.log
4.0K	/var/lib/docker/containers/ccdd5b1c7501b62633b5a12ad5ebb56210de745d1e7661f06c3b00fecc74718d/ccdd5b1c7501b62633b5a12ad5ebb56210de745d1e7661f06c3b00fecc74718d-json.log
```

The `sh -c` matters: without it, your own shell expands the `*` before `sudo` runs, and it cannot read that directory.

## In what order should you clean up?

From the command that can hurt least to the one that can hurt most. Stop as soon as you have enough space.

| Command | What it deletes | When to use it |
|---|---|---|
| `docker image prune` | Dangling images only: untagged layers no tag points to | Always safe to try first |
| `docker container prune` | Every stopped container, its writable layer and its log | When you have checked the stopped list |
| `docker volume prune` | Anonymous volumes no container uses (on current Docker) | When you know those volumes are caches |
| `docker system prune -a` | Stopped containers, unused networks, every image no container uses, all build cache | When the first steps were not enough |
| `docker volume rm NAME` | The volume and **all data in it**, for good | Only after a backup, one named volume at a time |

### Step 1: dangling images

This deletes untagged image layers only. A tagged image, old or not, stays.

```bash
docker image prune
```

```text
WARNING! This will remove all dangling images.
Are you sure you want to continue? [y/N] y
Total reclaimed space: 0B
```

Zero is a normal result. The old nginx versions on the demo server still had tags, so they were not dangling.

### Step 2: stopped containers

Look before you delete. This lists stopped containers and changes nothing.

```bash
docker ps -a --filter status=exited --format "table {{.Names}}\t{{.Image}}\t{{.Status}}"
```

```text
NAMES          IMAGE                STATUS
db-staging     postgres:16-alpine   Exited (0) 32 seconds ago
debug-shell    alpine:3.20          Exited (0) 38 seconds ago
migrate-0412   node:20-alpine       Exited (0) 43 seconds ago
```

`docker container prune` deletes every container in that list. You lose any file a container wrote outside a volume, and its logs. A container you stopped on purpose and meant to start again is gone too.

```bash
docker container prune
```

```text
WARNING! This will remove all stopped containers.
Are you sure you want to continue? [y/N] y
Deleted Containers:
5311a5bf1e5e9331c97d7f3d8492180090581347d52d21debfb88ee9cf55c90a
321cead58cd55f154cdc848187526f40254fd73abe87fe43a5ad8bd7719b978a
55bce40cc3c1ef21a652085c1832ef6b72a1df7ef1e76b8cdef3b60f9fc857f7

Total reclaimed space: 0B
```

It freed almost nothing by itself. Its effect shows on the next run of `docker system df`: reclaimable images went from 166.7MB to 359.6MB. The images those containers held are now unused.

### Step 3: look at the volumes, do not delete them yet

This only lists volumes that no container, running or stopped, refers to.

```bash
docker volume ls -f dangling=true
```

```text
DRIVER    VOLUME NAME
local     7a4d17e3000996b05452ddbdb9233cb55ef32d898659e686d7629675240519b4
local     pgdata-staging
```

The long hex name is an anonymous volume, here a throwaway cache. `pgdata-staging` is the data of the staging database removed in step 2. "Dangling" only means no container points at it. It does not mean the data is worthless.

On the Docker version we tested (29), `docker volume prune` removes anonymous volumes only, and its warning says so. Older versions also removed named volumes. Read the warning before you answer `y`.

```bash
docker volume prune
```

```text
WARNING! This will remove anonymous local volumes not used by at least one container.
Are you sure you want to continue? [y/N] y
Deleted Volumes:
7a4d17e3000996b05452ddbdb9233cb55ef32d898659e686d7629675240519b4

Total reclaimed space: 52.43MB
```

### Step 4: everything unused, last

`docker system prune -a` deletes every stopped container, every network no container uses, every image no container uses, and all build cache. It does not touch volumes unless you add `--volumes`. The output below is shortened where it repeats.

```bash
docker system prune -a
```

```text
WARNING! This will remove:
  - all stopped containers
  - all networks not used by at least one container
  - all images without at least one container associated to them
  - all build cache

Are you sure you want to continue? [y/N] y
Deleted Images:
untagged: alpine:3.20
untagged: myapp:latest
deleted: sha256:084f9ed755782e2b9afe1e72ce695cd525afd5d2ae394f2ad90576b32ee0d590
...
untagged: nginx:1.25-alpine
...
untagged: nginx:1.26-alpine
...
untagged: node:20-alpine
...

Deleted build cache objects:
2wxhioxg0f6ib1km4c2y2fmv2
...

Total reclaimed space: 370.8MB
```

The running `web` and `db` containers, their images and the `pgdata` volume were untouched.

## Will this delete my database?

Not by itself, if the database container is running. No prune command removes a running container, its image or a volume it mounts. On the demo server, `db` and `pgdata` came through all four steps.

The risk is in the gaps.

- **`docker system prune -a` deletes images you will need.** `myapp:latest` was in the list because no container used it at that moment. Your next deploy or rollback must pull or build it again. If the registry is down, so is the rollback.
- **A stopped database is not protected.** Step 2 removed `db-staging`. Its volume survived, but only as one more line in a list of "dangling" volumes.
- **`docker volume rm` is final.** There is no trash and no undo. Check that nothing uses the volume first; an empty table means no container, running or stopped, refers to it:

```bash
docker ps -a --filter volume=pgdata-staging
```

```text
CONTAINER ID   IMAGE     COMMAND   CREATED   STATUS    PORTS     NAMES
```

Then, and only after you have a backup or are sure you do not want the data, remove it. This deletes the volume and every file in it, permanently.

```bash
docker volume rm pgdata-staging
```

```text
pgdata-staging
```

## How does Capstio help with this?

[Capstio](/features/docker) shows a server's containers, images, volumes and networks over SSH, in the same window as your other servers. Before you clean up, it shows how much space you would reclaim. You decide with the number in front of you, not after.

Destructive Docker cleanup is marked as dangerous, and you retype the host name to confirm. It is a pause for the day you are connected to production but meant to clean staging. Every button also shows the equivalent shell command with a copy button, so you can read exactly what will run, or run it yourself.

The [app list](/features/apps) shows the apps on a server in one list, whether they run on Docker Compose, PM2 or systemd. It is a quick way to see what lives there before you delete images or volumes.

## How do you stop it from filling up again?

**Cap container logs.** Put the limits in the Docker daemon config. Each container then keeps at most three log files of 10 MB.

```json title="/etc/docker/daemon.json"
{
  "log-driver": "json-file",
  "log-opts": {
    "max-size": "10m",
    "max-file": "3"
  }
}
```

The daemon reads this file when it starts, so restart Docker in a quiet window. The limits only apply to containers created afterwards. On our demo server, a container created before the change kept no limit:

```bash
docker inspect --format "{{.Name}} {{.HostConfig.LogConfig}}" old-app new-app
```

```text
/old-app {json-file map[]}
/new-app {json-file map[max-file:3 max-size:10m]}
```

Recreate older containers to give them the limit.

**Schedule the safe part of the cleanup.** Only the steps that cannot touch data or tagged images belong in a timer. This removes dangling images, and build cache unused for a week.

```text title="/etc/cron.d/docker-cleanup"
0 4 * * 0 root docker image prune -f && docker builder prune -f --filter until=168h
```

Keep `docker system prune -a` and anything with volumes out of cron. Those deserve a human reading the list.

## What to do right now

Open a shell on your busiest server and run `docker system df` and the log `du` command above. If the logs are the big number, add the log limits before you delete anything.
