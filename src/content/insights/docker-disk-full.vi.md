---
title: "Dọn ổ đĩa bị Docker lấp đầy mà không làm sập production"
slug: "docker-disk-full"
date: "2026-12-16"
updated: "2026-12-16"
author: "The Capstio Authors"
category: "guides"
readingTime: 9
description: "Docker làm đầy ổ đĩa VPS. Tìm xem cái gì đang chiếm chỗ, rồi dọn từ lệnh an toàn nhất tới lệnh nguy hiểm nhất, biết rõ mỗi lệnh xoá mất những gì."
lang: "vi"
---

Một container cứ khởi động lại liên tục, còn app trả lỗi mà không ai giải thích được. Bạn SSH vào, gõ `df -h`, ổ gốc báo 100%. Nó không nói ai đã ăn hết chỗ.

Cách nhanh nhất mà diễn đàn nào cũng chỉ là `docker system prune -a`. Bài này đi đường chậm hơn. Lệnh chỉ đọc chạy trước, lệnh xoá chạy sau cùng, và lệnh nào cũng nói rõ nó xoá gì trước khi bạn bấm Enter.

## Làm sao biết thủ phạm là ổ đĩa?

Ổ đầy hiếm khi tự khai. Bạn chỉ thấy hậu quả của nó.

Database từ chối ghi, app phía trên bắt đầu trượt health check. Container nào cần ghi file PID hay cache lúc khởi động thì chết, khởi động lại, rồi chết tiếp. Log ngừng tăng, nên đúng chỗ bạn định tìm lỗi lại trống trơn.

Nếu nhiều thứ chẳng liên quan gì tới nhau cùng hỏng một lúc, hãy xem ổ đĩa trước khi xem code.

## Phân vùng nào đang đầy?

Bắt đầu từ toàn bộ máy. Lệnh này chỉ đọc.

```bash
df -h
```

Trên server demo của chúng tôi, output như sau (đã rút gọn, và ổ còn xa mới đầy):

```text
Filesystem                Size      Used Available Use% Mounted on
overlay                  86.1G     29.9G     56.2G  35% /
tmpfs                    64.0M         0     64.0M   0% /dev
shm                       3.9G         0      3.9G   0% /dev/shm
/dev/vdb1                86.1G     29.9G     56.2G  35% /var/lib/docker
```

Nhìn cột `Use%` ở dòng gắn vào `/`, và ở `/var/lib/docker` nếu nó có dòng riêng. Nếu một trong hai gần 100%, hỏi Docker xem phần của nó là bao nhiêu.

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

Mỗi dòng có ba con số đáng đọc:

- **TOTAL và ACTIVE**: có bao nhiêu đối tượng, và bao nhiêu cái đang được container dùng. Bảy image, bốn cái đang dùng.
- **SIZE**: dung lượng loại đó đang chiếm.
- **RECLAIMABLE**: phần Docker nghĩ là giải phóng được mà không đụng tới thứ đang dùng. Đây là ước tính, không phải cam kết.

Thêm `-v` để xem cùng bảng đó theo từng đối tượng: từng image, container, volume và mục build cache, kèm dung lượng.

```bash
docker system df -v
```

## Thứ gì thật sự chiếm chỗ?

Có bốn thứ hay làm đầy một máy chạy Docker, cộng một thứ mà `docker system df` không hiện ra.

**Image cũ.** Mỗi lần deploy kéo image mới về và để image cũ nằm lại. Trên server demo, `nginx:1.25-alpine` và `nginx:1.26-alpine` vẫn nằm cạnh bản `1.27` đang chạy.

**Container đã dừng.** Migration chạy một lần, shell debug, một stack staging ai đó tắt từ mấy tháng trước. Mỗi container như vậy còn giữ image của nó ở trạng thái "đang dùng".

**Volume không ai mount.** Volume sống lâu hơn container tạo ra nó. Có cái chỉ là cache vứt đi được. Có cái là bản duy nhất của một database.

**Build cache.** Nếu bạn build image ngay trên server, BuildKit giữ lại các layer để lần build sau nhanh hơn.

**Log của container.** Mặc định Docker ghi output của mỗi container vào một file JSON và không bao giờ xoay vòng nó. `docker system df` không tính các file này. Trên server demo, một container nói nhiều có file log 39.6 MB, trong khi dòng Containers vẫn báo 12.29kB.

```bash
sudo sh -c 'du -sh /var/lib/docker/containers/*/*-json.log'
```

```text
39.6M	/var/lib/docker/containers/23ef052096c024564d843d5f61045485a2c2a579f3d3f406b6d17d6ffd25e1df/23ef052096c024564d843d5f61045485a2c2a579f3d3f406b6d17d6ffd25e1df-json.log
8.0K	/var/lib/docker/containers/25ca58ba306a25f4780c7d60a175ab7da9ef69ba62c56d1d62c3a566b8e083a0/25ca58ba306a25f4780c7d60a175ab7da9ef69ba62c56d1d62c3a566b8e083a0-json.log
4.0K	/var/lib/docker/containers/ccdd5b1c7501b62633b5a12ad5ebb56210de745d1e7661f06c3b00fecc74718d/ccdd5b1c7501b62633b5a12ad5ebb56210de745d1e7661f06c3b00fecc74718d-json.log
```

Phần `sh -c` là cần thiết. Thiếu nó, shell của bạn sẽ tự mở rộng dấu `*` trước khi `sudo` chạy, mà shell đó không có quyền đọc thư mục này.

## Nên dọn theo thứ tự nào?

Từ lệnh ít gây hại nhất tới lệnh gây hại nhiều nhất. Đủ chỗ rồi thì dừng.

| Lệnh | Xoá mất gì | Khi nào dùng |
|---|---|---|
| `docker image prune` | Chỉ image dangling: layer không còn tag nào trỏ tới | Luôn an toàn để thử đầu tiên |
| `docker container prune` | Mọi container đã dừng, lớp ghi và log của chúng | Khi đã xem danh sách container dừng |
| `docker volume prune` | Volume ẩn danh không container nào dùng (Docker bản mới) | Khi chắc các volume đó chỉ là cache |
| `docker system prune -a` | Container đã dừng, network không dùng, mọi image không container nào dùng, toàn bộ build cache | Khi các bước trên chưa đủ |
| `docker volume rm TÊN` | Volume và **toàn bộ dữ liệu trong đó**, vĩnh viễn | Chỉ sau khi đã backup, từng volume một |

### Bước 1: image dangling

Lệnh này chỉ xoá các layer image không có tag. Image có tag, cũ cỡ nào cũng vẫn còn.

```bash
docker image prune
```

```text
WARNING! This will remove all dangling images.
Are you sure you want to continue? [y/N] y
Total reclaimed space: 0B
```

Ra 0 là chuyện bình thường. Mấy bản nginx cũ trên server demo vẫn còn tag, nên chúng không phải dangling.

### Bước 2: container đã dừng

Xem trước khi xoá. Lệnh này liệt kê container đã dừng và không thay đổi gì.

```bash
docker ps -a --filter status=exited --format "table {{.Names}}\t{{.Image}}\t{{.Status}}"
```

```text
NAMES          IMAGE                STATUS
db-staging     postgres:16-alpine   Exited (0) 32 seconds ago
debug-shell    alpine:3.20          Exited (0) 38 seconds ago
migrate-0412   node:20-alpine       Exited (0) 43 seconds ago
```

`docker container prune` xoá mọi container trong danh sách đó. Bạn mất mọi file container đã ghi ra ngoài volume, cùng log của nó. Container bạn cố ý tắt để mai bật lại cũng mất luôn.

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

Tự nó gần như không giải phóng được gì. Tác dụng hiện ra ở lần chạy `docker system df` tiếp theo: phần image thu hồi được tăng từ 166.7MB lên 359.6MB. Các image mà mấy container kia giữ giờ đã thành "không ai dùng".

### Bước 3: xem volume, chưa xoá vội

Lệnh này chỉ liệt kê các volume mà không container nào, đang chạy hay đã dừng, còn trỏ tới.

```bash
docker volume ls -f dangling=true
```

```text
DRIVER    VOLUME NAME
local     7a4d17e3000996b05452ddbdb9233cb55ef32d898659e686d7629675240519b4
local     pgdata-staging
```

Cái tên hex dài là volume ẩn danh, ở đây là cache vứt đi được. `pgdata-staging` là dữ liệu của database staging vừa bị xoá container ở bước 2. "Dangling" chỉ có nghĩa là không container nào trỏ tới. Nó không có nghĩa là dữ liệu vô giá trị.

Với bản Docker chúng tôi thử (29), `docker volume prune` chỉ xoá volume ẩn danh, và câu cảnh báo nói rõ như vậy. Các bản cũ hơn xoá cả volume có tên. Đọc kỹ cảnh báo trước khi gõ `y`.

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

### Bước 4: mọi thứ không dùng, để cuối cùng

`docker system prune -a` xoá mọi container đã dừng, mọi network không container nào dùng, mọi image không container nào dùng, và toàn bộ build cache. Nó không đụng tới volume trừ khi bạn thêm `--volumes`. Output dưới đây được rút gọn ở những chỗ lặp lại.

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

Hai container `web` và `db` đang chạy, image của chúng và volume `pgdata` vẫn nguyên vẹn.

## Lệnh này có xoá database của tôi không?

Tự nó thì không, nếu container database đang chạy. Không lệnh prune nào xoá container đang chạy, image của nó hay volume nó đang mount. Trên server demo, `db` và `pgdata` đi qua cả bốn bước mà không mất gì.

Rủi ro nằm ở những kẽ hở.

- **`docker system prune -a` xoá cả image bạn sắp cần.** `myapp:latest` nằm trong danh sách vì lúc đó không container nào dùng nó. Lần deploy hay rollback tới phải kéo hoặc build lại. Nếu registry đang lỗi, bạn cũng mất luôn đường rollback.
- **Database đã dừng thì không được bảo vệ.** Bước 2 đã xoá `db-staging`. Volume của nó còn, nhưng chỉ còn là một dòng trong danh sách volume "dangling".
- **`docker volume rm` là không quay lại được.** Không có thùng rác, không có undo. Kiểm tra trước là không ai dùng volume đó; bảng trống nghĩa là không container nào, chạy hay dừng, còn trỏ tới nó:

```bash
docker ps -a --filter volume=pgdata-staging
```

```text
CONTAINER ID   IMAGE     COMMAND   CREATED   STATUS    PORTS     NAMES
```

Sau đó, và chỉ khi đã có backup hoặc chắc chắn không cần dữ liệu nữa, mới xoá. Lệnh này xoá volume cùng mọi file bên trong, vĩnh viễn.

```bash
docker volume rm pgdata-staging
```

```text
pgdata-staging
```

## Capstio giúp gì ở đây?

[Capstio](/features/docker) hiện container, image, volume và network của server qua SSH, trong cùng cửa sổ với các server khác của bạn. Trước khi dọn, app cho thấy bạn sẽ thu hồi được bao nhiêu dung lượng. Bạn quyết định khi con số đã nằm trước mặt, chứ không phải sau đó.

Thao tác dọn Docker có tính phá huỷ được đánh dấu là nguy hiểm, và bạn phải gõ lại tên host để xác nhận. Đó là một nhịp dừng cho ngày bạn đang kết nối vào production mà lại tưởng mình đang dọn staging. Mỗi nút cũng hiện lệnh shell tương đương kèm nút copy, nên bạn đọc được chính xác thứ sẽ chạy, hoặc tự chạy nó.

[Danh sách app](/features/apps) gom các app trên một server vào một chỗ, dù chúng chạy bằng Docker Compose, PM2 hay systemd. Đó là cách nhanh để biết trên máy có gì trước khi xoá image hay volume.

## Làm sao để ổ không đầy lại?

**Giới hạn log của container.** Đặt giới hạn trong file cấu hình của Docker daemon. Mỗi container khi đó giữ tối đa ba file log, mỗi file 10 MB.

```json title="/etc/docker/daemon.json"
{
  "log-driver": "json-file",
  "log-opts": {
    "max-size": "10m",
    "max-file": "3"
  }
}
```

Daemon chỉ đọc file này lúc khởi động, nên hãy khởi động lại Docker vào giờ vắng. Giới hạn chỉ áp dụng cho container tạo ra sau đó. Trên server demo, container tạo trước khi đổi vẫn không có giới hạn nào:

```bash
docker inspect --format "{{.Name}} {{.HostConfig.LogConfig}}" old-app new-app
```

```text
/old-app {json-file map[]}
/new-app {json-file map[max-file:3 max-size:10m]}
```

Muốn container cũ có giới hạn thì phải tạo lại chúng.

**Hẹn giờ cho phần dọn an toàn.** Chỉ những bước không thể chạm tới dữ liệu hay image có tag mới nên đưa vào lịch. Dòng dưới đây xoá image dangling, và build cache không dùng tới trong một tuần.

```text title="/etc/cron.d/docker-cleanup"
0 4 * * 0 root docker image prune -f && docker builder prune -f --filter until=168h
```

Đừng đưa `docker system prune -a` hay bất cứ lệnh nào đụng tới volume vào cron. Những lệnh đó cần một người đọc danh sách trước khi bấm.

## Việc làm được ngay bây giờ

Mở shell trên server bận rộn nhất của bạn, chạy `docker system df` và lệnh `du` đọc log ở trên. Nếu log là con số lớn nhất, hãy thêm giới hạn log trước khi xoá bất cứ thứ gì.
