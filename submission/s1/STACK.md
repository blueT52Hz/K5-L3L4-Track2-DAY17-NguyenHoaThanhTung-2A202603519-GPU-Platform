# S1 - Stack GPU của lượt đo

> BẢN NHÁP: AI soạn từ `results/env.json`. Người nộp đọc, kiểm tra và viết lại bằng lời của mình trước khi nộp.

Môi trường: Google Colab, runtime T4 GPU. Nguồn: [results/env.json](../../results/env.json).

## Chuỗi từ phần cứng đến framework

| Tầng | Trên máy đo | Nằm ở |
|---|---|---|
| GPU | Tesla T4, 15360 MiB, compute capability 7.5 (`sm_75`, kiến trúc Turing) | host |
| Kernel driver | NVIDIA 580.82.07 (`nvidia.ko`) | host |
| User-mode driver | `libcuda.so` cùng gói driver 580.82.07, `nvidia-smi` báo hỗ trợ tới CUDA 13.0 | host |
| CUDA runtime | 13.0 (`torch.version.cuda`) | đi kèm wheel |
| Thư viện | cuDNN 92800, cuBLAS | đi kèm wheel |
| Framework | PyTorch 2.14.1+cu130, Python 3.13.16, Linux 6.6.159+, 2 vCPU | wheel / VM |

## Câu 1 - Wheel PyTorch build cho CUDA mới hơn mức driver hỗ trợ

- Lỗi nằm ở ranh giới **user-mode driver ↔ CUDA runtime**: `libcuda.so` trên host quá cũ so với runtime trong wheel.
- Dấu hiệu: `torch.cuda.is_available()` trả `False` kèm cảnh báo khởi tạo CUDA kiểu "The NVIDIA driver on your system is too old"; gọi `.cuda()` thì ném `RuntimeError`.
- Cách sửa: nâng driver trên host, hoặc cài wheel build cho CUDA thấp hơn. Trong cùng một major CUDA có cơ chế minor-version compatibility, nên lệch minor chưa chắc lỗi; lệch major thì phải xử lý.
- Máy đo không gặp: driver 580.82.07 hỗ trợ tới CUDA 13.0, wheel là cu130.

## Câu 2 - Image chỉ build cho `sm_90` chạy trên T4 (`sm_75`)

- Container vẫn khởi động được và driver vẫn thấy GPU.
- Lỗi xảy ra khi **launch kernel đầu tiên**: `no kernel image is available for execution on the device`. Tầng lỗi là mã máy của kernel so với tập lệnh GPU.
- PTX chỉ JIT lên kiến trúc bằng hoặc mới hơn, nên PTX cho `compute_90` cũng không cứu được trên `sm_75`.
- Cách sửa: build kèm `sm_75` (ví dụ thêm `7.5` vào `TORCH_CUDA_ARCH_LIST` khi build extension) hoặc dùng image có hỗ trợ T4.
