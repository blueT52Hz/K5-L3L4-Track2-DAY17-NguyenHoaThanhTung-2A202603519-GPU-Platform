# Nộp bài · Lab 17

## Loại bài và nơi nộp

**Bài cá nhân · K5 · dùng chung L3/L4 · Track 2 · Day17.** Mỗi học viên làm trên repo cá nhân và tự nộp link repo trên LMS bằng tài khoản của mình. Giữ lịch sử commit để TA kiểm tra nguồn số đo và thứ tự thực hiện. Bài này không yêu cầu `TEAM.md` hay báo cáo nhóm.

## Quy tắc đặt tên

Repo đề bài: `K5-L3L4-Track2-Day17-GPU-Platform`.

Repo bài nộp và thư mục root khi clone về máy:

```text
K5-L3L4-Track2-DAY17-HoVaTen-MSSV-GPU-Platform
```

Thay `HoVaTen` bằng họ tên không dấu, viết liền; thay `MSSV` bằng mã học viên thật. Ngăn cách các phần bằng dấu `-`, không có khoảng trắng. Giữ `L3L4` vì đây là lab dùng chung, giữ `Track2` và `DAY17` theo đề; không viết `Track02` hoặc tự quy đổi ngày.

Ví dụ minh họa: `K5-L3L4-Track2-DAY17-NguyenVanAn-20241234-GPU-Platform`.

Báo cáo cá nhân: đổi tên mẫu thành `report/individual/MSSV_HoTen.md`, ví dụ minh họa `report/individual/20241234_NguyenVanAn.md`. Tạo `submission/student.txt` gồm đúng một dòng MSSV, dùng cùng giá trị trên GPU và laptop **trước khi đo** để sinh seed nhất quán.

## Cấu trúc và sản phẩm phải nộp

Giữ các file chạy, thư viện và bộ chấm của repo đề bài. Bổ sung code đã sửa cùng các sản phẩm dưới đây tại đúng vị trí:

```text
<root-repo-ca-nhan>/
  run.py
  src/                         CLI và console được cung cấp sẵn
  lab/                         code thực hành đã sửa trong phạm vi cho phép
  report/individual/
    MSSV_HoTen.md               báo cáo tổng hợp và link đến bằng chứng
  submission/
    student.txt
    s1/
      STACK.md
      OPTIMISE.md
    s2/
      predictions.yaml
      FINDINGS.md
    s3/
      design.yaml
      DESIGN.*                 một định dạng bạn chọn
      manifests/               2–4 file YAML
    yolox/                     nếu làm thử thách YOLOX
  results/
    env.json
    local.json
    s1.json
    s2.json
    s1/
      bench_baseline.json
      bench_<tag>.json         các lượt tối ưu, ít nhất ba lượt hợp lệ
      profile_<tag>_summary.json
    s2/
      matrix.json
      scale_w1_processes.json
      shard.json
      autoscale_cpu_sim.json
      autoscale_queue_sim.json
```

`DESIGN.*` có thể là Markdown, PDF, slide, ảnh sơ đồ hoặc notebook; phải trả lời đủ tám câu hỏi trong [hướng dẫn S3](docs/s3-design.md). Báo cáo cá nhân dẫn đến STACK, OPTIMISE, FINDINGS, DESIGN và các file kết quả; các phân tích chi tiết vẫn ở `submission/` để giữ đúng đường dẫn kiểm/chấm. Không tạo nhiều bản số liệu sửa tay.

Nếu S1 chạy trên Colab/Kaggle, chuyển cả bằng chứng môi trường, raw benchmark, profile summary và `s1.json` về repo nộp trên laptop. Không cần nộp dữ liệu `data/`, checkpoint model `.pt` hoặc trace profiler lớn. Đối với fixture dự phòng, làm theo [docs/setup.md](docs/setup.md), khai rõ trong báo cáo và chấp nhận điểm script S1 bằng 0.

## Deadline (GMT+7)

- **Buổi Day17 hiện tại là lab sáng:** hạn nộp **23:59 GMT+7 ngày học Day17 theo lịch lớp**. Ngày học lấy từ lịch lớp/LMS, không lấy ngày clone hoặc ngày sửa repo.
- **12:45–13:00 GMT+7** là thời gian tự kiểm, commit/push tiến độ và chuẩn bị vấn đáp tại lớp; bạn được hoàn thiện bài đến hạn nộp.
- Nếu coach tổ chức bài này vào **chiều/tối**, hạn theo skeleton là **11:59 GMT+7 ngày hôm sau**, trừ thông báo riêng của coach.
- Coach có thể gia hạn tối đa 48 giờ khi có lý do chính đáng và thông báo cho lớp. Bài nộp muộn, mức trừ điểm và sửa sau deadline thực hiện theo [RULES.md](RULES.md).

## Kiểm tra và nộp

Chạy các lệnh sau tại root, đọc từng mục chưa đạt thay vì chỉ nhìn exit code:

```bash
python run.py status
python run.py s3 check
python run.py grade
```

`status` kiểm sự hiện diện của sản phẩm; `s3 check` kiểm số và manifest; `grade` ước tính phần script. Các lệnh không thay thế việc đọc báo cáo, kiểm toàn bộ bằng chứng hoặc vấn đáp. Sau khi kiểm tra diff, chọn các file code, báo cáo và kết quả cần nộp để commit; không đưa secret hoặc file dữ liệu lớn vào commit. Push lên repo cá nhân rồi tự nộp link LMS.

## Checklist trước khi nộp

- [ ] Repo cá nhân đúng mẫu tên, link LMS trỏ đúng repo.
- [ ] `submission/student.txt` có đúng MSSV đã dùng trong các môi trường đo.
- [ ] Báo cáo đã đổi tên thành `report/individual/MSSV_HoTen.md`, điền đủ mục và kiểm tra các link bằng chứng.
- [ ] Có STACK, OPTIMISE, FINDINGS, DESIGN, design YAML và 2–4 manifest.
- [ ] Có kết quả môi trường, baseline, các lượt tối ưu, profile summary và `results/s1.json`; khai rõ nếu dùng fixture.
- [ ] Dự đoán đã được lưu/commit trước matrix và giữ nguyên sau khi đo.
- [ ] Có matrix, scaling, shard, cả hai policy mô phỏng và `results/s2.json` đã export sau cùng.
- [ ] Đã đọc `status`, `s3 check`, `grade`, xử lý hoặc khai rõ mục chưa đạt; không có cảnh báo thay đổi FROZEN.
- [ ] Lịch sử commit thể hiện các mốc, code khớp với tag và số đo nộp.
- [ ] Không commit API key, password, `.env`, dữ liệu nhạy cảm hoặc kết quả của người khác.
- [ ] Đã push bài, kiểm tra file hiển thị trên repo và tự nộp link LMS trước deadline.
- [ ] Có thể giải thích nguồn và đơn vị của một con số bất kỳ trong bài nộp.
