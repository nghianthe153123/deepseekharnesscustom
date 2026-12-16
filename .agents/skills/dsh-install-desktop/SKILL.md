---
name: dsh-install-desktop
description: Cài nhanh hoặc cập nhật DeepSeek Harness Custom trên Windows x64, mở giao diện Desktop và tạo shortcut. Dùng khi người dùng muốn cài DSH từ fork nghianthe153123/deepseekharnesscustom.
---

# Cài nhanh DeepSeek Harness Custom

Mặc định mở giao diện và tạo shortcut trên Desktop. Chỉ cấu hình API key, model hoặc CLI khi người dùng yêu cầu riêng.

## Chọn bản cài

1. Xác định commit được yêu cầu. Với bản mới nhất, lấy SHA bằng `git ls-remote https://github.com/nghianthe153123/deepseekharnesscustom.git refs/heads/main`. Tìm ứng dụng qua mục gỡ cài đặt **DeepSeek Harness Custom** của người dùng hiện tại hoặc tại `%LOCALAPPDATA%\Programs\DeepSeek Harness Custom`.
2. Nếu ứng dụng đã có, đọc manifest bằng đoạn PowerShell bên dưới. Đặt `$app` là thư mục cài và `$skill` là thư mục chứa SKILL.md này. Lệnh dùng Node đi kèm ứng dụng. Nếu build sạch, đúng fork và đúng commit, chuyển thẳng đến bước mở giao diện. Khi người dùng chỉ cần giao diện mới nhất, có thể tái sử dụng build nếu `git diff --name-only <build-commit> <target-commit>` chỉ liệt kê thay đổi tài liệu hoặc skill. Báo đúng commit của binary. Khi yêu cầu đích danh SHA, cần khớp tuyệt đối.

```powershell
& "$app/resources/runtime/primary-runtime/dependencies/node/bin/node.exe" "$skill/scripts/read-build.cjs" "$app/resources/app.asar"
```

3. Tìm bộ cài đã build trong thư mục đầu ra của checkout, vị trí người dùng cung cấp hoặc release của chính fork nếu có. Đối chiếu SHA-256 với bản đã xác minh hoặc checksum do nguồn phát hành cung cấp. Cùng một số phiên bản có thể thuộc nhiều commit. Bộ cài đã kiểm chứng của commit `fd15c74864435dc5013a184d0222a361e6ad3b7c` có SHA-256 `977FCB43DB74273B5C03E4AF99896B129D3714286A3CA5A7169BD76C61306701`.
4. Nếu cần build, dùng checkout sạch ở đường dẫn Windows ngắn, có quyền ghi. Xem mục **Build the Windows Desktop installer from source** trong README của checkout để chuẩn bị toolchain. Dùng phiên bản pnpm ghi trong `package.json` và store hiện có. Chạy lần lượt các lệnh sau từ gốc repo, kiểm tra mã thoát từng lệnh trước khi tiếp tục.

```powershell
pnpm install --frozen-lockfile
pnpm run package:desktop:win:x64:custom --check
pnpm run package:desktop:win:x64:custom
```

Bộ cài nằm tại `apps/desktop/.desktop-build/targets/win-x64/unsigned-artifacts/deepseek-harness-custom-<version>-win-x64-unsigned.exe`. Kiểm tra manifest của thư mục `win-unpacked` cùng cấp rồi ghi nhận SHA-256 của bộ cài để tái sử dụng. Nếu pnpm báo `EPERM` ở bước tạo junction, kiểm tra quyền tạo junction tại checkout trước khi tải lại phụ thuộc.

## Cài và mở giao diện

Chạy `$result = Start-Process -FilePath $installer -ArgumentList '/S' -PassThru -Wait` với đường dẫn bộ cài đã chọn. Kiểm tra `$result.ExitCode` rồi đọc lại manifest ở thư mục đã cài. Giữ profile hiện có.

Mở `DeepSeek Harness Custom.exe` trong thư mục cài. Xác nhận tiến trình sở hữu cửa sổ có đúng đường dẫn và có tiêu đề, thường là **DeepSeek Harness**. Khi bản portable cũ giữ khóa single-instance, lần mở mới có thể trả mã 0 và chỉ đưa cửa sổ cũ lên trước. Dùng **Quit** ở khay hệ thống khi người dùng sẵn sàng đóng bản cũ rồi mở lại bản đã cài. Trên màn hình chào, chọn **API Key → Set up later** để vào workspace nếu người dùng muốn bỏ qua đăng nhập.

Kiểm tra `DeepSeek Harness Custom.lnk` trong thư mục do `[Environment]::GetFolderPath('DesktopDirectory')` trả về. Nếu thiếu hoặc sai đích, dùng `WScript.Shell.CreateShortcut` để đặt `TargetPath` và `IconLocation` về executable đã cài, đặt `WorkingDirectory` về thư mục cài rồi gọi `Save()`. Báo phiên bản, commit và trạng thái cửa sổ thực tế.
