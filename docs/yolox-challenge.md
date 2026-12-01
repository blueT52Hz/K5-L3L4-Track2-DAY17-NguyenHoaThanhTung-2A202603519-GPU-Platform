# Thử thách · YOLOX-tiny trên runtime hôm nay

**Mức 3 · bonus tối đa +6 · làm sau khi xong core ①**

[YOLOX](https://github.com/Megvii-BaseDetection/YOLOX) (Apache-2.0) là một detector gọn và nhanh. Các dependency và bước build của repo có thể không phù hợp ngay với runtime GPU bạn đang dùng. Ghi phiên bản Python, PyTorch và từng lỗi thực tế thay vì giả định runtime có phiên bản cố định. Làm cho môi trường chạy được là **một nửa bài**.

| Bước | Bằng chứng | Điểm |
|---|---|---:|
| Dựng môi trường chạy được inference YOLOX-tiny trên ảnh mẫu | `submission/yolox/SETUP-yolox.md`: lệnh đã chạy, phiên bản, từng lỗi gặp phải và cách bạn sửa. Người khác làm theo phải chạy được. | +2 |
| Baseline và tối ưu inference | Đo bằng cùng phương pháp với `bench.py` (warmup, sync, median). Bảng trước/sau cho batch, fp16 và `channels_last`, kèm **vị trí nút thắt**, vì tiền xử lý và NMS chạy trên CPU. | +2 |
| Export | Export ONNX, chạy trên ONNX Runtime GPU hoặc TensorRT. Ghi số đo và độ lệch output so với PyTorch. | +2 |

## Chuẩn bị weights và ảnh trước buổi

Tải từ nguồn upstream chính thức, không phụ thuộc release của repo lab:

- [Weights YOLOX-tiny, release 0.1.1rc0](https://github.com/Megvii-BaseDetection/YOLOX/releases/download/0.1.1rc0/yolox_tiny.pth), khoảng 41 MB.
- [Ảnh mẫu dog.jpg trong YOLOX 0.3.0](https://github.com/Megvii-BaseDetection/YOLOX/blob/0.3.0/assets/dog.jpg): chọn tải file gốc trong GitHub, hoặc lấy `assets/dog.jpg` khi checkout source YOLOX cùng tag.

Lưu bản local trước giờ học; ghi URL, tag source YOLOX, vị trí file và phiên bản thư viện trong `submission/yolox/SETUP-yolox.md`. Nếu dùng ảnh khác, ghi rõ nguồn và dùng cùng ảnh cho các lượt so sánh. Giữ weights/source tải về trong `data/yolox/` hoặc ngoài repo, không commit checkpoint lớn. Khi không tải được, báo TA để nhận bản cache; phần core S1–S3 vẫn thực hiện độc lập với thử thách này.

<details><summary>Gợi ý</summary>

- Đọc lỗi từ dưới lên. Gói nào bị lỗi khi **build**, gói nào bị lỗi khi **import**?
- Inference có thật sự cần mọi thứ trong `requirements.txt` không?
- `pip install -e .` không phải là cách duy nhất để dùng một repo.
- Trên Colab có khoảng 2 vCPU. Nếu GPU chỉ bận 30% thì phần còn lại của thời gian nằm ở đâu?

</details>
