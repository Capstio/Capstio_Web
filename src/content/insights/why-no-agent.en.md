---
title: "Why Capstio installs no agent on your server, and what that costs"
slug: "why-no-agent"
date: "2026-12-16"
updated: "2026-12-16"
author: "The Capstio Authors"
category: "engineering"
readingTime: 9
description: "Capstio manages servers over standard SSH with no agent on the VPS. What you gain, what you give up, the limits we state openly, and how to verify it yourself."
lang: "en"
---

You paste one install line from a dashboard's setup page and the server shows up in a nice web UI a minute later. Then you list the running services and find a new one. It starts at boot, it talks to a server you do not run, and you never chose what it may do.

So what permissions does this thing have on your machine? Who can send it instructions? What happens to every server it runs on if that vendor has a bad day?

This post explains why Capstio has no such program on your server. It also covers what that choice costs, and how to check our claims without taking our word for them.

## What is an agent, and why is it so common?

An agent is a small program a management tool installs on each server. It runs all the time, usually as a system service. It collects metrics, ships logs and carries out commands sent from the vendor's side, often over a connection it opens outward.

The design is common for good reasons. An agent keeps working when your laptop is closed, so it can record history and send alerts at night. Its outbound connection reaches servers behind NAT without opening a port. And one web dashboard can talk to many servers through it.

None of that is wrong. It is a trade, and it is worth knowing what you trade.

## What does an agent cost you?

**Attack surface.** An agent is a long-running process that takes instructions from somewhere else. Many need root to read logs and manage services. Whoever controls the other end, or its update channel, can reach every server where it runs.

**Something else to keep updated.** Each agent is one more package per server, with its own releases and its own security fixes. Across a fleet, versions drift.

**Privileges you did not design.** Your SSH setup is yours: which users exist, which keys they hold, what `sudo` allows. An agent arrives with its own idea of access, and it sits outside the rules you wrote.

## What does Capstio do instead?

Capstio is a native Mac app that connects over standard SSH only. No agent is installed on the VPS. There is no relay server between your Mac and your server: the connection goes straight from one to the other.

On the server, Capstio is an SSH session like any other. It logs in as a user you created, with credentials you set up, and runs the commands you would type. Every button shows the equivalent shell command with a copy button, so you can read exactly what will run.

That means the controls you already have keep working. `AllowUsers`, `authorized_keys`, `sudo` rules and your firewall all apply to Capstio. Every login appears in your auth log. To revoke access, remove the key. Our guide to [hardening SSH without locking yourself out](/insights/ssh-hardening) covers those controls, and [Capstio's SSH security tools](/features/ssh-security) manage them over the same SSH connection.

## What do you give up?

No agent means nothing of ours runs on the server when you are not connected. That has consequences, and you should weigh them before you choose.

**The server needs the tools already.** Some features rely on Docker, PM2 or systemd already being on the server. Capstio works with what is there.

**Alerts only while Capstio is open.** Capstio checks your servers from your Mac. When the app is closed or the Mac is off, there are no checks and no alerts. If you need alerts at 3 a.m. with the laptop shut, you need something that runs elsewhere.

**Your Mac must reach the server over SSH.** A server you cannot SSH into from where you are is one Capstio cannot manage either.

The [comparison page](/compare) sets Capstio next to other ways of managing servers, if you are weighing those trade-offs.

## What leaves your Mac, and what are the limits?

Agentless is about the server. Your Mac also talks to the outside world, so here is the full list.

| Data | Leaves? | Where it goes |
|---|---|---|
| Private keys, SSH passwords, AI provider API keys | Never in readable form | Keychain / Secure Enclave |
| The workspace vault key | Never in readable form | The server only stores a wrapped copy per device |
| Hosts, SSH keys, secrets, recipes, templates, tunnels, settings | Yes, **ciphertext only** | Supabase, ChaCha20-Poly1305 encrypted on the Mac before sending |
| Audit log detail | Yes, **ciphertext only** | Supabase; the type, result and time stay readable |
| Sync metadata | Yes, in the clear | For example how many hosts, who edited when |
| Terminal output, logs, metrics, config file contents | **Never** to Supabase | Stay on the Mac |
| Context sent to AI | Yes, after masking secrets | Straight to `api.anthropic.com` / `api.openai.com` with your own key, **never through Capstio servers**; no network at all with local Ollama |
| Feedback you send | Yes, when you choose to send it | IP, hostname, email and secrets stripped on the Mac first |
| Usage stats, automatic crash reports | **Do not exist** | The app embeds no analytics SDK |

If you never sign in, the app runs fully in local mode with the Keychain and nothing is synced. It still checks for updates, and it sends context to an AI provider if you turn AI on.

Three limits belong next to that table, not under it.

**End-to-end encryption protects content, not metadata.** The team vault is end-to-end encrypted and the server stores only ciphertext. It still knows how many hosts a workspace has, and who changed what and when. It cannot read the content.

**Masking secrets before AI is best effort, not a guarantee.** The filter is pattern-based. A secret whose name hints at nothing can still slip through. If you need certainty, use a local model through Ollama.

**Losing every device and the recovery key means losing team data.** There is a recovery key you hold. If it is gone along with every device, no one can restore the data for you. That is the direct consequence of a server that cannot read your vault, not an oversight.

The [security page](/security) covers the same design in more detail.

## How can you verify this yourself?

You do not have to trust this post. Here is how to check it.

**On your Mac**, run a network monitor such as Little Snitch and watch which hosts the app contacts. Expect your servers over SSH and the update check. Supabase appears when you are signed in, your AI provider when AI is on, and feedback when you send it. Anything else is worth asking us about.

**On the server**, look at the processes while you are connected and after you disconnect. On our demo server we connected with plain `ssh`, the same protocol Capstio uses. This is the process list during the session, shortened:

```bash
ps aux
```

```text
USER         PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND
root           1  0.1  0.1  21336 11688 ?        Ss   03:46   0:00 /sbin/init
root          22  0.0  0.1  41964 12720 ?        S<s  03:47   0:00 /usr/lib/systemd/systemd-journald
systemd+      69  0.0  0.1  21312  8596 ?        Ss   03:47   0:00 /usr/lib/systemd/systemd-resolved
message+      79  0.0  0.0   9620  3984 ?        Ss   03:47   0:00 @dbus-daemon --system --address=systemd: --nofork --nopidfile --systemd-activation --syslog-only
root          81  0.0  0.0  17848  7912 ?        Ss   03:47   0:00 /usr/lib/systemd/systemd-logind
deploy       146  0.0  0.1  19732  9556 ?        Ss   03:48   0:00 /usr/lib/systemd/systemd --user
deploy       147  0.0  0.0  22268  3412 ?        S    03:48   0:00 (sd-pam)
root         188  0.0  0.1  16236  8948 ?        Ss   03:48   0:00 sshd: deploy [priv]
deploy       199  0.0  0.0  16460  6552 ?        S    03:48   0:00 sshd: deploy@notty
deploy       200  0.0  0.0   2708  1676 ?        Ss   03:48   0:00 sleep 1800
root         782  0.0  0.0  12124  7448 ?        Ss   03:49   0:00 sshd: /usr/sbin/sshd -D [listener] 0 of 10-100 startups
...
deploy       912  0.0  0.0   8032  3880 ?        R    03:50   0:00 ps aux
```

The session is the `sshd: deploy` lines plus whatever command it runs, here `sleep 1800`. To see only SSH sessions:

```bash
ps aux | grep "[s]shd: "
```

After every session closed, only the listener was left:

```text
root         782  0.0  0.0  12124  7320 ?        Ss   03:49   0:00 sshd: /usr/sbin/sshd -D [listener] 0 of 10-100 startups
```

Then list what runs all the time, and account for every line:

```bash
systemctl list-units --type=service --state=running --no-pager
```

```text
  UNIT                     LOAD   ACTIVE SUB     DESCRIPTION
  dbus.service             loaded active running D-Bus System Message Bus
  ssh.service              loaded active running OpenBSD Secure Shell server
  systemd-journald.service loaded active running Journal Service
  systemd-logind.service   loaded active running User Login Management
  systemd-resolved.service loaded active running Network Name Resolution
  user@1001.service        loaded active running User Manager for UID 1001

Legend: LOAD   → Reflects whether the unit definition was properly loaded.
        ACTIVE → The high-level unit activation state, i.e. generalization of SUB.
        SUB    → The low-level unit activation state, values depend on unit type.

6 loaded units listed.
```

A process or service you cannot explain is worth chasing, whatever tool put it there.

## Your next step

Pick one server and run that `systemctl` command today. Write down who installed each running service, and why.
