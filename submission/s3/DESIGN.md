# S3 - Scale hệ phân loại ảnh kiện hàng LogiX-VN lên 100 lần

> BẢN NHÁP: AI soạn từ số đo của lab và các giả định ghi rõ. Người nộp đọc, kiểm tra và viết lại bằng lời của mình trước khi nộp. LogiX-VN là công ty hư cấu.

Số máy kiểm: [design.yaml](design.yaml). Nhãn **[đo]** là số có file nguồn, **[giả định]** là số chưa đo.

## Tóm tắt 2 phút

- Hôm nay: 1 làn phân loại, model ResNet-18 chạy trên máy một người dùng. Mục tiêu: **100 làn, 2000 ảnh/s lúc đỉnh, p95 ≤ 200 ms**.
- Nút thắt **không phải GPU** mà là CPU giải mã ảnh: 1 T4 xử lý 2400 ảnh/s ngay cả ở batch 8, còn 1 thread CPU chỉ 244 ảnh/s.
- Kế hoạch: 8 pod ingest (CPU), 2 pod GPU, 4 pod ghi kết quả; khoảng **35 USD/ngày**, **0.00061 USD cho 1000 ảnh** [giả định giá].

## 1. Ứng dụng và tải

Camera tại mỗi làn chụp kiện, hệ thống trả lớp hàng (10 lớp) để bộ gạt chuyển làn. Một request: JPEG 640×480 → giải mã + resize 32×32 → model (resize 64×64 và normalize trên GPU) → trả kết quả cho bộ gạt → ghi sự kiện bất đồng bộ.

| Đại lượng | Giá trị | Vì sao tin [giả định] | Nếu sai |
|---|---|---|---|
| λ đỉnh | 100 làn × 5 kiện/s × 4 camera = **2000 ảnh/s** | Làn phân loại cỡ vài kiện/s lúc hàng về; 4 mặt chụp | Gấp đôi (8 camera): ingest 15 pod, GPU 3 |
| Đỉnh/trung bình | 3 | Hàng về theo đợt xe sáng và chiều | Đợt dồn hơn thì lịch cron phải mở sớm hơn |
| SLO p95 | **200 ms** | Camera cách bộ gạt 1 m, băng chuyền 2 m/s = 500 ms; chừa 300 ms cho cơ cấu gạt | Băng nhanh gấp đôi: còn 250 ms tổng, bỏ cửa sổ batch |

## 2. Nút thắt

| Bước | Loại | Bằng chứng |
|---|---|---|
| Giải mã + resize JPEG | CPU (thư viện C) | [đo] [decode](decode-measurements.json): 244 ảnh/s với 1 thread, 471 với 2, 807 với 4, 966 với 8 (p95 tăng lên 13 ms) |
| Model | GPU | [đo S1] [s1.json](../../results/s1.json): 21,348 img/s ở batch 256; [theo batch](serving-measurements.json): batch 8 → 2406 img/s, p95 3.8 ms |
| Ghi kết quả | IO | [đo S2] W3: 96 lời gọi 60 ms, async 8 đồng thời mất 0.88 s (8.19x) |

Hai bài học từ lab áp thẳng vào đây:

- **Từ ①:** ở baseline, khoảng 60% thời gian inference nằm ngoài model do tiền xử lý PIL trên CPU; đưa resize lên GPU nâng 1853 → 4101 img/s. Vì vậy ingest chỉ giải mã và thu về `uint8` 32×32 (3 KB mỗi ảnh), phần còn lại làm trên GPU.
- **Từ ②:** Pillow nhả GIL khi giải mã, giống W2, nên **thread** là đủ (4 thread được 3.3x). Nếu bước này là Python thuần như W1 thì thread vô ích (0.72x ở 8 thread) và phải dùng process (4.31x, Amdahl s ≈ 0.107).

## 3. Sizing

`replicas = ⌈λ / (X·ρ)⌉`, `L = λW`.

| Tầng | X mỗi replica | ρ | Replica đỉnh | Replica sàn | W | L = λW |
|---|---:|---:|---:|---:|---:|---:|
| ingest (4 vCPU) | 470 | 0.6 | ⌈2000/282⌉ = **8** | 2 | 0.020 s | 40 |
| classifier-gpu (1 T4) | 2400 | 0.7 | ⌈2000/1680⌉ = **2** | 1 | 0.010 s | 20 |
| result-writer | 870 | 0.7 | ⌈2000/609⌉ = **4** | 2 | 0.074 s | 148 |

Cách chọn X:

- **ingest:** lấy số đo 2 thread cho pod 4 vCPU vì vCPU trên cloud thường là hyper-thread, còn laptop đo trên core vật lý [giả định]. Phải đo lại trên node thật.
- **GPU:** không dùng 21,348 (batch 256, offline). Mỗi replica nhận khoảng 1000 ảnh/s, cửa sổ 5 ms chỉ gom được vài ảnh, nên lấy throughput **batch 8**. Khi tải dồn, batch lớn dần và năng lực tăng (batch 64: 18,890 img/s [đo]).
- **writer:** 108.7 lời gọi/s ở 8 đồng thời [đo], nhân tuyến tính lên 64 [giả định; cần kho đích chịu được].

**Headroom λ·T_cold:** T_cold thật của process phục vụ là **5.74 s** [đo, trung vị 3 lần], nên trong lúc một pod mới khởi động có `2000 × 5.74 ≈ 11,500` ảnh đến. Con số 0.218 s trong `s1.json` đo trong process đã khởi tạo CUDA nên **không** dùng để lập kế hoạch. Node mới còn phải kéo image (vài phút [giả định]), vì vậy đỉnh được phủ bằng replica bật sẵn theo lịch chứ không chờ autoscale.

Độ trễ đường đồng bộ: ingest 20 ms + GPU 10 ms + mạng 20 ms [giả định] ≈ 50 ms, cách SLO 200 ms.

VRAM: đỉnh PyTorch cấp phát 136 MiB ở batch 256 [đo], chưa tính CUDA context. Không có LLM nên không có KV cache.

## 4. Kiến trúc

```mermaid
flowchart LR
  C[100 làn · camera] -->|JPEG| I[ingest · Deployment CPU<br/>2-8 pod · scale theo in-flight]
  I -->|uint8 32x32| G[classifier · Deployment GPU<br/>1-2 pod, max 3 · scale theo queue + cron]
  G -->|lớp + độ tin cậy| I
  I -->|trả trong 200 ms| D[bộ gạt]
  I -.sự kiện.-> Q[(queue chia theo parcel_id)]
  Q --> W[result-writer · Deployment IO<br/>2-4 pod, max 6 · scale theo lag]
  W --> S[(kho kết quả)]
  I -->|quá 150 ms hoặc tin cậy thấp| M[làn thủ công]
```

| Tầng | Kind | Tín hiệu scale | Vì sao |
|---|---|---|---|
| ingest | Deployment | request đang xử lý mỗi pod | CPU-bound nên CPU cũng dùng được, nhưng in-flight tăng ngay khi hàng đợi hình thành, còn CPU trung bình phản ứng trễ |
| classifier | Deployment | độ sâu hàng đợi + cron | **Không dùng CPU:** ở ②, worker bận 100% chỉ 15% CPU, HPA không đổi quy mô lần nào, p95 chờ 182 s; policy hàng đợi 0 s |
| writer | Deployment | lag của queue | IO-bound, CPU gần như không đổi khi tắc |

Queue chia theo `parcel_id`, không theo kho: ở ②, chia theo kho cùng `hash()` cho imbalance 2.26-3.02x và mất kiện; khóa ổn định theo mã kiện cho 1.03x, 0 mất, 0 trùng.

## 5. GPU

- **2 × T4, mỗi pod 1 GPU riêng.** ResNet-18 là model nhỏ, T4 đã dư: mỗi replica ở đỉnh dùng khoảng 42% năng lực batch 8.
- **Không MIG:** T4 không hỗ trợ.
- **Không time-slicing/MPS cho serving:** time-slicing không cô lập bộ nhớ và làm p95 phụ thuộc hàng xóm; MPS giảm cô lập lỗi (một client sập có thể kéo cả nhóm). Hai pod phải nằm trên hai node (`topologySpreadConstraints`) để chịu lỗi một node. MPS đáng xét khi thêm model thứ hai trên cùng cặp GPU.
- **Team khác / retrain:** ban đêm serving xuống 1 replica, trả 1 GPU cho job retrain qua Kueue (`nvidia.com/gpu` quota 1). Pod serving có PriorityClass cao hơn nên đẩy job train ra khi cần; job lưu checkpoint mỗi 50 bước. Ước lượng: 5 triệu ảnh × 20 epoch ÷ 3662 img/s [đo S1] ≈ 7.6 giờ [giả định cỡ dữ liệu], vừa cửa sổ đêm 8 giờ nhưng rất sát.
- Replica thứ 3 (max KEDA) chỉ lên được khi cluster autoscaler cấp thêm node.

## 6. Manifest

| File | Nội dung |
|---|---|
| [gpu-inference.yaml](manifests/gpu-inference.yaml) | Deployment GPU (1 GPU nguyên), startup/readiness/liveness, Service, PDB. `/ready` chỉ trả 200 sau khi nạp weight, warm-up và qua golden set |
| [ingest-and-result-writer.yaml](manifests/ingest-and-result-writer.yaml) | Deployment ingest + writer, Service |
| [autoscaling-keda.yaml](manifests/autoscaling-keda.yaml) | 3 ScaledObject: cron + hàng đợi, in-flight, lag |
| [training-quota-kueue.yaml](manifests/training-quota-kueue.yaml) | PriorityClass, ResourceFlavor, ClusterQueue, LocalQueue, Job retrain |

Giới hạn: image là placeholder, manifest mới kiểm parse YAML, **chưa apply lên cụm nào**.

## 7. Khi nó hỏng

| Tình huống | Phát hiện (cảnh báo sớm) | Phản ứng |
|---|---|---|
| Mất GPU pod/node giữa đợt | `DCGM_FI_DEV_XID_ERRORS` > 0; ready < 2 trong 30 s | Replica còn lại chịu 2400 ảnh/s ở batch 8 > 2000; drain và thay node |
| Xe dỡ hàng dồn tải | hàng đợi > 64/replica trong 15 s; p95 > 100 ms (nửa SLO) | Batch lớn dần, KEDA thêm replica, request quá 150 ms sang làn thủ công |
| Camera bẩn, thiếu sáng | tỉ lệ độ tin cậy thấp theo camera > 10% trong 5 phút | Làn đó sang thủ công, tạo ticket, loại ảnh khỏi dữ liệu retrain |
| Tiền xử lý serving lệch với train | golden set 200 ảnh lúc khởi động, agreement < 98% | Pod không Ready, bản cũ tiếp tục phục vụ, rollback |
| Kho kết quả chậm | lag tăng 2 phút; p95 writer > 300 ms | Đường phân loại không bị ảnh hưởng; đệm ở queue, scale writer |

Rollout model mới: canary 5%, so phân bố lớp với bản cũ trước khi mở rộng.

## 8. Chi phí

Giá [giả định, cần kiểm tra lại]: VM 4 vCPU + 1 T4 là 0.54 USD/giờ; CPU 0.04 USD/vCPU-giờ.

| Khoản | Tính | USD/ngày |
|---|---|---:|
| GPU theo lịch | (2 × 16 h + 1 × 8 h) = 40 GPU-giờ × 0.54 | 21.60 |
| ingest, trung bình 3 pod | 3 × 4 vCPU × 24 h × 0.04 | 11.52 |
| writer, trung bình 2 pod | 2 × 1 vCPU × 24 h × 0.04 | 1.92 |
| **Tổng** | | **35.04** |

Ảnh/ngày: 2000/3 × 86,400 = 57.6 triệu → **0.00061 USD / 1000 ảnh** (riêng GPU 0.00038). GPU-giờ/ngày: sàn 24, đỉnh 48, theo lịch 40. Chưa gồm queue, kho lưu, mạng, phí cluster.

**Phương án rẻ hơn - chỉ 1 GPU cả ngày:** tiết kiệm 16 GPU-giờ = 8.64 USD/ngày. Giá phải trả: mất pod là mất toàn bộ phân loại cho tới khi có lại (5.74 s nếu chỉ restart process; khoảng 300 s nếu thay node [giả định]).

**Điểm hòa vốn** [giả định: 0.01 USD công phân loại tay mỗi kiện]: 300 s mất node lúc đỉnh = 300 × 500 kiện/s = 150,000 kiện = 1500 USD. 1500 / 8.64 ≈ 174 ngày. Nếu sự cố mất node lúc đỉnh xảy ra **dày hơn một lần mỗi ~6 tháng** thì giữ 2 GPU rẻ hơn.

## Cái gì chưa được chứng minh

- X của ingest và writer phải đo lại trên node thật; decode đo trên ảnh CIFAR phóng to, không phải ảnh trạm.
- X của GPU đo bằng một process gửi tuần tự, chưa có HTTP, batching động hay tải đồng thời.
- Chưa load test toàn đường nên p95 200 ms mới là ngân sách, chưa phải kết quả.
