# Lắc Xì

Minigame lì xì ngày Tết bằng tiếng Việt — trao lộc, mở bao bất ngờ và cùng nhau đón một mùa xuân vui vẻ. Ứng dụng dùng React 18, Vite, TypeScript và Firebase; chơi nhanh trên cùng thiết bị không cần Firebase hay đăng nhập.

## Tính năng

- Thiết lập ngân sách và cơ cấu bao lì xì, gồm cả bao rỗng; kiểm tra ngân sách và số lượng bao theo thời gian thực.
- Chơi nhanh trên cùng thiết bị, lưu lượt chơi vào trình duyệt để tiếp tục sau khi tải lại trang.
- Xòe bao, rút ngẫu nhiên không hoàn lại và xem bảng tổng kết.
- Đăng nhập Google để tạo lượt lì xì chia sẻ, theo dõi người nhận theo thời gian thực, đóng/mở lượt và xem tổng tiền đã phát.
- Nhạc xuân tạo bằng Web Audio API, có thể bật/tắt và lưu lựa chọn.
- Không xử lý thanh toán. Người trao lì xì tự trao tiền mặt.

## Chạy tại máy

```sh
npm install
npm run dev
```

## Cấu hình Firebase

1. Tạo dự án tại [Firebase Console](https://console.firebase.google.com/).
2. Trong **Authentication → Sign-in method**, bật nhà cung cấp **Google**.
3. Trong **Authentication → Settings → Authorized domains**, thêm `ttpa1122.github.io` (và `localhost` khi phát triển tại máy).
4. Tạo cơ sở dữ liệu **Cloud Firestore**.
5. Sao chép `.env.example` thành `.env` và điền sáu giá trị cấu hình Web App trong **Project settings → General → Your apps**.
6. Thay `your-firebase-project-id` trong `.firebaserc` bằng Project ID của bạn rồi triển khai luật:

   ```sh
   npx firebase-tools login
   npx firebase-tools deploy --only firestore:rules
   ```

Không có cấu hình Firebase thì chế độ **Lì xì nhanh** vẫn hoạt động; các màn hình phát/chia sẻ lượt sẽ hiển thị hướng dẫn thân thiện thay vì gây lỗi.

## GitHub Pages

1. Trong kho GitHub, mở **Settings → Pages** và chọn **Source: GitHub Actions**.
2. Trong **Settings → Secrets and variables → Actions → Variables**, tạo các biến cấu hình công khai sau (không cần lưu chúng dưới dạng secret):
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
3. Đẩy nhánh `main`; workflow sẽ build bằng Node.js 20 và triển khai thư mục `dist` lên GitHub Pages.

Đường dẫn ứng dụng dùng HashRouter để hoạt động ổn định trên GitHub Pages tại `/lac-xi-web/`.

## Kiểm tra

```sh
npm run test:run
npm run typecheck
npm run lint
npm run build
```
