# AgentBench-GPU 中文指南

## 先看交互演示

**[直接打开在线演示](https://risingrode.github.io/AgentBench-GPU/)**，也可以[下载单文件查看器](https://github.com/Risingrode/AgentBench-GPU/raw/refs/heads/main/docs/index.html)，保存后用 Edge 或 Chrome 本地打开，无需安装软件。首屏为模拟数据，不能用于申请材料中的实测结论。

- 选择 Speed、Latency 或 Memory，对比批量 1、4、8 的吞吐量、整批延迟和显存采样。
- 在右侧输入 GPU 每小时美元价格，估算每百万输出 token 的纯推理成本。切换实测会话后须重新输入。
- 使用 Load JSON 导入一个或多个原始会话。文件仅在本机处理。三次匹配会话齐全后才会展示倍率中位数。Export CSV 导出当前会话。

## 获取项目


~~~bash
git clone https://github.com/Risingrode/AgentBench-GPU.git
cd AgentBench-GPU
~~~

解压版可以直接进入包含 worker.py 的目录。用浏览器打开 docs/index.html 可在本地查看实验数据。

## 先算预算

以下单价仅用于演示。请换成实际报价，时长包含模型加载和预热。此命令不创建实例，也不需要 API 密钥。

~~~bash
python3 plan.py --gpu A100=2.00 --gpu H100=3.50 --minutes 30
python3 plan.py --gpu A100=2.00 --gpu H100=3.50 --minutes 30 --csv > plan.csv
~~~

上述示例按两个模型、两种显卡、每种组合三次计算，共 12 次、6 个 GPU 小时，估算 16.50 美元。校准、重试、CPU、硬盘和流量费用另计。

## 离线检查

在 AgentBench-GPU 目录运行以下命令。

~~~bash
sudo apt-get update
sudo apt-get install -y git python3-venv
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements-cloud.txt
python -m unittest -v
~~~

测试使用临时模拟数据。看到 TEST_ONLY 属于预期，不是显卡型号或实测结果。

## 首次实测

1. 先询问官方研究额度是否可抵扣 GPU、是否仍需付费余额、是否有额外费用。确认组织 GPU 权限、区域、可用型号、镜像、实际单价和开支限制。不要把免费额度直接当作 GPU 余额。
2. 参照 [英文运行手册](RUNBOOK.md) 的 Configure one run，设置 MODEL=qwen 或 deepseek，SESSION 取 1、2、3。到对应模型提交历史复制完整的 40 位提交哈希。首次校准结果与正式数据分目录存放。
3. 准备已注册的 GPU 镜像，确保有 nvidia-smi、Python、兼容 CUDA 的 PyTorch 和 vLLM、模型读取权限。Dockerfile 是可选起点，需要先确认镜像能够在所选硬件与平台启动。不能直接把 Docker 标签当作平台镜像 ID。
4. 有本地显卡可按 [英文运行手册](RUNBOOK.md) 的 Docker 命令运行。用 Daytona 时按 Optional Daytona run 段逐行操作。一次命令仅申请一个实例。若返回 402 或 403，停止并咨询官方。进程中断后及时到控制台核实删除及费用。切换显卡或镜像时记录环境。单个型号未开放时如实缩小研究范围。
5. 用 summarize.py 生成汇总表，paired.py 生成批量 8 对比 1 的倍率。打开 docs/index.html 选择 JSON 查看图表。实际费用用控制台账单填写。公开前检查文件，人工核对型号与镜像一致性，完成后将脱敏结果、失败说明与结论发布至仓库。
