# Rubric · 100 điểm + bonus 10

**D** là điểm script chấm (`python run.py grade` cho bản ước tính công khai). Lượt chấm chính thức chạy thêm seed ẩn trên máy sạch. **J** là điểm TA chấm, có kèm vấn đáp 2 phút về một con số trong bài nộp.

Áp dụng cho **bài cá nhân**, đối chiếu [CHECKPOINTS.md](CHECKPOINTS.md). CP1 là bước chuẩn bị cung cấp bằng chứng môi trường; CP2 ứng với S1, CP3–CP4 ứng với S2, CP5 ứng với S3. Báo cáo `report/individual/MSSV_HoTen.md` dẫn đến các bằng chứng dưới đây, không có điểm báo cáo cộng thêm ngoài 100 điểm chính.

## Trạng thái kiểm chứng ngưỡng GPU

**Các ngưỡng speed-up S1 hiện là mục tiêu thực hành tạm thời, chưa được hiệu chuẩn bằng reference run trên từng lớp GPU.** `python run.py grade` hiển thị cảnh báo khi `GPU_THRESHOLDS_CALIBRATED` trong `grader/thresholds.py` còn `False`; điểm liên quan các ngưỡng này chỉ để tự kiểm. Việc dọn source và chạy kiểm tra CPU không thay thế một lượt train/inference trên GPU thật.

Trước khi dùng các ngưỡng cho chấm chính thức, coach/TA cần đo baseline và các lượt tối ưu hợp lệ trên từng lớp GPU được hỗ trợ; giữ raw benchmark, phiên bản môi trường và commit; kiểm agreement/loss rồi chốt ngưỡng và công bố trước khi học viên làm bài. Chỉ sau đó mới đổi trạng thái hiệu chuẩn và cập nhật hash file tương ứng. Bảng phân bổ 100 điểm dưới đây giữ nguyên; không dùng mục tiêu chưa hiệu chuẩn để kết luận điểm S1 chính thức.

## Phân bổ điểm

| Phần | D | J | D chấm gì | J chấm gì |
|---|---:|---:|---|---|
| ① Một GPU | 25 | 10 | baseline hợp lệ trên GPU · ≥ 3 lượt tối ưu giữ đúng dự đoán · speed-up inference ≥ ngưỡng theo loại GPU · speed-up train và loss không tệ hơn · timing nhất quán · `s1.json` | `STACK.md` đúng tầng · `OPTIMISE.md` gọi tên nút thắt **trước** khi sửa · giải thích một bước không giúp gì |
| ② Một cụm | 30 | 10 | dự đoán lưu trước khi đo · matrix 12/12 ô chạy được · `demo_spawn` chạy dưới spawn · shard đúng và cân bằng · chi phí `policy_queue` so với policy tham chiếu trên seed ẩn · đường scaling W1 | dự đoán vs đo, có giải thích các ô sai · Amdahl `s` · A vs B bằng số của chính mình |
| ③ Scale ứng dụng của bạn | 12 | 13 | `s3 check`: sizing, Little, dẫn chiếu `s1/s2.json`, manifest, failure mode, chi phí | giả định · nút thắt · đánh đổi · hỏng hóc cụ thể · trình bày · **sáng tạo có lý do** |
| **Tổng điểm chính** | **67** | **33** | **67 + 33 = 100 điểm** | Bonus tính riêng |

## Bằng chứng để chấm

- **S1 / CP1–CP2 — 35 điểm:** code và commit từng lượt; `results/env.json`, `results/s1/bench_baseline.json`, các `bench_*.json` tối ưu, profile summary, `results/s1.json`; `submission/s1/STACK.md` và `OPTIMISE.md`. Script đối chiếu validity, agreement, tốc độ, loss và timing; TA đọc stack, chẩn đoán trước khi sửa và giải thích thay đổi không giúp ích. Thiếu GPU thật và dùng fixture thì phần D của S1 bằng 0.
- **S2 / CP3–CP4 — 40 điểm:** `submission/s2/predictions.yaml` cùng commit trước matrix; code spawn/executors/shard/policy; `results/s2/matrix.json`, `scale_w1_processes.json`, `shard.json`, hai `autoscale_*_sim.json`, `results/s2.json`; `submission/s2/FINDINGS.md`. Matrix đạt 12/12 ô, shard không mất/trùng và imbalance ≤ 1.25; policy được kiểm thêm trên seed ẩn. TA đọc giải thích dự đoán sai, Amdahl và so sánh policy bằng số đo.
- **S3 / CP5 — 25 điểm:** `submission/s3/design.yaml`, `DESIGN.*`, 2–4 file manifest, bằng chứng S1/S2 được dẫn nguồn. Checker kiểm tính nhất quán; TA chấm đủ tám câu hỏi, giả định, nút thắt, đánh đổi, hỏng hóc và cách trình bày. Checker đạt không đồng nghĩa thiết kế đạt toàn bộ điểm TA.

Thiếu hoặc sai bằng chứng sẽ không đạt tiêu chí tương ứng. Dự đoán sai không bị trừ điểm; sửa dự đoán sau khi đo vi phạm yêu cầu giữ dự đoán ban đầu. Nếu không giải thích được con số TA hỏi trong vấn đáp, phần chứa con số đó bị 0. Không suy ra tổng điểm chính thức từ exit code của các lệnh tự kiểm.

Làm hết Mức 1 của cả ba phần được khoảng 60 điểm.

## Bonus (tối đa +10)

Bonus là điểm cộng **cho bài lab**, tách khỏi 100 điểm chính; không phải điểm phát biểu, giơ tay hay pitching. Chỉ được tính khi có code/lệnh, kết quả và giải thích tương ứng trong repo.

| Mục | Điểm |
|---|---:|
| YOLOX: setup tái lập được / tối ưu có số đo / ONNX hoặc TensorRT | +2 / +2 / +2 |
| gloo all-reduce so với công thức ring | +2 |
| Ray hoặc Python 3.14t, có số so sánh | +1 |
| Tự cài driver, CUDA và PyTorch trên GPU local, có verification ladder | +1 |

## Điểm 0 toàn bài

- Sửa file FROZEN (xem `FROZEN.sha256`).
- Bịa hoặc sửa tay số đo.
- Nộp kết quả của máy người khác.
- Hard-code theo seed công khai.
