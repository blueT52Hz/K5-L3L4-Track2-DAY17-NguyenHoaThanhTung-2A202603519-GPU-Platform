# Checkpoints · Lab 17

**Bài cá nhân · K5 · L3/L4 · Track 2 · Day17.** Thực hiện từ root repo. Các lệnh có thể báo lỗi có chủ đích khi starter chưa được sửa; đọc dấu hiệu hoàn thành của từng checkpoint để biết khi nào có thể chuyển bước. Hướng dẫn chi tiết và gợi ý nằm trong [docs/](docs/README.md).

## CP1 — Kiểm tra môi trường và khai báo học viên

- **Mục tiêu:** sẵn sàng đo trên GPU và chạy cụm process trên laptop trước buổi học, khoảng 15–20 phút.
- **Cần làm:** tạo `submission/student.txt` gồm một dòng MSSV, dùng cùng file trên GPU và laptop; làm theo [docs/setup.md](docs/setup.md), chạy `python run.py check env`, `python run.py s1 data` trên GPU và `python run.py check local` trên laptop.
- **Sản phẩm:** `results/env.json`, `results/local.json`, dữ liệu `data/cifar10k.npz` để chạy; chuẩn bị báo cáo `report/individual/MSSV_HoTen.md` từ mẫu.
- **Cần hiểu:** vai trò phần cứng, driver, CUDA/ROCm runtime và PyTorch; vì sao S1 cần GPU còn S2 có thể dùng CPU; MSSV được dùng để sinh seed.
- **Tự kiểm tra:** PyTorch nhận GPU; kiểm tra laptop đạt Python ≥ 3.11, spawn và IO. Nếu chưa có GPU, báo TA và khai rõ việc dùng fixture theo hướng dẫn chuẩn bị. CP1 cung cấp bằng chứng môi trường cho CP2, không có điểm riêng ngoài rubric S1.

## CP2 — Đo và tối ưu pipeline trên một GPU

- **Mục tiêu:** dùng profile giải thích nút thắt, rồi cải thiện train/inference mà vẫn giữ tính đúng; khoảng 40 phút, tương ứng S1 trong rubric.
- **Cần làm:** đọc [docs/s1-gpu.md](docs/s1-gpu.md); chạy baseline và profile trước khi sửa `lab/s1/pipeline.py`; sửa từng yếu tố, đặt tag riêng và đo lại ít nhất ba lượt tối ưu. Giữ ít nhất một thay đổi không giúp ích để giải thích bằng số đo; dùng `python run.py s1 report` so sánh và `python run.py s1 export --tag <tag-tot-nhat>` xuất lượt chọn. Commit theo mốc.
- **Sản phẩm:** `submission/s1/STACK.md`, `submission/s1/OPTIMISE.md`, `results/s1/bench_baseline.json`, các `bench_*.json` theo tag, profile summary và `results/s1.json`. Chuyển đầy đủ bằng chứng về laptop nếu dùng Colab/Kaggle.
- **Cần hiểu:** chờ dữ liệu, truyền CPU–GPU, thời gian tính; throughput, p95 latency, cold start; prediction agreement và loss guard; một thay đổi vì sao không giúp ích.
- **Tự kiểm tra:** baseline hợp lệ trên GPU, tối thiểu ba lượt tối ưu hợp lệ, dự đoán khớp tham chiếu ít nhất 98%; `s1 report` có các tag tương ứng và `s1.json` dẫn đúng lượt chọn. Phân tích phải ghi nút thắt trước khi sửa. Số đo throughput và cold start là đầu vào của CP4/CP5.

## CP3 — Dự đoán và đo các cách chạy song song

- **Mục tiêu:** chọn threads, processes hoặc async theo bản chất công việc; thuộc 40 phút S2, chấm cùng CP4.
- **Cần làm:** xem số worker gợi ý bằng `python run.py check local`; copy `templates/s2/predictions.yaml` thành `submission/s2/predictions.yaml`, chọn `n_workers` nguyên dương rồi tự điền chín dự đoán và lý do cho số worker đó, lưu và commit **trước khi đo matrix**. Đọc [docs/s2-cluster.md](docs/s2-cluster.md), chạy `python run.py s2 matrix`, sửa `lab/s2/demo_spawn.py` và `lab/s2/executors.py` để process/async chạy đúng rồi đo lại. Chạy `python run.py s2 scale --w w1 --mode processes --ns 1,2,4,8` và fit Amdahl.
- **Sản phẩm:** dự đoán ban đầu, commit dự đoán, `results/s2/matrix.json`, `results/s2/scale_w1_processes.json`; phần dự đoán so với số đo và hệ số `s` trong `submission/s2/FINDINGS.md`.
- **Cần hiểu:** GIL, thư viện C nhả GIL, IO-bound, `spawn` import lại module, khả năng pickle, giới hạn concurrency, thứ tự kết quả và phần không song song được theo Amdahl.
- **Tự kiểm tra:** `python run.py s2 spawn` chạy thành công; matrix đủ 12/12 ô, có đường scaling cho 1/2/4/8 process; giải thích được các ô đoán sai. Giữ nguyên file dự đoán ban đầu khi chạy lại matrix; dự đoán sai không bị trừ điểm.

## CP4 — Chia dữ liệu và autoscale theo hàng đợi

- **Mục tiêu:** bảo đảm mỗi kiện được xử lý đúng một lần và đánh giá policy có tính đến cold start; hoàn tất S2 cùng CP3.
- **Cần làm:** sửa `lab/s2/shard.py`, chạy `python run.py s2 shard`; viết `policy_queue` trong `lab/s2/policy.py`; chạy hai lệnh `python run.py s2 autoscale --policy cpu` và `python run.py s2 autoscale --policy queue` để so cùng điều kiện tải. Chạy `python run.py s2 export` sau khi có đủ các kết quả. Có thể thêm `--live` để quan sát worker thật.
- **Sản phẩm:** `results/s2/shard.json`, `results/s2/autoscale_cpu_sim.json`, `results/s2/autoscale_queue_sim.json`, `results/s2.json`; phần so sánh hai policy bằng số của mình trong `submission/s2/FINDINGS.md`.
- **Cần hiểu:** hash ổn định giữa process, phân bố khóa và lệch tải; worker đang khởi động so với worker Ready; vì sao CPU không phản ánh hàng đợi IO; đánh đổi worker-giây, thời gian chờ và cold start.
- **Tự kiểm tra:** shard không mất/trùng kiện, imbalance ≤ 1.25; hai policy chạy được và có p95 wait, worker-seconds, chi phí để đối chiếu. `results/s2.json` chứa matrix, scaling, shard và cả hai policy mô phỏng. Policy phải dùng được trên seed khác, không hard-code theo trace công khai.

## CP5 — Thiết kế scale và hoàn tất bài nộp

- **Mục tiêu:** thiết kế một ứng dụng AI phục vụ 100× người dùng với số liệu có nguồn; khoảng 20 phút thiết kế S3 và 15 phút tự kiểm tại lớp.
- **Cần làm:** đọc [docs/s3-design.md](docs/s3-design.md), trả lời đủ tám câu hỏi; điền `submission/s3/design.yaml` theo template và tự viết `DESIGN.*`, tạo 2–4 file manifest. Dẫn ít nhất một số từ S1 và một số từ S2, nêu ít nhất ba failure mode có detect/respond. Đổi tên và hoàn thiện báo cáo cá nhân, làm checklist [SUBMISSION.md](SUBMISSION.md), commit, push và tự nộp link LMS trước deadline.
- **Sản phẩm:** `submission/s3/design.yaml`, `submission/s3/DESIGN.*`, `submission/s3/manifests/`, `report/individual/MSSV_HoTen.md` dẫn đến code, số đo và phân tích; repo cá nhân đúng tên cùng lịch sử commit.
- **Cần hiểu:** tải giả định và tải đã đo; sizing cho ít nhất hai tầng, `L = λW`, headroom `λ·T_cold`, tín hiệu scale, lựa chọn GPU, readiness, chi phí và đánh đổi. Nếu dùng LLM, giải thích weights và KV cache trong VRAM.
- **Tự kiểm tra:** đọc toàn bộ kết quả `python run.py s3 check`, xử lý các mục chưa đạt; chạy `python run.py status` và `python run.py grade`. Script chỉ ước tính phần D, TA chấm thiết kế và vấn đáp. Tự giải thích được nguồn và tác động của việc thay đổi một con số bất kỳ trong bài.
