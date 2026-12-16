---
title: "Vì sao Capstio không cài agent lên server, và cái giá của nó"
slug: "why-no-agent"
date: "2026-12-16"
updated: "2026-12-16"
author: "The Capstio Authors"
category: "engineering"
readingTime: 9
description: "Capstio quản lý server chỉ qua SSH chuẩn, không cài agent lên VPS. Bạn được gì, mất gì, những giới hạn chúng tôi nói thẳng, và cách tự kiểm chứng."
lang: "vi"
---

Bạn dán một dòng lệnh cài đặt từ trang hướng dẫn của một dashboard, một phút sau server đã hiện lên giao diện web rất gọn. Rồi bạn liệt kê các dịch vụ đang chạy và thấy một cái mới. Nó tự chạy khi khởi động máy, nói chuyện với một server không phải của bạn, và bạn chưa từng chọn nó được làm gì.

Vậy thứ này có quyền gì trên máy của bạn? Ai gửi lệnh cho nó được? Và chuyện gì xảy ra với mọi server đang chạy nó nếu nhà cung cấp kia gặp sự cố?

Bài này giải thích vì sao Capstio không đặt chương trình nào như vậy lên server của bạn. Bài cũng nói lựa chọn đó tốn gì, và cách tự kiểm tra những gì chúng tôi nói mà không cần tin lời chúng tôi.

## Agent là gì, và vì sao nó phổ biến?

Agent là một chương trình nhỏ mà công cụ quản lý cài lên từng server. Nó chạy liên tục, thường dưới dạng dịch vụ hệ thống. Nó thu thập số liệu, gửi log đi và thực hiện lệnh từ phía nhà cung cấp, thường qua một kết nối do chính nó mở ra ngoài.

Thiết kế này phổ biến là có lý do. Agent vẫn chạy khi laptop của bạn đã gập, nên nó ghi được lịch sử và gửi cảnh báo lúc nửa đêm. Kết nối đi ra ngoài của nó với tới cả server nằm sau NAT mà không cần mở port. Và một dashboard web nói chuyện được với rất nhiều server thông qua nó.

Không có gì sai ở đây cả. Đó là một cuộc trao đổi, và bạn nên biết mình đang đổi cái gì.

## Agent bắt bạn trả giá gì?

**Bề mặt tấn công.** Agent là một tiến trình chạy lâu dài và nhận lệnh từ nơi khác. Nhiều agent cần quyền root để đọc log và quản lý dịch vụ. Ai nắm được đầu bên kia, hoặc kênh cập nhật của nó, là với tới được mọi server nó đang chạy.

**Thêm một thứ phải cập nhật.** Mỗi agent là thêm một gói trên mỗi server, với lịch phát hành và bản vá bảo mật riêng. Nhiều server thì phiên bản sẽ lệch nhau dần.

**Quyền hạn bạn không tự thiết kế.** Cấu hình SSH là của bạn: có những user nào, ai giữ key nào, `sudo` cho phép gì. Agent đến cùng một quan niệm truy cập của riêng nó, nằm ngoài những luật bạn đã viết.

## Capstio làm cách nào khác?

Capstio là app Mac native, chỉ kết nối qua SSH chuẩn. Không có agent nào được cài lên VPS. Không có server trung gian nào giữa Mac và server của bạn: kết nối đi thẳng từ máy này sang máy kia.

Trên server, Capstio chỉ là một phiên SSH như mọi phiên khác. Nó đăng nhập bằng một user bạn tạo, với thông tin đăng nhập bạn thiết lập, và chạy những lệnh bạn vẫn tự gõ. Mỗi nút đều hiện lệnh shell tương đương kèm nút copy, nên bạn đọc được chính xác thứ sẽ chạy.

Nghĩa là các cơ chế kiểm soát bạn đang có vẫn giữ nguyên tác dụng. `AllowUsers`, `authorized_keys`, luật `sudo` và firewall đều áp lên Capstio. Mỗi lần đăng nhập đều nằm trong log xác thực của bạn. Muốn thu hồi quyền, chỉ cần gỡ key. Bài [siết chặt SSH mà không tự khoá mình ở ngoài](/insights/ssh-hardening) nói về các cơ chế đó, và [công cụ bảo mật SSH của Capstio](/features/ssh-security) quản lý chúng qua chính kết nối SSH ấy.

## Bạn phải đánh đổi những gì?

Không có agent nghĩa là không có gì của chúng tôi chạy trên server khi bạn không kết nối. Điều đó có hệ quả, và bạn nên cân nhắc trước khi chọn.

**Server phải có sẵn công cụ.** Một số tính năng dựa vào Docker, PM2 hoặc systemd đã có sẵn trên server. Capstio làm việc với những gì đang có ở đó.

**Chỉ cảnh báo khi Capstio đang mở.** Capstio kiểm tra server từ Mac của bạn. Khi app đóng hoặc Mac tắt, không có kiểm tra nào và cũng không có cảnh báo nào. Nếu bạn cần cảnh báo lúc 3 giờ sáng khi laptop đã gập, bạn cần một thứ chạy ở nơi khác.

**Mac phải vào được server qua SSH.** Server nào bạn không SSH vào được từ chỗ mình đang ngồi thì Capstio cũng không quản lý được.

Nếu đang cân nhắc những đánh đổi này, [trang so sánh](/compare) đặt Capstio cạnh các cách quản lý server khác.

## Những gì rời khỏi Mac, và giới hạn nằm ở đâu?

Không agent là chuyện ở phía server. Mac của bạn vẫn giao tiếp với bên ngoài, nên đây là danh sách đầy đủ.

| Dữ liệu | Có rời Mac không? | Đi đâu |
|---|---|---|
| Private key, mật khẩu SSH, API key của nhà cung cấp AI | Không bao giờ ở dạng đọc được | Keychain / Secure Enclave |
| Khoá vault của workspace | Không bao giờ ở dạng đọc được | Server chỉ lưu một bản đã bọc cho từng thiết bị |
| Host, SSH key, secret, recipe, template, tunnel, cài đặt | Có, **chỉ bản mã hoá** | Supabase, mã hoá ChaCha20-Poly1305 trên Mac trước khi gửi |
| Chi tiết audit log | Có, **chỉ bản mã hoá** | Supabase; loại, kết quả và thời điểm vẫn đọc được |
| Metadata đồng bộ | Có, dạng rõ | Ví dụ có bao nhiêu host, ai sửa lúc nào |
| Output terminal, log, số liệu, nội dung file cấu hình | **Không bao giờ** gửi lên Supabase | Ở lại trên Mac |
| Ngữ cảnh gửi cho AI | Có, sau khi che secret | Thẳng tới `api.anthropic.com` / `api.openai.com` bằng key của bạn, **không bao giờ qua server Capstio**; không dùng mạng chút nào với Ollama chạy local |
| Góp ý bạn gửi | Có, khi bạn chọn gửi | IP, hostname, email và secret bị xoá trên Mac trước |
| Thống kê sử dụng, báo lỗi crash tự động | **Không tồn tại** | App không nhúng SDK phân tích nào |

Nếu bạn không bao giờ đăng nhập, app chạy hoàn toàn ở chế độ local với Keychain và không đồng bộ gì cả. App vẫn kiểm tra bản cập nhật, và gửi ngữ cảnh tới nhà cung cấp AI nếu bạn bật AI.

Ba giới hạn sau phải nằm cạnh bảng đó, không phải bên dưới nó.

**Mã hoá đầu cuối bảo vệ nội dung, không bảo vệ metadata.** Vault của team được mã hoá đầu cuối và server chỉ lưu bản mã. Server vẫn biết một workspace có bao nhiêu host, ai đã đổi gì và lúc nào. Nó chỉ không đọc được nội dung.

**Che secret trước khi gửi AI là cố gắng tốt nhất, không phải bảo đảm.** Bộ lọc hoạt động theo mẫu. Một secret có cái tên không gợi ý gì vẫn có thể lọt qua. Nếu cần chắc chắn, hãy dùng model chạy local qua Ollama.

**Mất mọi thiết bị cùng recovery key là mất dữ liệu team.** Có một recovery key do bạn giữ. Nếu nó mất cùng mọi thiết bị, không ai khôi phục dữ liệu giúp bạn được. Đó là hệ quả trực tiếp của một server không đọc được vault, không phải sơ suất.

[Trang bảo mật](/security) trình bày chi tiết hơn về cùng thiết kế này.

## Làm sao tự kiểm chứng?

Bạn không cần tin bài viết này. Đây là cách tự kiểm tra.

**Trên Mac**, chạy một công cụ theo dõi mạng như Little Snitch và xem app kết nối tới những host nào. Bạn sẽ thấy các server của mình qua SSH và lượt kiểm tra cập nhật. Supabase xuất hiện khi bạn đăng nhập, nhà cung cấp AI khi bạn bật AI, và kênh góp ý khi bạn gửi góp ý. Thấy gì khác thì cứ hỏi chúng tôi.

**Trên server**, xem danh sách tiến trình lúc đang kết nối và sau khi ngắt. Trên server demo, chúng tôi kết nối bằng `ssh` thông thường, cùng giao thức mà Capstio dùng. Đây là danh sách tiến trình trong lúc phiên đang mở, đã rút gọn:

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

Phiên SSH là các dòng `sshd: deploy` cộng với lệnh mà nó đang chạy, ở đây là `sleep 1800`. Chỉ xem các phiên SSH:

```bash
ps aux | grep "[s]shd: "
```

Sau khi mọi phiên đã đóng, chỉ còn lại tiến trình lắng nghe:

```text
root         782  0.0  0.0  12124  7320 ?        Ss   03:49   0:00 sshd: /usr/sbin/sshd -D [listener] 0 of 10-100 startups
```

Rồi liệt kê những gì chạy thường trực, và giải thích được từng dòng:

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

Tiến trình hay dịch vụ nào bạn không giải thích được thì đáng để lần theo, bất kể công cụ nào đã đặt nó ở đó.

## Bước tiếp theo của bạn

Chọn một server và chạy lệnh `systemctl` ở trên ngay hôm nay. Ghi lại ai đã cài từng dịch vụ đang chạy, và vì sao.
