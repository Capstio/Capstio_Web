---
title: "Siết chặt SSH trên VPS mà không tự khoá mình ở ngoài"
slug: "ssh-hardening"
date: "2026-12-16"
updated: "2026-12-16"
author: "The Capstio Authors"
category: "guides"
readingTime: 10
description: "Tắt đăng nhập bằng mật khẩu và bằng root trên VPS mà không mất quyền vào: giữ sẵn phiên thứ hai, backup cấu hình, thử một phiên mới rồi mới ngắt kết nối."
lang: "vi"
---

Bạn tắt đăng nhập bằng mật khẩu, restart `sshd`, rồi đóng terminal. Mở terminal mới, server trả về `Permission denied (publickey)`. Key của bạn chưa từng được cài, và phiên duy nhất có thể sửa lỗi là phiên bạn vừa đóng.

Đó mới là rủi ro thật khi siết SSH: không phải kẻ tấn công, mà là chính bạn bị khoá ngoài server của mình. Phần lớn bài hướng dẫn liệt kê các dòng cấu hình rồi dừng. Cấu hình là phần dễ. Thứ tự áp dụng mới quyết định ngày mai bạn còn đăng nhập được hay không.

Vì vậy bài này đổi thứ tự. Trước hết bạn dựng sẵn đường quay về. Chỉ sau đó mới sửa dòng cấu hình đầu tiên.

Mọi lệnh dưới đây đã chạy trên một server demo Ubuntu 24.04 với OpenSSH 9.6, output là output thật. Host demo tên `vps-demo`, user đăng nhập là `deploy`; bạn thay bằng của mình.

## Cần chuẩn bị gì trước khi đổi bất cứ thứ gì?

**Một phiên cứu sinh.** Mở phiên SSH thứ hai tới server và để yên đó. Reload hay restart dịch vụ SSH không cắt các phiên đang mở. Trên server demo, một phiên mở từ trước khi đổi gì đã sống sót qua mọi lần reload, một lần đổi port và một lần restart socket.

**Một key đã chạy được.** Cài public key từ máy của bạn:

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

Rồi chứng minh key tự nó vào được, không cần tới mật khẩu:

```bash
ssh -o PreferredAuthentications=publickey deploy@vps-demo "echo key login works"
```

```text
key login works
```

**Một bản backup cấu hình.** Một bản sao nằm cạnh bản gốc, trước mọi chỉnh sửa:

```bash
sudo cp /etc/ssh/sshd_config /etc/ssh/sshd_config.bak
```

**Lối vào khi SSH không còn.** Tìm ngay console web hoặc console cứu hộ của nhà cung cấp, lúc bạn còn bình tĩnh. Đăng nhập thử một lần, và chắc chắn bạn biết mật khẩu của một user dùng được `sudo` ở đó. Console đòi một mật khẩu bạn chưa từng đặt thì cũng như không có. Khi mọi cách khác hỏng, console đó là cánh cửa cuối cùng.

## Server thật sự đang dùng cấu hình nào?

Đừng tin những gì bạn đọc trong `sshd_config`. Trên Ubuntu, file này mở đầu bằng `Include /etc/ssh/sshd_config.d/*.conf`, và với phần lớn tuỳ chọn, sshd giữ giá trị đầu tiên nó đọc được. Một file trong thư mục đó có thể lặng lẽ ghi đè chỗ bạn vừa sửa.

Một số image VPS có sẵn file như vậy. Trên server demo, chúng tôi thêm một file giống cách image của nhà cung cấp hay làm:

```bash
ls /etc/ssh/sshd_config.d/
```

```text
50-cloud-init.conf
```

Hãy hỏi thẳng sshd thay vì đọc từng file. Nó trả lời bằng giá trị nó sẽ dùng ngay lúc này, sau mọi include và mặc định. `sshd -T` in ra cấu hình hiệu lực, còn `grep` giữ lại những dòng bài này sẽ đổi:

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

## Đổi những gì, theo từng bước?

Mở `/etc/ssh/sshd_config` bằng trình soạn thảo với `sudo` và đặt các dòng sau. Dòng nào cũng khoá ai đó ở ngoài, nên xem kỹ là ai trước khi lưu.

```text title="/etc/ssh/sshd_config"
PermitRootLogin no
PasswordAuthentication no
KbdInteractiveAuthentication no
AllowUsers deploy
```

- **`PasswordAuthentication no`** và **`KbdInteractiveAuthentication no`**: đăng nhập phải có key. Ai chỉ có mật khẩu, kể cả đồng nghiệp, sẽ mất quyền vào.
- **`PermitRootLogin no`**: không ai đăng nhập bằng root qua SSH nữa, có key cũng không. Bạn làm việc bằng user thường và dùng `sudo`, nên chắc chắn user đó có quyền `sudo`.
- **`AllowUsers deploy`**: mọi tài khoản không có trong danh sách đều bị từ chối. Ghi đủ từng người và từng bot deploy cần SSH, cách nhau bằng dấu cách.

Giờ hỏi lại sshd. Trên server demo, có một dòng không đổi:

```text
permitrootlogin no
passwordauthentication yes
allowusers deploy
```

Đăng nhập bằng mật khẩu vẫn bật, vì `50-cloud-init.conf` đã đặt nó trước. Backup luôn file đó, rồi sửa đúng tuỳ chọn ấy trong file:

```bash
sudo cp /etc/ssh/sshd_config.d/50-cloud-init.conf /etc/ssh/sshd_config.d/50-cloud-init.conf.bak
```

Đuôi `.bak` là có chủ đích: dòng `Include` chỉ đọc file kết thúc bằng `.conf`. Sau khi đổi `yes` thành `no` trong file đó, `sshd -T` mới chịu đồng ý:

```text
permitrootlogin no
passwordauthentication no
allowusers deploy
```

### Còn chuyện đổi port thì sao?

Đổi port SSH không phải biện pháp bảo mật. Nó chỉ làm đám bot gõ cửa port 22 đi chỗ khác, để log của bạn yên tĩnh hơn. Ai quét toàn bộ port vẫn tìm ra SSH. Thứ bảo vệ bạn là key, không mật khẩu và không đăng nhập root.

Nếu vẫn muốn log yên tĩnh hơn, thì đổi port lại là bước dễ khoá bạn ở ngoài nhất. Server demo lộ ra hai cái bẫy.

Thứ nhất, mở port mới trên firewall **trước khi** chuyển SSH sang đó:

```bash
sudo ufw allow 2222/tcp
```

```text
Rules updated
Rules updated (v6)
```

Thứ hai, trên Ubuntu 24.04 socket lắng nghe thuộc về systemd (`ssh.socket`), không phải sshd. Sau khi đặt `Port 2222` và reload, sshd vẫn chỉ nghe ở port 22:

```bash
sudo ss -tlnp | grep -E ":(22|2222) "
```

```text
LISTEN 0      4096         0.0.0.0:22         0.0.0.0:*    users:(("sshd",pid=101,fd=3),("systemd",pid=1,fd=46))
LISTEN 0      4096            [::]:22            [::]:*    users:(("sshd",pid=101,fd=4),("systemd",pid=1,fd=50))
```

Port chỉ đổi sau khi systemd tạo lại socket:

```bash
sudo systemctl daemon-reload && sudo systemctl restart ssh.socket
```

Chạy lại đúng lệnh `ss` ở trên thì thấy port mới:

```text
LISTEN 0      4096         0.0.0.0:2222       0.0.0.0:*    users:(("systemd",pid=1,fd=45))
LISTEN 0      4096            [::]:2222          [::]:*    users:(("systemd",pid=1,fd=46))
```

## Kiểm tra gì trước khi ngắt kết nối?

**Kiểm cú pháp.** `sshd -t` đọc toàn bộ cấu hình và không in gì nếu mọi thứ hợp lệ. Trên server demo, một lỗi gõ nhầm trông như sau:

```bash
sudo sshd -t
```

```text
/etc/ssh/sshd_config line 42: unsupported option "nope".
```

Sửa dòng đó, chạy lại cho tới khi không còn in gì. Đừng bao giờ reload khi trên màn hình còn lỗi.

**Áp dụng.** `reload` bảo sshd đang chạy đọc lại cấu hình. Trên Ubuntu và Debian dịch vụ tên là `ssh`. Các phiên đang mở vẫn giữ nguyên.

```bash
sudo systemctl reload ssh
```

**Thử từ một terminal mới.** Không dùng phiên cứu sinh: mở terminal thứ ba. Đăng nhập bằng key phải vào được:

```bash
ssh deploy@vps-demo "echo new session OK as \$(whoami)"
```

```text
new session OK as deploy
```

Và những cửa bạn vừa đóng phải đóng thật:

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

Chỉ đóng phiên cứu sinh khi cả ba kết quả đều đúng như trên.

## Nếu hỏng thì làm sao?

**Nếu phiên cứu sinh vẫn còn**, chép bản backup về, kiểm tra rồi reload. Lệnh này bỏ đi mọi thay đổi bạn đã làm kể từ lúc backup:

```bash
sudo cp /etc/ssh/sshd_config.bak /etc/ssh/sshd_config && sudo sshd -t && sudo systemctl reload ssh
```

Nếu bạn đã sửa một file trong `sshd_config.d`, chép file `.bak` của nó về theo cách tương tự. Nếu đã đổi port, chạy thêm `daemon-reload` và restart `ssh.socket` như trên, rồi kiểm tra firewall vẫn cho phép port bạn quay về.

Chúng tôi đã dính đúng cái bẫy cuối cùng này trên server demo. Sau khi trả về port 22, kết nối mới cứ treo: firewall chỉ còn cho phép 2222. Phiên cứu sinh vẫn mở nên không sao, nhưng trên một server không có nó, cách sửa duy nhất là console.

**Nếu không còn phiên nào**, dùng console của nhà cung cấp. Đăng nhập ở đó, khôi phục backup bằng đúng lệnh trên, rồi mở port bạn cần:

```bash
sudo ufw allow 22/tcp
```

```text
Rule added
Rule added (v6)
```

## Capstio làm việc này thế nào?

[Siết SSH trong Capstio](/features/ssh-security) đi theo đúng thứ tự của bài này. App backup cấu hình, kiểm tra nó, **thử một kết nối mới**, và tự động khôi phục nếu kết nối đó thất bại. Mỗi nút cũng hiện lệnh shell tương đương kèm nút copy, để bạn thấy thứ gì sẽ chạy trên server.

App cũng quản lý user Linux: tạo, khoá, xoá, cấp sudo và quản lý `authorized_keys`. Việc đó giúp ích khi bạn cần xem ai sẽ mất quyền vào trước khi đặt `AllowUsers`. [Trang bảo mật](/security) giải thích Capstio kết nối thế nào: chỉ qua SSH chuẩn, không cài agent lên server.

## Sau đó nên theo dõi gì?

Đọc log đăng nhập. Trên Ubuntu và Debian, file là `/var/log/auth.log`, trên họ RHEL là `/var/log/secure`. Journal của systemd có đúng những dòng đó:

```bash
sudo journalctl -u ssh --since today
```

Output khá dài. Giữ lại những lần đăng nhập bị từ chối:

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

Muốn chặn một địa chỉ, chèn luật lên đầu danh sách. `ufw` dùng luật đầu tiên khớp, và một luật deny thêm vào cuối sẽ nằm dưới luật cho phép SSH của bạn:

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

Capstio đọc đúng những lần đăng nhập này giúp bạn: 24 giờ đăng nhập SSH với số lần thất bại, địa chỉ IP, các username bị thử và biểu đồ theo giờ. Bạn có thể chặn một IP ngay từ đó bằng một cú bấm.

## Bước tiếp theo của bạn

Mở ngay một phiên thứ hai tới server, rồi chạy lệnh `sshd -T` ở trên. Trước khi đổi bất cứ thứ gì, bạn sẽ biết server thật sự đang cho phép những gì.
