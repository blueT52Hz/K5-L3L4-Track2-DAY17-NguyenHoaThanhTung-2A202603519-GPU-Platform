# S2 - Kết quả cụm worker trên laptop

> BẢN NHÁP: AI soạn từ số đo trong `results/s2/`. Người nộp đọc, kiểm tra và viết lại bằng lời của mình trước khi nộp.

Máy: Xeon E5-2682 v4 (16 core / 32 thread), Windows 10, Python 3.12.5, start method `spawn`. Dự đoán ([predictions.yaml](predictions.yaml)) được commit trước khi đo và không sửa sau đó.

## 1. Dự đoán so với số đo (8 worker, speed-up so với tuần tự)

Nguồn: [matrix.json](../../results/s2/matrix.json).

| Việc | Cách chạy | Dự đoán | Đo | Giây | Lệch |
|---|---|---:|---:|---:|---|
| W1 (tuần tự 4.62 s) | threads | 0.9 | 0.72 | 6.38 | chậm hơn dự đoán |
| W1 | processes | 4.5 | 4.31 | 1.07 | gần đúng |
| W1 | async | 1.0 | 0.98 | 4.71 | đúng |
| W2 (tuần tự 7.27 s) | threads | 6.0 | 7.16 | 1.02 | tốt hơn |
| W2 | processes | 4.5 | 5.43 | 1.34 | tốt hơn |
| W2 | async | 1.0 | 1.01 | 7.20 | đúng |
| W3 (tuần tự 7.23 s) | threads | 7.5 | 8.68 | 0.83 | tốt hơn, vượt 8x |
| W3 | processes | 4.5 | 5.89 | 1.23 | tốt hơn |
| W3 | async | 7.8 | 8.19 | 0.88 | gần đúng, nhưng thứ tự với threads bị ngược |

Giải thích các ô lệch:

- **W1 threads 0.72x:** GIL chỉ cho một thread chạy bytecode tại một thời điểm, nên không có song song; 8 thread còn tranh nhau GIL và đổi ngữ cảnh trên nhiều core, thành ra chậm hơn tuần tự 1.38 lần. Tôi đã đánh giá thấp chi phí tranh chấp này.
- **W2 threads 7.16x:** `sha256` nhả GIL khi băm khối 1 MB, và máy có 16 core vật lý nên 8 thread gần như không tranh core. Mức tranh chấp bộ nhớ tôi lo ngại nhỏ hơn dự đoán.
- **W2 processes 5.43x và W3 processes 5.89x:** chi phí spawn thấp hơn tôi ước. Processes vẫn thua threads ở cả hai việc (1.34 s so với 1.02 s; 1.23 s so với 0.83 s) vì phải khởi động interpreter và pickle task, mà không được thêm gì khi GIL đã nhả sẵn.
- **W3 vượt 8x:** tuần tự mất 7.23 s cho 96 lời gọi, tức 75 ms mỗi lời gọi dù server chỉ hẹn trễ 60 ms; threads mất 0.83 s cho 12 đợt, tức khoảng 69 ms mỗi đợt. Chênh lệch trên mỗi lời gọi làm tỉ số vượt 8. Tôi **nghi** do độ phân giải timer và thời gian đánh thức trên Windows, chưa đo riêng để xác nhận.
- **Dao động đo:** lượt chạy với code starter (trước khi sửa) cho W3 threads 8.21x, W2 threads 7.31x, W1 threads 0.75x. Khoảng 5% chênh giữa hai lượt là nhiễu, nên khoảng cách threads/async ở W3 (8.68 so với 8.19) không đủ để kết luận cái nào nhanh hơn.

Lỗi của starter và cách sửa:

- `spawn`: process con import lại module nên `demo_spawn.py` tạo pool lồng nhau, gây `BrokenProcessPool`. Sửa bằng guard `if __name__ == "__main__"`.
- `run_processes`: `lambda` không pickle được (`Can't get local object ...<lambda>`). Thay bằng hàm cấp module `_call`.
- `run_async`: dùng `asyncio.Semaphore(n)` giới hạn số yêu cầu đang chạy, `gather` giữ đúng thứ tự kết quả.

## 2. Amdahl cho W1 bằng processes

Nguồn: [scale_w1_processes.json](../../results/s2/scale_w1_processes.json).

| n | Giây | S(n) | Hiệu suất | s tính riêng từ điểm đó |
|---:|---:|---:|---:|---:|
| 1 | 4.81 | 1.00 | 100% | - |
| 2 | 2.77 | 1.74 | 87% | 0.151 |
| 4 | 1.58 | 3.05 | 76% | 0.103 |
| 8 | 1.01 | 4.78 | 60% | 0.096 |

Fit bình phương tối thiểu trên `1/S - 1/n = s·(1 - 1/n)` cho **s ≈ 0.107**, tức trần speed-up khoảng `1/s ≈ 9.3x` dù thêm bao nhiêu process.

Phần "không song song được" ở đây không phải code tuần tự trong W1 (mỗi task độc lập). Nó là chi phí khởi động process bằng `spawn`, gửi nhận task qua pickle, và đuôi lịch (16 task chia cho n worker, task cuối quyết định thời gian). `s` giảm dần khi n tăng (0.151 → 0.096) cho thấy chi phí này không phải một tỉ lệ cố định, nên mô hình Amdahl chỉ là xấp xỉ. Muốn tăng trần thì giữ pool sống lâu và gom task lớn hơn, không phải thêm process.

## 3. Chia dữ liệu

Nguồn: [shard.json](../../results/s2/shard.json).

| | Starter lượt 1 | Starter lượt 2 | Sau khi sửa |
|---|---:|---:|---:|
| Xử lý đúng 1 lần | 278 | 4525 | **6000** |
| Trùng | 5158 | 278 | **0** |
| Mất | 564 | 1197 | **0** |
| Imbalance | 2.26x | 3.02x | **1.03x** |

- Lỗi 1: `hash()` của Python được seed ngẫu nhiên theo từng process, nên mỗi process hiểu một cách chia khác nhau (kết quả đổi giữa hai lượt chạy). Thay bằng `sha256`.
- Lỗi 2: khóa là mã kho, mà HCM chiếm phần lớn kiện. Thay bằng toàn bộ mã kiện.
- Đánh đổi: kiện cùng kho không còn nằm cùng worker. Nếu cần gom theo kho (cache, thứ tự) thì phải chọn khóa `kho-tuyến` và đo lại độ lệch.

## 4. Policy A (CPU) so với B (hàng đợi)

Seed trace 1964 (sinh từ MSSV), `T_cold` 0.218 s lấy từ [s1.json](../../results/s1.json).

### Mô phỏng 90 s

Nguồn: [cpu](../../results/s2/autoscale_cpu_sim.json), [queue](../../results/s2/autoscale_queue_sim.json).

| | A: CPU | B: hàng đợi |
|---|---:|---:|
| p95 chờ | 182 s | **0 s** |
| Tỉ lệ vượt SLO 2 s | 96% | **0%** |
| Worker-giây | **268** | 780 |
| Task-giây trễ | 191,572 | 0 |
| Cost = worker-giây + 0.2 × trễ | 38,582 | **780** (rẻ hơn 49 lần) |
| Số lần đổi quy mô | 0 | 8 |

Vì sao A không phản ứng: worker làm việc IO, bận 100% cũng chỉ khoảng 15% CPU, luôn dưới target 60%, nên HPA tính ra vẫn 1 worker. B nhìn đúng thứ đang tích lại: tốc độ đến và hàng đợi.

### Live 60 s bằng process thật

Nguồn: [cpu live](../../results/s2/autoscale_cpu_live.json), [queue live](../../results/s2/autoscale_queue_live.json).

| | A: CPU | B: hàng đợi |
|---|---:|---:|
| Kiện vào / đã phục vụ | 1149 / 463 | 1149 / 1149 |
| Còn tồn khi dừng | 686 | 0 |
| p95 chờ | 29.0 s (chỉ tính kiện đã phục vụ) | **2.86 s** |
| Worker-giây | 60 | 255 |

- Live của B **vẫn vượt SLO 2 s** (2.86 s). Trong log, khoảng t = 25 s policy hạ từ 3 xuống 2 worker ngay trước đợt burst t = 30 s, rồi hàng đợi lên hơn 100. `MIN_HOLD_S = 10` là quá ngắn khi tải thật có nhiều đợt.
- Dòng `starting=-1` / `-9` trong log live là hiệu ứng hiển thị của `cluster.py` (file frozen): `ready` được đếm trước khi controller gỡ worker trong cùng tick.
- Live khác mô phỏng vì spawn process thật tốn thời gian, trace 60 s có hình dạng khác trace 90 s, và quyết định chỉ chạy mỗi 5 s.

### So với policy tham chiếu trên seed công khai

Từ `python run.py grade` (chi phí của B chia cho chi phí tham chiếu, đạt trọn điểm khi ≤ 1.25 và rẻ hơn A):

| Seed / T_cold | 11/10 s | 11/40 s | 12/10 s | 12/40 s | 13/10 s | 13/40 s |
|---|---:|---:|---:|---:|---:|---:|
| B / tham chiếu | 1.02 | 0.31 | 0.83 | 0.42 | 1.20 | 0.40 |

Ở `T_cold` 40 s, B rẻ hơn tham chiếu nhiều (0.31-0.42). Ở 10 s thì xấp xỉ hoặc đắt hơn (0.83-1.20): chính việc giữ ít headroom và hạ nhanh làm kém đi khi burst đến sát lúc hạ.

### Cách B quyết định

`desired = ceil( dự báo tải / (capacity × 0.45) + hàng đợi / (capacity × 5 s) )`, trong đó dự báo tải = tốc độ đến hiện tại + độ dốc × min(`T_cold`, 30 s). Kết quả là **tổng** số worker (ready + starting) nên worker đang khởi động không bị đếm hai lần. Scale-down lấy mức cao nhất trong 10 s gần nhất.

Hằng số được chọn bằng [tune-queue-policy.py](tune-queue-policy.py) trên seed 100-199 (kiểm tra thêm trên 500-699), không dùng 3 seed công khai. Hai điều cần nói thẳng:

- Lưới cho điểm tốt nhất ở mép `target 0.35`, `hold 5 s` (0.061 chi phí so với policy CPU). Tôi chọn bộ ít cực đoan hơn (0.45 / 5 / 30 / 10).
- `HOLD_PER_COLD = 0` được thưởng vì trace của lab chỉ có **một** đợt burst. Với tải thật nhiều đợt và `T_cold` dài, nên giữ lâu hơn; số live ở trên là bằng chứng.
