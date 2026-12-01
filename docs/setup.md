# Chuẩn bị trước buổi (15–20 phút)

Mục tiêu là có môi trường GPU cho S1 và laptop chạy được `spawn` cùng server IO cho S2. Repo đề bài là [K5-L3L4-Track2-Day17-GPU-Platform](https://github.com/VinUni-AI20k/K5-L3L4-Track2-Day17-GPU-Platform); quy tắc đặt tên repo cá nhân nằm trong [SUBMISSION.md](../SUBMISSION.md).

## Lấy source và chuẩn bị repo cá nhân

Tạo repo GitHub cá nhân rỗng theo đúng tên trong SUBMISSION, rồi lấy source từ repo đề bài. Ví dụ lệnh dưới đây dùng biến chỗ trống: thay `<ten-repo-ca-nhan>` và `<tai-khoan>` bằng tên thật trước khi chạy.

```bash
git clone https://github.com/VinUni-AI20k/K5-L3L4-Track2-Day17-GPU-Platform <ten-repo-ca-nhan>
cd <ten-repo-ca-nhan>
git remote rename origin upstream
git remote add origin https://github.com/<tai-khoan>/<ten-repo-ca-nhan>.git
```

Cách này giữ lịch sử source và không phụ thuộc quyền fork. Sau khi có bài làm, push nhánh đang làm lên `origin` của mình. Từ bước tiếp theo, chạy lệnh tại root vừa clone, nơi có `run.py` và `requirements.txt`.

Nếu đang thử PR #3 trước khi merge, clone thêm lựa chọn `--branch codex/update-lab-conventions`, hoặc chọn nhánh đó trong biến `REPO_REF` của notebook. Khi giao bản đã merge, dùng `main`. Không tự bỏ qua lỗi clone hoặc chạy tiếp trong một thư mục source cũ chưa kiểm tra.

## 1. Khai báo học viên trước khi đo

Tạo `submission/student.txt` gồm đúng một dòng MSSV của bạn. Dùng cùng MSSV trên GPU và laptop để sinh seed nhất quán. Hoàn thành bước này trước khi chạy các phép đo; file này do bạn tạo, không lấy MSSV của người khác.

## 2. Chuẩn bị môi trường GPU

Chọn một môi trường: Colab với runtime T4 GPU, Kaggle với GPU accelerator, hoặc GPU local NVIDIA/AMD ROCm có PyTorch. Mở [notebooks/s1_colab.ipynb](../notebooks/s1_colab.ipynb) nếu dùng Colab; kiểm tra có PyTorch và torchvision trong môi trường GPU.

Chạy tại root repo trong môi trường GPU:

```bash
python run.py check env
python run.py s1 data
```

Tự kiểm: PyTorch nhận GPU, có `results/env.json` và `data/cifar10k.npz`. `env.json` cung cấp driver, CUDA/ROCm runtime, torch và thông tin thiết bị để bạn viết `submission/s1/STACK.md`. Nếu PyTorch chưa thấy GPU, xử lý môi trường trước khi đo baseline.

## 3. Chuẩn bị laptop

Laptop cần Python ≥ 3.11; S2 và S3 dùng CPU. Tạo môi trường ảo nếu cần, rồi chạy từ root repo:

```bash
python -m pip install -r requirements.txt
python run.py check local
```

Tự kiểm: Python đạt phiên bản, spawn pool và local IO server đều đạt, có `results/local.json`. Lệnh còn in `matrix workers` gợi ý và ghi `suggested_n_workers` trong JSON; bạn chọn `n_workers` cho dự đoán trước khi đo S2. Nếu cổng IO đang được dùng, làm theo thông báo `LAB_PORT` của lệnh kiểm tra rồi chạy lại. Không sửa `spawncheck.py` hoặc `iosrv.py` để vượt qua kiểm tra.

Gửi `results/env.json` và `results/local.json` theo kênh lớp **tối hôm trước**, để TA biết ai chưa có GPU trước 11:00. Đây là mốc chuẩn bị, deadline bài hoàn chỉnh nằm trong [SUBMISSION.md](../SUBMISSION.md).

## 4. Chuyển bằng chứng giữa hai môi trường

Sau S1, chuyển `results/env.json`, `results/s1.json`, toàn bộ `results/s1/bench_*.json` và các profile summary sang đúng vị trí trong repo trên laptop. Giữ cùng code `pipeline.py` đã tạo ra số đo và commit theo từng tag; nếu dùng Git giữa hai môi trường, đồng bộ repo trước khi chạy phần tiếp theo. Không cần nộp checkpoint model hoặc file trace lớn.

Nếu không có GPU lúc 11:00, thử Kaggle rồi báo TA. Phương án cuối là dùng `fixtures/s1_example.json` để tiếp tục S2/S3: ghi rõ dùng fixture trong báo cáo, điểm script S1 bằng 0. S2 tự dùng fixture khi thiếu `results/s1.json`; để checker S3 đọc được cùng đầu vào, sao chép nguyên file fixture thành `results/s1.json`, giữ nguyên trường `valid: false` và thông tin nguồn. Không sửa số liệu hoặc trình bày fixture thành số đo của mình.

Khi các kiểm tra môi trường đạt, chuyển sang [CHECKPOINTS.md](../CHECKPOINTS.md).
