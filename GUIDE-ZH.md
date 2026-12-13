# Ubuntu 控制端操作

VPS 负责控制任务，不要求有显卡。推荐 Ubuntu 24.04、Python 3.12。先完成官方确认，再决定是否运行收费部分。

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

## 获取项目

~~~bash
git clone https://github.com/Risingrode/AgentBench-GPU.git
cd AgentBench-GPU
~~~

解压版可以直接进入包含 worker.py 的目录。用浏览器打开 docs/index.html 可在本地查看实验数据。

## 首次实测

1. 先询问官方研究额度是否可抵扣 GPU、是否仍需付费余额、是否有额外费用。确认组织 GPU 权限、区域、可用型号、镜像、实际单价和开支限制。不要把免费额度直接当作 GPU 余额。
2. 参照 README 的 Configure one run，设置 MODEL=qwen 或 deepseek，SESSION 取 1、2、3。到对应模型提交历史复制完整的 40 位提交哈希。首次校准结果与正式数据分目录存放。
3. 准备已注册的 GPU 镜像，确保有 nvidia-smi、Python、兼容 CUDA 的 PyTorch 和 vLLM、模型读取权限。Dockerfile 是可选起点，需要先确认镜像能够在所选硬件与平台启动。不能直接把 Docker 标签当作平台镜像 ID。
4. 有本地显卡可按 README 的 Docker 命令运行。用 Daytona 时按 Optional Daytona run 段逐行操作。一次命令仅申请一个实例。若返回 402 或 403，停止并咨询官方。进程中断后及时到控制台核实删除及费用。切换显卡或镜像时记录环境。单个型号未开放时如实缩小研究范围。
5. 用 summarize.py 生成汇总表，paired.py 生成批量 8 对比 1 的倍率。打开 docs/index.html 选择 JSON 查看图表。实际费用用控制台账单填写。公开前检查文件，人工核对型号与镜像一致性，完成后将脱敏结果、失败说明与结论发布至仓库。
