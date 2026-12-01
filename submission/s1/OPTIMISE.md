# S1 - Nhật ký tối ưu (Tesla T4, Colab, 2 vCPU)

> BẢN NHÁP: AI soạn từ số đo trong `results/s1/`. Người nộp đọc, kiểm tra và viết lại bằng lời của mình trước khi nộp.

Mỗi tag chỉ đổi **một** thứ so với tag ngay trước. Mỗi tag có một commit `lab/s1/pipeline.py` và `config.pipeline_sha` trong file bench tương ứng.

## Bảng tổng

| Tag | Thay đổi | Train img/s | Infer img/s | p95 batch (ms) | Cold (s) | Agreement | Loss tail | sha |
|---|---|---:|---:|---:|---:|---:|---:|---|
| baseline | - | 748 | 1853 | 3.66 | 0.213 | 1.000 | 1.898 | 39106c29 |
| gpu_preproc | resize + normalize trên GPU | 841 | 4101 | 4.76 | 0.181 | 1.000 | 1.862 | 84d97962 |
| infer_batch256 | `INFER_BATCH` 16 → 256 | 849 | 9296 | 25.61 | 0.200 | 1.000 | 1.826 | f7358e9a |
| amp_fp16 | autocast fp16 + GradScaler | 995 | 21748 | 9.86 | 0.217 | 0.999 | 1.827 | cea571c2 |
| train_batch64 | `BATCH_SIZE` 16 → 64 | 3331 | 20543 | 10.13 | 0.288 | 1.000 | 1.643 | 276dd04e |
| **channels_last** (chọn) | layout NHWC | **3662** | 21348 | 10.00 | 0.218 | 1.000 | 1.643 | 321b670d |
| workers2 | `num_workers` 0 → 2 | 3142 | 12665 | 8.44 | 0.270 | 1.000 | 1.643 | 0dce471b |

Lượt export: `channels_last`, train **4.90x**, inference **11.52x** so với baseline. Loss guard: mọi lượt có loss tail ≤ 1.15 × 1.898 = 2.18.

## Chẩn đoán trước khi sửa (baseline)

- [profile_baseline_summary.json](../../results/s1/profile_baseline_summary.json): mỗi bước train chờ dữ liệu 6.3 ms, chuyển + tính 19.1 ms (đo dưới profiler).
- Inference: một batch 16 mất đầu-cuối 16 / 1853 = 8.6 ms, trong đó `infer_step` p50 chỉ 3.4 ms. Khoảng 60% thời gian nằm **ngoài model**: PIL resize và `ToTensor` từng ảnh trên CPU (máy chỉ 2 vCPU, `num_workers=0`).

## Từng lượt

### 1. gpu_preproc
- **Nút thắt thấy:** CPU chuẩn bị ảnh từng cái một, GPU phải chờ.
- **Đổi:** `Dataset` trả tensor `uint8` 32×32; resize bilinear và normalize chạy trên GPU. Hàm `preprocess` làm tròn sau mỗi chiều nội suy để giống PIL.
- **Trước → sau:** infer 1853 → 4101 img/s (2.21x); train 748 → 841 (1.12x).
- **Vì sao:** bỏ vòng lặp PIL trên CPU; truyền `uint8` qua PCIe nhỏ hơn `float32` 4 lần. p95 tăng 3.66 → 4.76 ms vì tiền xử lý nay nằm **trong** `infer_step` nên bị tính vào latency, dù mỗi batch đầu-cuối nhanh hơn. Agreement 1.000 cho thấy cách resize khớp tham chiếu.
- Train chỉ tăng 12% → phần lớn thời gian train không nằm ở dữ liệu, khớp với profile (tính chiếm 75%).

### 2. infer_batch256
- **Nút thắt thấy:** batch 16 chỉ dùng một phần nhỏ GPU; chi phí cố định mỗi batch (Python, launch kernel, sync) chia cho quá ít ảnh.
- **Đổi:** `INFER_BATCH = 256`.
- **Trước → sau:** infer 4101 → 9296 img/s (2.27x); p95 mỗi batch 4.76 → 25.61 ms.
- **Vì sao:** thời gian trên mỗi ảnh giảm từ 0.244 ms xuống 0.108 ms. Đổi lại latency một batch tăng khoảng 5 lần: throughput và latency kéo ngược nhau.

### 3. amp_fp16
- **Nút thắt thấy:** batch lớn rồi thì nghẽn ở phép tính fp32.
- **Đổi:** `torch.autocast` fp16 cho train và infer, thêm `GradScaler`. Tiền xử lý giữ fp32 để phép làm tròn không lệch.
- **Trước → sau:** infer 9296 → 21748 img/s (2.34x); p50 25.1 → 8.9 ms; train 849 → 995 (1.17x).
- **Vì sao:** T4 có tensor core cho fp16. Agreement 0.999 (lệch 2/2000 ảnh), vẫn trên ngưỡng 0.98. Train lợi ít vì batch 16 vẫn bị chi phí mỗi bước chi phối.

### 4. train_batch64
- **Nút thắt thấy:** 625 bước nhỏ, mỗi bước đều trả chi phí cố định (launch kernel, `loss.item()` đồng bộ).
- **Đổi:** `BATCH_SIZE = 64`, giữ nguyên learning rate 0.05.
- **Trước → sau:** train 995 → 3331 img/s (3.35x); epoch 10.05 → 3.00 s; số bước 625 → 157; loss tail 1.827 → 1.643.
- **Vì sao:** số lần đồng bộ CPU-GPU giảm 4 lần và mỗi bước GPU được dùng đầy hơn. Loss không xấu đi dù ít bước hơn (ở batch 16, loss bước 100 từng vọt lên 3.4-3.6 vì nhiễu lớn với lr 0.05).
- Inference không đổi cấu hình nhưng đo 21748 → 20543 (-5.5%): đây là **dao động giữa các lượt đo**.

### 5. channels_last
- **Nút thắt thấy:** kernel convolution fp16 của cuDNN chạy tốt hơn với layout NHWC.
- **Đổi:** model và tensor đầu vào dùng `torch.channels_last`.
- **Trước → sau:** train 3331 → 3662 (+10%); infer 20543 → 21348 (+4%).
- **Vì sao:** giảm chuyển layout quanh convolution. Với inference, mức +4% nằm trong dao động đo (so với `amp_fp16` còn thấp hơn 1.8%), nên **không kết luận là giúp** cho inference.

### 6. workers2 - thay đổi KHÔNG giúp
- **Giả thuyết trước khi đo:** nghĩ rằng thêm worker nạp dữ liệu có thể che thời gian chờ; nghi ngờ vì máy chỉ 2 vCPU và dữ liệu đã nằm sẵn trong RAM.
- **Đổi:** `NUM_WORKERS = 2`.
- **Trước → sau:** train 3662 → 3142 (-14%); infer 21348 → 12665 (-41%).
- **Vì sao:** sau `gpu_preproc`, `__getitem__` chỉ cắt một tensor có sẵn nên không còn việc CPU để song song hóa. Worker thêm chi phí khởi tạo process mỗi lần tạo iterator và chi phí chuyển tensor giữa các process, lại tranh 2 vCPU với luồng đang launch kernel. Tập infer chỉ có 8 batch nên chi phí khởi tạo chiếm tỉ lệ lớn nhất. p95 `infer_step` thấp hơn (8.44 ms) không đại diện cho throughput vì số này không tính thời gian chờ loader.
- **Quyết định:** quay về `NUM_WORKERS = 0` (commit "keep num_workers=0").

## Câu hỏi tự kiểm

- **Chỉ được sửa một thứ:** với bản baseline này tôi chọn đưa tiền xử lý lên GPU, vì phép tính ở mục chẩn đoán cho thấy 60% thời gian inference nằm ngoài model. Các hệ số nhân phía sau được đo cộng dồn nên không dùng để kết luận tác dụng riêng của từng thay đổi trên baseline.
- **Batch cho SLO 200 ms:** theo [phép đo theo batch](../s3/serving-measurements.json), batch 256 có p95 9.7 ms, còn rất xa 200 ms.
- **Cold start:** bench ghi 0.218 s vì chạy trong process đã train xong (CUDA đã khởi tạo). Đo process mới hoàn toàn: 5.0-6.0 s, gồm import 3.0-4.0 s, nạp model 0.55-0.67 s, batch đầu 0.41-0.60 s.
