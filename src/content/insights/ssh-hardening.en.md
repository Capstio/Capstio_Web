---
title: "Harden SSH on your VPS without locking yourself out"
slug: "ssh-hardening"
date: "2026-12-16"
updated: "2026-12-16"
author: "The Capstio Authors"
category: "guides"
readingTime: 10
description: "Turn off password and root logins on a VPS without losing access: keep a second session open, back up the config, test a fresh login, then disconnect."
lang: "en"
---

You turn off password login, restart `sshd`, and close the terminal. You open a new one and the server answers `Permission denied (publickey)`. Your key was never installed, and the only session that could fix it is the one you just closed.

That is the real risk of SSH hardening: not an attacker, but you, locked out of your own server. Most guides list the settings and stop there. The settings are the easy part. The order you apply them in decides whether you can still log in tomorrow.

So this guide changes the order. First you build a way back in. Only then do you edit a single line.

Every command below was run on an Ubuntu 24.04 demo server with OpenSSH 9.6. The output is what it printed. Our demo host is called `vps-demo` and the login user is `deploy`; use your own.

## What do you need before you change anything?

**A lifeboat session.** Open a second SSH session to the server and leave it alone. Reloading or restarting the SSH service does not end sessions that are already open. On the demo server, a session opened before any change survived every reload, a port change and a socket restart.

**A key that already works.** Install your public key from your own machine:

```bash
ssh-copy-id deploy@vps-demo
```

```text
/usr/bin/ssh-copy-id: INFO: Source of key(s) to be installed: "/root/.ssh/id_ed25519.pub"
/usr/bin/ssh-copy-id: INFO: attempting to log in with the new key(s), to filter out any that are already installed
/usr/bin/ssh-copy-id: INFO: 1 key(s) remain to be installed -- if you are prompted now it is to install the new keys

Number of key(s) added: 1

Now try logging into the machine, with:   "ssh 'deploy@vps-demo'"
and check to make sure that only the key(s) you wanted were added.
```

Then prove the key works on its own, with passwords out of the picture:

```bash
ssh -o PreferredAuthentications=publickey deploy@vps-demo "echo key login works"
```

```text
key login works
```

**A backup of the config.** One copy, next to the original, before any edit:

```bash
sudo cp /etc/ssh/sshd_config /etc/ssh/sshd_config.bak
```

**The way in when SSH is gone.** Find your provider's web console or recovery console now, while you are calm. Log in to it once, and check you know the password of a user who can use `sudo` there. A console that asks for a password you never set is no way in. If everything else fails, that console is the only door left.

## Which settings does the server actually use?

Do not trust what you see in `sshd_config`. On Ubuntu, the file starts with `Include /etc/ssh/sshd_config.d/*.conf`, and for most options sshd keeps the first value it reads. A file in that folder can quietly override your edit.

Some VPS images ship such a file. On the demo server we added one, as a provider image might:

```bash
ls /etc/ssh/sshd_config.d/
```

```text
50-cloud-init.conf
```

Ask sshd for its effective settings instead of reading files. It answers with the values it would use right now, after every include and default. `sshd -T` prints them, and `grep` keeps the lines this guide changes:

```bash
sudo sshd -T | grep -Ei "^(port|permitrootlogin|passwordauthentication|kbdinteractiveauthentication|pubkeyauthentication|allowusers) "
```

```text
port 22
permitrootlogin without-password
pubkeyauthentication yes
passwordauthentication yes
kbdinteractiveauthentication no
```

## What should you change, step by step?

Open `/etc/ssh/sshd_config` with `sudo` in your editor and set these lines. Each one locks someone out, so check who before you save.

```text title="/etc/ssh/sshd_config"
PermitRootLogin no
PasswordAuthentication no
KbdInteractiveAuthentication no
AllowUsers deploy
```

- **`PasswordAuthentication no`** and **`KbdInteractiveAuthentication no`**: logins need a key. Anyone, including a teammate, who only has a password loses access.
- **`PermitRootLogin no`**: nobody logs in as root over SSH, even with a key. You work as a normal user and use `sudo`, so make sure that user has it.
- **`AllowUsers deploy`**: every account not on the list is refused. List every person and every deploy bot that needs SSH, separated by spaces.

Now ask sshd again. On the demo server, one line did not change:

```text
permitrootlogin no
passwordauthentication yes
allowusers deploy
```

Password login was still on, because `50-cloud-init.conf` set it first. Back that file up too, then set the same option there:

```bash
sudo cp /etc/ssh/sshd_config.d/50-cloud-init.conf /etc/ssh/sshd_config.d/50-cloud-init.conf.bak
```

The `.bak` name matters: the `Include` line only reads files ending in `.conf`. After changing `yes` to `no` in that file, `sshd -T` finally agreed:

```text
permitrootlogin no
passwordauthentication no
allowusers deploy
```

### What about changing the port?

Changing the SSH port is not a security measure. It makes the bots that knock on port 22 go elsewhere, so your logs get quieter. Anyone who scans every port still finds SSH. Keys, no passwords and no root login are what protect you.

If you still want a quieter log, the port is the step most likely to lock you out. Two traps showed up on the demo server.

First, open the new port in the firewall **before** you move SSH to it:

```bash
sudo ufw allow 2222/tcp
```

```text
Rules updated
Rules updated (v6)
```

Second, on Ubuntu 24.04 the listening socket belongs to systemd (`ssh.socket`), not to sshd. After setting `Port 2222` and reloading, sshd still listened on 22 only:

```bash
sudo ss -tlnp | grep -E ":(22|2222) "
```

```text
LISTEN 0      4096         0.0.0.0:22         0.0.0.0:*    users:(("sshd",pid=101,fd=3),("systemd",pid=1,fd=46))
LISTEN 0      4096            [::]:22            [::]:*    users:(("sshd",pid=101,fd=4),("systemd",pid=1,fd=50))
```

The port moved only after systemd regenerated the socket:

```bash
sudo systemctl daemon-reload && sudo systemctl restart ssh.socket
```

Running the same `ss` command again showed the new port:

```text
LISTEN 0      4096         0.0.0.0:2222       0.0.0.0:*    users:(("systemd",pid=1,fd=45))
LISTEN 0      4096            [::]:2222          [::]:*    users:(("systemd",pid=1,fd=46))
```

## How do you check before you disconnect?

**Validate the syntax.** `sshd -t` reads the whole config and prints nothing when it is valid. On the demo server, a typo looked like this:

```bash
sudo sshd -t
```

```text
/etc/ssh/sshd_config line 42: unsupported option "nope".
```

Fix the line, then run it again until it prints nothing. Never reload with an error on screen.

**Apply it.** `reload` tells the running sshd to read its config again. On Ubuntu and Debian the service is called `ssh`. Open sessions stay up.

```bash
sudo systemctl reload ssh
```

**Test from a new terminal.** Not the lifeboat: open a third one. The key login must work:

```bash
ssh deploy@vps-demo "echo new session OK as \$(whoami)"
```

```text
new session OK as deploy
```

And the doors you closed must stay closed:

```bash
ssh -o PubkeyAuthentication=no deploy@vps-demo true
```

```text
deploy@vps-demo: Permission denied (publickey).
```

```bash
ssh root@vps-demo true
```

```text
root@vps-demo: Permission denied (publickey).
```

Close the lifeboat only when all three behave.

## What if it breaks?

**If you still have the lifeboat**, put the backup back, check it and reload. This throws away every change you made since the backup:

```bash
sudo cp /etc/ssh/sshd_config.bak /etc/ssh/sshd_config && sudo sshd -t && sudo systemctl reload ssh
```

If you edited a file in `sshd_config.d`, copy its `.bak` back the same way. If you changed the port, also run the `daemon-reload` and `ssh.socket` restart above, and check the firewall still allows the port you return to.

We hit that last trap on the demo server. After restoring port 22, new connections hung: the firewall only allowed 2222. The lifeboat was still open, but on a server without one, the only fix is the console.

**If you have no session left**, use the provider's console. Log in there, restore the backup with the same command, and open the port you need:

```bash
sudo ufw allow 22/tcp
```

```text
Rule added
Rule added (v6)
```

## How does Capstio do this?

[SSH hardening in Capstio](/features/ssh-security) follows the same order as this guide. It backs up the config, validates it, **tests a new connection**, and rolls back automatically if that connection fails. Every button also shows the equivalent shell command with a copy button, so you can see what runs on your server.

It also manages Linux users: create, lock, delete, grant sudo, and manage `authorized_keys`. It helps with the "who loses access" check before you set `AllowUsers`. The [security page](/security) explains how Capstio connects: over standard SSH, with no agent on your server.

## What should you watch afterwards?

Read the login log. On Ubuntu and Debian the file is `/var/log/auth.log`, on the RHEL family `/var/log/secure`. The systemd journal has the same entries:

```bash
sudo journalctl -u ssh --since today
```

That output is long. Keep the refused logins:

```bash
sudo journalctl -u ssh --since today | grep -E "Invalid user|not allowed"
```

```text
Dec 16 03:48:35 vps-demo sshd[304]: User root from 192.168.155.3 not allowed because not listed in AllowUsers
Dec 16 03:48:57 vps-demo sshd[685]: Invalid user admin from 192.168.155.3 port 57852
Dec 16 03:48:57 vps-demo sshd[687]: Invalid user oracle from 192.168.155.3 port 57868
Dec 16 03:48:57 vps-demo sshd[689]: User root from 192.168.155.3 not allowed because not listed in AllowUsers
Dec 16 03:48:57 vps-demo sshd[691]: User ubuntu from 192.168.155.3 not allowed because not listed in AllowUsers
```

To block an address, insert the rule at the top. `ufw` uses the first rule that matches, and a deny added at the end sits below your SSH allow rule:

```bash
sudo ufw insert 1 deny from 203.0.113.7
```

```text
Rule inserted
```

```bash
sudo ufw status numbered
```

```text
Status: active

     To                         Action      From
     --                         ------      ----
[ 1] Anywhere                   DENY IN     203.0.113.7
[ 2] 2222/tcp                   ALLOW IN    Anywhere
[ 3] 2222/tcp (v6)              ALLOW IN    Anywhere (v6)
```

Capstio reads the same logins for you: 24 hours of SSH logins with failure counts, IP addresses, attempted usernames and an hourly chart. You can block an IP from there in one click.

## Your next step

Open a second session to your server now, then run the `sshd -T` command above. Before you change anything, you will know what your server really allows.
