---
title: "Chuyển website Capstio từ Vercel Hobby sang Cloudflare Workers"
description: "Host site Next.js trên Cloudflare Workers qua OpenNext để repo web được để private và dùng cho mục đích thương mại mà vẫn miễn phí, có preview cho từng PR."
status: pending
priority: P2
effort: "3-5 ngày"
branch: "main"
tags: [hosting, cloudflare, nextjs, deploy]
blockedBy: []
blocks: []
created: 2026-11-30
---

# Chuyển website Capstio từ Vercel Hobby sang Cloudflare Workers

**Trạng thái:** tạm hoãn theo quyết định của chủ sản phẩm ngày 30/11/2026. Chưa làm cho tới khi được bật lại.

## Vì sao
- Repo `Capstio/Capstio_Web` đang để **public** chỉ vì gói Vercel Hobby không deploy được repo private thuộc GitHub organization (theo nhiều câu trả lời trên diễn đàn Vercel Community, chưa đọc tài liệu chính thức). Hệ quả: issue và roadmap ai cũng đọc được.
- Gói Hobby chỉ dành cho mục đích cá nhân, phi thương mại. Capstio là sản phẩm thương mại.
- Hiện đang deploy bằng GitHub Actions (`.github/workflows/deploy.yml`) với `vercel build` và `vercel deploy --prebuilt`, đã tắt Git deployment trong `vercel.json`.

## Kết quả mong muốn
- `capstio.app` chạy trên Cloudflare Workers, gói miễn phí (100 nghìn request mỗi ngày).
- Repo web chuyển sang private mà deploy vẫn chạy.
- Mỗi PR có link preview cố định theo nhánh, Cloudflare tự comment link vào PR.
- Mọi trang, i18n, sitemap, JSON-LD và cache trang release chạy giống hệt trên Vercel.

## Ngoài phạm vi
Đổi framework (vinext), viết lại i18n nếu không bắt buộc, thêm tính năng mới cho site.

## Thông tin đã kiểm tra (30/11/2026, tài liệu Cloudflare)
- Domain tạm: `capstio-web.<tài-khoản>.workers.dev`.
- Workers Builds nối với GitHub, kể cả repo private của organization. Nhánh không phải production được build thành bản preview. Cloudflare tự comment vào PR với trạng thái build và link preview. Link preview dạng `<nhánh>-capstio-web.<tài-khoản>.workers.dev`, giữ nguyên qua các lần push. Mỗi lần deploy có thêm một link riêng không đổi.
- Phải bật preview: `preview_urls = true` trong cấu hình Wrangler, hoặc bật nút Preview trong tab Domains. Preview dùng được cả domain riêng.
- OpenNext trên Cloudflare: `"use cache"` và PPR được ghi là hỗ trợ (cache vẫn là thử nghiệm phía Next.js). **Middleware chạy trên Node.js chưa được hỗ trợ.**
- Cloudflare khuyên app Next.js mới dùng vinext. Site đang có sẵn thì OpenNext vẫn là đường chính thức.

## Rủi ro cần kiểm tra trước
| Rủi ro | Vì sao | Cách kiểm tra hoặc xử lý |
|---|---|---|
| `src/proxy.ts` (đổi đường dẫn theo ngôn ngữ, `matcher` loại `_next`, `api` và file tĩnh) | Ở Next.js 16 proxy chạy trên Node.js theo mặc định; OpenNext chưa hỗ trợ middleware Node.js | Build thử. Nếu lỗi: khai báo runtime edge cho proxy nếu Next 16.4 cho phép, hoặc chuyển phần rewrite sang route `[lang]` |
| `cacheComponents: true`, `partialPrefetching: true` | Hỗ trợ được ghi là thử nghiệm | So từng trang giữa bản Vercel và bản Workers |
| `src/lib/releases.ts` gọi GitHub và cache 1 giờ | Cache trên Workers cần nơi lưu (KV hoặc R2) cho incremental cache của OpenNext | Cấu hình incremental cache theo hướng dẫn OpenNext; kiểm tra trang tải về và release notes |
| Preview lộ nội dung chưa công bố | Link preview ai có link cũng xem được | Chặn preview bằng Cloudflare Access (gói Zero Trust miễn phí, theo hiểu biết là tối đa 50 người, cần kiểm chứng) |
| Iframe phim Mux, font `next/font`, ảnh | Thường không phụ thuộc host, nhưng cần xem lại | Kiểm tra trực quan trên bản preview |

## Phase 1: Build thử trên nhánh riêng (1-2 ngày)
1. Tạo nhánh, thêm `@opennextjs/cloudflare` và `wrangler`, tạo `wrangler.jsonc` (tên Worker `capstio-web`, `preview_urls = true`) và `open-next.config.ts`.
2. Thêm script `preview` (build OpenNext rồi chạy local bằng Wrangler) và `deploy`.
3. Chạy local, đi qua mọi route trong `src/lib/pages.ts` ở cả `/` và `/vi`, kiểm tra rewrite của `proxy.ts`, `sitemap.xml`, `robots.txt`, `llms.txt`.
4. Ghi lại lỗi và cách sửa vào chính plan này.

**Cổng:** nếu `proxy.ts` hoặc `cacheComponents` không chạy được mà không phải viết lại lớn, dừng lại và báo chủ sản phẩm. Phương án thay thế: Vercel Pro (20 USD/tháng) hoặc Netlify.

## Phase 2: Nối Workers Builds và preview (0,5-1 ngày)
1. Tạo Worker trên tài khoản Cloudflare của Capstio, nối repo GitHub qua Workers Builds. Production branch là `main`.
2. Bật preview trên `workers.dev`, mở một PR thử, xác nhận Cloudflare comment link preview vào PR.
3. Bật Cloudflare Access cho các link preview.
4. Giữ `pnpm lint` chạy trên PR (chuyển bước lint từ `deploy.yml` sang một workflow riêng, hoặc thêm vào lệnh build của Workers Builds).

## Phase 3: Chuyển domain và tắt Vercel (0,5-1 ngày)
1. So sánh bản `workers.dev` với bản Vercel: mọi route, hai ngôn ngữ, metadata, `hreflang`, JSON-LD (Rich Results Test), Lighthouse.
2. Thêm `capstio.app` làm Custom Domain của Worker. Ghi lại cấu hình DNS cũ trước khi đổi để có thể quay lại.
3. Theo dõi 48 giờ. Ổn định thì xoá `.github/workflows/deploy.yml`, `vercel.json`, `.vercel/` khỏi repo và xoá project trên Vercel.
4. Chuyển repo `Capstio/Capstio_Web` sang private. Kiểm tra Workers Builds vẫn deploy được.

## Phase 4: Tài liệu (0,5 ngày)
- `README.md` của repo web: lệnh `preview` và `deploy`, cách xem link preview của PR, nơi đặt biến môi trường.
- `AGENTS.md` và `CONTRIBUTING.md`: thay mọi chỗ nhắc Vercel.

## Hoàn tác
Trước khi xoá Vercel (phase 3, bước 3) chỉ cần trỏ DNS `capstio.app` về Vercel như cũ. Giữ project Vercel cho tới khi hết 48 giờ theo dõi.

## Tiêu chí hoàn thành
- [ ] `capstio.app` chạy trên Cloudflare Workers, mọi trang giống bản Vercel ở hai ngôn ngữ.
- [ ] PR mới có comment link preview của Cloudflare, preview được chặn bằng Access.
- [ ] Repo web đã private và vẫn deploy được.
- [ ] Không còn file hay workflow nào của Vercel.

## Câu hỏi còn mở
- Tài khoản Cloudflare đứng tên ai (chủ thể phát hành Capstio còn chờ xác nhận)?
- DNS của `capstio.app` hiện quản lý ở đâu? Chuyển nameserver sang Cloudflare hay chỉ thêm bản ghi CNAME?
- Cloudflare Access miễn phí tới bao nhiêu người: cần kiểm chứng trước phase 2.

## Nguồn
- https://developers.cloudflare.com/workers/framework-guides/web-apps/opennext/
- https://developers.cloudflare.com/workers/previews/
- https://developers.cloudflare.com/workers/ci-cd/builds/git-integration/github-integration/
- https://developers.cloudflare.com/workers/previews/custom-domains/
- https://community.vercel.com/t/unable-to-deploy-from-organizational-private-repository/16334
