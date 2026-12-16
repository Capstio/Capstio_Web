# Bàn giao việc trước launch — phần giao được

Tài liệu này chia các việc còn thiếu trước launch thành hai nhóm: **chủ dự án phải làm**
(không giao được) và **giao được cho người khác**. Mỗi việc giao được ghi rõ file cần sửa,
điều kiện nghiệm thu và ước lượng.

Bối cảnh: `src/web` là site Next.js 16 (App Router, `cacheComponents`, Tailwind v4).
Đọc `src/web/AGENTS.md` và `src/web/README.md` trước khi sửa routing, caching hoặc metadata.
Next ở đây khác bản cũ; tài liệu tham chiếu nằm trong `node_modules/next/dist/docs/`.

---

## A. Chủ dự án phải làm (không giao được)

| # | Việc | Vì sao không giao được |
|---|---|---|
| A1 | ~~Chốt domain~~ **Đã chốt 16/12/2026:** `capstio.app` cho cả web, app (Sparkle feed, link pháp lý) và email. Còn phải trỏ DNS, đặt MX cho email `@capstio.app` và host `/appcast.xml`, `/downloads/` | Quyết định sở hữu tài sản |
| A2 | Publish release `0.1.0` lên `Capstio/Capstio_Release` kèm DMG đã notarize | Quyền ghi repo + chịu trách nhiệm phát hành |
| A3 | ~~Chốt giá~~ **Đã chốt:** Free (1 server, không cần tài khoản); Pro $49 mua một lần kèm một năm cập nhật, gia hạn $25/năm; Team $8/người/tháng hoặc $80/người/năm; dùng thử Pro 14 ngày | Đã xong trong web (`lib/pricing.ts`, PR #28) |
| A4 | Duyệt privacy policy + terms (luật sư), rồi cho phép bỏ `noindex` | Trách nhiệm pháp lý |
| A4b | Chốt chủ thể phát hành đứng tên sản phẩm (Capstio đã tách khỏi Tekmium Solutions): tên pháp lý, tài khoản Apple Developer mới, nhãn hiệu, tên miền | Danh tính pháp lý, chữ ký và notarize |
| A5 | Mở tài khoản merchant (Polar), refund policy, email hỗ trợ | Danh tính pháp nhân, thanh toán |
| A6 | Bật license/dùng thử trong app (`src/macos` chưa có code) | Quyết định sản phẩm + phát hành |
| A7 | Tạo secret CI: `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` | Quyền hạ tầng |
| A8 | Chọn nơi lưu dữ liệu form đăng ký beta + công cụ analytics | Chủ dữ liệu, chi phí |

---

## B. Giao được ngay (không cần chờ quyết định nào ở mục A)

Toàn bộ nhóm này là code thuần, chạm `src/web` và không phụ thuộc domain, giá hay pháp lý.

### B1. Ẩn 12 link dẫn tới trang placeholder khỏi menu và footer
**Vấn đề.** `src/lib/site-nav.ts` dựng menu Giải pháp (3 trang), footer Cột Công nghệ
(4 trang), Tài nguyên (`/insights`), Công ty (`/about`, `/brand`, `/privacy`, `/terms`)
bằng hằng số, không đối chiếu với `src/lib/pages.ts` — nơi đã đánh dấu đúng 12 trang là
`kind: "soon"`. Người dùng bấm vào là gặp "Trang này đang được hoàn thiện".

**Việc cần làm.** Thêm helper `isPublished(path)` đọc `sitePages` trong `lib/pages.ts`, rồi
lọc danh sách link ở `header-menus.tsx`, `site-footer.tsx` (và `palettePages` nếu cần). Giữ
nguyên route: link bị ẩn nhưng URL vẫn trả trang, chỉ không quảng bá.

**Nghiệm thu.** Trang chủ không còn `href` nào trỏ tới 12 đường dẫn soon; số link trong menu
Giải pháp giảm từ 3 xuống 0 (hoặc ẩn cả mục nếu rỗng); footer không còn mục rỗng; `pnpm build`
qua; khi một trang được đổi sang `kind: "page"` thì link tự xuất hiện lại.
**Ước lượng:** 0,5–1 ngày.

### B2. Trang 404 có thương hiệu
**Vấn đề.** Chưa có `not-found.tsx` hay `global-not-found.tsx`. Gõ sai URL ra trang mặc định
của Next: tiếng Anh, không header/footer, chữ "This page could not be found."

**Việc cần làm.** Root layout nằm ở segment động `src/app/[lang]/layout.tsx`, nên theo tài liệu
Next phải dùng `global-not-found.js`: bật `experimental.globalNotFound: true` trong
`next.config.ts` rồi thêm `src/app/global-not-found.tsx` (tự import `globals.css` + font, tự áp
theme). Thêm `src/app/[lang]/not-found.tsx` cho trường hợp slug sai trong route động. Nội dung
song ngữ lấy từ `common` trong từ điển.

**Nghiệm thu.** `curl -o /dev/null -w '%{http_code}' localhost:3000/khong-ton-tai` trả `404`;
trang có header, footer, logo, nút về trang chủ; hiển thị đúng cả light và dark.
**Ước lượng:** 0,5 ngày.

### B3. Error boundary
Thêm `src/app/[lang]/error.tsx` (client component) hiển thị lỗi runtime bằng tiếng Việt/Anh,
có nút thử lại và về trang chủ. Không có file này, lỗi render bất kỳ sẽ ra màn hình trắng.
**Ước lượng:** 2–3 giờ.

### B4. Security headers
Thêm `headers()` vào `next.config.ts`: `Strict-Transport-Security`, `X-Content-Type-Options`,
`Referrer-Policy`, `X-Frame-Options: DENY`, và `Content-Security-Policy` (nhớ cho phép domain
của Mux cho video hero). Tắt `X-Powered-By` bằng `poweredByHeader: false`.
**Nghiệm thu.** `curl -sI` thấy đủ header; hero video vẫn phát; không có lỗi CSP trong console.
**Ước lượng:** 2–3 giờ.

### B5. Command palette tìm được bằng từ khoá tiếng Anh
**Vấn đề.** Ở locale `vi`, `results` trong `command-palette.tsx` chỉ so khớp `item.label` +
tên nhóm. Gõ "pricing" hay "faq" ra "Không tìm thấy", trong khi "giá" ra đúng.
**Việc cần làm.** Thêm trường `keywords: string[]` cho mỗi item (alias en/vi cho trang, chặng,
hành động) và đưa vào chuỗi so khớp. Giữ `normalize()` sẵn có (bỏ dấu tiếng Việt).
**Nghiệm thu.** Ở `/`, gõ "pricing", "faq", "security", "download" đều ra kết quả đúng; gõ
"bang gia" (không dấu) vẫn ra "Bảng giá".
**Ước lượng:** 2–3 giờ.

### B6. Dọn nợ nhỏ trong repo web
- Xoá key chết `home.start` ở cả `src/dictionaries/vi.json` và `en.json` (không component nào render).
- Thêm script `"typecheck": "tsc --noEmit"` và `"clean": "rm -rf .next"` vào `package.json`.
- Đặt `"prebuild": "rm -rf .next"`. Lý do: bản `.next` cũ từng sinh CSS thiếu 164/692 class
  (`text-strong`, `bg-card`, `text-kicker`, `type-section-title`…), heading Chặng 01 rơi về 16px
  và mất toàn bộ palette. Build lại không xoá cache vẫn tái hiện lỗi; `rm -rf .next` thì hết.
**Nghiệm thu.** `pnpm clean && pnpm build` sinh file CSS > 90KB; grep `type-section-title` trong
`.next/static/chunks/*.css` thấy khớp; trang chủ ở 1440px có H2 Chặng 01 đúng 44px/600.
**Ước lượng:** 2 giờ.

### B7. Smoke test tự động + gate CI
Thêm Playwright (hoặc `next test`) chạy 4 cấu hình: 1440 light, 1440 dark, 390 light, `/en`.
Kiểm: 0 lỗi console, không request 4xx, không tràn ngang, đúng 1 `<h1>`, mọi ảnh có alt, các
section `#problem #try #tour #features #trust #faq #harbor` tồn tại. Gắn vào workflow
`.github/workflows/` để PR fail khi vỡ.
**Nghiệm thu.** Test chạy < 2 phút, fail thật khi cố tình xoá một section.
**Ước lượng:** 1 ngày.

### B8. RSS cho Release notes
Brief yêu cầu RSS cho `/release-notes` (Insights để sau vì chưa có bài). Sinh route
`/release-notes/rss.xml` từ `getLatestRelease()` trong `src/lib/releases.ts`, thêm
`<link rel="alternate" type="application/rss+xml">` vào metadata trang. Xoá dòng ghi chú
`"rss": "Not rendered…"` trong `src/dictionaries/pages/release-notes.vi.json` khi đã có.
**Ước lượng:** 0,5 ngày.

### B9. Khung trang pháp lý, chờ nội dung
Dựng route `/privacy` và `/terms` render từ bản nháp có sẵn
(`src/macos/docs/legal/chinh-sach-quyen-rieng-tu.md`, `privacy-policy.en.md`,
`dieu-khoan-su-dung.md`, `terms-of-use.en.md`) qua một renderer markdown, **vẫn giữ `noindex`**
và vẫn để `kind: "soon"` trong `lib/pages.ts`. Chủ dự án chỉ cần thay file markdown và đổi
`kind` khi luật sư duyệt. Đây là phần dựng khung, không phải duyệt nội dung.
**Ước lượng:** 1 ngày.

### B10. OG image riêng theo ngôn ngữ (cần 1 asset từ design)
Hiện mọi trang, mọi ngôn ngữ dùng chung `/hero/poster-light.jpg` (2200×1238) có chữ tiếng Anh.
Trang tiếng Việt đang chia sẻ ảnh tiếng Anh sai. Cần thêm `poster-vi.jpg` và trỏ
`pageMetadata`/`generateMetadata` theo `lang`. Ảnh do design xuất, dev chỉ nối dây.
**Ước lượng:** 0,5 ngày (sau khi có ảnh).

---

## C. Giao được nhưng phải chờ đúng một quyết định ở mục A

| Việc | Chờ gì | Ghi chú cho người nhận |
|---|---|---|
| Sửa `siteUrl` trong `src/lib/seo.ts` | A1 (domain) | Một hằng số, nhưng đổi kéo theo canonical, sitemap, OG, JSON-LD |
| Sửa `SUFeedURL` trong `src/macos/App/Info.plist` | A1 | App đã cài sẽ không tìm được bản mới nếu đổi sau khi phát hành |
| Sửa giá ở 4 nơi: `src/lib/pricing.ts`, `home.pricing` trong từ điển, `public/llms.txt`, `pricing.*.json` | A3 | JSON-LD `offers` đọc từ `lib/pricing.ts` nên chỉ cần khớp một nguồn |
| Bỏ `noindex` + đổi `kind` cho privacy/terms | A4 | Chỉ là một dòng trong `lib/pages.ts` mỗi trang |
| Gắn analytics + Search Console | A8 | Nếu là Vercel Analytics thì thêm `<Analytics/>` vào layout; nhớ sửa câu "không theo dõi" trong copy nếu website có tracking |
| Form đăng ký beta | A8 | Cần chọn nơi lưu trước; UI và double opt-in làm sau |
| Host `/appcast.xml` và `/downloads/<file>.dmg` | A1 + A2 | Brief gọi là "đường dẫn đã khoá"; hiện cả hai trả 404, Sparkle không đọc được feed |

---

## D. Việc nội dung/thiết kế (không phải dev)

- **3 bài Insights** trước beta (brief 8.5): mỗi bài một ý định tìm kiếm, lệnh phải chạy thật,
  link nội bộ tới trang tính năng. Cần người viết có chuyên môn, không phải dev.
- **Rà lại bản dịch tiếng Anh**: `src/dictionaries/en.json` và `pages/*.en.json` đã đầy đủ key
  nhưng brief yêu cầu "viết lại tự nhiên, không dịch máy".
- **Refund policy**: nội dung do chủ dự án + merchant quyết, người viết chỉ format.
- **Bộ ảnh chụp/video demo** (nếu muốn thay playground bằng ảnh thật): brief yêu cầu chụp lại
  với host demo, nhiều VPS, cả sáng/tối và cả hai ngôn ngữ — cần app đang chạy + server demo.

---

## E. Cách chia cho 2 người

**Dev frontend (3–4 ngày):** B1 → B2 → B3 → B4 → B5 → B6 → B7. Làm đúng thứ tự này vì B1 là
thứ người dùng thấy ngay, B6/B7 chặn lỗi build âm thầm.

**Dev thứ hai hoặc cùng người, tuần sau (2 ngày):** B8 → B9 → B10, rồi nhận C khi bạn đã chốt
A1/A3/A8.

**Writer (song song, 1–2 tuần):** D.

---

## F. Ba điều phải dặn người nhận

1. **Luôn `rm -rf .next` trước khi kết luận UI sai.** Bản cache cũ sinh CSS thiếu utility và
   làm cả design system biến mất; nhiều lỗi "giao diện nhạt màu" thực ra chỉ là cache.
2. **Không tự đổi copy về giá, dùng thử, hay "không cần tài khoản".** Ba chủ đề này đang chờ
   quyết định ở A3/A6; sửa trước sẽ phải sửa lại và có thể thành cam kết sai.
3. **Nghiệm thu bằng lệnh, không bằng mắt.** `pnpm build`, `pnpm typecheck`, `curl -sI`,
   `curl -o /dev/null -w '%{http_code}'` — dán output vào PR.
