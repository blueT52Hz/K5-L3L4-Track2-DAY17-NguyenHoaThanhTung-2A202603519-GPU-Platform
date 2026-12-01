# ② Một cụm trên laptop: thêm người làm có nhanh hơn không?

**40 phút · macOS / Linux / Windows · chỉ cần CPU · chỉ dùng thư viện chuẩn**

Tương ứng **CP3–CP4** trong [CHECKPOINTS.md](../CHECKPOINTS.md). Khai báo MSSV theo [chuẩn bị](setup.md) và lưu/commit dự đoán trước matrix. Các phép đo và phân tích là bài cá nhân; deadline nằm trong [SUBMISSION.md](../SUBMISSION.md).

Ba loại việc, sáu bậc. Mỗi bậc trả lời một câu hỏi mà bất kỳ hệ thống phục vụ model nào cũng gặp.

| | Việc | Đại diện cho |
|---|---|---|
| **W1** | Tính chi phí tuyến đường bằng Python thuần | Code Python của bạn: tiền xử lý, logic nghiệp vụ |
| **W2** | `sha256` trên 160 MB | Thư viện C (numpy, OpenCV, tokenizer) |
| **W3** | Gọi một server cục bộ có độ trễ 60 ms | Gọi model server, database, API |

```mermaid
flowchart LR
  s1["1 · tuần tự"] --> s2["2 · threads"] --> s3["3 · processes"] --> s4["4 · async"] --> s5["5 · worker cluster<br/>+ chia dữ liệu"] --> s6["6 · autoscaler"]
  s6 -.stretch.-> s7["7 · all-reduce · Ray · 3.14t"]
```

Lab ép start method `spawn` trên **mọi** hệ điều hành. Nhờ vậy Linux gặp đúng các luật như Windows và macOS, và bạn cũng thế.

## Bậc 1–4 · matrix

1. Chạy `python run.py check local` để xem số worker gợi ý. Copy `templates/s2/predictions.yaml` sang `submission/s2/`, chọn `n_workers` là số nguyên dương, rồi **dự đoán** speed-up của 9 ô cho đúng số worker đó, kèm lý do. Lưu và commit file trước khi chạy matrix; giữ nguyên dự đoán khi đo lại.
2. Chạy `python run.py s2 matrix`. Lần đầu sẽ có vài ô báo lỗi, và đó là chủ ý.
3. Chạy `python run.py s2 spawn`. Script `demo_spawn.py` hỏng trên macOS và Windows. Sửa nó **mà không đổi start method**.
4. Làm cho `run_processes` chạy được, viết `run_async`, rồi chạy lại matrix.
5. Chạy `python run.py s2 scale --w w1 --mode processes --ns 1,2,4,8` để có đường cong S(n). Fit định luật Amdahl `S(n) = 1 / (s + (1−s)/n)` để tìm `s`.

`s2 matrix` lấy số worker từ `n_workers` trong dự đoán. Nếu truyền thêm `--n`, giá trị phải khớp; CLI dừng trước khi đo nếu hai giá trị khác nhau hoặc dự đoán còn để `n_workers: 0`. Ví dụ, nếu đã dự đoán cho 4 worker thì dùng `python run.py s2 matrix --n 4`, hoặc bỏ `--n` để lấy 4 từ file. Lệnh `s2 scale` là thí nghiệm riêng với các số process trong `--ns`, không yêu cầu đổi dự đoán matrix.

<details><summary>Gợi ý · matrix</summary>

- Vì sao threads giúp được W2 và W3 mà không giúp được W1? Hãy tìm hiểu GIL làm gì và **khi nào nó được nhả ra**.
- `spawn` khởi động một Python mới rồi **import lại file của bạn**. Dòng code nào sẽ chạy lại trong process con?
- Process con nhận hàm của bạn bằng cách pickle. Pickle được hàm nào, không pickle được hàm nào?
- Với async: cần giới hạn số yêu cầu đang chạy cùng lúc (một primitive có sẵn trong `asyncio`), và kết quả phải giữ đúng thứ tự.

</details>

## Bậc 5 · worker cluster và chia dữ liệu

Chạy `python run.py s2 shard`. 6,000 kiện hàng được chia cho 4 process theo `lab/s2/shard.py`. Report cho biết bao nhiêu kiện được xử lý đúng một lần, bao nhiêu bị trùng, bao nhiêu bị mất, và mức lệch tải. **Có hai lỗi riêng biệt.** Một lỗi chỉ xuất hiện khi các process **không chung bộ nhớ**.

<details><summary>Gợi ý · shard</summary>

- Hai process khác nhau có cho cùng một kết quả `hash("HCM")` không? Hãy thử ở hai terminal.
- Kho nào có nhiều kiện nhất? Chia theo kho thì một worker phải gánh bao nhiêu?
- Một khóa tốt để chia phải *ổn định giữa các process* và *phân tán đều*.

</details>

## Bậc 6 · autoscaler

Worker mới phải ngủ đúng `T_cold` từ ① rồi mới báo Ready, giống như pod đã **Running mà chưa Ready**. Việc mỗi worker làm là IO-bound.

```bash
python run.py s2 autoscale --policy cpu            # kiểu HPA, cho sẵn
python run.py s2 autoscale --policy queue          # bạn viết, trong lab/s2/policy.py
python run.py s2 autoscale --policy queue --live   # chạy thật bằng process, 60 s
```

Chi phí được tính bằng **worker-giây + 0.2 × số giây khách phải chờ quá SLO 2 s**. Grader replay policy của bạn trên **seed ẩn**, với `T_cold` từ 10 s đến 40 s, rồi so với policy tham chiếu.

<details><summary>Gợi ý · policy</summary>

- Nhìn cột `cpu` khi hàng đợi đang dài: vì sao policy CPU không phản ứng?
- Một worker xử lý được bao nhiêu việc trong một khoảng ra quyết định?
- Những worker đang khởi động sẽ giúp được, nhưng chưa phải bây giờ. Đừng đếm thiếu, cũng đừng đếm hai lần.
- Scale-down quá vội thì sẽ phải trả cold start thêm lần nữa.

</details>

Cuối cùng, chạy `python run.py s2 export` để tạo `results/s2.json`.

## Nộp

- `submission/s2/predictions.yaml`: dự đoán ban đầu. **Đừng sửa sau khi đã đo.**
- `submission/s2/FINDINGS.md`. Có ba nội dung:
  - bảng dự đoán so với số đo, kèm giải thích các ô bạn đoán sai;
  - giá trị `s` của Amdahl, và nó nói gì về phần không song song được;
  - so sánh policy A với B bằng số liệu từ chính lần chạy của bạn.
- `results/s2.json`.

Giữ cả `results/s2/matrix.json`, `scale_w1_processes.json`, `shard.json` và hai `autoscale_cpu_sim.json`, `autoscale_queue_sim.json` làm bằng chứng. Báo cáo `report/individual/MSSV_HoTen.md` dẫn đến dự đoán, FINDINGS và các kết quả này.

## Stretch

- `torch.distributed` (backend gloo, chạy trên CPU) all-reduce với 2–4 process. So thời gian đo với `2(N−1)/N · S / B`.
- Viết lại bậc 5 bằng Ray local, rồi so sự khác biệt về độ phức tạp.
- Chạy W1 với threads trên Python 3.14t (free-threaded). Tại sao kết quả thay đổi?
