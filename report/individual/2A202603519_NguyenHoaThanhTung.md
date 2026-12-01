# Báo cáo cá nhân · Lab 17

> KHUNG BÁO CÁO: các mục có dấu **[TỰ VIẾT]** do học viên viết. Mẫu đề bài yêu cầu không dùng AI viết báo cáo thay mình. Xóa dòng này và mọi dấu [TỰ VIẾT] trước khi nộp.

## 1. Thông tin học viên

- Họ và tên: Nguyễn Hoa Thanh Tùng
- MSSV: 2A202603519
- Lớp: **[TỰ VIẾT]**
- Email: **[TỰ VIẾT]**
- Link repo bài nộp: **[TỰ VIẾT]**
- Ngày học Day17 theo lịch lớp: **[TỰ VIẾT]**
- Môi trường S1 và laptop S2: S1 trên Google Colab, Tesla T4, torch 2.14.1+cu130 ([env.json](../../results/env.json)); S2 trên Windows 10, Xeon E5-2682 v4, Python 3.12.5 ([local.json](../../results/local.json)).
- Nguồn S1: số đo GPU thật trên Colab, không dùng fixture.

## 2. Tóm tắt cách làm

**[TỰ VIẾT]** Đường đi từ profile GPU đến cách chạy song song, policy scale và thiết kế ứng dụng; checkpoint đã và chưa hoàn thành; giới hạn bằng chứng.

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

**[TỰ VIẾT]** Chọn các quyết định có tác động, dẫn số liệu và commit; nêu một con số bạn bảo vệ được trong vấn đáp (nguồn, đơn vị, thay đổi thế nào khi đầu vào đổi).

## 5. Khó khăn và cách xử lý

**[TỰ VIẾT]** Sự kiện thật trong lượt làm này để bạn chọn lọc:

- Colab tải CIFAR-10 từ nguồn gốc ở khoảng 141 kB/s; đã tải file archive có sẵn lên và torchvision kiểm MD5.
- Console Windows mã cp1252 làm `run.py` lỗi `UnicodeEncodeError`; chạy với `PYTHONIOENCODING=utf-8`.

## 6. Tự đánh giá

**[TỰ VIẾT]** Đối chiếu CP1-CP5 và rubric; dẫn kết quả `status`, `s3 check`, `grade`; tách điểm script ước tính với điểm TA.

**Công cụ AI đã dùng:** Claude Code (Anthropic). Phạm vi AI đã làm: sửa `lab/s1/pipeline.py`, `lab/s2/executors.py`, `demo_spawn.py`, `shard.py`, `policy.py`; viết script dò tham số và script đo thêm; điều khiển Colab và chạy các lệnh đo; soạn nháp dự đoán S2 (học viên duyệt trước khi đo), STACK, OPTIMISE, FINDINGS, DESIGN, design.yaml, manifest và khung báo cáo này.

**Phần tôi tự kiểm chứng:** **[TỰ VIẾT]**

## 7. Tài liệu tham khảo

- Repo đề bài: <https://github.com/VinUni-AI20k/K5-L3L4-Track2-Day17-GPU-Platform>
- Dữ liệu CIFAR-10 (Krizhevsky, 2009) qua torchvision.
- **[TỰ VIẾT]** Nguồn khác nếu bạn dùng thêm.
