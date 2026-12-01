# Báo cáo cá nhân · Lab 17

> Bản báo cáo được AI hỗ trợ tổng hợp từ bằng chứng trong repo. Mẫu đề bài yêu cầu học viên tự viết báo cáo; người nộp cần kiểm tra nội dung và tự diễn đạt lại trước khi nộp. Phạm vi hỗ trợ được khai báo tại mục 6.

## 1. Thông tin học viên

- Họ và tên: Nguyễn Hoa Thanh Tùng
- MSSV: 2A202603519
- Lớp: L3 - Track 2
- Email: 26ai.tungnht2@vinuni.edu.vn
- Link repo bài nộp: https://github.com/blueT52Hz/K5-L3L4-Track2-DAY17-NguyenHoaThanhTung-2A202603519-GPU-Platform
- Ngày học Day17 theo lịch lớp: 1/12/2026
- Môi trường S1 và laptop S2: S1 trên Google Colab, Tesla T4, torch 2.14.1+cu130 ([env.json](../../results/env.json)); S2 trên Windows 10, Xeon E5-2682 v4, Python 3.12.5 ([local.json](../../results/local.json)).
- Nguồn S1: số đo GPU thật trên Colab, không dùng fixture.

## 2. Tóm tắt cách làm

Bài làm đi từ xác định nút thắt trên một GPU đến chọn cách chạy song song trên laptop, sau đó dùng các số đo để thiết kế hệ phân loại ảnh kiện hàng LogiX-VN. Ở S1, profile baseline và chênh lệch giữa throughput đầu-cuối với thời gian `infer_step` cho thấy tiền xử lý CPU chiếm phần đáng kể của inference. Các lượt tối ưu lần lượt chuyển resize/normalize lên GPU, tăng batch inference, dùng fp16, tăng batch train và đổi memory layout. Lượt `channels_last` được export vì có throughput train cao nhất trong các lượt đã đo, đồng thời giữ agreement 1.000 và loss guard đạt yêu cầu. Thử tăng DataLoader lên hai worker làm chậm cả train lẫn inference nên được hoàn nguyên.

Ở S2, dự đoán được lưu trước matrix. Kết quả cho thấy Python thuần phù hợp với processes, công việc thư viện C nhả GIL hưởng lợi từ threads, còn IO có thể dùng threads hoặc async. Sau khi sửa spawn/pickle, việc chia dữ liệu được chuyển sang hash ổn định theo mã kiện. Policy hàng đợi phản ứng tốt hơn policy CPU với tải IO, nhưng kết quả live cũng bộc lộ hạn chế của việc hạ quy mô quá sớm.

S3 dùng các kết quả trên để tách ingest, GPU inference và ghi kết quả thành ba tầng. Với tải đỉnh giả định 2000 ảnh/s, sizing đề xuất là 8 pod ingest, 2 pod GPU và 4 pod writer. Bằng chứng thực hành của CP1–CP4 và các kiểm tra tệp/tính nhất quán của CP5 đã có; việc triển khai cụm, load test đầu-cuối, đánh giá của TA và vấn đáp chưa được chứng minh bằng các kết quả này. Số đo GPU là microbenchmark trên T4; số đo decode dùng ảnh CIFAR phóng to; tải, giá thuê và một phần năng lực tầng writer vẫn là giả định.

## 3. Kết quả và bằng chứng

### S1 - GPU

- Phân tích: [STACK.md](../../submission/s1/STACK.md), [OPTIMISE.md](../../submission/s1/OPTIMISE.md); lượt export: [s1.json](../../results/s1.json).
- Baseline: [bench_baseline.json](../../results/s1/bench_baseline.json), [profile](../../results/s1/profile_baseline_summary.json).
- Tag tối ưu: [gpu_preproc](../../results/s1/bench_gpu_preproc.json), [infer_batch256](../../results/s1/bench_infer_batch256.json), [amp_fp16](../../results/s1/bench_amp_fp16.json), [train_batch64](../../results/s1/bench_train_batch64.json), [channels_last](../../results/s1/bench_channels_last.json) (được export), [workers2](../../results/s1/bench_workers2.json) (không giúp ích).

### S2 - Cụm worker

- [Dự đoán ban đầu](../../submission/s2/predictions.yaml), commit `360a0e6` lúc 2026-12-01 23:03:44 +07:00, trước khi đo matrix.
- [FINDINGS.md](../../submission/s2/FINDINGS.md), [s2.json](../../results/s2.json).
- [matrix](../../results/s2/matrix.json), [scaling W1](../../results/s2/scale_w1_processes.json), [shard](../../results/s2/shard.json), [policy CPU](../../results/s2/autoscale_cpu_sim.json), [policy hàng đợi](../../results/s2/autoscale_queue_sim.json).
- Spawn: sửa [demo_spawn.py](../../lab/s2/demo_spawn.py), kiểm bằng `python run.py s2 spawn`.

### S3 - Thiết kế scale

- Ứng dụng: phân loại ảnh kiện hàng LogiX-VN (hư cấu).
- [design.yaml](../../submission/s3/design.yaml), [DESIGN.md](../../submission/s3/DESIGN.md) (tám câu hỏi theo mục 1-8).
- Manifest: [gpu-inference](../../submission/s3/manifests/gpu-inference.yaml), [ingest-and-result-writer](../../submission/s3/manifests/ingest-and-result-writer.yaml), [autoscaling-keda](../../submission/s3/manifests/autoscaling-keda.yaml), [training-quota-kueue](../../submission/s3/manifests/training-quota-kueue.yaml).
- Số đo thêm: [serving](../../submission/s3/serving-measurements.json), [decode](../../submission/s3/decode-measurements.json).

## 4. Quyết định kỹ thuật

1. **Ưu tiên tiền xử lý trước khi tăng tài nguyên.** Commit `0e6bc84` chuyển resize/normalize lên GPU: inference tăng từ khoảng 1853 lên 4101 ảnh/s, agreement giữ 1.000. Sau đó, tăng batch và dùng fp16 tiếp tục cải thiện throughput. Các số liệu và giải thích nằm trong [OPTIMISE.md](../../submission/s1/OPTIMISE.md). Đây là lựa chọn dựa trên thời gian ngoài model của baseline, thay vì chỉ nhìn mức sử dụng GPU.

2. **Chọn cấu hình cân bằng giữa train, inference và tính đúng.** Commit `454027f` thử `channels_last`; lượt này đạt khoảng 3662 ảnh/s khi train và 21.348 ảnh/s khi inference, tương ứng 4,90× và 11,52× baseline. Commit `b951b16` giữ lại `num_workers=0` vì thử hai worker làm throughput train giảm còn 3142 và inference còn 12.665 ảnh/s. Không kết luận mức tăng inference khoảng 4% của `channels_last` so với lượt liền trước là cải thiện chắc chắn, vì chưa có đo lặp để tách nhiễu. Checker báo inference 11,74× theo lượt nhanh nhất `amp_fp16`; con số này khác 11,52× của lượt được export.

3. **Chọn cơ chế song song theo công việc.** Sau sửa executors tại commit `c3af624`, W1 với 8 processes đạt 4,31×, trong khi 8 threads chỉ đạt 0,72×. W2 với threads đạt 7,16×; W3 với async đạt 8,19×. Vì vậy không dùng một loại executor cho mọi tầng. Fit Amdahl của W1 cho `s ≈ 0,107`, nhưng đây là mô hình xấp xỉ có cả overhead spawn và truyền task, không phải một hằng số của ứng dụng khi đổi kích thước task.

4. **Chia theo mã kiện và scale theo hàng đợi.** Commit `f3d439f` sửa shard bằng hash ổn định theo mã kiện: 6000 kiện được xử lý đúng một lần, không mất/trùng, imbalance khoảng 1,03×. Commit `87cbc39` bổ sung policy hàng đợi. Trong mô phỏng, policy này dùng 780 worker-giây, p95 chờ 0 s; policy CPU dùng 268 worker-giây nhưng p95 chờ khoảng 182 s. Hàm chi phí có phạt trễ khiến policy hàng đợi rẻ hơn khoảng 49 lần; đây không phải so sánh hóa đơn hạ tầng thực tế. Số liệu chi tiết ở [FINDINGS.md](../../submission/s2/FINDINGS.md).

5. **Sizing serving theo batch nhỏ và cold start của process mới.** Thiết kế ở commit `b0ba38a` lấy khoảng 2400 ảnh/s/GPU từ phép đo batch 8, thay vì lấy 21.348 ảnh/s ở batch 256 để dự báo serving. Với `λ = 2000 ảnh/s` và hệ số sử dụng mục tiêu `ρ = 0,7`, số replica là `ceil(2000 / (2400 × 0,7)) = 2`. Nếu tải tăng gấp đôi mà năng lực mỗi replica không đổi, kết quả thành `ceil(4000 / 1680) = 3`. Con số 2 chỉ là sizing năng lực, chưa chứng minh p95 đầu-cuối hay khả năng chịu lỗi ở tải thực.

**Con số chọn để giải thích khi vấn đáp:** cold start serving khoảng **5,74 giây**, là trung vị ba lần đo trong [serving-measurements.json](../../submission/s3/serving-measurements.json). Khác với `T_cold = 0,218 s` trong benchmark S1 đã khởi tạo CUDA, phép đo này tính khởi động process phục vụ. Ở tải 2000 ảnh/s, trong khoảng đó có thêm khoảng `2000 × 5,74 = 11.480 ảnh` đến. Nếu tải gấp đôi, lượng ảnh đến trong cùng thời gian cũng gấp đôi; nếu phải cấp node và kéo image thì thời gian sẵn sàng có thể dài hơn, chưa nằm trong số đo này. Do đó thiết kế giữ replica sẵn theo lịch trước giờ cao điểm.

## 5. Khó khăn và cách xử lý

- **Chuẩn bị dữ liệu trên Colab chậm:** tốc độ tải CIFAR-10 từ nguồn gốc khoảng 141 kB/s. Cách xử lý đã ghi nhận là tải archive có sẵn lên Colab rồi để torchvision kiểm MD5, giữ bước kiểm tra dữ liệu thay vì bỏ qua tính toàn vẹn.
- **Console Windows lỗi mã hóa:** `run.py` từng gặp `UnicodeEncodeError` với cp1252. Đặt `PYTHONIOENCODING=utf-8` trước khi chạy giúp các lệnh kiểm tra xuất được tiếng Việt và ký hiệu Unicode. Lần kiểm tra phục vụ báo cáo cũng dùng thiết lập này.
- **Process không chạy đúng dưới spawn:** process con import lại module và gặp việc tạo pool lồng nhau; runner dùng lambda còn không pickle được. Thêm guard `if __name__ == "__main__"` và thay lambda bằng hàm cấp module. Public grader hiện xác nhận demo spawn chạy được và matrix đủ 12/12 ô.
- **Kết quả tốt trong mô phỏng chưa đủ cho live:** policy hàng đợi có p95 chờ 0 s trong mô phỏng nhưng khoảng 2,86 s ở live, vượt SLO 2 s. Log và phân tích S2 cho thấy việc giảm worker ngay trước burst cùng overhead process thật là những yếu tố cần xem xét. Hướng tiếp theo là tăng thời gian giữ quy mô và kiểm thử nhiều đợt burst; báo cáo chưa khẳng định hướng này đã được sửa và đo lại.

## 6. Tự đánh giá

Đối chiếu [CHECKPOINTS.md](../../CHECKPOINTS.md), bằng chứng hiện có như sau:

| Checkpoint | Bằng chứng và mức hoàn thành |
|---|---|
| CP1 | Có khai báo MSSV, `env.json` của GPU và `local.json` của laptop; S1 có benchmark hợp lệ trên GPU thật. |
| CP2 | Có baseline, profile, sáu tag tối ưu, phân tích thay đổi không giúp ích và `s1.json` export từ `channels_last`; grader xác nhận tính đúng, loss và timing. |
| CP3 | Dự đoán được commit trước matrix; đủ 12/12 ô, demo spawn chạy được, có scaling W1 với 1/2/4/8 process và phân tích Amdahl. |
| CP4 | Shard không mất/trùng, imbalance khoảng 1,03×; có cả policy CPU và hàng đợi cùng `s2.json`. Policy live vẫn chưa đạt SLO 2 s. |
| CP5 | Có tám mục thiết kế, `design.yaml`, bốn manifest và báo cáo dẫn nguồn. Chưa triển khai manifest lên cụm hay load test đầu-cuối; commit/push cuối cùng và nộp LMS cần được người nộp hoàn tất. |

Trong lần kiểm tra phục vụ hoàn thiện báo cáo, `python run.py status` báo **14/14**, `python run.py s3 check` đạt **22/22** và `python run.py grade` đạt **67/67 điểm script ước tính**, lưu tại [score_public.json](../../results/score_public.json). Theo [RUBRIC.md](../../RUBRIC.md), phần TA chấm là **33 điểm**, bonus tối đa **10 điểm** và cần bằng chứng riêng. Các ngưỡng speed-up GPU còn được đánh dấu chưa hiệu chuẩn, lượt chấm chính thức còn có seed ẩn; vì vậy không quy đổi kết quả public thành điểm tổng chính thức. Báo cáo không nhận điểm bonus khi chưa có bằng chứng tương ứng.

**Công cụ AI đã dùng:** Claude Code (Anthropic) và Codex (OpenAI). Phạm vi Claude Code đã làm theo khai báo hiện có: sửa `lab/s1/pipeline.py`, `lab/s2/executors.py`, `demo_spawn.py`, `shard.py`, `policy.py`; viết script dò tham số và script đo thêm; điều khiển Colab và chạy các lệnh đo; soạn nháp dự đoán S2 (học viên duyệt trước khi đo), STACK, OPTIMISE, FINDINGS, DESIGN, design.yaml, manifest và khung báo cáo. Codex hỗ trợ điền các phần còn trống của báo cáo từ tài liệu, lịch sử commit và số liệu hiện có; chạy lại `status`, `s3 check`, `grade` để đối chiếu. Nội dung do AI hỗ trợ cần được học viên tự kiểm tra và tự diễn đạt theo yêu cầu đề bài.

**Phần kiểm chứng và giới hạn xác nhận cá nhân:** Các kiểm tra được Codex chạy lại trong lượt hoàn thiện này gồm tiến độ, tính nhất quán thiết kế và public grader; các số liệu được đối chiếu với file kết quả và phân tích trong repo. Chưa có căn cứ từ lượt hỗ trợ này để khẳng định học viên đã tự tái chạy GPU, tự triển khai Kubernetes hoặc tự xác nhận toàn bộ kết luận. Khi rà soát cá nhân, các nội dung cần tự giải thích được là nguồn throughput của lượt export, khác biệt giữa hai phép đo cold start, phép tính replica và lý do policy live vượt SLO. Phần này ghi rõ phạm vi bằng chứng hiện có, không thay cho việc học viên tự kiểm chứng trước khi nộp.

## 7. Tài liệu tham khảo

- Repo đề bài: <https://github.com/VinUni-AI20k/K5-L3L4-Track2-Day17-GPU-Platform>
- Dữ liệu CIFAR-10 (Krizhevsky, 2009) qua torchvision.
- [CHECKPOINTS.md](../../CHECKPOINTS.md) và [RUBRIC.md](../../RUBRIC.md): tiêu chí hoàn thành và cách phân biệt điểm script với điểm TA.
- [STACK.md](../../submission/s1/STACK.md), [OPTIMISE.md](../../submission/s1/OPTIMISE.md), [FINDINGS.md](../../submission/s2/FINDINGS.md), [DESIGN.md](../../submission/s3/DESIGN.md): phân tích và giả định của bài làm, đối chiếu với các file JSON được dẫn tại mục 3.
- Không bổ sung nguồn web bên ngoài trong lần hoàn thiện báo cáo này; các mức giá trong thiết kế là giả định, chưa phải báo giá nhà cung cấp được xác minh.
