// AI Infrastructure, GPU Systems & Edge-AI Studies — Juan Pedro Domínguez Berdún
// Compiles to both PDF (docs/studies.pdf) and HTML (html/studies.html)

#let accent = rgb("#1e3a8a")
#let text-main = rgb("#1f2937")
#let text-muted = rgb("#4b5563")
#let border-color = rgb("#d1d5db")
#let bg-subtle = rgb("#f9fafb")

#set document(
  title: "Juan Pedro Domínguez Berdún — AI Infrastructure Studies & Benchmarks",
  author: "Juan Pedro Domínguez Berdún",
)

#set page(
  paper: "a4",
  margin: (top: 15mm, bottom: 15mm, left: 16mm, right: 16mm),
  footer: context {
    if target() == "paged" {
      set text(size: 8.5pt, fill: text-muted)
      line(length: 100%, stroke: 0.5pt + border-color)
      v(4pt)
      grid(
        columns: (1fr, auto),
        [Juan Pedro Domínguez Berdún — AI Infrastructure Studies & Benchmarks],
        [Page #counter(page).display() of #counter(page).final().first()],
      )
    }
  },
)

#set text(
  font: ("Segoe UI", "Liberation Sans", "DejaVu Sans", "Arial"),
  size: 9.2pt,
  fill: text-main,
  lang: "en",
)

#set par(leading: 0.55em, spacing: 0.75em)

#show heading.where(level: 1): set text(size: 17.5pt, weight: "bold", fill: text-main)
#show heading.where(level: 1): set block(below: 3pt)

#show heading.where(level: 2): it => context {
  if target() == "paged" {
    v(6pt)
    text(size: 10.5pt, weight: "bold", fill: text-main, tracking: 0.5pt, upper(it.body))
    v(2pt)
    line(length: 100%, stroke: 0.75pt + border-color)
    v(3pt)
  } else {
    it
  }
}

#context {
  if target() == "html" {
    html.elem("link", attrs: (rel: "stylesheet", href: "../assets/style.css"))
    html.elem("nav", attrs: (class: "top-nav"), [
      #link("../index.html")[← Back to Portfolio]
      #text(" · ")
      #link("cv.html")[Curriculum Vitae]
      #text(" · ")
      #link("projects.html")[AI Infra & MLOps Portfolio]
    ])
  }
}

= AI INFRASTRUCTURE, GPU SYSTEMS & EDGE-AI STUDIES
#v(2pt)
#text(size: 11pt, weight: "bold", fill: accent)[
  Juan Pedro Domínguez Berdún — Research, Benchmarks & Continuous Training
]
#v(3pt)
#text(size: 9.2pt, fill: text-muted)[
  Campus Virtual: #link("https://theunixroot.github.io/AI-infra-study/")[theunixroot.github.io/AI-infra-study] |
  Repo: #link("https://github.com/TheUnixRoot/AI-infra-study")[github.com/TheUnixRoot/AI-infra-study] |
  HF: #link("https://huggingface.co/Theunixroot")[huggingface.co/Theunixroot]
]
#v(4pt)
#context {
  if target() == "paged" {
    line(length: 100%, stroke: 1.5pt + text-main)
  } else {
    html.elem("hr")
  }
}

== AI Infrastructure & Agentic MLOps Study Program (Ongoing)
Self-directed, Master's-level technical curriculum and reproducible GPU/edge benchmarking lab built with Typst, MkDocs Material, Docker (CUDA 12.6), and an autonomous Worker-Auditor research loop (`research_chatroom`).

- *M0–M1 — Systems Foundations & LLM Serving Internals*: Linux/SRE & Docker fire drills, GPU roofline & memory-stride analysis, KV-cache arithmetic (GQA vs. DeepSeek MLA).
- *M2 — AI Infrastructure & GPU Systems*: CUDA C++ (GEMM tiling, coalescing, warp shuffles, online softmax), Nsight Systems (`nsys`) profiling, vLLM vs. SGLang, NCCL distributed parallelism, Kubernetes GPU scheduling (`kind` + KWOK + Kueue + DCGM), Slurm, and self-service ML platform (`FastAPI` + SDK + `torchrun` + Ray Train).
- *M3 — Enterprise MLOps & Agentic Platform*: Databricks Mosaic AI, MLflow 3, Unity Catalog, agentic evaluations (`mlflow.genai.evaluate`), RAG health, OpenTelemetry/FinOps, K8s serving (Seldon/Knative, Istio, ArgoCD, Crossplane), and multi-region SRE SLOs.
- *M4 — Edge-AI Sub-2-Bit & Portable Kernels*: Extreme quantization (`PQ2_0`, `TQ1_0`, `PTQ1_0`), Hadamard (FWHT) & GPTQ, custom CUDA `sm_61` `__dp4a` kernels, Vulkan GLSL, and \<8W edge serving.
- *M5 — System Design Practicum*: Production designs for multi-tenant LLM serving, GPU cluster schedulers, GPU auto-remediation, distributed checkpoints, and self-service training platforms.

== Measured Hardware-in-the-Loop Benchmarks (GTX 1050 2GB `sm_61`)

#table(
  columns: (24%, 44%, 32%),
  stroke: (x: none, y: 0.5pt + border-color),
  inset: (x: 6pt, y: 6pt),
  fill: (_, row) => if row == 0 { bg-subtle } else { none },
  table.header(
    [*Experiment*],
    [*Focus & Engineering*],
    [*Measured Result*],
  ),
  [*`b1_1_strides`*], [Tensor memory layout, `.contiguous()` vs `clone()`], [`91.8 GB/s` (`clone`) vs `33.4 GB/s`],
  [*`b1_2_cuda_gemm`*], [Shared-memory tiled CUDA GEMM & online softmax], [`281 GFLOP/s` (`11.7x` vs naive)],
  [*`b1_3_profiling`*], [Nsight Systems (`nsys`) H2D transfer optimization], [`2.08x` speedup via `pin_memory`],
  [*`b3_1_hadamard_bonsai`*], [Ternary/2-bit Hadamard + GPTQ ablation (`PQ2_0`)], [`70.1 tok/s` in `493 MiB`],
  [*`b3_3_qwen35_4b_mix`*], [Autonomous Worker-Auditor mixed-precision + MTP], [`21.85 tok/s`, `1448 MiB`, `PPL 15.79`],
  [*`b3_4_pq2_mtp_ncols24`*], [Custom CUDA `sm_61` `PQ2_0 + Q8_1 __dp4a` kernels], [`49.25 tok/s` (`+53.4%`), `67.82 tok/s` MTP],
  [*`b5_6_ml_platform_lab`*], [Self-service ML platform (`torchrun` + Ray Train)], [`60/60` fault-tolerance tests passing],
)

*Published Artifacts*: #link("https://huggingface.co/Theunixroot/Qwen3.5-4B-Exp007-GTX1050-GGUF")[`Theunixroot/Qwen3.5-4B-Exp007-GTX1050-GGUF`] (Apache-2.0, GGUF mixed-precision `IQ2_XXS` + MTP speculative decoding) · #link("https://github.com/TheUnixRoot/llama.cpp")[`TheUnixRoot/llama.cpp`] (multi-agent CUDA `sm_61` optimization fork).

== Formal Education & Technical Certifications

*B.Sc. in Computer Science — University of Málaga* (2014 – 2018) \
8.5/10 average with 11 merits · Heterogeneous parallel scheduling research continued in #link("https://github.com/TheUnixRoot/Logfit")[`Logfit`] (C++17 / Intel oneTBB / SYCL / OpenCL).

#v(4pt)
*Cloud, GitOps & Infrastructure Training (Udemy)* \
Mastering GitOps with ArgoCD · ArgoCD Essential Guide for End Users with Practice · Terraform Associate (2020) · AWS Lambda and Serverless Framework · AWS Serverless APIs and Apps · Puppet for Beginners
