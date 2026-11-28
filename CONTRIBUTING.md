# Đóng góp cho Capstio Web

Website marketing của Capstio. Đọc `README.md` để biết cấu trúc repo và `AGENTS.md` trước khi sửa routing, caching hoặc metadata.

## Luật bắt buộc

### 1. PR phải gắn với issue

Mọi PR phải trỏ tới issue mà nó giải quyết, **nếu issue đó tồn tại**. Viết một trong các dạng sau ở phần đầu mô tả PR:

```
Closes #12
Fixes #7
Refs #13
```

- `Closes` / `Fixes` — PR làm xong issue, GitHub tự đóng issue khi merge.
- `Refs` — PR liên quan nhưng chưa xong (ví dụ làm một phần).

Nếu việc bạn làm **chưa có issue**: mở issue trước, rồi mở PR trỏ vào nó. Ngoại lệ duy nhất là sửa lỗi chính tả hoặc định dạng không đổi hành vi — khi đó ghi `No issue: <lý do>` ở đầu mô tả để người review biết đó là cố ý.

Không có dòng tham chiếu issue thì PR bị trả lại, kể cả khi code đúng.

Luật này **được máy kiểm**: workflow `.github/workflows/pr-issue.yml` đọc mô tả PR và fail check `PR links an issue` nếu thiếu. Muốn chạy lại sau khi sửa mô tả thì không cần push gì thêm — sửa mô tả là workflow chạy lại.

PR do Dependabot mở được miễn, vì nó không có issue để gắn.

### 2. Issue luôn viết bằng tiếng Anh

Tiêu đề và nội dung issue **luôn bằng tiếng Anh**, không có ngoại lệ. Repo này công khai nên issue là mặt tiền của dự án: người ngoài đọc để quyết định có đóng góp hay không, và công cụ tìm kiếm lập chỉ mục chúng.

- Viết tiếng Anh tự nhiên, không dịch máy từ tiếng Việt.
- Thuật ngữ kỹ thuật giữ nguyên dạng gốc: `curl`, `systemd`, `~/.ssh/config`.
- Trích dẫn câu tiếng Việt từ code hoặc từ điển thì giữ nguyên tiếng Việt trong dấu ngoặc kép, nhưng phần giải thích vẫn là tiếng Anh.

Luật này **do người review kiểm**, không có CI: không có cách nào phát hiện ngôn ngữ đủ tin cậy để chặn tự động. Issue viết sai ngôn ngữ sẽ bị yêu cầu sửa trước khi có ai nhận việc.

### 3. Nội dung trang chỉ sửa trong file từ điển

Chữ hiển thị nằm ở `src/dictionaries/`. Không viết cứng chuỗi tiếng Việt hay tiếng Anh trong component. Hai bản `vi` và `en` phải cùng tập key — type check sẽ bắt nếu lệch.

### 4. Không tự quyết định những việc thuộc về chủ dự án

Không tự đổi, và không tự thêm, những thứ sau trong một PR thường:

- Giá và cấu trúc gói — nguồn duy nhất là `src/lib/pricing.ts`
- Câu về bảo mật, quyền riêng tư, hoặc dữ liệu rời máy
- Văn bản pháp lý (`/privacy`, `/terms`)
- Màu thương hiệu và logo
- Chủ thể phát hành ghi trên site

Nếu công việc của bạn cần chạm vào những mục này, ghi rõ trong issue trước khi code.

### 5. Đường dẫn công khai là hợp đồng

Route đã phát hành thì không đổi. Nếu buộc phải đổi, thêm redirect 308 vào `src/proxy.ts` trong **cùng PR** — xem `movedPaths` để biết mẫu.

## Trước khi mở PR

Chạy và dán output vào mô tả PR:

```bash
rm -rf .next        # bắt buộc: bản cache cũ sinh CSS thiếu utility và làm mất cả design system
pnpm build
npx tsc --noEmit
```

Thứ tự này quan trọng: `PageProps` là type do Next sinh trong `.next/types` lúc build. Chạy `npx tsc --noEmit` một mình trên clone mới sẽ báo `Cannot find name 'PageProps'` ở mọi page — không phải lỗi code, chỉ là chưa build lần nào.

Với thay đổi giao diện, kèm ảnh chụp ở bốn cấu hình: **1440 light, 1440 dark, 390 light, và `/vi`**.

Với thay đổi nội dung có lệnh shell: **mọi lệnh phải chạy thật**, dán output thật. Không chép lệnh từ tài liệu mà chưa chạy.

## Cách viết mô tả PR

Giữ ngắn và trả lời bốn câu:

1. **Issue:** `Closes #…`
2. **Đổi gì:** một đoạn, không liệt kê từng file
3. **Kiểm chứng:** output của build, typecheck, và ảnh chụp nếu có
4. **Chưa làm / rủi ro:** điều gì còn treo, hoặc "không có"

Không cần mục "Giới thiệu" hay "Tóm tắt dự án" — người review đã biết repo này là gì.

## Ngôn ngữ

| Bề mặt | Ngôn ngữ |
|---|---|
| Issue (tiêu đề + nội dung) | **Tiếng Anh**, luôn luôn |
| Mô tả PR | **Tiếng Anh** |
| Bình luận, thảo luận trong issue/PR | Tiếng Việt được, nếu đó là trao đổi nội bộ |
| Mã, tên biến, thông điệp commit | Tiếng Anh |
| Chữ hiển thị trên site | Cả tiếng Việt và tiếng Anh, theo mục 3 |

Lý do tách hai nhóm: issue và mô tả PR là thứ ở lại lâu dài và người ngoài đọc; bình luận là trao đổi nhất thời trong nhóm.

## Giọng văn nội dung công khai

Site nói với người dùng kỹ thuật, nên nội dung phải chịu được kiểm chứng:

- Không tính từ tự khen: "mạnh mẽ", "đột phá", "toàn diện", "hàng đầu", "tốt nhất".
- Không bịa số liệu, đánh giá, logo khách hàng, số người dùng.
- Không hứa "đã audit", "kiểm thử xâm nhập", "bảo mật tuyệt đối", "giám sát 24/7", "không có gì rời khỏi máy".
- Nói đúng giới hạn ngay cạnh lợi ích, không giấu ở cuối trang.
