# Code thực hành · Lab 17

Chạy lệnh từ **root repo**, nơi có `run.py`. CLI được tổ chức trong `src/`; code bài tập và bộ chấm giữ đường dẫn hiện có để tương thích import Python và các hash trong `FROZEN.sha256`.

## Tổ chức source

- [run.py](../run.py): launcher tại root và các tên console mà checker đang import.
- [src/cli.py](cli.py): parser, điều phối các nhóm lệnh `check`, `s1`, `s2`, `s3`, `status`, `grade`.
- [src/console.py](console.py): màu, thanh tiến độ và định dạng bảng dùng chung.
- `lab/s1/`, `lab/s2/`, `lab/s3/`: pipeline, bài tập song song và hạ tầng thực nghiệm.
- `grader/`: bộ chấm công khai và ngưỡng điểm.
- `guide/index.html`, `guide/styles.css`, `guide/app.js`: nội dung, giao diện và tương tác của hướng dẫn offline.

## File bắt đầu chạy và cách chạy

Entry point: [run.py](../run.py). Xem các nhóm lệnh bằng `python run.py --help`; theo thứ tự trong [CHECKPOINTS.md](../CHECKPOINTS.md).

```bash
python run.py check local
python run.py status
```

S1 chạy trên môi trường GPU theo [hướng dẫn chuẩn bị](../docs/setup.md); S2 và S3 chạy trên laptop. Starter có lỗi cố ý và các hàm chưa viết, vì vậy một số phép đo S2 sẽ thất bại trước khi bạn hoàn thành bài.

## Input

- `submission/student.txt`: một dòng MSSV, dùng cùng giá trị ở mọi môi trường trước khi đo.
- `data/cifar10k.npz`: dữ liệu do `python run.py s1 data` tạo.
- `submission/s2/predictions.yaml`: `n_workers` nguyên dương và dự đoán tương ứng, lưu và commit trước matrix. `matrix --n` nếu có phải khớp số worker đã chọn.
- `results/s1.json`: throughput/cold start từ S1 cho S2/S3; fixture chỉ dùng theo quy định dự phòng.
- `submission/s3/design.yaml` và `manifests/`: thiết kế tự viết, checker dùng thêm `results/s1.json` và `results/s2.json`.

## Output

Lệnh kiểm tra sinh `results/env.json`, `results/local.json`. Benchmark và phép đo sinh `results/s1/`, `results/s2/`; lệnh export sinh `results/s1.json`, `results/s2.json`. `python run.py grade` sinh `results/score_public.json`, là điểm ước tính phần script. Giữ nguyên số đo do lệnh sinh ra; kết quả có lỗi là bằng chứng để đọc và sửa starter, không sửa JSON để che lỗi.

`check local` in số worker gợi ý và lưu `suggested_n_workers`; matrix dùng `n_workers` bạn đã ghi trong dự đoán. `grade` hiển thị cảnh báo khi ngưỡng GPU còn chưa hiệu chuẩn; xem [RUBRIC.md](../RUBRIC.md) để phân biệt mục tiêu thực hành với điểm chính thức.

## File học viên được sửa

- CP2: [lab/s1/pipeline.py](../lab/s1/pipeline.py), giữ tên hàm theo contract trong docstring.
- CP3: [lab/s2/executors.py](../lab/s2/executors.py), [lab/s2/demo_spawn.py](../lab/s2/demo_spawn.py), giữ start method `spawn`.
- CP4: [lab/s2/shard.py](../lab/s2/shard.py), hàm `policy_queue` trong [lab/s2/policy.py](../lab/s2/policy.py); giữ policy CPU làm mốc so sánh.
- CP1–CP5: tạo các file của mình trong `submission/` và `report/individual/`. Dùng mẫu trong `templates/` làm điểm bắt đầu.

Các file khác trong hạ tầng chạy/chấm được cung cấp sẵn. Không chỉnh `run.py`, `src/cli.py`, `src/console.py`, benchmark, workload, checker hoặc grader để thay đổi cách đo/chấm; danh sách kiểm hash nằm trong [FROZEN.sha256](../FROZEN.sha256). Thử thách bổ sung để trong `submission/yolox/` hoặc tài liệu bằng chứng riêng theo [RUBRIC.md](../RUBRIC.md).
